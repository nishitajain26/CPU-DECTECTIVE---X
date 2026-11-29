/**
 * CPU DETECTIVE X — Interactive Logic Gate Construction & Signal Simulator
 * Features:
 * - Progressive SVG path drawing animations (stroke-dasharray/stroke-dashoffset)
 * - Accurate IEEE standard digital logic symbols for all 7 gates (AND, OR, NOT, NAND, NOR, XOR, XNOR)
 * - Live animated signal pulse propagation along wires (LOW / HIGH states)
 * - Dynamic truth table synchronization and CMOS hardware theory
 */

const LOGIC_GATES_DATA = {
  AND: {
    name: 'AND Gate',
    inputs: 2,
    formula: 'Y = A · B',
    evaluate: (a, b) => a & b,
    description: 'Produces output 1 (HIGH) if and only if both input A and input B are 1 (HIGH). Represents logical conjunction.',
    cmosTheory: 'Built using two NMOS transistors in series pulled down to GND, and two PMOS transistors in parallel pulled up to VDD, followed by a CMOS inverter.'
  },
  OR: {
    name: 'OR Gate',
    inputs: 2,
    formula: 'Y = A + B',
    evaluate: (a, b) => a | b,
    description: 'Produces output 1 (HIGH) if either input A, input B, or both are 1 (HIGH). Represents logical disjunction.',
    cmosTheory: 'Implemented with two NMOS transistors in parallel connected to GND and two PMOS transistors in series connected to VDD, followed by a CMOS inverter.'
  },
  NOT: {
    name: 'NOT Gate (Inverter)',
    inputs: 1,
    formula: 'Y = A̅',
    evaluate: (a) => a ? 0 : 1,
    description: 'Produces the logical inversion / complement of the input. If input is 1, output is 0; if input is 0, output is 1.',
    cmosTheory: 'The fundamental CMOS logic block: a single PMOS pull-up connected in complementary fashion with a single NMOS pull-down.'
  },
  NAND: {
    name: 'NAND Gate',
    inputs: 2,
    formula: 'Y = (A · B)̅',
    evaluate: (a, b) => (a & b) ? 0 : 1,
    description: 'Universal Gate. Produces output 0 only when both inputs are 1; otherwise output is 1. Any digital circuit can be constructed solely from NAND gates.',
    cmosTheory: 'Two PMOS transistors in parallel connected to VDD and two NMOS transistors in series connected to GND. Highly compact and fast.'
  },
  NOR: {
    name: 'NOR Gate',
    inputs: 2,
    formula: 'Y = (A + B)̅',
    evaluate: (a, b) => (a | b) ? 0 : 1,
    description: 'Universal Gate. Produces output 1 only when both inputs are 0; otherwise output is 0. Logically dual to the NAND gate.',
    cmosTheory: 'Two PMOS transistors in series connected to VDD and two NMOS transistors in parallel connected to GND.'
  },
  XOR: {
    name: 'XOR Gate (Exclusive-OR)',
    inputs: 2,
    formula: 'Y = A ⊕ B = A̅B + AB̅',
    evaluate: (a, b) => a ^ b,
    description: 'Produces output 1 if the inputs are different (odd parity detector). Crucial component of half and full adders.',
    cmosTheory: 'Commonly synthesized using transmission gate logic or 4 NAND gates to minimize propagation delay and silicon area.'
  },
  XNOR: {
    name: 'XNOR Gate (Equivalence)',
    inputs: 2,
    formula: 'Y = (A ⊕ B)̅ = AB + A̅B̅',
    evaluate: (a, b) => (a ^ b) ? 0 : 1,
    description: 'Produces output 1 if both inputs are identical (even parity / bit equivalence comparator).',
    cmosTheory: 'Inverted output of XOR or transmission gate cross-coupled stage.'
  }
};

class LogicGateLab {
  constructor(containerId = 'logic-gate-view') {
    this.container = document.getElementById(containerId);
    this.activeGate = 'AND';
    this.inputA = 0;
    this.inputB = 0;
    this.isConstructing = false;
    this.pulseActive = false;
  }

  setGate(gateName) {
    if (LOGIC_GATES_DATA[gateName]) {
      this.activeGate = gateName;
      this.inputA = 0;
      this.inputB = 0;
      this.isConstructing = true;
      this.render(true);
    }
  }

