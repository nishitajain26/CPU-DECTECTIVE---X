/**
 * CPU DETECTIVE X — CDX OS Shell, Anchored Start Menu, Custom Select Dropdowns & Clock
 * Guarantees anchored viewport-clamped menus/dropdowns across desktop CSS3D, iOS Safari,
 * Android Chrome, and tablet viewports without vertical jumps or off-screen clipping.
 */

class CDXOperatingSystem {
  constructor({ sceneController, applications, onShutdown }) {
    this.sceneController = sceneController;
    this.apps = applications || [];
    this.onShutdown = onShutdown;

    this.osScreenEl = document.getElementById('cdx-os-screen');
    this.desktopEl = document.getElementById('cdx-os-desktop');
    this.iconsContainerEl = document.getElementById('cdx-desktop-icons');
    this.windowLayerEl = document.getElementById('cdx-window-layer');
    this.taskbarEl = document.getElementById('cdx-taskbar');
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

    this.selectMenuEl = null;
    this.activeSelectNative = null;
    this.activeSelectTrigger = null;
    this._selectObserver = null;
    this._isEnhancingSelects = false;
    this._selectRafId = 0;

    this._renderDesktopIcons();
    this._renderStartMenu();
    this._initFloatingSelectMenu();
    this._bindEvents();
    this._startClock();
  }

  _getScreenScale() {
    if (!this.osScreenEl) return { scaleX: 1, scaleY: 1, rect: { left: 0, top: 0, width: 1120, height: 840 } };
    const rect = this.osScreenEl.getBoundingClientRect();
    const cw = Math.max(1, this.osScreenEl.clientWidth || 1120);
    const ch = Math.max(1, this.osScreenEl.clientHeight || 840);
    return {
      scaleX: Math.max(0.05, rect.width / cw),
      scaleY: Math.max(0.05, rect.height / ch),
      rect,
      cw,
      ch
    };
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
            <span style="color:#0a246a;font-family:var(--font-mono);font-size:10px;min-width:42px;">${Helpers.escapeHtml(app.code)}</span>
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

  _positionStartMenu() {
    if (!this.startMenuEl || !this.startBtnEl || !this.osScreenEl) return;
    const { scaleX, scaleY, rect: sr, cw, ch } = this._getScreenScale();
    const tr = this.startBtnEl.getBoundingClientRect();

    const menuW = Math.min(288, Math.max(210, cw - 12));
    this.startMenuEl.style.width = `${Math.round(menuW)}px`;

    const trigLeft = (tr.left - sr.left) / scaleX;
    const trigTop = (tr.top - sr.top) / scaleY;
    const trigBottom = (tr.bottom - sr.top) / scaleY;

    const clampedLeft = Math.max(4, Math.min(cw - menuW - 4, trigLeft));
    this.startMenuEl.style.left = `${Math.round(clampedLeft)}px`;

    const spaceAbove = Math.max(80, trigTop - 6);
    const spaceBelow = Math.max(80, ch - trigBottom - 6);
    const listEl = this.startMenuEl.querySelector('.start-menu-list');
    const chromeH = 88; // banner + action buttons

    if (spaceAbove >= 160 || spaceAbove >= spaceBelow) {
      this.startMenuEl.style.top = 'auto';
      this.startMenuEl.style.bottom = `${Math.max(4, Math.round(ch - trigTop + 2))}px`;
      if (listEl) listEl.style.maxHeight = `${Math.max(96, Math.min(440, Math.floor(spaceAbove - chromeH)))}px`;
    } else {
      this.startMenuEl.style.bottom = 'auto';
      this.startMenuEl.style.top = `${Math.round(trigBottom + 2)}px`;
      if (listEl) listEl.style.maxHeight = `${Math.max(96, Math.min(440, Math.floor(spaceBelow - chromeH)))}px`;
    }
  }

  // =========================================================================
  // ANCHORED CUSTOM SELECT ENHANCER (Eliminates Mobile/CSS3D Select Jump Bugs)
  // =========================================================================
  _initFloatingSelectMenu() {
    if (!this.osScreenEl) return;
    this.selectMenuEl = document.createElement('div');
    this.selectMenuEl.id = 'cdx-floating-select-menu';
    this.selectMenuEl.setAttribute('role', 'listbox');
    this.osScreenEl.appendChild(this.selectMenuEl);

    if (this.windowLayerEl && typeof MutationObserver !== 'undefined') {
      this._selectObserver = new MutationObserver((mutations) => {
        if (this._isEnhancingSelects || this._selectRafId) return;
        let hasRelevantSelectMutation = false;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          const targetEl = m.target && m.target.nodeType === 1 ? m.target : null;
          if (targetEl && targetEl.closest && targetEl.closest('.cdx-select-trigger')) continue;
          if (targetEl && targetEl.tagName === 'SELECT' && targetEl.classList.contains('cdx-select')) {
            hasRelevantSelectMutation = true;
            break;
          }
          if (m.addedNodes && m.addedNodes.length > 0) {
            for (let j = 0; j < m.addedNodes.length; j++) {
              const node = m.addedNodes[j];
              if (node.nodeType === 1 && (node.matches('select.cdx-select') || (node.querySelector && node.querySelector('select.cdx-select')))) {
                hasRelevantSelectMutation = true;
                break;
              }
            }
          }
          if (hasRelevantSelectMutation) break;
        }
        if (!hasRelevantSelectMutation) return;

        this._selectRafId = requestAnimationFrame(() => {
          this._selectRafId = 0;
          this.enhanceSelects(this.windowLayerEl);
        });
      });
      this._observeSelects();
    }
  }

