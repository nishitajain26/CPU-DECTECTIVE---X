/**
 * CPU DETECTIVE X — 3D Intel 8085 Microprocessor Laboratory
 * Authentic 40-Pin DIP Semiconductor Package mounted in ZIF Socket on Lab PCB.
 * Clicking the chip zooms camera smoothly & triggers an Exploded-View opening,
 * revealing 11 distinguishable internal silicon components & animating Fetch-Decode-Execute
 * data flow synchronized with real 8085 instruction execution.
 */

const OPCODE_HEX_MAP = {
  'MVI A': '3E', 'MVI B': '06', 'MVI C': '0E', 'MVI D': '16', 'MVI E': '1E', 'MVI H': '26', 'MVI L': '2E',
  'MOV A,B': '78', 'MOV A,C': '79', 'MOV B,A': '47', 'MOV B,C': '41', 'MOV C,A': '4F',
  'ADD B': '80', 'ADD C': '81', 'ADD D': '82', 'ADD E': '83', 'ADD M': '86',
  'SUB B': '90', 'SUB C': '91', 'SUB M': '96',
  'INR A': '3C', 'INR B': '04', 'INR C': '0C', 'DCR A': '3D', 'DCR B': '05', 'DCR C': '0D',
  'LDA': '3A', 'STA': '32', 'LXI H': '21', 'LXI B': '01', 'JMP': 'C3', 'JNZ': 'C2', 'JZ': 'CA',
  'CMP B': 'B8', 'CMP C': 'B9', 'XRA A': 'AF', 'CMA': '2F', 'ADI': 'C6', 'SUI': 'D6', 'HLT': '76', 'NOP': '00'
};

const INTERNAL_8085_UNITS = {
  ALU:       { name: 'Arithmetic Logic Unit (ALU)', role: 'Performs 8-bit arithmetic (+, −, INR, DCR) and logical ops; drives Flag flip-flops.', pos: [-2.1, 0.25, -0.8], size: [1.5, 0.35, 1.1], color: 0x334155 },
  ACC:       { name: 'Accumulator (Reg A)', role: 'Primary 8-bit arithmetic register feeding ALU input A and receiving computation results.', pos: [-2.1, 0.25, 0.7], size: [1.4, 0.35, 0.9], color: 0xCBD5E1 },
  FLAGS:     { name: 'Condition Flags (S,Z,AC,P,CY)', role: '5 hardware status flip-flops reflecting Sign, Zero, Aux-Carry, Parity, and Carry results.', pos: [-0.45, 0.25, 0.85], size: [1.3, 0.3, 0.65], color: 0x475569 },
  REG_ARRAY: { name: 'Register Array (B,C,D,E,H,L)', role: 'Six 8-bit general-purpose registers (pairs BC, DE, HL) addressable via multiplexer.', pos: [1.35, 0.25, -0.85], size: [1.7, 0.4, 1.15], color: 0x94A3B8 },
  PC:        { name: 'Program Counter (16-Bit PC)', role: '16-bit pointer holding next instruction fetch address; increments automatically per byte.', pos: [2.75, 0.25, -0.85], size: [0.85, 0.38, 1.15], color: 0x64748B },
  SP:        { name: 'Stack Pointer (16-Bit SP)', role: '16-bit pointer tracking top of LIFO stack in external RAM during CALL/RET/PUSH/POP.', pos: [2.75, 0.25, 0.75], size: [0.85, 0.38, 1.0], color: 0x334155 },
  IR:        { name: 'Instruction Register (IR)', role: '8-bit latch holding the fetched machine opcode byte while Decoder generates micro-ops.', pos: [-0.45, 0.25, -0.85], size: [1.25, 0.35, 0.9], color: 0x64748B },
  DECODER:   { name: 'Instruction Decoder', role: 'Translates 8-bit IR opcode into timing & micro-control sequences for Timing & Control.', pos: [0.0, 0.25, 0.0], size: [1.25, 0.32, 0.55], color: 0x1E2532 },
  TIMING:    { name: 'Timing & Control Unit', role: 'Coordinates clock (X1/X2), ALE, RD, WR, S0/S1 and IO/M control signals.', pos: [1.35, 0.25, 0.85], size: [1.45, 0.38, 0.9], color: 0x94A3B8 },
  ADDR_BUF:  { name: 'Address / AD0–AD7 Buffers', role: 'Drives high-order A8–A15 and time-multiplexed AD0–AD7 external pins out to system bus.', pos: [3.45, 0.22, 0.0], size: [0.5, 0.28, 2.3], color: 0xCBD5E1 },
  INT_BUS:   { name: 'Internal 8-Bit Data Bus', role: 'Bi-directional on-die 8-bit silicon rail linking ALU, ACC, IR, Register File & I/O buffers.', pos: [0.1, 0.2, 0.0], size: [5.4, 0.12, 0.26], color: 0xE2E8F0 }
};