  toggleInputA() {
    this.inputA = this.inputA === 1 ? 0 : 1;
    this.triggerSignalPropagation('A');
  }

  toggleInputB() {
    this.inputB = this.inputB === 1 ? 0 : 1;
    this.triggerSignalPropagation('B');
  }

  getOutput() {
    const gate = LOGIC_GATES_DATA[this.activeGate];
    return gate.evaluate(this.inputA, this.inputB);
  }

  triggerSignalPropagation(whichInput) {
    this.pulseActive = true;
    const out = this.getOutput();

    // Update 3D Physical Switches, Signal Packet Travel & Output LED
    if (window.logicGate3D) {
      window.logicGate3D.fireSignalPulse(whichInput, this.inputA, this.inputB, out);
    }

    // Audio cue (respects global Sound toggle cleanly)
    if (window.csaAudio && !window.csaAudio.isMuted) {
      window.csaAudio.playGateActivation(out === 1);
    }

    // Update HUD indicators after pulse reaches output
    this.updateUIComponents(out);
    setTimeout(() => {
      this.pulseActive = false;
    }, 350);

    // Rabbit companion reactive remark
    if (window.byteCompanion) {
      const tip = `${this.activeGate} Gate: Input ${whichInput} is now ${whichInput === 'A' ? this.inputA : this.inputB} → Output Y = ${out} (${out ? 'HIGH' : 'LOW'})`;
      window.byteCompanion.setSpeechText(tip);
    }
  }

  playConstructionSequence() {
    if (window.logicGate3D) {
      const mountEl = this.container?.querySelector('#logic-gate-3d-mount');
      if (mountEl) {
        window.logicGate3D.mount(mountEl);
        window.logicGate3D.fabricateGate(this.activeGate, this.inputA, this.inputB, this.getOutput(), true);
      }
    }
  }

  updateUIComponents(out) {
    const btnA = document.getElementById('btn-toggle-input-a');
    const btnB = document.getElementById('btn-toggle-input-b');
    const ledText = this.container?.querySelector('.led-text');
    const ledBox = this.container?.querySelector('.led-indicator');
    const statusPill = this.container?.querySelector('.gate-status-pill');

    if (btnA) {
      btnA.className = `toggle-btn ${this.inputA ? 'btn-active-high' : ''}`;
      const stateEl = btnA.querySelector('.btn-state');
      if (stateEl) stateEl.textContent = this.inputA;
    }
    if (btnB) {
      btnB.className = `toggle-btn ${this.inputB ? 'btn-active-high' : ''}`;
      const stateEl = btnB.querySelector('.btn-state');
      if (stateEl) stateEl.textContent = this.inputB;
    }
    if (ledText) ledText.textContent = out;
    if (ledBox) {
      ledBox.className = `led-indicator ${out ? 'led-on' : 'led-off'}`;
    }
    if (statusPill) {
      statusPill.className = `gate-status-pill ${out ? 'status-pill-high' : 'status-pill-low'}`;
      statusPill.textContent = `Output: ${out ? '1 (HIGH)' : '0 (LOW)'}`;
    }

    // Highlight active row in truth table
    this.updateTruthTableHighlight();
  }

  updateTruthTableHighlight() {
    const gate = LOGIC_GATES_DATA[this.activeGate];
    const isSingle = gate.inputs === 1;
    const rows = this.container?.querySelectorAll('.truth-table tbody tr');
    if (!rows) return;

    rows.forEach((row, idx) => {
      let match = false;
      if (isSingle) {
        match = (idx === this.inputA);
      } else {
        const combinations = [[0, 0], [0, 1], [1, 0], [1, 1]];
        match = (combinations[idx][0] === this.inputA && combinations[idx][1] === this.inputB);
      }
      if (match) {
        row.classList.add('row-active');
      } else {
        row.classList.remove('row-active');
      }
    });
  }

