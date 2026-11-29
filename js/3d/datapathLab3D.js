/**
 * CPU DETECTIVE X — 3D Von Neumann CPU Datapath Visualizer
 * Replaces static SVG blocks with 10 physical 3D processor units (PC, MAR, RAM, MDR, IR,
 * CU, ACC, Reg B, ALU, FLAGS) linked by 3D Address, Data, and Control buses.
 */

class DatapathLab3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;
    this.blocks = {};
    this.buses = {};
    this.packets = [];
    this.rootGroup = null;
    this._packetGeo = null;
    this._packetMats = new Map();
  }

  _getPacketGeo() {
    if (!this._packetGeo && window.THREE) {
      this._packetGeo = new THREE.SphereGeometry(0.16, 12, 10);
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
        keyIntensity: 1.48,
        rimIntensity: 1.15,
        shadowBounds: 12
      });
    }

    const pal = CSAMaterials.getPalette();
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    // Base Optical Board
    const board = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 10.5), pal.boardMat);
    board.position.y = -0.22;
    board.receiveShadow = true;
    this.rootGroup.add(board);

    const grid = new THREE.GridHelper(15.5, 31, 0xCBD5E1, 0xDCE3EC);
    grid.position.y = -0.01;
    this.rootGroup.add(grid);

    // 10 Architectural Datapath Blocks
    const defs = {
      PC:    { label: 'PC (16-Bit)', pos: [-5.5, 0.35, -3.2], size: [2.1, 0.65, 1.4], color: 0x475569 },
      MAR:   { label: 'MAR (16-Bit)', pos: [-2.0, 0.35, -3.2], size: [2.1, 0.65, 1.4], color: 0x64748B },
      RAM:   { label: 'MAIN MEMORY', pos: [1.8, 0.45, -3.2], size: [2.7, 0.85, 1.6], color: 0x334155 },
      MDR:   { label: 'MDR (8-Bit)', pos: [5.5, 0.35, -3.2], size: [2.1, 0.65, 1.4], color: 0x94A3B8 },
      IR:    { label: 'INST REG (IR)', pos: [-5.5, 0.35, 0.5], size: [2.2, 0.65, 1.5], color: 0x64748B },
      CU:    { label: 'CONTROL UNIT', pos: [-5.5, 0.45, 3.3], size: [2.5, 0.82, 1.6], color: 0x1E2532 },
      A:     { label: 'ACCUMULATOR A', pos: [1.6, 0.35, 0.5], size: [2.2, 0.62, 1.3], color: 0xCBD5E1 },
      B:     { label: 'REGISTER B', pos: [5.2, 0.35, 0.5], size: [2.0, 0.62, 1.3], color: 0x94A3B8 },
      ALU:   { label: '8-BIT ALU', pos: [3.4, 0.42, 3.3], size: [2.6, 0.78, 1.65], color: 0x334155 },
      FLAGS: { label: 'PSW FLAGS', pos: [6.4, 0.3, 3.3], size: [1.6, 0.52, 1.2], color: 0x475569 }
    };

    Object.entries(defs).forEach(([k, d]) => {
      const g = new THREE.Group();
      g.position.set(d.pos[0], d.pos[1], d.pos[2]);

      const mat = new THREE.MeshStandardMaterial({
        color: d.color,
        roughness: 0.3,
        metalness: 0.72,
        emissive: 0x000000,
        emissiveIntensity: 0
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(d.size[0], d.size[1], d.size[2]), mat);
      box.castShadow = true;
      box.receiveShadow = true;
      g.add(box);

      const plate = CSAMaterials.createSilkscreenPlate([d.label], d.size[0] * 0.9, d.size[2] * 0.65, {
        width: 240, height: 90, titleSize: 28, titleColor: '#F4F6F9'
      });
      plate.position.y = d.size[1] / 2 + 0.015;
      g.add(plate);

      this.rootGroup.add(g);
      this.blocks[k] = { group: g, mat, pos: new THREE.Vector3(...d.pos) };
    });

    // 3 Central System Bus Rails (Address Bus, Data Bus, Control Bus)
    const makeBusRail = (zPos, colorHex, labelText) => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.28,
        metalness: 0.8,
        emissive: 0x000000,
        emissiveIntensity: 0
      });
      const rail = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.12, 0.32), mat);
      rail.position.set(0, 0.14, zPos);
      rail.castShadow = true;
      const lbl = CSAMaterials.createSilkscreenPlate([labelText], 3.4, 0.28, {
        width: 320, height: 48, titleSize: 22, titleColor: '#FFFFFF'
      });
      lbl.position.set(0, 0.21, zPos);
      this.rootGroup.add(rail, lbl);
      return { mesh: rail, mat, z: zPos };
    };

    this.buses['address-bus'] = makeBusRail(-1.6, 0xD97706, '16-BIT ADDRESS BUS');
    this.buses['data-bus'] = makeBusRail(-0.9, 0x9CA3AF, '8-BIT DATA BUS');
    this.buses['control-bus'] = makeBusRail(1.85, 0xC81E2B, 'CONTROL SIGNAL BUS');
  }

  updateFromState(state, activeComponentsSet, activeBusesSet, cyclePhase) {
    this.buildScene();

    // Update block highlights
    Object.entries(this.blocks).forEach(([key, blk]) => {
      const isOn = activeComponentsSet && activeComponentsSet.has(key);
      blk.mat.emissive.setHex(isOn ? (cyclePhase === 'FETCH' ? 0xD97706 : (cyclePhase === 'DECODE' ? 0xCBD2DC : 0xDC2638)) : 0x000000);
      blk.mat.emissiveIntensity = isOn ? 0.65 : 0;
    });

    // Update bus rail glows
    Object.entries(this.buses).forEach(([bKey, b]) => {
      const isOn = activeBusesSet && activeBusesSet.has(bKey);
      b.mat.emissive.setHex(isOn ? (bKey === 'address-bus' ? 0xF59E0B : (bKey === 'control-bus' ? 0xDC2638 : 0xCBD2DC)) : 0x000000);
      b.mat.emissiveIntensity = isOn ? 0.7 : 0;
    });

    // Spawn 3D pulse orbs between active blocks!
    if (activeComponentsSet && activeComponentsSet.size >= 2) {
      const arr = Array.from(activeComponentsSet);
      for (let i = 0; i < arr.length - 1; i++) {
        const b1 = this.blocks[arr[i]];
        const b2 = this.blocks[arr[i + 1]];
        if (b1 && b2) {
          this._spawnPacket(b1.pos, b2.pos, cyclePhase === 'FETCH' ? 0xFBBF24 : 0xEF4444);
        }
      }
    }
  }

  _spawnPacket(p1, p2, colorHex) {
    if (!this.rootGroup || !p1 || !p2 || p1.distanceTo(p2) < 0.01) return;
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    mid.y += 0.9;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(p1.x, 0.75, p1.z),
      mid,
      new THREE.Vector3(p2.x, 0.75, p2.z)
    ]);
    const geo = this._getPacketGeo();
    const mat = this._getPacketMat(colorHex);
    if (!geo || !mat) return;
    if (this.packets.length >= 30) {
      const oldest = this.packets.shift();
      if (oldest && oldest.mesh && oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
    }
    const orb = new THREE.Mesh(geo, mat);
    this.rootGroup.add(orb);
    this.packets.push({ mesh: orb, curve, progress: 0, speed: 1.75 });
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
      if (p.progress >= 1.0 || !p.curve) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.packets.splice(i, 1);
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
      initialPos: { x: 0.4, y: 9.8, z: 12.2 },
      initialTarget: { x: 0.3, y: 0.1, z: 0 },
      minDistance: 5,
      maxDistance: 24,
      autoRotate: false
    };
  }
}

window.DatapathLab3D = DatapathLab3D;
window.datapathLab3D = new DatapathLab3D();
