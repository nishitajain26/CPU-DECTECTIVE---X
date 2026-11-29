/**
 * CPU DETECTIVE X — CRYSTAL ARCHITECTURE
 * 3D CPU Architecture Explorer (13 Independently Selectable Crystalline Subsystems)
 * Demonstrates separating glass strata, camera glide inspection, signal paths,
 * and live Fetch → Decode → Execute choreography inside a translucent processor.
 */

const CRYSTAL_CPU_COMPONENTS = [
  { id: 'ALU', label: 'ALU (Arithmetic Logic Unit)', cat: 'Execution Core', width: '8/16-bit', pos: [-2.4, 0.45, 1.3], size: [1.85, 0.72, 1.45], color: 0x334155,
    desc: 'Executes binary addition, subtraction, two\'s complement math, bitwise logic, and shifts; asserts status condition flags.',
    flow: 'Accumulator + Temp/GPR → ALU Execution Core → Internal Data Bus & PSW Flags.' },
  { id: 'CU', label: 'Control Unit', cat: 'Micro-Sequencer', width: 'Timing Core', pos: [0.2, 0.55, -2.0], size: [2.2, 0.85, 1.4], color: 0x64748B,
    desc: 'Decodes latched machine opcodes and asserts synchronized control strobes (RD, WR, ALE, IO/M) orchestrating T-states.',
    flow: 'Instruction Register + Master Clock → Control Unit → Control Bus Manifold.' },
  { id: 'REGISTERS', label: 'General Registers (B–L)', cat: 'Register File', width: '6 × 8-bit', pos: [2.6, 0.45, -1.6], size: [1.9, 0.72, 1.55], color: 0x94A3B8,
    desc: 'Fast on-die scratchpad register array (B, C, D, E, H, L) capable of 16-bit pairing (BC, DE, HL).',
    flow: 'Internal Data Bus ↔ General Purpose Register Bank.' },
  { id: 'ACCUMULATOR', label: 'Accumulator (Reg A)', cat: 'Primary Register', width: '8-bit', pos: [-2.4, 0.45, -1.2], size: [1.65, 0.62, 1.2], color: 0xCBD5E1,
    desc: 'Primary arithmetic accumulator supplying Operand A to ALU pipelines and latching resulting bytes.',
    flow: 'Internal Data Bus ↔ Accumulator ↔ ALU Primary Operand.' },
  { id: 'PC', label: 'Program Counter (PC)', cat: 'Sequencing', width: '16-bit', pos: [2.7, 0.45, 0.3], size: [1.7, 0.62, 1.2], color: 0x475569,
    desc: 'Maintains the 16-bit address of the next instruction byte to fetch from memory; auto-increments sequentially.',
    flow: 'PC → Memory Address Register (MAR) → External Address Bus (T1).' },
  { id: 'IR', label: 'Instruction Register (IR)', cat: 'Decode Buffer', width: '8-bit', pos: [-2.2, 0.45, -2.8], size: [1.75, 0.6, 1.15], color: 0x64748B,
    desc: 'Latches incoming instruction opcode fetched from memory so the Control Unit can decode execution micro-ops.',
    flow: 'Internal Data Bus → Instruction Register → Control Unit.' },
  { id: 'MAR', label: 'Memory Address Register', cat: 'Memory Interface', width: '16-bit', pos: [0.3, 0.45, -3.5], size: [1.95, 0.58, 1.0], color: 0x1E2532,
    desc: 'Holds the target physical memory address during RAM Read/Write bus cycles.',
    flow: 'PC / HL Register Pair → MAR → Address Bus Buffer.' },
  { id: 'MDR', label: 'Memory Data Register', cat: 'Memory Interface', width: '8-bit', pos: [2.7, 0.45, -3.4], size: [1.8, 0.58, 1.0], color: 0x94A3B8,
    desc: 'Bidirectional crystalline buffer transferring bytes between external memory and the Internal Data Bus.',
    flow: 'System Memory ↔ MDR ↔ Internal Data Bus.' },
  { id: 'DATA_BUS', label: 'Internal Data Bus', cat: 'Interconnect', width: '8-bit Spine', pos: [0.1, 0.22, 0.0], size: [6.4, 0.16, 0.34], color: 0xE2E8F0,
    desc: 'Time-multiplexed 8-bit conductive channel bridging Accumulator, GPRs, IR, MDR, and ALU.',
    flow: 'Bidirectional On-Die Silicon Interconnect Spine.' },
  { id: 'ADDR_BUS', label: 'Address Bus Buffer', cat: 'Interconnect', width: '16-bit Out', pos: [0.2, 0.22, -2.85], size: [5.6, 0.16, 0.26], color: 0xCBD5E1,
    desc: 'Unidirectional 16-bit address line driving A0–A15 pointers out toward Main Memory & I/O ports.',
    flow: 'Unidirectional Outbound Path: CPU → RAM.' },
  { id: 'CTRL_BUS', label: 'Control Bus Manifold', cat: 'Interconnect', width: 'Control Strobe', pos: [0.2, 0.22, -1.05], size: [5.4, 0.14, 0.22], color: 0x94A3B8,
    desc: 'Distributes clock phase enables, read/write strobes, interrupt requests, and latch timing.',
    flow: 'Control Unit → Subsystem Enable Terminals.' },
  { id: 'CLOCK', label: 'Quartz Clock Unit', cat: 'Timing', width: 'Crystal Osc', pos: [-4.1, 0.48, 0.0], size: [1.2, 0.68, 1.2], color: 0xF8FAFC,
    desc: 'Precision piezoelectric quartz oscillator pulsing regular square waves that synchronize every T-state.',
    flow: 'Master Clock Wave → Control Unit & Program Counter.' },
  { id: 'FLAGS', label: 'Flags Register (PSW)', cat: 'Status', width: '5 Flags', pos: [-0.2, 0.42, 2.35], size: [2.1, 0.52, 1.05], color: 0x334155,
    desc: 'Tracks ALU condition flip-flops: Sign (S), Zero (Z), Auxiliary Carry (AC), Parity (P), and Carry (CY).',
    flow: 'ALU Outcome → Flag Latches → Conditional Branch Logic.' }
];

