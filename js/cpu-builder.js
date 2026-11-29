/**
 * CPU DETECTIVE X — Interactive Build-Your-Own CPU 3D Sandbox
 * Place components, move (via buttons or 3D drag), rotate 90°, wire valid ports,
 * delete units/wires, reset, validate connections, simulate data flow & save/load designs.
 */

window.mountCPUBuilder = function mountCPUBuilder(container, { sceneController, showToast }) {
  const builder3D = window.cpuBuilder3D;
  const catalog = window.CPU_COMPONENTS_CATALOG || {};
  const STORAGE_KEY = 'cdx_saved_cpu_architecture_v2';

  let statusMsg = 'Reference Von Neumann CPU loaded. Add, move, rotate, connect ports, validate & simulate!';

  container.innerHTML = `
    <div class="app-shell">
      <div class="app-header">
        <div>
          <h2>CUSTOM CPU HARDWARE BUILDER (3D)</h2>
          <p>Add Modules, Move/Drag, Rotate, Connect Bus Ports, Validate & Simulate Data Flow</p>
        </div>
        <div class="cdx-btn-row">
          <button type="button" class="cdx-btn primary" id="btn-cbld-validate">Validate</button>
          <button type="button" class="cdx-btn ok" id="btn-cbld-sim">Simulate Flow</button>
          <button type="button" class="cdx-btn" id="btn-cbld-save">Save</button>
          <button type="button" class="cdx-btn" id="btn-cbld-load">Load</button>
          <button type="button" class="cdx-btn" id="btn-cbld-preset">Preset</button>
          <button type="button" class="cdx-btn danger" id="btn-cbld-reset">Reset</button>
        </div>
      </div>

      <div class="app-split-lab">
        <div class="app-card">
          <h3>3D Motherboard Sandbox (Click/Drag Chips & Ports or Orbit)</h3>
          <div class="cdx-sub3d-stage" style="height:255px;">
            <canvas id="cpubld-sub3d-canvas" class="cdx-sub3d-canvas"></canvas>
            <div class="cdx-sub3d-overlay">
              <span class="cdx-sub3d-badge" id="cbld-badge-units">UNITS: 0</span>
              <span class="cdx-sub3d-badge" id="cbld-badge-wires">BUS WIRES: 0</span>
            </div>
          </div>

          <div id="cbld-status-bar" style="margin-top:8px;font-family:var(--font-mono);font-size:11px;color:#f3d296;background:#161a21;padding:7px 9px;border:1px solid #303846;border-radius:3px;">
            ${Helpers.escapeHtml(statusMsg)}
          </div>

          <div style="margin-top:10px;" class="app-card">
            <h3>Add CPU Component</h3>
            <div class="cdx-btn-row" id="cbld-palette">
              ${Object.entries(catalog)
                .map(
                  ([key, spec]) =>
                    `<button type="button" class="cdx-btn" data-add-comp="${key}" title="${Helpers.escapeHtml(spec.name)}">+ ${Helpers.escapeHtml(spec.short)}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="app-card">
          <h3>Selected Component Transform</h3>
          <div id="cbld-selected-inspector" style="margin-bottom:8px;"></div>

          <div class="cdx-btn-row" style="margin-bottom:10px;">
            <button type="button" class="cdx-btn" data-nudge="-0.8,0">Move -X</button>
            <button type="button" class="cdx-btn" data-nudge="0.8,0">Move +X</button>
            <button type="button" class="cdx-btn" data-nudge="0,-0.8">Move -Z</button>
            <button type="button" class="cdx-btn" data-nudge="0,0.8">Move +Z</button>
            <button type="button" class="cdx-btn primary" id="btn-cbld-rotate">Rotate 90°</button>
            <button type="button" class="cdx-btn danger" id="btn-cbld-remove">Remove Unit</button>
          </div>

          <h3>Connect Component Ports</h3>
          <div class="app-grid-2" style="gap:6px;margin-bottom:6px;">
            <select id="sel-cbld-from" class="cdx-select"></select>
            <select id="sel-cbld-from-port" class="cdx-select"></select>
            <select id="sel-cbld-to" class="cdx-select"></select>
            <select id="sel-cbld-to-port" class="cdx-select"></select>
          </div>
          <div class="cdx-btn-row" style="margin-bottom:10px;">
            <button type="button" class="cdx-btn ok" id="btn-cbld-wire">Connect Bus Wire</button>
          </div>

          <h3>Placed Units & Active Bus Wires</h3>
          <div id="cbld-comp-list" style="max-height:76px;overflow-y:auto;display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;"></div>
          <div id="cbld-wire-list" style="max-height:80px;overflow-y:auto;font-family:var(--font-mono);font-size:10px;"></div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#cpubld-sub3d-canvas');
  let prevRefreshSide = null;
  let prevRefreshInsp = null;

  if (builder3D && sceneController) {
    if (!builder3D.scene) builder3D.initScene();
    sceneController.registerSubSceneCanvas('cpu-builder', builder3D, canvas);

    prevRefreshSide = builder3D.refreshSidePanels;
    prevRefreshInsp = builder3D.refreshInspectorPanel;
    builder3D.refreshSidePanels = () => refreshUI();
    builder3D.refreshInspectorPanel = () => {
      if (builder3D.simStatusText && !builder3D.simStatusText.includes('Click any')) {
        statusMsg = builder3D.simStatusText;
      }
      refreshUI();
    };
  }

  function populatePortDropdown(unitSelEl, portSelEl, preferDir) {
    if (!unitSelEl || !portSelEl || !builder3D) return;
    const comp = (builder3D.placedComponents || []).find((c) => c.uid === unitSelEl.value);
    if (!comp || !catalog[comp.type]) {
      portSelEl.innerHTML = '<option value="">No Ports</option>';
      return;
    }
    const ports = catalog[comp.type].ports || [];
    const prevPort = portSelEl.value;
    const sorted = [...ports].sort((a, b) => {
      const aMatch = a.dir === preferDir || a.dir === 'bidir' ? 0 : 1;
      const bMatch = b.dir === preferDir || b.dir === 'bidir' ? 0 : 1;
      return aMatch - bMatch;
    });
    portSelEl.innerHTML = sorted
      .map(
        (p) =>
          `<option value="${Helpers.escapeHtml(p.id)}" data-domain="${Helpers.escapeHtml(p.domain)}" data-dir="${Helpers.escapeHtml(p.dir)}">${Helpers.escapeHtml(p.label)} [${p.dir}/${p.domain}]</option>`
      )
      .join('');
    if (prevPort && sorted.some((p) => p.id === prevPort)) {
      portSelEl.value = prevPort;
    }
  }

  function refreshUI() {
    if (!builder3D || !container.isConnected) return;
    const comps = builder3D.placedComponents || [];
    const wires = builder3D.connections || [];

    const bU = container.querySelector('#cbld-badge-units');
    if (bU) bU.textContent = `UNITS: ${comps.length}`;
    const bW = container.querySelector('#cbld-badge-wires');
    if (bW) bW.textContent = `BUS WIRES: ${wires.length}`;

    const stEl = container.querySelector('#cbld-status-bar');
    if (stEl) stEl.textContent = statusMsg;

    const selUid = builder3D.selectedUid;
    const selComp = comps.find((c) => c.uid === selUid) || comps[0] || null;
    if (selComp && !builder3D.selectedUid) builder3D.selectedUid = selComp.uid;

    const inspEl = container.querySelector('#cbld-selected-inspector');
    if (inspEl) {
      if (!selComp) {
        inspEl.innerHTML = '<div style="font-size:11px;color:#8f9bad;">No component placed. Click + buttons to add units.</div>';
      } else {
        const spec = catalog[selComp.type] || { name: selComp.type, busWidth: '' };
        inspEl.innerHTML = `
          <div style="background:#161a21;padding:7px 9px;border:1px solid #353e4e;border-radius:3px;font-family:var(--font-mono);font-size:11px;">
            <strong style="color:#d8a657;">${Helpers.escapeHtml(selComp.uid)} — ${Helpers.escapeHtml(spec.name)}</strong>
            <div style="color:#9aa5b5;margin-top:3px;">
              Pos: (${selComp.x.toFixed(1)}, ${selComp.z.toFixed(1)}) | Yaw: ${Math.round((selComp.group ? selComp.group.rotation.y : selComp.rotY || 0) * (180 / Math.PI))}° | ${Helpers.escapeHtml(spec.busWidth || '')}
            </div>
          </div>
        `;
      }
    }

    const fromSel = container.querySelector('#sel-cbld-from');
    const toSel = container.querySelector('#sel-cbld-to');
    const fromPortSel = container.querySelector('#sel-cbld-from-port');
    const toPortSel = container.querySelector('#sel-cbld-to-port');
    if (fromSel && toSel) {
      const optionsHtml = comps
        .map((c) => `<option value="${Helpers.escapeHtml(c.uid)}">${Helpers.escapeHtml(c.uid)} (${Helpers.escapeHtml(c.type)})</option>`)
        .join('');
      const prevFrom = fromSel.value;
      const prevTo = toSel.value;
      fromSel.innerHTML = optionsHtml;
      toSel.innerHTML = optionsHtml;
      if (prevFrom && comps.some((c) => c.uid === prevFrom)) fromSel.value = prevFrom;
      if (prevTo && comps.some((c) => c.uid === prevTo)) toSel.value = prevTo;
      else if (comps.length > 1) toSel.selectedIndex = 1;
      populatePortDropdown(fromSel, fromPortSel, 'out');
      populatePortDropdown(toSel, toPortSel, 'in');
    }

    const listEl = container.querySelector('#cbld-comp-list');
    if (listEl) {
      listEl.innerHTML = comps
        .map(
          (c) =>
            `<button type="button" class="comp-pill-btn ${builder3D.selectedUid === c.uid ? 'active' : ''}" data-pick-comp="${Helpers.escapeHtml(c.uid)}" style="padding:3px 7px;">${Helpers.escapeHtml(c.uid)}</button>`
        )
        .join('');
    }

    const wireListEl = container.querySelector('#cbld-wire-list');
    if (wireListEl) {
      wireListEl.innerHTML =
        wires.length === 0
          ? '<div style="color:#8591a2;">No bus wires connected yet.</div>'
          : wires
              .map(
                (w, idx) => `
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding:4px 6px;border-bottom:1px solid #262c38;">
                <span>${Helpers.escapeHtml(w.fromUid)}.${Helpers.escapeHtml(w.fromPort)} -> ${Helpers.escapeHtml(w.toUid)}.${Helpers.escapeHtml(w.toPort)} [${Helpers.escapeHtml(w.domain)}]</span>
                <button type="button" class="cdx-btn danger" data-del-wire="${idx}" style="padding:1px 6px;font-size:10px;">×</button>
              </div>
            `
              )
              .join('');
    }
  }

  function validateDesign() {
    if (!builder3D) return;
    const comps = builder3D.placedComponents || [];
    const wires = builder3D.connections || [];
    const types = new Set(comps.map((c) => c.type));
    const missing = [];
    if (!types.has('PC')) missing.push('PC');
    if (!types.has('CU')) missing.push('Control Unit');
    if (!types.has('ALU')) missing.push('ALU');
    if (!types.has('ACC')) missing.push('Accumulator');
    if (wires.length < 3) missing.push('>= 3 Bus Connections');

    if (missing.length === 0) {
      statusMsg = `VALIDATION PASS: ${comps.length} units & ${wires.length} verified bus wires form a complete CPU datapath.`;
      if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
      if (showToast) showToast('CPU Architecture validation passed!');
    } else {
      statusMsg = `VALIDATION WARNING: Add missing items -> ${missing.join(', ')}.`;
    }
    refreshUI();
  }

  function pulseAllUserWires() {
    if (!builder3D || !builder3D.pulsesGroup || !builder3D.connections) return;
    builder3D.connections.forEach((conn) => {
      if (!conn.curve) return;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x78b78c })
      );
      builder3D.pulsesGroup.add(orb);
      builder3D.signalPulses.push({ mesh: orb, curve: conn.curve, progress: 0, speed: 1.45 });
    });
  }

  container.addEventListener('change', (e) => {
    if (e.target.id === 'sel-cbld-from') {
      populatePortDropdown(e.target, container.querySelector('#sel-cbld-from-port'), 'out');
    } else if (e.target.id === 'sel-cbld-to') {
      populatePortDropdown(e.target, container.querySelector('#sel-cbld-to-port'), 'in');
    }
  });

  container.addEventListener('click', (e) => {
    if (!builder3D) return;

    const addBtn = e.target.closest('[data-add-comp]');
    if (addBtn) {
      const created = builder3D.addComponent(addBtn.dataset.addComp);
      statusMsg = created ? `Added ${created.uid} (${created.type}) to workbench.` : 'Unable to add unit.';
      refreshUI();
      return;
    }

    const pickBtn = e.target.closest('[data-pick-comp]');
    if (pickBtn) {
      builder3D.selectComponent(pickBtn.dataset.pickComp);
      statusMsg = `Selected unit ${pickBtn.dataset.pickComp}.`;
      refreshUI();
      return;
    }

    const delWireBtn = e.target.closest('[data-del-wire]');
    if (delWireBtn) {
      const idx = parseInt(delWireBtn.dataset.delWire, 10);
      if (!Number.isNaN(idx) && builder3D.connections[idx]) {
        builder3D.connections.splice(idx, 1);
        builder3D.rebuildAllWires();
        statusMsg = 'Removed selected bus wire.';
        refreshUI();
      }
      return;
    }

    const nudgeBtn = e.target.closest('[data-nudge]');
    if (nudgeBtn && builder3D.selectedUid) {
      const comp = builder3D.placedComponents.find((c) => c.uid === builder3D.selectedUid);
      if (comp) {
        const [dx, dz] = nudgeBtn.dataset.nudge.split(',').map(Number);
        comp.x = Math.max(-7.5, Math.min(7.5, comp.x + dx));
        comp.z = Math.max(-5.2, Math.min(5.2, comp.z + dz));
        if (comp.group) comp.group.position.set(comp.x, 0, comp.z);
        if (typeof builder3D.rebuildAllWires === 'function') builder3D.rebuildAllWires();
        statusMsg = `Moved ${comp.uid} to (${comp.x.toFixed(1)}, ${comp.z.toFixed(1)}).`;
      }
      refreshUI();
      return;
    }

    if (e.target.closest('#btn-cbld-rotate')) {
      builder3D.rotateSelected();
      statusMsg = `Rotated ${builder3D.selectedUid || 'selected unit'} by 90°.`;
      refreshUI();
    } else if (e.target.closest('#btn-cbld-remove')) {
      const id = builder3D.selectedUid;
      builder3D.removeSelected();
      statusMsg = `Removed ${id || 'unit'} from workbench.`;
      refreshUI();
    } else if (e.target.closest('#btn-cbld-wire')) {
      const fromUid = container.querySelector('#sel-cbld-from').value;
      const toUid = container.querySelector('#sel-cbld-to').value;
      const fromPortSel = container.querySelector('#sel-cbld-from-port');
      const toPortSel = container.querySelector('#sel-cbld-to-port');
      const fromPort = fromPortSel.value;
      const toPort = toPortSel.value;
      const p1Opt = fromPortSel.selectedOptions[0];
      const p2Opt = toPortSel.selectedOptions[0];

      if (!fromUid || !toUid || fromUid === toUid || !fromPort || !toPort) {
        statusMsg = 'Select two distinct components and valid ports to wire.';
        refreshUI();
        return;
      }
      const domain1 = p1Opt ? p1Opt.dataset.domain : 'data';
      const domain2 = p2Opt ? p2Opt.dataset.domain : 'data';
      const dir1 = p1Opt ? p1Opt.dataset.dir : 'out';
      const dir2 = p2Opt ? p2Opt.dataset.dir : 'in';

      const check = builder3D.validateConnection(
        { uid: fromUid, portId: fromPort, domain: domain1, dir: dir1 },
        { uid: toUid, portId: toPort, domain: domain2, dir: dir2 }
      );
      if (!check.valid) {
        statusMsg = `Wire Rejected: ${check.reason}`;
        refreshUI();
        return;
      }

      builder3D.connectPorts(fromUid, fromPort, toUid, toPort, domain1);
      statusMsg = `Connected 3D bus wire: ${fromUid}.${fromPort} -> ${toUid}.${toPort} [${domain1}].`;
      if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
      refreshUI();
    } else if (e.target.closest('#btn-cbld-validate')) {
      validateDesign();
    } else if (e.target.closest('#btn-cbld-sim')) {
      const comps = builder3D.placedComponents || [];
      const wires = builder3D.connections || [];
      if (wires.length === 0) {
        statusMsg = 'No bus wires connected. Connect ports first or load Preset.';
        refreshUI();
        return;
      }
      if (comps.length >= 9 && typeof builder3D.runCustomCPUCycle === 'function') {
        builder3D.runCustomCPUCycle();
        statusMsg = builder3D.simStatusText || 'Simulating Fetch-Decode-Execute bus packets...';
      } else {
        pulseAllUserWires();
        statusMsg = `Demonstrating live signal flow across ${wires.length} connected bus wire(s).`;
      }
      if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
      refreshUI();
    } else if (e.target.closest('#btn-cbld-save')) {
      const uidToIdx = new Map();
      const components = (builder3D.placedComponents || []).map((c, idx) => {
        uidToIdx.set(c.uid, idx);
        return {
          type: c.type,
          x: c.x,
          z: c.z,
          rotY: c.group ? c.group.rotation.y : 0
        };
      });
      const connections = (builder3D.connections || [])
        .filter((w) => uidToIdx.has(w.fromUid) && uidToIdx.has(w.toUid))
        .map((w) => ({
          fromIdx: uidToIdx.get(w.fromUid),
          fromPort: w.fromPort,
          toIdx: uidToIdx.get(w.toUid),
          toPort: w.toPort,
          domain: w.domain
        }));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ components, connections }));
        statusMsg = `Saved ${components.length} units and ${connections.length} wires cleanly.`;
        if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
        if (showToast) showToast('Custom CPU configuration saved.');
      } catch (err) {
        statusMsg = 'Save failed: localStorage unavailable.';
      }
      refreshUI();
    } else if (e.target.closest('#btn-cbld-load')) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          statusMsg = 'No saved custom CPU found in localStorage yet.';
        } else {
          const data = JSON.parse(raw);
          builder3D._batchUpdating = true;
          let created = [];
          try {
            builder3D.resetWorkspace(false);
            created = (data.components || []).map((c) => builder3D.addComponent(c.type, c.x, c.z, c.rotY || 0));
            (data.connections || []).forEach((w) => {
              const cA = created[w.fromIdx];
              const cB = created[w.toIdx];
              if (cA && cB && w.fromPort && w.toPort) {
                builder3D.connectPorts(cA.uid, w.fromPort, cB.uid, w.toPort, w.domain || 'data');
              }
            });
          } finally {
            builder3D._batchUpdating = false;
          }
          builder3D.rebuildAllWires();
          statusMsg = `Loaded saved CPU (${created.filter(Boolean).length} units, ${builder3D.connections.length} wires).`;
          if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
        }
      } catch (err) {
        statusMsg = 'Failed to parse saved CPU configuration.';
      }
      refreshUI();
    } else if (e.target.closest('#btn-cbld-preset')) {
      builder3D.loadPredefinedArchitecture(false);
      statusMsg = 'Loaded Reference Von Neumann CPU Preset (all modules wired).';
      refreshUI();
    } else if (e.target.closest('#btn-cbld-reset')) {
      builder3D.resetWorkspace(false);
      statusMsg = 'Workspace reset cleanly. Add components from the palette to build from scratch.';
      refreshUI();
    }
  });

  refreshUI();

  return () => {
    if (builder3D) {
      if (prevRefreshSide) builder3D.refreshSidePanels = prevRefreshSide;
      if (prevRefreshInsp) builder3D.refreshInspectorPanel = prevRefreshInsp;
    }
    if (sceneController) sceneController.unregisterSubSceneCanvas('cpu-builder');
  };
};