class Processor8085Lab3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;
    this.isExploded = false;

    this.chipGroup = null;
    this.lidGroup = null;
    this.internalMeshes = {};
    this.flagLEDs = {};
    this.flagColors = { S: 0x64748B, Z: 0x10B981, AC: 0xFFFFFF, P: 0xCBD5E1, CY: 0x1E2532 };
    this.dataPackets = [];

    this.selectedUnitKey = null;
    this.hitTargets = [];
    this.onUnitSelected = null;
    this.onExplodeToggled = null;
    this._animTimers = [];
    this._packetGeo = null;
    this._packetMats = new Map();
  }

  _getPacketGeo() {
    if (!this._packetGeo && window.THREE) {
      this._packetGeo = new THREE.SphereGeometry(0.11, 10, 8);
    }
    return this._packetGeo;
  }

  _getPacketMat(colorHex) {
    if (!this._packetMats.has(colorHex) && window.THREE) {
      this._packetMats.set(colorHex, new THREE.MeshBasicMaterial({ color: colorHex }));
    }
    return this._packetMats.get(colorHex);
  }

  clearTimers() {
    this._animTimers.forEach((id) => clearTimeout(id));
    this._animTimers = [];
    for (let i = this.dataPackets.length - 1; i >= 0; i--) {
      const p = this.dataPackets[i];
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    }
    this.dataPackets = [];
  }

  buildScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.015);

    this.camera = new THREE.PerspectiveCamera(40, 1.5, 0.1, 140);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyIntensity: 2.1,
        rimIntensity: 1.4,
        crimsonIntensity: 0.75,
        shadowBounds: 10
      });
    }

    const pal = CSAMaterials.getPalette();

    // 1. Lab Motherboard & 40-Pin ZIF Socket Cradle
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.42, 7.6), pal.boardMat);
    pcb.position.y = -0.35;
    pcb.receiveShadow = true;
    pcb.castShadow = true;
    this.scene.add(pcb);

    const socketBase = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.28, 3.6), pal.titaniumDark);
    socketBase.position.y = -0.05;
    socketBase.receiveShadow = true;
    this.scene.add(socketBase);

    const pcbText = CSAMaterials.createSilkscreenPlate(['INTEL 8085AH ZIF TEST SOCKET', 'CLK 3.07MHz • VCC +5V • 64KB ADDR SPACE'], 7.6, 0.75, {
      width: 600, height: 84, titleSize: 28, subSize: 16, titleColor: '#CBD2DC', subColor: '#D97706'
    });
    pcbText.position.set(0, -0.125, 2.75);
    this.scene.add(pcbText);

    // 2. 8085 40-Pin DIP Package Group
    this.chipGroup = new THREE.Group();
    this.scene.add(this.chipGroup);

    // Bottom DIP Ceramic Carrier Floor
    const dipBottom = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 2.95), pal.epoxyBody);
    dipBottom.position.y = 0.12;
    dipBottom.castShadow = true;
    dipBottom.receiveShadow = true;
    this.chipGroup.add(dipBottom);

    // Exact 40 Bent Gull-Wing Metallic DIP Pins (20 Front Pins 1-20, 20 Back Pins 40-21)
    const pinVGeo = new THREE.BoxGeometry(0.11, 0.34, 0.08);
    const pinHGeo = new THREE.BoxGeometry(0.11, 0.08, 0.22);
    const pinsMesh = new THREE.InstancedMesh(pinVGeo, pal.brushedSilver, 40);
    const shoulderMesh = new THREE.InstancedMesh(pinHGeo, pal.brushedSilver, 40);
    pinsMesh.castShadow = true;

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < 20; i++) {
      const px = -3.72 + i * 0.3915;
      // Side A (Pins 1..20, +Z edge)
      dummy.position.set(px, 0.06, 1.56);
      dummy.updateMatrix();
      pinsMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(px, 0.20, 1.48);
      dummy.updateMatrix();
      shoulderMesh.setMatrixAt(idx++, dummy.matrix);

      // Side B (Pins 40..21, -Z edge)
      dummy.position.set(px, 0.06, -1.56);
      dummy.updateMatrix();
      pinsMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(px, 0.20, -1.48);
      dummy.updateMatrix();
      shoulderMesh.setMatrixAt(idx++, dummy.matrix);
    }
    this.chipGroup.add(pinsMesh, shoulderMesh);

    const pinBanks = [
      { key: 'PINS_1_11', name: 'Pins 1–11 (X1/X2, RESET OUT, SOD/SID, TRAP–INTR)', role: 'Crystal Clock inputs (6.14 MHz), Reset & serial I/O lines, plus 5 hardware interrupts (TRAP highest priority).', x: -1.75, z: 1.56, w: 4.1 },
      { key: 'PINS_12_20', name: 'Pins 12–20 (Multiplexed AD0–AD7 & VSS Ground)', role: 'Dual-function low Address/Data bus: carries A0–A7 during T1 (latched by ALE) and bidirectional D0–D7 during T2–T4; Pin 20 is GND.', x: 1.95, z: 1.56, w: 3.5 },
      { key: 'PINS_21_29', name: 'Pins 21–29 (High Address Bus A8–A15 & S0)', role: 'Unidirectional upper 8 bits (A8–A15) forming the 16-bit memory address alongside AD0–AD7; Pin 29 (S0) indicates machine status.', x: -1.75, z: -1.56, w: 3.7 },
      { key: 'PINS_30_40', name: 'Pins 30–40 (ALE, WR̄, RD̄, IO/M̄, HOLD, CLK OUT, VCC)', role: 'Control strobe pins (Address Latch Enable, active-low Read/Write, DMA HOLD/HLDA) plus +5V Power Supply on Pin 40.', x: 1.95, z: -1.56, w: 4.1 }
    ];
    this.pinBankSpecs = {};
    pinBanks.forEach(pb => {
      this.pinBankSpecs[pb.key] = { name: pb.name, role: pb.role };
      const hitBar = new THREE.Mesh(
        new THREE.BoxGeometry(pb.w, 0.45, 0.65),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBar.position.set(pb.x, 0.14, pb.z);
      hitBar.userData = { pinBankKey: pb.key };
      this.chipGroup.add(hitBar);
      this.hitTargets.push(hitBar);
    });

    // Pin Labels Strip along PCB edges (Pin 1, AD0-AD7, A8-A15, RD/WR/ALE, VCC/GND)
    const pinLabelF = CSAMaterials.createSilkscreenPlate(['1 X1  2 X2  3 RST  4 SOD  5 SID  |  AD0 – AD7 (PINS 12–19)  |  20 VSS'], 8.0, 0.45, {
      width: 800, height: 64, titleSize: 22, titleColor: '#A6AEBB'
    });
    pinLabelF.position.set(0, -0.125, 1.98);
    const pinLabelB = CSAMaterials.createSilkscreenPlate(['40 VCC  39 HOLD  38 HLDA  37 CLK  30 ALE  31 WR  32 RD  |  A8 – A15 (PINS 21–28)'], 8.0, 0.45, {
      width: 800, height: 64, titleSize: 22, titleColor: '#A6AEBB'
    });
    pinLabelB.position.set(0, -0.125, -1.98);
    this.scene.add(pinLabelF, pinLabelB);

    // 3. Recessed Silicon Die Floor inside the Package
    const dieFloor = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.08, 2.55), pal.siliconDie);
    dieFloor.position.y = 0.24;
    this.chipGroup.add(dieFloor);

    // 4. All 11 Distinguishable Internal Architectural Components!
    Object.entries(INTERNAL_8085_UNITS).forEach(([key, spec]) => {
      const unitGroup = new THREE.Group();
      unitGroup.position.set(spec.pos[0], spec.pos[1] + 0.08, spec.pos[2]);

      const uMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.28,
        metalness: 0.72,
        emissive: 0x000000,
        emissiveIntensity: 0
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]), uMat);
      box.castShadow = true;
      box.userData = { unitKey: key };
      unitGroup.add(box);

      const capPlate = CSAMaterials.createSilkscreenPlate([key.replace('_', ' ')], spec.size[0] * 0.92, spec.size[2] * 0.7, {
        width: 220, height: 90, titleSize: 30, titleColor: '#FFFFFF'
      });
      capPlate.position.y = spec.size[1] / 2 + 0.015;
      unitGroup.add(capPlate);

      this.chipGroup.add(unitGroup);
      this.internalMeshes[key] = { group: unitGroup, box, mat: uMat, spec };
      this.hitTargets.push(box);

      // Add 5 physical Flag LEDs on FLAGS block
      if (key === 'FLAGS') {
        ['S', 'Z', 'AC', 'P', 'CY'].forEach((fname, fi) => {
          const ledMat = new THREE.MeshStandardMaterial({ color: 0x22262E, emissive: 0x000000, roughness: 0.2 });
          const led = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), ledMat);
          led.position.set(-0.44 + fi * 0.22, spec.size[1] / 2 + 0.04, 0.22);
          unitGroup.add(led);
          this.flagLEDs[fname] = ledMat;
        });
      }
    });

    // 5. Removable / Exploding DIP Ceramic Lid
    this.lidGroup = new THREE.Group();
    this.lidGroup.position.y = 0.56;

    const lidMat = new THREE.MeshStandardMaterial({
      color: 0xF1F5F9,
      roughness: 0.16,
      metalness: 0.22,
      transparent: true,
      opacity: 0.86
    });
    const lidBody = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.44, 2.95), lidMat);
    lidBody.castShadow = true;
    lidBody.userData = { isChipLid: true };
    this.lidGroup.add(lidBody);
    this.lidMat = lidMat;
    this.hitTargets.push(lidBody);

    // Pin 1 U-Notch & Metallic Etching on Lid Top
    const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.46, 16), pal.titaniumDark);
    notch.position.set(-4.08, 0.01, 0);
    this.lidGroup.add(notch);

    const lidText = CSAMaterials.createSilkscreenPlate(['INTEL 8085AH // 40-PIN DIP', 'CLICK PACKAGE TO EXPLODE DIE CORE'], 6.6, 1.85, {
      width: 640, height: 180, titleSize: 42, subSize: 22, titleColor: '#E5E7EB', subColor: '#DC2638'
    });
    lidText.position.y = 0.23;
    this.lidGroup.add(lidText);

    this.chipGroup.add(this.lidGroup);
  }

  /**
   * Smooth Exploded-View Open/Close Choreography
   */
  toggleExplode(forceState = null) {
    this.buildScene();
    const targetOpen = forceState !== null ? forceState : !this.isExploded;
    this.isExploded = targetOpen;

    const anim = window.csaAnim;
    const tag = '8085-explode';
    if (anim) anim.cancelTag(tag);

    if (targetOpen) {
      if (window.sceneManager?.orbit) {
        window.sceneManager.orbit.flyTo({ x: 0.3, y: 6.4, z: 7.4 }, { x: 0, y: 0.65, z: 0 }, 0.6, tag);
      }
      if (anim) {
        anim.tween({ target: this.lidGroup.position, to: { y: 3.15 }, duration: 0.65, easing: 'easeOutCubic', tag });
        anim.tween({ target: this.lidMat, to: { opacity: 0.28 }, duration: 0.55, easing: 'easeOutCubic', tag });
        // Slightly lift internal modules symmetrically
        Object.values(this.internalMeshes).forEach((u, idx) => {
          const baseY = u.spec.pos[1] + 0.08;
          anim.tween({ target: u.group.position, to: { y: baseY + 0.22 }, duration: 0.55, delay: idx * 0.02, easing: 'easeOutBack', tag });
        });
      }
    } else {
      if (window.sceneManager?.orbit) {
        window.sceneManager.orbit.flyTo({ x: 3.6, y: 4.8, z: 8.6 }, { x: 0, y: 0.2, z: 0 }, 0.6, tag);
      }
      if (anim) {
        anim.tween({ target: this.lidGroup.position, to: { y: 0.56 }, duration: 0.55, easing: 'easeInOutCubic', tag });
        anim.tween({ target: this.lidMat, to: { opacity: 1.0 }, duration: 0.45, easing: 'easeInOutCubic', tag });
        Object.values(this.internalMeshes).forEach((u) => {
          anim.tween({ target: u.group.position, to: { y: u.spec.pos[1] + 0.08 }, duration: 0.45, easing: 'easeOutCubic', tag });
        });
      }
    }

    if (typeof this.onExplodeToggled === 'function') {
      this.onExplodeToggled(this.isExploded);
    }
  }

  /**
   * Animate internal Fetch -> Decode -> Execute data paths inside 8085 die!
   */
  animateInstructionStep(trace, flags) {
    this.buildScene();
    if (!this.isExploded) {
      this.toggleExplode(true);
    }

    // Update physical 5 Flag LEDs
    if (flags) {
      Object.entries(this.flagLEDs).forEach(([k, mat]) => {
        const set = !!flags[k];
        mat.color.setHex(set ? this.flagColors[k] : 0x22262E);
        mat.emissive.setHex(set ? this.flagColors[k] : 0x000000);
        mat.emissiveIntensity = set ? 1.8 : 0;
      });
    }

    // Determine active execution units from mnemonic
    const mn = trace?.instruction?.mnemonic || 'NOP';
    const execUnits = ['ALU', 'ACC', 'FLAGS'];
    if (['LDA', 'STA', 'LHLD', 'SHLD', 'LXI'].includes(mn)) execUnits.push('ADDR_BUF', 'REG_ARRAY');
    else if (['MOV', 'MVI', 'ADD', 'SUB', 'INR', 'DCR', 'CMP'].includes(mn)) execUnits.push('REG_ARRAY');
    else if (['JMP', 'JZ', 'JNZ', 'JC', 'JNC'].includes(mn)) execUnits.push('PC');

    // Pulse sequence: Fetch (PC -> ADDR -> IR) -> Decode (IR -> DECODER -> TIMING) -> Execute (EXEC UNITS)
    this.clearTimers();
    this._resetUnitEmissive();
    this._spawnBusPacket('PC', 'IR', 0xF59E0B, 0);
    this._spawnBusPacket('IR', 'DECODER', 0xCBD2DC, 0.18);
    this._spawnBusPacket('DECODER', 'TIMING', 0xF59E0B, 0.32);

    this._highlightUnits(['PC', 'ADDR_BUF', 'IR'], 0xF59E0B);
    this._animTimers.push(setTimeout(() => {
      this._resetUnitEmissive();
      this._highlightUnits(['IR', 'DECODER', 'TIMING'], 0xCBD2DC);
    }, 280));
    this._animTimers.push(setTimeout(() => {
      this._resetUnitEmissive();
      this._highlightUnits(execUnits, 0xCBD5E1);
      this._spawnBusPacket('REG_ARRAY', 'ALU', 0x1E2532, 0);
      this._spawnBusPacket('ALU', 'ACC', 0xFFFFFF, 0.14);
      this._spawnBusPacket('ALU', 'FLAGS', 0x10B981, 0.22);
    }, 560));
  }

  _resetUnitEmissive() {
    Object.values(this.internalMeshes).forEach(u => {
      if (u.mat) {
        u.mat.emissive.setHex(0x000000);
        u.mat.emissiveIntensity = 0;
      }
    });
  }

  _highlightUnits(keys, colorHex) {
    keys.forEach(k => {
      const u = this.internalMeshes[k];
      if (u && u.mat) {
        u.mat.emissive.setHex(colorHex);
        u.mat.emissiveIntensity = 0.72;
      }
    });
  }

  _spawnBusPacket(fromKey, toKey, colorHex, delay = 0) {
    const u1 = this.internalMeshes[fromKey];
    const u2 = this.internalMeshes[toKey];
    if (!u1 || !u2 || !this.chipGroup) return;

    const p1 = u1.group.position.clone().add(new THREE.Vector3(0, 0.3, 0));
    const p2 = u2.group.position.clone().add(new THREE.Vector3(0, 0.3, 0));
    if (p1.distanceTo(p2) < 0.01) return;
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    mid.y += 0.35;

    const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
    const geo = this._getPacketGeo();
    const mat = this._getPacketMat(colorHex);
    if (!geo || !mat) return;
    if (this.dataPackets.length >= 36) {
      const oldest = this.dataPackets.shift();
      if (oldest && oldest.mesh && oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    this.chipGroup.add(mesh);
    this.dataPackets.push({ mesh, curve, progress: -delay, speed: 2.0 });
  }

  /**
   * Build crisp Opcode string & Diff helper for the 3D Lab HUD
   */
  static getInstructionTelemetry(trace) {
    if (!trace) return null;
    const raw = (trace.instruction.rawText || '').trim().replace(/\s+/g, ' ');
    const mn = trace.instruction.mnemonic;
    const ops = trace.instruction.operands || [];
    const lookupKey = ops.length >= 2 && (mn === 'MOV' || mn === 'MVI') ? `${mn} ${ops[0]}${mn === 'MOV' ? ',' + ops[1] : ''}` : (ops.length >= 1 ? `${mn} ${ops[0]}` : mn);
    const baseHex = OPCODE_HEX_MAP[lookupKey] || OPCODE_HEX_MAP[mn] || '00';
    let fullOpcode = baseHex + 'H';
    if (trace.instruction.byteSize === 2) {
      fullOpcode = `${baseHex} ${Helpers.toHex8(trace.instruction.resolvedData)}H`;
    } else if (trace.instruction.byteSize === 3) {
      const lo = Helpers.toHex8(trace.instruction.resolvedAddress & 0xFF);
      const hi = Helpers.toHex8((trace.instruction.resolvedAddress >> 8) & 0xFF);
      fullOpcode = `${baseHex} ${lo} ${hi}H`;
    }

    const regDiffs = [];
    ['A', 'B', 'C', 'D', 'E', 'H', 'L'].forEach(r => {
      const b = trace.regBefore[r];
      const a = trace.regAfter[r];
      regDiffs.push({ reg: r, before: Helpers.toHex8(b), after: Helpers.toHex8(a), changed: b !== a });
    });

    const flagDiffs = ['S', 'Z', 'AC', 'P', 'CY'].map(f => ({
      flag: f,
      before: trace.flagsBefore[f],
      after: trace.flagsAfter[f],
      changed: trace.flagsBefore[f] !== trace.flagsAfter[f]
    }));

    return {
      raw,
      mnemonic: mn,
      opcode: fullOpcode,
      byteSize: trace.instruction.byteSize || 1,
      cycles: trace.cycles,
      tStates: trace.tStates,
      regDiffs,
      flagDiffs,
      memOps: trace.memoryOps || [],
      explanation: trace.explanation
    };
  }

  mount(containerEl) {
    if (!containerEl) return;
    this.buildScene();
    if (window.sceneManager) {
      window.sceneManager.attach(containerEl, this);
    }
  }

  onPointerDown(e, sm) {
    if (e.button !== 0 || !this.hitTargets.length) return;
    const hits = sm.raycast(e, this.hitTargets, false);
    if (hits.length > 0) {
      const obj = hits[0].object;
      if (obj.userData?.isChipLid) {
        this.toggleExplode();
      } else if (obj.userData?.pinBankKey) {
        const key = obj.userData.pinBankKey;
        this._resetUnitEmissive();
        if (typeof this.onUnitSelected === 'function') {
          this.onUnitSelected(key, this.pinBankSpecs[key]);
        }
      } else if (obj.userData?.unitKey) {
        const key = obj.userData.unitKey;
        this.selectedUnitKey = key;
        this._resetUnitEmissive();
        this._highlightUnits([key], 0xF59E0B);
        if (typeof this.onUnitSelected === 'function') {
          this.onUnitSelected(key, INTERNAL_8085_UNITS[key]);
        }
      }
    }
  }

  onPointerMove(e, sm) {
    if (!this.hitTargets.length || !sm.renderer) return;
    const hits = sm.raycast(e, this.hitTargets, false);
    sm.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  }

  onUpdate(delta) {
    for (let i = this.dataPackets.length - 1; i >= 0; i--) {
      const p = this.dataPackets[i];
      p.progress += delta * p.speed;
      if (p.progress < 0) continue;
      if (p.progress >= 1.0 || !p.curve) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.dataPackets.splice(i, 1);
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
      initialPos: { x: 3.6, y: 4.8, z: 8.6 },
      initialTarget: { x: 0, y: 0.2, z: 0 },
      minDistance: 4.0,
      maxDistance: 16,
      autoRotate: false
    };
  }
}

window.INTERNAL_8085_UNITS = INTERNAL_8085_UNITS;
window.Processor8085Lab3D = Processor8085Lab3D;
window.processor8085_3D = new Processor8085Lab3D();
