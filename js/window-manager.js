/**
 * CPU DETECTIVE X — CDX OS Window Manager
 * Supports dragging (CSS3D scale-calibrated), minimize, maximize/restore, focus z-ordering,
 * taskbar integration, and clean teardown of lazy-mounted app lifecycles on close.
 */

class WindowManager {
  constructor(windowLayerEl, desktopEl, taskbarTabsEl, sceneController) {
    this.layerEl = windowLayerEl;
    this.desktopEl = desktopEl;
    this.taskbarTabsEl = taskbarTabsEl;
    this.sceneController = sceneController;

    this.windows = new Map(); // id -> { id, app, el, tabEl, minimized, maximized, state, cleanup }
    this.topZ = 60;
    this.cascadeIndex = 0;
    this.activeWindowId = null;

    this._initDragging();
  }

  _initDragging() {
    let dragState = null;

    const onMove = (e) => {
      if (!dragState) return;
      const winObj = this.windows.get(dragState.id);
      if (!winObj || winObj.maximized) return;

      const deskRect = this.desktopEl.getBoundingClientRect();
      const scaleX = this.desktopEl.clientWidth / Math.max(1, deskRect.width);
      const scaleY = this.desktopEl.clientHeight / Math.max(1, deskRect.height);

      const dx = (e.clientX - dragState.startX) * scaleX;
      const dy = (e.clientY - dragState.startY) * scaleY;

      const maxX = Math.max(40, this.desktopEl.clientWidth - 160);
      const maxY = Math.max(40, this.desktopEl.clientHeight - 80);

      const nextLeft = Math.max(10, Math.min(maxX, dragState.origLeft + dx));
      const nextTop = Math.max(0, Math.min(maxY, dragState.origTop + dy));

      winObj.el.style.left = `${Math.round(nextLeft)}px`;
      winObj.el.style.top = `${Math.round(nextTop)}px`;
      dragState.moved = true;
    };

    const onUp = () => {
      if (dragState && dragState.moved) {
        const winObj = this.windows.get(dragState.id);
        if (winObj) this._syncCameraToWindow(winObj);
      }
      dragState = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    this._startDrag = (id, e) => {
      const winObj = this.windows.get(id);
      if (!winObj || winObj.maximized) return;
      if (e.target.closest('.os-win-btn')) return;

      this.focusWindow(id);
      dragState = {
        id,
        startX: e.clientX,
        startY: e.clientY,
        origLeft: parseFloat(winObj.el.style.left) || 0,
        origTop: parseFloat(winObj.el.style.top) || 0
      };
    };
  }

  openApp(appDef, launchArgs = null) {
    if (!appDef) return null;

    const existing = this.windows.get(appDef.id);
    if (existing) {
      if (existing.minimized) {
        this.restoreWindow(appDef.id);
      } else {
        this.focusWindow(appDef.id, true);
      }
      if (launchArgs && typeof existing.onLaunchArgs === 'function') {
        existing.onLaunchArgs(launchArgs);
      }
      return existing;
    }

    const offsetStep = (this.cascadeIndex % 6) * 24;
    this.cascadeIndex++;

    const deskW = this.desktopEl.clientWidth || 1120;
    const deskH = this.desktopEl.clientHeight || 770;
    const winW = Math.min(appDef.width || 860, deskW - 36);
    const winH = Math.min(appDef.height || 600, deskH - 28);
    const left = Math.max(24, Math.min(deskW - winW - 20, (appDef.x || 128) + offsetStep));
    const top = Math.max(14, Math.min(deskH - winH - 16, (appDef.y || 26) + offsetStep));

    const winEl = document.createElement('section');
    winEl.className = 'os-window opening';
    winEl.dataset.appId = appDef.id;
    winEl.style.width = `${winW}px`;
    winEl.style.height = `${winH}px`;
    winEl.style.left = `${left}px`;
    winEl.style.top = `${top}px`;

    winEl.innerHTML = `
      <header class="os-titlebar">
        <div class="os-title-left">
          <span class="os-title-badge">${Helpers.escapeHtml(appDef.code || 'APP')}</span>
          <span class="os-title-text">${Helpers.escapeHtml(appDef.title)}</span>
        </div>
        <div class="os-window-controls">
          <button type="button" class="os-win-btn min" title="Minimize" aria-label="Minimize window">_</button>
          <button type="button" class="os-win-btn max" title="Maximize" aria-label="Maximize window">□</button>
          <button type="button" class="os-win-btn close" title="Close" aria-label="Close window">×</button>
        </div>
      </header>
      <div class="os-window-body"></div>
    `;

    const bodyEl = winEl.querySelector('.os-window-body');
    const titlebar = winEl.querySelector('.os-titlebar');

    titlebar.addEventListener('pointerdown', (e) => this._startDrag(appDef.id, e));
    titlebar.addEventListener('dblclick', (e) => {
      if (!e.target.closest('.os-win-btn')) {
        if (window.WorkstationAudio) window.WorkstationAudio.playDoubleClick();
        this.toggleMaximize(appDef.id);
      }
    });
    winEl.addEventListener('pointerdown', () => this.focusWindow(appDef.id));

    winEl.querySelector('.os-win-btn.min').addEventListener('click', (e) => {
      e.stopPropagation();
      this.minimizeWindow(appDef.id);
    });
    winEl.querySelector('.os-win-btn.max').addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleMaximize(appDef.id);
    });
    winEl.querySelector('.os-win-btn.close').addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeWindow(appDef.id);
    });

    // Taskbar tab
    const tabEl = document.createElement('button');
    tabEl.type = 'button';
    tabEl.className = 'taskbar-tab';
    tabEl.dataset.appId = appDef.id;
    tabEl.innerHTML = `<span>${Helpers.escapeHtml(appDef.shortTitle || appDef.title)}</span>`;
    tabEl.addEventListener('click', () => {
      const w = this.windows.get(appDef.id);
      if (!w) return;
      if (w.minimized) {
        this.restoreWindow(appDef.id);
      } else if (this.activeWindowId === appDef.id) {
        this.minimizeWindow(appDef.id);
      } else {
        this.focusWindow(appDef.id);
      }
    });

    this.layerEl.appendChild(winEl);
    this.taskbarTabsEl.appendChild(tabEl);

    const winRecord = {
      id: appDef.id,
      app: appDef,
      el: winEl,
      bodyEl,
      tabEl,
      minimized: false,
      maximized: false,
      cleanup: null,
      onLaunchArgs: null
    };

    this.windows.set(appDef.id, winRecord);
    this.focusWindow(appDef.id);

    // Lazy mount app content & interactive controllers
    if (typeof appDef.mount === 'function') {
      const api = appDef.mount(bodyEl, {
        sceneController: this.sceneController,
        windowManager: this,
        launchArgs
      });
      if (typeof api === 'function') {
        winRecord.cleanup = api;
      } else if (api && typeof api === 'object') {
        winRecord.cleanup = api.cleanup || null;
        winRecord.onLaunchArgs = api.onLaunchArgs || null;
      }
    }

    if (window.WorkstationAudio) window.WorkstationAudio.playWindowOpen();
    return winRecord;
  }

  _getWindowScreenRect(win) {
    if (!win || !win.el) return null;
    const desktopW = this.desktopEl ? this.desktopEl.clientWidth || 1120 : 1120;
    const desktopH = this.desktopEl ? this.desktopEl.clientHeight || 804 : 804;
    const topBarOffset = 0;
    if (win.maximized) {
      return { appId: win.id, left: 0, top: topBarOffset, width: desktopW, height: desktopH };
    }
    return {
      appId: win.id,
      left: parseFloat(win.el.style.left) || 0,
      top: topBarOffset + (parseFloat(win.el.style.top) || 0),
      width: parseFloat(win.el.style.width) || win.el.offsetWidth || 860,
      height: parseFloat(win.el.style.height) || win.el.offsetHeight || 600
    };
  }

  _syncCameraToWindow(win) {
    const camCtrl = this.sceneController && this.sceneController.cameraController;
    const scr = this.sceneController && this.sceneController.screenIntegration;
    if (!camCtrl || (scr && scr.isFlatMode)) return;
    if (!win || win.minimized) {
      if (typeof camCtrl.exitApplicationFocus === 'function') camCtrl.exitApplicationFocus();
      return;
    }
    const rect = this._getWindowScreenRect(win);
    if (rect && typeof camCtrl.focusWindowRegion === 'function') {
      camCtrl.focusWindowRegion(rect);
    }
  }

  focusWindow(id, syncCamera = false) {
    const target = this.windows.get(id);
    if (!target) return;
    const changedActive = this.activeWindowId !== id;

    this.topZ++;
    this.activeWindowId = id;
    target.el.style.zIndex = String(this.topZ);

    this.windows.forEach((w, wid) => {
      const isActive = wid === id && !w.minimized;
      w.el.classList.toggle('active', isActive);
      w.tabEl.classList.toggle('active', isActive);
    });

    if (syncCamera || changedActive) {
      this._syncCameraToWindow(target);
    }
  }

  minimizeWindow(id) {
    const win = this.windows.get(id);
    if (!win || win.minimized) return;
    win.minimized = true;
    win.el.style.display = 'none';
    win.tabEl.classList.add('minimized');
    win.tabEl.classList.remove('active');

    if (this.activeWindowId === id) {
      this.activeWindowId = null;
      this._focusTopVisible();
    }
  }

  restoreWindow(id) {
    const win = this.windows.get(id);
    if (!win) return;
    win.minimized = false;
    win.el.style.display = 'flex';
    win.tabEl.classList.remove('minimized');
    this.focusWindow(id, true);
    if (window.WorkstationAudio) window.WorkstationAudio.playWindowOpen();
  }

  toggleMaximize(id) {
    const win = this.windows.get(id);
    if (!win) return;
    win.maximized = !win.maximized;
    win.el.classList.toggle('maximized', win.maximized);
    this.focusWindow(id, true);
  }

  closeWindow(id) {
    const win = this.windows.get(id);
    if (!win) return;

    if (this.sceneController) {
      this.sceneController.unregisterSubSceneCanvas(id);
    }
    if (typeof win.cleanup === 'function') {
      try {
        win.cleanup();
      } catch (e) {
        console.warn('Window cleanup warning:', e);
      }
    }

    win.el.remove();
    win.tabEl.remove();
    this.windows.delete(id);

    if (this.activeWindowId === id) {
      this.activeWindowId = null;
      this._focusTopVisible();
    }

    if (window.WorkstationAudio) window.WorkstationAudio.playWindowClose();
  }

  closeAll() {
    Array.from(this.windows.keys()).forEach((id) => this.closeWindow(id));
  }

  _focusTopVisible() {
    let bestId = null;
    let bestZ = -1;
    this.windows.forEach((w, wid) => {
      if (!w.minimized) {
        const z = parseInt(w.el.style.zIndex || '0', 10);
        if (z > bestZ) {
          bestZ = z;
          bestId = wid;
        }
      }
    });
    if (bestId) {
      this.focusWindow(bestId, true);
    } else {
      const camCtrl = this.sceneController && this.sceneController.cameraController;
      if (camCtrl && typeof camCtrl.exitApplicationFocus === 'function') {
        camCtrl.exitApplicationFocus();
      }
    }
  }
}

window.WindowManager = WindowManager;
