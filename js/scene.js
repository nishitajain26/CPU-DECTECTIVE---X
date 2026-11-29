/**
 * CPU DETECTIVE X — Master 3D Workstation Scene & Single-Renderer Loop Controller
 * Strictly guarantees ONE THREE.WebGLRenderer and ONE requestAnimationFrame loop.
 * Coordinates Desk Room 3D, CSS3DRenderer screen, and offscreen-blitted 3D Lab views inside OS windows.
 */

class WorkstationSceneController {
  constructor() {
    this.mountEl = document.getElementById('webgl-stage');
    this.cssMountEl = document.getElementById('css3d-stage');

    this.quality = 'high'; // 'high' | 'medium' | 'low'
    this.renderer = null;
    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.scene.fog = new THREE.Fog(0xbec8e4, 24, 58);

    this.camera = new THREE.PerspectiveCamera(
      28,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      72
    );

    this.workstation = null;
    this.roomLightCtrl = null;
    this.cameraController = null;
    this.screenIntegration = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.subScenes = new Map(); // id -> { id, controller, canvas, interactiveTarget }

    this.clock = new THREE.Clock();
    this.rafId = null;
    this.fpsStats = { frames: 0, lastSample: performance.now(), currentFps: 60 };
    this.isInitialized = false;
    this.webglAvailable = true;

    this.onPowerStateChange = null;
    this.onFpsUpdate = null;
  }

