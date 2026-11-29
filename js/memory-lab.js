/**
 * CPU DETECTIVE X — Memory Hierarchy & Cache Simulator Laboratory
 * 6-Layer 3D Pyramid (Registers, L1, L2, L3, RAM, Storage) + Live Cache Hit/Miss Engine,
 * Data Movement Tier Highlighting & Relative Access Latency Telemetry.
 */

window.mountMemoryLab = function mountMemoryLab(container, { sceneController, showToast }) {
  const sim = window.CacheSimulator ? new window.CacheSimulator('__headless__') : null;
  if (sim) sim.render = () => {};
  const mem3D = window.memoryLab3D;

  const LAYERS = [
    { id: 'REG', name: 'CPU Registers', cap: '< 1 KB', latency: '0.25 ns (1 cyc)', barPct: 4 },
    { id: 'L1', name: 'L1 Cache (SRAM)', cap: '64 KB / core', latency: '1 ns (4 cyc)', barPct: 12 },
    { id: 'L2', name: 'L2 Cache (Unified)', cap: '512 KB – 2 MB', latency: '4 ns (12 cyc)', barPct: 24 },
    { id: 'L3', name: 'L3 Shared Cache', cap: '8 MB – 64 MB', latency: '14 ns (40 cyc)', barPct: 42 },
    { id: 'RAM', name: 'Main RAM (DRAM)', cap: '8 GB – 64 GB', latency: '75 ns (~200 cyc)', barPct: 72 },
    { id: 'SSD', name: 'Secondary Storage', cap: '512 GB – 4 TB', latency: '100 µs – 2 ms', barPct: 100 }
  ];

  let exploded = false;
  let activeTiers = new Set();
  let lastLookupSummary = 'Enter a hex address (00H–FFH) or run Seq/Loop Trace to test Cache Hit / Miss & Latency.';

  container.innerHTML = `
    <div class="app-shell">
      <div class="app-header">
        <div>
          <h2>MEMORY HIERARCHY & CACHE LAB</h2>
          <p>6-Tier Memory Pyramid (Registers -> L1/L2/L3 -> RAM -> Storage), Cache Hits/Misses & Access Latency</p>
        </div>
        <div class="cdx-btn-row">
          <button type="button" class="cdx-btn primary" id="btn-mem-explode">Explode / Collapse 3D</button>
          <button type="button" class="cdx-btn danger" id="btn-mem-reset">Reset Cache</button>
        </div>
      </div>

      <div class="app-split-lab">
        <div class="app-card">
          <h3>3D 6-Tier Memory Hierarchy</h3>
          <div class="cdx-sub3d-stage" style="height:235px;">
            <canvas id="mem-sub3d-canvas" class="cdx-sub3d-canvas"></canvas>
            <div class="cdx-sub3d-overlay">
              <span class="cdx-sub3d-badge" id="mem-hitratio-badge">HIT RATIO: 0.0%</span>
              <span class="cdx-sub3d-badge" id="mem-last-badge">READY</span>
            </div>
          </div>

          <h3 style="margin-top:10px;">Hierarchy Stack & Relative Access Latency</h3>
          <div id="mem-tier-stack" style="display:flex;flex-direction:column;gap:4px;"></div>
        </div>

        <div class="app-card">
          <h3>Cache Address Access Probe</h3>
          <div class="cdx-btn-row" style="align-items:center;margin-bottom:10px;">
            <input type="text" id="inp-mem-addr" class="cdx-input" value="2CH" style="width:92px;" placeholder="00H-FFH" />
            <button type="button" class="cdx-btn ok" id="btn-mem-access">Access Address</button>
            <button type="button" class="cdx-btn" data-mem-trace="sequential">Seq Trace</button>
            <button type="button" class="cdx-btn" data-mem-trace="loop">Loop Trace</button>
          </div>

          <div class="app-grid-3" style="margin-bottom:10px;">
            <div>
              <label style="font-size:10px;color:var(--os-text-muted);display:block;">Mapping</label>
              <select class="cdx-select" id="sel-mem-assoc">
                <option value="1">Direct Mapped</option>
                <option value="2" selected>2-Way Assoc</option>
                <option value="4">4-Way Assoc</option>
                <option value="0">Fully Assoc</option>
              </select>
            </div>
            <div>
              <label style="font-size:10px;color:var(--os-text-muted);display:block;">Block Size</label>
              <select class="cdx-select" id="sel-mem-block">
                <option value="2">2 Bytes</option>
                <option value="4" selected>4 Bytes</option>
                <option value="8">8 Bytes</option>
              </select>
            </div>
            <div>
              <label style="font-size:10px;color:var(--os-text-muted);display:block;">Policy</label>
              <select class="cdx-select" id="sel-mem-policy">
                <option value="LRU" selected>LRU</option>
                <option value="FIFO">FIFO</option>
              </select>
            </div>
          </div>

          <div class="reg-grid" id="mem-stats-grid" style="margin-bottom:10px;"></div>
          <div id="mem-last-msg" style="font-family:var(--font-mono);font-size:11px;padding:7px 9px;background:#161a21;border:1px solid #353e4e;border-radius:3px;color:#e6ebf2;margin-bottom:10px;">
            ${Helpers.escapeHtml(lastLookupSummary)}
          </div>

          <h3>Recent Access Trace Log</h3>
          <div id="mem-trace-log" style="max-height:140px;overflow-y:auto;font-family:var(--font-mono);font-size:10px;"></div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#mem-sub3d-canvas');
  if (mem3D && sceneController) {
    if (!mem3D.scene) mem3D.buildScene();
    sceneController.registerSubSceneCanvas('memory-lab', mem3D, canvas);
  }

  function renderTierStack() {
    const stackEl = container.querySelector('#mem-tier-stack');
    if (!stackEl) return;
    stackEl.innerHTML = LAYERS.map((l) => {
      const lit = activeTiers.has(l.id);
      return `
        <div style="display:grid;grid-template-columns:1.2fr 0.75fr 1.05fr 64px;gap:6px;align-items:center;padding:5px 8px;background:${lit ? 'rgba(216,166,87,0.14)' : '#171b22'};border:1px solid ${lit ? '#d8a657' : '#303846'};font-family:var(--font-mono);font-size:10px;border-radius:2px;">
          <strong style="color:${lit ? '#f6dcb0' : '#d8a657'};">${Helpers.escapeHtml(l.name)}</strong>
          <span>${Helpers.escapeHtml(l.cap)}</span>
          <span style="color:#aeb8c7;">${Helpers.escapeHtml(l.latency)}</span>
          <div style="height:5px;background:#252c38;border-radius:2px;overflow:hidden;">
            <div style="height:100%;width:${l.barPct}%;background:${l.barPct < 30 ? '#78b78c' : '#d8a657'};"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderStats() {
    if (!sim) return;
    const ratio = sim.getHitRatio ? sim.getHitRatio() : '0.0';
    const bRatio = container.querySelector('#mem-hitratio-badge');
    if (bRatio) bRatio.textContent = `HIT RATIO: ${ratio}%`;

    const hitRateNum = sim.totalAccesses > 0 ? sim.hits / sim.totalAccesses : 0;
    const amat = sim.totalAccesses > 0 ? (1 + (1 - hitRateNum) * sim.missPenaltyCycles).toFixed(1) : '—';

    const statsGrid = container.querySelector('#mem-stats-grid');
    if (statsGrid) {
      statsGrid.innerHTML = [
        ['Accesses', sim.totalAccesses],
        ['Hits', sim.hits],
        ['Misses', sim.misses],
        ['Sets', sim.numSets],
        ['AMAT (cyc)', amat],
        ['Tag/Idx/Off', `${sim.tagBits}/${sim.indexBits}/${sim.offsetBits}`]
      ]
        .map(
          ([k, v]) => `
        <div class="reg-cell">
          <span class="reg-k">${Helpers.escapeHtml(k)}</span>
          <span class="reg-v">${Helpers.escapeHtml(String(v))}</span>
        </div>
      `
        )
        .join('');
    }

    const msgEl = container.querySelector('#mem-last-msg');
    if (msgEl) msgEl.textContent = lastLookupSummary;

    const logEl = container.querySelector('#mem-trace-log');
    if (logEl) {
      const recent = (sim.traceHistory || []).slice(-10).reverse();
      logEl.innerHTML =
        recent.length === 0
          ? '<div style="color:#8591a2;">No accesses yet. Probe an address above.</div>'
          : recent
              .map(
                (t) => `
            <div style="display:flex;justify-content:space-between;padding:4px 6px;border-bottom:1px solid #29303d;color:${t.hit ? '#8de0a8' : '#e0a96d'};">
              <span>${Helpers.toHex8(t.addr)}H (${t.binary || Helpers.toBin8(t.addr)})</span>
              <span>Set ${t.index} Tag ${t.tag}</span>
              <strong>${t.hit ? 'L1 HIT (1 ns)' : 'MISS -> RAM (75 ns)'}</strong>
            </div>
          `
              )
              .join('');
    }
    renderTierStack();
  }

  function probeAddr(hexVal) {
    if (!sim) return;
    const addr = Helpers.parseNumber(hexVal) & 0xff;
    const res = sim.access(addr);
    const isHit = Boolean(res && res.hit);
    activeTiers = isHit ? new Set(['REG', 'L1']) : new Set(['REG', 'L1', 'L2', 'L3', 'RAM']);
    lastLookupSummary = isHit
      ? `Address ${Helpers.toHex8(addr)}H -> Tag:${res.tag}, Set:${res.index} => L1 CACHE HIT (~1 ns / 1-4 cycles)`
      : `Address ${Helpers.toHex8(addr)}H -> Tag:${res.tag}, Set:${res.index} => CACHE MISS! Fetched block from Main RAM (~75 ns)`;
    const bLast = container.querySelector('#mem-last-badge');
    if (bLast) bLast.textContent = isHit ? 'L1 CACHE HIT' : 'CACHE MISS -> RAM';
    if (mem3D && typeof mem3D.animateAccess === 'function') {
      mem3D.animateAccess(isHit);
    }
    renderStats();
  }

  container.addEventListener('click', (e) => {
    if (e.target.closest('#btn-mem-explode')) {
      exploded = !exploded;
      if (mem3D && typeof mem3D.toggleExplode === 'function') {
        mem3D.toggleExplode(exploded);
      }
    } else if (e.target.closest('#btn-mem-reset') && sim) {
      sim.reconfigure();
      activeTiers = new Set();
      lastLookupSummary = 'Cache lines flushed and hit/miss counters reset.';
      renderStats();
    } else if (e.target.closest('#btn-mem-access')) {
      const inp = container.querySelector('#inp-mem-addr');
      probeAddr(inp ? inp.value : '2CH');
      if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
    } else if (e.target.closest('[data-mem-trace]')) {
      const mode = e.target.closest('[data-mem-trace]').dataset.memTrace;
      const sample = mode === 'loop' ? ['10H', '14H', '10H', '14H', '10H'] : ['00H', '04H', '08H', '0CH', '02H'];
      sample.forEach((a) => probeAddr(a));
      if (showToast) showToast(`Executed ${mode} memory trace (5 accesses).`);
      if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
    }
  });

  ['sel-mem-assoc', 'sel-mem-block', 'sel-mem-policy'].forEach((id) => {
    const sel = container.querySelector(`#${id}`);
    if (sel) {
      sel.addEventListener('change', () => {
        if (!sim) return;
        sim.associativity = parseInt(container.querySelector('#sel-mem-assoc').value, 10);
        sim.blockSizeBytes = parseInt(container.querySelector('#sel-mem-block').value, 10);
        sim.replacementPolicy = container.querySelector('#sel-mem-policy').value;
        sim.reconfigure();
        activeTiers = new Set();
        renderStats();
      });
    }
  });

  renderStats();

  return () => {
    if (sceneController) sceneController.unregisterSubSceneCanvas('memory-lab');
  };
};
