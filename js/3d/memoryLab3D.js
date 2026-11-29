/**
 * CPU DETECTIVE X — 3D Memory Hierarchy & Cache Visualization Engine
 * Renders 6 physical hardware memory tiers (CPU Registers, L1, L2, L3, RAM, Storage)
 * with smooth exploded-view choreography and real-time Hit/Miss access probe animations.
 */

const MEMORY_TIERS_SPEC = [
  { id: 'REG', name: 'CPU Registers', latency: '0.3 ns (1 Cycle)', yFlat: 2.35, yExp: 4.5, size: [1.8, 0.28, 1.4], color: 0xF8FAFC },
  { id: 'L1',  name: 'L1 Cache (SRAM)', latency: '1 ns (1–4 Cycles)', yFlat: 1.9, yExp: 3.45, size: [2.7, 0.24, 2.0], color: 0xE2E8F0 },
  { id: 'L2',  name: 'L2 Cache (Unified)', latency: '4 ns (10–14 Cycles)', yFlat: 1.45, yExp: 2.4, size: [3.6, 0.26, 2.6], color: 0xCBD5E1 },
  { id: 'L3',  name: 'L3 Cache (Shared)', latency: '14 ns (35–45 Cycles)', yFlat: 1.0, yExp: 1.35, size: [4.6, 0.28, 3.2], color: 0x94A3B8 },
  { id: 'RAM', name: 'Main Memory (DRAM)', latency: '80 ns (~200 Cycles)', yFlat: 0.45, yExp: 0.25, size: [5.6, 0.34, 4.0], color: 0x64748B },
  { id: 'SSD', name: 'Secondary Storage (NVMe)', latency: '100 µs (DMA Transfer)', yFlat: -0.1, yExp: -0.85, size: [6.8, 0.36, 4.8], color: 0x334155 }
];