  render(animateAssembly = false) {
    if (!this.container) return;
    const gate = LOGIC_GATES_DATA[this.activeGate];
    const out = this.getOutput();
    const isSingleInput = gate.inputs === 1;

    // Generate Truth Table Rows
    let truthTableHtml = '';
    if (isSingleInput) {
      for (const a of [0, 1]) {
        const y = gate.evaluate(a);
        const isActive = (a === this.inputA);
        truthTableHtml += `
          <tr class="${isActive ? 'row-active' : ''}">
            <td class="cell-val ${a ? 'val-high' : 'val-low'}">${a}</td>
            <td class="cell-val ${y ? 'val-high' : 'val-low'}">${y}</td>
          </tr>
        `;
      }
    } else {
      const combinations = [[0, 0], [0, 1], [1, 0], [1, 1]];
      for (const [a, b] of combinations) {
        const y = gate.evaluate(a, b);
        const isActive = (a === this.inputA && b === this.inputB);
        truthTableHtml += `
          <tr class="${isActive ? 'row-active' : ''}">
            <td class="cell-val ${a ? 'val-high' : 'val-low'}">${a}</td>
            <td class="cell-val ${b ? 'val-high' : 'val-low'}">${b}</td>
            <td class="cell-val ${y ? 'val-high' : 'val-low'}">${y}</td>
          </tr>
        `;
      }
    }

    this.container.innerHTML = `
      <div class="logic-lab-grid">
        <!-- 3D Gate Fabrication Stage Card -->
        <div class="glass-card gate-canvas-card">
          <div class="card-header-flex">
            <div>
              <h3 class="gate-title">3D ${gate.name} Fabricator</h3>
              <p class="gate-subtitle">Boolean Function: <code class="formula-code">${gate.formula}</code></p>
            </div>
            <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" id="btn-replay-gate-assembly">Replay 3D Assembly</button>
              <div class="gate-status-pill ${out ? 'status-pill-high' : 'status-pill-low'}">
                Output: ${out ? '1 (HIGH)' : '0 (LOW)'}
              </div>
            </div>
          </div>

          <!-- Real 3D Interactive Three.js Fabrication Bench -->
          <div class="viewport-3d-shell">
            <div class="hud-overlay-top">
              <div class="hud-status-badge">
                <span class="hud-dot amber"></span>
                <span id="gate-3d-stage-text">3D HARDWARE READY // IEEE ${this.activeGate}</span>
              </div>
              <div class="hud-glass-bar">
                <button class="cam-preset-btn active" data-gate-cam="iso">Isometric</button>
                <button class="cam-preset-btn" data-gate-cam="top">Top Schematic</button>
                <button class="cam-preset-btn" data-gate-cam="close">Die Close-Up</button>
              </div>
            </div>

            <div class="viewport-3d-mount" id="logic-gate-3d-mount"></div>

            <div class="hud-overlay-bottom">
              <div class="hud-hint-pill">Drag to Orbit • Scroll to Zoom • Click 3D Switch Levers to Toggle</div>
            </div>
          </div>

          <div class="input-controls-strip" style="margin-top:1rem;">
            <button class="toggle-btn ${this.inputA ? 'btn-active-high' : ''}" id="btn-toggle-input-a">
              <span class="btn-label">Input A</span>
              <span class="btn-state">${this.inputA}</span>
            </button>
            ${!isSingleInput ? `
              <button class="toggle-btn ${this.inputB ? 'btn-active-high' : ''}" id="btn-toggle-input-b">
                <span class="btn-label">Input B</span>
                <span class="btn-state">${this.inputB}</span>
              </button>
            ` : ''}
            <div class="output-indicator-box">
              <span class="btn-label">Output Y</span>
              <div class="led-indicator ${out ? 'led-on' : 'led-off'}">
                <span class="led-light"></span>
                <span class="led-text">${out}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Truth Table & Theory Card -->
        <div class="glass-card gate-theory-card">
          <div class="tab-header">
            <h4>Truth Table & Semiconductor Mechanics</h4>
          </div>

          <div class="truth-table-container">
            <table class="truth-table">
              <thead>
                <tr>
                  <th>Input A</th>
                  ${!isSingleInput ? '<th>Input B</th>' : ''}
                  <th>Output Y</th>
                </tr>
              </thead>
              <tbody>
                ${truthTableHtml}
              </tbody>
            </table>
          </div>

          <div class="gate-theory-content">
            <div class="theory-section">
              <h5>Logical Operation</h5>
              <p>${gate.description}</p>
            </div>
            <div class="theory-section">
              <h5>CMOS & Hardware Architecture</h5>
              <p>${gate.cmosTheory}</p>
            </div>
          </div>
        </div>
      </div>
    `;

    // Mount & Fabricate 3D Hardware Gate
    const mountEl = this.container.querySelector('#logic-gate-3d-mount');
    const stageTextEl = this.container.querySelector('#gate-3d-stage-text');
    if (window.logicGate3D && mountEl) {
      window.logicGate3D.stageCallback = (msg) => {
        if (stageTextEl) stageTextEl.textContent = msg;
      };
      window.logicGate3D.onToggleFrom3D = (switchId) => {
        if (switchId === 'A') this.toggleInputA();
        if (switchId === 'B' && !isSingleInput) this.toggleInputB();
      };
      window.logicGate3D.mount(mountEl);
      window.logicGate3D.fabricateGate(this.activeGate, this.inputA, this.inputB, out, animateAssembly);
    }

    // Attach click events
    document.getElementById('btn-toggle-input-a')?.addEventListener('click', () => this.toggleInputA());
    document.getElementById('btn-toggle-input-b')?.addEventListener('click', () => this.toggleInputB());
    document.getElementById('btn-replay-gate-assembly')?.addEventListener('click', () => this.playConstructionSequence());

    this.container.querySelectorAll('[data-gate-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.container.querySelectorAll('[data-gate-cam]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (window.logicGate3D) window.logicGate3D.setCameraPreset(btn.getAttribute('data-gate-cam'));
      });
    });
  }

  generateGateSVG(type, inA, inB, out, isPulsing = false, pulsedInput = null) {
    const colA = inA ? '#78b78c' : '#4a5568';
    const colB = inB ? '#78b78c' : '#4a5568';
    const colOut = out ? '#78b78c' : '#4a5568';

    let gateBody = '';
    const isSingle = type === 'NOT';

    // SVG progressive path drawing classes
    const bodyClass = this.isConstructing ? 'anim-draw-path' : (isPulsing ? 'gate-body-active' : '');
    const bubbleClass = this.isConstructing ? 'anim-draw-bubble' : '';
    const wireAClass = this.isConstructing ? 'anim-draw-wire-a' : '';
    const wireBClass = this.isConstructing ? 'anim-draw-wire-b' : '';
    const wireOutClass = this.isConstructing ? 'anim-draw-wire-out' : '';

    if (type === 'AND') {
      gateBody = `
        <path d="M 130 50 L 175 50 A 45 45 0 0 1 175 140 L 130 140 Z" class="${bodyClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5" ${out ? 'filter="url(#glowFilter)"' : ''}/>
      `;
    } else if (type === 'NAND') {
      gateBody = `
        <path d="M 130 50 L 175 50 A 45 45 0 0 1 175 140 L 130 140 Z" class="${bodyClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <circle cx="226" cy="95" r="6" class="${bubbleClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
      `;
    } else if (type === 'OR') {
      gateBody = `
        <path d="M 125 50 Q 155 95 125 140 Q 185 140 220 95 Q 185 50 125 50 Z" class="${bodyClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5" ${out ? 'filter="url(#glowFilter)"' : ''}/>
      `;
    } else if (type === 'NOR') {
      gateBody = `
        <path d="M 125 50 Q 155 95 125 140 Q 185 140 220 95 Q 185 50 125 50 Z" class="${bodyClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <circle cx="226" cy="95" r="6" class="${bubbleClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
      `;
    } else if (type === 'XOR') {
      gateBody = `
        <path d="M 115 50 Q 145 95 115 140" class="${bodyClass}" fill="none" stroke="#d8a657" stroke-width="2.5"/>
        <path d="M 125 50 Q 155 95 125 140 Q 185 140 220 95 Q 185 50 125 50 Z" class="${bodyClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5" ${out ? 'filter="url(#glowFilter)"' : ''}/>
      `;
    } else if (type === 'XNOR') {
      gateBody = `
        <path d="M 115 50 Q 145 95 115 140" class="${bodyClass}" fill="none" stroke="#d8a657" stroke-width="2.5"/>
        <path d="M 125 50 Q 155 95 125 140 Q 185 140 220 95 Q 185 50 125 50 Z" class="${bodyClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <circle cx="226" cy="95" r="6" class="${bubbleClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
      `;
    } else if (type === 'NOT') {
      gateBody = `
        <polygon points="135,55 135,135 205,95" class="${bodyClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5" ${out ? 'filter="url(#glowFilter)"' : ''}/>
        <circle cx="212" cy="95" r="6" class="${bubbleClass}" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
      `;
    }

    const outStart = (type === 'NAND' || type === 'NOR' || type === 'XNOR' || type === 'NOT') ? 232 : 220;

    return `
      <svg class="gate-svg" viewBox="0 0 350 190" width="100%" height="230">
        <defs>
          <filter id="glowFilter" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="laserPulseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#d8a657" stop-opacity="0" />
            <stop offset="50%" stop-color="#78b78c" stop-opacity="1" />
            <stop offset="100%" stop-color="#FFFFFF" stop-opacity="1" />
          </linearGradient>
        </defs>

        <!-- Background Coordinate Grid -->
        <g class="gate-svg-grid" opacity="0.15">
          <line x1="0" y1="95" x2="350" y2="95" stroke="#d8a657" stroke-dasharray="2,4"/>
          <line x1="175" y1="0" x2="175" y2="190" stroke="#d8a657" stroke-dasharray="2,4"/>
        </g>

        <!-- Input Wires -->
        ${isSingle ? `
          <line x1="40" y1="95" x2="135" y2="95" class="${wireAClass}" stroke="${colA}" stroke-width="3"/>
          <circle cx="40" cy="95" r="5" fill="${colA}" stroke="#d8a657" stroke-width="1.5"/>
          <text x="22" y="100" fill="#FFFFFF" font-size="13" font-weight="700" font-family="monospace">A</text>
          ${isPulsing ? `
            <circle cx="40" cy="95" r="4.5" fill="#FFFFFF">
              <animate attributeName="cx" from="40" to="135" dur="0.22s" fill="freeze" />
            </circle>
          ` : ''}
        ` : `
          <line x1="40" y1="70" x2="130" y2="70" class="${wireAClass}" stroke="${colA}" stroke-width="3"/>
          <circle cx="40" cy="70" r="5" fill="${colA}" stroke="#d8a657" stroke-width="1.5"/>
          <text x="22" y="75" fill="#FFFFFF" font-size="13" font-weight="700" font-family="monospace">A</text>
          ${isPulsing && pulsedInput === 'A' ? `
            <circle cx="40" cy="70" r="4.5" fill="#FFFFFF">
              <animate attributeName="cx" from="40" to="130" dur="0.22s" fill="freeze" />
            </circle>
          ` : ''}

          <line x1="40" y1="120" x2="130" y2="120" class="${wireBClass}" stroke="${colB}" stroke-width="3"/>
          <circle cx="40" cy="120" r="5" fill="${colB}" stroke="#d8a657" stroke-width="1.5"/>
          <text x="22" y="125" fill="#FFFFFF" font-size="13" font-weight="700" font-family="monospace">B</text>
          ${isPulsing && pulsedInput === 'B' ? `
            <circle cx="40" cy="120" r="4.5" fill="#FFFFFF">
              <animate attributeName="cx" from="40" to="130" dur="0.22s" fill="freeze" />
            </circle>
          ` : ''}
        `}

        <!-- Gate Body -->
        ${gateBody}

        <!-- Output Wire -->
        <line x1="${outStart}" y1="95" x2="310" y2="95" class="${wireOutClass}" stroke="${colOut}" stroke-width="3"/>
        <circle cx="310" cy="95" r="5.5" fill="${colOut}" stroke="#d8a657" stroke-width="1.5"/>
        <text x="325" y="100" fill="#FFFFFF" font-size="13" font-weight="700" font-family="monospace">Y</text>

        <!-- Traveling Output Pulse -->
        ${isPulsing ? `
          <circle cx="${outStart}" cy="95" r="4.5" fill="#FFFFFF">
            <animate attributeName="cx" from="${outStart}" to="310" begin="0.2s" dur="0.22s" fill="freeze" />
          </circle>
        ` : ''}
      </svg>
    `;
  }
}

window.LOGIC_GATES_DATA = LOGIC_GATES_DATA;
window.LogicGateLab = LogicGateLab;
