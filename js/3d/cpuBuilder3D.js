/**
 * CPU DETECTIVE X — Build Your Own 3D CPU Architecture Workshop
 * Interactive 3D Motherboard Workbench with 14 independent procedural 3D hardware modules,
 * drag/move/rotate placement, smart port compatibility validation, animated 3D bus cabling,
 * live educational Fetch-Decode-Execute simulation, presets, save/load & JSON export.
 */

const CPU_COMPONENTS_CATALOG = {
  ALU: {
    id: 'ALU', name: 'ALU (Arithmetic Logic Unit)', short: 'ALU', category: 'Execution',
    size: [2.1, 0.72, 1.8], color: 0xC81E2B, busWidth: '8-bit',
    desc: 'Executes 8-bit arithmetic (ADD, SUB, INR, DCR) and bitwise logic (AND, OR, XOR). Evaluates operand inputs and drives condition flags.',
    ports: [
      { id: 'in_a', label: 'Operand A Bus', dir: 'in', domain: 'data', offset: [-0.85, 0.35, -0.92] },
      { id: 'in_b', label: 'Operand B Bus', dir: 'in', domain: 'data', offset: [0.85, 0.35, -0.92] },
      { id: 'in_ctrl', label: 'ALU Op Control', dir: 'in', domain: 'control', offset: [-1.06, 0.35, 0] },
      { id: 'out_res', label: 'ALU Result Out', dir: 'out', domain: 'data', offset: [0, 0.35, 0.92] },
      { id: 'out_flags', label: 'Flag Vector Out', dir: 'out', domain: 'flags', offset: [1.06, 0.35, 0] }
    ]
  },
  CU: {
    id: 'CU', name: 'Control Unit (Micro-Sequencer)', short: 'CONTROL UNIT', category: 'Control',
    size: [2.2, 0.8, 1.7], color: 0x3A4152, busWidth: 'Timing/Ctrl',
    desc: 'Orchestrates the Fetch-Decode-Execute machine cycles. Decodes opcodes from IR and asserts synchronized control signals across buses.',
    ports: [
      { id: 'in_ir', label: 'Opcode From IR', dir: 'in', domain: 'data', offset: [-1.12, 0.38, -0.4] },
      { id: 'in_clk', label: 'Master Clock', dir: 'in', domain: 'clock', offset: [-1.12, 0.38, 0.4] },
      { id: 'out_ctrl', label: 'Control Signals', dir: 'out', domain: 'control', offset: [1.12, 0.38, 0] }
    ]
  },
  ACC: {
    id: 'ACC', name: 'Accumulator (Reg A)', short: 'ACCUMULATOR', category: 'Registers',
    size: [1.85, 0.56, 1.4], color: 0xD97706, busWidth: '8-bit',
    desc: 'Primary 8-bit arithmetic register. Supplies Operand A to the ALU and latches arithmetic/logical results back.',
    ports: [
      { id: 'in_data', label: 'Data In', dir: 'in', domain: 'data', offset: [0, 0.3, -0.72] },
      { id: 'out_alu', label: 'To ALU / Bus', dir: 'out', domain: 'data', offset: [0, 0.3, 0.72] },
      { id: 'in_ctrl', label: 'ACC Write En', dir: 'in', domain: 'control', offset: [-0.95, 0.3, 0] }
    ]
  },
  GPR: {
    id: 'GPR', name: 'General Purpose Registers', short: 'GPR BANK (B-L)', category: 'Registers',
    size: [2.0, 0.65, 1.6], color: 0x4B5563, busWidth: '6x 8-bit',
    desc: 'Scratchpad register file (B, C, D, E, H, L) capable of pairing into 16-bit memory pointers (BC, DE, HL).',
    ports: [
      { id: 'io_data', label: 'Internal Bus I/O', dir: 'bidir', domain: 'data', offset: [0, 0.32, 0.82] },
      { id: 'in_ctrl', label: 'Reg Select', dir: 'in', domain: 'control', offset: [-1.02, 0.32, 0] }
    ]
  },
  PC: {
    id: 'PC', name: 'Program Counter (PC)', short: 'PC (16-BIT)', category: 'Sequencing',
    size: [1.85, 0.58, 1.4], color: 0x8F1D2C, busWidth: '16-bit',
    desc: '16-bit register always holding the memory address of the NEXT instruction to fetch. Auto-increments on each opcode/operand byte.',
    ports: [
      { id: 'in_clk', label: 'Clock Step', dir: 'in', domain: 'clock', offset: [-0.95, 0.3, 0] },
      { id: 'in_ctrl', label: 'PC Inc / Load', dir: 'in', domain: 'control', offset: [0, 0.3, -0.72] },
      { id: 'out_addr', label: '16-Bit Addr Out', dir: 'out', domain: 'address', offset: [0.95, 0.3, 0] }
    ]
  },
  IR: {
    id: 'IR', name: 'Instruction Register (IR)', short: 'INST REG', category: 'Sequencing',
    size: [1.85, 0.58, 1.4], color: 0x374151, busWidth: '8-bit',
    desc: 'Latches the fetched 8-bit instruction opcode during Fetch T3 and feeds it directly into the Control Unit decoder.',
    ports: [
      { id: 'in_data', label: 'Opcode Bus In', dir: 'in', domain: 'data', offset: [0, 0.3, -0.72] },
      { id: 'out_cu', label: 'To Decoder (CU)', dir: 'out', domain: 'data', offset: [0.95, 0.3, 0] },
      { id: 'in_ctrl', label: 'IR Latch En', dir: 'in', domain: 'control', offset: [-0.95, 0.3, 0] }
    ]
  },
  MAR: {
    id: 'MAR', name: 'Memory Address Register', short: 'MAR', category: 'Memory Interface',
    size: [1.85, 0.56, 1.4], color: 0x6B212E, busWidth: '16-bit',
    desc: 'Holds the target 16-bit memory address driving the external Address Bus before a memory read/write cycle.',
    ports: [
      { id: 'in_addr', label: 'Addr In (PC/HL)', dir: 'in', domain: 'address', offset: [-0.95, 0.3, 0] },
      { id: 'out_addr', label: 'Address Bus Out', dir: 'out', domain: 'address', offset: [0.95, 0.3, 0] },
      { id: 'in_ctrl', label: 'MAR Load En', dir: 'in', domain: 'control', offset: [0, 0.3, 0.72] }
    ]
  },
  MDR: {
    id: 'MDR', name: 'Memory Data Register', short: 'MDR', category: 'Memory Interface',
    size: [1.85, 0.56, 1.4], color: 0x3E4656, busWidth: '8-bit',
    desc: 'Two-way data buffer sitting between Main Memory and the Internal CPU Data Bus during reads and writes.',
    ports: [
      { id: 'io_mem', label: 'Memory Data I/O', dir: 'bidir', domain: 'data', offset: [0, 0.3, -0.72] },
      { id: 'io_bus', label: 'CPU Data Bus I/O', dir: 'bidir', domain: 'data', offset: [0, 0.3, 0.72] },
      { id: 'in_ctrl', label: 'Dir / Enable', dir: 'in', domain: 'control', offset: [-0.95, 0.3, 0] }
    ]
  },
  DATA_BUS: {
    id: 'DATA_BUS', name: 'Internal Data Bus (8-bit)', short: 'DATA BUS 8B', category: 'Buses',
    size: [3.2, 0.28, 0.9], color: 0x9CA3AF, busWidth: '8-bit Shared',
    desc: '8-wire bidirectional internal data highway linking MDR, IR, Accumulator, GPR Bank, and ALU.',
    ports: [
      { id: 'tap_w', label: 'West Tap', dir: 'bidir', domain: 'data', offset: [-1.62, 0.16, 0] },
      { id: 'tap_n', label: 'North Tap', dir: 'bidir', domain: 'data', offset: [0, 0.16, -0.46] },
      { id: 'tap_s', label: 'South Tap', dir: 'bidir', domain: 'data', offset: [0, 0.16, 0.46] },
      { id: 'tap_e', label: 'East Tap', dir: 'bidir', domain: 'data', offset: [1.62, 0.16, 0] }
    ]
  },
  ADDR_BUS: {
    id: 'ADDR_BUS', name: 'Address Bus (16-bit)', short: 'ADDR BUS 16B', category: 'Buses',
    size: [3.0, 0.28, 0.85], color: 0xC46F45, busWidth: '16-bit Unidir',
    desc: '16-line unidirectional address carrier transporting memory locations from MAR to Main Memory.',
    ports: [
      { id: 'in_addr', label: 'Addr Source In', dir: 'in', domain: 'address', offset: [-1.52, 0.16, 0] },
      { id: 'out_addr', label: 'Addr Target Out', dir: 'out', domain: 'address', offset: [1.52, 0.16, 0] }
    ]
  },
  CTRL_BUS: {
    id: 'CTRL_BUS', name: 'Control Bus Manifold', short: 'CONTROL BUS', category: 'Buses',
    size: [2.8, 0.28, 0.85], color: 0xB45309, busWidth: 'Multi-line',
    desc: 'Distributes RD, WR, ALE, IO/M, and register-enable strobes from the Control Unit across all hardware units.',
    ports: [
      { id: 'in_ctrl', label: 'CU Master In', dir: 'in', domain: 'control', offset: [-1.42, 0.16, 0] },
      { id: 'out_a', label: 'Branch Out A', dir: 'out', domain: 'control', offset: [0, 0.16, -0.44] },
      { id: 'out_b', label: 'Branch Out B', dir: 'out', domain: 'control', offset: [1.42, 0.16, 0] },
      { id: 'out_c', label: 'Branch Out C', dir: 'out', domain: 'control', offset: [0, 0.16, 0.44] }
    ]
  },
  RAM: {
    id: 'RAM', name: 'Main Memory (64KB RAM)', short: 'RAM MODULE', category: 'Memory Interface',
    size: [2.2, 0.92, 1.8], color: 0x1F2937, busWidth: '64KB x 8-bit',
    desc: 'Byte-addressable Random Access Memory storing 8085 opcodes and data words addressed via MAR & Address Bus.',
    ports: [
      { id: 'in_addr', label: 'Address Bus In', dir: 'in', domain: 'address', offset: [-1.12, 0.35, -0.35] },
      { id: 'io_data', label: 'Data Bus I/O', dir: 'bidir', domain: 'data', offset: [0, 0.35, 0.92] },
      { id: 'in_ctrl', label: 'RD / WR Strobe', dir: 'in', domain: 'control', offset: [1.12, 0.35, 0] }
    ]
  },
  CLK: {
    id: 'CLK', name: 'Quartz Clock Generator', short: 'CLK GEN 3MHz', category: 'Timing',
    size: [1.5, 0.68, 1.3], color: 0xD97706, busWidth: '3.07 MHz',
    desc: 'Crystal oscillator providing synchronized square-wave T-state clock pulses to Control Unit & Program Counter.',
    ports: [
      { id: 'clk_cu', label: 'To Control Unit', dir: 'out', domain: 'clock', offset: [0.78, 0.3, -0.25] },
      { id: 'clk_pc', label: 'To PC Timing', dir: 'out', domain: 'clock', offset: [0.78, 0.3, 0.25] }
    ]
  },
  FLAGS: {
    id: 'FLAGS', name: 'Flags Register (PSW)', short: 'FLAGS (S Z P CY)', category: 'Execution',
    size: [1.9, 0.52, 1.2], color: 0x7F1D1D, busWidth: '5 Flags',
    desc: 'Captures Sign (S), Zero (Z), Auxiliary Carry (AC), Parity (P), and Carry (CY) states emitted by ALU operations.',
    ports: [
      { id: 'in_flags', label: 'ALU Flags In', dir: 'in', domain: 'flags', offset: [-0.98, 0.28, 0] },
      { id: 'out_ctrl', label: 'Branch Cond Out', dir: 'out', domain: 'control', offset: [0.98, 0.28, 0] }
    ]
  }
};

