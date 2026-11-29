/**
 * CPU DETECTIVE X — Interactive Circuit Builder
 * Visual SVG wiring canvas allowing students to drop gates, connect wires,
 * toggle inputs, observe real-time signal propagation, and save circuits.
 */

class CircuitBuilder {
  constructor(canvasContainerId = 'circuit-builder-canvas') {
    this.container = document.getElementById(canvasContainerId);
    this.nodes = [];
    this.wires = [];
    this.selectedPin = null; // { nodeId, pinType: 'in'|'out', pinIndex }
    this.nextNodeId = 1;
    this.draggedNode = null;
    this.dragOffset = { x: 0, y: 0 };

    this.gateTemplates = {
      'SWITCH': { type: 'SWITCH', name: 'Switch (In)', inputs: 0, outputs: 1, val: 0, w: 90, h: 50 },
      'LED': { type: 'LED', name: 'LED Probe (Out)', inputs: 1, outputs: 0, val: 0, w: 90, h: 50 },
      'AND': { type: 'AND', name: 'AND', inputs: 2, outputs: 1, fn: (a, b) => a & b, w: 100, h: 60 },
      'OR': { type: 'OR', name: 'OR', inputs: 2, outputs: 1, fn: (a, b) => a | b, w: 100, h: 60 },
      'NOT': { type: 'NOT', name: 'NOT', inputs: 1, outputs: 1, fn: (a) => a ? 0 : 1, w: 90, h: 50 },
      'NAND': { type: 'NAND', name: 'NAND', inputs: 2, outputs: 1, fn: (a, b) => (a & b) ? 0 : 1, w: 100, h: 60 },
      'NOR': { type: 'NOR', name: 'NOR', inputs: 2, outputs: 1, fn: (a, b) => (a | b) ? 0 : 1, w: 100, h: 60 },
      'XOR': { type: 'XOR', name: 'XOR', inputs: 2, outputs: 1, fn: (a, b) => a ^ b, w: 100, h: 60 },
      'XNOR': { type: 'XNOR', name: 'XNOR', inputs: 2, outputs: 1, fn: (a, b) => (a ^ b) ? 0 : 1, w: 100, h: 60 }
    };

    // Load default starter circuit
    this.loadPreset('half_adder');
  }

  addNode(type, x = 120, y = 100) {
    const tmpl = this.gateTemplates[type];
    if (!tmpl) return null;

    const node = {
      id: `n_${this.nextNodeId++}`,
      type,
      name: tmpl.name,
      x,
      y,
      w: tmpl.w,
      h: tmpl.h,
      inputs: tmpl.inputs,
      outputs: tmpl.outputs,
      inputValues: new Array(tmpl.inputs).fill(0),
      outputValue: tmpl.val !== undefined ? tmpl.val : 0,
      fn: tmpl.fn
    };

    this.nodes.push(node);
    this.evaluate();
    this.render();
    return node;
  }

  removeNode(nodeId) {
    this.nodes = this.nodes.filter(n => n.id !== nodeId);
    this.wires = this.wires.filter(w => w.fromNode !== nodeId && w.toNode !== nodeId);
    this.evaluate();
    this.render();
  }

  connect(fromNode, fromPin, toNode, toPin) {
    // Prevent duplicate wire or invalid connection
    const exists = this.wires.some(w => w.toNode === toNode && w.toPin === toPin);
    if (exists) {
      this.wires = this.wires.filter(w => !(w.toNode === toNode && w.toPin === toPin));
    }
    this.wires.push({ fromNode, fromPin, toNode, toPin });
    this.evaluate();
    this.render();
  }

  removeWire(wireIndex) {
    this.wires.splice(wireIndex, 1);
    this.evaluate();
    this.render();
  }

  toggleSwitch(nodeId) {
    const node = this.nodes.find(n => n.id === nodeId);
    if (node && node.type === 'SWITCH') {
      node.outputValue = node.outputValue === 1 ? 0 : 1;
      this.evaluate();
      this.render();
    }
  }