  static disposeObject3D(obj) {
    if (!obj) return;
    obj.traverse((node) => {
      if (node.geometry && typeof node.geometry.dispose === 'function') {
        node.geometry.dispose();
      }
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((mat) => {
          if (!mat) return;
          ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap'].forEach((k) => {
            if (mat[k] && typeof mat[k].dispose === 'function') mat[k].dispose();
          });
          if (typeof mat.dispose === 'function') mat.dispose();
        });
      }
    });
  }

  _dprLimit() {
    if (this.quality === 'low') return 1;
    if (this.quality === 'medium') return Math.min(window.devicePixelRatio || 1, 1.5);
    return Math.min(window.devicePixelRatio || 1, 2);
  }

  init() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true
      });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.setPixelRatio(this._dprLimit());
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.enabled = this.quality !== 'low';
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (typeof THREE.ACESFilmicToneMapping !== 'undefined') {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
      }
      if (typeof THREE.sRGBEncoding !== 'undefined') {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }

      if (this.mountEl) {
        this.mountEl.innerHTML = '';
        this.mountEl.appendChild(this.renderer.domElement);
      }

      if (window.CSAMaterials && typeof window.CSAMaterials.getStudioEnvMap === 'function') {
        window.CSAMaterials.getStudioEnvMap(this.renderer);
      }
    } catch (err) {
      console.warn('WebGLRenderer unavailable, enabling static fallback:', err);
      this.webglAvailable = false;
      const notice = document.getElementById('webgl-fallback-notice');
      if (notice) notice.classList.add('visible');
    }

    // Build Studio Lighting & Procedural Workstation
    if (typeof window.setupRoomLighting === 'function') {
      this.roomLightCtrl = window.setupRoomLighting(this.scene, this.quality);
    }
    this.workstation = new window.ComputerWorkstation(this.scene);

    const interactDom = this.renderer ? this.renderer.domElement : (this.mountEl || document.body);
    this.cameraController = new window.CameraController(this.camera, interactDom, this.workstation);
    this.cameraController.playEntrance();
    this.screenIntegration = new window.ScreenIntegration(
      this.cssMountEl,
      this.workstation,
      this.cameraController
    );

    if (!this.webglAvailable) {
      this.screenIntegration.setFlatMode(true);
    }

    this._bindStageInteractions(interactDom);
    let orientTimer = null;
    const handleViewportChange = () => {
      this.onResize();
      clearTimeout(orientTimer);
      orientTimer = setTimeout(() => this.onResize(), 130);
    };
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('orientationchange', handleViewportChange);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this.onResize());
    }

    this._startLoop();
  }

  _bindStageInteractions(domEl) {
    const handleDeskTapAt = (clientX, clientY) => {
      if (!this.cameraController || this.cameraController.isMonitorFocused) return;
      if (this.cameraController.wasRecentDrag()) return;

      const rect = domEl.getBoundingClientRect();
      this.pointerNDC.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.pointerNDC.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.workstation.getInteractiveMeshes(), false);
      if (hits.length > 0) {
        const action = hits[0].object.userData.interactiveAction;
        if (action === 'tower-power') {
          this.toggleSystemPower();
          return;
        }
        if (action === 'focus-monitor') {
          this.cameraController.focusMonitor();
          return;
        }
      }
      if (this.cameraController.mode === 'DESK') {
        this.cameraController.focusMonitor();
      }
    };

    let lastTouchTapTime = 0;
    domEl.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') {
        lastTouchTapTime = performance.now();
        handleDeskTapAt(e.clientX, e.clientY);
      }
    });

    // Desk View raycast clicking (monitor, tower power button, desk click)
    domEl.addEventListener('click', (e) => {
      if (performance.now() - lastTouchTapTime < 450) return;
      handleDeskTapAt(e.clientX, e.clientY);
    });

    // Subtle pointer hover cursor feedback on Desk View
    domEl.addEventListener('pointermove', (e) => {
      if (!this.cameraController || this.cameraController.isMonitorFocused || !this.workstation) {
        domEl.style.cursor = '';
        return;
      }
      const rect = domEl.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.workstation.getInteractiveMeshes(), false);
      domEl.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    });
  }

  toggleSystemPower(forceState = null) {
    if (!this.workstation) return;
    const nextPower = forceState !== null ? Boolean(forceState) : !this.workstation.systemPowered;
    this.workstation.setSystemPowered(nextPower);
    if (this.roomLightCtrl) this.roomLightCtrl.setMonitorPowered(nextPower);
    if (this.screenIntegration) this.screenIntegration.setMonitorPower(nextPower);
    if (window.WorkstationAudio) window.WorkstationAudio.playPowerSwitch(nextPower);
    if (typeof this.onPowerStateChange === 'function') {
      this.onPowerStateChange(nextPower);
    }
    return nextPower;
  }

  cycleQuality() {
    const order = ['high', 'medium', 'low'];
    const next = order[(order.indexOf(this.quality) + 1) % order.length];
    this.setQuality(next);
    return next;
  }

  setQuality(quality) {
    if (!['high', 'medium', 'low'].includes(quality)) return;
    this.quality = quality;
    if (this.renderer) {
      this.renderer.setPixelRatio(this._dprLimit());
      this.renderer.shadowMap.enabled = this.quality !== 'low';
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
    if (this.roomLightCtrl) {
      this.roomLightCtrl.applyQuality(this.quality);
    }
  }

  onResize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    if (this.renderer) {
      this.renderer.setPixelRatio(this._dprLimit());
      this.renderer.setSize(w, h);
    }
    if (this.screenIntegration) {
      this.screenIntegration.resize(w, h);
    }
    if (this.cameraController) {
      this.cameraController.onResize();
    }
  }

  /**
   * Registers an interactive 3D hardware sub-scene canvas inside a CDX OS window.
   * Uses the single WebGLRenderer to blit rendered output into the window's 2D canvas.
   */
  registerSubSceneCanvas(id, controller, canvasEl) {
    if (!id || !controller || !canvasEl) return;

    this.unregisterSubSceneCanvas(id);
    this._themeSubSceneDark(controller.scene);
    const cleanup = this._attachSubCanvasControls(canvasEl, controller);
    this.subScenes.set(id, { id, controller, canvas: canvasEl, cleanup });
  }

  unregisterSubSceneCanvas(id) {
    const entry = this.subScenes.get(id);
    if (entry) {
      if (typeof entry.cleanup === 'function') entry.cleanup();
      if (entry.controller && typeof entry.controller.clearTimers === 'function') {
        entry.controller.clearTimers();
      }
      if (entry.controller && entry.controller.isDraggingComp !== undefined) {
        entry.controller.isDraggingComp = false;
        entry.controller.dragTargetComp = null;
      }
      this.subScenes.delete(id);
    }
  }

  _themeSubSceneDark(subScene) {
    if (!subScene || subScene.userData._cdxDarkThemed) return;
    subScene.userData._cdxDarkThemed = true;
    subScene.background = new THREE.Color(0x141820);
    subScene.fog = new THREE.FogExp2(0x141820, 0.015);
  }

  _attachSubCanvasControls(canvasEl, controller) {
    if (canvasEl.dataset.sub3dBound === '1' && typeof canvasEl._cdxSubCleanup === 'function') {
      return canvasEl._cdxSubCleanup;
    }
    canvasEl.dataset.sub3dBound = '1';

    let dragging = false;
    let activePointerId = null;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    canvasEl.style.touchAction = 'none';

    // Position camera properly from controller.orbitConfig on first bind
    if (!controller._cdxOrbit && controller.camera) {
      const cfg = controller.orbitConfig || {};
      const ip = cfg.initialPos || { x: 0.4, y: 6.8, z: 10.2 };
      const it = cfg.initialTarget || { x: 0, y: 0.2, z: 0 };
      const target = new THREE.Vector3(it.x, it.y, it.z);
      controller.camera.position.set(ip.x, ip.y, ip.z);
      controller.camera.lookAt(target);
      const offset = controller.camera.position.clone().sub(target);
      const radius = Math.max(2.5, offset.length());
      const phi = Math.acos(THREE.MathUtils.clamp(offset.y / radius, -0.99, 0.99));
      const theta = Math.atan2(offset.x, offset.z);
      controller._cdxOrbit = {
        target,
        radius,
        theta,
        phi,
        minDist: cfg.minDistance || 3.0,
        maxDist: cfg.maxDistance || 26
      };
    }

    const applyOrbit = () => {
      if (!controller._cdxOrbit || !controller.camera) return;
      const o = controller._cdxOrbit;
      const sinP = Math.sin(o.phi);
      controller.camera.position.set(
        o.target.x + o.radius * sinP * Math.sin(o.theta),
        o.target.y + o.radius * Math.cos(o.phi),
        o.target.z + o.radius * sinP * Math.cos(o.theta)
      );
      controller.camera.lookAt(o.target);
    };

    const rayAdapter = {
      raycaster: new THREE.Raycaster(),
      renderer: { domElement: canvasEl },
      orbit: {
        enabled: true,
        flyTo: (pos, tgt) => {
          if (!controller._cdxOrbit) return;
          if (tgt) controller._cdxOrbit.target.set(tgt.x, tgt.y, tgt.z);
          if (pos) {
            const diff = new THREE.Vector3(pos.x, pos.y, pos.z).sub(controller._cdxOrbit.target);
            controller._cdxOrbit.radius = Math.max(2.5, diff.length());
            controller._cdxOrbit.phi = Math.acos(THREE.MathUtils.clamp(diff.y / controller._cdxOrbit.radius, -0.99, 0.99));
            controller._cdxOrbit.theta = Math.atan2(diff.x, diff.z);
            applyOrbit();
          }
        }
      },
      raycast: (event, objects, recursive = true) => {
        if (!controller.camera || !objects || objects.length === 0 || !event) return [];
        const cw = Math.max(1, canvasEl.clientWidth || canvasEl.width);
        const ch = Math.max(1, canvasEl.clientHeight || canvasEl.height);
        const rect = canvasEl.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) return [];
        const localX = (typeof event.offsetX === 'number' && event.target === canvasEl)
          ? event.offsetX
          : ((event.clientX - rect.left) / Math.max(1, rect.width)) * cw;
        const localY = (typeof event.offsetY === 'number' && event.target === canvasEl)
          ? event.offsetY
          : ((event.clientY - rect.top) / Math.max(1, rect.height)) * ch;

        const ndcX = (localX / cw) * 2 - 1;
        const ndcY = -(localY / ch) * 2 + 1;
        if (!Number.isFinite(ndcX) || !Number.isFinite(ndcY)) return [];
        const ndc = new THREE.Vector2(ndcX, ndcY);
        rayAdapter.raycaster.setFromCamera(ndc, controller.camera);
        return rayAdapter.raycaster.intersectObjects(objects, recursive);
      }
    };

    const onPointerDown = (e) => {
      e.stopPropagation();
      if (dragging && activePointerId !== null) return;
      dragging = true;
      activePointerId = e.pointerId;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      rayAdapter.orbit.enabled = true;
      if (typeof canvasEl.setPointerCapture === 'function') {
        try { canvasEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
      // Allow interactive component dragging in labs like CPU Builder
      if (controller.isDraggingComp !== undefined && typeof controller.onPointerDown === 'function') {
        controller.onPointerDown(e, rayAdapter);
      }
    };

    const onWindowPointerMove = (e) => {
      if (!canvasEl.isConnected) return;
      if (dragging && e.pointerId === activePointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        moved += Math.hypot(dx, dy);
        lastX = e.clientX;
        lastY = e.clientY;

        if (!rayAdapter.orbit.enabled && typeof controller.onPointerMove === 'function') {
          controller.onPointerMove(e, rayAdapter);
        } else if (controller._cdxOrbit) {
          controller._cdxOrbit.theta -= dx * 0.008;
          controller._cdxOrbit.phi = THREE.MathUtils.clamp(
            controller._cdxOrbit.phi - dy * 0.0065,
            0.22,
            1.48
          );
          applyOrbit();
        }
      } else if (e.target === canvasEl && !dragging && typeof controller.onPointerMove === 'function') {
        controller.onPointerMove(e, rayAdapter);
      }
    };

    const endSubDrag = (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      if (!canvasEl.isConnected) {
        rayAdapter.orbit.enabled = true;
        return;
      }
      const tapThreshold = e.pointerType === 'touch' ? 14 : 6;
      if (moved < tapThreshold && controller.isDraggingComp === undefined && typeof controller.onPointerDown === 'function') {
        controller.onPointerDown(e, rayAdapter);
        if (window.WorkstationAudio) window.WorkstationAudio.playClick();
      }
      if (typeof controller.onPointerUp === 'function') {
        controller.onPointerUp(e, rayAdapter);
      }
      rayAdapter.orbit.enabled = true;
    };

    const onWheel = (e) => {
      if (!controller._cdxOrbit) return;
      e.preventDefault();
      e.stopPropagation();
      const o = controller._cdxOrbit;
      o.radius = THREE.MathUtils.clamp(
        o.radius + e.deltaY * 0.008,
        o.minDist || 3.0,
        o.maxDist || 26
      );
      applyOrbit();
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', endSubDrag);
    window.addEventListener('pointercancel', endSubDrag);
    canvasEl.addEventListener('wheel', onWheel, { passive: false });

    const cleanup = () => {
      dragging = false;
      activePointerId = null;
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', endSubDrag);
      window.removeEventListener('pointercancel', endSubDrag);
      canvasEl.removeEventListener('wheel', onWheel);
      canvasEl.dataset.sub3dBound = '';
      delete canvasEl._cdxSubCleanup;
    };
    canvasEl._cdxSubCleanup = cleanup;
    return cleanup;
  }

  _renderSubScenes(delta, elapsed) {
    if (this.subScenes.size === 0) return;

    const mainW = Math.max(1, window.innerWidth);
    const mainH = Math.max(1, window.innerHeight);
    const pr = this.renderer ? this.renderer.getPixelRatio() : this._dprLimit();
    const disconnectedIds = [];

    for (const [id, entry] of this.subScenes.entries()) {
      const { controller, canvas } = entry;
      if (!canvas.isConnected) {
        disconnectedIds.push(id);
        continue;
      }

      const winEl = canvas.closest('.os-window');
      if (winEl && (winEl.style.display === 'none' || winEl.classList.contains('minimizing'))) {
        continue;
      }

      if (typeof controller.onUpdate === 'function') {
        controller.onUpdate(delta, elapsed);
      }

      if (!this.renderer || !this.webglAvailable || !controller.scene || !controller.camera) {
        this._drawSubCanvasFallback(canvas, id);
        continue;
      }

      // Sync canvas bitmap dimensions using true OS-window CSS pixels (immune to CSS3D transform skew)
      const targetCssW = Math.max(160, Math.round(canvas.clientWidth || 320));
      const targetCssH = Math.max(140, Math.round(canvas.clientHeight || 220));
      const scaleOut = Math.min(pr, 1.5);
      const targetPxW = Math.max(1, Math.round(targetCssW * scaleOut));
      const targetPxH = Math.max(1, Math.round(targetCssH * scaleOut));
      if (canvas.width !== targetPxW || canvas.height !== targetPxH) {
        canvas.width = targetPxW;
        canvas.height = targetPxH;
      }

      // Fit within single main renderer logical dimensions
      const vw = Math.max(1, Math.min(targetCssW, mainW));
      const vh = Math.max(1, Math.min(targetCssH, mainH));
      const vy = Math.max(0, mainH - vh);

      const nextAspect = vw / vh;
      if (Number.isFinite(nextAspect) && Math.abs((controller.camera.aspect || 1) - nextAspect) > 0.02) {
        controller.camera.aspect = nextAspect;
        controller.camera.updateProjectionMatrix();
      }

      this.renderer.setScissorTest(true);
      this.renderer.setViewport(0, vy, vw, vh);
      this.renderer.setScissor(0, vy, vw, vh);
      this.renderer.clear();
      this.renderer.render(controller.scene, controller.camera);

      const ctx2d = canvas.getContext('2d');
      if (ctx2d && this.renderer.domElement.width > 0 && this.renderer.domElement.height > 0) {
        const srcW = Math.min(this.renderer.domElement.width, Math.max(1, Math.round(vw * pr)));
        const srcH = Math.min(this.renderer.domElement.height, Math.max(1, Math.round(vh * pr)));
        if (srcW > 0 && srcH > 0 && canvas.width > 0 && canvas.height > 0) {
          ctx2d.clearRect(0, 0, canvas.width, canvas.height);
          ctx2d.drawImage(
            this.renderer.domElement,
            0,
            0,
            srcW,
            srcH,
            0,
            0,
            canvas.width,
            canvas.height
          );
        }
      }
    }

    disconnectedIds.forEach((id) => this.unregisterSubSceneCanvas(id));

    if (this.renderer) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, mainW, mainH);
      this.renderer.setClearColor(0x000000, 0);
    }
  }

  _drawSubCanvasFallback(canvas, id) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#141820';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#3b4454';
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    ctx.fillStyle = '#d8a657';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`HARDWARE SCHEMATIC VIEW // ${id.toUpperCase()}`, canvas.width / 2, canvas.height / 2 - 6);
    ctx.fillStyle = '#9aa5b5';
    ctx.font = '12px monospace';
    ctx.fillText('Interactive telemetry active (2D fallback)', canvas.width / 2, canvas.height / 2 + 16);
  }

  _startLoop() {
    if (this.rafId !== null) return;
    this.clock.start();

    const tick = () => {
      this.rafId = window.requestAnimationFrame(tick);
      const delta = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      if (this.workstation) {
        this.workstation.update(delta, elapsed);
      }
      if (this.cameraController) {
        this.cameraController.update(delta);
      }

      // Render active sub-3D canvases inside open OS windows using this single WebGLRenderer
      this._renderSubScenes(delta, elapsed);

      // Render main workstation 3D world + synced CSS3D computer monitor
      if (this.renderer && this.webglAvailable) {
        this.renderer.render(this.scene, this.camera);
      }
      if (this.screenIntegration) {
        this.screenIntegration.render(this.camera);
      }

      // Measure actual FPS over 500ms windows
      this.fpsStats.frames++;
      const now = performance.now();
      if (now - this.fpsStats.lastSample >= 500) {
        const fps = Math.round((this.fpsStats.frames * 1000) / (now - this.fpsStats.lastSample));
        this.fpsStats.currentFps = fps;
        this.fpsStats.frames = 0;
        this.fpsStats.lastSample = now;
        if (typeof this.onFpsUpdate === 'function') {
          this.onFpsUpdate(fps);
        }
      }
    };

    tick();
  }
}

