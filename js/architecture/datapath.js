/**
 * CPU DETECTIVE X — Cinematic CPU Architecture & Datapath Simulator
 * State-driven educational microarchitecture simulator with hardware-grade SVG schematics,
 * live animated bus pulses, dynamic component illumination, and comprehensive execution console.
 */

const ARCH_INSTRUCTION_PROGRAM = [
  { mnemonic: 'MVI A, 05H', op: 'MVI', dest: 'A', imm: 0x05, opcode: '3E 05', desc: 'Load immediate byte 05H into Accumulator' },
  { mnemonic: 'MVI B, 03H', op: 'MVI', dest: 'B', imm: 0x03, opcode: '06 03', desc: 'Load immediate byte 03H into Register B' },
  { mnemonic: 'ADD B',      op: 'ADD', src: 'B', opcode: '80', desc: 'Add Reg B (03H) to Accumulator (05H) -> Result 08H' },
  { mnemonic: 'STA 2060H',  op: 'STA', addr: 0x2060, opcode: '32 60 20', desc: 'Store Accumulator (08H) to Memory 2060H' },
  { mnemonic: 'INR A',      op: 'INR', dest: 'A', opcode: '3C', desc: 'Increment Accumulator by 1 -> Result 09H' },
  { mnemonic: 'HLT',        op: 'HLT', opcode: '76', desc: 'Halt CPU execution' }
];

class CPUDatapathSimulator {
  constructor(containerId = 'cpu-arch-view') {
    this.container = document.getElementById(containerId);

    // Hardware State
    this.state = {
      PC: 0x2000,
      IR: 0x00,
      MAR: 0x0000,
      MDR: 0x00,
      A: 0x00,
      B: 0x00,
      C: 0x00,
      D: 0x00,
      E: 0x00,
      H: 0x00,
      L: 0x00,
      ALU_Result: 0x00,
      Flags: { Z: 0, S: 0, CY: 0, P: 0, AC: 0 }
    };

    // Previous state snapshot for visual diffing
    this.prevState = JSON.parse(JSON.stringify(this.state));

    // Active visual indicators
    this.activeComponents = new Set();
    this.activeBuses = new Set(); // 'address-bus', 'data-bus', 'control-bus'
    this.controlSignals = [];
    this.busAnimationPacket = null; // { bus: 'address'|'data'|'control', from: {x,y}, to: {x,y}, val: '2000H' }

    // Execution Sequencer
    this.programIndex = 0;
    this.microStepIndex = 0;
    this.isRunning = false;
    this.timer = null;
    this.speedMs = 750;

    this.currentCycleInfo = {
      phase: 'IDLE', // IDLE, FETCH, DECODE, EXECUTE, MEM_READ, MEM_WRITE, HALT
      tState: 'T0',
      action: 'Processor standing by. Click Step Micro-op or Run Auto to initiate Fetch-Decode-Execute cycle.'
    };

    this.buildMicroSteps();
  }