  evaluate() {
    // Iterative propagation with cycle guard
    let changed = true;
    let iterations = 0;
    const maxIterations = 20;

    while (changed && iterations < maxIterations) {
      changed = false;
      iterations++;

      // Transfer values over wires
      for (const wire of this.wires) {
        const src = this.nodes.find(n => n.id === wire.fromNode);
        const dst = this.nodes.find(n => n.id === wire.toNode);
        if (src && dst) {
          const val = src.outputValue;
          if (dst.inputValues[wire.toPin] !== val) {
            dst.inputValues[wire.toPin] = val;
            changed = true;
          }
        }
      }

      // Compute gate outputs
      for (const node of this.nodes) {
        if (node.type === 'SWITCH') continue;

        let newOut = 0;
        if (node.type === 'LED') {
          newOut = node.inputValues[0] || 0;
        } else if (node.inputs === 1) {
          newOut = node.fn(node.inputValues[0] || 0);
        } else if (node.inputs === 2) {
          newOut = node.fn(node.inputValues[0] || 0, node.inputValues[1] || 0);
        }

        if (node.outputValue !== newOut) {
          node.outputValue = newOut;
          changed = true;
        }
      }
    }
  }

  loadPreset(presetName) {
    this.nodes = [];
    this.wires = [];
    this.nextNodeId = 1;

    if (presetName === 'half_adder') {
      const swA = this.addNode('SWITCH', 50, 70);
      swA.name = 'Input A';
      swA.outputValue = 1;

      const swB = this.addNode('SWITCH', 50, 180);
      swB.name = 'Input B';
      swB.outputValue = 1;

      const xorGate = this.addNode('XOR', 220, 60);
      const andGate = this.addNode('AND', 220, 170);

      const ledSum = this.addNode('LED', 400, 65);
      ledSum.name = 'Sum (S)';

      const ledCarry = this.addNode('LED', 400, 175);
      ledCarry.name = 'Carry (C)';

      this.connect(swA.id, 0, xorGate.id, 0);
      this.connect(swB.id, 0, xorGate.id, 1);
      this.connect(swA.id, 0, andGate.id, 0);
      this.connect(swB.id, 0, andGate.id, 1);

      this.connect(xorGate.id, 0, ledSum.id, 0);
      this.connect(andGate.id, 0, ledCarry.id, 0);
    } else if (presetName === 'xor_nand') {
      // 4 NAND Gates forming XOR
      const swA = this.addNode('SWITCH', 40, 60);
      const swB = this.addNode('SWITCH', 40, 200);

      const n1 = this.addNode('NAND', 170, 130);
      const n2 = this.addNode('NAND', 310, 60);
      const n3 = this.addNode('NAND', 310, 200);
      const n4 = this.addNode('NAND', 450, 130);

      const ledOut = this.addNode('LED', 590, 135);
      ledOut.name = 'XOR Out';

      this.connect(swA.id, 0, n1.id, 0);
      this.connect(swB.id, 0, n1.id, 1);

      this.connect(swA.id, 0, n2.id, 0);
      this.connect(n1.id, 0, n2.id, 1);

      this.connect(n1.id, 0, n3.id, 0);
      this.connect(swB.id, 0, n3.id, 1);

      this.connect(n2.id, 0, n4.id, 0);
      this.connect(n3.id, 0, n4.id, 1);

      this.connect(n4.id, 0, ledOut.id, 0);
    }

    this.evaluate();
    this.render();
  }

  clearCircuit() {
    this.nodes = [];
    this.wires = [];
    this.nextNodeId = 1;
    this.selectedPin = null;
    this.render();
  }

  getPinCoords(node, type, index) {
    if (type === 'out') {
      return { x: node.x + node.w, y: node.y + (node.h / 2) };
    } else {
      // Input pin
      const spacing = node.h / (node.inputs + 1);
      return { x: node.x, y: node.y + (spacing * (index + 1)) };
    }
  }

