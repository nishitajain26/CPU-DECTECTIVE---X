/**
 * CPU DETECTIVE X — Responsive & Reference-Calibrated Camera Rig (IMG_2016.mp4 Choreography)
 * Preserves exact desktop framing (w >= 1180) while dynamically adapting FOV, bounding distance,
 * touch orbit + pinch-to-zoom, tap tolerances, and spline curves across 320px-1024px portrait/landscape.
 */

class CameraController {
  constructor(camera, domElement, workstation) {
    this.camera = camera;
    this.domElement = domElement;
    this.workstation = workstation;

    this.mode = 'LOADING'; // 'LOADING' | 'REVEAL' | 'DESK' | 'APPROACH_MONITOR' | 'MONITOR' | 'APP_FOCUS' | 'RETURN_DESK'
    this.isMonitorFocused = false;
    this.isTransitioning = false;
    this.focusedAppRect = null;
    this.listeners = new Set();
    this._timeline = null;
    this._userAdjustedZoom = false;

    this.monitorFov = 31.5;
    this.appFocusFov = 29.5;

    const cfg = this._getResponsiveDeskConfig();
    this.deskTarget = new THREE.Vector3(0.06, cfg.targetY, 0.08);
    this.deskFov = cfg.deskFov;

    this.spherical = {
      radius: cfg.radius,
      targetRadius: cfg.radius,
      theta: cfg.theta,
      targetTheta: cfg.theta,
      phi: cfg.phi,
      targetPhi: cfg.phi
    };

    this.pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
    this.parallaxBlend = 0;
    this.drag = {
      active: false,
      pointerId: null,
      pointerType: 'mouse',
      lastX: 0,
      lastY: 0,
      movedDist: 0,
      pinchLastDist: 0
    };
    this._activePointers = new Map();

    // Initial slightly elevated studio approach pose behind black boot curtain
    const factor = cfg.radius / 13.4;
    this.animProxy = {
      px: 7.4 * factor,
      py: 7.4 * factor,
      pz: 10.6 * factor,
      tx: this.deskTarget.x,
      ty: this.deskTarget.y,
      tz: this.deskTarget.z,
      fov: cfg.deskFov + 2
    };
    this.currentLookAt = this.deskTarget.clone();

    this._applyLoadingPose();
    this._bindEvents();
  }

  _getResponsiveDeskConfig() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;

    // Exact preservation of desktop / laptop framing (>= 1180x640)
    if (w >= 1180 && h >= 640) {
      return { deskFov: 28, radius: 13.4, theta: 0.63, phi: 1.04, targetY: 0.24, compact: false };
    }

    // Mobile Portrait, Tablet Portrait, Tablet Landscape & Short Mobile Landscape
    const deskFov = aspect < 0.72 ? 38 : aspect < 1.0 ? 35 : h <= 520 ? 32 : 30;
    const fovRad = THREE.MathUtils.degToRad(deskFov);
    const tanHalfV = Math.tan(fovRad / 2);
    const tanHalfH = tanHalfV * Math.max(0.36, aspect);

    // Bounding span of full workstation + chair + plant (~4.5w x ~2.9h world units)
    const reqWidthR = 2.26 / (tanHalfH * 0.79);
    const reqHeightR = 1.48 / (tanHalfV * 0.74);
    const radius = THREE.MathUtils.clamp(Math.max(reqWidthR, reqHeightR), 11.8, 22.8);
    const targetY = aspect < 0.85 ? 0.14 : h <= 520 ? 0.15 : 0.22;