  buildMicroSteps() {
    this.microSteps = [];

    // --- 1. MVI A, 05H ---
    this.microSteps.push(
      {
        phase: 'FETCH', t: 'T1', instIdx: 0,
        active: ['PC', 'MAR'], buses: ['address-bus'],
        sigs: ['PC_OUT', 'MAR_IN', 'ALE_PULSE'],
        packet: { bus: 'address', fromX: 135, fromY: 95, toX: 275, toY: 95, label: '2000H' },
        action: 'Fetch T1: Program Counter (2000H) drives Address Bus to Memory Address Register (MAR). ALE strobed.',
        update: { MAR: 0x2000 }
      },
      {
        phase: 'FETCH', t: 'T2', instIdx: 0,
        active: ['MAR', 'RAM', 'MDR'], buses: ['data-bus', 'control-bus'],
        sigs: ['MEM_READ', 'MDR_IN'],
        packet: { bus: 'data', fromX: 420, fromY: 155, toX: 420, toY: 215, label: '3EH' },
        action: 'Fetch T2: Control Unit asserts MEM_READ. Memory[2000H] (Opcode 3EH = MVI A) loaded into MDR.',
        update: { MDR: 0x3E }
      },
      {
        phase: 'FETCH', t: 'T3', instIdx: 0,
        active: ['MDR', 'IR', 'PC'], buses: ['data-bus'],
        sigs: ['MDR_OUT', 'IR_IN', 'PC_INC'],
        packet: { bus: 'data', fromX: 420, fromY: 245, toX: 140, toY: 345, label: '3EH' },
        action: 'Fetch T3: Opcode 3EH transferred into Instruction Register (IR). Program Counter increments to 2001H.',
        update: { IR: 0x3E, PC: 0x2001 }
      },
      {
        phase: 'DECODE', t: 'T4', instIdx: 0,
        active: ['IR', 'CU'], buses: ['control-bus'],
        sigs: ['DECODE_OPCODE', 'MICRO_SEQ_START'],
        action: 'Decode T4: Control Unit micro-sequencer decodes MVI A. Identifies 2-byte instruction; arms next fetch.',
        update: {}
      },
      {
        phase: 'EXECUTE', t: 'T5', instIdx: 0,
        active: ['PC', 'MAR', 'RAM', 'MDR'], buses: ['address-bus', 'data-bus'],
        sigs: ['PC_OUT', 'MEM_READ', 'PC_INC'],
        packet: { bus: 'address', fromX: 135, fromY: 95, toX: 275, toY: 95, label: '2001H' },
        action: 'Execute T5: PC (2001H) fetches immediate operand byte 05H into MDR. PC increments to 2002H.',
        update: { MAR: 0x2001, MDR: 0x05, PC: 0x2002 }
      },
      {
        phase: 'EXECUTE', t: 'T6', instIdx: 0,
        active: ['MDR', 'A'], buses: ['data-bus'],
        sigs: ['MDR_OUT', 'REG_A_IN'],
        packet: { bus: 'data', fromX: 420, fromY: 245, toX: 620, toY: 105, label: '05H' },
        action: 'Execute T6: Immediate operand 05H transferred from MDR over Data Bus into Accumulator (Register A).',
        update: { A: 0x05 }
      }
    );

    // --- 2. MVI B, 03H ---
    this.microSteps.push(
      {
        phase: 'FETCH', t: 'T1', instIdx: 1,
        active: ['PC', 'MAR'], buses: ['address-bus'],
        sigs: ['PC_OUT', 'MAR_IN'],
        packet: { bus: 'address', fromX: 135, fromY: 95, toX: 275, toY: 95, label: '2002H' },
        action: 'Fetch T1: PC (2002H) drives Address Bus to MAR.',
        update: { MAR: 0x2002 }
      },
      {
        phase: 'FETCH', t: 'T2', instIdx: 1,
        active: ['MAR', 'RAM', 'MDR'], buses: ['data-bus', 'control-bus'],
        sigs: ['MEM_READ'],
        packet: { bus: 'data', fromX: 420, fromY: 155, toX: 420, toY: 215, label: '06H' },
        action: 'Fetch T2: Memory[2002H] read -> MDR receives opcode 06H (MVI B).',
        update: { MDR: 0x06 }
      },
      {
        phase: 'FETCH', t: 'T3', instIdx: 1,
        active: ['MDR', 'IR', 'PC'], buses: ['data-bus'],
        sigs: ['IR_IN', 'PC_INC'],
        packet: { bus: 'data', fromX: 420, fromY: 245, toX: 140, toY: 345, label: '06H' },
        action: 'Fetch T3: MDR loads IR (06H). Program Counter increments to 2003H.',
        update: { IR: 0x06, PC: 0x2003 }
      },
      {
        phase: 'DECODE', t: 'T4', instIdx: 1,
        active: ['IR', 'CU'], buses: ['control-bus'],
        sigs: ['DECODE_OPCODE'],
        action: 'Decode T4: Control Unit decodes MVI B: prepare second byte fetch for Register B destination.',
        update: {}
      },
      {
        phase: 'EXECUTE', t: 'T5', instIdx: 1,
        active: ['PC', 'MAR', 'RAM', 'MDR'], buses: ['address-bus', 'data-bus'],
        sigs: ['MEM_READ', 'PC_INC'],
        packet: { bus: 'data', fromX: 420, fromY: 155, toX: 420, toY: 215, label: '03H' },
        action: 'Execute T5: Memory[2003H] (03H) fetched into MDR. PC increments to 2004H.',
        update: { MAR: 0x2003, MDR: 0x03, PC: 0x2004 }
      },
      {
        phase: 'EXECUTE', t: 'T6', instIdx: 1,
        active: ['MDR', 'B'], buses: ['data-bus'],
        sigs: ['MDR_OUT', 'REG_B_IN'],
        packet: { bus: 'data', fromX: 420, fromY: 245, toX: 810, toY: 105, label: '03H' },
        action: 'Execute T6: Immediate byte 03H loaded into Register B.',
        update: { B: 0x03 }
      }
    );

    // --- 3. ADD B ---
    this.microSteps.push(
      {
        phase: 'FETCH', t: 'T1', instIdx: 2,
        active: ['PC', 'MAR'], buses: ['address-bus'],
        sigs: ['PC_OUT', 'MAR_IN'],
        packet: { bus: 'address', fromX: 135, fromY: 95, toX: 275, toY: 95, label: '2004H' },
        action: 'Fetch T1: PC (2004H) -> MAR over Address Bus.',
        update: { MAR: 0x2004 }
      },
      {
        phase: 'FETCH', t: 'T2', instIdx: 2,
        active: ['MAR', 'RAM', 'MDR'], buses: ['data-bus'],
        sigs: ['MEM_READ'],
        packet: { bus: 'data', fromX: 420, fromY: 155, toX: 420, toY: 215, label: '80H' },
        action: 'Fetch T2: Memory[2004H] (80H = ADD B) fetched into MDR.',
        update: { MDR: 0x80 }
      },
      {
        phase: 'FETCH', t: 'T3', instIdx: 2,
        active: ['MDR', 'IR', 'PC'], buses: ['data-bus'],
        sigs: ['IR_IN', 'PC_INC'],
        packet: { bus: 'data', fromX: 420, fromY: 245, toX: 140, toY: 345, label: '80H' },
        action: 'Fetch T3: Opcode 80H loaded into IR. PC advances to 2005H.',
        update: { IR: 0x80, PC: 0x2005 }
      },
      {
        phase: 'DECODE', t: 'T4', instIdx: 2,
        active: ['IR', 'CU'], buses: ['control-bus'],
        sigs: ['ALU_OP_ADD', 'ROUT_B', 'ACC_READ'],
        action: 'Decode T4: Control Unit configures ALU for 8-bit addition. Arms Accumulator and Register B outputs.',
        update: {}
      },
      {
        phase: 'EXECUTE', t: 'T5', instIdx: 2,
        active: ['A', 'B', 'ALU'], buses: ['data-bus', 'control-bus'],
        sigs: ['ALU_EXEC', 'CARRY_PROPAGATE'],
        packet: { bus: 'data', fromX: 620, fromY: 120, toX: 620, toY: 340, label: '05H+03H' },
        action: 'Execute T5: Operand A (05H) and Reg B (03H) fed into ALU adder core. ALU evaluates 05H + 03H = 08H.',
        update: { ALU_Result: 0x08 }
      },
      {
        phase: 'EXECUTE', t: 'T6', instIdx: 2,
        active: ['ALU', 'A', 'FLAGS'], buses: ['data-bus'],
        sigs: ['ALU_OUT', 'REG_A_IN', 'FLAGS_UPDATE'],
        packet: { bus: 'data', fromX: 620, fromY: 380, toX: 620, toY: 105, label: '08H' },
        action: 'Execute T6: ALU sum 08H written back into Accumulator. Flags updated: Z=0, S=0, CY=0, P=1.',
        update: { A: 0x08, Flags: { Z: 0, S: 0, CY: 0, P: 1, AC: 0 } }
      }
    );

    // --- 4. STA 2060H ---
    this.microSteps.push(
      {
        phase: 'FETCH', t: 'T1', instIdx: 3,
        active: ['PC', 'MAR'], buses: ['address-bus'],
        sigs: ['PC_OUT', 'MAR_IN'],
        action: 'Fetch T1: PC (2005H) -> MAR.',
        update: { MAR: 0x2005 }
      },
      {
        phase: 'FETCH', t: 'T2', instIdx: 3,
        active: ['MAR', 'RAM', 'MDR'], buses: ['data-bus'],
        sigs: ['MEM_READ'],
        action: 'Fetch T2: Opcode 32H (STA) fetched into MDR.',
        update: { MDR: 0x32 }
      },
      {
        phase: 'FETCH', t: 'T3', instIdx: 3,
        active: ['MDR', 'IR', 'PC'], buses: ['data-bus'],
        sigs: ['IR_IN', 'PC_INC'],
        action: 'Fetch T3: Opcode 32H -> IR. PC advances to 2006H.',
        update: { IR: 0x32, PC: 0x2006 }
      },
      {
        phase: 'DECODE', t: 'T4', instIdx: 3,
        active: ['IR', 'CU'], buses: ['control-bus'],
        sigs: ['FETCH_ADDR_16'],
        action: 'Decode T4: CU identifies 3-byte STA instruction: initiates 16-bit address operand fetch (2060H).',
        update: {}
      },
      {
        phase: 'EXECUTE', t: 'T5', instIdx: 3,
        active: ['PC', 'MAR', 'RAM', 'MDR'], buses: ['address-bus'],
        sigs: ['MAR_IN', 'PC_INC_2'],
        packet: { bus: 'address', fromX: 135, fromY: 95, toX: 275, toY: 95, label: '2060H' },
        action: 'Execute T5: Target address 2060H loaded into MAR. PC increments to 2008H.',
        update: { MAR: 0x2060, PC: 0x2008 }
      },
      {
        phase: 'MEM_WRITE', t: 'T6', instIdx: 3,
        active: ['A', 'MDR', 'RAM'], buses: ['data-bus', 'control-bus'],
        sigs: ['REG_A_OUT', 'MEM_WRITE_PULSE'],
        packet: { bus: 'data', fromX: 620, fromY: 105, toX: 420, toY: 120, label: '08H' },
        action: 'Write T6: Accumulator data (08H) driven through MDR and written into RAM at address [2060H].',
        update: { MDR: 0x08 }
      }
    );

    // --- 5. INR A ---
    this.microSteps.push(
      {
        phase: 'FETCH', t: 'T1', instIdx: 4,
        active: ['PC', 'MAR'], buses: ['address-bus'],
        sigs: ['PC_OUT', 'MAR_IN'],
        action: 'Fetch T1: PC (2008H) -> MAR.',
        update: { MAR: 0x2008 }
      },
      {
        phase: 'FETCH', t: 'T2', instIdx: 4,
        active: ['MAR', 'RAM', 'MDR'], buses: ['data-bus'],
        sigs: ['MEM_READ'],
        action: 'Fetch T2: Opcode 3CH (INR A) fetched into MDR.',
        update: { MDR: 0x3C }
      },
      {
        phase: 'FETCH', t: 'T3', instIdx: 4,
        active: ['MDR', 'IR', 'PC'], buses: ['data-bus'],
        sigs: ['IR_IN', 'PC_INC'],
        action: 'Fetch T3: Opcode 3CH -> IR. PC advances to 2009H.',
        update: { IR: 0x3C, PC: 0x2009 }
      },
      {
        phase: 'DECODE', t: 'T4', instIdx: 4,
        active: ['IR', 'CU'], buses: ['control-bus'],
        sigs: ['ALU_OP_INC'],
        action: 'Decode T4: CU decodes INR A: Increment Accumulator via internal ALU adder.',
        update: {}
      },
      {
        phase: 'EXECUTE', t: 'T5', instIdx: 4,
        active: ['A', 'ALU', 'FLAGS'], buses: ['data-bus'],
        sigs: ['ALU_EXEC', 'REG_A_IN', 'FLAGS_UPDATE'],
        packet: { bus: 'data', fromX: 620, fromY: 380, toX: 620, toY: 105, label: '09H' },
        action: 'Execute T5: ALU calculates 08H + 1 -> 09H. Accumulator updated. CY remains unaffected.',
        update: { A: 0x09, ALU_Result: 0x09 }
      }
    );

    // --- 6. HLT ---
    this.microSteps.push(
      {
        phase: 'FETCH', t: 'T1', instIdx: 5,
        active: ['PC', 'MAR'], buses: ['address-bus'],
        sigs: ['PC_OUT'],
        action: 'Fetch T1: PC (2009H) placed onto Address Bus.',
        update: { MAR: 0x2009 }
      },
      {
        phase: 'FETCH', t: 'T2', instIdx: 5,
        active: ['MAR', 'RAM', 'MDR'], buses: ['data-bus'],
        sigs: ['MEM_READ'],
        action: 'Fetch T2: Opcode 76H (HLT) fetched into MDR.',
        update: { MDR: 0x76 }
      },
      {
        phase: 'FETCH', t: 'T3', instIdx: 5,
        active: ['MDR', 'IR'], buses: ['data-bus'],
        sigs: ['IR_IN'],
        action: 'Fetch T3: Opcode 76H loaded into IR.',
        update: { IR: 0x76 }
      },
      {
        phase: 'HALT', t: 'T4', instIdx: 5,
        active: ['IR', 'CU'], buses: ['control-bus'],
        sigs: ['HALT_CPU', 'BUS_FLOAT'],
        action: 'Halt T4: Control Unit asserts HALT signal. Microprocessor clocks frozen. Simulation finished.',
        update: {}
      }
    );
  }

