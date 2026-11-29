/**
 * CPU DETECTIVE X — Interactive 8-bit ALU Playground
 * Full 8-bit Arithmetic Logic Unit with bit-level toggles, synchronized Radix inputs,
 * Carry-ripple visualization, complete flag register (CY, Z, S, P, OV, AC), and 2's complement math.
 */

class ALUPlayground {
  constructor(containerId = 'alu-lab-view') {
    this.container = document.getElementById(containerId);

    this.valA = 0x2A; // Default 42
    this.valB = 0x15; // Default 21
    this.selectedOp = 'ADD';

    this.operations = {
      'ADD': { name: 'Addition (A + B)', category: 'Arithmetic', desc: 'Adds operand A and operand B with bit-by-bit carry propagation.' },
      'SUB': { name: 'Subtraction (A - B)', category: 'Arithmetic', desc: 'Subtracts B from A using 2\'s complement addition: A + (~B) + 1.' },
      'MUL': { name: 'Multiplication (A × B)', category: 'Arithmetic', desc: 'Unsigned 8-bit × 8-bit multiplication producing a 16-bit product (CY=1 if product > 255).' },
      'DIV': { name: 'Division (A ÷ B)', category: 'Arithmetic', desc: 'Unsigned integer division yielding Quotient in lower byte and Remainder A mod B.' },
      'CMP': { name: 'Compare (A vs B)', category: 'Arithmetic', desc: 'Computes A - B internally to update Zero (Z=1 if A==B) and Carry (CY=1 if A<B) without altering A.' },
      'INC_A': { name: 'Increment A (A + 1)', category: 'Arithmetic', desc: 'Increments operand A by 1.' },
      'DEC_A': { name: 'Decrement A (A - 1)', category: 'Arithmetic', desc: 'Decrements operand A by 1.' },
      'AND': { name: 'Bitwise AND (A · B)', category: 'Logical', desc: 'Performs bit-by-bit logical conjunction. Result bit is 1 only when both Ai and Bi are 1.' },
      'OR': { name: 'Bitwise OR (A + B)', category: 'Logical', desc: 'Performs bit-by-bit logical disjunction. Result bit is 1 if either Ai or Bi is 1.' },
      'XOR': { name: 'Bitwise XOR (A ⊕ B)', category: 'Logical', desc: 'Performs bit-by-bit exclusive disjunction. Result bit is 1 when Ai and Bi differ.' },
      'NOT_A': { name: 'Bitwise NOT (~A)', category: 'Logical', desc: 'Inverts all 8 bits of operand A (1s complement).' },
      'SHL': { name: 'Logical Shift Left (A << 1)', category: 'Shift', desc: 'Shifts bits of A left. Bit 7 moves into Carry; 0 enters Bit 0.' },
      'SHR': { name: 'Logical Shift Right (A >> 1)', category: 'Shift', desc: 'Shifts bits of A right. Bit 0 moves into Carry; 0 enters Bit 7.' },
      'SAR': { name: 'Arithmetic Shift Right (SAR A)', category: 'Shift', desc: 'Shifts bits right while preserving sign bit (Bit 7).' },
      'ROL': { name: 'Rotate Left (ROL A)', category: 'Shift', desc: 'Rotates bits left. Bit 7 wraps around into Bit 0 and Carry.' }
    };
  }

  setA(val) {
    this.valA = (val || 0) & 0xFF;
    this.render();
  }

  setB(val) {
    this.valB = (val || 0) & 0xFF;
    this.render();
  }

  toggleBitA(bitIndex) {
    this.valA ^= (1 << bitIndex);
    this.render();
  }

  toggleBitB(bitIndex) {
    this.valB ^= (1 << bitIndex);
    this.render();
  }

  setOperation(opKey) {
    if (this.operations[opKey]) {
      this.selectedOp = opKey;
      this.render();
    }
  }

