/**
 * CPU DETECTIVE X — CDX OS Shell (Desktop Icons, Start Menu, Taskbar Clock & System Control)
 */

class CDXOperatingSystem {
  constructor({ sceneController, applications, onShutdown }) {
    this.sceneController = sceneController;
    this.apps = applications || [];
    this.onShutdown = onShutdown;

    this.desktopEl = document.getElementById('cdx-os-desktop');
    this.iconsContainerEl = document.getElementById('cdx-desktop-icons');
    this.windowLayerEl = document.getElementById('cdx-window-layer');
    this.taskbarTabsEl = document.getElementById('cdx-taskbar-tabs');
    this.startBtnEl = document.getElementById('btn-os-start');
    this.startMenuEl = document.getElementById('cdx-start-menu');
    this.clockEl = document.getElementById('cdx-os-clock');
    this.trayMuteBtn = document.getElementById('btn-tray-mute');
    this.trayVolSlider = document.getElementById('tray-volume-slider');
    this.toastEl = document.getElementById('cdx-os-toast');

    this.windowManager = new window.WindowManager(
      this.windowLayerEl,
      this.desktopEl,
      this.taskbarTabsEl,
      this.sceneController
    );

    this.selectedIconId = null;
    this.clockTimer = null;
    this.toastTimer = null;

    this._renderDesktopIcons();
    this._renderStartMenu();
    this._bindEvents();
    this._startClock();
  }

  _renderDesktopIcons() {
    if (!this.iconsContainerEl) return;
    this.iconsContainerEl.innerHTML = this.apps
      .map(
        (app) => `
      <button type="button" class="os-desktop-icon" data-app-id="${Helpers.escapeHtml(app.id)}" title="Open ${Helpers.escapeHtml(app.title)}">
        <span class="os-icon-glyph">${app.iconSvg}</span>
        <span class="os-icon-label">${Helpers.escapeHtml(app.desktopLabel || app.title)}</span>
      </button>
    `
      )
      .join('');
  }

  _renderStartMenu() {
    if (!this.startMenuEl) return;
    this.startMenuEl.innerHTML = `
      <div class="start-menu-banner">
        <strong>CDX OS — CPU DETECTIVE X</strong>
        <span>CSA WORKSTATION // v2.0</span>
      </div>
      <div class="start-menu-list">
        ${this.apps
          .map(
            (app) => `
          <button type="button" class="start-menu-item" data-start-app="${Helpers.escapeHtml(app.id)}">
            <span style="color:#d8a657;font-family:var(--font-mono);font-size:10px;min-width:44px;">${Helpers.escapeHtml(app.code)}</span>
            <span>${Helpers.escapeHtml(app.title)}</span>
          </button>
        `
          )
          .join('')}
      </div>
      <div class="start-menu-actions">
        <button type="button" class="start-action-btn" id="btn-start-desk-view">Desk View</button>
        <button type="button" class="start-action-btn" id="btn-start-mute">Mute</button>
        <button type="button" class="start-action-btn danger" id="btn-start-shutdown">Shut Down</button>
      </div>
    `;
  }

