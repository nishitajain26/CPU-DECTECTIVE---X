/**
 * CPU DETECTIVE X — 3D Circuit Synthesis & Custom 3D Gate Builder
 * Powers:
 * 1) CircuitSynthesis3D: Builds multi-gate 3D combinational & sequential circuits
 *    (Adders, Subtractors, MUX, DEMUX, Encoder, Decoder, SR/JK/D/T Flip-Flops)
 * 2) CircuitBuilder3D: Interactive 3D PCB workspace where users place gates, wire 3D jumpers,
 *    toggle switches, run boolean propagation, and verify against design challenges.
 */

const CIRCUIT_TOPOLOGIES_3D = {
  half_adder: {
    blocks: [
      { id: 'xor1', label: 'XOR GATE', sub: 'SUM = A⊕B', pos: [-0.2, 0.25, -1.1], color: 0x3A4152 },
      { id: 'and1', label: 'AND GATE', sub: 'CARRY = A·B', pos: [-0.2, 0.25, 1.1], color: 0xC81E2B }
    ],
    wires: [ ['in:0', 'xor1'], ['in:1', 'xor1'], ['in:0', 'and1'], ['in:1', 'and1'], ['xor1', 'out:0'], ['and1', 'out:1'] ]
  },
  full_adder: {
    blocks: [
      { id: 'xor1', label: 'XOR 1', sub: 'A ⊕ B', pos: [-1.4, 0.25, -1.1], color: 0x3A4152 },
      { id: 'and1', label: 'AND 1', sub: 'A · B', pos: [-1.4, 0.25, 1.1], color: 0x6B212E },
      { id: 'xor2', label: 'XOR 2', sub: 'SUM CORE', pos: [0.9, 0.25, -1.1], color: 0xD97706 },
      { id: 'and2', label: 'AND 2', sub: 'Cin·(A⊕B)', pos: [0.9, 0.25, 0.25], color: 0x6B212E },
      { id: 'or1',  label: 'OR GATE', sub: 'CARRY OUT', pos: [2.5, 0.25, 1.05], color: 0xC81E2B }
    ],
    wires: [ ['in:0', 'xor1'], ['in:1', 'xor1'], ['in:0', 'and1'], ['in:1', 'and1'], ['xor1', 'xor2'], ['in:2', 'xor2'], ['xor1', 'and2'], ['in:2', 'and2'], ['and1', 'or1'], ['and2', 'or1'], ['xor2', 'out:0'], ['or1', 'out:1'] ]
  },
  half_subtractor: {
    blocks: [
      { id: 'xor1', label: 'XOR GATE', sub: 'DIFF = A⊕B', pos: [-0.2, 0.25, -1.1], color: 0x3A4152 },
      { id: 'not1', label: 'NOT A', sub: 'INVERT A', pos: [-1.5, 0.25, 1.1], color: 0x4B5563 },
      { id: 'and1', label: 'AND GATE', sub: 'BORROW = A̅·B', pos: [0.9, 0.25, 1.1], color: 0xC81E2B }
    ],
    wires: [ ['in:0', 'xor1'], ['in:1', 'xor1'], ['in:0', 'not1'], ['not1', 'and1'], ['in:1', 'and1'], ['xor1', 'out:0'], ['and1', 'out:1'] ]
  },
  full_subtractor: {
    blocks: [
      { id: 'xor1', label: 'XOR 1', sub: 'A ⊕ B', pos: [-1.5, 0.25, -1.0], color: 0x3A4152 },
      { id: 'xor2', label: 'XOR 2', sub: 'DIFFERENCE', pos: [1.1, 0.25, -1.0], color: 0xD97706 },
      { id: 'borrow1', label: 'BORROW 1', sub: 'A̅·B + Bin·(A⊕B)̅', pos: [-0.2, 0.25, 1.1], color: 0xC81E2B },
      { id: 'or1', label: 'OR OUT', sub: 'BORROW OUT', pos: [1.9, 0.25, 1.1], color: 0x7F1D1D }
    ],
    wires: [ ['in:0', 'xor1'], ['in:1', 'xor1'], ['xor1', 'xor2'], ['in:2', 'xor2'], ['in:0', 'borrow1'], ['in:1', 'borrow1'], ['in:2', 'borrow1'], ['borrow1', 'or1'], ['xor2', 'out:0'], ['or1', 'out:1'] ]
  },
  sr_ff: {
    blocks: [
      { id: 'nand1', label: 'NAND S-STAGE', sub: 'SET GATE', pos: [-1.1, 0.25, -1.05], color: 0xC81E2B },
      { id: 'nand2', label: 'NAND R-STAGE', sub: 'RESET GATE', pos: [-1.1, 0.25, 1.05], color: 0x6B212E },
      { id: 'latch1', label: 'CROSS-COUPLED', sub: 'BISTABLE CORE', pos: [1.35, 0.3, 0.0], color: 0xD97706 }
    ],
    wires: [ ['in:0', 'nand1'], ['in:1', 'nand2'], ['in:2', 'nand1'], ['in:2', 'nand2'], ['nand1', 'latch1'], ['nand2', 'latch1'], ['latch1', 'out:0'], ['latch1', 'out:1'] ]
  },
  jk_ff: {
    blocks: [
      { id: 'and_j', label: 'STEER J', sub: 'J · CLK · Q̅', pos: [-1.3, 0.25, -1.05], color: 0xC81E2B },
      { id: 'and_k', label: 'STEER K', sub: 'K · CLK · Q', pos: [-1.3, 0.25, 1.05], color: 0x6B212E },
      { id: 'core', label: 'JK MASTER-SLAVE', sub: 'TOGGLE ON 1,1', pos: [1.25, 0.32, 0.0], color: 0xD97706 }
    ],
    wires: [ ['in:0', 'and_j'], ['in:1', 'and_k'], ['in:2', 'and_j'], ['in:2', 'and_k'], ['and_j', 'core'], ['and_k', 'core'], ['core', 'out:0'], ['core', 'out:1'] ]
  },
  d_ff: {
    blocks: [
      { id: 'inv_d', label: 'INVERTER', sub: 'COMPLEMENT D', pos: [-1.4, 0.25, 1.0], color: 0x4B5563 },
      { id: 'latch', label: 'EDGE TRIGGER D', sub: 'Q(t+1) = D', pos: [0.85, 0.3, 0.0], color: 0xD97706 }
    ],
    wires: [ ['in:0', 'latch'], ['in:0', 'inv_d'], ['inv_d', 'latch'], ['in:1', 'latch'], ['latch', 'out:0'], ['latch', 'out:1'] ]
  },
  t_ff: {
    blocks: [
      { id: 'xor_t', label: 'XOR FEEDBACK', sub: 'D = T ⊕ Q', pos: [-1.1, 0.25, -0.4], color: 0x3A4152 },
      { id: 'latch', label: 'TOGGLE CORE', sub: 'Q(t+1) = T⊕Q', pos: [1.1, 0.3, 0.0], color: 0xC81E2B }
    ],
    wires: [ ['in:0', 'xor_t'], ['xor_t', 'latch'], ['in:1', 'latch'], ['latch', 'out:0'], ['latch', 'out:1'] ]
  }
};

