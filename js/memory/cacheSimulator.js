/**
 * CPU DETECTIVE X — Cache Memory & Hierarchy Simulator
 * Implements Direct-Mapped, Set-Associative, and Fully Associative caches
 * with LRU/FIFO replacement policies, AMAT calculations, and address decomposition.
 */

class CacheSimulator {
  constructor(containerId = 'cache-sim-view') {
    this.container = document.getElementById(containerId);

    // Default Configuration
    this.cacheSizeBytes = 32; // Total cache capacity (bytes)
    this.blockSizeBytes = 4;   // Line size (bytes)
    this.associativity = 2;    // 1: Direct, 2: 2-way, 4: 4-way, 0: Full
    this.replacementPolicy = 'LRU'; // 'LRU' or 'FIFO'
    this.addressBits = 8;      // 8-bit address space (0x00 - 0xFF) for clarity

    // Performance latencies
    this.hitTimeCycles = 1;
    this.missPenaltyCycles = 20;

    // Simulation State
    this.accessCounter = 0;
    this.totalAccesses = 0;
    this.hits = 0;
    this.misses = 0;
    this.sets = [];
    this.traceHistory = [];
    this.pendingAddresses = [];

    this.reconfigure();
  }

  reconfigure() {
    const numBlocks = Math.floor(this.cacheSizeBytes / this.blockSizeBytes);
    let numSets = 1;
    let actualAssoc = this.associativity;

    if (this.associativity === 0 || this.associativity >= numBlocks) {
      // Fully Associative
      actualAssoc = numBlocks;
      numSets = 1;
    } else {
      actualAssoc = Math.max(1, this.associativity);
      numSets = Math.max(1, Math.floor(numBlocks / actualAssoc));
    }

    this.numBlocks = numBlocks;
    this.numSets = numSets;
    this.actualAssoc = actualAssoc;

    // Bit calculations
    this.offsetBits = Math.log2(this.blockSizeBytes);
    this.indexBits = Math.log2(this.numSets);
    this.tagBits = this.addressBits - this.offsetBits - this.indexBits;

    // Reset sets
    this.sets = [];
    for (let s = 0; s < this.numSets; s++) {
      const setBlocks = [];
      for (let w = 0; w < this.actualAssoc; w++) {
        setBlocks.push({
          valid: false,
          tag: 0,
          dataBlock: '00 00 00 00',
          lruAge: 0,
          fifoTime: 0
        });
      }
      this.sets.push(setBlocks);
    }

    this.accessCounter = 0;
    this.totalAccesses = 0;
    this.hits = 0;
    this.misses = 0;
    this.traceHistory = [];
    this.render();
  }

  decomposeAddress(addr) {
    addr = addr & 0xFF;
    const offsetMask = (1 << this.offsetBits) - 1;
    const offset = addr & offsetMask;

    let index = 0;
    if (this.indexBits > 0) {
      const indexMask = (1 << this.indexBits) - 1;
      index = (addr >> this.offsetBits) & indexMask;
    }

    const tag = addr >> (this.offsetBits + this.indexBits);

    return {
      addr,
      tag,
      index,
      offset,
      binTag: tag.toString(2).padStart(this.tagBits, '0'),
      binIndex: this.indexBits > 0 ? index.toString(2).padStart(this.indexBits, '0') : 'N/A (Fully Assoc)',
      binOffset: offset.toString(2).padStart(this.offsetBits, '0')
    };
  }