class CPUBuilder3DWorkshop {
  constructor(containerId = 'cpu-builder-view') {
    this.containerId = containerId;
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;

    this.workbenchGroup = null;
    this.motherboardPlane = null;
    this.gridOverlay = null;
    this.componentsGroup = null;
    this.wiresGroup = null;
    this.pulsesGroup = null;

    this.placedComponents = []; // { uid, type, x, z, rotY, group, bodyMesh, portMeshes: { portId: mesh } }
    this.connections = [];      // { id, fromUid, fromPort, toUid, toPort, domain, curve, tubeMesh }
    this.signalPulses = [];

    this.selectedUid = null;
    this.pendingPort = null;    // { uid, portId, domain, dir }
    this.interactionMode = 'select'; // 'select' | 'move' | 'wire'
    this.isDraggingComp = false;
    this.dragTargetComp = null;

    this.nextUid = 1;
    this.simStep = -1;
    this.simStatusText = 'Place components & connect buses, or Load Predefined Architecture.';
    this._loadingPreset = false;
    this._batchUpdating = false;
    this._wireRebuildRaf = 0;
    this._wireRebuildPending = false;
    this._pulseGeo = null;
    this._pulseMats = new Map();
  }

  _getPulseGeo() {
    if (!this._pulseGeo && window.THREE) {
      this._pulseGeo = new THREE.SphereGeometry(0.15, 10, 8);
    }
    return this._pulseGeo;
  }

  _getPulseMat(colorHex) {
    if (!this._pulseMats.has(colorHex) && window.THREE) {
      this._pulseMats.set(colorHex, new THREE.MeshBasicMaterial({ color: colorHex }));
    }
    return this._pulseMats.get(colorHex);
  }