  _bindEvents() {
    // Quick links & controls inside default Win95 Welcome Showcase window
    const welcomeEl = document.getElementById('cdx-welcome-window');
    if (welcomeEl) {
      welcomeEl.addEventListener('click', (e) => {
        const link = e.target.closest('[data-welcome-app]');
        if (link) {
          this.openAppById(link.dataset.welcomeApp);
          this.closeStartMenu();
          return;
        }
        if (e.target.closest('#btn-welcome-close') || e.target.closest('#btn-welcome-min')) {
          welcomeEl.classList.add('hidden-welcome');
        }
      });
    }

    // Desktop Icons: clearly support BOTH single-click and double-click without duplicate windows
    if (this.iconsContainerEl) {
      this.iconsContainerEl.addEventListener('click', (e) => {
        const iconBtn = e.target.closest('.os-desktop-icon');
        if (!iconBtn) return;
        const appId = iconBtn.dataset.appId;
        this.selectIcon(appId);
        this.openAppById(appId);
        this.closeStartMenu();
      });

      this.iconsContainerEl.addEventListener('dblclick', (e) => {
        const iconBtn = e.target.closest('.os-desktop-icon');
        if (!iconBtn) return;
        if (window.WorkstationAudio) window.WorkstationAudio.playDoubleClick();
        this.openAppById(iconBtn.dataset.appId);
      });
    }

    // Clear selection / close start menu when clicking empty desktop wallpaper
    if (this.desktopEl) {
      this.desktopEl.addEventListener('pointerdown', (e) => {
        if (e.target === this.desktopEl) {
          this.selectIcon(null);
        }
        if (!e.target.closest('#cdx-start-menu') && !e.target.closest('#btn-os-start')) {
          this.closeStartMenu();
        }
      });
    }

    // Start Button & Menu Items
    if (this.startBtnEl) {
      this.startBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleStartMenu();
      });
    }

    if (this.startMenuEl) {
      this.startMenuEl.addEventListener('click', (e) => {
        const item = e.target.closest('[data-start-app]');
        if (item) {
          this.openAppById(item.dataset.startApp);
          this.closeStartMenu();
          return;
        }
        if (e.target.closest('#btn-start-desk-view')) {
          this.closeStartMenu();
          if (this.sceneController && this.sceneController.cameraController) {
            this.sceneController.cameraController.focusDesk();
          }
        } else if (e.target.closest('#btn-start-mute')) {
          if (window.WorkstationAudio) window.WorkstationAudio.toggleMute();
        } else if (e.target.closest('#btn-start-shutdown')) {
          this.closeStartMenu();
          if (typeof this.onShutdown === 'function') this.onShutdown();
        }
      });
    }

    if (this.trayMuteBtn) {
      this.trayMuteBtn.addEventListener('click', () => {
        if (window.WorkstationAudio) window.WorkstationAudio.toggleMute();
      });
    }

    if (this.trayVolSlider) {
      this.trayVolSlider.addEventListener('input', (e) => {
        if (window.WorkstationAudio) {
          window.WorkstationAudio.setVolume(Number(e.target.value) / 100);
        }
      });
    }

    if (window.WorkstationAudio) {
      window.WorkstationAudio.onChange(({ muted, volume }) => {
        if (this.trayMuteBtn) this.trayMuteBtn.textContent = muted ? 'MUTE' : 'SND';
        if (this.trayVolSlider) {
          const pct = muted ? 0 : Math.round(volume * 100);
          if (document.activeElement !== this.trayVolSlider) this.trayVolSlider.value = pct;
        }
        const smMute = document.getElementById('btn-start-mute');
        if (smMute) smMute.textContent = muted ? 'Unmute' : 'Mute';
      });
    }
  }

  selectIcon(appId) {
    this.selectedIconId = appId;
    if (!this.iconsContainerEl) return;
    this.iconsContainerEl.querySelectorAll('.os-desktop-icon').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.appId === appId);
    });
  }

  toggleStartMenu() {
    if (!this.startMenuEl) return;
    const isOpen = this.startMenuEl.classList.toggle('open');
    if (this.startBtnEl) this.startBtnEl.classList.toggle('open', isOpen);
  }

  closeStartMenu() {
    if (this.startMenuEl) this.startMenuEl.classList.remove('open');
    if (this.startBtnEl) this.startBtnEl.classList.remove('open');
  }

  openAppById(appId, launchArgs = null) {
    const appDef = this.apps.find((a) => a.id === appId);
    if (!appDef) return null;
    return this.windowManager.openApp(appDef, launchArgs);
  }

  showToast(message) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 2400);
  }

  _startClock() {
    const updateClock = () => {
      if (!this.clockEl) return;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      this.clockEl.textContent = `${hh}:${mm}:${ss}`;
    };
    updateClock();
    this.clockTimer = setInterval(updateClock, 1000);
  }
}

window.CDXOperatingSystem = CDXOperatingSystem;