  validateCircuit() {
    const issues = [];
    const switches = this.nodes.filter(n => n.type === 'SWITCH');
    const leds = this.nodes.filter(n => n.type === 'LED');
    const gates = this.nodes.filter(n => !['SWITCH', 'LED'].includes(n.type));

    if (switches.length === 0) issues.push('Missing Input Switch: add at least one SWITCH to inject HIGH/LOW logic levels.');
    if (leds.length === 0) issues.push('Missing Output Probe: add an LED Probe to measure final circuit output.');

    for (const node of [...gates, ...leds]) {
      for (let i = 0; i < node.inputs; i++) {
        const wired = this.wires.some(w => w.toNode === node.id && w.toPin === i);
        if (!wired) {
          issues.push(`Floating input pin #${i + 1} on ${node.name} (${node.id}).`);
        }
      }
    }

    const ok = issues.length === 0;
    const msg = ok
      ? `VALIDATION PASSED: ${this.nodes.length} components, ${this.wires.length} verified traces. Zero floating pins!`
      : `VALIDATION FAILED (${issues.length} issue${issues.length > 1 ? 's' : ''}): ${issues[0]}`;

    if (window.Helpers) Helpers.showToast(msg, ok ? 'success' : 'warning', 3200);
    const banner = document.getElementById('builder-validation-banner');
    if (banner) {
      banner.textContent = msg;
      banner.style.borderColor = ok ? 'rgba(16,185,129,0.5)' : 'rgba(245,158,11,0.5)';
      banner.style.color = ok ? '#34D399' : '#FCD34D';
    }
    return { valid: ok, issues };
  }

