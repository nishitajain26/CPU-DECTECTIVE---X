/**
 * CPU DETECTIVE X — 3D 8-Bit Arithmetic Logic Unit (ALU) Laboratory
 * Models physical 3D Input Registers (A & B), Arithmetic Core (8 Full-Adder Slices),
 * Logic Unit, 3D Multiplexer Funnel, Output Register, Status Flags LEDs,
 * and animated data-flow beams through active functional stages.
 */

class ALULab3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;

    this.rootGroup = null;
    this.ledsA = [];
    this.ledsB = [];
    this.ledsOut = [];
    this.flagDomes = {};
    this.sliceMeshes = [];

    this.arithUnitMat = null;
    this.logicUnitMat = null;
    this.shiftUnitMat = null;
    this.muxMat = null;

    this.curves = {};
    this.packets = [];
    this._packetGeo = null;
    this._packetMat = null;
  }

  _getPacketAssets() {
    if (!this._packetGeo && window.THREE) {
      this._packetGeo = new THREE.SphereGeometry(0.14, 10, 8);
      this._packetMat = new THREE.MeshBasicMaterial({ color: 0x1E2532 });
    }
    return { geo: this._packetGeo, mat: this._packetMat };
  }

  clearTimers() {
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    }
    this.packets = [];
  }

  buildScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.015);

    this.camera = new THREE.PerspectiveCamera(42, 1.5, 0.1, 140);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyIntensity: 2.0,
        rimIntensity: 1.4,
        crimsonIntensity: 0.75,
        shadowBounds: 12
      });
    }

    const pal = CSAMaterials.getPalette();
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    // Base Optical Board
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.4, 9.8), pal.boardMat);
    pcb.position.y = -0.22;
    pcb.receiveShadow = true;
    this.rootGroup.add(pcb);

    // 1. Input Registers A (left-top) and B (right-top)
    this.ledsA = this._buildRegisterRow('OPERAND REG A', -3.2, -3.3, 0xD97706);
    this.ledsB = this._buildRegisterRow('OPERAND REG B', 3.2, -3.3, 0x9CA3AF);

    // 2. Internal Compute Units (Arithmetic Core, Logic Core, Shifter Core)
    this.arithUnitMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.24, metalness: 0.72 });
    const arithBox = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, 2.0), this.arithUnitMat);
    arithBox.position.set(-3.4, 0.32, -0.5);
    arithBox.castShadow = true;
    const arithPlate = CSAMaterials.createSilkscreenPlate(['ARITHMETIC UNIT', '8-BIT RIPPLE ADDER'], 3.8, 1.4, {
      width: 320, height: 120, titleSize: 30, subSize: 18, titleColor: '#F8FAFC', subColor: '#CBD5E1'
    });
    arithPlate.position.set(-3.4, 0.67, -0.5);
    this.rootGroup.add(arithBox, arithPlate);

    // 8 Physical Carry-Slice Fins on top of Arithmetic Core
    for (let b = 0; b < 8; b++) {
      const fMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, emissive: 0x000000 });
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.35), fMat);
      fin.position.set(-4.8 + b * 0.4, 0.72, -1.15);
      this.rootGroup.add(fin);
      this.sliceMeshes.push(fMat);
    }

    this.logicUnitMat = new THREE.MeshStandardMaterial({ color: 0x64748B, roughness: 0.24, metalness: 0.72 });
    const logicBox = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 2.0), this.logicUnitMat);
    logicBox.position.set(0.7, 0.32, -0.5);
    logicBox.castShadow = true;
    const logicPlate = CSAMaterials.createSilkscreenPlate(['LOGIC UNIT', 'AND • OR • XOR • NOT'], 2.9, 1.4, {
      width: 280, height: 120, titleSize: 28, subSize: 18, titleColor: '#F8FAFC', subColor: '#E2E8F0'
    });
    logicPlate.position.set(0.7, 0.67, -0.5);
    this.rootGroup.add(logicBox, logicPlate);

    this.shiftUnitMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.22, metalness: 0.75 });
    const shiftBox = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 2.0), this.shiftUnitMat);
    shiftBox.position.set(4.3, 0.32, -0.5);
    shiftBox.castShadow = true;
    const shiftPlate = CSAMaterials.createSilkscreenPlate(['BARREL SHIFTER', 'SHL • SHR • SAR • ROL'], 2.6, 1.4, {
      width: 280, height: 120, titleSize: 26, subSize: 18, titleColor: '#1E2532', subColor: '#475569'
    });
    shiftPlate.position.set(4.3, 0.67, -0.5);
    this.rootGroup.add(shiftBox, shiftPlate);

    // 3. Central Multiplexer Selector Stage
    this.muxMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.24, metalness: 0.75 });
    const muxMesh = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 1.05), this.muxMat);
    muxMesh.position.set(0, 0.25, 1.45);
    muxMesh.castShadow = true;
    const muxPlate = CSAMaterials.createSilkscreenPlate(['ALU RESULT MULTIPLEXER (3:1 MUX SELECTOR)'], 6.5, 0.75, {
      width: 560, height: 80, titleSize: 28, titleColor: '#F8FAFC'
    });
    muxPlate.position.set(0, 0.52, 1.45);
    this.rootGroup.add(muxMesh, muxPlate);

    // 4. Output Register (bottom-left/center) & Flags Register (bottom-right)
    this.ledsOut = this._buildRegisterRow('ALU OUTPUT REG', -1.8, 3.25, 0x334155);
    this._buildFlagsBank(3.6, 3.25);

    // 5. Connect 3D Bus Copper Pipes
    const addPipe = (key, pts) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.055, 8, false), pal.copperTrace);
      this.rootGroup.add(tube);
      this.curves[key] = curve;
    };

    addPipe('a_to_arith', [[-3.2, 0.35, -2.5], [-3.4, 0.5, -1.5]]);
    addPipe('b_to_arith', [[3.2, 0.35, -2.5], [0, 0.65, -2.1], [-2.5, 0.5, -1.5]]);
    addPipe('a_to_logic', [[-3.2, 0.35, -2.5], [-0.8, 0.6, -2.1], [0.4, 0.5, -1.5]]);
    addPipe('b_to_logic', [[3.2, 0.35, -2.5], [1.2, 0.5, -1.5]]);
    addPipe('a_to_shift', [[-3.2, 0.35, -2.5], [1.5, 0.75, -2.2], [4.3, 0.5, -1.5]]);
    addPipe('arith_to_mux', [[-3.4, 0.35, 0.5], [-2.0, 0.45, 0.95]]);
    addPipe('logic_to_mux', [[0.7, 0.35, 0.5], [0.2, 0.45, 0.95]]);
    addPipe('shift_to_mux', [[4.3, 0.35, 0.5], [2.4, 0.45, 0.95]]);
    addPipe('mux_to_out', [[-0.8, 0.35, 2.0], [-1.8, 0.42, 2.5]]);
    addPipe('mux_to_flags', [[1.6, 0.35, 2.0], [3.6, 0.42, 2.5]]);
  }

  _buildRegisterRow(label, x, z, accentHex) {
    const pal = CSAMaterials.getPalette();
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.48, 1.3), pal.ceramicDark);
    box.position.y = 0.24;
    box.castShadow = true;
    g.add(box);

    const plate = CSAMaterials.createSilkscreenPlate([label], 4.0, 0.42, {
      width: 360, height: 60, titleSize: 26, titleColor: '#CBD2DC'
    });
    plate.position.set(0, 0.495, 0.36);
    g.add(plate);

    const ledMats = [];
    for (let i = 7; i >= 0; i--) {
      const px = (7 - i - 3.5) * 0.52;
      const mat = new THREE.MeshStandardMaterial({ color: 0x22262E, emissive: 0x000000 });
      const pip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat);
      pip.position.set(px, 0.52, -0.2);
      g.add(pip);
      ledMats.push({ bit: i, mat, accentHex });
    }

    this.rootGroup.add(g);
    return ledMats;
  }

  _buildFlagsBank(x, z) {
    const pal = CSAMaterials.getPalette();
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const box = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 1.3), pal.epoxyBody);
    box.position.y = 0.24;
    box.castShadow = true;
    g.add(box);

    const fNames = ['CY', 'Z', 'S', 'P', 'OV', 'AC'];
    const plate = CSAMaterials.createSilkscreenPlate(['FLAGS: CY  Z  S  P  OV  AC'], 4.0, 0.42, {
      width: 380, height: 60, titleSize: 24, titleColor: '#F59E0B'
    });
    plate.position.set(0, 0.495, 0.36);
    g.add(plate);

    fNames.forEach((fname, idx) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0x241B1E, emissive: 0x000000 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat);
      dome.position.set((idx - 2.5) * 0.64, 0.52, -0.2);
      g.add(dome);
      this.flagDomes[fname] = mat;
    });

    this.rootGroup.add(g);
  }

  updateOperation(valA, valB, res8, flags, category, bitWiseCarries = []) {
    this.buildScene();

    // Update 8-bit LED banks
    const syncBank = (leds, val) => {
      leds.forEach(l => {
        const bitOn = ((val >> l.bit) & 1) === 1;
        l.mat.color.setHex(bitOn ? l.accentHex : 0x22262E);
        l.mat.emissive.setHex(bitOn ? l.accentHex : 0x000000);
        l.mat.emissiveIntensity = bitOn ? 1.5 : 0;
      });
    };
    syncBank(this.ledsA, valA);
    syncBank(this.ledsB, valB);
    syncBank(this.ledsOut, res8);

    // Update Flag Domes
    Object.entries(this.flagDomes).forEach(([fname, mat]) => {
      const on = !!(flags && flags[fname]);
      mat.color.setHex(on ? 0x10B981 : 0xCBD5E1);
      mat.emissive.setHex(on ? 0x10B981 : 0x000000);
      mat.emissiveIntensity = on ? 1.1 : 0;
    });

    // Update Carry Ripple Slice Fins
    this.sliceMeshes.forEach((m, idx) => {
      const carryInfo = bitWiseCarries[7 - idx];
      const active = carryInfo && carryInfo.cOut;
      m.color.setHex(active ? 0x1E2532 : 0xCBD5E1);
      m.emissive.setHex(active ? 0xFFFFFF : 0x000000);
      m.emissiveIntensity = active ? 0.5 : 0;
    });

    // Highlight active ALU execution unit & launch animated signal spheres
    this.arithUnitMat.emissive.setHex(category === 'Arithmetic' ? 0x94A3B8 : 0x000000);
    this.arithUnitMat.emissiveIntensity = category === 'Arithmetic' ? 0.45 : 0;
    this.logicUnitMat.emissive.setHex(category === 'Logical' ? 0xFFFFFF : 0x000000);
    this.logicUnitMat.emissiveIntensity = category === 'Logical' ? 0.4 : 0;
    this.shiftUnitMat.emissive.setHex(category === 'Shift' ? 0xFFFFFF : 0x000000);
    this.shiftUnitMat.emissiveIntensity = category === 'Shift' ? 0.45 : 0;
    this.muxMat.emissive.setHex(0xCBD5E1);
    this.muxMat.emissiveIntensity = 0.25;

    const packetAssets = this._getPacketAssets();
    const fire = (curveKey, delay = 0) => {
      const c = this.curves[curveKey];
      if (!c || !packetAssets.geo || !packetAssets.mat || !this.rootGroup) return;
      if (this.packets.length >= 30) {
        const oldest = this.packets.shift();
        if (oldest && oldest.mesh && oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
      }
      const orb = new THREE.Mesh(packetAssets.geo, packetAssets.mat);
      orb.visible = false;
      this.rootGroup.add(orb);
      this.packets.push({ mesh: orb, curve: c, progress: -delay, speed: 2.2 });
    };

    if (category === 'Arithmetic') {
      fire('a_to_arith', 0);
      fire('b_to_arith', 0.05);
      fire('arith_to_mux', 0.35);
    } else if (category === 'Logical') {
      fire('a_to_logic', 0);
      fire('b_to_logic', 0.05);
      fire('logic_to_mux', 0.35);
    } else {
      fire('a_to_shift', 0);
      fire('shift_to_mux', 0.35);
    }
    fire('mux_to_out', 0.65);
    fire('mux_to_flags', 0.68);
  }

  mount(containerEl) {
    if (!containerEl) return;
    this.buildScene();
    if (window.sceneManager) {
      window.sceneManager.attach(containerEl, this);
    }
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
      initialPos: { x: 0.4, y: 8.6, z: 10.6 },
      initialTarget: { x: 0, y: 0.1, z: 0 },
      minDistance: 4.5,
      maxDistance: 19,
      autoRotate: false
    };
  }
}

window.ALULab3D = ALULab3D;
window.aluLab3D = new ALULab3D();