  access(addr) {
    addr = Helpers.parseNumber(addr) & 0xFF;
    this.accessCounter++;
    this.totalAccesses++;

    const dec = this.decomposeAddress(addr);
    const set = this.sets[dec.index];
    let isHit = false;
    let hitWayIndex = -1;
    let evictedTag = null;
    let explanation = '';

    // Check for Hit
    for (let w = 0; w < set.length; w++) {
      const block = set[w];
      if (block.valid && block.tag === dec.tag) {
        isHit = true;
        hitWayIndex = w;
        block.lruAge = this.accessCounter;
        break;
      }
    }

    if (isHit) {
      this.hits++;
      explanation = `Address ${Helpers.toHex8(addr)}H matched Tag ${Helpers.toHex8(dec.tag)}H in Set ${dec.index}, Way ${hitWayIndex}. Cache HIT (+${this.hitTimeCycles} cycle).`;
    } else {
      this.misses++;
      // Cache Miss: find victim
      // 1. Check for empty invalid block
      let targetWay = set.findIndex(b => !b.valid);

      if (targetWay !== -1) {
        // Cold miss
        explanation = `Address ${Helpers.toHex8(addr)}H (Tag ${Helpers.toHex8(dec.tag)}H) placed in empty Way ${targetWay} of Set ${dec.index}. Cold / Compulsory MISS.`;
      } else {
        // Replacement policy eviction
        if (this.replacementPolicy === 'LRU') {
          let minLru = Infinity;
          targetWay = 0;
          for (let w = 0; w < set.length; w++) {
            if (set[w].lruAge < minLru) {
              minLru = set[w].lruAge;
              targetWay = w;
            }
          }
          evictedTag = set[targetWay].tag;
          explanation = `Set ${dec.index} is full. LRU policy evicted Block with Tag ${Helpers.toHex8(evictedTag)}H (least recently accessed). Conflict/Capacity MISS.`;
        } else {
          // FIFO
          let minFifo = Infinity;
          targetWay = 0;
          for (let w = 0; w < set.length; w++) {
            if (set[w].fifoTime < minFifo) {
              minFifo = set[w].fifoTime;
              targetWay = w;
            }
          }
          evictedTag = set[targetWay].tag;
          explanation = `Set ${dec.index} is full. FIFO policy evicted oldest allocated Block with Tag ${Helpers.toHex8(evictedTag)}H.`;
        }
      }

      // Update block
      set[targetWay].valid = true;
      set[targetWay].tag = dec.tag;
      set[targetWay].lruAge = this.accessCounter;
      set[targetWay].fifoTime = this.accessCounter;
      set[targetWay].dataBlock = `Blk [${Helpers.toHex8(addr & ~(this.blockSizeBytes - 1))}H]`;
    }

    const traceItem = {
      step: this.totalAccesses,
      addr,
      hexAddr: Helpers.toHex8(addr) + 'H',
      tag: dec.tag,
      index: dec.index,
      offset: dec.offset,
      isHit,
      way: isHit ? hitWayIndex : null,
      evictedTag,
      explanation
    };

    this.traceHistory.unshift(traceItem);
    this.render();

    // Trigger 3D Hierarchy Probe Animation
    if (window.memoryLab3D && window.sceneManager?.activeController === window.memoryLab3D) {
      window.memoryLab3D.animateAccess(isHit);
    }

    // Dispatch event for visual animations & mascot reactions
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('csa-cache-accessed', {
        detail: {
          addr,
          hexAddr: traceItem.hexAddr,
          isHit,
          hitRate: this.getHitRatio()
        }
      }));
    }

    return traceItem;
  }

  getHitRatio() {
    return this.totalAccesses > 0 ? (this.hits / this.totalAccesses) * 100 : 0;
  }

  loadPresetTrace(presetName) {
    let addrs = [];
    if (presetName === 'spatial_locality') {
      // Access consecutive array elements
      addrs = [0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x20, 0x21];
    } else if (presetName === 'temporal_locality') {
      // Repeatedly loop through a small 3-address working set
      addrs = [0x04, 0x08, 0x0C, 0x04, 0x08, 0x0C, 0x04, 0x08];
    } else if (presetName === 'thrashing') {
      // Addresses mapping to the same set to trigger eviction thrashing
      addrs = [0x00, 0x20, 0x40, 0x60, 0x00, 0x20, 0x40];
    }

    for (const a of addrs) {
      this.access(a);
    }
  }

  render() {
    if (!this.container) return;

    const hitRate = this.totalAccesses > 0 ? (this.hits / this.totalAccesses) * 100 : 0;
    const missRate = this.totalAccesses > 0 ? (this.misses / this.totalAccesses) * 100 : 0;
    const amat = this.totalAccesses > 0
      ? (this.hitTimeCycles + ((missRate / 100) * this.missPenaltyCycles)).toFixed(2)
      : this.hitTimeCycles.toFixed(2);

    let setsHtml = '';
    for (let s = 0; s < this.sets.length; s++) {
      const set = this.sets[s];
      let waysHtml = '';
      for (let w = 0; w < set.length; w++) {
        const blk = set[w];
        waysHtml += `
          <div class="cache-block-cell ${blk.valid ? 'block-valid' : 'block-empty'}">
            <div class="cell-way-title">Way ${w}</div>
            <div class="cell-valid-bit">V: <strong>${blk.valid ? 1 : 0}</strong></div>
            <div class="cell-tag">Tag: <strong>${blk.valid ? Helpers.toHex8(blk.tag) + 'H' : '—'}</strong></div>
            <div class="cell-data">${blk.valid ? blk.dataBlock : 'Empty'}</div>
          </div>
        `;
      }

      setsHtml += `
        <div class="cache-set-row">
          <div class="set-index-label">Set ${s}</div>
          <div class="set-ways-container">${waysHtml}</div>
        </div>
      `;
    }

    const hasShell = !!this.container.querySelector('#memory-3d-mount');
    if (!hasShell) {
      this.container.innerHTML = `
        <!-- 3D Memory Hierarchy Layered Explorer -->
        <div class="glass-card" style="margin-bottom:1.25rem; padding:1.1rem 1.35rem;">
          <div class="card-header-flex" style="margin-bottom:0.85rem;">
            <div>
              <h3 class="gate-title">3D Memory Hierarchy Architecture (Registers ➔ L1/L2/L3 ➔ RAM ➔ Storage)</h3>
              <p class="gate-subtitle">Physical layered memory stack with animated Hit/Miss retrieval beams</p>
            </div>
            <div class="toolbar-group">
              <button class="btn btn-primary btn-sm" id="btn-mem-explode-toggle">Toggle Exploded Layers</button>
            </div>
          </div>

          <div class="viewport-3d-shell compact">
            <div class="hud-overlay-top">
              <div class="hud-status-badge">
                <span class="hud-dot emerald"></span>
                <span id="memory-3d-status">MEMORY HIERARCHY READY — ENTER ADDRESS BELOW TO TRACE LOOKUP</span>
              </div>
              <div class="hud-glass-bar" id="memory-3d-hitrate">Hit Ratio: ${hitRate.toFixed(1)}%</div>
            </div>
            <div class="viewport-3d-mount" id="memory-3d-mount"></div>
            <div class="hud-overlay-bottom">
              <div class="hud-hint-pill">Drag to Orbit • Scroll to Zoom • Green Beam = L1 Hit • Crimson Beam = Miss diving to RAM</div>
            </div>
          </div>
        </div>

        <div id="cache-sim-dynamic-body"></div>
      `;

      document.getElementById('btn-mem-explode-toggle')?.addEventListener('click', () => {
        if (window.memoryLab3D) window.memoryLab3D.toggleExplode();
      });
    }

    const mountEl = this.container.querySelector('#memory-3d-mount');
    if (window.memoryLab3D && mountEl) {
      if (!hasShell || window.sceneManager?.activeMount !== mountEl) {
        window.memoryLab3D.mount(mountEl);
      }
    }

    const statusBadge = document.getElementById('memory-3d-status');
    const lastTrace = this.traceHistory[0];
    if (statusBadge && lastTrace) {
      statusBadge.textContent = lastTrace.isHit
        ? `CACHE HIT @ ${lastTrace.hexAddr} (L1 Way ${lastTrace.way})`
        : `CACHE MISS @ ${lastTrace.hexAddr} -> FETCHING BLOCK TO L1`;
    }
    const hrHud = document.getElementById('memory-3d-hitrate');
    if (hrHud) hrHud.textContent = `Hit Ratio: ${hitRate.toFixed(1)}% • AMAT: ${amat} cyc`;

    const dynBody = document.getElementById('cache-sim-dynamic-body');
    if (!dynBody) return;

    dynBody.innerHTML = `
      <div class="cache-sim-grid">
        <!-- Configuration & Address Decomposition Card -->
        <div class="glass-card cache-config-card">
          <div class="card-header-flex">
            <div>
              <h3 class="gate-title">Cache Parameters & Address Format</h3>
              <p class="gate-subtitle">Configurable Multilevel Cache Architecture</p>
            </div>
            <div class="status-pill status-pill-high">
              ${this.numSets} Set(s) × ${this.actualAssoc}-Way
            </div>
          </div>

          <div class="config-controls-grid">
            <div class="form-group">
              <label>Cache Capacity:</label>
              <select id="sel-cache-size" class="form-select">
                <option value="16" ${this.cacheSizeBytes === 16 ? 'selected' : ''}>16 Bytes</option>
                <option value="32" ${this.cacheSizeBytes === 32 ? 'selected' : ''}>32 Bytes</option>
                <option value="64" ${this.cacheSizeBytes === 64 ? 'selected' : ''}>64 Bytes</option>
                <option value="128" ${this.cacheSizeBytes === 128 ? 'selected' : ''}>128 Bytes</option>
              </select>
            </div>

            <div class="form-group">
              <label>Block (Line) Size:</label>
              <select id="sel-block-size" class="form-select">
                <option value="4" ${this.blockSizeBytes === 4 ? 'selected' : ''}>4 Bytes</option>
                <option value="8" ${this.blockSizeBytes === 8 ? 'selected' : ''}>8 Bytes</option>
              </select>
            </div>

            <div class="form-group">
              <label>Mapping Scheme:</label>
              <select id="sel-cache-assoc" class="form-select">
                <option value="1" ${this.associativity === 1 ? 'selected' : ''}>Direct-Mapped (1-Way)</option>
                <option value="2" ${this.associativity === 2 ? 'selected' : ''}>2-Way Set-Associative</option>
                <option value="4" ${this.associativity === 4 ? 'selected' : ''}>4-Way Set-Associative</option>
                <option value="0" ${this.associativity === 0 ? 'selected' : ''}>Fully Associative</option>
              </select>
            </div>

            <div class="form-group">
              <label>Replacement Policy:</label>
              <select id="sel-cache-policy" class="form-select">
                <option value="LRU" ${this.replacementPolicy === 'LRU' ? 'selected' : ''}>LRU (Least Recently Used)</option>
                <option value="FIFO" ${this.replacementPolicy === 'FIFO' ? 'selected' : ''}>FIFO (First-In, First-Out)</option>
              </select>
            </div>
          </div>

          <!-- Address Decomposition Display -->
          <div class="bit-breakdown-box">
            <span class="breakdown-title">8-bit Address Decomposition:</span>
            <div class="bit-segments-bar">
              <div class="bit-seg seg-tag" style="flex: ${this.tagBits};">
                <span class="seg-name">Tag (${this.tagBits} bits)</span>
                <span class="seg-bits">Bits [7 : ${this.addressBits - this.tagBits}]</span>
              </div>
              ${this.indexBits > 0 ? `
                <div class="bit-seg seg-index" style="flex: ${this.indexBits};">
                  <span class="seg-name">Set Index (${this.indexBits} bits)</span>
                  <span class="seg-bits">Bits [${this.offsetBits + this.indexBits - 1} : ${this.offsetBits}]</span>
                </div>
              ` : ''}
              <div class="bit-seg seg-offset" style="flex: ${this.offsetBits};">
                <span class="seg-name">Byte Offset (${this.offsetBits} bits)</span>
                <span class="seg-bits">Bits [${this.offsetBits - 1} : 0]</span>
              </div>
            </div>
          </div>

          <!-- Memory Access Trigger Strip -->
          <div class="cache-input-strip">
            <input type="text" id="cache-addr-input" class="form-input" placeholder="e.g. 24H or 36">
            <button class="btn btn-primary" id="btn-cache-access">Lookup Address</button>
            <div class="preset-buttons-group">
              <button class="btn btn-secondary btn-sm" data-cache-preset="spatial_locality">Array Scan</button>
              <button class="btn btn-secondary btn-sm" data-cache-preset="temporal_locality">Loop Preset</button>
              <button class="btn btn-secondary btn-sm" data-cache-preset="thrashing">Thrashing Demo</button>
              <button class="btn btn-secondary btn-sm" id="btn-cache-clear">Clear</button>
            </div>
          </div>
        </div>

        <!-- Performance Statistics & AMAT Card -->
        <div class="glass-card cache-stats-card">
          <div class="tab-header">
            <h4>Cache Performance & AMAT Analysis</h4>
          </div>

          <div class="stats-counter-strip">
            <div class="stat-box">
              <span class="stat-num">${this.totalAccesses}</span>
              <span class="stat-lbl">Total Lookups</span>
            </div>
            <div class="stat-box stat-hit">
              <span class="stat-num">${this.hits}</span>
              <span class="stat-lbl">Hits (${hitRate.toFixed(1)}%)</span>
            </div>
            <div class="stat-box stat-miss">
              <span class="stat-num">${this.misses}</span>
              <span class="stat-lbl">Misses (${missRate.toFixed(1)}%)</span>
            </div>
          </div>

          <div class="amat-calculation-panel">
            <div class="amat-formula-label">Average Memory Access Time (AMAT):</div>
            <div class="amat-math">
              <code>AMAT = Hit_Time + (Miss_Rate × Miss_Penalty)</code>
              <div class="amat-calc-value">
                = ${this.hitTimeCycles} + (${(missRate / 100).toFixed(3)} × ${this.missPenaltyCycles}) = <strong>${amat} cycles</strong>
              </div>
            </div>
          </div>

          <!-- Visual Chart Canvas -->
          <div class="cache-chart-container">
            <canvas id="cache-hit-miss-chart" width="280" height="130"></canvas>
          </div>
        </div>
      </div>

      <!-- Active Cache Lines State -->
      <div class="glass-card cache-state-card">
        <div class="card-header-flex">
          <div>
            <h3 class="gate-title">Active Cache Content (SRAM Matrix)</h3>
            <p class="gate-subtitle">Tag Directory, Valid Bits, and Data Line Blocks</p>
          </div>
        </div>

        <div class="cache-sets-table-wrapper">
          ${setsHtml}
        </div>
      </div>

      <!-- Access Trace History Table -->
      <div class="glass-card cache-trace-card">
        <div class="tab-header">
          <h4>Memory Access Step Trace</h4>
        </div>
        <div class="trace-table-container">
          <table class="trace-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Address</th>
                <th>Tag</th>
                <th>Set</th>
                <th>Offset</th>
                <th>Result</th>
                <th>Eviction Note & Diagnostic</th>
              </tr>
            </thead>
            <tbody>
              ${this.traceHistory.length ? this.traceHistory.slice(0, 15).map(t => `
                <tr class="${t.isHit ? 'row-hit' : 'row-miss'}">
                  <td>${t.step}</td>
                  <td><code>${t.hexAddr}</code></td>
                  <td>${Helpers.toHex8(t.tag)}H</td>
                  <td>${t.index}</td>
                  <td>${t.offset}</td>
                  <td><span class="status-pill ${t.isHit ? 'status-pill-high' : 'status-pill-low'}">${t.isHit ? 'HIT' : 'MISS'}</span></td>
                  <td>${t.explanation}</td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="text-center text-muted">No lookups recorded yet. Enter an address or select a preset above.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.drawChart();
    this.attachEvents();
  }

  drawChart() {
    const canvas = document.getElementById('cache-hit-miss-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    if (this.totalAccesses === 0) {
      ctx.fillStyle = '#777777';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No lookup data yet', w / 2, h / 2);
      return;
    }

    // Draw Hit / Miss Bar Comparison
    const barWidth = 60;
    const maxVal = Math.max(this.hits, this.misses, 1);
    const hitHeight = (this.hits / maxVal) * 80;
    const missHeight = (this.misses / maxVal) * 80;

    // Hits bar (Charcoal Graphite)
    ctx.fillStyle = '#1E2532';
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 6;
    ctx.fillRect(50, 100 - hitHeight, barWidth, hitHeight);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#11161F';
    ctx.font = '600 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Hits: ${this.hits}`, 50 + (barWidth / 2), 118);

    // Misses bar (Ice Silver Slate)
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(170, 100 - missHeight, barWidth, missHeight);
    ctx.fillStyle = '#475569';
    ctx.fillText(`Misses: ${this.misses}`, 170 + (barWidth / 2), 118);
  }

  attachEvents() {
    document.getElementById('sel-cache-size')?.addEventListener('change', (e) => {
      this.cacheSizeBytes = parseInt(e.target.value, 10);
      this.reconfigure();
    });

    document.getElementById('sel-block-size')?.addEventListener('change', (e) => {
      this.blockSizeBytes = parseInt(e.target.value, 10);
      this.reconfigure();
    });

    document.getElementById('sel-cache-assoc')?.addEventListener('change', (e) => {
      this.associativity = parseInt(e.target.value, 10);
      this.reconfigure();
    });

    document.getElementById('sel-cache-policy')?.addEventListener('change', (e) => {
      this.replacementPolicy = e.target.value;
      this.reconfigure();
    });

    const triggerAccess = () => {
      const input = document.getElementById('cache-addr-input');
      if (input && input.value.trim()) {
        this.access(input.value.trim());
        input.value = '';
        input.focus();
      }
    };

    document.getElementById('btn-cache-access')?.addEventListener('click', triggerAccess);
    document.getElementById('cache-addr-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') triggerAccess();
    });

    document.getElementById('btn-cache-clear')?.addEventListener('click', () => {
      this.reconfigure();
      Helpers.showToast('Cache state reset.', 'info', 1800);
    });

    this.container.querySelectorAll('[data-cache-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.loadPresetTrace(btn.getAttribute('data-cache-preset'));
      });
    });
  }
}

window.CacheSimulator = CacheSimulator;