  exportJSON() {
    const payload = {
      title: 'CPU Detective X - Custom 3D Logic Circuit',
      timestamp: Date.now(),
      nodes: this.nodes.map(n => ({ id: n.id, type: n.type, name: n.name, x: n.x, y: n.y })),
      wires: this.wires
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logic_circuit_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (window.Helpers) Helpers.showToast('Exported circuit schematic as JSON!', 'success', 2000);
  }

  render() {
    if (!this.container) return;

    const hasShell = !!this.container.querySelector('#builder-3d-mount');
    if (!hasShell) {
      this.container.innerHTML = `
        <div class="glass-card" style="margin-bottom:1rem; padding:1rem 1.25rem;">
          <div class="builder-toolbar" style="margin-bottom:0; padding-bottom:0; border:none;">
            <div class="toolbar-group">
              <span class="toolbar-label">Place 3D Gate:</span>
              <button class="tool-btn" data-add-type="SWITCH">+ Switch</button>
              <button class="tool-btn" data-add-type="AND">+ AND</button>
              <button class="tool-btn" data-add-type="OR">+ OR</button>
              <button class="tool-btn" data-add-type="NOT">+ NOT</button>
              <button class="tool-btn" data-add-type="NAND">+ NAND</button>
              <button class="tool-btn" data-add-type="NOR">+ NOR</button>
              <button class="tool-btn" data-add-type="XOR">+ XOR</button>
              <button class="tool-btn" data-add-type="XNOR">+ XNOR</button>
              <button class="tool-btn" data-add-type="LED">+ LED</button>
            </div>
            <div class="toolbar-group">
              <button class="tool-btn tool-btn-preset" data-preset="half_adder">Half Adder Preset</button>
              <button class="tool-btn tool-btn-preset" data-preset="xor_nand">4-NAND XOR Preset</button>
              <button class="btn btn-primary btn-sm" id="btn-validate-circuit">Validate Circuit</button>
              <button class="btn btn-secondary btn-sm" id="btn-export-circuit">Export JSON</button>
              <button class="tool-btn tool-btn-danger" id="btn-clear-circuit">Clear</button>
            </div>
          </div>
        </div>

        <div class="viewport-3d-shell tall">
          <div class="hud-overlay-top">
            <div class="hud-status-badge" id="builder-validation-banner">
              <span class="hud-dot amber"></span>
              <span>3D CIRCUIT BUILDER — CLICK WHITE INPUT/OUTPUT SPHERES TO WIRE 3D JUMPERS</span>
            </div>
            <div class="hud-glass-bar" id="builder-node-count-hud">${this.nodes.length} Chips • ${this.wires.length} Wires</div>
          </div>

          <div class="viewport-3d-mount" id="builder-3d-mount"></div>

          <div class="hud-overlay-bottom">
            <div class="hud-hint-pill">Click Switches to Toggle • Drag Gate Chips to Reposition • Click Pins to Route 3D Wires</div>
          </div>
        </div>

        <div class="glass-card" style="margin-top:1rem; padding:0.9rem 1.25rem;" id="builder-controls-footer"></div>
      `;

      this.container.querySelectorAll('[data-add-type]').forEach(btn => {
        btn.addEventListener('click', () => {
          const type = btn.getAttribute('data-add-type');
          this.addNode(type, 160 + Math.random() * 200, 80 + Math.random() * 140);
        });
      });

      this.container.querySelectorAll('[data-preset]').forEach(btn => {
        btn.addEventListener('click', () => this.loadPreset(btn.getAttribute('data-preset')));
      });

      document.getElementById('btn-validate-circuit')?.addEventListener('click', () => this.validateCircuit());
      document.getElementById('btn-export-circuit')?.addEventListener('click', () => this.exportJSON());
      document.getElementById('btn-clear-circuit')?.addEventListener('click', () => {
        if (confirm('Clear all 3D circuit components?')) this.clearCircuit();
      });
    }

    // Update live HUD stats & interactive switch/LED footer
    const countHud = document.getElementById('builder-node-count-hud');
    if (countHud) countHud.textContent = `${this.nodes.length} Chips • ${this.wires.length} Wires`;

    const footer = document.getElementById('builder-controls-footer');
    if (footer) {
      const switches = this.nodes.filter(n => n.type === 'SWITCH');
      const leds = this.nodes.filter(n => n.type === 'LED');
      footer.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem;">
          <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            <strong style="font-size:0.78rem; color:var(--text-secondary);">Live Input Switches:</strong>
            ${switches.map(sw => `
              <button class="toggle-btn ${sw.outputValue ? 'btn-active-high' : ''}" data-builder-sw="${sw.id}" style="padding:0.35rem 0.7rem;">
                <span class="btn-label">${sw.name}</span>
                <span class="btn-state">${sw.outputValue}</span>
              </button>
            `).join('') || '<span style="font-size:0.76rem; color:var(--text-muted);">None added</span>'}
          </div>
          <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            <strong style="font-size:0.78rem; color:var(--text-secondary);">LED Outputs:</strong>
            ${leds.map(l => `
              <span class="status-pill ${l.outputValue ? 'status-pill-high' : 'status-pill-low'}">
                ${l.name}: <strong>${l.outputValue}</strong>
              </span>
            `).join('') || '<span style="font-size:0.76rem; color:var(--text-muted);">None added</span>'}
          </div>
        </div>
      `;

      footer.querySelectorAll('[data-builder-sw]').forEach(btn => {
        btn.addEventListener('click', () => this.toggleSwitch(btn.getAttribute('data-builder-sw')));
      });
    }

    // Mount & sync 3D Circuit Builder
    const mountEl = this.container.querySelector('#builder-3d-mount');
    if (window.circuitBuilder3D && mountEl) {
      window.circuitBuilder3D.onSwitchClick3D = (id) => this.toggleSwitch(id);
      window.circuitBuilder3D.onNodeMoved3D = (id, nx, ny) => {
        const node = this.nodes.find(n => n.id === id);
        if (node) {
          node.x = nx;
          node.y = ny;
          window.circuitBuilder3D.syncFromBuilder(this.nodes, this.wires, this.selectedPin);
        }
      };
      window.circuitBuilder3D.onPinClick3D = (pinRef) => {
        if (!this.selectedPin) {
          if (pinRef.pinType === 'out') {
            this.selectedPin = pinRef;
            if (window.Helpers) Helpers.showToast('Output pin selected — click any Input pin to wire 3D jumper.', 'info', 2000);
          } else {
            if (window.Helpers) Helpers.showToast('Click a Gate Output pin first (right side sphere), then connect to an Input pin.', 'warning', 2400);
          }
        } else {
          if (pinRef.pinType === 'in' && this.selectedPin.nodeId !== pinRef.nodeId) {
            this.connect(this.selectedPin.nodeId, this.selectedPin.pinIndex, pinRef.nodeId, pinRef.pinIndex);
            if (window.Helpers) Helpers.showToast('3D Jumper Connected!', 'success', 1600);
          }
          this.selectedPin = null;
        }
        window.circuitBuilder3D.syncFromBuilder(this.nodes, this.wires, this.selectedPin);
      };

      if (!hasShell || window.sceneManager?.activeMount !== mountEl) {
        window.circuitBuilder3D.mount(mountEl);
      }
      window.circuitBuilder3D.syncFromBuilder(this.nodes, this.wires, this.selectedPin);
    }
  }
}

window.CircuitBuilder = CircuitBuilder;