window.WorkstationSceneController = WorkstationSceneController;

// Real lighting & animation helpers for existing js/3d/*.js sub-scenes (single WebGLRenderer preserved)
window.CSASceneManager = {
  disposeObject3D: WorkstationSceneController.disposeObject3D,
  setupStudioLighting: (targetScene, opts = {}) => {
    if (!targetScene || targetScene.userData._cdxLit) return;
    targetScene.userData._cdxLit = true;
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x262d3a, 1.05);
    const key = new THREE.DirectionalLight(0xfff5e4, opts.keyIntensity ? Math.min(opts.keyIntensity, 1.8) : 1.45);
    key.position.set(5.5, 9.5, 7.5);
    const rim = new THREE.DirectionalLight(0xc8daf0, opts.rimIntensity ? Math.min(opts.rimIntensity, 1.1) : 0.75);
    rim.position.set(-6.0, 4.5, -5.0);
    const accent = new THREE.PointLight(0xd8a657, 0.45, 22);
    accent.position.set(0, 4.5, 3.5);
    targetScene.add(hemi, key, rim, accent);
  },
  attach: () => ({ orbit: null }),
  orbit: null,
  activeController: null,
  activeMount: null,
  quality: 'high'
};

window.sceneManager = window.CSASceneManager;

// GSAP-powered Promise-ready animation bridge for 3D lab controllers
window.csaAnim = {
  reducedMotion: false,
  _tagged: new Map(),
  _timers: new Map(),
  cancelTag(tag) {
    const list = this._tagged.get(tag);
    if (list) {
      list.forEach((tw) => {
        if (tw && typeof tw.kill === 'function') tw.kill();
      });
      this._tagged.delete(tag);
    }
    const timers = this._timers.get(tag);
    if (timers) {
      timers.forEach((id) => clearTimeout(id));
      this._timers.delete(tag);
    }
  },
  wait(seconds = 0.25, tag = 'default') {
    if (this.reducedMotion || seconds <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      const id = setTimeout(resolve, seconds * 1000);
      if (!this._timers.has(tag)) this._timers.set(tag, []);
      this._timers.get(tag).push(id);
    });
  },
  tween({ target, to, duration = 0.4, delay = 0, easing = 'power2.out', onComplete = null, tag = 'default' }) {
    if (!target || !to) {
      if (typeof onComplete === 'function') onComplete();
      return Promise.resolve();
    }
    if (typeof gsap === 'undefined' || this.reducedMotion) {
      Object.assign(target, to);
      if (typeof onComplete === 'function') onComplete();
      return Promise.resolve();
    }
    const easeMap = {
      easeOutBack: 'back.out(1.4)',
      easeOutCubic: 'power3.out',
      easeInOutCubic: 'power2.inOut'
    };
    return new Promise((resolve) => {
      const tw = gsap.to(target, {
        ...to,
        duration,
        delay,
        ease: easeMap[easing] || easing,
        onComplete: () => {
          if (typeof onComplete === 'function') onComplete();
          resolve();
        }
      });
      if (!this._tagged.has(tag)) this._tagged.set(tag, []);
      this._tagged.get(tag).push(tw);
    });
  }
};
