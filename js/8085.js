/**
 * CPU DETECTIVE X — 8085 Microprocessor Laboratory & 3D 40-Pin DIP Studio
 * Supports MVI, MOV, ADD, SUB, INR, DCR, LDA, STA, JMP, CMP, HLT and full 8085 ISA.
 * Features: Live 8085 Architecture Block Diagram, 3D 40-Pin Explodable DIP, Assembly Editor,
 * Assemble/Step/Run/Pause/Reset, Registers, Flags, Memory Viewer & ISA Reference.
 */

window.mount8085Microprocessor = function mount8085Microprocessor(container, { sceneController, showToast }) {
  const parser = new window.AssemblyParser(window.INSTRUCTION_DATA);
  const engine = new window.CPU8085Engine();
  const proc3D = window.processor8085_3D;

  const DEFAULT_CODE = `; Intel 8085 Microprocessor Demonstration Program
; Executes MVI, MOV, ADD, INR, DCR, SUB, STA, LDA, JMP, CMP, HLT

START:
        MVI A, 08H      ; A = 08H
        MVI B, 05H      ; B = 05H
        ADD B           ; A = A + B = 0DH
        INR A           ; A = 0EH
        DCR B           ; B = 04H
        SUB B           ; A = A - B = 0AH
        STA 2050H       ; Memory[2050H] = 0AH
        MVI A, 00H      ; Clear A
        LDA 2050H       ; Reload A = 0AH from 2050H
        JMP VERIFY      ; Jump to VERIFY label
SKIP:   MVI A, FFH      ; Skipped by JMP
VERIFY: MOV C, A        ; C = A (0AH)
        CMP B           ; Compare A with B (updates flags)
        HLT             ; Halt Processor`;

  let memPageBase = 0x2040;
  let viewMode = '3d'; // '3d' | 'arch'
  let exploded = false;
  let runTimer = null;
  let lastMnemonic = 'IDLE';
  let lastTraceMsg = 'Ready. Assemble program, then click Step or Run.';
  let lastPinInfo = 'Click 40-pin DIP package or Toggle Internal View to inspect functional units.';
  let prevRegs = { ...engine.registers };

  container.innerHTML = `
    <div class="app-shell">
      <div class="app-header">
        <div>
          <h2>INTEL 8085 MICROPROCESSOR LABORATORY</h2>
          <p>8085 Architecture Diagram, 3D 40-Pin DIP, Assembler & Instruction Execution Simulator</p>
        </div>
        <div class="cdx-btn-row">
          <button type="button" class="cdx-btn primary" id="btn-8085-assemble">Assemble</button>
          <button type="button" class="cdx-btn ok" id="btn-8085-step">Step</button>
          <button type="button" class="cdx-btn ok" id="btn-8085-run">Run</button>
          <button type="button" class="cdx-btn" id="btn-8085-pause">Pause</button>
          <button type="button" class="cdx-btn danger" id="btn-8085-reset">Reset</button>
        </div>
      </div>

      <div class="app-split-lab">
        <div class="app-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;">
            <div class="cdx-btn-row">
              <button type="button" class="cdx-btn active" data-8085-view="3d">3D 40-Pin DIP</button>
              <button type="button" class="cdx-btn" data-8085-view="arch">8085 Architecture Diagram</button>
            </div>
            <button type="button" class="cdx-btn" id="btn-8085-explode">Internal Die</button>
          </div>

          <div id="host-8085-3d" class="cdx-sub3d-stage" style="height:235px;">
            <canvas id="cpu8085-sub3d-canvas" class="cdx-sub3d-canvas"></canvas>
            <div class="cdx-sub3d-overlay">
              <span class="cdx-sub3d-badge" id="badge-8085-tstates">T-STATES: 0</span>
              <span class="cdx-sub3d-badge" id="badge-8085-pc">PC: 2000H</span>
            </div>
          </div>

          <div id="host-8085-arch" style="display:none;height:235px;background:#13171f;border:1px solid #353e4e;border-radius:4px;padding:6px;"></div>

          <div id="info-8085-dip" style="margin-top:8px;font-family:var(--font-mono);font-size:11px;color:#aeb8c7;background:#161a21;padding:6px 8px;border:1px solid #303846;border-radius:3px;">
            ${Helpers.escapeHtml(lastPinInfo)}
          </div>

          <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="font-family:var(--font-mono);font-size:11px;color:#d8a657;">ASSEMBLY EDITOR</span>
            <select class="cdx-select" id="sel-8085-sample" style="width:210px;">
              <option value="default">Core CSA Showcase (All 11 Ops)</option>
              ${Object.entries(window.CPU_SAMPLES || {})
                .map(([k, v]) => `<option value="${Helpers.escapeHtml(k)}">${Helpers.escapeHtml(v.title)}</option>`)
                .join('')}
            </select>
          </div>
          <textarea id="txt-8085-code" class="cdx-textarea" spellcheck="false" style="min-height:140px;">${DEFAULT_CODE}</textarea>
          <div id="trace-8085-status" style="margin-top:6px;font-family:var(--font-mono);font-size:11px;color:#f3d296;">
            ${Helpers.escapeHtml(lastTraceMsg)}
          </div>
        </div>

        <div class="app-card">
          <h3>Registers & Status Flags</h3>
          <div class="reg-grid" id="regs-8085-grid" style="margin-bottom:8px;"></div>
          <div class="flag-strip" id="flags-8085-strip" style="margin-bottom:12px;"></div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <h3 style="margin:0;">Memory Map Viewer (16-Byte Page)</h3>
            <div class="cdx-btn-row" style="gap:4px;">
              <input type="text" id="inp-8085-memaddr" class="cdx-input" value="2040H" style="width:74px;padding:3px 6px;font-size:11px;" />
              <button type="button" class="cdx-btn" id="btn-8085-memgo">Go</button>
            </div>
          </div>
          <div class="mem-grid" id="mem-8085-grid" style="margin-bottom:12px;"></div>

          <h3>Instruction Reference (Quick ISA)</h3>
          <div style="max-height:125px;overflow-y:auto;font-family:var(--font-mono);font-size:10px;color:#aeb8c7;background:#161a21;padding:6px 8px;border:1px solid #303846;border-radius:3px;" id="ref-8085-list"></div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#cpu8085-sub3d-canvas');
  if (proc3D && sceneController) {
    if (!proc3D.scene) proc3D.buildScene();
    sceneController.registerSubSceneCanvas('cpu-8085', proc3D, canvas);
    proc3D.onExplodeToggled = (isExp) => {
      exploded = isExp;
    };
    proc3D.onUnitSelected = (key, spec) => {
      if (spec) {
        lastPinInfo = `${key}: ${spec.desc || 'Internal 8085 Functional Block'}`;
        const el = container.querySelector('#info-8085-dip');
        if (el) el.textContent = lastPinInfo;
      }
    };
  }

  function renderArchDiagram() {
    const host = container.querySelector('#host-8085-arch');
    if (!host) return;
    const mn = lastMnemonic;
    const isAlu = ['ADD', 'SUB', 'INR', 'DCR', 'CMP'].includes(mn);
    const isMem = ['LDA', 'STA', 'MVI'].includes(mn);
    const isJump = ['JMP', 'JZ', 'JNZ', 'JC', 'JNC'].includes(mn);
    const activeFill = '#2f291e';
    const baseFill = '#1b2029';
    const actStroke = '#d8a657';
    const baseStroke = '#455064';

    host.innerHTML = `
      <svg viewBox="0 0 460 210" width="100%" height="100%">
        <!-- 8-Bit Internal Data Bus -->
        <rect x="20" y="96" width="420" height="14" rx="2" fill="#232a36" stroke="${mn !== 'IDLE' ? '#78b78c' : '#4a5568'}" stroke-width="1.5"/>
        <text x="230" y="106" fill="#d7e0ec" font-family="monospace" font-size="9" text-anchor="middle">8-BIT INTERNAL DATA BUS (OP: ${Helpers.escapeHtml(mn)})</text>

        <!-- Accumulator (A) -->
        <rect x="24" y="16" width="84" height="54" rx="4" fill="${isAlu || isMem || mn === 'MOV' ? activeFill : baseFill}" stroke="${isAlu || isMem ? actStroke : baseStroke}" stroke-width="1.6"/>
        <text x="66" y="38" fill="#f3d296" font-family="monospace" font-size="10" text-anchor="middle">ACC (A)</text>
        <text x="66" y="55" fill="#fff" font-family="monospace" font-size="12" font-weight="700" text-anchor="middle">${Helpers.toHex8(engine.registers.A)}H</text>
        <line x1="66" y1="70" x2="66" y2="96" stroke="#78b78c" stroke-width="1.5"/>

        <!-- Temp Reg & Flags -->
        <rect x="122" y="16" width="76" height="54" rx="4" fill="${isAlu ? activeFill : baseFill}" stroke="${isAlu ? actStroke : baseStroke}" stroke-width="1.6"/>
        <text x="160" y="36" fill="#cfd7e3" font-family="monospace" font-size="9.5" text-anchor="middle">FLAGS</text>
        <text x="160" y="54" fill="#8de0a8" font-family="monospace" font-size="9.5" text-anchor="middle">Z:${engine.flags.Z} C:${engine.flags.CY} S:${engine.flags.S}</text>

        <!-- Instruction Reg & Decoder -->
        <rect x="212" y="16" width="106" height="54" rx="4" fill="${mn !== 'IDLE' ? activeFill : baseFill}" stroke="${mn !== 'IDLE' ? '#78b78c' : baseStroke}" stroke-width="1.6"/>
        <text x="265" y="36" fill="#f3d296" font-family="monospace" font-size="9.5" text-anchor="middle">IR & DECODER</text>
        <text x="265" y="54" fill="#fff" font-family="monospace" font-size="10.5" text-anchor="middle">${Helpers.escapeHtml(mn)}</text>
        <line x1="265" y1="70" x2="265" y2="96" stroke="#d8a657" stroke-width="1.5"/>

        <!-- Timing & Control -->
        <rect x="332" y="16" width="106" height="54" rx="4" fill="${baseFill}" stroke="${actStroke}" stroke-width="1.5"/>
        <text x="385" y="36" fill="#f3d296" font-family="monospace" font-size="9.5" text-anchor="middle">TIMING & CTRL</text>
        <text x="385" y="54" fill="#aeb8c7" font-family="monospace" font-size="10" text-anchor="middle">T-States: ${engine.totalTStates}</text>

        <!-- ALU Block -->
        <polygon points="34,132 146,132 130,194 50,194" fill="${isAlu ? activeFill : baseFill}" stroke="${isAlu ? '#8de0a8' : baseStroke}" stroke-width="1.8"/>
        <text x="90" y="166" fill="#fff" font-family="monospace" font-size="11" font-weight="700" text-anchor="middle">8-BIT ALU</text>
        <line x1="90" y1="110" x2="90" y2="132" stroke="#d8a657" stroke-width="1.5"/>

        <!-- General Purpose Registers + PC/SP -->
        <rect x="166" y="132" width="160" height="64" rx="4" fill="${isJump || mn === 'MOV' ? activeFill : baseFill}" stroke="${isJump ? actStroke : baseStroke}" stroke-width="1.6"/>
        <text x="246" y="149" fill="#f3d296" font-family="monospace" font-size="9.5" text-anchor="middle">REGISTER ARRAY (B C D E H L)</text>
        <text x="246" y="166" fill="#e5ebf3" font-family="monospace" font-size="9.5" text-anchor="middle">B:${Helpers.toHex8(engine.registers.B)} C:${Helpers.toHex8(engine.registers.C)} H:${Helpers.toHex8(engine.registers.H)} L:${Helpers.toHex8(engine.registers.L)}</text>
        <text x="246" y="183" fill="#8de0a8" font-family="monospace" font-size="9.5" text-anchor="middle">PC:${Helpers.toHex16(engine.PC)}H SP:${Helpers.toHex16(engine.SP)}H</text>
        <line x1="246" y1="110" x2="246" y2="132" stroke="#78b78c" stroke-width="1.5"/>

        <!-- Address / Data Buffer -->
        <rect x="342" y="132" width="96" height="64" rx="4" fill="${isMem ? activeFill : baseFill}" stroke="${isMem ? '#8de0a8' : baseStroke}" stroke-width="1.6"/>
        <text x="390" y="155" fill="#f3d296" font-family="monospace" font-size="9.5" text-anchor="middle">ADDR/DATA BUF</text>
        <text x="390" y="176" fill="#aeb8c7" font-family="monospace" font-size="9.5" text-anchor="middle">A15-A0 / AD7-0</text>
        <line x1="390" y1="110" x2="390" y2="132" stroke="#d8a657" stroke-width="1.5"/>
      </svg>
    `;
  }

  function renderTelemetry() {
    const regNames = ['A', 'B', 'C', 'D', 'E', 'H', 'L'];
    const regGrid = container.querySelector('#regs-8085-grid');
    if (regGrid) {
      const cells = [
        ...regNames.map((r) => [r, Helpers.toHex8(engine.registers[r]), prevRegs[r] !== engine.registers[r]]),
        ['PC', Helpers.toHex16(engine.PC), false],
        ['SP', Helpers.toHex16(engine.SP), false]
      ];
      regGrid.innerHTML = cells
        .map(
          ([k, v, changed]) => `
        <div class="reg-cell ${changed ? 'changed' : ''}">
          <span class="reg-k">${k}</span>
          <span class="reg-v">${v}</span>
        </div>
      `
        )
        .join('');
    }
    prevRegs = { ...engine.registers };

    const flagsEl = container.querySelector('#flags-8085-strip');
    if (flagsEl) {
      flagsEl.innerHTML = ['S', 'Z', 'AC', 'P', 'CY']
        .map((f) => `<span class="flag-chip ${engine.flags[f] ? 'set' : ''}">${f}: ${engine.flags[f]}</span>`)
        .join('');
    }

    const bT = container.querySelector('#badge-8085-tstates');
    if (bT) bT.textContent = `T-STATES: ${engine.totalTStates}`;
    const bPC = container.querySelector('#badge-8085-pc');
    if (bPC) bPC.textContent = `PC: ${Helpers.toHex16(engine.PC)}H`;

    const memGrid = container.querySelector('#mem-8085-grid');
    if (memGrid) {
      let html = '';
      for (let i = 0; i < 16; i++) {
        const addr = (memPageBase + i) & 0xffff;
        const val = engine.memory[addr] || 0;
        html += `
          <div class="mem-cell ${val !== 0 ? 'nonzero' : ''}">
            <span class="mem-addr">${Helpers.toHex16(addr)}</span>
            <span>${Helpers.toHex8(val)}</span>
          </div>
        `;
      }
      memGrid.innerHTML = html;
    }

    const traceEl = container.querySelector('#trace-8085-status');
    if (traceEl) traceEl.textContent = lastTraceMsg;

    renderArchDiagram();
  }

  function renderISARef() {
    const refEl = container.querySelector('#ref-8085-list');
    if (!refEl || !window.INSTRUCTION_DATA) return;
    const keys = ['MVI', 'MOV', 'ADD', 'SUB', 'INR', 'DCR', 'LDA', 'STA', 'JMP', 'CMP', 'HLT'];
    refEl.innerHTML = keys
      .map((k) => {
        const info = window.INSTRUCTION_DATA[k];
        if (!info) return '';
        return `<div style="padding:2px 0;border-bottom:1px solid #242a35;"><strong style="color:#d8a657;">${k}</strong> (${info.bytes}B, ${info.tStates}T, Flags:${info.flags}) — ${Helpers.escapeHtml(info.description)}</div>`;
      })
      .join('');
  }

  function stopRunTimer() {
    if (runTimer) {
      clearInterval(runTimer);
      runTimer = null;
    }
  }

  function assembleCode() {
    stopRunTimer();
    const codeEl = container.querySelector('#txt-8085-code');
    const source = codeEl ? codeEl.value : DEFAULT_CODE;
    const parsed = parser.parse(source, 0x2000);
    if (!parsed.success) {
      lastMnemonic = 'ERR';
      lastTraceMsg = `Syntax Error Line ${parsed.errors[0].line}: ${parsed.errors[0].message}`;
      renderTelemetry();
      return false;
    }
    const sel = container.querySelector('#sel-8085-sample');
    const sampleObj = sel && window.CPU_SAMPLES ? window.CPU_SAMPLES[sel.value] : null;
    engine.loadProgram(parsed, sampleObj ? sampleObj.memoryPreloads : {});
    lastMnemonic = 'READY';
    lastTraceMsg = `Assembled ${parsed.instructions.length} instructions at 2000H. Ready to Step or Run.`;
    renderTelemetry();
    return true;
  }

  function doStep() {
    if (!engine.parsedProgram) assembleCode();
    if (engine.halted) {
      stopRunTimer();
      lastMnemonic = 'HLT';
      lastTraceMsg = `Processor HALTED at ${Helpers.toHex16(engine.PC)}H (Total ${engine.totalTStates} T-states).`;
      renderTelemetry();
      return false;
    }
    try {
      const trace = engine.step();
      if (trace && trace.instruction) {
        const inst = trace.instruction;
        const info = window.INSTRUCTION_DATA[inst.mnemonic] || {};
        lastMnemonic = inst.mnemonic;
        lastTraceMsg = `[${Helpers.toHex16(trace.pc)}H] ${inst.raw || inst.mnemonic} (${info.bytes || inst.byteSize || 1}B, +${trace.tStates}T) — ${trace.explanation}`;
        if (proc3D && typeof proc3D.animateInstructionStep === 'function') {
          proc3D.animateInstructionStep(trace, engine.flags);
        }
      } else {
        stopRunTimer();
        lastTraceMsg = `End of code reached at ${Helpers.toHex16(engine.PC)}H.`;
      }
    } catch (err) {
      stopRunTimer();
      lastTraceMsg = err.message || 'Execution error.';
    }
    renderTelemetry();
    return !engine.halted;
  }

  container.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-8085-view]');
    if (viewBtn) {
      viewMode = viewBtn.dataset['8085View'];
      container.querySelectorAll('[data-8085-view]').forEach((b) => {
        b.classList.toggle('active', b.dataset['8085View'] === viewMode);
      });
      const h3d = container.querySelector('#host-8085-3d');
      const hArch = container.querySelector('#host-8085-arch');
      if (h3d) h3d.style.display = viewMode === '3d' ? 'block' : 'none';
      if (hArch) hArch.style.display = viewMode === 'arch' ? 'block' : 'none';
      renderArchDiagram();
      return;
    }

    if (e.target.closest('#btn-8085-assemble')) {
      if (assembleCode() && window.WorkstationAudio) window.WorkstationAudio.playConfirm();
    } else if (e.target.closest('#btn-8085-step')) {
      stopRunTimer();
      doStep();
    } else if (e.target.closest('#btn-8085-run')) {
      stopRunTimer();
      if (engine.halted || !engine.parsedProgram) assembleCode();
      runTimer = setInterval(() => {
        const cont = doStep();
        if (!cont) {
          stopRunTimer();
          if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
          if (showToast) showToast('8085 program halted cleanly.');
        }
      }, 420);
      doStep();
    } else if (e.target.closest('#btn-8085-pause')) {
      stopRunTimer();
      lastTraceMsg = `Paused at PC=${Helpers.toHex16(engine.PC)}H (${engine.totalTStates} T-states). Click Step or Run to continue.`;
      renderTelemetry();
    } else if (e.target.closest('#btn-8085-reset')) {
      assembleCode();
    } else if (e.target.closest('#btn-8085-explode')) {
      exploded = !exploded;
      if (proc3D && typeof proc3D.toggleExplode === 'function') {
        proc3D.toggleExplode(exploded);
      }
      const el = container.querySelector('#info-8085-dip');
      if (el) {
        el.textContent = exploded
          ? 'Exploded 8085 Die View: ALU, Accumulator, Register Array, IR, Timing & Control, Temp Reg.'
          : 'Sealed 40-Pin Ceramic/Plastic DIP Package (Pins 1–20 bottom, 21–40 top).';
      }
    } else if (e.target.closest('#btn-8085-memgo')) {
      const inp = container.querySelector('#inp-8085-memaddr');
      if (inp) {
        memPageBase = Helpers.parseNumber(inp.value) & 0xfff0;
        renderTelemetry();
      }
    }
  });

  const sampleSel = container.querySelector('#sel-8085-sample');
  if (sampleSel) {
    sampleSel.addEventListener('change', () => {
      const txt = container.querySelector('#txt-8085-code');
      if (!txt) return;
      if (sampleSel.value === 'default') {
        txt.value = DEFAULT_CODE;
      } else if (window.CPU_SAMPLES && window.CPU_SAMPLES[sampleSel.value]) {
        txt.value = window.CPU_SAMPLES[sampleSel.value].code;
      }
      assembleCode();
    });
  }

  renderISARef();
  assembleCode();

  return () => {
    stopRunTimer();
    if (sceneController) sceneController.unregisterSubSceneCanvas('cpu-8085');
  };
};
