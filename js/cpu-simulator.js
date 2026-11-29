/**
 * CPU DETECTIVE X — Interactive 3D CPU Architecture Lab
 * 12 Clickable Architecture Units, General-Purpose Registers, Address/Data/Control Buses,
 * Live Fetch -> Decode -> Execute Animation, Step / Run / Pause / Reset Controls.
 */

window.mountCPUSimulatorLab = function mountCPUSimulatorLab(container, { sceneController, showToast }) {
  const ARCH_COMPONENTS = [
    { id: 'ALU', name: 'Arithmetic Logic Unit', bus: 'Internal Data Bus', desc: 'Executes 8-bit integer arithmetic, Boolean operations, rotates, and shifts.' },
    { id: 'CU', name: 'Control Unit', bus: 'Control Bus', desc: 'Decodes opcodes from IR and asserts timing signals (RD, WR, ALE, PC_INC).' },
    { id: 'ACC', name: 'Accumulator (A)', bus: 'Internal Data Bus', desc: 'Primary 8-bit working register feeding one ALU port and receiving outputs.' },
    { id: 'PC', name: 'Program Counter', bus: 'Address Bus', desc: '16-bit pointer tracking the memory address of the next instruction fetch.' },
    { id: 'IR', name: 'Instruction Register', bus: 'Data / Control', desc: 'Latches the fetched opcode byte during M1 machine cycle for decoding.' },
    { id: 'REGS', name: 'General Purpose Registers', bus: 'Internal Bus', desc: 'High-speed scratchpad storage bank (B, C, D, E, H, L pairs).' },
    { id: 'MAR', name: 'Memory Address Register', bus: 'Address Bus', desc: 'Drives target address onto the 16-bit unidirectional Address Bus.' },
    { id: 'MDR', name: 'Memory Data Register', bus: 'Data Bus', desc: 'Buffers bidirectional 8-bit data transfers between CPU and RAM.' },
    { id: 'FLAGS', name: 'Status Flag Register', bus: 'ALU Feedback', desc: 'Stores S, Z, AC, P, CY processor condition bits after ALU execution.' },
    { id: 'ADDR_BUS', name: 'Address Bus (16-bit)', bus: 'Unidirectional A0–A15', desc: 'Routes 16-bit memory addresses from CPU to system RAM (64 KB range).' },
    { id: 'DATA_BUS', name: 'Data Bus (8-bit)', bus: 'Bidirectional D0–D7', desc: 'Carries instructions and operands between CPU registers and memory.' },
    { id: 'CTRL_BUS', name: 'Control Bus', bus: 'RD / WR / CLK / IO', desc: 'Synchronizes read, write, interrupt acknowledge, and clock strobes.' }
  ];

  const sim = window.CPUDatapathSimulator ? new window.CPUDatapathSimulator('__headless__') : null;
  if (sim) sim.render = () => {};
  const explorer3D = window.cpuExplorer3D;

  let selectedCompId = 'ALU';
  let autoTimer = null;

  container.innerHTML = `
    <div class="app-shell">
      <div class="app-header">
        <div>
          <h2>CPU ARCHITECTURE LABORATORY</h2>
          <p>12 Interactive Architecture Units & Animated Fetch → Decode → Execute Simulation</p>
        </div>
        <div class="cdx-btn-row">
          <button type="button" class="cdx-btn primary" id="btn-cpu-step">Step</button>
          <button type="button" class="cdx-btn ok" id="btn-cpu-run">Run</button>
          <button type="button" class="cdx-btn" id="btn-cpu-pause">Pause</button>
          <button type="button" class="cdx-btn danger" id="btn-cpu-reset">Reset</button>
        </div>
      </div>

      <div class="app-split-lab">
        <div class="app-card">
          <h3>3D Processor Blueprint (Rotate / Inspect Units)</h3>
          <div class="cdx-sub3d-stage" style="height:245px;">
            <canvas id="cpu-sim-sub3d-canvas" class="cdx-sub3d-canvas"></canvas>
            <div class="cdx-sub3d-overlay">
              <span class="cdx-sub3d-badge" id="cpu-stage-badge">STAGE: IDLE</span>
              <span class="cdx-sub3d-badge" id="cpu-selected-badge">UNIT: ALU</span>
            </div>
          </div>

          <div id="cpu-fde-pipeline" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px;"></div>

          <div style="margin-top:8px;" class="app-card" id="cpu-inspector-panel"></div>
        </div>

        <div class="app-card">
          <h3>Live Registers, Buses & Control Signals</h3>
          <div class="reg-grid" id="cpu-live-regs" style="margin-bottom:8px;"></div>
          <div id="cpu-bus-strip" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;"></div>
          <div class="flag-strip" id="cpu-live-signals" style="margin-bottom:10px;"></div>

          <h3>Processor Subsystems (12 Units)</h3>
          <div class="comp-pill-list" id="cpu-comp-grid">
            ${ARCH_COMPONENTS.map(
              (c) =>
                `<button type="button" class="comp-pill-btn ${c.id === selectedCompId ? 'active' : ''}" data-arch-comp="${c.id}">${c.id} — ${c.name}</button>`
            ).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#cpu-sim-sub3d-canvas');
  if (explorer3D && sceneController) {
    if (!explorer3D.scene) explorer3D.buildScene(false);
    sceneController.registerSubSceneCanvas('cpu-arch', explorer3D, canvas);
    if (!explorer3D.isOpen && typeof explorer3D.enterMicroprocessor === 'function') {
      setTimeout(() => {
        if (canvas.isConnected) explorer3D.enterMicroprocessor();
      }, 160);
    }
  }

  function mapToExplorerId(id) {
    const map = {
      ALU: 'ALU',
      CU: 'CU',
      ACC: 'ACCUMULATOR',
      PC: 'PC',
      IR: 'IR',
      REGS: 'REGISTERS',
      MAR: 'MAR',
      MDR: 'MDR',
      FLAGS: 'FLAGS',
      ADDR_BUS: 'ADDR_BUS',
      DATA_BUS: 'DATA_BUS',
      CTRL_BUS: 'CTRL_BUS'
    };
    return map[id] || id;
  }

  function refreshUI() {
    const comp = ARCH_COMPONENTS.find((c) => c.id === selectedCompId) || ARCH_COMPONENTS[0];
    const st = sim && sim.state
      ? sim.state
      : { PC: 0x2000, MAR: 0x2000, MDR: 0x00, IR: 0x00, A: 0x00, B: 0x00, C: 0x00, Flags: { S: 0, Z: 0, CY: 0 } };
    const prev = sim && sim.prevState ? sim.prevState : st;
    const info = sim && sim.currentCycleInfo
      ? sim.currentCycleInfo
      : { phase: 'IDLE', tState: 'T0', action: 'Click Step or Run to execute Fetch -> Decode -> Execute.' };

    const phaseLabel = String(info.phase || 'IDLE').toUpperCase();
    const stepText = `${info.tState || 'T0'} — ${info.action || 'Standing by.'}`;

    const badgeStage = container.querySelector('#cpu-stage-badge');
    if (badgeStage) badgeStage.textContent = `STAGE: ${phaseLabel} (${info.tState || 'T0'})`;

    const badgeSel = container.querySelector('#cpu-selected-badge');
    if (badgeSel) badgeSel.textContent = `UNIT: ${comp.id}`;

    const pipeEl = container.querySelector('#cpu-fde-pipeline');
    if (pipeEl) {
      const stages = [
        { k: 'FETCH', label: '1. FETCH' },
        { k: 'DECODE', label: '2. DECODE' },
        { k: 'EXECUTE', label: '3. EXECUTE' }
      ];
      pipeEl.innerHTML = stages
        .map((s) => {
          const active = phaseLabel.includes(s.k);
          return `<div style="padding:5px 6px;border-radius:3px;text-align:center;font-family:var(--font-mono);font-size:10px;font-weight:700;border:1px solid ${active ? '#d8a657' : '#323a4a'};background:${active ? 'rgba(216,166,87,0.18)' : '#161a21'};color:${active ? '#f6dcb0' : '#8591a2'};">${s.label}</div>`;
        })
        .join('');
    }

    const busEl = container.querySelector('#cpu-bus-strip');
    if (busEl) {
      const buses = sim && sim.activeBuses ? sim.activeBuses : new Set();
      const pkt = sim && sim.busAnimationPacket ? sim.busAnimationPacket : null;
      const busSpecs = [
        { k: 'address-bus', name: 'ADDRESS BUS', sub: pkt && pkt.bus === 'address' ? `PKT: ${pkt.label}` : '16-bit Uni' },
        { k: 'data-bus', name: 'DATA BUS', sub: pkt && pkt.bus === 'data' ? `PKT: ${pkt.label}` : '8-bit Bidir' },
        { k: 'control-bus', name: 'CONTROL BUS', sub: buses.has('control-bus') ? 'STROBE ACTIVE' : 'RD/WR/CLK' }
      ];
      busEl.innerHTML = busSpecs
        .map((b) => {
          const active = buses.has(b.k);
          return `<div style="padding:4px 6px;border-radius:3px;font-family:var(--font-mono);font-size:10px;border:1px solid ${active ? '#78b78c' : '#303846'};background:${active ? 'rgba(120,183,140,0.14)' : '#161a21'};color:${active ? '#d1f0da' : '#8e9bad'};text-align:center;">
            <div style="font-weight:700;">${b.name}</div>
            <div>${Helpers.escapeHtml(b.sub)}</div>
          </div>`;
        })
        .join('');
    }

    const insp = container.querySelector('#cpu-inspector-panel');
    if (insp) {
      insp.innerHTML = `
        <h3>Inspector: ${Helpers.escapeHtml(comp.name)} (${Helpers.escapeHtml(comp.id)})</h3>
        <div style="font-family:var(--font-mono);font-size:11px;color:#f3d296;margin-bottom:4px;">Bus Path: ${Helpers.escapeHtml(comp.bus)}</div>
        <p style="font-size:12px;color:var(--os-text-muted);margin-bottom:6px;">${Helpers.escapeHtml(comp.desc)}</p>
        <div style="font-family:var(--font-mono);font-size:11px;background:#161a21;padding:6px 8px;border:1px solid #303846;border-radius:3px;color:#e6edf5;">
          ${Helpers.escapeHtml(stepText)}
        </div>
      `;
    }

    const regGrid = container.querySelector('#cpu-live-regs');
    if (regGrid) {
      const fl = st.Flags || { Z: 0, CY: 0, S: 0 };
      const cells = [
        ['PC', Helpers.toHex16(st.PC || 0x2000), prev.PC !== st.PC],
        ['MAR', Helpers.toHex16(st.MAR || 0), prev.MAR !== st.MAR],
        ['MDR', Helpers.toHex8(st.MDR || 0), prev.MDR !== st.MDR],
        ['IR', Helpers.toHex8(st.IR || 0), prev.IR !== st.IR],
        ['ACC (A)', Helpers.toHex8(st.A || 0), prev.A !== st.A],
        ['Reg B', Helpers.toHex8(st.B || 0), prev.B !== st.B],
        ['Reg C', Helpers.toHex8(st.C || 0), prev.C !== st.C],
        ['Flags S/Z/CY', `${fl.S || 0}/${fl.Z || 0}/${fl.CY || 0}`, false]
      ];
      regGrid.innerHTML = cells
        .map(
          ([k, v, chg]) => `
        <div class="reg-cell ${chg ? 'changed' : ''}">
          <span class="reg-k">${Helpers.escapeHtml(k)}</span>
          <span class="reg-v">${Helpers.escapeHtml(String(v))}</span>
        </div>
      `
        )
        .join('');
    }

    const sigEl = container.querySelector('#cpu-live-signals');
    if (sigEl) {
      const sigList =
        sim && Array.isArray(sim.controlSignals) && sim.controlSignals.length > 0
          ? sim.controlSignals
          : ['CLK: ACTIVE', 'RD: STANDBY', 'ALE: READY'];
      sigEl.innerHTML = sigList
        .map((s) => `<span class="flag-chip set">${Helpers.escapeHtml(String(s).toUpperCase())}</span>`)
        .join('');
    }

    container.querySelectorAll('[data-arch-comp]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.archComp === selectedCompId);
    });
  }

  function doStep() {
    if (sim && typeof sim.step === 'function') {
      sim.step();
    }
    if (explorer3D) {
      if (typeof explorer3D.fireBusPulseWave === 'function') explorer3D.fireBusPulseWave();
      if (sim && sim.activeComponents && sim.activeComponents.size > 0 && explorer3D.componentEntries) {
        const activeSet = new Set(Array.from(sim.activeComponents).map((x) => mapToExplorerId(x)));
        if (activeSet.has('A')) activeSet.add('ACCUMULATOR');
        if (activeSet.has('B')) activeSet.add('REGISTERS');
        Object.entries(explorer3D.componentEntries).forEach(([k, item]) => {
          const lit = activeSet.has(k);
          if (item && item.mat) {
            item.mat.emissive.setHex(lit ? 0xd8a657 : 0x000000);
            item.mat.emissiveIntensity = lit ? 0.52 : 0;
          }
        });
      }
    }
    if (sim && sim.currentCycleInfo && sim.currentCycleInfo.phase === 'HALT') {
      stopAuto();
      if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
      if (showToast) showToast('CPU Fetch-Decode-Execute program completed.');
    }
    refreshUI();
  }

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  container.addEventListener('click', (e) => {
    const cBtn = e.target.closest('[data-arch-comp]');
    if (cBtn) {
      selectedCompId = cBtn.dataset.archComp;
      if (explorer3D && typeof explorer3D.selectComponent === 'function') {
        explorer3D.selectComponent(mapToExplorerId(selectedCompId), false);
      }
      refreshUI();
      return;
    }

    if (e.target.closest('#btn-cpu-step')) {
      stopAuto();
      doStep();
    } else if (e.target.closest('#btn-cpu-run')) {
      stopAuto();
      doStep();
      autoTimer = setInterval(doStep, 850);
    } else if (e.target.closest('#btn-cpu-pause')) {
      stopAuto();
    } else if (e.target.closest('#btn-cpu-reset')) {
      stopAuto();
      if (sim && typeof sim.reset === 'function') sim.reset();
      if (explorer3D && typeof explorer3D.resetView === 'function') explorer3D.resetView();
      refreshUI();
    }
  });

  refreshUI();

  return () => {
    stopAuto();
    if (sceneController) sceneController.unregisterSubSceneCanvas('cpu-arch');
  };
};