class CircuitSynthesis3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;
    this.boardGroup = null;
    this.dynamicGroup = null;
    this.wires = [];
    this.packets = [];
    this.inputNodes = [];
    this.outputNodes = [];
    this.onToggleInput3D = null;
    this._packetGeo = null;
    this._packetMat = null;
  }

  _getPacketAssets() {
    if (!this._packetGeo && window.THREE) {
      this._packetGeo = new THREE.SphereGeometry(0.11, 10, 8);
      this._packetMat = new THREE.MeshBasicMaterial({ color: 0xFBBF24 });
    }
    return { geo: this._packetGeo, mat: this._packetMat };
  }

  clearTimers() {
    if (window.csaAnim) window.csaAnim.cancelTag('synth-3d');
    this.packets.forEach(p => {
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    });
    this.packets = [];
  }

  buildBaseScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.015);

    this.camera = new THREE.PerspectiveCamera(42, 1.5, 0.1, 140);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyIntensity: 1.48,
        rimIntensity: 1.15,
        shadowBounds: 12
      });
    }

    const pal = CSAMaterials.getPalette();
    this.boardGroup = new THREE.Group();
    this.scene.add(this.boardGroup);

    const pcb = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.42, 8.6), pal.boardMat);
    pcb.position.y = -0.25;
    pcb.receiveShadow = true;
    pcb.castShadow = true;
    this.boardGroup.add(pcb);

    const grid = new THREE.GridHelper(14.5, 29, 0xCBD5E1, 0xDCE3EC);
    grid.position.y = -0.025;
    this.boardGroup.add(grid);

    this.dynamicGroup = new THREE.Group();
    this.boardGroup.add(this.dynamicGroup);
  }

  synthesize(circuitId, circuitSpec, inputsMap, outputsMap, animate = true) {
    this.buildBaseScene();
    if (window.csaAnim) window.csaAnim.cancelTag('synth-3d');

    this.packets.forEach(p => {
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    });
    this.packets = [];

    while (this.dynamicGroup.children.length > 0) {
      const ch = this.dynamicGroup.children.pop();
      CSASceneManager.disposeObject3D(ch);
    }
    this.wires = [];
    this.inputNodes = [];
    this.outputNodes = [];

    const pal = CSAMaterials.getPalette();
    const blockPositions = {};

    // 1. Place Physical Input Switch Pedestals on Left (x = -5.6)
    const inCount = circuitSpec.inputs.length;
    circuitSpec.inputs.forEach((inp, idx) => {
      const z = inCount === 1 ? 0 : THREE.MathUtils.lerp(-2.5, 2.5, idx / Math.max(1, inCount - 1));
      const val = inputsMap[inp.id] || 0;

      const g = new THREE.Group();
      g.position.set(-5.6, 0, z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.0), pal.ceramicDark);
      base.position.y = 0.14;
      base.castShadow = true;
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), val ? pal.amberSignal : pal.brushedSilver);
      lever.position.set(0, 0.45, 0);
      lever.rotation.z = val ? -0.35 : 0.35;

      const plate = CSAMaterials.createSilkscreenPlate([inp.id, `${val}`], 1.25, 0.42, {
        width: 200, height: 80, titleSize: 28, subSize: 22, subColor: val ? '#FBBF24' : '#9CA3AF'
      });
      plate.position.set(0, 0.29, 0.26);

      const hit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.4;
      hit.userData = { inputId: inp.id };
      g.add(base, lever, plate, hit);
      this.dynamicGroup.add(g);

      blockPositions[`in:${idx}`] = new THREE.Vector3(-4.9, 0.22, z);
      this.inputNodes.push(hit);
    });

    // 2. Place Gate / Synthesis Core Blocks in Center
    const topo = CIRCUIT_TOPOLOGIES_3D[circuitId] || {
      blocks: [
        { id: 'ic_main', label: circuitSpec.name.toUpperCase(), sub: circuitSpec.category.toUpperCase(), pos: [0, 0.35, 0], color: 0xC81E2B }
      ],
      wires: [
        ...circuitSpec.inputs.map((_, i) => [`in:${i}`, 'ic_main']),
        ...circuitSpec.outputs.map((_, j) => ['ic_main', `out:${j}`])
      ]
    };

    const gateMeshes = [];
    topo.blocks.forEach((b, idx) => {
      const g = new THREE.Group();
      g.position.set(b.pos[0], 0, b.pos[2]);

      const mat = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.28,
        metalness: 0.72
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.58, 1.35), mat);
      box.position.y = 0.29;
      box.castShadow = true;
      box.receiveShadow = true;

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 1.15), pal.brushedSilver);
      trim.position.y = 0.6;

      const plate = CSAMaterials.createSilkscreenPlate([b.label, b.sub], 1.85, 0.9, {
        width: 260, height: 120, titleSize: 28, subSize: 18, subColor: '#F59E0B'
      });
      plate.position.y = 0.64;
      g.add(box, trim, plate);

      if (animate && window.csaAnim && !window.csaAnim.reducedMotion) {
        g.position.y = 2.6;
        window.csaAnim.tween({
          target: g.position,
          to: { y: 0 },
          duration: 0.38,
          delay: idx * 0.09,
          easing: 'easeOutBack',
          tag: 'synth-3d'
        });
      }

      this.dynamicGroup.add(g);
      gateMeshes.push(g);
      blockPositions[b.id] = new THREE.Vector3(b.pos[0], 0.32, b.pos[2]);
    });

    // 3. Place Output LED Domes on Right (x = +5.6)
    const outCount = circuitSpec.outputs.length;
    circuitSpec.outputs.forEach((outSpec, idx) => {
      const z = outCount === 1 ? 0 : THREE.MathUtils.lerp(-2.2, 2.2, idx / Math.max(1, outCount - 1));
      const val = outputsMap[outSpec.id] || 0;

      const g = new THREE.Group();
      g.position.set(5.6, 0, z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.1), pal.ceramicDark);
      base.position.y = 0.14;
      const domeMat = new THREE.MeshStandardMaterial({
        color: val ? 0xFBBF24 : 0x2C1418,
        emissive: val ? 0xD91E2A : 0x000000,
        emissiveIntensity: val ? 1.9 : 0,
        roughness: 0.15
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), domeMat);
      dome.position.y = 0.28;

      const plate = CSAMaterials.createSilkscreenPlate([outSpec.id, `Y=${val}`], 1.25, 0.42, {
        width: 200, height: 80, titleSize: 28, subSize: 20, subColor: val ? '#FBBF24' : '#9CA3AF'
      });
      plate.position.set(0, 0.29, 0.38);

      g.add(base, dome, plate);
      this.dynamicGroup.add(g);
      blockPositions[`out:${idx}`] = new THREE.Vector3(4.9, 0.22, z);
    });

    // 4. Route 3D Conductive Copper Wires + Signal Packets
    const packetAssets = this._getPacketAssets();
    topo.wires.forEach(([srcKey, dstKey], wi) => {
      const p1 = blockPositions[srcKey];
      const p2 = blockPositions[dstKey];
      if (!p1 || !p2 || p1.distanceTo(p2) < 0.02) return;

      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mid.y += 0.35 + (wi % 2) * 0.12;
      const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);

      const wireMat = new THREE.MeshStandardMaterial({
        color: 0xC46F45,
        roughness: 0.28,
        metalness: 0.82
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.045, 8, false), wireMat);
      tube.castShadow = true;
      this.dynamicGroup.add(tube);
      this.wires.push(curve);

      // Fire animated signal sphere
      if (packetAssets.geo && packetAssets.mat && this.packets.length < 36) {
        const orb = new THREE.Mesh(packetAssets.geo, packetAssets.mat);
        orb.visible = false;
        this.dynamicGroup.add(orb);
        this.packets.push({ mesh: orb, curve, progress: -wi * 0.04, speed: 1.9 });
      }
    });
  }

  mount(containerEl) {
    if (!containerEl) return;
    this.buildBaseScene();
    if (window.sceneManager) {
      window.sceneManager.attach(containerEl, this);
    }
  }

  onPointerDown(e, sm) {
    if (e.button !== 0 || !this.inputNodes.length) return;
    const hits = sm.raycast(e, this.inputNodes, false);
    if (hits.length > 0) {
      const inputId = hits[0].object.userData?.inputId;
      if (inputId && typeof this.onToggleInput3D === 'function') {
        this.onToggleInput3D(inputId);
      }
    }
  }

  onPointerMove(e, sm) {
    if (!this.inputNodes.length || !sm.renderer) return;
    const hits = sm.raycast(e, this.inputNodes, false);
    sm.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  }

  onUpdate(delta) {
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];
      p.progress += delta * p.speed;
      if (p.progress < 0) continue;
      if (p.progress >= 1.0 || !p.curve) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.packets.splice(i, 1);
      } else {
        p.mesh.visible = true;
        const pt = p.curve.getPointAt(THREE.MathUtils.clamp(p.progress, 0, 1));
        if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)) {
          p.mesh.position.copy(pt);
        }
      }
    }
  }

  get orbitConfig() {
    return {
      initialPos: { x: 0.4, y: 7.8, z: 10.6 },
      initialTarget: { x: 0, y: 0.2, z: 0 },
      minDistance: 4.5,
      maxDistance: 20,
      autoRotate: false
    };
  }
}