class CPUExplorer3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;

    this.shell = null;
    this.mountEl = null;
    this.packageRoot = null;
    this.topCoverGroup = null;
    this.componentsGroup = null;
    this.pulsesGroup = null;

    this.componentEntries = {};
    this.hitTargets = [];
    this.busCurves = [];
    this.pulses = [];
    this.crystalShader = null;

    this.stage = 'exterior';
    this.isOpen = false;
    this.selectedCompId = 'ALU';
    this.fdeStageText = 'READY';
  }

  buildScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.018);

    this.camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 160);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyColor: 0xFFFFFF,
        keyIntensity: 1.5,
        rimColor: 0xCBD5E1,
        rimIntensity: 1.15,
        shadowBounds: 12
      });
    }

    const pal = CSAMaterials.getPalette();
    this.crystalShader = CSAMaterials.createCrystalShaderMaterial({
      tint: 0xF1F5F9,
      rimColor: 0xFFFFFF,
      opacity: 0.42,
      fresnelPower: 2.2
    });

    // Reflective Pearl Studio Plinth
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.5, 0.3, 64), pal.frostedQuartz);
    floor.position.y = -0.85;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.packageRoot = new THREE.Group();
    this.scene.add(this.packageRoot);

    // Ceramic Quartz Carrier + 48 Instanced Silver Perimeter Contacts
    const substrate = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, 7.6), pal.pearlCeramic);
    substrate.position.y = -0.25;
    substrate.receiveShadow = true;
    substrate.castShadow = true;
    this.packageRoot.add(substrate);

    const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.16, 0.48), pal.silverMirror, 48);
    pins.castShadow = true;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < 14; i++) {
      const px = -4.0 + i * 0.615;
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(px, -0.25, 4.02); dummy.updateMatrix(); pins.setMatrixAt(idx++, dummy.matrix);
      dummy.position.set(px, -0.25, -4.02); dummy.updateMatrix(); pins.setMatrixAt(idx++, dummy.matrix);
    }
    for (let j = 0; j < 10; j++) {
      const pz = -2.8 + j * 0.62;
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.position.set(-5.02, -0.25, pz); dummy.updateMatrix(); pins.setMatrixAt(idx++, dummy.matrix);
      dummy.position.set(5.02, -0.25, pz); dummy.updateMatrix(); pins.setMatrixAt(idx++, dummy.matrix);
    }
    this.packageRoot.add(pins);

    // Internal Silicon Bed
    const dieFloor = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 6.8), pal.iceSlate);
    dieFloor.position.y = 0.02;
    dieFloor.receiveShadow = true;
    this.packageRoot.add(dieFloor);

    const grid = new THREE.GridHelper(8.4, 24, 0x94A3B8, 0xCBD5E1);
    grid.position.y = 0.1;
    this.packageRoot.add(grid);

    // All 13 Interactive Crystalline Components
    this.componentsGroup = new THREE.Group();
    this.packageRoot.add(this.componentsGroup);

    CRYSTAL_CPU_COMPONENTS.forEach((spec) => {
      const g = new THREE.Group();
      g.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);

      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.24,
        metalness: spec.id === 'CLOCK' ? 0.15 : 0.62,
        transparent: spec.id === 'CLOCK' || spec.id === 'ACCUMULATOR',
        opacity: spec.id === 'CLOCK' ? 0.85 : 1.0,
        emissive: 0x000000,
        emissiveIntensity: 0
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]), mat);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData = { sigCompId: spec.id };
      g.add(body);

      const textLight = [0x334155, 0x475569, 0x1E2532, 0x64748B].includes(spec.color);
      const plate = CSAMaterials.createSilkscreenPlate([spec.id.replace('_', ' '), spec.width], spec.size[0] * 0.88, Math.max(0.24, spec.size[2] * 0.56), {
        width: 260, height: 110, titleSize: 28, subSize: 18,
        titleColor: textLight ? '#F8FAFC' : '#1E2532',
        subColor: textLight ? '#CBD5E1' : '#64748B'
      });
      plate.position.y = spec.size[1] / 2 + 0.02;
      g.add(plate);

      this.componentsGroup.add(g);
      this.componentEntries[spec.id] = { group: g, mat, spec, baseY: spec.pos[1] };
      this.hitTargets.push(body);
    });

    // Signal Curves Connecting Subsystems
    const addTrace = (aId, bId) => {
      const a = this.componentEntries[aId];
      const b = this.componentEntries[bId];
      if (!a || !b) return;
      const p1 = a.group.position.clone().add(new THREE.Vector3(0, 0.35, 0));
      const p2 = b.group.position.clone().add(new THREE.Vector3(0, 0.35, 0));
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mid.y += 0.42;
      this.busCurves.push({ from: aId, to: bId, curve: new THREE.CatmullRomCurve3([p1, mid, p2]) });
    };
    addTrace('CLOCK', 'CU');
    addTrace('PC', 'MAR');
    addTrace('MAR', 'MDR');
    addTrace('MDR', 'DATA_BUS');
    addTrace('DATA_BUS', 'IR');
    addTrace('IR', 'CU');
    addTrace('ACCUMULATOR', 'ALU');
    addTrace('REGISTERS', 'ALU');
    addTrace('ALU', 'FLAGS');
    addTrace('ALU', 'DATA_BUS');

    this.pulsesGroup = new THREE.Group();
    this.packageRoot.add(this.pulsesGroup);

    // Translucent Crystal Cover Heatspreader
    this.topCoverGroup = new THREE.Group();
    this.topCoverGroup.position.y = 0.68;

    this.lidMat = new THREE.MeshStandardMaterial({
      color: 0xF1F5F9,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.72
    });
    const lidBody = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.42, 7.1), this.lidMat);
    lidBody.castShadow = true;
    lidBody.userData = { isExteriorLid: true };
    this.topCoverGroup.add(lidBody);
    this.hitTargets.push(lidBody);

    const engravedPlate = CSAMaterials.createSilkscreenPlate(
      ['CPU DETECTIVE X', 'CRYSTAL ARCHITECTURE // 13 SUBSYSTEMS'],
      7.2, 3.0,
      { width: 680, height: 280, titleSize: 44, subSize: 22, titleColor: '#1E2532', subColor: '#475569' }
    );
    engravedPlate.position.y = 0.23;
    this.topCoverGroup.add(engravedPlate);

    this.packageRoot.add(this.topCoverGroup);
  }

  openWorkspace(autoEnterInterior = true) {
    this.shell = document.getElementById('signature-processor-shell');
    this.mountEl = document.getElementById('sig-proc-3d-mount');
    if (!this.shell || !this.mountEl) return;

    this.buildScene();
    this.shell.classList.add('active');
    document.body.classList.add('lab-open');

    this.isOpen = false;
    this.stage = 'exterior';
    this.topCoverGroup.position.y = 0.68;
    this.lidMat.opacity = 0.72;
    Object.values(this.componentEntries).forEach(e => {
      e.group.position.y = e.baseY - 0.25;
    });

    this.renderInspectorUI();

    if (window.sceneManager) {
      window.sceneManager.attach(this.mountEl, this);
    }

    if (autoEnterInterior) {
      setTimeout(() => this.enterMicroprocessor(), 180);
    }
  }

  closeWorkspace() {
    if (this.shell) this.shell.classList.remove('active');
    document.body.classList.remove('lab-open');
    if (window.csaAnim) window.csaAnim.cancelTag('sig-proc');
    if (window.Navigation) window.Navigation.returnToWorld();
  }

  async enterMicroprocessor() {
    if (this.stage === 'opening' || this.isOpen) return;
    this.stage = 'opening';

    const anim = window.csaAnim;
    const tag = 'sig-proc';
    if (anim) anim.cancelTag(tag);

    const statusBadge = document.getElementById('sig-stage-status');
    const setStatus = (t) => { if (statusBadge) statusBadge.textContent = t; };

    setStatus('01 / APPROACHING CRYSTAL CASING');
    if (window.sceneManager?.orbit) {
      window.sceneManager.orbit.flyTo({ x: 3.4, y: 4.8, z: 7.4 }, { x: 0, y: 0.4, z: 0 }, 0.55, tag);
    }
    anim.tween({ target: this.packageRoot.rotation, to: { y: 0.22 }, duration: 0.48, easing: 'easeInOutCubic', tag });
    await anim.wait(0.35, tag);

    setStatus('02 / SEPARATING TRANSLUCENT STRATA');
    if (window.csaAudio && !window.csaAudio.isMuted) window.csaAudio.playMechanicalAssembly();
    anim.tween({ target: this.packageRoot.rotation, to: { y: 0 }, duration: 0.6, easing: 'easeOutCubic', tag });
    anim.tween({ target: this.topCoverGroup.position, to: { y: 5.2 }, duration: 0.75, easing: 'easeOutCubic', tag });
    anim.tween({ target: this.lidMat, to: { opacity: 0.16 }, duration: 0.65, easing: 'easeOutCubic', tag });

    Object.values(this.componentEntries).forEach((entry, idx) => {
      anim.tween({
        target: entry.group.position,
        to: { y: entry.baseY + 0.42 },
        duration: 0.65,
        delay: 0.08 + idx * 0.02,
        easing: 'easeOutBack',
        tag
      });
    });

    await anim.wait(0.55, tag);
    setStatus('03 / INSIDE CRYSTAL ARCHITECTURE');
    if (window.sceneManager?.orbit) {
      await window.sceneManager.orbit.flyTo({ x: 0.4, y: 5.2, z: 7.8 }, { x: 0, y: 0.55, z: -0.4 }, 0.7, tag);
    }

    this.isOpen = true;
    this.stage = 'interior';
    setStatus('ACTIVE — SELECT ANY OF 13 MODULES');
    this.fireBusPulseWave();
    this.selectComponent(this.selectedCompId, false);
  }

  selectComponent(compId, moveCamera = true) {
    const entry = this.componentEntries[compId];
    if (!entry) return;
    this.selectedCompId = compId;

    Object.entries(this.componentEntries).forEach(([k, item]) => {
      const sel = k === compId;
      item.mat.emissive.setHex(sel ? 0xFFFFFF : 0x000000);
      item.mat.emissiveIntensity = sel ? 0.35 : 0;
    });

    if (moveCamera && this.isOpen && window.sceneManager?.orbit) {
      const p = entry.group.position;
      window.sceneManager.orbit.flyTo(
        { x: p.x + 2.6, y: p.y + 3.1, z: p.z + 4.0 },
        { x: p.x, y: p.y + 0.25, z: p.z },
        0.6,
        'sig-proc'
      );
    }

    if (window.csaAudio && !window.csaAudio.isMuted) window.csaAudio.playElectronicSignal();
    this.fireBusPulseWave();
    this.renderInspectorUI();
  }

  runFetchDecodeExecuteCycle() {
    const statusBadge = document.getElementById('sig-stage-status');
    const phases = [
      { title: 'STAGE 1/3 · FETCH (PC → MAR → MDR → IR)', focus: 'PC', units: ['PC', 'MAR', 'MDR', 'DATA_BUS', 'IR'] },
      { title: 'STAGE 2/3 · DECODE (IR → CONTROL UNIT)', focus: 'CU', units: ['IR', 'CU', 'CTRL_BUS', 'CLOCK'] },
      { title: 'STAGE 3/3 · EXECUTE (ALU + ACC + FLAGS)', focus: 'ALU', units: ['ACCUMULATOR', 'REGISTERS', 'ALU', 'FLAGS'] }
    ];

    phases.forEach((ph, idx) => {
      setTimeout(() => {
        if (this.stage !== 'interior') return;
        if (statusBadge) statusBadge.textContent = ph.title;
        Object.entries(this.componentEntries).forEach(([k, item]) => {
          const active = ph.units.includes(k);
          item.mat.emissive.setHex(active ? 0xFFFFFF : 0x000000);
          item.mat.emissiveIntensity = active ? 0.42 : 0;
        });
        this.fireBusPulseWave();
      }, idx * 750);
    });
  }

  fireBusPulseWave() {
    if (!this.pulsesGroup) return;
    if (!this._pulseGeo && window.THREE) {
      this._pulseGeo = new THREE.SphereGeometry(0.11, 10, 8);
      this._pulseMatA = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
      this._pulseMatB = new THREE.MeshBasicMaterial({ color: 0x1E2532 });
    }
    this.busCurves.forEach((entry, idx) => {
      if (!entry.curve || !this._pulseGeo) return;
      if (this.pulses.length >= 40) {
        const oldest = this.pulses.shift();
        if (oldest && oldest.mesh && oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
      }
      const orb = new THREE.Mesh(
        this._pulseGeo,
        idx % 2 === 0 ? this._pulseMatA : this._pulseMatB
      );
      orb.visible = false;
      this.pulsesGroup.add(orb);
      this.pulses.push({ mesh: orb, curve: entry.curve, progress: -idx * 0.06, speed: 1.45 });
    });
  }

  resetView() {
    if (!window.sceneManager?.orbit) return;
    window.sceneManager.orbit.flyTo({ x: 0.4, y: 5.8, z: 8.8 }, { x: 0, y: 0.5, z: -0.4 }, 0.6, 'sig-proc');
  }

  renderInspectorUI() {
    const panel = document.getElementById('sig-inspector-panel');
    if (!panel) return;
    const spec = this.componentEntries[this.selectedCompId]?.spec || CRYSTAL_CPU_COMPONENTS[0];

    panel.innerHTML = `
      <div>
        <div class="chapter-eyebrow" style="margin-bottom:0.25rem;">${spec.cat} · ${spec.width}</div>
        <h3 style="font-size:1.12rem; font-weight:700; color:#11161F; margin-bottom:0.35rem;">${spec.label}</h3>
        <p style="font-size:0.82rem; color:#475569; line-height:1.55;">${spec.desc}</p>
      </div>

      <div class="spec-kv-box">
        <div class="spec-kv-row"><span>Signal Flow</span></div>
        <div style="font-size:0.75rem; color:#1E2532; font-family:var(--font-mono); line-height:1.45;">${spec.flow}</div>
      </div>

      <div>
        <div style="font-size:0.7rem; color:#64748B; font-family:var(--font-mono); margin-bottom:0.45rem;">13 CRYSTALLINE SUBSYSTEMS</div>
        <div class="sig-component-chips">
          ${CRYSTAL_CPU_COMPONENTS.map(c => `
            <button class="sig-comp-pill ${c.id === this.selectedCompId ? 'selected' : ''}" data-sig-select="${c.id}">
              ${c.id.replace('_', ' ')}
            </button>
          `).join('')}
        </div>
      </div>

      <div style="margin-top:auto; display:flex; gap:0.45rem; flex-wrap:wrap; padding-top:0.6rem; border-top:1px solid rgba(30,37,50,0.1);">
        <button class="btn btn-primary btn-sm" style="flex:1;" id="sig-btn-fde">Run F-D-E Cycle</button>
        <button class="btn btn-secondary btn-sm" id="sig-btn-resetcam">Reset View</button>
      </div>
    `;

    panel.querySelectorAll('[data-sig-select]').forEach(btn => {
      btn.addEventListener('click', () => this.selectComponent(btn.getAttribute('data-sig-select'), true));
    });
    panel.querySelector('#sig-btn-fde')?.addEventListener('click', () => this.runFetchDecodeExecuteCycle());
    panel.querySelector('#sig-btn-resetcam')?.addEventListener('click', () => this.resetView());
  }

  onPointerDown(e, sm) {
    if (e.button !== 0 || !this.hitTargets.length) return;
    const hits = sm.raycast(e, this.hitTargets, false);
    if (hits.length > 0) {
      const ud = hits[0].object.userData;
      if (ud?.isExteriorLid && !this.isOpen) {
        this.enterMicroprocessor();
      } else if (ud?.sigCompId) {
        this.selectComponent(ud.sigCompId, true);
      }
    }
  }

  onPointerMove(e, sm) {
    if (!this.hitTargets.length || !sm.renderer) return;
    const hits = sm.raycast(e, this.hitTargets, false);
    sm.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  }

  onUpdate(delta) {
    if (this.crystalShader?.uniforms?.uTime) {
      this.crystalShader.uniforms.uTime.value += delta;
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.progress += delta * p.speed;
      if (p.progress < 0) continue;
      if (p.progress >= 1.0 || !p.curve) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.pulses.splice(i, 1);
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
      initialPos: { x: 4.5, y: 6.2, z: 11.2 },
      initialTarget: { x: 0, y: 0.2, z: 0 },
      minDistance: 2.8,
      maxDistance: 20,
      autoRotate: false
    };
  }
}

window.SIGNATURE_INTERNAL_COMPONENTS = CRYSTAL_CPU_COMPONENTS;
window.CRYSTAL_CPU_COMPONENTS = CRYSTAL_CPU_COMPONENTS;
window.CPUExplorer3D = CPUExplorer3D;
window.cpuExplorer3D = new CPUExplorer3D();
window.signatureProcessor3D = window.cpuExplorer3D;
