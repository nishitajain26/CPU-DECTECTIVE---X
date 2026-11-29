/**
 * CPU DETECTIVE X — CSS3DRenderer Screen Integration & Mobile/Flat OS Mode
 * Binds the live HTML/CSS CDX OS element cleanly to the 3D CRT monitor aperture.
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
    this.isFlatMode = false;

    this._tmpPos = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();

    this._initCSS3D();
    this._bindEvents();
  }

  _initCSS3D() {
    if (typeof THREE.CSS3DRenderer === 'undefined' || typeof THREE.CSS3DObject === 'undefined') {
      // Fallback safely to flat responsive OS view if CSS3DRenderer fails to load
      this.setFlatMode(true);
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

    // Target 3D plane matches workstation aperture; DOM element is 1120px x 840px
    const screenW = (this.workstation && this.workstation.screenWidth) || 1.48;
    const cssScale = screenW / 1120;
    this.cssObject = new THREE.CSS3DObject(this.osScreenEl);
    this.cssObject.scale.set(cssScale, cssScale, cssScale);
    this.cssScene.add(this.cssObject);

    this.syncToMonitor();
    this._updateShieldState(false);
  }

  _bindEvents() {
    if (this.focusShieldEl) {
      this.focusShieldEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cameraController.focusMonitor();
      });
    }

    this.cameraController.onFocusChange((focused, detail) => {
      const enteringOrInside = focused || (detail && detail.mode === 'APPROACH_MONITOR');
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
    this.isFlatMode = Boolean(enabled);
    if (!this.osScreenEl) return;

    if (this.isFlatMode) {
      this.osScreenEl.classList.add('flat-fallback-mode');
      if (this.osScreenEl.parentElement !== document.body) {
        document.body.appendChild(this.osScreenEl);
      }
      if (this.cssMountEl) this.cssMountEl.style.display = 'none';
    } else if (this.cssRenderer && this.cssObject) {
      this.osScreenEl.classList.remove('flat-fallback-mode');
      if (this.cssMountEl) this.cssMountEl.style.display = '';
      // Re-attach back inside CSS3D DOM tree cleanly
      this._initCSS3D();
    }

    this._updateShieldState(this.cameraController.isMonitorFocused);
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
    if (this.cssRenderer && !this.isFlatMode) {
      this.cssRenderer.setSize(w, h);
    }
  }

  render(camera) {
    if (!this.cssRenderer || this.isFlatMode) return;
    this.syncToMonitor();
    this.cssRenderer.render(this.cssScene, camera);
  }
}

window.ScreenIntegration = ScreenIntegration;
