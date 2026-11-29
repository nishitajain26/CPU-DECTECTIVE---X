/**
 * CPU DETECTIVE X — Reference Studio Workstation Model (IMG_2016.mp4 / Henry Heffernan 1:1 Style)
 * Soft pale-periwinkle shadow catcher + radial AO, slate-charcoal desk with 3-drawer left pedestal,
 * bright retro off-white horizontal PC chassis under CRT monitor, full ANSI keyboard & mouse,
 * crisp paper stacks + pen, sloped magazine file holders, white mug, sculpted leaf plant,
 * and pillowy rounded terracotta swivel chair.
 */

class ComputerWorkstation {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'ComputerWorkstationRoot';
    this.scene.add(this.root);

    this.interactiveMeshes = [];
    this.screenAnchor = null;
    this.screenWidth = 1.28;
    this.screenHeight = 0.96;
    this.keyboardInstanced = null;
    this.keyboardKeysMeta = [];
    this.activeKeyIndices = new Map();

    this.materials = {};
    this.hddLedMat = null;
    this.monitorLedMat = null;
    this.powerLedMat = null;
    this.systemPowered = true;

    this._buildTextures();
    this._buildMaterials();
    this._buildStudioFloorShadow();
    this._buildDeskStructure();
    this._buildHorizontalPCAndMonitor();
    this._buildKeyboardAndMouse();
    this._buildDeskProps();
    this._buildOfficeChair();
  }

  _roundedRectShape(w, h, r) {
    const hw = w / 2;
    const hh = h / 2;
    const rad = Math.min(r, hw * 0.45, hh * 0.45);
    const s = new THREE.Shape();
    s.moveTo(-hw + rad, -hh);
    s.lineTo(hw - rad, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
    s.lineTo(hw, hh - rad);
    s.quadraticCurveTo(hw, hh, hw - rad, hh);
    s.lineTo(-hw + rad, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
    s.lineTo(-hw, -hh + rad);
    s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
    return s;
  }

  _buildTextures() {
    // Soft radial ambient occlusion contact shadow directly under desk & chair
    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = 512;
    aoCanvas.height = 512;
    const ctx = aoCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(256, 256, 26, 256, 256, 248);
    grad.addColorStop(0.0, 'rgba(42, 52, 82, 0.26)');
    grad.addColorStop(0.58, 'rgba(42, 52, 82, 0.10)');
    grad.addColorStop(1.0, 'rgba(42, 52, 82, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    this.aoTex = new THREE.CanvasTexture(aoCanvas);
  }

  _buildMaterials() {
    const M = THREE.MeshStandardMaterial;
    this.materials = {
      creamPlastic: new M({ color: 0xe6dfd2, roughness: 0.58, metalness: 0.02 }),
      creamDark: new M({ color: 0xd2cbbd, roughness: 0.62, metalness: 0.04 }),
      creamRear: new M({ color: 0xb6afa1, roughness: 0.68, metalness: 0.05 }),
      deskTop: new M({ color: 0x484d57, roughness: 0.78, metalness: 0.06 }),
      deskBody: new M({ color: 0x3b4049, roughness: 0.80, metalness: 0.07 }),
      steelDark: new M({ color: 0x2c3038, roughness: 0.48, metalness: 0.45 }),
      chromeMetal: new M({ color: 0xb0b7c2, roughness: 0.28, metalness: 0.76 }),
      screenFrame: new M({ color: 0x22262b, roughness: 0.50, metalness: 0.10 }),
      screenBacking: new M({ color: 0x10282a, roughness: 0.30, metalness: 0.08 }),
      keyIvory: new M({ color: 0xede7db, roughness: 0.55, metalness: 0.02 }),
      paperWhite: new M({ color: 0xf2f2ef, roughness: 0.85, metalness: 0.01 }),
      mugCeramic: new M({ color: 0xf4f4f2, roughness: 0.30, metalness: 0.03 }),
      coffeeDark: new M({ color: 0x26160d, roughness: 0.18, metalness: 0.04 }),
      binderDark: new M({ color: 0x3e424c, roughness: 0.72, metalness: 0.05 }),
      chairFabric: new M({ color: 0xc96b4d, roughness: 0.80, metalness: 0.02 }),
      potClay: new M({ color: 0xb46244, roughness: 0.78, metalness: 0.02 }),
      plantSoil: new M({ color: 0x2f2117, roughness: 0.94 }),
      leafGreen: new M({ color: 0x438a4b, roughness: 0.60, metalness: 0.02, side: THREE.DoubleSide }),
      leafBright: new M({ color: 0x5ca461, roughness: 0.56, metalness: 0.02, side: THREE.DoubleSide })
    };

    this.monitorLedMat = new M({
      color: 0x72df94,
      emissive: 0x52c876,
      emissiveIntensity: 1.1,
      roughness: 0.3
    });

    this.powerLedMat = new M({
      color: 0x72df94,
      emissive: 0x52c876,
      emissiveIntensity: 1.1,
      roughness: 0.3
    });

    this.hddLedMat = new M({
      color: 0xe9a64c,
      emissive: 0xd88e2e,
      emissiveIntensity: 0.28,
      roughness: 0.3
    });
  }

  _registerInteractive(mesh, actionId, label) {
    mesh.userData.interactiveAction = actionId;
    mesh.userData.interactiveLabel = label;
    this.interactiveMeshes.push(mesh);
  }

  _buildStudioFloorShadow() {
    // Seamless invisible shadow receiver fading into CSS pale periwinkle background
    const floorShadowMat = new THREE.ShadowMaterial({ color: 0x1e2848, opacity: 0.19 });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), floorShadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.045;
    shadowPlane.receiveShadow = true;
    this.root.add(shadowPlane);

    const aoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 4.4),
      new THREE.MeshBasicMaterial({ map: this.aoTex, transparent: true, depthWrite: false })
    );
    aoPlane.rotation.x = -Math.PI / 2;
    aoPlane.position.set(0.24, -1.042, 0.24);
    this.root.add(aoPlane);
  }

  _buildDeskStructure() {
    const desk = new THREE.Group();
    desk.name = 'WorkstationDesk';

    // Desktop surface (y = 0 top)
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.075, 1.58), this.materials.deskTop);
    top.position.set(0, -0.0375, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    desk.add(top);

    // Left 3-drawer cabinet pedestal (matches reference left drawer block in 00:07)
    const drawerCab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.66, 1.40), this.materials.deskBody);
    drawerCab.position.set(-1.22, -0.40, 0.0);
    drawerCab.castShadow = true;
    drawerCab.receiveShadow = true;
    desk.add(drawerCab);

    [-0.18, -0.40, -0.62].forEach((dy) => {
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.19, 0.028), this.materials.deskTop);
      face.position.set(-1.22, dy, 0.704);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.022), this.materials.chromeMetal);
      handle.position.set(-1.22, dy + 0.032, 0.724);
      desk.add(face, handle);
    });

    // Under-desk modesty panel & frame
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.34, 0.04), this.materials.deskBody);
    backPanel.position.set(0.36, -0.25, -0.67);
    backPanel.castShadow = true;
    desk.add(backPanel);

    // Four clean slate legs reaching floor y = -1.04
    const legGeo = new THREE.BoxGeometry(0.062, 0.98, 0.062);
    [
      [-1.58, -0.55, -0.69],
      [-1.58, -0.55, 0.69],
      [1.58, -0.55, -0.69],
      [1.58, -0.55, 0.69]
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, this.materials.steelDark);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      desk.add(leg);
    });

    this.root.add(desk);
  }

  _buildHorizontalPCAndMonitor() {
    // 1. Slim Horizontal Retro Off-White Desktop Computer Case centered under CRT Monitor (00:11)
    const pcGroup = new THREE.Group();
    pcGroup.position.set(0, 0, -0.14);
    pcGroup.name = 'DesktopPCChassis';

    const pcBody = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 0.98), this.materials.creamDark);
    pcBody.position.y = 0.12;
    pcBody.castShadow = true;
    pcBody.receiveShadow = true;
    this._registerInteractive(pcBody, 'focus-monitor', 'Focus CDX Workstation');
    pcGroup.add(pcBody);

    const pcBezel = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.21, 0.036), this.materials.creamPlastic);
    pcBezel.position.set(0, 0.12, 0.495);
    this._registerInteractive(pcBezel, 'focus-monitor', 'Focus CDX Workstation');
    pcGroup.add(pcBezel);

    // Optical CD bay + slim 3.5" floppy drive slot
    const cdBayOutline = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.064, 0.015), this.materials.creamRear);
    cdBayOutline.position.set(-0.38, 0.15, 0.51);
    const cdTrayLine = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.012, 0.016), this.materials.steelDark);
    cdTrayLine.position.set(-0.38, 0.15, 0.515);
    pcGroup.add(cdBayOutline, cdTrayLine);

    const floppySlot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.016), this.materials.steelDark);
    floppySlot.position.set(0.02, 0.15, 0.512);
    const floppyEject = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.018), this.materials.creamDark);
    floppyEject.position.set(0.16, 0.15, 0.514);
    pcGroup.add(floppySlot, floppyEject);

    // Subtle front intake louvers + Power button + status LEDs
    for (let i = 0; i < 8; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.068, 0.014), this.materials.creamRear);
      vent.position.set(-0.54 + i * 0.032, 0.065, 0.511);
      pcGroup.add(vent);
    }

    const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.02), this.materials.creamDark);
    pwrBtn.position.set(0.45, 0.095, 0.513);
    this._registerInteractive(pwrBtn, 'tower-power', 'Toggle Computer Power');
    pcGroup.add(pwrBtn);

    const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), this.powerLedMat);
    pwrLed.position.set(0.51, 0.095, 0.516);
    const hddLed = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), this.hddLedMat);
    hddLed.position.set(0.545, 0.095, 0.516);
    pcGroup.add(pwrLed, hddLed);

    this.root.add(pcGroup);

    // 2. Classic 1990s Retro Off-White CRT Monitor stacked cleanly on Horizontal PC Case
    this.monitorGroup = new THREE.Group();
    this.monitorGroup.position.set(0, 0.24, -0.09);
    this.monitorGroup.name = 'CRTMonitor';

    const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.56), this.materials.creamDark);
    standBase.position.y = 0.015;
    standBase.castShadow = true;
    standBase.receiveShadow = true;
    this.monitorGroup.add(standBase);

    const standNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.065, 20), this.materials.creamDark);
    standNeck.position.y = 0.05;
    this.monitorGroup.add(standNeck);

    // CRT Head (centered compactly above swivel stand)
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0);

    const screenW = this.screenWidth; // 1.28
    const screenH = this.screenHeight; // 0.96
    const frontZ = 0.26;
    const bezelDepth = 0.16;

    // 4-part crisp light cream CRT bezel framing 4:3 aperture
    const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.105, bezelDepth), this.materials.creamPlastic);
    bezelTop.position.set(0, screenH / 2 + 0.0525, frontZ - bezelDepth / 2);

    const bezelBottom = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.14, bezelDepth), this.materials.creamPlastic);
    bezelBottom.position.set(0, -(screenH / 2 + 0.07), frontZ - bezelDepth / 2);

    const bezelLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, screenH, bezelDepth), this.materials.creamPlastic);
    bezelLeft.position.set(-(screenW / 2 + 0.055), 0, frontZ - bezelDepth / 2);

    const bezelRight = new THREE.Mesh(new THREE.BoxGeometry(0.11, screenH, bezelDepth), this.materials.creamPlastic);
    bezelRight.position.set(screenW / 2 + 0.055, 0, frontZ - bezelDepth / 2);

    [bezelTop, bezelBottom, bezelLeft, bezelRight].forEach((b) => {
      b.castShadow = true;
      b.receiveShadow = true;
      head.add(b);
      this._registerInteractive(b, 'focus-monitor', 'Enter CDX OS Monitor');
    });

    // Thin recessed dark inner CRT trim ring right around screen aperture
    const rimVert = new THREE.BoxGeometry(0.018, screenH + 0.02, 0.025);
    const rimHorz = new THREE.BoxGeometry(screenW + 0.02, 0.018, 0.025);
    const rT = new THREE.Mesh(rimHorz, this.materials.screenFrame);
    rT.position.set(0, screenH / 2 + 0.005, frontZ - 0.008);
    const rB = new THREE.Mesh(rimHorz, this.materials.screenFrame);
    rB.position.set(0, -(screenH / 2 + 0.005), frontZ - 0.008);
    const rL = new THREE.Mesh(rimVert, this.materials.screenFrame);
    rL.position.set(-(screenW / 2 + 0.005), 0, frontZ - 0.008);
    const rR = new THREE.Mesh(rimVert, this.materials.screenFrame);
    rR.position.set(screenW / 2 + 0.005, 0, frontZ - 0.008);
    head.add(rT, rB, rL, rR);

    // Recessed screen backing plane synced to CSS3DObject
    this.screenAnchor = new THREE.Mesh(
      new THREE.PlaneGeometry(screenW, screenH),
      this.materials.screenBacking
    );
    this.screenAnchor.position.set(0, 0, frontZ - 0.014);
    this._registerInteractive(this.screenAnchor, 'focus-monitor', 'Enter CDX OS');
    head.add(this.screenAnchor);

    // CRT housing body & tapered rear CRT neck
    const cabinetMid = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.12, 0.36), this.materials.creamDark);
    cabinetMid.position.set(0, -0.015, -0.08);
    cabinetMid.castShadow = true;
    cabinetMid.receiveShadow = true;
    this._registerInteractive(cabinetMid, 'focus-monitor', 'Enter CDX OS');
    head.add(cabinetMid);

    const cabinetRear = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.34), this.materials.creamRear);
    cabinetRear.position.set(0, -0.03, -0.40);
    cabinetRear.castShadow = true;
    head.add(cabinetRear);

    // Subtle bottom-left CRT manufacturer badge tag + right indicator LED
    const badgeTag = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.03, 0.012), this.materials.paperWhite);
    badgeTag.position.set(-0.50, -(screenH / 2 + 0.072), frontZ + 0.004);
    const badgeDot = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.014), this.materials.chairFabric);
    badgeDot.position.set(-0.575, -(screenH / 2 + 0.072), frontZ + 0.006);
    head.add(badgeTag, badgeDot);

    const crtLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.012), this.monitorLedMat);
    crtLed.position.set(0.58, -(screenH / 2 + 0.072), frontZ + 0.004);
    head.add(crtLed);

    this.monitorGroup.add(head);
    this.root.add(this.monitorGroup);
  }

  _buildKeyboardAndMouse() {
    // Full-width retro mechanical keyboard centered cleanly in front of desktop PC (00:11)
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-0.10, 0.0, 0.45);
    kbGroup.name = 'MechanicalKeyboard';

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.034, 0.37), this.materials.creamDark);
    deck.position.y = 0.017;
    deck.rotation.x = 0.045;
    deck.castShadow = true;
    deck.receiveShadow = true;
    kbGroup.add(deck);

    // InstancedMesh 78 keys (main block + numpad silhouette matching 00:11)
    const mainRows = [14, 14, 13, 12, 8];
    const numRows = [3, 3, 3, 3, 2];
    const totalKeys = mainRows.reduce((a, b) => a + b, 0) + numRows.reduce((a, b) => a + b, 0);
    const keyGeo = new THREE.BoxGeometry(0.050, 0.020, 0.050);
    this.keyboardInstanced = new THREE.InstancedMesh(keyGeo, this.materials.keyIvory, totalKeys);
    this.keyboardInstanced.castShadow = true;
    this.keyboardInstanced.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const cIvory = new THREE.Color(0xede7db);
    const cMod = new THREE.Color(0xc2bbb0);
    let idx = 0;

    mainRows.forEach((count, rIdx) => {
      const zPos = -0.12 + rIdx * 0.058;
      let cursorX = -0.54;
      for (let c = 0; c < count; c++) {
        let scaleX = 1.0;
        let stepX = 0.062;
        let keyColor = cIvory;
        if (rIdx === 4 && c === 3) {
          scaleX = 4.2;
          stepX = 0.24;
          cursorX += 0.085;
        } else if (c === 0 || c === count - 1) {
          keyColor = cMod;
        }
        const baseY = 0.042 - rIdx * 0.0026;
        dummy.position.set(cursorX, baseY, zPos);
        dummy.rotation.set(0.045, 0, 0);
        dummy.scale.set(scaleX, 1, 1);
        dummy.updateMatrix();
        this.keyboardInstanced.setMatrixAt(idx, dummy.matrix);
        this.keyboardInstanced.setColorAt(idx, keyColor);
        this.keyboardKeysMeta.push({ x: cursorX, y: baseY, z: zPos, scaleX });
        cursorX += stepX;
        idx++;
      }
    });

    numRows.forEach((count, rIdx) => {
      const zPos = -0.12 + rIdx * 0.058;
      for (let c = 0; c < count; c++) {
        const kx = 0.38 + c * 0.062;
        const baseY = 0.042 - rIdx * 0.0026;
        dummy.position.set(kx, baseY, zPos);
        dummy.rotation.set(0.045, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        this.keyboardInstanced.setMatrixAt(idx, dummy.matrix);
        this.keyboardInstanced.setColorAt(idx, rIdx === 0 || c === 2 ? cMod : cIvory);
        this.keyboardKeysMeta.push({ x: kx, y: baseY, z: zPos, scaleX: 1 });
        idx++;
      }
    });

    this.keyboardInstanced.instanceMatrix.needsUpdate = true;
    if (this.keyboardInstanced.instanceColor) this.keyboardInstanced.instanceColor.needsUpdate = true;
    kbGroup.add(this.keyboardInstanced);
    this.root.add(kbGroup);

    // Classic Retro Mouse right of keyboard
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.68, 0.0, 0.46);
    mouseGroup.name = 'RetroMouse';
    this.mouseGroup = mouseGroup;

    const mouseShape = this._roundedRectShape(0.13, 0.21, 0.055);
    const mouseGeo = new THREE.ExtrudeGeometry(mouseShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4
    });
    mouseGeo.rotateX(Math.PI / 2);
    const mouseBody = new THREE.Mesh(mouseGeo, this.materials.creamPlastic);
    mouseBody.position.y = 0.048;
    mouseBody.castShadow = true;
    this._registerInteractive(mouseBody, 'focus-monitor', 'Interact with Workstation');
    mouseGroup.add(mouseBody);

    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.02, -0.10),
          new THREE.Vector3(-0.04, 0.014, -0.30),
          new THREE.Vector3(-0.20, 0.038, -0.48)
        ]),
        14,
        0.007,
        6,
        false
      ),
      this.materials.creamDark
    );
    mouseGroup.add(cord);
    this.root.add(mouseGroup);
  }

  _buildDeskProps() {
    // 1. Left Paper Stacks with crisp offset layer + pen (clearly visible in 00:07 & 00:11)
    const paperGroup = new THREE.Group();
    paperGroup.position.set(-1.12, 0, 0.10);

    const stack1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.54), this.materials.paperWhite);
    stack1.position.set(0, 0.0275, 0);
    stack1.rotation.y = 0.12;
    stack1.castShadow = true;
    stack1.receiveShadow = true;

    const stack2 = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.04, 0.48), this.materials.paperWhite);
    stack2.position.set(0.03, 0.075, -0.02);
    stack2.rotation.y = -0.08;
    stack2.castShadow = true;

    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 8), this.materials.steelDark);
    pen.rotation.z = Math.PI / 2;
    pen.rotation.y = 0.65;
    pen.position.set(0.06, 0.104, 0.04);

    paperGroup.add(stack1, stack2, pen);
    this.root.add(paperGroup);

    // 2. Right Upright Sloped-Front Magazine File Holders (matches 00:11 far-right silhouette)
    const fileProfile = new THREE.Shape();
    fileProfile.moveTo(0, 0);
    fileProfile.lineTo(0.32, 0);
    fileProfile.lineTo(0.32, 0.26);
    fileProfile.lineTo(0.06, 0.44);
    fileProfile.lineTo(0, 0.44);
    fileProfile.closePath();

    const fileGeo = new THREE.ExtrudeGeometry(fileProfile, {
      depth: 0.095,
      bevelEnabled: false
    });
    fileGeo.rotateY(-Math.PI / 2);

    [0, 1].forEach((idx) => {
      const fMesh = new THREE.Mesh(fileGeo, this.materials.binderDark);
      fMesh.position.set(1.06 + idx * 0.145, 0.0, -0.06 - idx * 0.08);
      fMesh.rotation.y = -0.18;
      fMesh.castShadow = true;
      fMesh.receiveShadow = true;
      this.root.add(fMesh);
    });

    // 3. Bright White Ceramic Coffee Mug right-front of keyboard (visible in 00:07 & 00:11)
    const mug = new THREE.Group();
    mug.position.set(0.95, 0, 0.26);
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.080, 0.18, 22), this.materials.mugCeramic);
    mugBody.position.y = 0.09;
    mugBody.castShadow = true;

    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), this.materials.coffeeDark);
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.178;

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.011, 8, 16, Math.PI), this.materials.mugCeramic);
    handle.position.set(0.082, 0.09, 0);
    handle.rotation.z = -Math.PI / 2;
    mug.add(mugBody, coffee, handle);
    this.root.add(mug);

    // 4. Back-Right Terracotta Potted Plant with sculpted arched smooth green leaves (matches 00:07)
    const plantGroup = new THREE.Group();
    plantGroup.position.set(1.36, 0, -0.46);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.115, 0.22, 20), this.materials.potClay);
    pot.position.y = 0.11;
    pot.castShadow = true;
    pot.receiveShadow = true;

    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.148, 18), this.materials.plantSoil);
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.218;
    plantGroup.add(pot, soil);

    const makeLeaf = (length, width, archY, tiltX, rotY, bright) => {
      const safeLength = Math.max(0.05, Number.isFinite(length) ? length : 0.4);
      const safeWidth = Math.max(0.02, Number.isFinite(width) ? width : 0.1);
      const geo = new THREE.PlaneGeometry(safeWidth, safeLength, 3, 8);
      geo.translate(0, safeLength / 2, 0);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const py = pos.getY(i);
        // Clamp t to [0, 1] because -length/2 + length/2 can produce -2.77e-17 -> Math.pow(neg, 1.8) === NaN
        const rawT = py / safeLength;
        const t = Number.isFinite(rawT) ? Math.max(0, Math.min(1, rawT)) : 0;
        const taper = Math.sin(t * Math.PI * 0.92 + 0.14);
        const nextX = pos.getX(i) * taper;
        const nextZ = Math.sin(t * Math.PI) * archY * 0.4 + Math.pow(t, 1.8) * archY;
        pos.setX(i, Number.isFinite(nextX) ? nextX : 0);
        pos.setY(i, Number.isFinite(py) ? Math.max(0, py) : 0);
        pos.setZ(i, Number.isFinite(nextZ) ? nextZ : 0);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const leaf = new THREE.Mesh(geo, bright ? this.materials.leafBright : this.materials.leafGreen);
      leaf.position.y = 0.20;
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = rotY;
      leaf.rotation.x = tiltX;
      leaf.castShadow = true;
      return leaf;
    };

    const leafSpecs = [
      [0.44, 0.11, 0.14, 0.24, 0.2, false],
      [0.42, 0.10, 0.13, 0.34, 1.15, true],
      [0.45, 0.11, 0.15, 0.28, 2.05, false],
      [0.40, 0.10, 0.12, 0.38, 2.95, true],
      [0.43, 0.11, 0.14, 0.30, 3.90, false],
      [0.41, 0.10, 0.12, 0.36, 4.85, true],
      [0.44, 0.10, 0.14, 0.26, 5.65, false],
      [0.34, 0.09, 0.08, 0.12, 0.75, true],
      [0.35, 0.09, 0.08, 0.14, 3.45, false]
    ];
    leafSpecs.forEach((spec) => plantGroup.add(makeLeaf(...spec)));

    this.root.add(plantGroup);
  }

  _buildOfficeChair() {
    // Smooth contoured terracotta-coral swivel chair positioned front-right facing desk (IMG_2016 00:07)
    const chair = new THREE.Group();
    chair.position.set(0.82, -1.04, 0.96);
    chair.rotation.y = -2.40;
    chair.name = 'OfficeChair';

    // 5-Spoke base & casters
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.08, 14), this.materials.steelDark);
    hub.position.y = 0.08;
    chair.add(hub);

    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.032, 0.33), this.materials.steelDark);
      spoke.position.set(Math.sin(ang) * 0.165, 0.055, Math.cos(ang) * 0.165);
      spoke.rotation.y = ang;
      spoke.castShadow = true;
      chair.add(spoke);

      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 12), this.materials.binderDark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(Math.sin(ang) * 0.31, 0.032, Math.cos(ang) * 0.31);
      chair.add(wheel);
    }

    // Center lift column
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.56, 14), this.materials.steelDark);
    stem.position.y = 0.36;
    chair.add(stem);

    // Pillowy rounded terracotta seat cushion
    const seatGeo = new THREE.ExtrudeGeometry(this._roundedRectShape(0.56, 0.52, 0.14), {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.042,
      bevelSize: 0.042,
      bevelSegments: 6
    });
    seatGeo.rotateX(Math.PI / 2);
    const seat = new THREE.Mesh(seatGeo, this.materials.chairFabric);
    seat.position.set(0, 0.69, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    chair.add(seat);

    // Spine bar & pillowy rounded backrest cushion
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.46, 0.042), this.materials.steelDark);
    spine.position.set(0, 0.88, -0.29);
    spine.rotation.x = -0.10;
    chair.add(spine);

    const backGeo = new THREE.ExtrudeGeometry(this._roundedRectShape(0.50, 0.38, 0.14), {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 6
    });
    const backrest = new THREE.Mesh(backGeo, this.materials.chairFabric);
    backrest.position.set(0, 1.12, -0.28);
    backrest.rotation.x = -0.10;
    backrest.castShadow = true;
    backrest.receiveShadow = true;
    chair.add(backrest);

    // Curved sleek armrests
    [-0.32, 0.32].forEach((ax) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, 0.67, -0.10),
        new THREE.Vector3(ax, 0.87, -0.12),
        new THREE.Vector3(ax, 0.87, 0.14),
        new THREE.Vector3(ax, 0.72, 0.16)
      ]);
      const armMesh = new THREE.Mesh(
        new THREE.TubeGeometry(armCurve, 18, 0.022, 8, false),
        this.materials.steelDark
      );
      armMesh.castShadow = true;
      chair.add(armMesh);
    });

    this.root.add(chair);
  }

  triggerKeystroke() {
    if (!this.keyboardInstanced || this.keyboardKeysMeta.length === 0) return;
    const keyIdx = Math.floor(Math.random() * this.keyboardKeysMeta.length);
    this.activeKeyIndices.set(keyIdx, 0.10);
  }

  setMouseOffset(nx, ny) {
    if (!this.mouseGroup) return;
    const sx = Number.isFinite(nx) ? nx : 0;
    const sy = Number.isFinite(ny) ? ny : 0;
    this.mouseGroup.position.x = 0.68 + Math.max(-0.08, Math.min(0.08, sx * 0.07));
    this.mouseGroup.position.z = 0.46 + Math.max(-0.06, Math.min(0.06, sy * 0.05));
  }

  setLampEnabled() {}

  setSystemPowered(powered) {
    this.systemPowered = Boolean(powered);
    this.monitorLedMat.emissiveIntensity = this.systemPowered ? 1.1 : 0.08;
    this.powerLedMat.emissiveIntensity = this.systemPowered ? 1.1 : 0.08;
  }

  getInteractiveMeshes() {
    return this.interactiveMeshes;
  }

  getScreenWorldTransform(outPos, outQuat) {
    if (!this.screenAnchor) return;
    this.screenAnchor.updateWorldMatrix(true, false);
    this.screenAnchor.getWorldPosition(outPos);
    this.screenAnchor.getWorldQuaternion(outQuat);
  }

  update(delta, elapsed) {
    if (this.hddLedMat) {
      if (this.systemPowered) {
        const pulse = Math.sin(elapsed * 13.7) * Math.cos(elapsed * 7.3);
        this.hddLedMat.emissiveIntensity = pulse > 0.35 ? 1.0 : 0.16;
      } else {
        this.hddLedMat.emissiveIntensity = 0;
      }
    }

    if (this.keyboardInstanced && this.activeKeyIndices.size > 0) {
      const dummy = new THREE.Object3D();
      for (const [idx, timer] of this.activeKeyIndices.entries()) {
        const nextTimer = timer - delta;
        const meta = this.keyboardKeysMeta[idx];
        if (!meta) continue;
        const dip = nextTimer > 0 ? (nextTimer / 0.10) * 0.011 : 0;
        dummy.position.set(meta.x, meta.y - dip, meta.z);
        dummy.rotation.set(0.045, 0, 0);
        dummy.scale.set(meta.scaleX, 1, 1);
        dummy.updateMatrix();
        this.keyboardInstanced.setMatrixAt(idx, dummy.matrix);

        if (nextTimer <= 0) {
          this.activeKeyIndices.delete(idx);
        } else {
          this.activeKeyIndices.set(idx, nextTimer);
        }
      }
      this.keyboardInstanced.instanceMatrix.needsUpdate = true;
    }
  }
}

window.ComputerWorkstation = ComputerWorkstation;
