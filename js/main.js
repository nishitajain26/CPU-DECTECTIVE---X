/**
 * CPU DETECTIVE X — Main Workstation Bootstrap & Lifecycle Controller
 * Ensures clean black Boot Screen on every reload, explicit START audio unlock,
 * HUD mute + volume controls, physical mouse-click capture without duplicates,
 * keyboard typing 3D+audio feedback, and responsive fallbacks.
 */

(function () {
  let sceneCtrl = null;
  let osInstance = null;
  let isStarted = false;

  const bootScreen = document.getElementById('boot-screen');
  const bootFill = document.getElementById('boot-loader-fill');
  const bootStatus = document.getElementById('boot-status-line');
  const startBtn = document.getElementById('btn-start-system');

  const roomHud = document.getElementById('room-hud');
  const hintBar = document.getElementById('hud-hint-bar');
  const btnFocusToggle = document.getElementById('btn-hud-focus');
  const btnAppBack = document.getElementById('btn-hud-app-back');
  const btnFlatToggle = document.getElementById('btn-hud-flat');
  const btnMuteToggle = document.getElementById('btn-hud-mute');
  const hudVolSlider = document.getElementById('hud-volume-slider');
  const hudVolLabel = document.getElementById('hud-vol-label');
  const btnQualityToggle = document.getElementById('btn-hud-quality');
  const fpsBadge = document.getElementById('hud-fps');

  // Animated BIOS pre-check progress ticker on the black screen
  function runBootLoaderTicker() {
    if (!bootFill || !bootStatus) return;
    const steps = [
      { pct: 24, msg: 'CHECKING 64KB WORKSTATION MEMORY... OK' },
      { pct: 58, msg: 'MOUNTING 8085 BUS & LOGIC SUBSYSTEMS... OK' },
      { pct: 86, msg: 'CALIBRATING CRT DISPLAY & 3D DESK... OK' },
      { pct: 100, msg: 'READY. CLICK START TO INITIALIZE TERMINAL.' }
    ];
    let idx = 0;
    const stepNext = () => {
      if (idx >= steps.length) return;
      const s = steps[idx++];
      bootFill.style.width = `${s.pct}%`;
      bootStatus.textContent = s.msg;
      if (idx < steps.length) {
        setTimeout(stepNext, 180);
      }
    };
    stepNext();
  }

  function updateHudFocusState(focused, detail = {}) {
    const mode = detail.mode || (focused ? 'MONITOR' : 'DESK');
    const inApp = mode === 'APP_FOCUS';
    if (btnFocusToggle) {
      btnFocusToggle.textContent = focused ? '← Desk View' : 'Enter Monitor';
      btnFocusToggle.classList.toggle('primary', !focused);
    }
    if (btnAppBack) {
      btnAppBack.style.display = inApp ? 'inline-flex' : 'none';
    }
    if (hintBar) {
      const compactOs = sceneCtrl && sceneCtrl.screenIntegration && sceneCtrl.screenIntegration.isFlatMode;
      hintBar.textContent = inApp
        ? 'Inside App · Close (×) or press ESC for Desktop'
        : focused
        ? 'CDX OS Desktop · Click an icon or link · ESC for Desk'
        : 'Click anywhere _';
      hintBar.style.opacity = focused || compactOs ? '0' : '1';
      hintBar.style.display = focused ? 'none' : '';
    }
  }

  function startWorkstation() {
    if (isStarted) return;
    isStarted = true;

    if (typeof StorageManager !== 'undefined') StorageManager.init();
    if (window.WorkstationAudio) window.WorkstationAudio.unlockAndBoot(true);

    if (!sceneCtrl) {
      sceneCtrl = new window.WorkstationSceneController();
      sceneCtrl.init();

      const apps = window.buildCDXApplications({
        openApp: (id, args) => (osInstance ? osInstance.openAppById(id, args) : null)
      });

      osInstance = new window.CDXOperatingSystem({
        sceneController: sceneCtrl,
        applications: apps,
        onShutdown: () => shutdownToBootScreen()
      });
      window.cdxOS = osInstance;

      apps.forEach((a) => {
        const origMount = a.mount;
        a.mount = (el, ctx) =>
          origMount(el, {
            ...ctx,
            showToast: (msg) => osInstance.showToast(msg)
          });
      });

      sceneCtrl.onFpsUpdate = (fps) => {
        if (fpsBadge) fpsBadge.textContent = `${fps} FPS`;
      };

      if (sceneCtrl.cameraController) {
        sceneCtrl.cameraController.onFocusChange((focused, detail) => updateHudFocusState(focused, detail));
      }
    } else {
      sceneCtrl.toggleSystemPower(true);
      if (sceneCtrl.cameraController) sceneCtrl.cameraController.playEntrance();
    }

    // Fade out black screen smoothly into wide camera workstation reveal
    if (bootScreen) bootScreen.classList.add('hidden');
    if (roomHud) roomHud.classList.add('visible');
    if (hintBar) hintBar.classList.add('visible');
    updateHudFocusState(false);
  }

  function shutdownToBootScreen() {
    if (osInstance && osInstance.windowManager) {
      osInstance.windowManager.closeAll();
    }
    if (sceneCtrl) sceneCtrl.toggleSystemPower(false);
    if (bootScreen) bootScreen.classList.remove('hidden');
    if (roomHud) roomHud.classList.remove('visible');
    if (hintBar) hintBar.classList.remove('visible');

    setTimeout(() => {
      isStarted = false;
      if (sceneCtrl && sceneCtrl.cameraController && sceneCtrl.cameraController.isMonitorFocused) {
        sceneCtrl.cameraController.focusDesk();
      }
    }, 350);
  }

  function syncAudioUI({ muted, volume }) {
    if (btnMuteToggle) btnMuteToggle.textContent = muted ? 'Sound: Off' : 'Sound: On';
    const pct = muted ? 0 : Math.round((volume ?? 0.78) * 100);
    if (hudVolLabel) hudVolLabel.textContent = muted ? 'Muted' : `Vol ${pct}%`;
    if (hudVolSlider && document.activeElement !== hudVolSlider) {
      hudVolSlider.value = pct;
    }
  }

  function bindGlobalEvents() {
    if (startBtn) {
      startBtn.addEventListener('click', () => startWorkstation());
    }

    // Physical mouse-button press & release audio across entire UI + 3D workstation (capture phase prevents propagation drops)
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!isStarted || !window.WorkstationAudio) return;
        window.WorkstationAudio.playMouseDown(e.button);
      },
      true
    );

    window.addEventListener(
      'pointerup',
      (e) => {
        if (!isStarted || !window.WorkstationAudio) return;
        window.WorkstationAudio.playMouseUp(e.button);
      },
      true
    );

    // Fallback physical click ONLY for non-pointer triggers (Enter/Space/programmatic .click()), never duplicates pointerdown+up
    document.addEventListener(
      'click',
      (e) => {
        if (!isStarted || !window.WorkstationAudio) return;
        if (
          e.target.closest(
            'button, .os-desktop-icon, .cdx-btn, .bit-btn, .comp-pill-btn, .hud-btn, .start-menu-item, .start-action-btn, .taskbar-tab, select, #monitor-focus-shield'
          )
        ) {
          window.WorkstationAudio.playClick();
        }
      },
      true
    );

    if (btnFocusToggle) {
      btnFocusToggle.addEventListener('click', () => {
        if (!sceneCtrl || !sceneCtrl.cameraController) return;
        if (sceneCtrl.cameraController.isMonitorFocused) {
          sceneCtrl.cameraController.focusDesk();
        } else {
          sceneCtrl.cameraController.focusMonitor();
        }
      });
    }

    if (btnAppBack) {
      btnAppBack.addEventListener('click', () => {
        if (!sceneCtrl || !sceneCtrl.cameraController) return;
        if (osInstance && osInstance.windowManager && osInstance.windowManager.activeWindowId) {
          osInstance.windowManager.minimizeWindow(osInstance.windowManager.activeWindowId);
        } else {
          sceneCtrl.cameraController.exitApplicationFocus();
        }
      });
    }

    if (btnFlatToggle) {
      btnFlatToggle.addEventListener('click', () => {
        if (!sceneCtrl || !sceneCtrl.screenIntegration) return;
        const nextFlat = !sceneCtrl.screenIntegration.isFlatMode;
        sceneCtrl.screenIntegration.setFlatMode(nextFlat);
        btnFlatToggle.textContent = nextFlat ? '3D Desk Mode' : 'Fullscreen OS';
      });
    }

    if (btnMuteToggle) {
      btnMuteToggle.addEventListener('click', () => {
        if (window.WorkstationAudio) window.WorkstationAudio.toggleMute();
      });
    }

    if (hudVolSlider) {
      hudVolSlider.addEventListener('input', (e) => {
        if (window.WorkstationAudio) {
          window.WorkstationAudio.setVolume(Number(e.target.value) / 100);
        }
      });
    }

    if (window.WorkstationAudio) {
      window.WorkstationAudio.onChange(syncAudioUI);
    }

    if (btnQualityToggle) {
      btnQualityToggle.addEventListener('click', () => {
        if (!sceneCtrl) return;
        const q = sceneCtrl.cycleQuality();
        btnQualityToggle.textContent = `3D: ${q.charAt(0).toUpperCase() + q.slice(1)}`;
      });
    }

    // Physical keyboard typing animates 3D mechanical keys & plays recorded switch keystrokes
    window.addEventListener('keydown', (e) => {
      if (!isStarted) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startWorkstation();
        }
        return;
      }

      if (e.key === 'Escape' && sceneCtrl && sceneCtrl.cameraController) {
        const cam = sceneCtrl.cameraController;
        if (cam.mode === 'APP_FOCUS') {
          if (osInstance && osInstance.windowManager && osInstance.windowManager.activeWindowId) {
            osInstance.windowManager.minimizeWindow(osInstance.windowManager.activeWindowId);
          } else {
            cam.exitApplicationFocus();
          }
          return;
        }
        if (cam.isMonitorFocused || cam.mode === 'APPROACH_MONITOR') {
          cam.focusDesk();
          return;
        }
      }

      if (sceneCtrl && sceneCtrl.workstation) {
        sceneCtrl.workstation.triggerKeystroke();
      }
      if (window.WorkstationAudio && !e.repeat) {
        window.WorkstationAudio.playKeystroke();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    runBootLoaderTicker();
    bindGlobalEvents();
  });
})();