  _observeSelects() {
    if (!this._selectObserver || !this.windowLayerEl) return;
    this._selectObserver.observe(this.windowLayerEl, {
      childList: true,
      subtree: true
    });
  }

  enhanceSelects(root = this.windowLayerEl) {
    if (!root || this._isEnhancingSelects) return;
    this._isEnhancingSelects = true;
    if (this._selectObserver) this._selectObserver.disconnect();
    try {
      root.querySelectorAll('select.cdx-select').forEach((sel) => {
        if (!sel.isConnected) return;
        let wrap = sel.parentElement && sel.parentElement.classList.contains('cdx-select-wrap')
          ? sel.parentElement
          : null;

        if (!wrap) {
          wrap = document.createElement('div');
          wrap.className = 'cdx-select-wrap';
          if (sel.classList.contains('cdx-inline-select')) {
            wrap.classList.add('cdx-inline-select');
          }
          if (sel.style.width) {
            wrap.style.width = sel.style.width;
            sel.style.width = '100%';
          }
          sel.parentNode.insertBefore(wrap, sel);
          wrap.appendChild(sel);
          sel.classList.add('cdx-select-native-hidden');
          sel.tabIndex = -1;

          const trig = document.createElement('button');
          trig.type = 'button';
          trig.className = 'cdx-select-trigger';
          trig.setAttribute('aria-haspopup', 'listbox');
          trig.setAttribute('aria-expanded', 'false');
          trig.innerHTML = `<span class="cdx-select-label"></span><span class="cdx-select-arrow" aria-hidden="true">▼</span>`;
          wrap.appendChild(trig);

          trig.addEventListener('click', (e) => {
            e.stopPropagation();
            this.closeStartMenu();
            if (this.activeSelectTrigger === trig && this.selectMenuEl.classList.contains('open')) {
              this.closeSelectMenu();
            } else {
              this._openSelectMenu(sel, trig);
            }
          });

          sel.addEventListener('change', () => this._syncSelectTriggerLabel(sel, trig));
        }

        const trig = wrap.querySelector('.cdx-select-trigger');
        if (trig) this._syncSelectTriggerLabel(sel, trig);
      });
    } finally {
      this._isEnhancingSelects = false;
      this._observeSelects();
    }
  }

  _syncSelectTriggerLabel(sel, trig) {
    const labelEl = trig.querySelector('.cdx-select-label');
    if (!labelEl) return;
    const opt = sel.options[sel.selectedIndex] || sel.options[0];
    const nextText = opt ? opt.textContent : 'Select...';
    if (labelEl.textContent !== nextText) {
      labelEl.textContent = nextText;
    }
  }

  _openSelectMenu(sel, trig) {
    if (!this.selectMenuEl || !this.osScreenEl) return;
    this.closeSelectMenu();

    this.activeSelectNative = sel;
    this.activeSelectTrigger = trig;
    trig.setAttribute('aria-expanded', 'true');

    this.selectMenuEl.innerHTML = Array.from(sel.options)
      .map((opt, idx) => {
        const isSel = idx === sel.selectedIndex;
        return `<button type="button" class="cdx-select-opt ${isSel ? 'selected' : ''}" role="option" aria-selected="${isSel}" data-opt-idx="${idx}">${Helpers.escapeHtml(opt.textContent)}</button>`;
      })
      .join('');

    this.selectMenuEl.classList.add('open');

    const { scaleX, scaleY, rect: sr, cw, ch } = this._getScreenScale();
    const tr = trig.getBoundingClientRect();
    const taskbarH = this.taskbarEl ? this.taskbarEl.offsetHeight || 36 : 36;

    const trigLeft = (tr.left - sr.left) / scaleX;
    const trigTop = (tr.top - sr.top) / scaleY;
    const trigBottom = (tr.bottom - sr.top) / scaleY;
    const trigW = Math.max(140, tr.width / scaleX);

    const menuW = Math.min(Math.max(trigW, 185), cw - 16);
    const clampedLeft = Math.max(8, Math.min(cw - menuW - 8, trigLeft));

    this.selectMenuEl.style.width = `${Math.round(menuW)}px`;
    this.selectMenuEl.style.left = `${Math.round(clampedLeft)}px`;

    const maxBottom = ch - taskbarH - 6;
    const spaceBelow = Math.max(40, maxBottom - trigBottom - 4);
    const spaceAbove = Math.max(40, trigTop - 8);
    const naturalH = Math.min(260, Math.max(44, this.selectMenuEl.scrollHeight + 8));

    if (spaceBelow >= naturalH || spaceBelow >= spaceAbove) {
      const mh = Math.max(72, Math.min(260, Math.floor(spaceBelow)));
      this.selectMenuEl.style.top = `${Math.round(trigBottom + 2)}px`;
      this.selectMenuEl.style.bottom = 'auto';
      this.selectMenuEl.style.maxHeight = `${mh}px`;
    } else {
      const mh = Math.max(72, Math.min(260, Math.floor(spaceAbove)));
      this.selectMenuEl.style.top = 'auto';
      this.selectMenuEl.style.bottom = `${Math.round(ch - trigTop + 2)}px`;
      this.selectMenuEl.style.maxHeight = `${mh}px`;
    }
  }

