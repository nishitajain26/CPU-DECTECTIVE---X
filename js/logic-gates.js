/**
 * CPU DETECTIVE X — Interactive Logic Gate Laboratory & Visual Circuit Builder
 * Implements:
 * 1) Full Visual Multi-Gate Circuit Builder (AND, OR, NOT, NAND, NOR, XOR, XNOR, Switches, LEDs,
 *    visible input/output terminals, wiring, node dragging, Boolean expression derivation,
 *    live Truth Table generation, presets, Run, Delete, Clear, Reset).
 * 2) 7 Basic Gates Inspector with 3D Hardware Gate Fabrication + Truth Tables + IEEE Schematics.
 * 3) Working Combinational & Sequential Circuits: Half Adder, Full Adder, MUX, Decoder, Encoder, Flip-Flops.
 */

window.mountLogicGateLab = function mountLogicGateLab(container, { sceneController, showToast }) {
  const gatesOrder = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'];
  const circuitOrder = [
    'half_adder',
    'full_adder',
    'mux_2to1',
    'mux_4to1',
    'decoder_2to4',
    'encoder_4to2',
    'sr_ff',
    'jk_ff',
    'd_ff',
    't_ff'
  ];

  const SVG_W = 680;
  const SVG_H = 340;
  let nextUid = 100;

  const state = {
    tab: 'builder', // 'builder' | 'gates' | 'circuits'
    gate: 'AND',
    inA: 1,
    inB: 1,
    circuitId: 'half_adder',
    circuitInputs: {},
    nodes: [],
    wires: [],
    selectedNodeId: null,
    selectedWireId: null,
    pendingFromNode: null,
    pulseActive: false,
    builderStatus: 'Click gates to add, drag to position, click Output pin (right) -> Input pin (left) to connect.'
  };

  function gateArity(type) {
    if (type === 'SWITCH') return { ins: 0, outs: 1, w: 86, h: 42 };
    if (type === 'LED') return { ins: 1, outs: 0, w: 94, h: 42 };
    if (type === 'NOT') return { ins: 1, outs: 1, w: 92, h: 44 };
    return { ins: 2, outs: 1, w: 102, h: 52 };
  }

  function loadBuilderPreset(presetName = 'half_adder') {
    state.selectedNodeId = null;
    state.selectedWireId = null;
    state.pendingFromNode = null;
    state.pulseActive = false;

    if (presetName === 'full_adder') {
      state.nodes = [
        { id: 'swA', type: 'SWITCH', name: 'A', x: 24, y: 40, val: 1 },
        { id: 'swB', type: 'SWITCH', name: 'B', x: 24, y: 140, val: 1 },
        { id: 'swC', type: 'SWITCH', name: 'Cin', x: 24, y: 240, val: 0 },
        { id: 'gX1', type: 'XOR', name: 'XOR1', x: 180, y: 65, val: 0 },
        { id: 'gA1', type: 'AND', name: 'AND1', x: 180, y: 180, val: 0 },
        { id: 'gX2', type: 'XOR', name: 'XOR2', x: 350, y: 80, val: 0 },
        { id: 'gA2', type: 'AND', name: 'AND2', x: 350, y: 195, val: 0 },
        { id: 'gOr', type: 'OR', name: 'OR1', x: 490, y: 215, val: 0 },
        { id: 'ledS', type: 'LED', name: 'SUM', x: 565, y: 85, val: 0 },
        { id: 'ledCo', type: 'LED', name: 'Cout', x: 565, y: 265, val: 0 }
      ];
      state.wires = [
        { id: 'w1', fromNode: 'swA', toNode: 'gX1', toPin: 0 },
        { id: 'w2', fromNode: 'swB', toNode: 'gX1', toPin: 1 },
        { id: 'w3', fromNode: 'swA', toNode: 'gA1', toPin: 0 },
        { id: 'w4', fromNode: 'swB', toNode: 'gA1', toPin: 1 },
        { id: 'w5', fromNode: 'gX1', toNode: 'gX2', toPin: 0 },
        { id: 'w6', fromNode: 'swC', toNode: 'gX2', toPin: 1 },
        { id: 'w7', fromNode: 'gX1', toNode: 'gA2', toPin: 0 },
        { id: 'w8', fromNode: 'swC', toNode: 'gA2', toPin: 1 },
        { id: 'w9', fromNode: 'gA2', toNode: 'gOr', toPin: 0 },
        { id: 'w10', fromNode: 'gA1', toNode: 'gOr', toPin: 1 },
        { id: 'w11', fromNode: 'gX2', toNode: 'ledS', toPin: 0 },
        { id: 'w12', fromNode: 'gOr', toNode: 'ledCo', toPin: 0 }
      ];
      state.builderStatus = 'Loaded Full Adder (A, B, Cin -> SUM, Cout). Toggle inputs or wire more gates.';
    } else if (presetName === 'xor_nand') {
      state.nodes = [
        { id: 'swA', type: 'SWITCH', name: 'A', x: 28, y: 62, val: 1 },
        { id: 'swB', type: 'SWITCH', name: 'B', x: 28, y: 214, val: 0 },
        { id: 'gN1', type: 'NAND', name: 'N1', x: 175, y: 135, val: 0 },
        { id: 'gN2', type: 'NAND', name: 'N2', x: 325, y: 58, val: 0 },
        { id: 'gN3', type: 'NAND', name: 'N3', x: 325, y: 212, val: 0 },
        { id: 'gN4', type: 'NAND', name: 'N4', x: 458, y: 135, val: 0 },
        { id: 'ledY', type: 'LED', name: 'Y', x: 572, y: 140, val: 0 }
      ];
      state.wires = [
        { id: 'w1', fromNode: 'swA', toNode: 'gN1', toPin: 0 },
        { id: 'w2', fromNode: 'swB', toNode: 'gN1', toPin: 1 },
        { id: 'w3', fromNode: 'swA', toNode: 'gN2', toPin: 0 },
        { id: 'w4', fromNode: 'gN1', toNode: 'gN2', toPin: 1 },
        { id: 'w5', fromNode: 'gN1', toNode: 'gN3', toPin: 0 },
        { id: 'w6', fromNode: 'swB', toNode: 'gN3', toPin: 1 },
        { id: 'w7', fromNode: 'gN2', toNode: 'gN4', toPin: 0 },
        { id: 'w8', fromNode: 'gN3', toNode: 'gN4', toPin: 1 },
        { id: 'w9', fromNode: 'gN4', toNode: 'ledY', toPin: 0 }
      ];
      state.builderStatus = 'Loaded 4-NAND Universal Gate XOR Circuit. Proves NAND universality.';
    } else if (presetName === 'mux_2to1') {
      state.nodes = [
        { id: 'swI0', type: 'SWITCH', name: 'D0', x: 26, y: 36, val: 1 },
        { id: 'swS', type: 'SWITCH', name: 'S', x: 26, y: 142, val: 0 },
        { id: 'swI1', type: 'SWITCH', name: 'D1', x: 26, y: 248, val: 0 },
        { id: 'gNot', type: 'NOT', name: 'INV', x: 162, y: 142, val: 0 },
        { id: 'gA0', type: 'AND', name: 'AND0', x: 312, y: 54, val: 0 },
        { id: 'gA1', type: 'AND', name: 'AND1', x: 312, y: 224, val: 0 },
        { id: 'gOr', type: 'OR', name: 'OR', x: 454, y: 140, val: 0 },
        { id: 'ledY', type: 'LED', name: 'Y', x: 572, y: 145, val: 0 }
      ];
      state.wires = [
        { id: 'w1', fromNode: 'swS', toNode: 'gNot', toPin: 0 },
        { id: 'w2', fromNode: 'swI0', toNode: 'gA0', toPin: 0 },
        { id: 'w3', fromNode: 'gNot', toNode: 'gA0', toPin: 1 },
        { id: 'w4', fromNode: 'swS', toNode: 'gA1', toPin: 0 },
        { id: 'w5', fromNode: 'swI1', toNode: 'gA1', toPin: 1 },
        { id: 'w6', fromNode: 'gA0', toNode: 'gOr', toPin: 0 },
        { id: 'w7', fromNode: 'gA1', toNode: 'gOr', toPin: 1 },
        { id: 'w8', fromNode: 'gOr', toNode: 'ledY', toPin: 0 }
      ];
      state.builderStatus = 'Loaded 2:1 Multiplexer built from NOT + 2x AND + OR.';
    } else {
      // Half Adder default
      state.nodes = [
        { id: 'swA', type: 'SWITCH', name: 'A', x: 34, y: 68, val: 1 },
        { id: 'swB', type: 'SWITCH', name: 'B', x: 34, y: 204, val: 1 },
        { id: 'gXor', type: 'XOR', name: 'XOR', x: 250, y: 66, val: 0 },
        { id: 'gAnd', type: 'AND', name: 'AND', x: 250, y: 198, val: 0 },
        { id: 'ledS', type: 'LED', name: 'SUM', x: 500, y: 71, val: 0 },
        { id: 'ledC', type: 'LED', name: 'CARRY', x: 500, y: 203, val: 0 }
      ];
      state.wires = [
        { id: 'w1', fromNode: 'swA', toNode: 'gXor', toPin: 0 },
        { id: 'w2', fromNode: 'swB', toNode: 'gXor', toPin: 1 },
        { id: 'w3', fromNode: 'swA', toNode: 'gAnd', toPin: 0 },
        { id: 'w4', fromNode: 'swB', toNode: 'gAnd', toPin: 1 },
        { id: 'w5', fromNode: 'gXor', toNode: 'ledS', toPin: 0 },
        { id: 'w6', fromNode: 'gAnd', toNode: 'ledC', toPin: 0 }
      ];
      state.builderStatus = 'Loaded Half Adder (SUM = A XOR B, CARRY = A AND B). Click pins to rewire or add gates.';
    }
  }

  function resetCircuitInputs(cid) {
    const spec = window.ADVANCED_CIRCUITS_DATA ? window.ADVANCED_CIRCUITS_DATA[cid] : null;
    const next = {};
    if (spec && Array.isArray(spec.inputs)) {
      spec.inputs.forEach((inp) => {
        next[inp.id] = inp.default || 0;
      });
    }
    state.circuitInputs = next;
  }

  loadBuilderPreset('half_adder');
  resetCircuitInputs(state.circuitId);

  container.innerHTML = `
    <div class="app-shell">
      <div class="app-header">
        <div>
          <h2>LOGIC GATE LABORATORY</h2>
          <p>Visual Gate Builder, Boolean Algebra, Live Truth Tables, 3D Gates & Combinational Circuits</p>
        </div>
        <div class="cdx-btn-row">
          <button type="button" class="cdx-btn active" data-lg-tab="builder">Circuit Builder</button>
          <button type="button" class="cdx-btn" data-lg-tab="gates">Basic Gates (7 + 3D)</button>
          <button type="button" class="cdx-btn" data-lg-tab="circuits">Adders / MUX / Dec / Enc</button>
        </div>
      </div>
      <div id="lg-body-host"></div>
    </div>
  `;

  const hostEl = container.querySelector('#lg-body-host');

  // =========================================================================
  // BOOLEAN GRAPH EVALUATOR & SYMBOLIC EXPRESSION SOLVER
  // =========================================================================
  function evaluateGraph(nodes, wires, overrideSwitches = null) {
    const valMap = {};
    const inValsMap = {};
    nodes.forEach((n) => {
      const arity = gateArity(n.type);
      inValsMap[n.id] = new Array(arity.ins).fill(0);
      if (n.type === 'SWITCH') {
        valMap[n.id] = overrideSwitches && overrideSwitches[n.id] !== undefined
          ? (overrideSwitches[n.id] ? 1 : 0)
          : (n.val ? 1 : 0);
      } else {
        valMap[n.id] = 0;
      }
    });

    for (let pass = 0; pass < 24; pass++) {
      let changed = false;
      wires.forEach((w) => {
        if (valMap[w.fromNode] !== undefined && inValsMap[w.toNode]) {
          const v = valMap[w.fromNode];
          if (inValsMap[w.toNode][w.toPin] !== v) {
            inValsMap[w.toNode][w.toPin] = v;
            changed = true;
          }
        }
      });

      nodes.forEach((n) => {
        if (n.type === 'SWITCH') return;
        const ins = inValsMap[n.id] || [0, 0];
        let nextVal = 0;
        if (n.type === 'LED') {
          nextVal = ins[0] ? 1 : 0;
        } else {
          const gDef = window.LOGIC_GATES_DATA && window.LOGIC_GATES_DATA[n.type];
          nextVal = gDef ? (gDef.inputs === 1 ? gDef.evaluate(ins[0]) : gDef.evaluate(ins[0], ins[1])) : 0;
        }
        if (valMap[n.id] !== nextVal) {
          valMap[n.id] = nextVal;
          changed = true;
        }
      });

      if (!changed) break;
    }

    return { valMap, inValsMap };
  }

  function deriveExpression(nodeId, visited = new Set()) {
    if (visited.has(nodeId)) return 'LOOP';
    const node = state.nodes.find((n) => n.id === nodeId);
    if (!node) return '?';
    if (node.type === 'SWITCH') return node.name;

    const nextVisited = new Set(visited);
    nextVisited.add(nodeId);

    const w0 = state.wires.find((w) => w.toNode === nodeId && w.toPin === 0);
    const w1 = state.wires.find((w) => w.toNode === nodeId && w.toPin === 1);
    const a = w0 ? deriveExpression(w0.fromNode, nextVisited) : '0';
    const b = w1 ? deriveExpression(w1.fromNode, nextVisited) : '0';

    switch (node.type) {
      case 'LED': return w0 ? a : 'Unwired (0)';
      case 'NOT': return `(${a})'`;
      case 'AND': return `(${a} · ${b})`;
      case 'OR': return `(${a} + ${b})`;
      case 'NAND': return `(${a} · ${b})'`;
      case 'NOR': return `(${a} + ${b})'`;
      case 'XOR': return `(${a} ⊕ ${b})`;
      case 'XNOR': return `(${a} ⊙ ${b})`;
      default: return node.type;
    }
  }

  function getPinPos(node, kind, pinIdx = 0) {
    const arity = gateArity(node.type);
    if (kind === 'out') {
      return { x: node.x + arity.w, y: node.y + arity.h / 2 };
    }
    const spacing = arity.h / (arity.ins + 1);
    return { x: node.x, y: node.y + spacing * (pinIdx + 1) };
  }

  // =========================================================================
  // TAB 1: VISUAL MULTI-GATE CIRCUIT BUILDER
  // =========================================================================
  function addBuilderNode(type) {
    const switches = state.nodes.filter((n) => n.type === 'SWITCH');
    const leds = state.nodes.filter((n) => n.type === 'LED');
    const idx = state.nodes.length;
    const x = type === 'SWITCH' ? 32 : type === 'LED' ? 545 : 195 + ((idx % 4) * 72);
    const y = 38 + ((idx * 52) % 240);

    let label = type;
    if (type === 'SWITCH') {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      label = letters[switches.length % letters.length] + (switches.length >= 26 ? switches.length : '');
    } else if (type === 'LED') {
      label = `Y${leds.length + 1}`;
    } else {
      label = `${type}${idx + 1}`;
    }

    const node = {
      id: `n_${nextUid++}`,
      type,
      name: label,
      x,
      y,
      val: type === 'SWITCH' ? 1 : 0
    };
    state.nodes.push(node);
    state.selectedNodeId = node.id;
    state.selectedWireId = null;
    state.builderStatus = `Added ${type} (${label}). Connect its pins using Output -> Input circles.`;
    renderBuilderView();
  }

  function renderBuilderView() {
    const { valMap, inValsMap } = evaluateGraph(state.nodes, state.wires);
    const switches = state.nodes.filter((n) => n.type === 'SWITCH');
    const leds = state.nodes.filter((n) => n.type === 'LED');
    const gates = state.nodes.filter((n) => n.type !== 'SWITCH' && n.type !== 'LED');

    // Truth table enumeration for current switches (up to 4 switches = 16 rows)
    const activeSwitches = switches.slice(0, 4);
    const numRows = activeSwitches.length > 0 ? (1 << activeSwitches.length) : 0;
    const ttRows = [];
    for (let r = 0; r < numRows; r++) {
      const ov = {};
      activeSwitches.forEach((sw, bitIdx) => {
        ov[sw.id] = (r >> (activeSwitches.length - 1 - bitIdx)) & 1;
      });
      const simRes = evaluateGraph(state.nodes, state.wires, ov);
      const isMatch = activeSwitches.every((sw) => (sw.val ? 1 : 0) === ov[sw.id]);
      ttRows.push({ ov, valMap: simRes.valMap, isMatch });
    }

    hostEl.innerHTML = `
      <div class="app-card" style="margin-bottom:8px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
          <div class="cdx-btn-row">
            <button type="button" class="cdx-btn ok" data-cb-add="SWITCH">+ Input</button>
            ${gatesOrder.map((g) => `<button type="button" class="cdx-btn" data-cb-add="${g}">+ ${g}</button>`).join('')}
            <button type="button" class="cdx-btn primary" data-cb-add="LED">+ LED Out</button>
          </div>
          <select class="cdx-select cdx-inline-select" id="sel-cb-preset">
            <option value="">Load Preset Circuit...</option>
            <option value="half_adder">Half Adder (XOR + AND)</option>
            <option value="full_adder">Full Adder (5 Gates)</option>
            <option value="xor_nand">4-NAND XOR Circuit</option>
            <option value="mux_2to1">2:1 Multiplexer</option>
          </select>
        </div>

        <div class="cdx-toolbar-row">
          <div class="cdx-btn-row">
            ${switches
              .map(
                (s) =>
                  `<button type="button" class="cdx-btn ${s.val ? 'ok' : ''}" data-cb-toggle="${s.id}">${Helpers.escapeHtml(s.name)} = ${s.val}</button>`
              )
              .join('')}
          </div>
          <div class="cdx-btn-row">
            <button type="button" class="cdx-btn ok" id="btn-cb-run">Run</button>
            <button type="button" class="cdx-btn danger" id="btn-cb-delete">Delete</button>
            <button type="button" class="cdx-btn" id="btn-cb-clear">Clear</button>
            <button type="button" class="cdx-btn" id="btn-cb-reset">Reset</button>
          </div>
        </div>
      </div>

      <div class="lg-builder-split">
        <div class="app-card">
          <div class="cdx-toolbar-row" style="margin-bottom:6px;">
            <h3 style="margin:0;">Interactive Schematic Workspace</h3>
            <span style="font-family:var(--font-mono);font-size:10px;color:#aeb8c7;">Nodes: ${state.nodes.length} | Wires: ${state.wires.length}</span>
          </div>

          <div class="cdx-svg-scroll-wrap">
            <svg id="lg-builder-svg" viewBox="0 0 ${SVG_W} ${SVG_H}" width="100%" style="height:265px;background:#12161d;border:1px solid #353e4e;border-radius:4px;touch-action:pan-x;user-select:none;display:block;">
              <defs>
                <pattern id="cdx-lg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.035)" stroke-width="1"/>
                </pattern>
              </defs>
              <rect width="${SVG_W}" height="${SVG_H}" fill="url(#cdx-lg-grid)"/>

              <!-- Wires -->
              ${state.wires
                .map((w) => {
                  const src = state.nodes.find((n) => n.id === w.fromNode);
                  const dst = state.nodes.find((n) => n.id === w.toNode);
                  if (!src || !dst) return '';
                  const p1 = getPinPos(src, 'out', 0);
                  const p2 = getPinPos(dst, 'in', w.toPin);
                  const cx = Math.max(36, Math.abs(p2.x - p1.x) * 0.45);
                  const d = `M ${p1.x} ${p1.y} C ${p1.x + cx} ${p1.y}, ${p2.x - cx} ${p2.y}, ${p2.x} ${p2.y}`;
                  const high = valMap[src.id] === 1;
                  const isSel = state.selectedWireId === w.id;
                  const strokeCol = isSel ? '#f3d296' : high ? '#78b78c' : '#4a5568';
                  return `
                    <g data-cb-wire="${w.id}" data-wire-from="${w.fromNode}" data-wire-to="${w.toNode}" data-wire-pin="${w.toPin}" style="cursor:pointer;">
                      <path class="cb-wire-hit" d="${d}" fill="none" stroke="transparent" stroke-width="18"/>
                      <path class="cb-wire-path" d="${d}" fill="none" stroke="${strokeCol}" stroke-width="${high || isSel ? 3 : 2.2}" stroke-dasharray="${state.pulseActive && high ? '8 5' : 'none'}"/>
                    </g>
                  `;
                })
                .join('')}

              <!-- Nodes -->
              ${state.nodes
                .map((n) => {
                  const arity = gateArity(n.type);
                  const vOut = valMap[n.id] || 0;
                  const isSel = state.selectedNodeId === n.id;
                  const isPendingSrc = state.pendingFromNode === n.id;
                  const ins = inValsMap[n.id] || [];

                  let stroke = '#525d70';
                  let fill = '#1e242e';
                  if (n.type === 'SWITCH') {
                    stroke = vOut ? '#78b78c' : '#525d70';
                    fill = vOut ? '#1f2d24' : '#1a1f28';
                  } else if (n.type === 'LED') {
                    stroke = vOut ? '#d8a657' : '#525d70';
                    fill = vOut ? '#332a1d' : '#1a1f28';
                  } else {
                    stroke = vOut ? '#78b78c' : '#525d70';
                  }
                  if (isSel) stroke = '#f3d296';

                  const inPinsSvg = Array.from({ length: arity.ins }, (_, pIdx) => {
                    const p = getPinPos(n, 'in', pIdx);
                    const pv = ins[pIdx] || 0;
                    const canConnect = state.pendingFromNode && state.pendingFromNode !== n.id;
                    return `
                      <g data-pin-in="${n.id}:${pIdx}" style="cursor:crosshair;touch-action:none;">
                        <circle cx="${p.x}" cy="${p.y}" r="15" fill="transparent"/>
                        <circle cx="${p.x}" cy="${p.y}" r="${canConnect ? 7 : 5.5}"
                          fill="${pv ? '#78b78c' : '#262d3a'}"
                          stroke="${canConnect ? '#f3d296' : '#aeb8c7'}" stroke-width="1.8"/>
                      </g>
                    `;
                  }).join('');

                  const outPinSvg =
                    arity.outs > 0
                      ? (() => {
                          const p = getPinPos(n, 'out', 0);
                          return `
                            <g data-pin-out="${n.id}" style="cursor:crosshair;touch-action:none;">
                              <circle cx="${p.x}" cy="${p.y}" r="15" fill="transparent"/>
                              <circle cx="${p.x}" cy="${p.y}" r="${isPendingSrc ? 7.5 : 5.5}"
                                fill="${vOut ? '#78b78c' : '#262d3a'}"
                                stroke="${isPendingSrc ? '#ffffff' : '#d8a657'}" stroke-width="2"/>
                            </g>
                          `;
                        })()
                      : '';

                  return `
                    <g data-cb-node="${n.id}" style="cursor:move;touch-action:none;">
                      <rect x="${n.x}" y="${n.y}" width="${arity.w}" height="${arity.h}" rx="5"
                        fill="${fill}" stroke="${stroke}" stroke-width="${isSel ? 2.4 : 1.7}"/>
                      <text x="${n.x + arity.w / 2}" y="${n.y + arity.h / 2 - 2}" fill="#f0f4f8"
                        font-family="monospace" font-size="11.5" font-weight="700" text-anchor="middle">${Helpers.escapeHtml(n.type === 'SWITCH' ? `IN ${n.name}` : n.type === 'LED' ? `OUT ${n.name}` : n.type)}</text>
                      <text x="${n.x + arity.w / 2}" y="${n.y + arity.h / 2 + 13}" fill="${vOut ? '#8de0a8' : '#9aa5b5'}"
                        font-family="monospace" font-size="10" text-anchor="middle">${n.type === 'SWITCH' ? `VAL=${vOut} (tap)` : n.type === 'LED' ? `VAL=${vOut}` : `${Helpers.escapeHtml(n.name)} • Y=${vOut}`}</text>
                      ${inPinsSvg}
                      ${outPinSvg}
                    </g>
                  `;
                })
                .join('')}
            </svg>
          </div>

          <div id="cb-status-banner" style="margin-top:6px;font-family:var(--font-mono);font-size:10.5px;color:${state.pendingFromNode ? '#8de0a8' : '#f3d296'};background:#161a21;padding:6px 8px;border:1px solid #303846;border-radius:3px;">
            ${Helpers.escapeHtml(state.builderStatus)}
          </div>
        </div>

        <div class="app-card" style="display:flex;flex-direction:column;gap:8px;">
          <div>
            <h3>Boolean Expressions & Gate Outputs</h3>
            <div style="background:#161a21;border:1px solid #303846;border-radius:3px;padding:7px 9px;font-family:var(--font-mono);font-size:11px;max-height:110px;overflow-y:auto;">
              ${
                leds.length === 0 && gates.length === 0
                  ? '<div style="color:#8d99aa;">Add switches, gates, and LED outputs on the left to inspect Boolean algebra.</div>'
                  : (leds.length > 0 ? leds : gates)
                      .map((outNode) => {
                        const expr = deriveExpression(outNode.id);
                        const v = valMap[outNode.id] || 0;
                        return `<div style="padding:2px 0;border-bottom:1px solid #242a35;">
                          <strong style="color:#d8a657;">${Helpers.escapeHtml(outNode.name)}</strong> = <span style="color:#e6edf5;">${Helpers.escapeHtml(expr)}</span>
                          <span style="float:right;color:${v ? '#8de0a8' : '#9aa5b5'};">${v}</span>
                        </div>`;
                      })
                      .join('')
              }
            </div>
          </div>

          <div style="flex:1;min-height:0;">
            <h3>Live Circuit Truth Table</h3>
            ${
              activeSwitches.length === 0
                ? '<div style="font-size:11px;color:#8d99aa;">Add at least one Input Switch and LED Output to compute a truth table.</div>'
                : `<div class="cdx-table-scroll" style="max-height:180px;">
                    <table class="cdx-table">
                      <thead>
                        <tr>
                          ${activeSwitches.map((s) => `<th>${Helpers.escapeHtml(s.name)}</th>`).join('')}
                          ${(leds.length > 0 ? leds : gates.slice(-1)).map((o) => `<th>${Helpers.escapeHtml(o.name)}</th>`).join('')}
                        </tr>
                      </thead>
                      <tbody>
                        ${ttRows
                          .map((row) => {
                            const outNodes = leds.length > 0 ? leds : gates.slice(-1);
                            return `<tr class="${row.isMatch ? 'active-row' : ''}">
                              ${activeSwitches.map((s) => `<td>${row.ov[s.id]}</td>`).join('')}
                              ${outNodes.map((o) => `<td>${row.valMap[o.id] || 0}</td>`).join('')}
                            </tr>`;
                          })
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
            }
          </div>
        </div>
      </div>
    `;

    bindBuilderSvgEvents();
  }

  let svgDragState = null;

  function toSvgPoint(svg, e) {
    const r = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * SVG_W,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * SVG_H
    };
  }

  function handleWindowPointerMove(e) {
    if (!svgDragState || !container.isConnected) return;
    if (svgDragState.pointerId !== undefined && e.pointerId !== svgDragState.pointerId) return;
    const svg = hostEl.querySelector('#lg-builder-svg');
    if (!svg) return;
    const node = svgDragState.node;
    const pt = toSvgPoint(svg, e);
    const arity = gateArity(node.type);
    const nx = Math.round(Math.max(8, Math.min(SVG_W - arity.w - 8, pt.x - svgDragState.offX)));
    const ny = Math.round(Math.max(8, Math.min(SVG_H - arity.h - 8, pt.y - svgDragState.offY)));
    svgDragState.moved += Math.hypot(nx - node.x, ny - node.y);
    node.x = nx;
    node.y = ny;

    // Smooth zero-flicker GPU transform update during touch/mouse drag (keeps pointer capture intact!)
    if (svgDragState.nodeEl) {
      svgDragState.nodeEl.setAttribute('transform', `translate(${nx - svgDragState.origX}, ${ny - svgDragState.origY})`);
    }
    svg.querySelectorAll(`[data-wire-from="${node.id}"], [data-wire-to="${node.id}"]`).forEach((wg) => {
      const src = state.nodes.find((item) => item.id === wg.dataset.wireFrom);
      const dst = state.nodes.find((item) => item.id === wg.dataset.wireTo);
      if (!src || !dst) return;
      const p1 = getPinPos(src, 'out', 0);
      const p2 = getPinPos(dst, 'in', parseInt(wg.dataset.wirePin || '0', 10));
      const cx = Math.max(36, Math.abs(p2.x - p1.x) * 0.45);
      const d = `M ${p1.x} ${p1.y} C ${p1.x + cx} ${p1.y}, ${p2.x - cx} ${p2.y}, ${p2.x} ${p2.y}`;
      wg.querySelectorAll('path').forEach((pEl) => pEl.setAttribute('d', d));
    });
  }

  function handleWindowPointerUp(e) {
    if (!svgDragState) return;
    if (svgDragState.pointerId !== undefined && e.pointerId !== svgDragState.pointerId) return;
    const { node, moved } = svgDragState;
    svgDragState = null;
    if (moved < 6 && node.type === 'SWITCH') {
      node.val = node.val ? 0 : 1;
      state.builderStatus = `Toggled Input ${node.name} = ${node.val}`;
      if (window.WorkstationAudio) window.WorkstationAudio.playClick();
    }
    renderBuilderView();
  }

  window.addEventListener('pointermove', handleWindowPointerMove);
  window.addEventListener('pointerup', handleWindowPointerUp);
  window.addEventListener('pointercancel', handleWindowPointerUp);

  hostEl.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest ? e.target.closest('#lg-builder-svg') : null;
    if (!svg) return;

    const outPin = e.target.closest('[data-pin-out]');
    if (outPin) {
      e.preventDefault();
      e.stopPropagation();
      const fromId = outPin.dataset.pinOut;
      state.pendingFromNode = state.pendingFromNode === fromId ? null : fromId;
      state.builderStatus = state.pendingFromNode
        ? `Wiring from ${fromId}: now tap any Input pin (left circle on gate or LED).`
        : 'Wiring cancelled.';
      renderBuilderView();
      return;
    }

    const inPin = e.target.closest('[data-pin-in]');
    if (inPin) {
      e.preventDefault();
      e.stopPropagation();
      const [toNode, toPinStr] = inPin.dataset.pinIn.split(':');
      const toPin = parseInt(toPinStr, 10);
      if (state.pendingFromNode && state.pendingFromNode !== toNode) {
        state.wires = state.wires.filter((w) => !(w.toNode === toNode && w.toPin === toPin));
        state.wires.push({
          id: `w_${nextUid++}`,
          fromNode: state.pendingFromNode,
          toNode,
          toPin
        });
        state.builderStatus = `Connected wire: ${state.pendingFromNode} -> ${toNode} [in${toPin + 1}].`;
        state.pendingFromNode = null;
        if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
        renderBuilderView();
      } else {
        const existingWire = state.wires.find((w) => w.toNode === toNode && w.toPin === toPin);
        if (existingWire) {
          state.selectedWireId = existingWire.id;
          state.selectedNodeId = null;
          state.builderStatus = `Selected wire ${existingWire.fromNode} -> ${toNode}. Tap Delete to remove.`;
          renderBuilderView();
        } else {
          state.builderStatus = 'Tap an Output pin (right amber circle) first, then tap this Input pin.';
          const banner = hostEl.querySelector('#cb-status-banner');
          if (banner) banner.textContent = state.builderStatus;
        }
      }
      return;
    }

    const wireEl = e.target.closest('[data-cb-wire]');
    if (wireEl) {
      e.preventDefault();
      e.stopPropagation();
      state.selectedWireId = wireEl.dataset.cbWire;
      state.selectedNodeId = null;
      state.builderStatus = 'Wire selected. Tap Delete to remove this wire.';
      renderBuilderView();
      return;
    }

    const nodeEl = e.target.closest('[data-cb-node]');
    if (nodeEl) {
      e.preventDefault();
      e.stopPropagation();
      const nodeId = nodeEl.dataset.cbNode;
      const node = state.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const pt = toSvgPoint(svg, e);
      svgDragState = {
        node,
        nodeEl,
        origX: node.x,
        origY: node.y,
        pointerId: e.pointerId,
        offX: pt.x - node.x,
        offY: pt.y - node.y,
        moved: 0
      };
      state.selectedNodeId = node.id;
      state.selectedWireId = null;
    } else {
      state.pendingFromNode = null;
      state.selectedNodeId = null;
      state.selectedWireId = null;
    }
  });

  function bindBuilderSvgEvents() {
    const presetSel = hostEl.querySelector('#sel-cb-preset');
    if (presetSel) {
      presetSel.addEventListener('change', () => {
        if (!presetSel.value) return;
        loadBuilderPreset(presetSel.value);
        renderBuilderView();
      });
    }
  }

  // =========================================================================
  // TAB 2: 7 BASIC GATES + INTERACTIVE 3D FABRICATOR
  // =========================================================================
  function evalGate() {
    const def = window.LOGIC_GATES_DATA[state.gate];
    if (!def) return 0;
    return def.inputs === 1 ? def.evaluate(state.inA) : def.evaluate(state.inA, state.inB);
  }

  function sync3DGate() {
    if (!window.logicGate3D) return;
    if (!window.logicGate3D.scene && typeof window.logicGate3D.buildBaseScene === 'function') {
      window.logicGate3D.buildBaseScene();
    }
    const out = evalGate();
    window.logicGate3D.fabricateGate(state.gate, state.inA, state.inB, out, false);
    window.logicGate3D.syncVisualStates(state.inA, state.inB, out);
    window.logicGate3D.onToggleFrom3D = (which) => {
      if (which === 'B') state.inB = state.inB ? 0 : 1;
      else state.inA = state.inA ? 0 : 1;
      const nextOut = evalGate();
      window.logicGate3D.fireSignalPulse(which, state.inA, state.inB, nextOut);
      renderGatesView(false);
    };
  }

  function renderGatesView(rebuildCanvas = true) {
    const def = window.LOGIC_GATES_DATA[state.gate];
    const out = evalGate();
    const isSingle = def.inputs === 1;
    const rows = isSingle ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];

    if (rebuildCanvas || !hostEl.querySelector('#lg-sub3d-canvas')) {
      hostEl.innerHTML = `
        <div class="cdx-btn-row" style="margin-bottom:10px;">
          ${gatesOrder
            .map(
              (g) =>
                `<button type="button" class="cdx-btn ${g === state.gate ? 'active' : ''}" data-select-gate="${g}">${g}</button>`
            )
            .join('')}
        </div>
        <div class="app-split-lab">
          <div class="app-card">
            <h3>3D Hardware Gate Viewport (Interactive)</h3>
            <div class="cdx-sub3d-stage" style="height:255px;">
              <canvas id="lg-sub3d-canvas" class="cdx-sub3d-canvas"></canvas>
              <div class="cdx-sub3d-overlay">
                <span class="cdx-sub3d-badge">${def.name}</span>
                <span class="cdx-sub3d-badge" id="lg-3d-badge-out">Y = ${out}</span>
              </div>
            </div>
            <div class="cdx-btn-row" style="margin-top:10px;justify-content:space-between;align-items:center;">
              <div class="cdx-btn-row">
                <button type="button" class="cdx-btn ${state.inA ? 'ok' : ''}" id="btn-lg-inA">Input A = ${state.inA}</button>
                ${
                  isSingle
                    ? ''
                    : `<button type="button" class="cdx-btn ${state.inB ? 'ok' : ''}" id="btn-lg-inB">Input B = ${state.inB}</button>`
                }
              </div>
              <button type="button" class="cdx-btn primary" id="btn-lg-assemble">Assemble 3D Gate</button>
            </div>
          </div>

          <div class="app-card" id="lg-info-card"></div>
        </div>
      `;

      const canvas = hostEl.querySelector('#lg-sub3d-canvas');
      if (window.logicGate3D && sceneController) {
        if (!window.logicGate3D.scene && typeof window.logicGate3D.buildBaseScene === 'function') {
          window.logicGate3D.buildBaseScene();
        }
        sceneController.registerSubSceneCanvas('logic-gates', window.logicGate3D, canvas);
        sync3DGate();
      }
    } else {
      hostEl.querySelectorAll('[data-select-gate]').forEach((b) => {
        b.classList.toggle('active', b.dataset.selectGate === state.gate);
      });
      const badge = hostEl.querySelector('#lg-3d-badge-out');
      if (badge) badge.textContent = `Y = ${out}`;
      const btnA = hostEl.querySelector('#btn-lg-inA');
      if (btnA) {
        btnA.textContent = `Input A = ${state.inA}`;
        btnA.className = `cdx-btn ${state.inA ? 'ok' : ''}`;
      }
      const btnB = hostEl.querySelector('#btn-lg-inB');
      if (btnB) {
        btnB.textContent = `Input B = ${state.inB}`;
        btnB.className = `cdx-btn ${state.inB ? 'ok' : ''}`;
      }
    }

    const infoCard = hostEl.querySelector('#lg-info-card');
    if (infoCard) {
      infoCard.innerHTML = `
        <h3>${Helpers.escapeHtml(def.name)}</h3>
        <div style="font-family:var(--font-mono);font-size:13px;color:#f3d296;margin-bottom:8px;">
          Boolean Expression: <strong>${Helpers.escapeHtml(def.formula)}</strong>
          &nbsp;|&nbsp; Y = <strong style="color:${out ? '#8de0a8' : '#d88986'}">${out} (${out ? 'HIGH' : 'LOW'})</strong>
        </div>
        <p style="font-size:12px;color:var(--os-text-muted);margin-bottom:8px;">${Helpers.escapeHtml(def.description)}</p>
        <div class="cdx-table-scroll" style="margin-bottom:8px;">
          <table class="cdx-table">
            <thead>
              <tr><th>A</th>${isSingle ? '' : '<th>B</th>'}<th>Output Y</th></tr>
            </thead>
            <tbody>
              ${rows
                .map((r) => {
                  const rOut = isSingle ? def.evaluate(r[0]) : def.evaluate(r[0], r[1]);
                  const active = isSingle ? r[0] === state.inA : r[0] === state.inA && r[1] === state.inB;
                  return `<tr class="${active ? 'active-row' : ''}"><td>${r[0]}</td>${isSingle ? '' : `<td>${r[1]}</td>`}<td>${rOut}</td></tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
        <div style="font-size:11px;color:#aeb8c7;background:#171b22;padding:7px;border:1px solid #303846;border-radius:3px;">
          <strong>CMOS Structure:</strong> ${Helpers.escapeHtml(def.cmosTheory)}
        </div>
      `;
    }
  }

  // =========================================================================
  // TAB 3: ADDERS / MUX / DECODER / ENCODER / FLIP-FLOPS
  // =========================================================================
  function renderCircuitsView() {
    const spec = window.ADVANCED_CIRCUITS_DATA[state.circuitId];
    const outs = spec.evaluate(state.circuitInputs);
    const combos = spec.generateCombinations();

    hostEl.innerHTML = `
      <div class="cdx-btn-row" style="margin-bottom:10px;">
        ${circuitOrder
          .map((cid) => {
            const c = window.ADVANCED_CIRCUITS_DATA[cid];
            if (!c) return '';
            return `<button type="button" class="cdx-btn ${cid === state.circuitId ? 'active' : ''}" data-select-circuit="${cid}">${Helpers.escapeHtml(c.name)}</button>`;
          })
          .join('')}
      </div>
      <div class="app-split-lab">
        <div class="app-card">
          <h3>3D Hardware Synthesis Stage</h3>
          <div class="cdx-sub3d-stage" style="height:230px;">
            <canvas id="lg-circuit3d-canvas" class="cdx-sub3d-canvas"></canvas>
            <div class="cdx-sub3d-overlay">
              <span class="cdx-sub3d-badge">${Helpers.escapeHtml(spec.category)}</span>
              <span class="cdx-sub3d-badge">${Helpers.escapeHtml(spec.name)}</span>
            </div>
          </div>
          <div class="cdx-btn-row" style="margin-top:10px;">
            ${spec.inputs
              .map(
                (inp) =>
                  `<button type="button" class="cdx-btn ${state.circuitInputs[inp.id] ? 'ok' : ''}" data-toggle-cin="${inp.id}">${inp.id} = ${state.circuitInputs[inp.id] || 0}</button>`
              )
              .join('')}
            ${
              spec.isSequential
                ? `<button type="button" class="cdx-btn primary" id="btn-circuit-clk">Pulse CLK ↑</button>`
                : ''
            }
          </div>
          ${
            typeof spec.schematicSvg === 'function'
              ? `<div class="cdx-svg-scroll-wrap" style="margin-top:10px;background:#141820;border:1px solid #303846;border-radius:3px;padding:4px;">${spec.schematicSvg(state.circuitInputs, outs)}</div>`
              : ''
          }
        </div>
        <div class="app-card">
          <h3>${Helpers.escapeHtml(spec.name)} Specification</h3>
          <div style="margin-bottom:8px;">
            ${spec.formulas.map((f) => `<div style="font-family:var(--font-mono);color:#f3d296;">${Helpers.escapeHtml(f)}</div>`).join('')}
          </div>
          <div class="reg-grid" style="margin-bottom:10px;">
            ${spec.outputs
              .map(
                (o) => `
              <div class="reg-cell ${outs[o.id] ? 'changed' : ''}">
                <span class="reg-k">${Helpers.escapeHtml(o.id)}</span>
                <span class="reg-v">${outs[o.id]}</span>
              </div>
            `
              )
              .join('')}
          </div>
          <p style="font-size:12px;color:var(--os-text-muted);margin-bottom:10px;">${Helpers.escapeHtml(spec.description)}</p>
          <div class="cdx-table-scroll" style="max-height:210px;">
            <table class="cdx-table">
              <thead><tr>${spec.truthTableHeaders.map((h) => `<th>${Helpers.escapeHtml(h)}</th>`).join('')}</tr></thead>
              <tbody>
                ${combos
                  .map((row) => {
                    const rOut = spec.evaluate(row.inputs);
                    const inVals = Object.values(row.inputs);
                    const outVals = Object.values(rOut);
                    const match = Object.keys(row.inputs).every((k) => row.inputs[k] === state.circuitInputs[k]);
                    return `<tr class="${match ? 'active-row' : ''}">${[...inVals, ...outVals].map((v) => `<td>${v}</td>`).join('')}</tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const canvas = hostEl.querySelector('#lg-circuit3d-canvas');
    if (window.circuitSynthesis3D && sceneController) {
      if (!window.circuitSynthesis3D.scene && typeof window.circuitSynthesis3D.buildBaseScene === 'function') {
        window.circuitSynthesis3D.buildBaseScene();
      }
      window.circuitSynthesis3D.onToggleInput3D = (inpId) => {
        state.circuitInputs[inpId] = state.circuitInputs[inpId] ? 0 : 1;
        renderCircuitsView();
      };
      sceneController.registerSubSceneCanvas('logic-gates', window.circuitSynthesis3D, canvas);
      window.circuitSynthesis3D.synthesize(state.circuitId, spec, state.circuitInputs, outs, true);
    }
  }

  function renderActiveTab() {
    if (sceneController) sceneController.unregisterSubSceneCanvas('logic-gates');
    container.querySelectorAll('[data-lg-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lgTab === state.tab);
    });
    if (state.tab === 'builder') renderBuilderView();
    else if (state.tab === 'gates') renderGatesView(true);
    else renderCircuitsView();
  }

  container.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-lg-tab]');
    if (tabBtn) {
      state.tab = tabBtn.dataset.lgTab;
      renderActiveTab();
      return;
    }

    const addBtn = e.target.closest('[data-cb-add]');
    if (addBtn) {
      addBuilderNode(addBtn.dataset.cbAdd);
      return;
    }

    const toggleBtn = e.target.closest('[data-cb-toggle]');
    if (toggleBtn) {
      const sw = state.nodes.find((n) => n.id === toggleBtn.dataset.cbToggle);
      if (sw) sw.val = sw.val ? 0 : 1;
      state.builderStatus = sw ? `Input ${sw.name} switched to ${sw.val}.` : state.builderStatus;
      renderBuilderView();
      return;
    }

    if (e.target.closest('#btn-cb-run')) {
      state.pulseActive = true;
      const { valMap } = evaluateGraph(state.nodes, state.wires);
      const leds = state.nodes.filter((n) => n.type === 'LED');
      const summary = leds.map((l) => `${l.name}=${valMap[l.id] || 0}`).join(', ');
      state.builderStatus = summary
        ? `Simulation propagated cleanly -> Outputs: ${summary}`
        : `Evaluated ${state.nodes.length} nodes cleanly across ${state.wires.length} wires.`;
      if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
      if (showToast) showToast('Logic simulation executed.');
      renderBuilderView();
      return;
    }

    if (e.target.closest('#btn-cb-delete')) {
      if (state.selectedNodeId) {
        const delId = state.selectedNodeId;
        state.nodes = state.nodes.filter((n) => n.id !== delId);
        state.wires = state.wires.filter((w) => w.fromNode !== delId && w.toNode !== delId);
        state.selectedNodeId = null;
        state.pendingFromNode = null;
        state.builderStatus = `Deleted node ${delId} and connected wires.`;
      } else if (state.selectedWireId) {
        state.wires = state.wires.filter((w) => w.id !== state.selectedWireId);
        state.selectedWireId = null;
        state.builderStatus = 'Removed selected wire.';
      } else {
        state.builderStatus = 'Select a gate, switch, LED, or wire first to delete it.';
      }
      renderBuilderView();
      return;
    }

    if (e.target.closest('#btn-cb-clear')) {
      state.nodes = [];
      state.wires = [];
      state.selectedNodeId = null;
      state.selectedWireId = null;
      state.pendingFromNode = null;
      state.pulseActive = false;
      state.builderStatus = 'Workspace cleared. Click + Input, gate buttons, and + LED Out to build.';
      renderBuilderView();
      return;
    }

    if (e.target.closest('#btn-cb-reset')) {
      loadBuilderPreset('half_adder');
      renderBuilderView();
      return;
    }

    const gBtn = e.target.closest('[data-select-gate]');
    if (gBtn) {
      state.gate = gBtn.dataset.selectGate;
      sync3DGate();
      renderGatesView(false);
      return;
    }

    if (e.target.closest('#btn-lg-inA')) {
      state.inA = state.inA ? 0 : 1;
      const out = evalGate();
      if (window.logicGate3D) window.logicGate3D.fireSignalPulse('A', state.inA, state.inB, out);
      sync3DGate();
      renderGatesView(false);
      return;
    }

    if (e.target.closest('#btn-lg-inB')) {
      state.inB = state.inB ? 0 : 1;
      const out = evalGate();
      if (window.logicGate3D) window.logicGate3D.fireSignalPulse('B', state.inA, state.inB, out);
      sync3DGate();
      renderGatesView(false);
      return;
    }

    if (e.target.closest('#btn-lg-assemble') && window.logicGate3D) {
      const out = evalGate();
      window.logicGate3D.fabricateGate(state.gate, state.inA, state.inB, out, true);
      return;
    }

    const cBtn = e.target.closest('[data-select-circuit]');
    if (cBtn) {
      state.circuitId = cBtn.dataset.selectCircuit;
      resetCircuitInputs(state.circuitId);
      renderCircuitsView();
      return;
    }

    const cinBtn = e.target.closest('[data-toggle-cin]');
    if (cinBtn) {
      const k = cinBtn.dataset.toggleCin;
      state.circuitInputs[k] = state.circuitInputs[k] ? 0 : 1;
      renderCircuitsView();
      return;
    }

    if (e.target.closest('#btn-circuit-clk')) {
      const spec = window.ADVANCED_CIRCUITS_DATA[state.circuitId];
      if (spec) {
        const out = spec.evaluate(state.circuitInputs);
        if (out.Qnext !== undefined) state.circuitInputs.Q = out.Qnext;
      }
      renderCircuitsView();
    }
  });

  renderActiveTab();

  return () => {
    window.removeEventListener('pointermove', handleWindowPointerMove);
    window.removeEventListener('pointerup', handleWindowPointerUp);
    window.removeEventListener('pointercancel', handleWindowPointerUp);
    if (sceneController) sceneController.unregisterSubSceneCanvas('logic-gates');
  };
};