class MemoryHierarchyLab3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;
    this.isExploded = true;

    this.towerGroup = null;
    this.tiers = {}; // id -> { group, mat, spec }
    this.probeOrb = null;
    this.probeCurve = null;
    this.probeProgress = -1;
    this.probeCallback = null;
  }

  buildScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.016);

    this.camera = new THREE.PerspectiveCamera(42, 1.5, 0.1, 140);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyIntensity: 2.0,
        rimIntensity: 1.4,
        crimsonIntensity: 0.85,
        shadowBounds: 12
      });
    }

    const pal = CSAMaterials.getPalette();
    this.towerGroup = new THREE.Group();
    this.scene.add(this.towerGroup);

    // Base Optical Floor
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.22, 48), pal.epoxyBody);
    floor.position.y = -1.25;
    floor.receiveShadow = true;
    this.towerGroup.add(floor);

    // Four slender metallic corner guide columns showing vertical bus spine
    [[-2.8, -2.0], [2.8, -2.0], [-2.8, 2.0], [2.8, 2.0]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.2, 10), pal.titaniumDark);
      col.position.set(cx, 1.85, cz);
      this.towerGroup.add(col);
    });

    // Build All 6 Physical Memory Layers
    MEMORY_TIERS_SPEC.forEach((spec) => {
      const g = new THREE.Group();
      const targetY = this.isExploded ? spec.yExp : spec.yFlat;
      g.position.y = targetY;

      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.3,
        metalness: 0.72,
        emissive: 0x000000,
        emissiveIntensity: 0
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]), mat);
      box.castShadow = true;
      box.receiveShadow = true;
      g.add(box);

      // Decorative silicon wafers / DIMM fins on specific layers
      if (spec.id === 'RAM') {
        [-1.4, 0, 1.4].forEach(rx => {
          const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, 3.2), pal.titaniumDark);
          dimm.position.set(rx, spec.size[1] / 2 + 0.12, 0);
          g.add(dimm);
        });
      } else if (spec.id === 'L1') {
        // 4 Cache Way tiles
        [-0.8, 0.8].forEach(lx => {
          [-0.45, 0.45].forEach(lz => {
            const tile = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.7), pal.brushedSilver);
            tile.position.set(lx, spec.size[1] / 2 + 0.04, lz);
            g.add(tile);
          });
        });
      }

      const plate = CSAMaterials.createSilkscreenPlate([spec.name, spec.latency], spec.size[0] * 0.88, spec.size[2] * 0.42, {
        width: 360, height: 110, titleSize: 32, subSize: 20, titleColor: '#F4F6F9', subColor: '#F59E0B'
      });
      plate.position.set(0, spec.size[1] / 2 + 0.06, spec.size[2] * 0.26);
      g.add(plate);

      this.towerGroup.add(g);
      this.tiers[spec.id] = { group: g, mat, spec };
    });

    // Moving Probe Sphere
    this.probeOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xFBBF24 })
    );
    this.probeOrb.visible = false;
    this.towerGroup.add(this.probeOrb);
  }

  toggleExplode(force = null) {
    this.buildScene();
    this.isExploded = force !== null ? force : !this.isExploded;
    if (window.csaAnim) window.csaAnim.cancelTag('mem-explode');

    Object.values(this.tiers).forEach((t, i) => {
      const ty = this.isExploded ? t.spec.yExp : t.spec.yFlat;
      if (window.csaAnim) {
        window.csaAnim.tween({
          target: t.group.position,
          to: { y: ty },
          duration: 0.55,
          delay: i * 0.03,
          easing: 'easeOutBack',
          tag: 'mem-explode'
        });
      } else {
        t.group.position.y = ty;
      }
    });
  }

  /**
   * Animate Request Down Hierarchy (HIT stops at L1; MISS dives down to RAM and back up!)
   */
  animateAccess(isHit) {
    this.buildScene();
    // Reset tier highlights
    Object.values(this.tiers).forEach(t => {
      t.mat.emissive.setHex(0x000000);
      t.mat.emissiveIntensity = 0;
    });

    const regY = this.tiers.REG.group.position.y + 0.2;
    const l1Y = this.tiers.L1.group.position.y + 0.2;
    const ramY = this.tiers.RAM.group.position.y + 0.2;

    if (isHit) {
      this.probeOrb.material.color.setHex(0x10B981);
      this.probeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, regY, 0.5),
        new THREE.Vector3(-0.6, l1Y, 0.6),
        new THREE.Vector3(0, regY, 0.5)
      ]);
      this.tiers.REG.mat.emissive.setHex(0xFFFFFF);
      this.tiers.REG.mat.emissiveIntensity = 0.45;
      this.tiers.L1.mat.emissive.setHex(0x10B981);
      this.tiers.L1.mat.emissiveIntensity = 0.65;
    } else {
      this.probeOrb.material.color.setHex(0x475569);
      this.probeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, regY, 0.5),
        new THREE.Vector3(-0.7, l1Y, 0.6),
        new THREE.Vector3(0.7, ramY, 0.6),
        new THREE.Vector3(0, l1Y, 0.5),
        new THREE.Vector3(0, regY, 0.5)
      ]);
      this.tiers.L1.mat.emissive.setHex(0x64748B);
      this.tiers.L1.mat.emissiveIntensity = 0.55;
      this.tiers.L2.mat.emissive.setHex(0x94A3B8);
      this.tiers.L2.mat.emissiveIntensity = 0.35;
      this.tiers.RAM.mat.emissive.setHex(0x334155);
      this.tiers.RAM.mat.emissiveIntensity = 0.55;
    }

    this.probeProgress = 0;
    this.probeOrb.visible = true;
  }

  mount(containerEl) {
    if (!containerEl) return;
    this.buildScene();
    if (window.sceneManager) {
      window.sceneManager.attach(containerEl, this);
    }
  }

  onUpdate(delta) {
    if (this.probeProgress >= 0 && this.probeCurve) {
      this.probeProgress += delta * 1.15;
      if (this.probeProgress >= 1.0) {
        this.probeProgress = -1;
        this.probeOrb.visible = false;
      } else {
        const pt = this.probeCurve.getPointAt(THREE.MathUtils.clamp(this.probeProgress, 0, 1));
        if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)) {
          this.probeOrb.position.copy(pt);
        }
      }
    }
  }

  get orbitConfig() {
    return {
      initialPos: { x: 6.2, y: 5.0, z: 8.6 },
      initialTarget: { x: 0, y: 1.7, z: 0 },
      minDistance: 5,
      maxDistance: 18,
      autoRotate: false
    };
  }
}

window.MemoryHierarchyLab3D = MemoryHierarchyLab3D;
window.memoryLab3D = new MemoryHierarchyLab3D();