/**
 * Interactive 3D Custom Gate-Level Circuit Builder
 * Converts nodes & wires from CircuitBuilder into interactive movable 3D PCB chips & jumpers!
 */
class CircuitBuilder3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;
    this.boardGroup = null;
    this.nodesGroup = null;
    this.wiresGroup = null;
    this.dragPlane = null;

    this.nodeMeshes = {}; // id -> { group, hitBox, pinOut, pinIn: [] }
    this.hitTargets = [];
    this.isDragging = false;
    this.dragNodeId = null;

    this.onPinClick3D = null;
    this.onSwitchClick3D = null;
    this.onNodeMoved3D = null;
  }

  buildBaseScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.015);

    this.camera = new THREE.PerspectiveCamera(42, 1.5, 0.1, 140);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyIntensity: 1.48,
        rimIntensity: 1.15,
        shadowBounds: 12
      });
    }

    const pal = CSAMaterials.getPalette();
    this.boardGroup = new THREE.Group();
    this.scene.add(this.boardGroup);

    const pcb = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 9.5), pal.boardMat);
    pcb.position.y = -0.22;
    pcb.receiveShadow = true;
    this.boardGroup.add(pcb);

    const grid = new THREE.GridHelper(15, 30, 0xCBD5E1, 0xDCE3EC);
    grid.position.y = -0.01;
    this.boardGroup.add(grid);

    this.dragPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.dragPlane.rotation.x = -Math.PI / 2;
    this.boardGroup.add(this.dragPlane);

    this.nodesGroup = new THREE.Group();
    this.wiresGroup = new THREE.Group();
    this.boardGroup.add(this.nodesGroup, this.wiresGroup);
  }

  syncFromBuilder(nodes, wires, selectedPin = null) {
    this.buildBaseScene();

    while (this.nodesGroup.children.length > 0) {
      CSASceneManager.disposeObject3D(this.nodesGroup.children.pop());
    }
    while (this.wiresGroup.children.length > 0) {
      CSASceneManager.disposeObject3D(this.wiresGroup.children.pop());
    }
    this.nodeMeshes = {};
    this.hitTargets = [];

    const pal = CSAMaterials.getPalette();

    // Map 2D pixel coords (~0..720 x 0..380) cleanly to 3D world coords (-6.5..6.5 x -3.6..3.6)
    const toWorldX = (px) => ((px - 320) / 320) * 5.8;
    const toWorldZ = (py) => ((py - 170) / 170) * 3.2;

    nodes.forEach(n => {
      const wx = toWorldX(n.x + n.w / 2);
      const wz = toWorldZ(n.y + n.h / 2);

      const g = new THREE.Group();
      g.position.set(wx, 0, wz);

      const isHigh = n.outputValue === 1;
      const chipColor = n.type === 'SWITCH' ? (isHigh ? 0xD97706 : 0x374151)
        : (n.type === 'LED' ? (isHigh ? 0xF59E0B : 0x2A181C) : 0x1A1E26);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.44, 1.05),
        new THREE.MeshStandardMaterial({
          color: chipColor,
          roughness: 0.28,
          metalness: 0.72,
          emissive: (n.type === 'LED' && isHigh) ? 0xD91E2A : 0x000000,
          emissiveIntensity: (n.type === 'LED' && isHigh) ? 1.4 : 0
        })
      );
      body.position.y = 0.22;
      body.castShadow = true;
      body.userData = { nodeId: n.id, nodeType: n.type };
      g.add(body);
      this.hitTargets.push(body);

      const lbl = CSAMaterials.createSilkscreenPlate([n.type, `${n.name} (${n.outputValue})`], 1.45, 0.85, {
        width: 220, height: 110, titleSize: 32, subSize: 18, subColor: isHigh ? '#FBBF24' : '#9CA3AF'
      });
      lbl.position.y = 0.455;
      g.add(lbl);

      // Output pin on right (+0.85, 0.22, 0)
      const outPinPos = new THREE.Vector3(wx + 0.85, 0.22, wz);
      let outPin = null;
      if (n.outputs > 0) {
        const isSel = selectedPin && selectedPin.nodeId === n.id && selectedPin.pinType === 'out';
        outPin = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 12, 10),
          new THREE.MeshStandardMaterial({
            color: isSel ? 0xFBBF24 : (isHigh ? 0xF59E0B : 0x9CA3AF),
            emissive: isSel ? 0xF59E0B : 0x000000,
            emissiveIntensity: isSel ? 1.5 : 0
          })
        );
        outPin.position.set(0.85, 0.22, 0);
        outPin.userData = { pinRef: { nodeId: n.id, pinType: 'out', pinIndex: 0 } };
        g.add(outPin);
        this.hitTargets.push(outPin);
      }

      // Input pins on left (-0.85, 0.22, offset)
      const inPins = [];
      for (let i = 0; i < n.inputs; i++) {
        const zOff = n.inputs === 1 ? 0 : (i === 0 ? -0.28 : 0.28);
        const inHigh = (n.inputValues[i] || 0) === 1;
        const isSel = selectedPin && selectedPin.nodeId === n.id && selectedPin.pinType === 'in' && selectedPin.pinIndex === i;
        const pMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 12, 10),
          new THREE.MeshStandardMaterial({
            color: isSel ? 0x10B981 : (inHigh ? 0xF59E0B : 0xCBD2DC),
            emissive: isSel ? 0x10B981 : 0x000000,
            emissiveIntensity: isSel ? 1.5 : 0
          })
        );
        pMesh.position.set(-0.85, 0.22, zOff);
        pMesh.userData = { pinRef: { nodeId: n.id, pinType: 'in', pinIndex: i } };
        g.add(pMesh);
        this.hitTargets.push(pMesh);
        inPins.push(new THREE.Vector3(wx - 0.85, 0.22, wz + zOff));
      }

      this.nodesGroup.add(g);
      this.nodeMeshes[n.id] = { group: g, outPos: outPinPos, inPos: inPins };
    });

    // Render 3D jumper wires
    wires.forEach(w => {
      const src = this.nodeMeshes[w.fromNode];
      const dst = this.nodeMeshes[w.toNode];
      const srcNode = nodes.find(n => n.id === w.fromNode);
      if (!src || !dst || !src.outPos || !dst.inPos[w.toPin]) return;

      const p1 = src.outPos;
      const p2 = dst.inPos[w.toPin];
      if (!Number.isFinite(p1.x) || !Number.isFinite(p2.x) || p1.distanceTo(p2) < 0.02) return;
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mid.y += 0.45;
      const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);

      const high = srcNode && srcNode.outputValue === 1;
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 18, 0.048, 8, false),
        new THREE.MeshStandardMaterial({
          color: high ? 0xF59E0B : 0x6B7280,
          emissive: high ? 0xD97706 : 0x000000,
          emissiveIntensity: high ? 0.55 : 0,
          roughness: 0.3,
          metalness: 0.75
        })
      );
      this.wiresGroup.add(tube);
    });
  }

  mount(containerEl) {
    if (!containerEl) return;
    this.buildBaseScene();
    if (window.sceneManager) {
      window.sceneManager.attach(containerEl, this);
    }
  }

  onPointerDown(e, sm) {
    if (e.button !== 0 || !this.hitTargets.length) return;
    const hits = sm.raycast(e, this.hitTargets, false);
    if (hits.length > 0) {
      const obj = hits[0].object;
      if (obj.userData?.pinRef && typeof this.onPinClick3D === 'function') {
        this.onPinClick3D(obj.userData.pinRef);
        return;
      }
      if (obj.userData?.nodeId) {
        if (obj.userData.nodeType === 'SWITCH' && typeof this.onSwitchClick3D === 'function') {
          this.onSwitchClick3D(obj.userData.nodeId);
          return;
        }
        this.isDragging = true;
        this.dragNodeId = obj.userData.nodeId;
        if (sm.orbit) sm.orbit.enabled = false;
      }
    }
  }

  clearTimers() {
    this.isDragging = false;
    this.dragNodeId = null;
    this._lastDragKey = null;
  }

  onPointerMove(e, sm) {
    if (!this.isDragging || !this.dragNodeId || !this.dragPlane) return;
    const hits = sm.raycast(e, [this.dragPlane], false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.z)) return;
      const px = Math.round(THREE.MathUtils.clamp(((pt.x / 5.8) * 320 + 320) - 50, 20, 620) / 4) * 4;
      const py = Math.round(THREE.MathUtils.clamp(((pt.z / 3.2) * 170 + 170) - 30, 20, 340) / 4) * 4;
      const key = `${this.dragNodeId}:${px}:${py}`;
      if (this._lastDragKey === key) return;
      this._lastDragKey = key;
      if (typeof this.onNodeMoved3D === 'function') {
        this.onNodeMoved3D(this.dragNodeId, px, py);
      }
    }
  }

  onPointerUp(e, sm) {
    if (this.isDragging) {
      this.isDragging = false;
      this.dragNodeId = null;
      this._lastDragKey = null;
      if (sm.orbit) sm.orbit.enabled = true;
    }
  }

  get orbitConfig() {
    return {
      initialPos: { x: 0.4, y: 8.6, z: 10.8 },
      initialTarget: { x: 0, y: 0.1, z: 0 },
      minDistance: 4.5,
      maxDistance: 20,
      autoRotate: false
    };
  }
}

window.CIRCUIT_TOPOLOGIES_3D = CIRCUIT_TOPOLOGIES_3D;
window.CircuitSynthesis3D = CircuitSynthesis3D;
window.circuitSynthesis3D = new CircuitSynthesis3D();
window.CircuitBuilder3D = CircuitBuilder3D;
window.circuitBuilder3D = new CircuitBuilder3D();