  closeSelectMenu() {
    if (this.selectMenuEl) {
      this.selectMenuEl.classList.remove('open');
      this.selectMenuEl.innerHTML = '';
    }
    if (this.activeSelectTrigger) {
      this.activeSelectTrigger.setAttribute('aria-expanded', 'false');
    }
    this.activeSelectNative = null;
    this.activeSelectTrigger = null;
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

    // Floating Custom Select Option Selection
    if (this.selectMenuEl) {
      this.selectMenuEl.addEventListener('click', (e) => {
        const optBtn = e.target.closest('[data-opt-idx]');
        if (!optBtn || !this.activeSelectNative) return;
        e.stopPropagation();
        const idx = parseInt(optBtn.dataset.optIdx, 10);
        if (!Number.isNaN(idx) && this.activeSelectNative.options[idx]) {
          this.activeSelectNative.selectedIndex = idx;
          this._syncSelectTriggerLabel(this.activeSelectNative, this.activeSelectTrigger);
          this.activeSelectNative.dispatchEvent(new Event('change', { bubbles: true }));
        }
        this.closeSelectMenu();
      });
    }

    // Close Start menu & custom select menus when clicking/tapping ANYWHERE outside
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (this.startMenuEl && this.startMenuEl.classList.contains('open')) {
          if (!e.target.closest('#cdx-start-menu') && !e.target.closest('#btn-os-start')) {
            this.closeStartMenu();
          }
        }
        if (this.selectMenuEl && this.selectMenuEl.classList.contains('open')) {
          if (!e.target.closest('#cdx-floating-select-menu') && !e.target.closest('.cdx-select-trigger')) {
            this.closeSelectMenu();
          }
        }
      },
      true
    );

    // Desktop Icons: tap/click opens cleanly without double trigger race
    if (this.iconsContainerEl) {
      this.iconsContainerEl.addEventListener('click', (e) => {
        const iconBtn = e.target.closest('.os-desktop-icon');
        if (!iconBtn) return;
        const appId = iconBtn.dataset.appId;
        this.selectIcon(appId);
        this.openAppById(appId);
        this.closeStartMenu();
        this.closeSelectMenu();
      });

      this.iconsContainerEl.addEventListener('dblclick', (e) => {
        const iconBtn = e.target.closest('.os-desktop-icon');
        if (!iconBtn) return;
        if (window.WorkstationAudio) window.WorkstationAudio.playDoubleClick();
        this.openAppById(iconBtn.dataset.appId);
      });
    }

    // Clear icon selection on empty desktop tap
    if (this.desktopEl) {
      this.desktopEl.addEventListener('pointerdown', (e) => {
        if (e.target === this.desktopEl) {
          this.selectIcon(null);
        }
      });
      this.desktopEl.addEventListener(
        'scroll',
        () => {
          this.closeSelectMenu();
        },
        true
      );
    }

    // Start Button & Menu Items
    if (this.startBtnEl) {
      this.startBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeSelectMenu();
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

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeSelectMenu();
        this.closeStartMenu();
      }
    });
  }

  onViewportChange() {
    this.closeSelectMenu();
    if (this.startMenuEl && this.startMenuEl.classList.contains('open')) {
      this._positionStartMenu();
    }
    if (this.windowManager && typeof this.windowManager.reclampAllWindows === 'function') {
      this.windowManager.reclampAllWindows();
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
    if (isOpen) {
      this._positionStartMenu();
    }
  }

  closeStartMenu() {
    if (this.startMenuEl) this.startMenuEl.classList.remove('open');
    if (this.startBtnEl) this.startBtnEl.classList.remove('open');
  }

  openAppById(appId, launchArgs = null) {
    const appDef = this.apps.find((a) => a.id === appId);
    if (!appDef) return null;
    this.closeSelectMenu();
    const rec = this.windowManager.openApp(appDef, launchArgs);
    this.enhanceSelects(this.windowLayerEl);
    return rec;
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