  computeResult() {
    const a = this.valA;
    const b = this.valB;
    let raw = 0;
    let carryOut = 0;
    let auxCarry = 0;
    let overflow = 0;
    let bitWiseCarries = [];

    switch (this.selectedOp) {
      case 'ADD': {
        raw = a + b;
        carryOut = raw > 0xFF ? 1 : 0;
        auxCarry = ((a & 0x0F) + (b & 0x0F) > 0x0F) ? 1 : 0;
        // Overflow in 2's complement
        const signA = (a >> 7) & 1;
        const signB = (b >> 7) & 1;
        const signR = ((raw & 0xFF) >> 7) & 1;
        overflow = (signA === signB && signA !== signR) ? 1 : 0;

        // Calculate ripple carries for each bit
        let cIn = 0;
        for (let i = 0; i < 8; i++) {
          const ai = (a >> i) & 1;
          const bi = (b >> i) & 1;
          const sumI = ai ^ bi ^ cIn;
          const cOut = (ai & bi) | (cIn & (ai ^ bi));
          bitWiseCarries.push({ bit: i, a: ai, b: bi, cIn, sum: sumI, cOut });
          cIn = cOut;
        }
        break;
      }
      case 'SUB': {
        raw = a - b;
        carryOut = raw < 0 ? 1 : 0; // Borrow
        auxCarry = ((a & 0x0F) < (b & 0x0F)) ? 1 : 0;
        const signA = (a >> 7) & 1;
        const signB = (b >> 7) & 1;
        const signR = ((raw & 0xFF) >> 7) & 1;
        overflow = (signA !== signB && signR !== signA) ? 1 : 0;

        // Model via 2's complement: a + (~b & 0xFF) + 1
        const bComp = (~b) & 0xFF;
        let cIn = 1;
        for (let i = 0; i < 8; i++) {
          const ai = (a >> i) & 1;
          const bi = (bComp >> i) & 1;
          const sumI = ai ^ bi ^ cIn;
          const cOut = (ai & bi) | (cIn & (ai ^ bi));
          bitWiseCarries.push({ bit: i, a: ai, b: bi, cIn, sum: sumI, cOut });
          cIn = cOut;
        }
        break;
      }
      case 'INC_A': {
        raw = a + 1;
        carryOut = raw > 0xFF ? 1 : 0;
        auxCarry = ((a & 0x0F) + 1 > 0x0F) ? 1 : 0;
        overflow = (a === 0x7F) ? 1 : 0;
        break;
      }
      case 'DEC_A': {
        raw = a - 1;
        carryOut = raw < 0 ? 1 : 0;
        auxCarry = ((a & 0x0F) === 0) ? 1 : 0;
        overflow = (a === 0x80) ? 1 : 0;
        break;
      }
      case 'AND': {
        raw = a & b;
        auxCarry = 1; // 8085 standard sets AC=1 on ANA
        break;
      }
      case 'OR': {
        raw = a | b;
        break;
      }
      case 'XOR': {
        raw = a ^ b;
        break;
      }
      case 'NOT_A': {
        raw = (~a) & 0xFF;
        break;
      }
      case 'SHL': {
        carryOut = (a >> 7) & 1;
        raw = (a << 1) & 0xFF;
        break;
      }
      case 'SHR': {
        carryOut = a & 1;
        raw = (a >> 1) & 0xFF;
        break;
      }
      case 'SAR': {
        carryOut = a & 1;
        const sign = a & 0x80;
        raw = (sign | (a >> 1)) & 0xFF;
        break;
      }
      case 'ROL': {
        carryOut = (a >> 7) & 1;
        raw = ((a << 1) | carryOut) & 0xFF;
        break;
      }
      case 'MUL': {
        raw = a * b;
        carryOut = raw > 0xFF ? 1 : 0;
        overflow = carryOut;
        break;
      }
      case 'DIV': {
        if (b === 0) {
          raw = 0;
          carryOut = 1;
          overflow = 1;
        } else {
          raw = Math.floor(a / b);
          carryOut = 0;
          overflow = 0;
        }
        break;
      }
      case 'CMP': {
        raw = a - b;
        carryOut = a < b ? 1 : 0;
        auxCarry = ((a & 0x0F) < (b & 0x0F)) ? 1 : 0;
        const signA = (a >> 7) & 1;
        const signB = (b >> 7) & 1;
        const signR = ((raw & 0xFF) >> 7) & 1;
        overflow = (signA !== signB && signR !== signA) ? 1 : 0;
        break;
      }
    }

    const res8 = raw & 0xFF;
    const signFlag = (res8 & 0x80) ? 1 : 0;
    const zeroFlag = (res8 === 0) ? 1 : 0;
    const parityFlag = Helpers.calculateParity(res8);

    return {
      res8,
      raw,
      highByte: this.selectedOp === 'MUL' ? (raw >> 8) & 0xFF : 0,
      remainder: this.selectedOp === 'DIV' && b !== 0 ? a % b : 0,
      divideByZero: this.selectedOp === 'DIV' && b === 0,
      relation: a === b ? 'A == B' : a > b ? 'A > B' : 'A < B',
      flags: {
        CY: carryOut,
        Z: zeroFlag,
        S: signFlag,
        P: parityFlag,
        OV: overflow,
        AC: auxCarry
      },
      bitWiseCarries
    };
  }

