/**
 * CPU DETECTIVE X — CSS3DRenderer Screen Integration & Mobile/Tablet Responsive OS Mode
 * Renders CDX OS cleanly inside the 3D CRT monitor aperture on desktop (>= 1025px),
 * and automatically adapts CDX OS into crisp responsive viewport mode upon entering Monitor on mobile/tablet
 * so every icon, dropdown, window, and 3D lab stays 100% readable, touch-friendly, and properly anchored.
 */

class ScreenIntegration {
  constructor(cssMountEl, workstation, cameraController) {
    this.cssMountEl = cssMountEl;
    this.workstation = workstation;
    this.cameraController = cameraController;

    this.osScreenEl = document.getElementById('cdx-os-screen');
    this.focusShieldEl = document.getElementById('monitor-focus-shield');

    this.cssScene = new THREE.Scene();
    this.cssRenderer = null;
    this.cssObject = null;
    this.manualFlatMode = false;
    this.responsiveActive = false;
    this.webglForcedFlat = false;

    this._tmpPos = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();

    this._initCSS3D();
    this._bindEvents();
  }

  get isFlatMode() {
    return this.manualFlatMode || this.responsiveActive || this.webglForcedFlat;
  }

  isResponsiveViewport() {
    return window.innerWidth <= 1024 || window.innerHeight <= 620;
  }

  _initCSS3D() {
    if (typeof THREE.CSS3DRenderer === 'undefined' || typeof THREE.CSS3DObject === 'undefined') {
      this.webglForcedFlat = true;
      this._applyLayoutMode();
      return;
    }

    this.cssRenderer = new THREE.CSS3DRenderer();
    this.cssRenderer.setSize(window.innerWidth, window.innerHeight);
    this.cssRenderer.domElement.style.position = 'absolute';
    this.cssRenderer.domElement.style.top = '0';
    this.cssRenderer.domElement.style.left = '0';
    this.cssRenderer.domElement.style.pointerEvents = 'none';
    this.cssMountEl.innerHTML = '';
    this.cssMountEl.appendChild(this.cssRenderer.domElement);

    const screenW = (this.workstation && this.workstation.screenWidth) || 1.28;
    const cssScale = screenW / 1120;
    this.cssObject = new THREE.CSS3DObject(this.osScreenEl);
    this.cssObject.scale.set(cssScale, cssScale, cssScale);
    this.cssScene.add(this.cssObject);

    this.syncToMonitor();
    this._updateShieldState(false);
  }

  _bindEvents() {
    if (this.focusShieldEl) {
      let shieldTapStart = null;
      this.focusShieldEl.addEventListener('pointerdown', (e) => {
        shieldTapStart = { x: e.clientX, y: e.clientY };
      });
      this.focusShieldEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cameraController.focusMonitor();
      });
      this.focusShieldEl.addEventListener('pointerup', (e) => {
        if (e.pointerType === 'touch' && shieldTapStart) {
          const d = Math.hypot(e.clientX - shieldTapStart.x, e.clientY - shieldTapStart.y);
          shieldTapStart = null;
          if (d <= 16) {
            e.stopPropagation();
            this.cameraController.focusMonitor();
          }
        }
      });
    }

    this.cameraController.onFocusChange((focused, detail) => {
      const mode = (detail && detail.mode) || (focused ? 'MONITOR' : 'DESK');
      const enteringOrInside = focused || mode === 'APPROACH_MONITOR';
      const settledInside = focused && (mode === 'MONITOR' || mode === 'APP_FOCUS');

      this.responsiveActive = Boolean(settledInside && this.isResponsiveViewport());
      this._applyLayoutMode();
      this._updateShieldState(enteringOrInside);
    });
  }

  _updateShieldState(focused) {
    if (!this.focusShieldEl) return;
    if (focused || this.isFlatMode) {
      this.focusShieldEl.classList.remove('active');
    } else {
      this.focusShieldEl.classList.add('active');
    }
  }

  setFlatMode(enabled) {
    this.manualFlatMode = Boolean(enabled);
    this._applyLayoutMode();
  }

  _applyLayoutMode() {
    if (!this.osScreenEl) return;
    const flat = this.manualFlatMode || this.webglForcedFlat;
    const resp = this.responsiveActive && !flat;
    const activeOverlay = flat || resp;

    this.osScreenEl.classList.toggle('flat-fallback-mode', flat);
    this.osScreenEl.classList.toggle('responsive-os-mode', resp);

    if (activeOverlay) {
      if (this.osScreenEl.parentElement !== document.body) {
        document.body.appendChild(this.osScreenEl);
      }
      if (this.cssMountEl) this.cssMountEl.style.display = 'none';
    } else {
      if (this.cssMountEl) this.cssMountEl.style.display = '';
      if (this.cssObject && this.osScreenEl.parentElement !== this.cssRenderer?.domElement?.firstElementChild) {
        // Re-mount cleanly back onto the 3D CRT monitor aperture when returning to Desk View or desktop >= 1025px
        this.cssRenderer.domElement.innerHTML = '';
        this.cssScene = new THREE.Scene();
        const screenW = (this.workstation && this.workstation.screenWidth) || 1.28;
        const cssScale = screenW / 1120;
        this.cssObject = new THREE.CSS3DObject(this.osScreenEl);
        this.cssObject.scale.set(cssScale, cssScale, cssScale);
        this.cssScene.add(this.cssObject);
        this.syncToMonitor();
      }
    }

    this._updateShieldState(this.cameraController.isMonitorFocused || this.cameraController.mode === 'APPROACH_MONITOR');

    if (window.cdxOS && typeof window.cdxOS.onViewportChange === 'function') {
      window.cdxOS.onViewportChange();
    }
  }

  setMonitorPower(powered) {
    if (!this.osScreenEl) return;
    this.osScreenEl.classList.toggle('powered-off', !powered);
  }

  syncToMonitor() {
    if (!this.cssObject || this.isFlatMode) return;
    this.workstation.getScreenWorldTransform(this._tmpPos, this._tmpQuat);
    this.cssObject.position.copy(this._tmpPos);
    this.cssObject.quaternion.copy(this._tmpQuat);
  }

  resize(w, h) {
    if (this.cssRenderer) {
      this.cssRenderer.setSize(w, h);
    }
    const mode = this.cameraController ? this.cameraController.mode : 'DESK';
    const settledInside = this.cameraController && this.cameraController.isMonitorFocused && (mode === 'MONITOR' || mode === 'APP_FOCUS');
    const nextResp = Boolean(settledInside && this.isResponsiveViewport());
    if (nextResp !== this.responsiveActive) {
      this.responsiveActive = nextResp;
      this._applyLayoutMode();
    } else if (window.cdxOS && typeof window.cdxOS.onViewportChange === 'function') {
      window.cdxOS.onViewportChange();
    }
  }

  render(camera) {
    if (!this.cssRenderer || this.isFlatMode) return;
    this.syncToMonitor();
    this.cssRenderer.render(this.cssScene, camera);
  }
}

window.ScreenIntegration = ScreenIntegration;