  step() {
    if (this.microStepIndex >= this.microSteps.length) {
      this.pause();
      Helpers.showToast('CPU Architecture execution flow completed!', 'success', 2500);
      return;
    }

    this.prevState = JSON.parse(JSON.stringify(this.state));
    const step = this.microSteps[this.microStepIndex];
    this.programIndex = step.instIdx;
    this.activeComponents = new Set(step.active || []);
    this.activeBuses = new Set(step.buses || []);
    this.controlSignals = step.sigs || [];
    this.busAnimationPacket = step.packet || null;

    if (step.update) {
      Object.assign(this.state, step.update);
    }

    this.currentCycleInfo = {
      phase: step.phase,
      tState: step.t,
      action: step.action
    };

    this.microStepIndex++;
    this.render();
  }

  run() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.timer = setInterval(() => {
      if (this.microStepIndex >= this.microSteps.length) {
        this.pause();
      } else {
        this.step();
      }
    }, this.speedMs);
    this.render();
  }

  pause() {
    this.isRunning = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.render();
  }

  reset() {
    this.pause();
    this.state = {
      PC: 0x2000,
      IR: 0x00,
      MAR: 0x0000,
      MDR: 0x00,
      A: 0x00,
      B: 0x00,
      C: 0x00,
      D: 0x00,
      E: 0x00,
      H: 0x00,
      L: 0x00,
      ALU_Result: 0x00,
      Flags: { Z: 0, S: 0, CY: 0, P: 0, AC: 0 }
    };
    this.prevState = JSON.parse(JSON.stringify(this.state));
    this.programIndex = 0;
    this.microStepIndex = 0;
    this.activeComponents.clear();
    this.activeBuses.clear();
    this.controlSignals = [];
    this.busAnimationPacket = null;
    this.currentCycleInfo = {
      phase: 'IDLE',
      tState: 'T0',
      action: 'Processor standing by. Click Step Micro-op or Run Auto to initiate Fetch-Decode-Execute cycle.'
    };
    this.render();
  }

  setSpeed(ms) {
    this.speedMs = ms;
    if (this.isRunning) {
      this.pause();
      this.run();
    }
  }

  render() {
    if (!this.container) return;

    const currentInst = ARCH_INSTRUCTION_PROGRAM[this.programIndex] || ARCH_INSTRUCTION_PROGRAM[0];
    const progressPct = Math.round((this.microStepIndex / this.microSteps.length) * 100);
    const hasShell = !!this.container.querySelector('#datapath-3d-mount');

    if (!hasShell) {
      this.container.innerHTML = `
        <div class="cpu-arch-grid">
          <!-- Main 3D Datapath Canvas Card -->
          <div class="glass-card datapath-canvas-card">
            <div class="card-header-flex">
              <div>
                <div class="hero-eyebrow" style="margin-bottom:0.35rem;">
                  <span class="status-indicator-dot" style="background: var(--neon-red);"></span>
                  3D MICRO-ARCHITECTURE INSTRUMENTATION
                </div>
                <h3 class="gate-title">Von Neumann 3D Datapath & Bus Topology</h3>
                <p class="gate-subtitle">Interactive 3D signal propagation across 16-bit Address, 8-bit Data, and Control Buses</p>
              </div>
              <div class="cycle-phase-pill phase-${this.currentCycleInfo.phase.toLowerCase()}" id="datapath-phase-pill">
                Phase: <strong>${this.currentCycleInfo.phase}</strong> (${this.currentCycleInfo.tState})
              </div>
            </div>

            <!-- 3D Datapath Stage -->
            <div class="viewport-3d-shell">
              <div class="hud-overlay-top">
                <div class="hud-status-badge">
                  <span class="hud-dot amber"></span>
                  <span id="datapath-3d-packet-badge">${this.busAnimationPacket ? `${this.busAnimationPacket.bus.toUpperCase()} BUS: ${this.busAnimationPacket.label}` : '3D BUS IDLE'}</span>
                </div>
                <div class="hud-glass-bar">
                  <span style="font-family:var(--font-mono);">PC: <strong id="datapath-hud-pc">${Helpers.toHex16(this.state.PC)}H</strong></span>
                  <span>|</span>
                  <span style="font-family:var(--font-mono);">ACC: <strong id="datapath-hud-acc">${Helpers.toHex8(this.state.A)}H</strong></span>
                </div>
              </div>

              <div class="viewport-3d-mount" id="datapath-3d-mount"></div>

              <div class="hud-overlay-bottom">
                <div class="hud-hint-pill">Drag to Orbit • Scroll to Zoom • Step Micro-ops to Watch 3D Bus Capsules</div>
              </div>
            </div>

            <!-- Simulation Controls Strip -->
            <div class="execution-controls-bar" id="datapath-controls-strip"></div>
          </div>

          <!-- Right-Hand Execution Console -->
          <div class="glass-card datapath-queue-card" id="datapath-console-col"></div>
        </div>
      `;
    }

    // Mount & update 3D stage
    const mountEl = this.container.querySelector('#datapath-3d-mount');
    if (window.datapathLab3D && mountEl) {
      if (!hasShell || window.sceneManager?.activeMount !== mountEl) {
        window.datapathLab3D.mount(mountEl);
      }
      window.datapathLab3D.updateFromState(this.state, this.activeComponents, this.activeBuses, this.currentCycleInfo.phase);
    }

    // Update top phase pill & HUD badges in place
    const phasePill = document.getElementById('datapath-phase-pill');
    if (phasePill) {
      phasePill.className = `cycle-phase-pill phase-${this.currentCycleInfo.phase.toLowerCase()}`;
      phasePill.innerHTML = `Phase: <strong>${this.currentCycleInfo.phase}</strong> (${this.currentCycleInfo.tState})`;
    }
    const pktBadge = document.getElementById('datapath-3d-packet-badge');
    if (pktBadge) {
      pktBadge.textContent = this.busAnimationPacket
        ? `${this.busAnimationPacket.bus.toUpperCase()} BUS: ${this.busAnimationPacket.label}`
        : `3D BUS ${this.currentCycleInfo.phase}`;
    }
    const hudPc = document.getElementById('datapath-hud-pc');
    if (hudPc) hudPc.textContent = `${Helpers.toHex16(this.state.PC)}H`;
    const hudAcc = document.getElementById('datapath-hud-acc');
    if (hudAcc) hudAcc.textContent = `${Helpers.toHex8(this.state.A)}H`;

    // Update Controls Strip
    const ctrlStrip = document.getElementById('datapath-controls-strip');
    if (ctrlStrip) {
      ctrlStrip.innerHTML = `
        <div class="toolbar-group">
          <button class="btn btn-primary" id="btn-arch-step">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>
            Step Micro-op
          </button>
          ${this.isRunning ? `
            <button class="btn btn-warning" id="btn-arch-pause">Pause</button>
          ` : `
            <button class="btn btn-success" id="btn-arch-run">Run Auto</button>
          `}
          <button class="btn btn-secondary" id="btn-arch-reset">Reset</button>
        </div>

        <div class="speed-control-box">
          <label for="arch-speed-slider">Clock Delay:</label>
          <input type="range" min="200" max="1800" step="100" value="${this.speedMs}" id="arch-speed-slider">
          <span>${this.speedMs}ms</span>
        </div>
      `;
    }

    // Update Right Console Panel
    const consoleCol = document.getElementById('datapath-console-col');
    if (consoleCol) {
      consoleCol.innerHTML = `
        <div class="tab-header">
          <h4>Execution Console & Micro-ops</h4>
        </div>

        <div class="current-inst-banner">
          <div class="inst-banner-meta">
            <span class="inst-banner-label">Active Instruction:</span>
            <span class="status-pill status-ready">Opcode: ${currentInst.opcode || 'N/A'}</span>
          </div>
          <div class="inst-banner-code"><code>${currentInst.mnemonic}</code></div>
          <div class="inst-banner-desc">${currentInst.desc}</div>
        </div>

        <div class="exec-progress-panel">
          <div class="progress-labels">
            <span>Micro-op Step: ${this.microStepIndex} / ${this.microSteps.length}</span>
            <span>${progressPct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${progressPct}%;"></div>
          </div>
        </div>

        <div class="micro-action-box">
          <div class="action-phase-label">
            Execution Phase: <strong class="phase-txt-${this.currentCycleInfo.phase.toLowerCase()}">${this.currentCycleInfo.phase} (${this.currentCycleInfo.tState})</strong>
          </div>
          <p class="action-narrative">${this.currentCycleInfo.action}</p>
          <div class="active-signals-tags">
            <span class="signals-title">Asserted Control Signals:</span>
            <div class="signals-cloud">
              ${this.controlSignals.length ? this.controlSignals.map(s => `<span class="signal-tag">${s}</span>`).join('') : '<span class="signal-idle">Bus Idle</span>'}
            </div>
          </div>
        </div>

        <div class="reg-changes-box">
          <h5>Register State Transition:</h5>
          <div class="reg-diff-row"><span>Accumulator (A):</span><strong>${Helpers.toHex8(this.prevState.A)}H → ${Helpers.toHex8(this.state.A)}H</strong></div>
          <div class="reg-diff-row"><span>Reg B:</span><strong>${Helpers.toHex8(this.prevState.B)}H → ${Helpers.toHex8(this.state.B)}H</strong></div>
          <div class="reg-diff-row"><span>Memory Address (MAR):</span><strong>${Helpers.toHex16(this.state.MAR)}H</strong></div>
        </div>

        <div class="arch-instructions-queue">
          <h5>Program Instruction Flow:</h5>
          <div class="flow-list-container">
            <ol class="flow-list">
              ${ARCH_INSTRUCTION_PROGRAM.map((inst, idx) => `
                <li class="${idx === this.programIndex ? 'flow-active' : (idx < this.programIndex ? 'flow-done' : '')}">
                  <div class="flow-item-header">
                    <code>${inst.mnemonic}</code>
                    ${idx === this.programIndex ? '<span class="flow-pill-exec">Executing</span>' : ''}
                  </div>
                  <div class="flow-desc">${inst.desc}</div>
                </li>
              `).join('')}
            </ol>
          </div>
        </div>
      `;
    }

    // Rebind button handlers
    document.getElementById('btn-arch-step')?.addEventListener('click', () => this.step());
    document.getElementById('btn-arch-run')?.addEventListener('click', () => this.run());
    document.getElementById('btn-arch-pause')?.addEventListener('click', () => this.pause());
    document.getElementById('btn-arch-reset')?.addEventListener('click', () => this.reset());
    document.getElementById('arch-speed-slider')?.addEventListener('input', (e) => {
      this.setSpeed(parseInt(e.target.value, 10));
    });
  }
}

window.CPUDatapathSimulator = CPUDatapathSimulator;
