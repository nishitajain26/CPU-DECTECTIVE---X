/**
 * CPU DETECTIVE X — ALU Playground Laboratory
 * Interactive 8-bit Binary & Decimal Inputs, Arithmetic (ADD, SUB, MUL, DIV),
 * Logic (AND, OR, XOR, NOT), Comparison (CMP), 6 Status Flags & 3D ALU Core.
 */

window.mountALUPlayground = function mountALUPlayground(container, { sceneController }) {
  const alu = new window.ALUPlayground('__headless__');
  const alu3D = window.aluLab3D;

  const OPS_LIST = [
    { key: 'ADD', label: 'ADD (A+B)' },
    { key: 'SUB', label: 'SUB (A-B)' },
    { key: 'MUL', label: 'MUL (A×B)' },
    { key: 'DIV', label: 'DIV (A÷B)' },
    { key: 'AND', label: 'AND (A·B)' },
    { key: 'OR', label: 'OR (A|B)' },
    { key: 'XOR', label: 'XOR (A⊕B)' },
    { key: 'NOT_A', label: 'NOT (~A)' },
    { key: 'CMP', label: 'CMP (A vs B)' },
    { key: 'INC_A', label: 'INC (A+1)' },
    { key: 'DEC_A', label: 'DEC (A-1)' },
    { key: 'SHL', label: 'SHL (<<1)' },
    { key: 'SHR', label: 'SHR (>>1)' }
  ];

  // Override render() so ALUPlayground acts purely as a clean calculation kernel inside CDX OS
  alu.render = () => {};

  container.innerHTML = `
    <div class="app-shell">
      <div class="app-header">
        <div>
          <h2>8-BIT ARITHMETIC LOGIC UNIT (ALU) PLAYGROUND</h2>
          <p>Arithmetic (ADD, SUB, MUL, DIV), Bitwise Logic, Magnitude Comparison, 6 Flags & 3D Core</p>
        </div>
        <div class="cdx-btn-row">
          <button type="button" class="cdx-btn" id="btn-alu-swap">Swap A ↔ B</button>
          <button type="button" class="cdx-btn danger" id="btn-alu-zero">Zero Inputs</button>
        </div>
      </div>

      <div class="app-split-lab">
        <div class="app-card">
          <h3>3D ALU Execution Core</h3>
          <div class="cdx-sub3d-stage" style="height:245px;">
            <canvas id="alu-sub3d-canvas" class="cdx-sub3d-canvas"></canvas>
            <div class="cdx-sub3d-overlay">
              <span class="cdx-sub3d-badge" id="alu-badge-op">OP: ADD</span>
              <span class="cdx-sub3d-badge" id="alu-badge-res">OUT: 00H</span>
            </div>
          </div>

          <div style="margin-top:10px;">
            <h3>ALU Operations</h3>
            <div class="cdx-btn-row" id="alu-ops-bar">
              ${OPS_LIST.map(
                (o) => `<button type="button" class="cdx-btn ${o.key === alu.selectedOp ? 'active' : ''}" data-alu-op="${o.key}">${o.label}</button>`
              ).join('')}
            </div>
          </div>
        </div>

        <div class="app-card">
          <h3>Operand A (8-Bit Binary / Decimal)</h3>
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">
            <input type="number" id="inp-alu-a-dec" class="cdx-input" min="0" max="255" value="${alu.valA}" style="width:92px;" />
            <span style="font-family:var(--font-mono);font-size:11px;color:#aeb8c7;" id="lbl-alu-a-hex">HEX: ${Helpers.toHex8(alu.valA)}H</span>
          </div>
          <div class="bit-row" id="alu-bits-a" style="margin-bottom:10px;"></div>

          <h3>Operand B (8-Bit Binary / Decimal)</h3>
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">
            <input type="number" id="inp-alu-b-dec" class="cdx-input" min="0" max="255" value="${alu.valB}" style="width:92px;" />
            <span style="font-family:var(--font-mono);font-size:11px;color:#aeb8c7;" id="lbl-alu-b-hex">HEX: ${Helpers.toHex8(alu.valB)}H</span>
          </div>
          <div class="bit-row" id="alu-bits-b" style="margin-bottom:10px;"></div>

          <h3>ALU Result & Condition Status Flags</h3>
          <div class="reg-grid" id="alu-result-grid" style="margin-bottom:8px;"></div>
          <div class="flag-strip" id="alu-flags-strip" style="margin-bottom:8px;"></div>
          <div id="alu-carry-note" style="font-family:var(--font-mono);font-size:11px;color:#f3d296;background:#161a21;padding:7px 9px;border:1px solid #303846;border-radius:3px;"></div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#alu-sub3d-canvas');
  if (alu3D && sceneController) {
    if (!alu3D.scene) alu3D.buildScene();
    sceneController.registerSubSceneCanvas('alu-lab', alu3D, canvas);
  }

  function renderBitsRow(el, val, which) {
    if (!el) return;
    let html = '';
    for (let b = 7; b >= 0; b--) {
      const bit = (val >> b) & 1;
      html += `<button type="button" class="bit-btn ${bit ? 'on' : ''}" data-alu-bit="${which}:${b}">b${b}<br><strong>${bit}</strong></button>`;
    }
    el.innerHTML = html;
  }

  function updateAll() {
    const res = alu.computeResult();
    const signedDec = Helpers.unsignedToSigned8 ? Helpers.unsignedToSigned8(res.res8) : (res.res8 > 127 ? res.res8 - 256 : res.res8);
    const opSpec = alu.operations[alu.selectedOp] || { category: 'Arithmetic', desc: '' };

    renderBitsRow(container.querySelector('#alu-bits-a'), alu.valA, 'A');
    renderBitsRow(container.querySelector('#alu-bits-b'), alu.valB, 'B');

    const decA = container.querySelector('#inp-alu-a-dec');
    if (decA && document.activeElement !== decA) decA.value = alu.valA;
    const decB = container.querySelector('#inp-alu-b-dec');
    if (decB && document.activeElement !== decB) decB.value = alu.valB;

    const hexA = container.querySelector('#lbl-alu-a-hex');
    if (hexA) hexA.textContent = `HEX: ${Helpers.toHex8(alu.valA)}H | BIN: ${Helpers.toBin8(alu.valA)}`;
    const hexB = container.querySelector('#lbl-alu-b-hex');
    if (hexB) hexB.textContent = `HEX: ${Helpers.toHex8(alu.valB)}H | BIN: ${Helpers.toBin8(alu.valB)}`;

    const bOp = container.querySelector('#alu-badge-op');
    if (bOp) bOp.textContent = `OP: ${alu.selectedOp}`;
    const bRes = container.querySelector('#alu-badge-res');
    if (bRes) {
      bRes.textContent = alu.selectedOp === 'MUL'
        ? `PROD: ${res.raw} (${Helpers.toHex16(res.raw)}H)`
        : alu.selectedOp === 'CMP'
        ? `CMP: ${res.relation}`
        : `OUT: ${Helpers.toHex8(res.res8)}H (${res.res8})`;
    }

    const resGrid = container.querySelector('#alu-result-grid');
    if (resGrid) {
      const cells = [
        ['Hex (8-bit)', `${Helpers.toHex8(res.res8)}H`],
        ['Binary', Helpers.toBin8(res.res8)]
      ];
      if (alu.selectedOp === 'MUL') {
        cells.push(['16-bit Prod', `${res.raw}`], ['16-bit Hex', `${Helpers.toHex16(res.raw)}H`]);
      } else if (alu.selectedOp === 'DIV') {
        cells.push(['Quotient', res.divideByZero ? 'ERR (/0)' : `${res.res8}`], ['Remainder', res.divideByZero ? '—' : `${res.remainder}`]);
      } else if (alu.selectedOp === 'CMP') {
        cells.push(['Relation', res.relation], ['Diff (A-B)', `${res.raw}`]);
      } else {
        cells.push(['Unsigned', res.res8], ['Signed (2C)', signedDec]);
      }
      resGrid.innerHTML = cells
        .map(
          ([k, v]) => `
        <div class="reg-cell changed">
          <span class="reg-k">${Helpers.escapeHtml(k)}</span>
          <span class="reg-v">${Helpers.escapeHtml(String(v))}</span>
        </div>
      `
        )
        .join('');
    }

    const flagsEl = container.querySelector('#alu-flags-strip');
    if (flagsEl) {
      flagsEl.innerHTML = ['S', 'Z', 'AC', 'P', 'CY', 'OV']
        .map((f) => `<span class="flag-chip ${res.flags[f] ? 'set' : ''}">${f}: ${res.flags[f]}</span>`)
        .join('');
    }

    const noteEl = container.querySelector('#alu-carry-note');
    if (noteEl) {
      if (alu.selectedOp === 'DIV' && res.divideByZero) {
        noteEl.textContent = 'Hardware Exception: Divide by Zero (Operand B = 0). Output clamped safely, CY=1, OV=1.';
      } else if (alu.selectedOp === 'CMP') {
        noteEl.textContent = `Comparison Result: ${res.relation} (${alu.valA} vs ${alu.valB}) — Z=${res.flags.Z}, CY=${res.flags.CY}. ${opSpec.desc}`;
      } else if (alu.selectedOp === 'MUL') {
        noteEl.textContent = `${alu.valA} × ${alu.valB} = ${res.raw} (${Helpers.toHex16(res.raw)}H, binary ${res.raw.toString(2).padStart(16, '0')}). ${opSpec.desc}`;
      } else {
        noteEl.textContent = opSpec.desc;
      }
    }

    container.querySelectorAll('[data-alu-op]').forEach((b) => {
      b.classList.toggle('active', b.dataset.aluOp === alu.selectedOp);
    });

    if (alu3D && typeof alu3D.updateOperation === 'function') {
      alu3D.updateOperation(alu.valA, alu.valB, res.res8, res.flags, opSpec.category, res.bitWiseCarries || []);
    }
  }

  container.addEventListener('click', (e) => {
    const opBtn = e.target.closest('[data-alu-op]');
    if (opBtn) {
      alu.setOperation(opBtn.dataset.aluOp);
      updateAll();
      return;
    }

    const bitBtn = e.target.closest('[data-alu-bit]');
    if (bitBtn) {
      const [which, idxStr] = bitBtn.dataset.aluBit.split(':');
      const idx = parseInt(idxStr, 10);
      if (which === 'A') alu.toggleBitA(idx);
      else alu.toggleBitB(idx);
      updateAll();
      return;
    }

    if (e.target.closest('#btn-alu-swap')) {
      const tmp = alu.valA;
      alu.valA = alu.valB;
      alu.valB = tmp;
      updateAll();
    } else if (e.target.closest('#btn-alu-zero')) {
      alu.valA = 0;
      alu.valB = 0;
      updateAll();
    }
  });

  ['inp-alu-a-dec', 'inp-alu-b-dec'].forEach((id) => {
    const inp = container.querySelector(`#${id}`);
    if (inp) {
      inp.addEventListener('input', () => {
        const val = parseInt(inp.value, 10);
        if (!Number.isNaN(val)) {
          if (id === 'inp-alu-a-dec') alu.valA = Math.max(0, Math.min(255, val)) & 0xff;
          else alu.valB = Math.max(0, Math.min(255, val)) & 0xff;
          updateAll();
        }
      });
    }
  });

  updateAll();

  return () => {
    if (sceneController) sceneController.unregisterSubSceneCanvas('alu-lab');
  };
};