  render() {
    if (!this.container) return;

    const res = this.computeResult();
    const op = this.operations[this.selectedOp];

    // Build Bit Switch Buttons for A and B
    let bitsAHtml = '';
    let bitsBHtml = '';
    let bitsResHtml = '';

    for (let i = 7; i >= 0; i--) {
      const bitValA = (this.valA >> i) & 1;
      const bitValB = (this.valB >> i) & 1;
      const bitValRes = (res.res8 >> i) & 1;

      bitsAHtml += `
        <button class="bit-switch ${bitValA ? 'bit-high' : 'bit-low'}" data-toggle-bit-a="${i}">
          <span class="bit-idx">${i}</span>
          <span class="bit-val">${bitValA}</span>
        </button>
      `;

      bitsBHtml += `
        <button class="bit-switch ${bitValB ? 'bit-high' : 'bit-low'}" data-toggle-bit-b="${i}">
          <span class="bit-idx">${i}</span>
          <span class="bit-val">${bitValB}</span>
        </button>
      `;

      bitsResHtml += `
        <div class="bit-switch bit-result ${bitValRes ? 'bit-high' : 'bit-low'}">
          <span class="bit-idx">${i}</span>
          <span class="bit-val">${bitValRes}</span>
        </div>
      `;
    }

    // Carry Ripple Visualizer (if ADD or SUB)
    let rippleHtml = '';
    if (res.bitWiseCarries.length > 0) {
      rippleHtml = `
        <div class="carry-ripple-strip">
          <span class="ripple-title">Bit-by-Bit Ripple Adder / Subtractor Stage:</span>
          <div class="ripple-stages-grid">
            ${res.bitWiseCarries.slice().reverse().map(c => `
              <div class="ripple-cell carry-ripple-active" style="animation-delay: ${(7 - c.bit) * 80}ms;">
                <div class="rc-bit-header">Bit ${c.bit}</div>
                <div class="rc-row">A: <strong>${c.a}</strong>, B: <strong>${c.b}</strong></div>
                <div class="rc-cin ${c.cIn ? 'cin-high' : ''}">Cin: ${c.cIn}</div>
                <div class="rc-sum">Sum: <strong>${c.sum}</strong></div>
                <div class="rc-cout ${c.cOut ? 'cout-high' : ''}">Cout: ${c.cOut}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    const hasShell = !!this.container.querySelector('#alu-3d-mount');
    if (!hasShell) {
      this.container.innerHTML = `
        <div class="glass-card" style="margin-bottom:1.25rem; padding:1.1rem 1.35rem;">
          <div class="card-header-flex" style="margin-bottom:0.85rem;">
            <div>
              <h3 class="gate-title">3D 8-Bit Arithmetic Logic Unit Pipeline</h3>
              <p class="gate-subtitle">Dataflow through Input Registers ➔ Arithmetic / Logic / Shifter Cores ➔ MUX ➔ Flags</p>
            </div>
            <div class="status-pill status-pill-high" id="alu-3d-op-pill">${op.name}</div>
          </div>

          <div class="viewport-3d-shell compact">
            <div class="hud-overlay-top">
              <div class="hud-status-badge">
                <span class="hud-dot amber"></span>
                <span id="alu-3d-telemetry">A: 0x${Helpers.toHex8(this.valA)} | B: 0x${Helpers.toHex8(this.valB)} ➔ OUT: 0x${Helpers.toHex8(res.res8)}</span>
              </div>
              <div class="hud-glass-bar" id="alu-3d-mode-pill">${op.category} Core Active</div>
            </div>
            <div class="viewport-3d-mount" id="alu-3d-mount"></div>
            <div class="hud-overlay-bottom">
              <div class="hud-hint-pill">Drag to Orbit • Scroll to Zoom • Toggle Bits Below to Fire Real-Time Data Flow</div>
            </div>
          </div>
        </div>

        <div id="alu-dynamic-controls"></div>
      `;
    }

    const mountEl = this.container.querySelector('#alu-3d-mount');
    if (window.aluLab3D && mountEl) {
      if (!hasShell || window.sceneManager?.activeMount !== mountEl) {
        window.aluLab3D.mount(mountEl);
      }
      window.aluLab3D.updateOperation(this.valA, this.valB, res.res8, res.flags, op.category, res.bitWiseCarries);
    }

    const opPill = document.getElementById('alu-3d-op-pill');
    if (opPill) opPill.textContent = op.name;
    const tel = document.getElementById('alu-3d-telemetry');
    if (tel) tel.textContent = `A: 0x${Helpers.toHex8(this.valA)} | B: 0x${Helpers.toHex8(this.valB)} ➔ OUT: 0x${Helpers.toHex8(res.res8)}`;
    const modePill = document.getElementById('alu-3d-mode-pill');
    if (modePill) modePill.textContent = `${op.category} Core Active`;

    const dyn = document.getElementById('alu-dynamic-controls');
    if (!dyn) return;

    dyn.innerHTML = `
      <div class="alu-lab-grid">
        <!-- Input & Controls Card -->
        <div class="glass-card alu-controls-card">
          <div class="card-header-flex">
            <div>
              <h3 class="gate-title">8-bit Arithmetic Logic Unit (ALU)</h3>
              <p class="gate-subtitle">Interactive Bit Swapping & Micro-Arithmetic</p>
            </div>
            <div class="status-pill status-pill-high">
              ${op.name}
            </div>
          </div>

          <!-- Operation Selector Tabs -->
          <div class="alu-op-selector-bar">
            ${Object.keys(this.operations).map(k => `
              <button class="op-pill-btn ${k === this.selectedOp ? 'op-pill-active' : ''}" data-alu-op="${k}">
                ${k}
              </button>
            `).join('')}
          </div>

          <!-- OPERAND A SECTION -->
          <div class="operand-input-panel">
            <div class="operand-header">
              <span class="operand-title">Operand A</span>
              <div class="operand-radix-values">
                <span>Dec: <strong>${this.valA}</strong> (${Helpers.unsignedToSigned8(this.valA)})</span>
                <span>Hex: <strong>0x${Helpers.toHex8(this.valA)}</strong></span>
                <span>Bin: <strong>${Helpers.toBin8(this.valA)}</strong></span>
              </div>
            </div>
            <div class="bit-switches-strip">
              ${bitsAHtml}
            </div>
          </div>

          <!-- OPERAND B SECTION (Disable for 1-operand ops) -->
          <div class="operand-input-panel ${this.selectedOp === 'INC_A' || this.selectedOp === 'DEC_A' || this.selectedOp === 'NOT_A' || this.selectedOp === 'SHL' || this.selectedOp === 'SHR' || this.selectedOp === 'SAR' || this.selectedOp === 'ROL' ? 'operand-disabled' : ''}">
            <div class="operand-header">
              <span class="operand-title">Operand B</span>
              <div class="operand-radix-values">
                <span>Dec: <strong>${this.valB}</strong> (${Helpers.unsignedToSigned8(this.valB)})</span>
                <span>Hex: <strong>0x${Helpers.toHex8(this.valB)}</strong></span>
                <span>Bin: <strong>${Helpers.toBin8(this.valB)}</strong></span>
              </div>
            </div>
            <div class="bit-switches-strip">
              ${bitsBHtml}
            </div>
          </div>

          <!-- Dynamic Carry Ripple Visualizer -->
          ${rippleHtml}
        </div>

        <!-- Output & Flags Card -->
        <div class="glass-card alu-output-card">
          <div class="tab-header">
            <h4>ALU Output & Status Flags</h4>
          </div>

          <!-- Primary Result Display -->
          <div class="alu-result-display-box">
            <div class="res-label">ALU 8-bit Result:</div>
            <div class="res-large-val">
              <span>0x${Helpers.toHex8(res.res8)}</span>
              <small class="res-sub">(${res.res8} Unsigned / ${Helpers.unsignedToSigned8(res.res8)} Signed)</small>
            </div>
            <div class="bit-switches-strip result-strip">
              ${bitsResHtml}
            </div>
          </div>

          <!-- Hardware Flags Register -->
          <div class="flags-register-panel">
            <span class="flags-title">Condition Flag Register (PSW):</span>
            <div class="flags-grid">
              <div class="flag-badge ${res.flags.CY ? 'flag-set' : 'flag-reset'}">
                <span class="flag-name">CY (Carry)</span>
                <span class="flag-val">${res.flags.CY}</span>
              </div>
              <div class="flag-badge ${res.flags.Z ? 'flag-set' : 'flag-reset'}">
                <span class="flag-name">Z (Zero)</span>
                <span class="flag-val">${res.flags.Z}</span>
              </div>
              <div class="flag-badge ${res.flags.S ? 'flag-set' : 'flag-reset'}">
                <span class="flag-name">S (Sign)</span>
                <span class="flag-val">${res.flags.S}</span>
              </div>
              <div class="flag-badge ${res.flags.P ? 'flag-set' : 'flag-reset'}">
                <span class="flag-name">P (Parity)</span>
                <span class="flag-val">${res.flags.P}</span>
              </div>
              <div class="flag-badge ${res.flags.OV ? 'flag-set' : 'flag-reset'}">
                <span class="flag-name">OV (Overflow)</span>
                <span class="flag-val">${res.flags.OV}</span>
              </div>
              <div class="flag-badge ${res.flags.AC ? 'flag-set' : 'flag-reset'}">
                <span class="flag-name">AC (Aux Carry)</span>
                <span class="flag-val">${res.flags.AC}</span>
              </div>
            </div>
          </div>

          <!-- Operation Mechanics Explanation -->
          <div class="alu-theory-box">
            <h5>Mathematical Mechanics:</h5>
            <p>${op.desc}</p>
            <div class="alu-notes-strip">
              <span class="note-chip">Category: ${op.category}</span>
              <span class="note-chip">Parity: ${res.flags.P ? 'Even (1)' : 'Odd (0)'}</span>
              <span class="note-chip">Sign: ${res.flags.S ? 'Negative (Bit 7=1)' : 'Positive (Bit 7=0)'}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEvents();
  }

  attachEvents() {
    this.container.querySelectorAll('[data-toggle-bit-a]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bit = parseInt(btn.getAttribute('data-toggle-bit-a'), 10);
        this.toggleBitA(bit);
      });
    });

    this.container.querySelectorAll('[data-toggle-bit-b]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bit = parseInt(btn.getAttribute('data-toggle-bit-b'), 10);
        this.toggleBitB(bit);
      });
    });

    this.container.querySelectorAll('[data-alu-op]').forEach(btn => {
      btn.addEventListener('click', () => {
        const op = btn.getAttribute('data-alu-op');
        this.setOperation(op);
      });
    });
  }
}

window.ALUPlayground = ALUPlayground;
