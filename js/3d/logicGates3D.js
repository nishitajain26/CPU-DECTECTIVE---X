/**
 * CPU DETECTIVE X — 3D Logic Gate Fabricator (Three.js Extruded Hardware Engine)
 * Builds all 7 IEEE logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR) using real
 * extruded 3D semiconductor geometry, metallic terminals, 3D toggle switches,
 * conductive trace tubes, traveling signal packets, and a live illuminated Output LED.
 */

class LogicGateFabricator3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.isBuilt = false;
    this.activeGate = 'AND';
    this.inputA = 0;
    this.inputB = 0;
    this.outputVal = 0;
    this.isFabricating = false;
    this.stageCallback = null;

    // 3D Assembly Roots
    this.workbenchGroup = null;
    this.gateAssemblyGroup = null;
    this.gateBodyMesh = null;
    this.dieCapMesh = null;
    this.xorShieldMesh = null;
    this.inverterBubble = null;
    this.pinAMesh = null;
    this.pinBMesh = null;
    this.pinYMesh = null;

    this.switchAGroup = null;
    this.switchBGroup = null;
    this.leverA = null;
    this.leverB = null;
    this.ledSwitchA = null;
    this.ledSwitchB = null;

    this.wireAMesh = null;
    this.wireBMesh = null;
    this.wireYMesh = null;
    this.curveA = null;
    this.curveB = null;
    this.curveY = null;

    this.outputLedDome = null;
    this.outputLedLight = null;
    this.outputLabelSprite = null;

    this.signalPackets = []; // traveling spheres along curves
    this.interactiveTargets = []; // clickable switches
    this.onToggleFrom3D = null;
    this._packetGeo = null;
    this._packetMats = new Map();
  }

  _getPacketGeo() {
    if (!this._packetGeo && window.THREE) {
      this._packetGeo = new THREE.SphereGeometry(0.14, 12, 10);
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
    if (window.csaAnim) window.csaAnim.cancelTag('gate-assembly');
    for (let i = this.signalPackets.length - 1; i >= 0; i--) {
      const p = this.signalPackets[i];
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    }
    this.signalPackets = [];
  }

  buildBaseScene() {
    if (this.isBuilt || !window.THREE) return;
    this.isBuilt = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE8EDF3);
    this.scene.fog = new THREE.FogExp2(0xE8EDF3, 0.016);

    this.camera = new THREE.PerspectiveCamera(42, 1.6, 0.1, 150);

    if (window.sceneManager) {
      window.sceneManager.setupStudioLighting(this.scene, {
        keyIntensity: 2.0,
        rimIntensity: 1.3,
        crimsonIntensity: 0.65,
        shadowBounds: 10
      });
    }

    const pal = CSAMaterials.getPalette();

    // Workbench Floor Plane & Optical Test Bed
    this.workbenchGroup = new THREE.Group();
    this.scene.add(this.workbenchGroup);

    const deskGeo = new THREE.BoxGeometry(15.5, 0.45, 9.2);
    const desk = new THREE.Mesh(deskGeo, pal.boardMat);
    desk.position.set(0, -0.35, 0);
    desk.receiveShadow = true;
    desk.castShadow = true;
    this.workbenchGroup.add(desk);

    // Anodized Aluminum Frame Rail around Optical Bench
    const railGeo = new THREE.BoxGeometry(15.75, 0.18, 9.45);
    const rail = new THREE.Mesh(railGeo, pal.titaniumDark);
    rail.position.set(0, -0.5, 0);
    this.workbenchGroup.add(rail);

    // Precision Grid Helper on PCB Surface
    const grid = new THREE.GridHelper(14.5, 29, 0xCBD5E1, 0xDCE3EC);
    grid.position.set(0, -0.115, 0);
    this.workbenchGroup.add(grid);

    // Build Permanent Switch A, Switch B Pedestals (Left side)
    this.switchAGroup = this._createTogglePedestal('INPUT A', -5.4, -1.25);
    this.switchBGroup = this._createTogglePedestal('INPUT B', -5.4, 1.25);
    this.workbenchGroup.add(this.switchAGroup.group);
    this.workbenchGroup.add(this.switchBGroup.group);

    this.leverA = this.switchAGroup.lever;
    this.leverB = this.switchBGroup.lever;
    this.ledSwitchA = this.switchAGroup.ledMat;
    this.ledSwitchB = this.switchBGroup.ledMat;

    // Permanent Output LED Housing (Right side)
    this._createOutputLEDPedestal(5.4, 0);

    // Dynamic Gate Assembly Holder
    this.gateAssemblyGroup = new THREE.Group();
    this.workbenchGroup.add(this.gateAssemblyGroup);

    this.interactiveTargets = [this.switchAGroup.hitBox, this.switchBGroup.hitBox];
  }

  _createTogglePedestal(label, x, z) {
    const pal = CSAMaterials.getPalette();
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    // Machined Switch Base
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 1.35), pal.ceramicDark);
    base.position.y = 0.04;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 20), pal.brushedSilver);
    collar.position.set(0, 0.22, 0);
    g.add(collar);

    // Pivoting Lever Arm
    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 0.24, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.65, 16), pal.brushedSilver);
    stem.position.y = 0.32;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), pal.crimsonCore);
    knob.position.y = 0.64;
    leverPivot.add(stem, knob);
    leverPivot.rotation.z = 0.38; // tilted left = LOW (0)
    g.add(leverPivot);

    // Switch State Status LED
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x2A303B,
      emissive: 0x000000,
      roughness: 0.2,
      metalness: 0.3
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), ledMat);
    led.position.set(0.52, 0.19, -0.4);
    g.add(led);

    // Terminal Post Facing Right
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.25, 16), pal.goldContact);
    post.rotation.z = Math.PI / 2;
    post.position.set(0.84, 0.14, 0);
    g.add(post);

    // Silkscreen Plate
    const plate = CSAMaterials.createSilkscreenPlate([label, 'TOGGLE'], 1.4, 0.5, {
      width: 256, height: 100, titleSize: 32, subSize: 18, subColor: '#9AA3B2'
    });
    plate.position.set(0, 0.19, 0.44);
    g.add(plate);

    // Invisible larger raycast hitBox for effortless clicking
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.2, 1.55),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 0.4;
    hitBox.userData = { switchId: label.includes('A') ? 'A' : 'B' };
    g.add(hitBox);

    return { group: g, lever: leverPivot, ledMat, hitBox };
  }

  _createOutputLEDPedestal(x, z) {
    const pal = CSAMaterials.getPalette();
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 1.75), pal.ceramicDark);
    base.position.y = 0.06;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.18, 28), pal.brushedSilver);
    bezel.position.y = 0.28;
    g.add(bezel);

    // Output Terminal Post (Left side of LED housing)
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.28, 16), pal.goldContact);
    post.rotation.z = Math.PI / 2;
    post.position.set(-0.96, 0.16, 0);
    g.add(post);

    // Dome LED
    const domeGeo = new THREE.SphereGeometry(0.42, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.65);
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0x331216,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.12,
      metalness: 0.1
    });
    this.outputLedDome = new THREE.Mesh(domeGeo, domeMat);
    this.outputLedDome.position.y = 0.34;
    g.add(this.outputLedDome);

    // Real point light emitted onto bench when Output = 1
    this.outputLedLight = new THREE.PointLight(0xF59E0B, 0, 7.5, 1.8);
    this.outputLedLight.position.set(0, 0.9, 0);
    g.add(this.outputLedLight);

    const plate = CSAMaterials.createSilkscreenPlate(['OUTPUT Y', 'LOGIC PROBE'], 1.6, 0.45, {
      width: 280, height: 96, titleSize: 30, subSize: 16, subColor: '#CBD2DC'
    });
    plate.position.set(0, 0.23, 0.72);
    g.add(plate);

    this.workbenchGroup.add(g);
  }

  /**
   * Procedural Extruded IEEE Shape for each Gate Type (in XZ plane after rotation)
   */
  _createGateShape(gateName) {
    const s = new THREE.Shape();

    if (gateName === 'AND' || gateName === 'NAND') {
      // Standard IEEE AND shape: flat back x=-1.2, arcs at tip +1.0
      s.moveTo(-1.25, -1.35);
      s.lineTo(0.05, -1.35);
      s.absarc(0.05, 0, 1.35, -Math.PI / 2, Math.PI / 2, false);
      s.lineTo(-1.25, 1.35);
      s.closePath();
    } else if (gateName === 'OR' || gateName === 'NOR' || gateName === 'XOR' || gateName === 'XNOR') {
      // Concave back, pointed sweeping nose
      s.moveTo(-1.15, -1.35);
      s.quadraticCurveTo(0.35, -1.25, 1.38, 0);
      s.quadraticCurveTo(0.35, 1.25, -1.15, 1.35);
      s.quadraticCurveTo(-0.52, 0, -1.15, -1.35);
    } else {
      // Crisp equilateral-ish Triangle wedge (NOT / BUFFER fallback)
      s.moveTo(-1.15, -1.25);
      s.lineTo(1.18, 0);
      s.lineTo(-1.15, 1.25);
      s.closePath();
    }

    return s;
  }

  _clearGateAssembly() {
    if (!this.gateAssemblyGroup) return;
    this.signalPackets.forEach(p => {
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    });
    this.signalPackets = [];
    while (this.gateAssemblyGroup.children.length > 0) {
      const child = this.gateAssemblyGroup.children.pop();
      CSASceneManager.disposeObject3D(child);
    }
  }

  /**
   * Fabricate a specific 3D Gate with full staged assembly animation!
   */
  async fabricateGate(gateName, inputA = 0, inputB = 0, outputVal = 0, playAnimation = true) {
    this.buildBaseScene();
    if (window.csaAnim) window.csaAnim.cancelTag('gate-assembly');
    this._clearGateAssembly();

    this.activeGate = gateName;
    this.inputA = inputA;
    this.inputB = inputB;
    this.outputVal = outputVal;

    const pal = CSAMaterials.getPalette();
    const isSingle = gateName === 'NOT';
    const hasBubble = ['NOT', 'NAND', 'NOR', 'XNOR'].includes(gateName);
    const hasXorShield = ['XOR', 'XNOR'].includes(gateName);

    // Visibility of Input B pedestal
    if (this.switchBGroup) {
      this.switchBGroup.group.visible = !isSingle;
    }

    // 1. Extrude 3D Gate Semiconductor Body
    const shape = this._createGateShape(gateName);
    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3,
      curveSegments: 28
    });
    extrudeGeo.rotateX(Math.PI / 2);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x161A22,
      roughness: 0.34,
      metalness: 0.52
    });
    this.gateBodyMesh = new THREE.Mesh(extrudeGeo, bodyMat);
    this.gateBodyMesh.position.set(0, 0.72, 0);
    this.gateBodyMesh.castShadow = true;
    this.gateBodyMesh.receiveShadow = true;
    this.gateAssemblyGroup.add(this.gateBodyMesh);

    // 2. Top Metallic Trim & Die Cap Window
    const capGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.07,
      bevelEnabled: false,
      curveSegments: 24
    });
    capGeo.rotateX(Math.PI / 2);
    capGeo.scale(0.84, 1, 0.84);
    this.dieCapMesh = new THREE.Group();
    const capMesh = new THREE.Mesh(capGeo, pal.titaniumDark);
    capMesh.position.y = 0.06;
    const gateTag = CSAMaterials.createSilkscreenPlate([gateName, isSingle ? '74LS04 INV' : 'IEEE 3D'], 1.45, 0.68, {
      width: 280, height: 140, titleSize: 44, subSize: 20, titleColor: '#F4F6F9', subColor: '#DC2638'
    });
    gateTag.position.set(-0.08, 0.09, 0);
    this.dieCapMesh.add(capMesh, gateTag);
    this.dieCapMesh.position.set(0, 0.80, 0);
    this.gateAssemblyGroup.add(this.dieCapMesh);

    // 3. XOR / XNOR Curved Back Shield Arc
    this.xorShieldMesh = null;
    if (hasXorShield) {
      const shieldCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.42, 0.35, -1.32),
        new THREE.Vector3(-1.05, 0.35, 0),
        new THREE.Vector3(-1.42, 0.35, 1.32)
      ]);
      const shieldGeo = new THREE.TubeGeometry(shieldCurve, 24, 0.14, 12, false);
      this.xorShieldMesh = new THREE.Mesh(shieldGeo, pal.brushedSilver);
      this.xorShieldMesh.castShadow = true;
      this.gateAssemblyGroup.add(this.xorShieldMesh);
    }

    // 4. Output Inverter Bubble Sphere (NOT, NAND, NOR, XNOR)
    this.inverterBubble = null;
    const tipX = (gateName === 'OR' || gateName === 'NOR' || gateName === 'XOR' || gateName === 'XNOR') ? 1.44
      : (gateName === 'NOT' ? 1.24 : 1.44);

    if (hasBubble) {
      const bubbleGroup = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), pal.brushedSilver);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 24), pal.crimsonCore);
      collar.rotation.y = Math.PI / 2;
      collar.position.x = -0.1;
      bubbleGroup.add(sphere, collar);
      bubbleGroup.position.set(tipX + 0.25, 0.36, 0);
      this.inverterBubble = bubbleGroup;
      this.gateAssemblyGroup.add(bubbleGroup);
    }

    // 5. Machined Gold Input & Output Terminal Pins
    const makePin = () => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.65, 16), pal.goldContact);
      p.rotation.z = Math.PI / 2;
      p.castShadow = true;
      return p;
    };

    const inAnchorX = hasXorShield ? -1.42 : (isSingle ? -1.25 : (['OR', 'NOR'].includes(gateName) ? -1.05 : -1.35));

    this.pinAMesh = makePin();
    this.pinAMesh.position.set(inAnchorX, 0.26, isSingle ? 0 : -0.68);
    this.gateAssemblyGroup.add(this.pinAMesh);

    if (!isSingle) {
      this.pinBMesh = makePin();
      this.pinBMesh.position.set(inAnchorX, 0.26, 0.68);
      this.gateAssemblyGroup.add(this.pinBMesh);
    } else {
      this.pinBMesh = null;
    }

    const outStartX = hasBubble ? tipX + 0.56 : tipX + 0.14;
    this.pinYMesh = makePin();
    this.pinYMesh.position.set(outStartX, 0.26, 0);
    this.gateAssemblyGroup.add(this.pinYMesh);

    // 6. 3D Conductive Copper Wires connecting Pedestals -> Gate Pins -> Output LED
    const swAPos = new THREE.Vector3(-4.56, 0.14, -1.25);
    const pinAPos = new THREE.Vector3(inAnchorX - 0.32, 0.26, isSingle ? 0 : -0.68);
    this.curveA = new THREE.CatmullRomCurve3([
      swAPos,
      new THREE.Vector3(-3.3, 0.16, -1.25),
      new THREE.Vector3(-2.4, 0.24, isSingle ? 0 : -0.68),
      pinAPos
    ]);
    this.wireAMesh = this._buildWireMesh(this.curveA, inputA);
    this.gateAssemblyGroup.add(this.wireAMesh);

    if (!isSingle) {
      const swBPos = new THREE.Vector3(-4.56, 0.14, 1.25);
      const pinBPos = new THREE.Vector3(inAnchorX - 0.32, 0.26, 0.68);
      this.curveB = new THREE.CatmullRomCurve3([
        swBPos,
        new THREE.Vector3(-3.3, 0.16, 1.25),
        new THREE.Vector3(-2.4, 0.24, 0.68),
        pinBPos
      ]);
      this.wireBMesh = this._buildWireMesh(this.curveB, inputB);
      this.gateAssemblyGroup.add(this.wireBMesh);
    } else {
      this.wireBMesh = null;
      this.curveB = null;
    }

    const ledInPos = new THREE.Vector3(4.44, 0.16, 0);
    const pinYOut = new THREE.Vector3(outStartX + 0.32, 0.26, 0);
    this.curveY = new THREE.CatmullRomCurve3([
      pinYOut,
      new THREE.Vector3(3.1, 0.22, 0),
      ledInPos
    ]);
    this.wireYMesh = this._buildWireMesh(this.curveY, outputVal);
    this.gateAssemblyGroup.add(this.wireYMesh);

    // Sync switches & LED visual immediately
    this.syncVisualStates(inputA, inputB, outputVal);

    // 7. Run Staged Fabrication Animation Choreography!
    if (playAnimation && window.csaAnim && !window.csaAnim.reducedMotion) {
      await this._runAssemblyAnimation(gateName);
    }
  }

  _buildWireMesh(curve, isHigh) {
    const geo = new THREE.TubeGeometry(curve, 28, 0.065, 10, false);
    const mat = new THREE.MeshStandardMaterial({
      color: isHigh ? 0xD97706 : 0x555E6E,
      emissive: isHigh ? 0xF59E0B : 0x000000,
      emissiveIntensity: isHigh ? 0.45 : 0,
      roughness: 0.28,
      metalness: 0.85
    });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  }

  async _runAssemblyAnimation(gateName) {
    this.isFabricating = true;
    const setStage = (msg) => {
      if (this.stageCallback) this.stageCallback(msg);
    };

    const anim = window.csaAnim;
    const tag = 'gate-assembly';

    // Prep initial off-stage offsets
    this.gateBodyMesh.position.y = 3.6;
    this.gateBodyMesh.scale.set(0.6, 0.1, 0.6);
    this.dieCapMesh.position.y = 4.6;
    this.dieCapMesh.scale.set(0.8, 0.8, 0.8);
    if (this.xorShieldMesh) this.xorShieldMesh.position.y = 3.2;
    if (this.inverterBubble) this.inverterBubble.scale.set(0.01, 0.01, 0.01);

    this.pinAMesh.position.x -= 1.2;
    if (this.pinBMesh) this.pinBMesh.position.x -= 1.2;
    this.pinYMesh.position.x += 1.2;

    if (this.wireAMesh) this.wireAMesh.scale.set(0.01, 1, 0.01);
    if (this.wireBMesh) this.wireBMesh.scale.set(0.01, 1, 0.01);
    if (this.wireYMesh) this.wireYMesh.scale.set(0.01, 1, 0.01);

    // Step 1: Smooth Camera Glide to Fabrication Bay
    setStage(`STEP 1/5: Positioning camera at ${gateName} fabrication cradle...`);
    if (window.sceneManager?.orbit) {
      window.sceneManager.orbit.flyTo({ x: 0.4, y: 6.4, z: 9.8 }, { x: 0, y: 0.3, z: 0 }, 0.45, tag);
    }

    // Step 2: Gate Semiconductor Body Descends & Forms
    setStage(`STEP 2/5: Extruding 3D ${gateName} semiconductor housing...`);
    anim.tween({ target: this.gateBodyMesh.position, to: { y: 0.72 }, duration: 0.42, easing: 'easeOutBack', tag });
    await anim.tween({ target: this.gateBodyMesh.scale, to: { x: 1, y: 1, z: 1 }, duration: 0.40, easing: 'easeOutCubic', tag });

    // Step 3: Die Cap & CMOS Package Plate Locks
    setStage(`STEP 3/5: Seating brushed aluminum die cap & silicon label...`);
    anim.tween({ target: this.dieCapMesh.position, to: { y: 0.80 }, duration: 0.32, easing: 'easeOutCubic', tag });
    anim.tween({ target: this.dieCapMesh.scale, to: { x: 1, y: 1, z: 1 }, duration: 0.30, easing: 'easeOutCubic', tag });
    if (this.xorShieldMesh) {
      anim.tween({ target: this.xorShieldMesh.position, to: { y: 0 }, duration: 0.32, easing: 'easeOutBack', tag });
    }
    await anim.wait(0.28, tag);

    // Step 4: Input & Output Gold Terminals Slide In + Bubble
    setStage(`STEP 4/5: Seating gold I/O terminal leads & inverter stage...`);
    anim.tween({ target: this.pinAMesh.position, to: { x: this.pinAMesh.position.x + 1.2 }, duration: 0.28, easing: 'easeOutBack', tag });
    if (this.pinBMesh) {
      anim.tween({ target: this.pinBMesh.position, to: { x: this.pinBMesh.position.x + 1.2 }, duration: 0.28, easing: 'easeOutBack', tag });
    }
    anim.tween({ target: this.pinYMesh.position, to: { x: this.pinYMesh.position.x - 1.2 }, duration: 0.28, easing: 'easeOutBack', tag });
    if (this.inverterBubble) {
      anim.tween({ target: this.inverterBubble.scale, to: { x: 1, y: 1, z: 1 }, duration: 0.32, easing: 'easeOutBack', tag });
    }
    await anim.wait(0.28, tag);

    // Step 5: Conductive Copper Wires Connect & Light Up
    setStage(`STEP 5/5: Routing 3D conductive traces & initializing output probe...`);
    if (this.wireAMesh) anim.tween({ target: this.wireAMesh.scale, to: { x: 1, y: 1, z: 1 }, duration: 0.34, easing: 'easeOutCubic', tag });
    if (this.wireBMesh) anim.tween({ target: this.wireBMesh.scale, to: { x: 1, y: 1, z: 1 }, duration: 0.34, easing: 'easeOutCubic', tag });
    if (this.wireYMesh) await anim.tween({ target: this.wireYMesh.scale, to: { x: 1, y: 1, z: 1 }, duration: 0.36, easing: 'easeOutCubic', tag });

    this.isFabricating = false;
    setStage(`${gateName} GATE FABRICATED — READY (CLICK 3D SWITCHES OR CONTROLS)`);
  }

  /**
   * Synchronize physical levers, wire colors, and Output LED
   */
  syncVisualStates(inputA, inputB, outputVal) {
    this.inputA = inputA;
    this.inputB = inputB;
    this.outputVal = outputVal;

    // 1. Lever tilts
    if (this.leverA) {
      if (window.csaAnim) {
        window.csaAnim.tween({ target: this.leverA.rotation, to: { z: inputA ? -0.38 : 0.38 }, duration: 0.18, easing: 'easeOutBack', tag: 'gate-signal' });
      } else {
        this.leverA.rotation.z = inputA ? -0.38 : 0.38;
      }
    }
    if (this.leverB) {
      if (window.csaAnim) {
        window.csaAnim.tween({ target: this.leverB.rotation, to: { z: inputB ? -0.38 : 0.38 }, duration: 0.18, easing: 'easeOutBack', tag: 'gate-signal' });
      } else {
        this.leverB.rotation.z = inputB ? -0.38 : 0.38;
      }
    }

    // 2. Switch indicator LEDs
    if (this.ledSwitchA) {
      this.ledSwitchA.color.setHex(inputA ? 0x10B981 : 0x94A3B8);
      this.ledSwitchA.emissive.setHex(inputA ? 0x10B981 : 0x000000);
      this.ledSwitchA.emissiveIntensity = inputA ? 0.85 : 0;
    }
    if (this.ledSwitchB) {
      this.ledSwitchB.color.setHex(inputB ? 0x10B981 : 0x94A3B8);
      this.ledSwitchB.emissive.setHex(inputB ? 0x10B981 : 0x000000);
      this.ledSwitchB.emissiveIntensity = inputB ? 0.85 : 0;
    }

    // 3. Wire emissive intensity
    const setWire = (mesh, high) => {
      if (!mesh || !mesh.material) return;
      mesh.material.color.setHex(high ? 0x1E2532 : 0x94A3B8);
      mesh.material.emissive.setHex(high ? 0xCBD5E1 : 0x000000);
      mesh.material.emissiveIntensity = high ? 0.45 : 0;
    };
    setWire(this.wireAMesh, inputA === 1);
    setWire(this.wireBMesh, inputB === 1);
    setWire(this.wireYMesh, outputVal === 1);

    // 4. Physical Output LED Illumination + Workbench Light
    if (this.outputLedDome && this.outputLedDome.material) {
      this.outputLedDome.material.color.setHex(outputVal ? 0x10B981 : 0xCBD5E1);
      this.outputLedDome.material.emissive.setHex(outputVal ? 0x10B981 : 0x000000);
      this.outputLedDome.material.emissiveIntensity = outputVal ? 1.4 : 0;
    }
    if (this.outputLedLight) {
      this.outputLedLight.color.setHex(outputVal ? 0xFFFFFF : 0xCBD5E1);
      this.outputLedLight.intensity = outputVal ? 1.8 : 0;
    }
  }

  /**
   * Spawn physical 3D glowing signal spheres traveling along wires
   */
  fireSignalPulse(whichInput, inputA, inputB, outputVal) {
    this.syncVisualStates(inputA, inputB, outputVal);

    const spawnOnCurve = (curve, isHigh, delay = 0, onReach = null) => {
      if (!curve || !this.gateAssemblyGroup) return;
      const geo = this._getPacketGeo();
      const mat = this._getPacketMat(isHigh ? 0xFBBF24 : 0x9CA3AF);
      if (!geo || !mat) return;
      if (this.signalPackets.length >= 24) {
        const oldest = this.signalPackets.shift();
        if (oldest && oldest.mesh && oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.gateAssemblyGroup.add(mesh);
      this.signalPackets.push({ mesh, curve, progress: -delay, speed: 2.3, onReach });
    };

    const activeCurve = whichInput === 'B' && this.curveB ? this.curveB : this.curveA;
    const isHighIn = whichInput === 'B' ? (inputB === 1) : (inputA === 1);
    spawnOnCurve(activeCurve, isHighIn, 0, () => {
      // Output pulse triggers once input arrives at the gate core!
      if (this.curveY) {
        spawnOnCurve(this.curveY, outputVal === 1, 0);
      }
    });
  }

  setCameraPreset(preset) {
    if (!window.sceneManager?.orbit) return;
    if (preset === 'iso') {
      window.sceneManager.orbit.flyTo({ x: 0.4, y: 6.4, z: 9.8 }, { x: 0, y: 0.3, z: 0 }, 0.55);
    } else if (preset === 'top') {
      window.sceneManager.orbit.flyTo({ x: 0, y: 11.2, z: 0.6 }, { x: 0, y: 0, z: 0 }, 0.55);
    } else if (preset === 'close') {
      window.sceneManager.orbit.flyTo({ x: 2.2, y: 3.1, z: 4.5 }, { x: 0, y: 0.4, z: 0 }, 0.55);
    }
  }

  mount(containerEl) {
    if (!containerEl) return;
    this.buildBaseScene();
    if (window.sceneManager) {
      window.sceneManager.attach(containerEl, this);
    }
  }

  onPointerDown(e, sm) {
    if (!this.interactiveTargets.length) return;
    const hits = sm.raycast(e, this.interactiveTargets, false);
    if (hits.length > 0) {
      const switchId = hits[0].object.userData?.switchId;
      if (switchId && typeof this.onToggleFrom3D === 'function') {
        this.onToggleFrom3D(switchId);
      }
    }
  }

  onPointerMove(e, sm) {
    if (!this.interactiveTargets.length || !sm.renderer) return;
    const hits = sm.raycast(e, this.interactiveTargets, false);
    sm.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  }

  onUpdate(delta) {
    // Advance traveling 3D signal spheres along wire splines
    for (let i = this.signalPackets.length - 1; i >= 0; i--) {
      const p = this.signalPackets[i];
      p.progress += delta * p.speed;
      if (p.progress < 0) continue;
      if (p.progress >= 1.0 || !p.curve) {
        if (p.onReach) p.onReach();
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.signalPackets.splice(i, 1);
      } else {
        p.mesh.visible = true;
        const pos = p.curve.getPointAt(THREE.MathUtils.clamp(p.progress, 0, 1));
        if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z)) {
          p.mesh.position.copy(pos);
        }
      }
    }
  }

  get orbitConfig() {
    return {
      initialPos: { x: 0.4, y: 6.4, z: 9.8 },
      initialTarget: { x: 0, y: 0.3, z: 0 },
      minDistance: 4.0,
      maxDistance: 18,
      autoRotate: false
    };
  }
}

window.LogicGateFabricator3D = LogicGateFabricator3D;
window.logicGate3D = new LogicGateFabricator3D();