    return { deskFov, radius, theta: 0.63, phi: 1.04, targetY, compact: true };
  }

  onFocusChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _notifyFocus() {
    const detail = {
      focused: this.isMonitorFocused,
      mode: this.mode,
      appId: this.focusedAppRect ? this.focusedAppRect.appId : null
    };
    this.listeners.forEach((cb) => {
      try {
        cb(this.isMonitorFocused, detail);
      } catch (e) {
        // Ignore listener error
      }
    });
  }

  _killTimeline() {
    if (this._timeline && typeof this._timeline.kill === 'function') {
      this._timeline.kill();
      this._timeline = null;
    }
  }

  _syncProxyFromCamera() {
    this.animProxy.px = this.camera.position.x;
    this.animProxy.py = this.camera.position.y;
    this.animProxy.pz = this.camera.position.z;
    this.animProxy.tx = this.currentLookAt.x;
    this.animProxy.ty = this.currentLookAt.y;
    this.animProxy.tz = this.currentLookAt.z;
    this.animProxy.fov = this.camera.fov;
  }

  _applyProxyToCamera() {
    this.camera.position.set(this.animProxy.px, this.animProxy.py, this.animProxy.pz);
    this.currentLookAt.set(this.animProxy.tx, this.animProxy.ty, this.animProxy.tz);
    if (Math.abs(this.camera.fov - this.animProxy.fov) > 0.01) {
      this.camera.fov = this.animProxy.fov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this.currentLookAt);
  }

  _applyLoadingPose() {
    this.camera.position.set(this.animProxy.px, this.animProxy.py, this.animProxy.pz);
    this.camera.fov = this.animProxy.fov;
    this.camera.updateProjectionMatrix();
    this.currentLookAt.set(this.animProxy.tx, this.animProxy.ty, this.animProxy.tz);
    this.camera.lookAt(this.currentLookAt);
  }

  _computeDeskPosition(theta, phi, radius, outVec = new THREE.Vector3()) {
    const sinPhi = Math.sin(phi);
    outVec.set(
      this.deskTarget.x + radius * sinPhi * Math.sin(theta),
      this.deskTarget.y + radius * Math.cos(phi),
      this.deskTarget.z + radius * sinPhi * Math.cos(theta)
    );
    return outVec;
  }

  _getPinchDist() {
    const pts = Array.from(this._activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  _bindEvents() {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') {
        this.pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        this.pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      }

      if (this._activePointers.has(e.pointerId)) {
        this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.mode !== 'DESK' || this.isTransitioning) return;

      // Two-finger pinch zoom on touch devices
      if (this._activePointers.size === 2) {
        const dist = this._getPinchDist();
        if (this.drag.pinchLastDist > 0 && dist > 0) {
          const delta = this.drag.pinchLastDist - dist;
          this.spherical.targetRadius = THREE.MathUtils.clamp(
            this.spherical.targetRadius + delta * 0.032,
            4.2,
            24.5
          );
          this._userAdjustedZoom = true;
          this.drag.movedDist += Math.abs(delta);
        }
        this.drag.pinchLastDist = dist;
        return;
      }

      if (this.drag.active && this.drag.pointerId === e.pointerId) {
        const dx = e.clientX - this.drag.lastX;
        const dy = e.clientY - this.drag.lastY;
        this.drag.movedDist += Math.hypot(dx, dy);
        this.drag.lastX = e.clientX;
        this.drag.lastY = e.clientY;

        this.spherical.targetTheta = THREE.MathUtils.clamp(
          this.spherical.targetTheta - dx * 0.0042,
          -0.65,
          1.05
        );
        this.spherical.targetPhi = THREE.MathUtils.clamp(
          this.spherical.targetPhi - dy * 0.0034,
          0.74,
          1.36
        );
      }
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'DESK' || this.isTransitioning) return;
      this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this._activePointers.size === 1) {
        this.drag.active = true;
        this.drag.pointerId = e.pointerId;
        this.drag.pointerType = e.pointerType || 'mouse';
        this.drag.lastX = e.clientX;
        this.drag.lastY = e.clientY;
        this.drag.movedDist = 0;
        this.drag.pinchLastDist = 0;
      } else if (this._activePointers.size === 2) {
        this.drag.active = false;
        this.drag.pinchLastDist = this._getPinchDist();
      }
    });

    const clearPointer = (e) => {
      this._activePointers.delete(e.pointerId);
      if (this.drag.pointerId === e.pointerId) {
        this.drag.active = false;
        this.drag.pointerId = null;
      }
      if (this._activePointers.size < 2) {
        this.drag.pinchLastDist = 0;
      }
    };
    window.addEventListener('pointerup', clearPointer);
    window.addEventListener('pointercancel', clearPointer);

    this.domElement.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'DESK' || this.isTransitioning) return;
        e.preventDefault();
        this.spherical.targetRadius = THREE.MathUtils.clamp(
          this.spherical.targetRadius + e.deltaY * 0.005,
          4.2,
          24.5
        );
        this._userAdjustedZoom = true;
      },
      { passive: false }
    );
  }

  wasRecentDrag() {
    const threshold = this.drag.pointerType === 'touch' ? 16 : 6;
    return this.drag.movedDist > threshold;
  }

  _getScreenDimensions() {
    return {
      screenW: (this.workstation && this.workstation.screenWidth) || 1.28,
      screenH: (this.workstation && this.workstation.screenHeight) || 0.96
    };
  }

  _getScreenBasis() {
    const screenPos = new THREE.Vector3();
    const screenQuat = new THREE.Quaternion();
    this.workstation.getScreenWorldTransform(screenPos, screenQuat);

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(screenQuat).normalize();
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(screenQuat).normalize();
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(screenQuat).normalize();
    return { screenPos, screenQuat, right, up, normal };
  }

  _getMonitorFocusPose(targetFov = this.monitorFov) {
    const { screenPos, normal } = this._getScreenBasis();
    const { screenW, screenH } = this._getScreenDimensions();
    const fovRad = THREE.MathUtils.degToRad(targetFov);
    const aspect = Math.max(0.35, this.camera.aspect || 1.333);

    const targetFill = aspect < 0.85 ? 0.90 : 0.94;
    const distH = (screenH / 2) / (Math.tan(fovRad / 2) * targetFill);
    const tanHalfH = Math.tan(fovRad / 2) * aspect;
    const distW = (screenW / 2) / (tanHalfH * targetFill);
    const idealDist = Math.max(distH, distW);

    const camPos = screenPos.clone().addScaledVector(normal, idealDist);
    return { camPos, lookTarget: screenPos, normal, idealDist };
  }

  _getAppWindowPose(rect, targetFov = this.appFocusFov) {
    const { screenPos, right, up, normal } = this._getScreenBasis();
    const { screenW } = this._getScreenDimensions();
    const cssScale = screenW / 1120;

    const wPx = Math.max(360, Math.min(1120, rect.width || 860));
    const hPx = Math.max(260, Math.min(820, rect.height || 600));
    const cxPx = (rect.left || 0) + wPx / 2;
    const cyPx = (rect.top || 0) + hPx / 2;

    const offsetX = (cxPx - 560) * cssScale;
    const offsetY = (420 - cyPx) * cssScale;

    const lookTarget = screenPos
      .clone()
      .addScaledVector(right, offsetX)
      .addScaledVector(up, offsetY);

    const worldW = wPx * cssScale;
    const worldH = hPx * cssScale;
    const fovRad = THREE.MathUtils.degToRad(targetFov);
    const aspect = Math.max(0.35, this.camera.aspect || 1.333);

    const targetFill = aspect < 0.85 ? 0.90 : 0.93;
    const distH = (worldH / 2) / (Math.tan(fovRad / 2) * targetFill);
    const tanHalfH = Math.tan(fovRad / 2) * aspect;
    const distW = (worldW / 2) / (tanHalfH * targetFill);
    const dist = Math.max(0.45, Math.max(distH, distW));

    const camPos = lookTarget.clone().addScaledVector(normal, dist);
    return { camPos, lookTarget, normal, dist };
  }

  /**
   * Stage 1 Reveal: Gentle architectural studio settle onto centered desk
   */
  playEntrance() {
    this._killTimeline();
    this.mode = 'REVEAL';
    this.isMonitorFocused = false;
    this.focusedAppRect = null;
    this.isTransitioning = true;
    this.drag.active = false;
    this.parallaxBlend = 0;
    this._userAdjustedZoom = false;

    const cfg = this._getResponsiveDeskConfig();
    this.deskFov = cfg.deskFov;
    this.deskTarget.set(0.06, cfg.targetY, 0.08);
    this.spherical.targetRadius = cfg.radius;
    this.spherical.targetTheta = cfg.theta;
    this.spherical.targetPhi = cfg.phi;

    const factor = cfg.radius / 13.4;
    this.animProxy = {
      px: 7.4 * factor,
      py: 7.4 * factor,
      pz: 10.6 * factor,
      tx: this.deskTarget.x,
      ty: this.deskTarget.y,
      tz: this.deskTarget.z,
      fov: cfg.deskFov + 2
    };
    this._applyProxyToCamera();

    const destPos = this._computeDeskPosition(
      this.spherical.targetTheta,
      this.spherical.targetPhi,
      this.spherical.targetRadius
    );

    const finish = () => {
      this._timeline = null;
      this.isTransitioning = false;
      this.mode = 'DESK';
      this.spherical.theta = this.spherical.targetTheta;
      this.spherical.phi = this.spherical.targetPhi;
      this.spherical.radius = this.spherical.targetRadius;
      this.pointer.smoothX = 0;
      this.pointer.smoothY = 0;
      this.parallaxBlend = 0;
      this.camera.position.copy(destPos);
      this.currentLookAt.copy(this.deskTarget);
      this.camera.fov = this.deskFov;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.currentLookAt);
      this._notifyFocus();
    };

    if (typeof gsap === 'undefined') {
      finish();
      return;
    }

    const tl = gsap.timeline({
      onUpdate: () => this._applyProxyToCamera(),
      onComplete: finish
    });

    tl.to(this.animProxy, {
      px: destPos.x,
      py: destPos.y,
      pz: destPos.z,
      tx: this.deskTarget.x,
      ty: this.deskTarget.y,
      tz: this.deskTarget.z,
      fov: this.deskFov,
      duration: 1.35,
      ease: 'power3.out'
    });

    this._timeline = tl;
  }

  /**
   * Stage 2 Monitor Entry (Continuous spline curve calibrated across desktop, tablet & portrait mobile)
   */
  focusMonitor() {
    if (this.mode === 'MONITOR' || this.mode === 'APPROACH_MONITOR') return;
    this._killTimeline();

    const wasInsideApp = this.mode === 'APP_FOCUS';
    this.mode = 'APPROACH_MONITOR';
    this.focusedAppRect = null;
    this.isTransitioning = true;
    this.drag.active = false;
    this._activePointers.clear();
    this.parallaxBlend = 0;
    this._syncProxyFromCamera();
    if (!wasInsideApp) this._notifyFocus();

    const { camPos, lookTarget, normal } = this._getMonitorFocusPose(this.monitorFov);

    const done = () => {
      this._timeline = null;
      this.isTransitioning = false;
      this.isMonitorFocused = true;
      this.mode = 'MONITOR';
      this.camera.position.copy(camPos);
      this.camera.fov = this.monitorFov;
      this.camera.updateProjectionMatrix();
      this.currentLookAt.copy(lookTarget);
      this.camera.lookAt(this.currentLookAt);
      this._notifyFocus();
    };

    if (typeof gsap === 'undefined') {
      done();
      return;
    }

    if (wasInsideApp) {
      const tl = gsap.timeline({
        onUpdate: () => this._applyProxyToCamera(),
        onComplete: done
      });
      tl.to(this.animProxy, {
        px: camPos.x,
        py: camPos.y,
        pz: camPos.z,
        tx: lookTarget.x,
        ty: lookTarget.y,
        tz: lookTarget.z,
        fov: this.monitorFov,
        duration: 0.62,
        ease: 'power3.inOut'
      });
      this._timeline = tl;
      return;
    }

    const startPos = this.camera.position.clone();
    const startTarget = this.currentLookAt.clone();
    const startFov = this.camera.fov;

    const aspect = Math.max(0.38, this.camera.aspect || 1.333);
    const frontDist = aspect < 0.9
      ? THREE.MathUtils.clamp(2.25 / (Math.tan(THREE.MathUtils.degToRad(34) / 2) * aspect * 0.80), 3.4, 6.2)
      : 3.25;
    const scaleFactor = frontDist / 3.25;

    const swingPos = new THREE.Vector3(3.15 * scaleFactor, 2.30 * Math.max(1, scaleFactor * 0.85), 6.25 * scaleFactor);
    const swingTarget = new THREE.Vector3(0.02, 0.56, 0.04);

    const frontDeskPos = lookTarget.clone().addScaledVector(normal, frontDist);
    frontDeskPos.y = aspect < 0.9 ? 0.72 : 0.78;
    const frontDeskTarget = new THREE.Vector3(lookTarget.x, lookTarget.y - 0.14, lookTarget.z);

    const posCurve = new THREE.CatmullRomCurve3(
      [startPos, swingPos, frontDeskPos, camPos.clone()],
      false,
      'centripetal',
      0.5
    );
    const targetCurve = new THREE.CatmullRomCurve3(
      [startTarget, swingTarget, frontDeskTarget, lookTarget.clone()],
      false,
      'centripetal',
      0.5
    );

    const tmpPos = new THREE.Vector3();
    const tmpTgt = new THREE.Vector3();
    const splineState = { u: 0 };

    const tl = gsap.to(splineState, {
      u: 1,
      duration: aspect < 0.9 ? 1.85 : 2.35,
      ease: 'power3.inOut',
      onUpdate: () => {
        const u = THREE.MathUtils.clamp(splineState.u, 0, 1);
        posCurve.getPoint(u, tmpPos);
        targetCurve.getPoint(u, tmpTgt);
        this.camera.position.copy(tmpPos);
        this.currentLookAt.copy(tmpTgt);
        this.camera.fov = THREE.MathUtils.lerp(startFov, this.monitorFov, u);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(this.currentLookAt);
      },
      onComplete: done
    });

    this._timeline = tl;
  }

  /**
   * Stage 3 In-OS Application Focus
   */
  focusWindowRegion(rect) {
    if (!rect) return;
    if (this.mode === 'DESK' || this.mode === 'REVEAL' || this.mode === 'RETURN_DESK') {
      this.focusedAppRect = { ...rect };
      return;
    }

    const osEl = document.getElementById('cdx-os-screen');
    if (osEl && (osEl.classList.contains('responsive-os-mode') || osEl.classList.contains('flat-fallback-mode'))) {
      this.focusedAppRect = { ...rect };
      this.mode = 'APP_FOCUS';
      this.isMonitorFocused = true;
      this._notifyFocus();
      return;
    }

    this._killTimeline();
    this.focusedAppRect = { ...rect };
    this.mode = 'APPROACH_MONITOR';
    this.isTransitioning = true;
    this.isMonitorFocused = true;
    this.drag.active = false;
    this.parallaxBlend = 0;
    this._syncProxyFromCamera();

    const { camPos, lookTarget } = this._getAppWindowPose(this.focusedAppRect, this.appFocusFov);

    const done = () => {
      this._timeline = null;
      this.isTransitioning = false;
      this.isMonitorFocused = true;
      this.mode = 'APP_FOCUS';
      this.camera.position.copy(camPos);
      this.camera.fov = this.appFocusFov;
      this.camera.updateProjectionMatrix();
      this.currentLookAt.copy(lookTarget);
      this.camera.lookAt(this.currentLookAt);
      this._notifyFocus();
    };

    if (typeof gsap === 'undefined') {
      done();
      return;
    }

    const tl = gsap.timeline({
      onUpdate: () => this._applyProxyToCamera(),
      onComplete: done
    });

    tl.to(this.animProxy, {
      px: camPos.x,
      py: camPos.y,
      pz: camPos.z,
      tx: lookTarget.x,
      ty: lookTarget.y,
      tz: lookTarget.z,
      fov: this.appFocusFov,
      duration: 0.62,
      ease: 'power3.inOut'
    });

    this._timeline = tl;
  }

  exitApplicationFocus() {
    if (this.mode !== 'APP_FOCUS' && !this.focusedAppRect) return;
    const osEl = document.getElementById('cdx-os-screen');
    if (osEl && (osEl.classList.contains('responsive-os-mode') || osEl.classList.contains('flat-fallback-mode'))) {
      this.focusedAppRect = null;
      this.mode = 'MONITOR';
      this.isMonitorFocused = true;
      this._notifyFocus();
      return;
    }
    this.focusMonitor();
  }

  /**
   * Smooth Spline Exit back to responsive centered isometric desk composition
   */
  focusDesk() {
    if (
      !this.isMonitorFocused &&
      this.mode !== 'APPROACH_MONITOR' &&
      this.mode !== 'MONITOR' &&
      this.mode !== 'APP_FOCUS'
    ) {
      return;
    }
    this._killTimeline();

    const cfg = this._getResponsiveDeskConfig();
    this.deskFov = cfg.deskFov;
    this.deskTarget.set(0.06, cfg.targetY, 0.08);
    if (!this._userAdjustedZoom) {
      this.spherical.targetRadius = cfg.radius;
    }

    this.isMonitorFocused = false;
    this.focusedAppRect = null;
    this.isTransitioning = true;
    this.mode = 'RETURN_DESK';
    this.drag.active = false;
    this._activePointers.clear();
    this.parallaxBlend = 0;
    this._notifyFocus();

    const { lookTarget, normal } = this._getMonitorFocusPose(this.monitorFov);
    const startPos = this.camera.position.clone();
    const startTarget = this.currentLookAt.clone();
    const startFov = this.camera.fov;

    const aspect = Math.max(0.38, this.camera.aspect || 1.333);
    const frontDist = aspect < 0.9
      ? THREE.MathUtils.clamp(2.25 / (Math.tan(THREE.MathUtils.degToRad(34) / 2) * aspect * 0.80), 3.4, 6.2)
      : 3.25;
    const scaleFactor = frontDist / 3.25;

    const frontDeskPos = lookTarget.clone().addScaledVector(normal, frontDist);
    frontDeskPos.y = aspect < 0.9 ? 0.72 : 0.78;
    const frontDeskTarget = new THREE.Vector3(lookTarget.x, lookTarget.y - 0.14, lookTarget.z);
    const swingPos = new THREE.Vector3(3.15 * scaleFactor, 2.30 * Math.max(1, scaleFactor * 0.85), 6.25 * scaleFactor);

    const destPos = this._computeDeskPosition(
      this.spherical.targetTheta,
      this.spherical.targetPhi,
      this.spherical.targetRadius
    );
    const destTarget = this.deskTarget.clone();

    const done = () => {
      this._timeline = null;
      this.isTransitioning = false;
      this.mode = 'DESK';
      this.spherical.theta = this.spherical.targetTheta;
      this.spherical.phi = this.spherical.targetPhi;
      this.spherical.radius = this.spherical.targetRadius;
      this.pointer.smoothX = 0;
      this.pointer.smoothY = 0;
      this.parallaxBlend = 0;
      this.camera.position.copy(destPos);
      this.camera.fov = this.deskFov;
      this.camera.updateProjectionMatrix();
      this.currentLookAt.copy(destTarget);
      this.camera.lookAt(this.currentLookAt);
      this._notifyFocus();
    };

    if (typeof gsap === 'undefined') {
      done();
      return;
    }

    const posCurve = new THREE.CatmullRomCurve3(
      [startPos, frontDeskPos, swingPos, destPos.clone()],
      false,
      'centripetal',
      0.5
    );
    const targetCurve = new THREE.CatmullRomCurve3(
      [startTarget, frontDeskTarget, new THREE.Vector3(0.02, 0.56, 0.04), destTarget.clone()],
      false,
      'centripetal',
      0.5
    );

    const tmpPos = new THREE.Vector3();
    const tmpTgt = new THREE.Vector3();
    const splineState = { u: 0 };

    const tl = gsap.to(splineState, {
      u: 1,
      duration: 1.45,
      ease: 'power3.inOut',
      onUpdate: () => {
        const u = THREE.MathUtils.clamp(splineState.u, 0, 1);
        posCurve.getPoint(u, tmpPos);
        targetCurve.getPoint(u, tmpTgt);
        this.camera.position.copy(tmpPos);
        this.currentLookAt.copy(tmpTgt);
        this.camera.fov = THREE.MathUtils.lerp(startFov, this.deskFov, u);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(this.currentLookAt);
      },
      onComplete: done
    });

    this._timeline = tl;
  }

  onResize() {
    const cfg = this._getResponsiveDeskConfig();
    this.deskFov = cfg.deskFov;
    this.deskTarget.set(0.06, cfg.targetY, 0.08);
    if (!this._userAdjustedZoom) {
      this.spherical.targetRadius = cfg.radius;
    }

    if (this.isTransitioning) return;

    if (this.mode === 'APP_FOCUS' && this.focusedAppRect) {
      const { camPos, lookTarget } = this._getAppWindowPose(this.focusedAppRect, this.appFocusFov);
      this.camera.fov = this.appFocusFov;
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(camPos);
      this.currentLookAt.copy(lookTarget);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'MONITOR') {
      const { camPos, lookTarget } = this._getMonitorFocusPose(this.monitorFov);
      this.camera.fov = this.monitorFov;
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(camPos);
      this.currentLookAt.copy(lookTarget);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'DESK') {
      this.camera.fov = this.deskFov;
      this.camera.updateProjectionMatrix();
    }
  }

  update(delta) {
    if (this.isTransitioning || this.mode === 'LOADING') return;

    if (this.mode === 'APP_FOCUS' && this.focusedAppRect) {
      const { camPos, lookTarget } = this._getAppWindowPose(this.focusedAppRect, this.appFocusFov);
      this.camera.position.lerp(camPos, Math.min(1, delta * 10));
      this.currentLookAt.lerp(lookTarget, Math.min(1, delta * 10));
      if (Math.abs(this.camera.fov - this.appFocusFov) > 0.01) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.appFocusFov, Math.min(1, delta * 10));
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    if (this.mode === 'MONITOR') {
      const { camPos, lookTarget } = this._getMonitorFocusPose(this.monitorFov);
      this.camera.position.lerp(camPos, Math.min(1, delta * 12));
      this.currentLookAt.lerp(lookTarget, Math.min(1, delta * 12));
      if (Math.abs(this.camera.fov - this.monitorFov) > 0.01) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.monitorFov, Math.min(1, delta * 12));
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    const damp = 1 - Math.exp(-8 * Math.min(0.05, delta));
    this.spherical.theta += (this.spherical.targetTheta - this.spherical.theta) * damp;
    this.spherical.phi += (this.spherical.targetPhi - this.spherical.phi) * damp;
    this.spherical.radius += (this.spherical.targetRadius - this.spherical.radius) * damp;

    this.parallaxBlend = Math.min(1, this.parallaxBlend + delta * 1.4);
    this.pointer.smoothX += (this.pointer.x - this.pointer.smoothX) * damp * 0.7;
    this.pointer.smoothY += (this.pointer.y - this.pointer.smoothY) * damp * 0.7;

    if (this.workstation && typeof this.workstation.setMouseOffset === 'function') {
      this.workstation.setMouseOffset(this.pointer.smoothX, this.pointer.smoothY);
    }

    const px = this.pointer.smoothX * this.parallaxBlend;
    const py = this.pointer.smoothY * this.parallaxBlend;

    const parallaxTheta = this.spherical.theta + px * 0.045;
    const parallaxPhi = this.spherical.phi + py * 0.025;

    const nextPos = this._computeDeskPosition(parallaxTheta, parallaxPhi, this.spherical.radius);
    this.camera.position.copy(nextPos);
    this.currentLookAt.set(
      this.deskTarget.x + px * 0.04,
      this.deskTarget.y - py * 0.025,
      this.deskTarget.z
    );
    this.camera.lookAt(this.currentLookAt);
  }
}

window.CameraController = CameraController;