  _clearSignalPulses() {
    for (let i = this.signalPulses.length - 1; i >= 0; i--) {
      const p = this.signalPulses[i];
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    }
    this.signalPulses = [];
  }

  clearTimers() {
    if (this._wireRebuildRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._wireRebuildRaf);
      this._wireRebuildRaf = 0;
    }
    this._wireRebuildPending = false;
    this.isDraggingComp = false;
    this.dragTargetComp = null;
    if (window.csaAnim) window.csaAnim.cancelTag('cpu-build');
  }

  get container() {
    return document.getElementById(this.containerId);
  }

  initScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.012);

    this.camera = new THREE.PerspectiveCamera(44, 1.5, 0.1, 200);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyIntensity: 1.48,
        rimIntensity: 1.15,
        shadowBounds: 16
      });
    }

    const pal = CSAMaterials.getPalette();
    this.workbenchGroup = new THREE.Group();
    this.scene.add(this.workbenchGroup);

    // Large 3D Architectural Motherboard (20 x 14 units)
    const mbGeo = new THREE.BoxGeometry(20.5, 0.45, 14.5);
    const mb = new THREE.Mesh(mbGeo, pal.boardMat);
    mb.position.set(0, -0.25, 0);
    mb.receiveShadow = true;
    mb.castShadow = true;
    this.workbenchGroup.add(mb);

    // Aluminum motherboard frame border
    const bezelGeo = new THREE.BoxGeometry(21.0, 0.22, 15.0);
    const bezel = new THREE.Mesh(bezelGeo, pal.silverMirror);
    bezel.position.set(0, -0.4, 0);
    this.workbenchGroup.add(bezel);

    // Corner machined metallic standoffs
    [[-9.7, -6.7], [9.7, -6.7], [-9.7, 6.7], [9.7, 6.7]].forEach(([sx, sz]) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.52, 12), pal.silverMirror);
      bolt.position.set(sx, -0.02, sz);
      this.workbenchGroup.add(bolt);
    });

    // Snap grid overlay on motherboard Y = 0
    this.gridOverlay = new THREE.GridHelper(20, 20, 0xCBD5E1, 0xDCE3EC);
    this.gridOverlay.position.y = 0.005;
    this.workbenchGroup.add(this.gridOverlay);

    // Invisible XZ raycast drag plane
    this.motherboardPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 18),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.motherboardPlane.rotation.x = -Math.PI / 2;
    this.motherboardPlane.position.y = 0.02;
    this.workbenchGroup.add(this.motherboardPlane);

    this.componentsGroup = new THREE.Group();
    this.wiresGroup = new THREE.Group();
    this.pulsesGroup = new THREE.Group();
    this.workbenchGroup.add(this.componentsGroup, this.wiresGroup, this.pulsesGroup);

    // Preload a clean starter Predefined Architecture if workspace is empty
    if (!this._loadingPreset && this.placedComponents.length === 0) {
      this.loadPredefinedArchitecture(false);
    }
  }

  /**
   * Build distinctive 3D Geometry for each of the 14 CPU Component types
   */
  _buildComponentMesh(type, uid) {
    const spec = CPU_COMPONENTS_CATALOG[type];
    const pal = CSAMaterials.getPalette();
    const g = new THREE.Group();
    g.userData = { compUid: uid, compType: type };

    const [w, h, d] = spec.size;

    // 1. Socket Footpad / Pin Skirt
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x181B22,
      roughness: 0.4,
      metalness: 0.72
    });
    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), baseMat);
    baseMesh.position.y = 0.07;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    baseMesh.userData = { compUid: uid };
    g.add(baseMesh);

    // 2. Specialized Functional 3D Architecture Geometry
    const bodyMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.28,
      metalness: 0.68,
      emissive: 0x000000,
      emissiveIntensity: 0
    });

    if (type === 'ALU') {
      // Twin-input ALU funnel chamfer shape + heatfin top
      const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.72, d * 0.85), bodyMat);
      core.position.y = 0.14 + h * 0.36;
      core.castShadow = true;
      core.userData = { compUid: uid };
      g.add(core);
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, d * 0.72), pal.brushedSilver);
        fin.position.set(i * 0.32, 0.14 + h * 0.78, 0);
        g.add(fin);
      }
    } else if (type === 'CLK') {
      // Crystal oscillator metallic cylinder can + pulsing quartz dome
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.48, 24), pal.brushedSilver);
      can.position.y = 0.38;
      can.castShadow = true;
      can.userData = { compUid: uid };
      const pulseDome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), pal.amberSignal);
      pulseDome.position.set(0, 0.66, 0);
      g.add(can, pulseDome);
    } else if (type === 'RAM') {
      // Tall dual slotted DIMM memory array modules
      const slot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.25, d * 0.88), bodyMat);
      slot.position.y = 0.24;
      g.add(slot);
      [-0.45, 0.45].forEach(zOff => {
        const stick = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.65, 0.24), pal.titaniumDark);
        stick.position.set(0, 0.56, zOff);
        stick.castShadow = true;
        stick.userData = { compUid: uid };
        const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.05, 0.26), pal.goldContact);
        goldStrip.position.set(0, 0.89, zOff);
        g.add(stick, goldStrip);
      });
    } else if (type.includes('BUS')) {
      // Parallel multi-lane extruded rail bus manifold
      const railBase = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.12, d * 0.88), pal.ceramicDark);
      railBase.position.y = 0.18;
      railBase.userData = { compUid: uid };
      g.add(railBase);
      for (let lane = -2; lane <= 2; lane++) {
        const laneMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.06, 0.07), bodyMat);
        laneMesh.position.set(0, 0.26, lane * 0.14);
        laneMesh.userData = { compUid: uid };
        g.add(laneMesh);
      }
    } else {
      // Precision Machined IC Package with Brushed Silver Cap
      const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.72, d * 0.88), bodyMat);
      core.position.y = 0.14 + h * 0.36;
      core.castShadow = true;
      core.userData = { compUid: uid };
      g.add(core);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.04, d * 0.76), pal.brushedSilver);
      trim.position.y = 0.14 + h * 0.74;
      trim.userData = { compUid: uid };
      g.add(trim);
    }

    // 3. Silkscreen Identification Plate
    const plate = CSAMaterials.createSilkscreenPlate([spec.short, spec.busWidth], w * 0.82, d * 0.58, {
      width: 280, height: 140, titleSize: 32, subSize: 20, titleColor: '#F4F6F9', subColor: '#F59E0B'
    });
    plate.position.y = 0.14 + h * 0.78 + (type === 'RAM' ? 0.35 : 0);
    g.add(plate);

    // 4. Selection Ring (hidden unless selected)
    const ringGeo = new THREE.BoxGeometry(w + 0.16, 0.05, d + 0.16);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x1E2532, wireframe: true, visible: false });
    const selBox = new THREE.Mesh(ringGeo, ringMat);
    selBox.position.y = 0.04;
    g.add(selBox);

    // 5. Typed Selectable 3D Port Sockets (Distinct Crystal/Silver/Slate tones)
    const portMeshes = {};
    spec.ports.forEach((p) => {
      const pColor = p.domain === 'address' ? 0x94A3B8
        : (p.domain === 'control' ? 0x334155
        : (p.domain === 'clock' ? 0xFFFFFF
        : (p.domain === 'flags' ? 0x475569 : 0xCBD5E1)));

      const pMat = new THREE.MeshStandardMaterial({
        color: pColor,
        emissive: 0x000000,
        roughness: 0.25,
        metalness: 0.75
      });
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), pMat);
      pMesh.position.set(p.offset[0], p.offset[1], p.offset[2]);
      pMesh.userData = { portRef: { uid, portId: p.id, domain: p.domain, dir: p.dir, label: p.label } };
      g.add(pMesh);
      portMeshes[p.id] = pMesh;
    });

    return { group: g, bodyMat, selBox, portMeshes };
  }

  /**
   * Add a new 3D Component to motherboard
   */
  addComponent(type, x = null, z = null, rotY = 0) {
    if (!CPU_COMPONENTS_CATALOG[type]) return null;
    this.initScene();

    const uid = `cpu_${this.nextUid++}_${type}`;

    // Pick free grid coordinate if not specified
    if (x === null || z === null) {
      const slot = this._findFreeGridSlot();
      x = slot.x;
      z = slot.z;
    }

    const { group, bodyMat, selBox, portMeshes } = this._buildComponentMesh(type, uid);
    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    this.componentsGroup.add(group);

    const compRecord = {
      uid,
      type,
      x,
      z,
      rotY,
      group,
      bodyMat,
      selBox,
      portMeshes
    };
    this.placedComponents.push(compRecord);

    // Pop-in drop animation (skip during batch/preset loading so port world positions stay grounded at y=0)
    if (!this._loadingPreset && !this._batchUpdating && window.csaAnim && !window.csaAnim.reducedMotion) {
      group.position.y = 2.0;
      window.csaAnim.tween({ target: group.position, to: { y: 0 }, duration: 0.34, easing: 'easeOutBack', tag: 'cpu-build' });
    }

    if (!this._loadingPreset && !this._batchUpdating) {
      this.selectComponent(uid);
      this.refreshSidePanels();
    }
    return compRecord;
  }

  _findFreeGridSlot() {
    const candidates = [
      [-6, -4], [-2, -4], [2, -4], [6, -4],
      [-6, -1], [-2, -1], [2, -1], [6, -1],
      [-6, 2], [-2, 2], [2, 2], [6, 2],
      [-4, 5], [0, 5], [4, 5]
    ];
    for (const [cx, cz] of candidates) {
      const occupied = this.placedComponents.some(c => Math.hypot(c.x - cx, c.z - cz) < 1.8);
      if (!occupied) return { x: cx, z: cz };
    }
    return { x: (Math.random() - 0.5) * 8, z: (Math.random() - 0.5) * 6 };
  }

  selectComponent(uid) {
    this.selectedUid = uid;
    this.placedComponents.forEach(c => {
      if (c.selBox) c.selBox.material.visible = (c.uid === uid);
    });
    this.refreshInspectorPanel();
  }

  rotateSelected() {
    const comp = this.placedComponents.find(c => c.uid === this.selectedUid);
    if (!comp) return;
    comp.rotY += Math.PI / 2;
    comp.group.rotation.y = comp.rotY;
    comp.group.updateMatrixWorld(true);
    this.rebuildAllWires();
  }

  removeSelected() {
    if (!this.selectedUid) return;
    const idx = this.placedComponents.findIndex(c => c.uid === this.selectedUid);
    if (idx === -1) return;
    const comp = this.placedComponents[idx];

    this.connections = this.connections.filter(conn => conn.fromUid !== comp.uid && conn.toUid !== comp.uid);
    this.componentsGroup.remove(comp.group);
    CSASceneManager.disposeObject3D(comp.group);
    this.placedComponents.splice(idx, 1);
    this.selectedUid = null;
    this.pendingPort = null;

    this.rebuildAllWires();
    this.refreshSidePanels();
  }

  /**
   * Port Compatibility Check & Wiring
   */
  validateConnection(p1, p2) {
    if (!p1 || !p2) return { valid: false, reason: 'Invalid port reference.' };
    if (p1.uid === p2.uid) return { valid: false, reason: 'Cannot connect a component directly to itself.' };
    if (p1.domain !== p2.domain) {
      return {
        valid: false,
        reason: `Incompatible bus domain: cannot join ${p1.domain.toUpperCase()} port to ${p2.domain.toUpperCase()} port.`
      };
    }
    if (p1.dir === 'in' && p2.dir === 'in') {
      return { valid: false, reason: 'Driver missing: cannot wire two Input-only ports together.' };
    }
    if (p1.dir === 'out' && p2.dir === 'out') {
      return { valid: false, reason: 'Bus contention hazard: cannot wire two Output drivers directly together.' };
    }

    const dup = this.connections.some(c =>
      (c.fromUid === p1.uid && c.fromPort === p1.portId && c.toUid === p2.uid && c.toPort === p2.portId) ||
      (c.fromUid === p2.uid && c.fromPort === p2.portId && c.toUid === p1.uid && c.toPort === p1.portId)
    );
    if (dup) return { valid: false, reason: 'Connection already exists.' };

    return { valid: true };
  }

  handlePortClick(portRef) {
    if (!this.pendingPort) {
      this.pendingPort = portRef;
      this.selectComponent(portRef.uid);
      this.highlightCompatiblePorts(portRef);
      this.simStatusText = `Selected ${portRef.label} (${portRef.domain.toUpperCase()}) — click highlighted green port to wire.`;
      this.refreshInspectorPanel();
      return;
    }

    if (this.pendingPort.uid === portRef.uid && this.pendingPort.portId === portRef.portId) {
      this.pendingPort = null;
      this.clearPortHighlights();
      this.simStatusText = 'Wire selection cancelled.';
      this.refreshInspectorPanel();
      return;
    }

    const check = this.validateConnection(this.pendingPort, portRef);
    if (!check.valid) {
      if (window.Helpers) Helpers.showToast(check.reason, 'warning', 3200);
      this.simStatusText = check.reason;
      this.pendingPort = null;
      this.clearPortHighlights();
      this.refreshInspectorPanel();
      return;
    }

    // Order source -> destination naturally when dir === 'out' or 'in'
    let src = this.pendingPort;
    let dst = portRef;
    if (src.dir === 'in' || dst.dir === 'out') {
      src = portRef;
      dst = this.pendingPort;
    }

    this.connectPorts(src.uid, src.portId, dst.uid, dst.portId, src.domain);
    this.pendingPort = null;
    this.clearPortHighlights();
    this.simStatusText = `Connected ${src.label} ➔ ${dst.label}!`;
    if (window.Helpers) Helpers.showToast(this.simStatusText, 'success', 1800);
    this.refreshSidePanels();
  }

  connectPorts(fromUid, fromPort, toUid, toPort, domain = 'data') {
    const exists = this.connections.some(c =>
      c.fromUid === fromUid && c.fromPort === fromPort && c.toUid === toUid && c.toPort === toPort
    );
    if (exists) return;
    this.connections.push({
      id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fromUid,
      fromPort,
      toUid,
      toPort,
      domain,
      curve: null,
      tubeMesh: null
    });
    if (!this._loadingPreset && !this._batchUpdating) {
      this.rebuildAllWires();
    }
  }

  highlightCompatiblePorts(sourcePort) {
    this.placedComponents.forEach(comp => {
      Object.entries(comp.portMeshes).forEach(([pid, mesh]) => {
        const ref = mesh.userData.portRef;
        const check = this.validateConnection(sourcePort, ref);
        if (sourcePort.uid === ref.uid && sourcePort.portId === ref.portId) {
          mesh.material.emissive.setHex(0xF59E0B);
          mesh.material.emissiveIntensity = 1.6;
          mesh.scale.set(1.35, 1.35, 1.35);
        } else if (check.valid) {
          mesh.material.emissive.setHex(0x10B981);
          mesh.material.emissiveIntensity = 1.4;
          mesh.scale.set(1.3, 1.3, 1.3);
        } else {
          mesh.material.emissive.setHex(0xEF4444);
          mesh.material.emissiveIntensity = 0.25;
          mesh.scale.set(0.85, 0.85, 0.85);
        }
      });
    });
  }

  clearPortHighlights() {
    this.placedComponents.forEach(comp => {
      Object.values(comp.portMeshes).forEach(mesh => {
        mesh.material.emissive.setHex(0x000000);
        mesh.material.emissiveIntensity = 0;
        mesh.scale.set(1, 1, 1);
      });
    });
  }

  rebuildAllWires() {
    if (!this.wiresGroup || !this.workbenchGroup) return;
    if (this._wireRebuildRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._wireRebuildRaf);
      this._wireRebuildRaf = 0;
    }
    this._wireRebuildPending = false;

    while (this.wiresGroup.children.length > 0) {
      const m = this.wiresGroup.children.pop();
      CSASceneManager.disposeObject3D(m);
    }

    this.workbenchGroup.updateMatrixWorld(true);

    this.connections.forEach(conn => {
      const cA = this.placedComponents.find(c => c.uid === conn.fromUid);
      const cB = this.placedComponents.find(c => c.uid === conn.toUid);
      if (!cA || !cB) return;

      const mA = cA.portMeshes[conn.fromPort];
      const mB = cB.portMeshes[conn.toPort];
      if (!mA || !mB) return;

      const p1 = new THREE.Vector3();
      const p2 = new THREE.Vector3();
      mA.getWorldPosition(p1);
      mB.getWorldPosition(p2);

      if (
        !Number.isFinite(p1.x) || !Number.isFinite(p1.y) || !Number.isFinite(p1.z) ||
        !Number.isFinite(p2.x) || !Number.isFinite(p2.y) || !Number.isFinite(p2.z)
      ) {
        conn.curve = null;
        return;
      }

      const dist = p1.distanceTo(p2);
      if (dist < 0.02) {
        conn.curve = null;
        return;
      }

      // Clean elevated PCB trace spline
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mid.y += 0.45 + Math.min(0.9, dist * 0.08);

      const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
      conn.curve = curve;

      const colorHex = conn.domain === 'address' ? 0x64748B
        : (conn.domain === 'control' ? 0x334155
        : (conn.domain === 'clock' ? 0xFFFFFF : 0xCBD5E1));

      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.055, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.28,
        metalness: 0.78
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.castShadow = true;
      conn.tubeMesh = tube;
      this.wiresGroup.add(tube);
    });
  }

  _scheduleWireRebuild() {
    this._wireRebuildPending = true;
    if (this._wireRebuildRaf) return;
    if (typeof requestAnimationFrame !== 'function') {
      this.rebuildAllWires();
      return;
    }
    this._wireRebuildRaf = requestAnimationFrame(() => {
      this._wireRebuildRaf = 0;
      if (this._wireRebuildPending) {
        this.rebuildAllWires();
      }
    });
  }

  /**
   * Reset & Load Complete Predefined Educational CPU Architecture (All 14 modules)
   */
  loadPredefinedArchitecture(showToast = true) {
    this._loadingPreset = true;
    this._batchUpdating = true;
    try {
      this.initScene();
      this.resetWorkspace(false);

      // Architectural layout cleanly arranged across the motherboard
      const clk = this.addComponent('CLK', -7.4, -4.5);
      const pc = this.addComponent('PC', -7.4, -1.5);
      const mar = this.addComponent('MAR', -4.2, -1.5);
      const addrBus = this.addComponent('ADDR_BUS', -0.4, -4.4);
      const ram = this.addComponent('RAM', 4.6, -4.4);
      const mdr = this.addComponent('MDR', 4.6, -1.4);

      const ir = this.addComponent('IR', -4.2, 2.2);
      const cu = this.addComponent('CU', -7.4, 2.2);
      const ctrlBus = this.addComponent('CTRL_BUS', -4.0, 5.2);

      const dataBus = this.addComponent('DATA_BUS', 0.2, 0.8);
      const acc = this.addComponent('ACC', 0.2, -1.4);
      const gpr = this.addComponent('GPR', 4.6, 2.4);
      const alu = this.addComponent('ALU', 0.2, 4.4);
      const flags = this.addComponent('FLAGS', 4.6, 5.2);

      // Wire Clock Distribution
      this.connectPorts(clk.uid, 'clk_pc', pc.uid, 'in_clk', 'clock');
      this.connectPorts(clk.uid, 'clk_cu', cu.uid, 'in_clk', 'clock');

      // Wire Address Path: PC -> MAR -> ADDR_BUS -> RAM
      this.connectPorts(pc.uid, 'out_addr', mar.uid, 'in_addr', 'address');
      this.connectPorts(mar.uid, 'out_addr', addrBus.uid, 'in_addr', 'address');
      this.connectPorts(addrBus.uid, 'out_addr', ram.uid, 'in_addr', 'address');

      // Wire Memory Read/Write & Internal Data Highway
      this.connectPorts(ram.uid, 'io_data', mdr.uid, 'io_mem', 'data');
      this.connectPorts(mdr.uid, 'io_bus', dataBus.uid, 'tap_e', 'data');
      this.connectPorts(dataBus.uid, 'tap_w', ir.uid, 'in_data', 'data');
      this.connectPorts(ir.uid, 'out_cu', cu.uid, 'in_ir', 'data');

      // Wire Execution Core (ACC <-> DataBus <-> GPR <-> ALU -> FLAGS)
      this.connectPorts(dataBus.uid, 'tap_n', acc.uid, 'in_data', 'data');
      this.connectPorts(acc.uid, 'out_alu', alu.uid, 'in_a', 'data');
      this.connectPorts(gpr.uid, 'io_data', alu.uid, 'in_b', 'data');
      this.connectPorts(alu.uid, 'out_res', dataBus.uid, 'tap_s', 'data');
      this.connectPorts(alu.uid, 'out_flags', flags.uid, 'in_flags', 'flags');

      // Wire Control Distribution: CU -> CTRL_BUS -> Units
      this.connectPorts(cu.uid, 'out_ctrl', ctrlBus.uid, 'in_ctrl', 'control');
      this.connectPorts(ctrlBus.uid, 'out_a', mar.uid, 'in_ctrl', 'control');
      this.connectPorts(ctrlBus.uid, 'out_b', alu.uid, 'in_ctrl', 'control');
      this.connectPorts(ctrlBus.uid, 'out_c', ram.uid, 'in_ctrl', 'control');

      this.selectComponent(alu.uid);
    } finally {
      this._loadingPreset = false;
      this._batchUpdating = false;
    }

    this.rebuildAllWires();
    this.simStatusText = 'Predefined Von Neumann 8-bit CPU loaded with 14 modules & 17 active bus connections.';
    if (showToast && window.Helpers) {
      Helpers.showToast('Loaded complete 14-module Von Neumann CPU architecture!', 'success', 2600);
    }
    this.refreshSidePanels();
  }

  resetWorkspace(showToast = true) {
    this.clearTimers();
    this._clearSignalPulses();
    this.placedComponents.forEach(c => {
      if (c.group.parent) c.group.parent.remove(c.group);
      CSASceneManager.disposeObject3D(c.group);
    });
    this.placedComponents = [];
    this.connections = [];
    this.selectedUid = null;
    this.pendingPort = null;
    this.simStep = -1;
    this.rebuildAllWires();
    if (!this._loadingPreset && !this._batchUpdating) {
      this.refreshSidePanels();
    }
    if (showToast && window.Helpers) {
      Helpers.showToast('Workbench reset to clean motherboard.', 'info', 1800);
    }
  }

  /**
   * Simulate Fetch-Decode-Execute Cycle along User-Wired 3D Paths!
   */
  runCustomCPUCycle() {
    // Verify required functional core modules exist
    const hasTypes = new Set(this.placedComponents.map(c => c.type));
    const required = ['CLK', 'PC', 'MAR', 'RAM', 'MDR', 'IR', 'CU', 'ALU', 'ACC'];
    const missing = required.filter(r => !hasTypes.has(r));

    if (missing.length > 0) {
      this.simStatusText = `Missing components for CPU cycle: ${missing.join(', ')}`;
      if (window.Helpers) Helpers.showToast(this.simStatusText, 'warning', 3400);
      this.refreshInspectorPanel();
      return;
    }

    if (this.connections.length < 4) {
      this.simStatusText = 'Connect buses between PC, MAR, RAM, MDR, IR, CU & ALU to animate signal flow!';
      if (window.Helpers) Helpers.showToast(this.simStatusText, 'warning', 3200);
      this.refreshInspectorPanel();
      return;
    }

    // Advance micro-phase and send signal packets down matching wired connections!
    const phases = [
      {
        label: 'T1 FETCH: Clock pulses PC -> Address latched into MAR -> Address Bus -> RAM',
        domains: ['clock', 'address'],
        highlightTypes: ['CLK', 'PC', 'MAR', 'ADDR_BUS', 'RAM']
      },
      {
        label: 'T2-T3 FETCH: Main Memory places opcode byte onto MDR -> Data Bus -> Instruction Register',
        domains: ['data'],
        highlightTypes: ['RAM', 'MDR', 'DATA_BUS', 'IR']
      },
      {
        label: 'T4 DECODE: Instruction Register passes opcode to Control Unit -> Control Bus armed',
        domains: ['data', 'control'],
        highlightTypes: ['IR', 'CU', 'CTRL_BUS']
      },
      {
        label: 'T5 EXECUTE: ACC & GPR feed ALU -> Sum written back to Accumulator & Flags Register updated!',
        domains: ['data', 'flags'],
        highlightTypes: ['ACC', 'GPR', 'ALU', 'DATA_BUS', 'FLAGS']
      }
    ];

    this.simStep = (this.simStep + 1) % phases.length;
    const activePhase = phases[this.simStep];
    this.simStatusText = activePhase.label;

    // Highlight active components
    this.placedComponents.forEach(c => {
      if (c.bodyMat) {
        const isOn = activePhase.highlightTypes.includes(c.type);
        c.bodyMat.emissive.setHex(isOn ? 0xD91E2A : 0x000000);
        c.bodyMat.emissiveIntensity = isOn ? 0.55 : 0;
      }
    });

    // Spawn 3D Data Capsules along all connected wires involved in active domains
    const pulseGeo = this._getPulseGeo();
    const pulseMat = this._getPulseMat(0xFBBF24);
    if (pulseGeo && pulseMat && this.pulsesGroup) {
      this.connections.forEach(conn => {
        if (!conn.curve) return;
        if (activePhase.domains.includes(conn.domain)) {
          if (this.signalPulses.length >= 48) {
            const oldest = this.signalPulses.shift();
            if (oldest && oldest.mesh && oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
          }
          const orb = new THREE.Mesh(pulseGeo, pulseMat);
          this.pulsesGroup.add(orb);
          this.signalPulses.push({ mesh: orb, curve: conn.curve, progress: 0, speed: 1.35 });
        }
      });
    }

    if (window.byteCompanion) {
      window.byteCompanion.setSpeechText(`CPU Workshop [${activePhase.label}]`);
    }

    this.refreshInspectorPanel();
  }

  saveArchitecture() {
    const name = prompt('Enter name for your Custom CPU Architecture:', `Custom CPU #${(StorageManager.get('saved_cpus') || []).length + 1}`);
    if (!name) return;

    const payload = this.serializeConfig(name);
    const list = StorageManager.get('saved_cpus') || [];
    list.unshift(payload);
    StorageManager.set('saved_cpus', list);
    if (window.Helpers) Helpers.showToast(`Saved "${name}" to Laboratory Vault!`, 'success', 2400);
  }

  exportJSON() {
    const data = this.serializeConfig('cpu_detective_x_architecture');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cpu_architecture_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (window.Helpers) Helpers.showToast('Exported 3D CPU configuration as JSON!', 'success', 2200);
  }

  serializeConfig(title = 'Custom CPU') {
    return {
      title,
      timestamp: Date.now(),
      components: this.placedComponents.map(c => ({ uid: c.uid, type: c.type, x: c.x, z: c.z, rotY: c.rotY })),
      connections: this.connections.map(w => ({ fromUid: w.fromUid, fromPort: w.fromPort, toUid: w.toUid, toPort: w.toPort, domain: w.domain }))
    };
  }

  /**
   * Mount Workshop UI & 3D Scene
   */
  render() {
    const cont = this.container;
    if (!cont) return;

    this.initScene();

    cont.innerHTML = `
      <div class="glass-card" style="margin-bottom:1.25rem; padding:1.1rem 1.4rem;">
        <div class="card-header-flex" style="margin-bottom:0;">
          <div>
            <h3 class="gate-title">Build Your Own 3D CPU — Architecture Workshop</h3>
            <p class="gate-subtitle">Place 14 real hardware blocks on the 3D motherboard, validate & wire buses, and run live F-D-E simulation</p>
          </div>
          <div class="toolbar-group">
            <button class="btn btn-primary btn-sm" id="btn-cpu-run-cycle">Step CPU Cycle</button>
            <button class="btn btn-secondary btn-sm" id="btn-cpu-load-preset">Load Predefined CPU</button>
            <button class="btn btn-secondary btn-sm" id="btn-cpu-save-arch">Save CPU</button>
            <button class="btn btn-secondary btn-sm" id="btn-cpu-export-json">Export JSON</button>
            <button class="btn btn-secondary btn-sm" id="btn-cpu-reset-board">Reset</button>
          </div>
        </div>
      </div>

      <div class="cpu-workshop-layout">
        <!-- Left Palette Column -->
        <div class="workshop-panel-col">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:0.86rem; color:#F4F6F9;">Hardware Component Palette</strong>
            <span class="palette-badge" id="cpu-placed-count">${this.placedComponents.length} Placed</span>
          </div>
          <p style="font-size:0.74rem; color:var(--text-muted);">Click any module to place onto motherboard grid:</p>
          <div class="component-palette-grid" id="cpu-palette-list"></div>
        </div>

        <!-- Center 3D Motherboard Viewport -->
        <div class="viewport-3d-shell tall">
          <div class="hud-overlay-top">
            <div class="hud-status-badge">
              <span class="hud-dot amber"></span>
              <span id="cpu-workshop-status">${this.simStatusText}</span>
            </div>
            <div class="hud-glass-bar">
              <button class="cam-preset-btn active" data-cb-mode="select">Select / Move</button>
              <button class="cam-preset-btn" data-cb-mode="wire">Wire Ports</button>
              <button class="cam-preset-btn" data-cb-cam="top">Top Layout</button>
              <button class="cam-preset-btn" data-cb-cam="iso">Isometric</button>
            </div>
          </div>

          <div class="viewport-3d-mount" id="cpu-builder-3d-mount"></div>

          <div class="hud-overlay-bottom">
            <div class="hud-hint-pill">Click Module to Select/Move • Click Colored Spheres to Connect Ports • Right-Drag / Scroll to Navigate</div>
          </div>
        </div>

        <!-- Right Component Inspector & Port Connector -->
        <div class="workshop-panel-col workshop-inspector-col" id="cpu-inspector-panel"></div>
      </div>
    `;

    this.refreshSidePanels();

    // Attach 3D scene
    const mountEl = cont.querySelector('#cpu-builder-3d-mount');
    if (window.sceneManager && mountEl) {
      window.sceneManager.attach(mountEl, this);
    }

    // Bind Toolbar Controls
    cont.querySelector('#btn-cpu-run-cycle')?.addEventListener('click', () => this.runCustomCPUCycle());
    cont.querySelector('#btn-cpu-load-preset')?.addEventListener('click', () => this.loadPredefinedArchitecture(true));
    cont.querySelector('#btn-cpu-save-arch')?.addEventListener('click', () => this.saveArchitecture());
    cont.querySelector('#btn-cpu-export-json')?.addEventListener('click', () => this.exportJSON());
    cont.querySelector('#btn-cpu-reset-board')?.addEventListener('click', () => this.resetWorkspace(true));

    cont.querySelectorAll('[data-cb-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.interactionMode = btn.getAttribute('data-cb-mode');
        cont.querySelectorAll('[data-cb-mode]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.simStatusText = this.interactionMode === 'wire'
          ? 'Wire Mode: Click a source port sphere, then click a compatible green target port.'
          : 'Select & Move Mode: Click a module to inspect, or drag it across the motherboard grid.';
        this.refreshInspectorPanel();
      });
    });

    cont.querySelectorAll('[data-cb-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = btn.getAttribute('data-cb-cam');
        if (!window.sceneManager?.orbit) return;
        if (c === 'top') window.sceneManager.orbit.flyTo({ x: 0, y: 20, z: 0.5 }, { x: 0, y: 0, z: 0 }, 0.55);
        else window.sceneManager.orbit.flyTo({ x: 0.5, y: 12.5, z: 15.5 }, { x: 0, y: 0, z: 0.4 }, 0.55);
      });
    });
  }

  refreshSidePanels() {
    const paletteEl = document.getElementById('cpu-palette-list');
    const countEl = document.getElementById('cpu-placed-count');
    if (countEl) countEl.textContent = `${this.placedComponents.length} Placed`;

    if (paletteEl) {
      paletteEl.innerHTML = Object.values(CPU_COMPONENTS_CATALOG).map(spec => {
        const count = this.placedComponents.filter(c => c.type === spec.id).length;
        return `
          <button class="palette-comp-btn ${count > 0 ? 'placed' : ''}" data-add-comp="${spec.id}">
            <div>
              <span class="palette-comp-name">${spec.name}</span>
              <span class="palette-comp-sub">${spec.category} • ${spec.busWidth}</span>
            </div>
            <span class="palette-badge ${count > 0 ? 'active' : ''}">${count > 0 ? `×${count}` : '+ Add'}</span>
          </button>
        `;
      }).join('');

      paletteEl.querySelectorAll('[data-add-comp]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.addComponent(btn.getAttribute('data-add-comp'));
        });
      });
    }

    this.refreshInspectorPanel();
  }

  refreshInspectorPanel() {
    const statusEl = document.getElementById('cpu-workshop-status');
    if (statusEl) statusEl.textContent = this.simStatusText;

    const insp = document.getElementById('cpu-inspector-panel');
    if (!insp) return;

    const comp = this.placedComponents.find(c => c.uid === this.selectedUid);
    if (!comp) {
      insp.innerHTML = `
        <strong style="font-size:0.86rem; color:#F4F6F9;">Architecture Inspector</strong>
        <div class="spec-kv-box">
          <div class="spec-kv-row"><span>Modules Placed</span><span>${this.placedComponents.length} / 14 Types</span></div>
          <div class="spec-kv-row"><span>Bus Connections</span><span>${this.connections.length} Wires</span></div>
          <div class="spec-kv-row"><span>Status</span><span>No Unit Selected</span></div>
        </div>
        <p style="font-size:0.78rem; color:var(--text-secondary); line-height:1.5;">
          Click any 3D chip or bus rail on the motherboard to inspect its educational architecture role, rotate/reposition it, or connect I/O ports.
        </p>
      `;
      return;
    }

    const spec = CPU_COMPONENTS_CATALOG[comp.type];
    insp.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
        <div>
          <strong style="font-size:0.88rem; color:#F4F6F9;">${spec.name}</strong>
          <div style="font-size:0.7rem; color:var(--warm-amber); font-family:var(--font-mono);">${spec.category} • ${spec.busWidth}</div>
        </div>
      </div>

      <p style="font-size:0.76rem; color:var(--text-secondary); line-height:1.45;">${spec.desc}</p>

      <div style="display:flex; gap:0.4rem;">
        <button class="btn btn-secondary btn-sm" style="flex:1;" id="btn-comp-rotate">Rotate 90°</button>
        <button class="btn btn-secondary btn-sm" style="color:#EF4444;" id="btn-comp-remove">Remove</button>
      </div>

      <div style="border-top:1px solid var(--border-subtle); padding-top:0.65rem;">
        <strong style="font-size:0.76rem; color:#CBD2DC;">Connect Component Ports:</strong>
        <div class="port-chip-list">
          ${spec.ports.map(p => {
            const pRef = { uid: comp.uid, portId: p.id, domain: p.domain, dir: p.dir, label: `${spec.short}:${p.label}` };
            let cls = '';
            if (this.pendingPort) {
              if (this.pendingPort.uid === comp.uid && this.pendingPort.portId === p.id) cls = 'selected-source';
              else cls = this.validateConnection(this.pendingPort, pRef).valid ? 'valid-target' : 'invalid-target';
            }
            return `
              <button class="port-connect-btn ${cls}" data-port-connect="${p.id}">
                <span>${p.label}</span>
                <span style="opacity:0.75;">${p.dir.toUpperCase()} (${p.domain})</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="spec-kv-box" style="margin-top:auto;">
        <div class="spec-kv-row"><span>Grid X / Z</span><span>${comp.x.toFixed(1)}, ${comp.z.toFixed(1)}</span></div>
        <div class="spec-kv-row"><span>Total Bus Wires</span><span>${this.connections.length} Active</span></div>
      </div>
    `;

    insp.querySelector('#btn-comp-rotate')?.addEventListener('click', () => this.rotateSelected());
    insp.querySelector('#btn-comp-remove')?.addEventListener('click', () => this.removeSelected());
    insp.querySelectorAll('[data-port-connect]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-port-connect');
        const p = spec.ports.find(x => x.id === pid);
        if (p) {
          this.handlePortClick({
            uid: comp.uid,
            portId: p.id,
            domain: p.domain,
            dir: p.dir,
            label: `${spec.short}:${p.label}`
          });
        }
      });
    });
  }

  onPointerDown(e, sm) {
    if (e.button !== 0 || !this.componentsGroup) return;

    // 1. Check Port Sphere clicks first
    const allPortMeshes = [];
    this.placedComponents.forEach(c => Object.values(c.portMeshes).forEach(m => allPortMeshes.push(m)));
    const portHits = sm.raycast(e, allPortMeshes, false);
    if (portHits.length > 0) {
      const ref = portHits[0].object.userData?.portRef;
      if (ref) {
        if (sm.orbit) sm.orbit.enabled = false;
        this.handlePortClick(ref);
        setTimeout(() => { if (sm.orbit) sm.orbit.enabled = true; }, 50);
        return;
      }
    }

    // 2. Check Component Body click / drag
    const compHits = sm.raycast(e, this.placedComponents.map(c => c.group), true);
    if (compHits.length > 0) {
      let obj = compHits[0].object;
      while (obj && !obj.userData?.compUid && obj.parent) obj = obj.parent;
      const uid = obj?.userData?.compUid;
      if (uid) {
        this.selectComponent(uid);
        if (this.interactionMode !== 'wire') {
          this.isDraggingComp = true;
          this.dragTargetComp = this.placedComponents.find(c => c.uid === uid);
          if (sm.orbit) sm.orbit.enabled = false;
        }
      }
    }
  }

  onPointerMove(e, sm) {
    if (!this.isDraggingComp || !this.dragTargetComp || !this.motherboardPlane) return;
    const planeHits = sm.raycast(e, [this.motherboardPlane], false);
    if (planeHits.length > 0) {
      const pt = planeHits[0].point;
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.z)) return;
      // Clean grid snapping (0.5 unit precision) inside motherboard bounds
      const sx = THREE.MathUtils.clamp(Math.round(pt.x * 2) / 2, -8.5, 8.5);
      const sz = THREE.MathUtils.clamp(Math.round(pt.z * 2) / 2, -5.8, 5.8);
      if (this.dragTargetComp.x === sx && this.dragTargetComp.z === sz) return;
      this.dragTargetComp.x = sx;
      this.dragTargetComp.z = sz;
      this.dragTargetComp.group.position.set(sx, 0, sz);
      this.dragTargetComp.group.updateMatrixWorld(true);
      this._scheduleWireRebuild();
    }
  }

  onPointerUp(e, sm) {
    if (this.isDraggingComp) {
      this.isDraggingComp = false;
      this.dragTargetComp = null;
      if (this._wireRebuildPending) {
        this.rebuildAllWires();
      }
      if (sm.orbit) sm.orbit.enabled = true;
      this.refreshInspectorPanel();
    }
  }

  onUpdate(delta) {
    // Advance F-D-E signal capsules along wired splines
    for (let i = this.signalPulses.length - 1; i >= 0; i--) {
      const p = this.signalPulses[i];
      p.progress += delta * p.speed;
      if (p.progress >= 1.0 || !p.curve) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.signalPulses.splice(i, 1);
      } else {
        const pt = p.curve.getPointAt(THREE.MathUtils.clamp(p.progress, 0, 1));
        if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)) {
          p.mesh.position.copy(pt);
        }
      }
    }
  }

  get orbitConfig() {
    return {
      initialPos: { x: 0.5, y: 12.5, z: 15.5 },
      initialTarget: { x: 0, y: 0, z: 0.4 },
      minDistance: 6,
      maxDistance: 28,
      autoRotate: false
    };
  }
}

window.CPU_COMPONENTS_CATALOG = CPU_COMPONENTS_CATALOG;
window.CPUBuilder3DWorkshop = CPUBuilder3DWorkshop;
window.cpuBuilder3D = new CPUBuilder3DWorkshop('cpu-builder-view');
