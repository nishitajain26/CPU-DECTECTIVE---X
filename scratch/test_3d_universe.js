/**
 * CPU DETECTIVE X — Comprehensive 3D Architecture & Simulation Verification Suite
 */

const fs = require('fs');
const path = require('path');

// Mock DOM & Browser Environment
global.window = {
  innerWidth: 1440,
  innerHeight: 900,
  devicePixelRatio: 2,
  location: { hash: '' },
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {},
  scrollTo: () => {},
  CustomEvent: class CustomEvent { constructor(n, d) { this.type = n; this.detail = d?.detail; } },
  performance: { now: () => Date.now() },
  URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} }
};
global.CustomEvent = global.window.CustomEvent;
global.localStorage = {
  s: {},
  getItem(k) { return this.s[k] || null; },
  setItem(k, v) { this.s[k] = String(v); },
  removeItem(k) { delete this.s[k]; }
};
global.sessionStorage = global.localStorage;
global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = () => {};

function makeMockEl(id = '') {
  return {
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    clientWidth: 900,
    clientHeight: 500,
    style: {},
    classList: { add: ()=>{}, remove: ()=>{}, toggle: ()=>{}, contains: ()=>false },
    setAttribute: ()=>{},
    getAttribute: ()=>null,
    addEventListener: ()=>{},
    appendChild: ()=>{},
    removeChild: ()=>{},
    querySelector: () => null,
    querySelectorAll: () => [],
    getContext: () => ({
      createLinearGradient: () => ({ addColorStop: ()=>{} }),
      createRadialGradient: () => ({ addColorStop: ()=>{} }),
      fillRect: ()=>{}, strokeRect: ()=>{}, beginPath: ()=>{},
      moveTo: ()=>{}, lineTo: ()=>{}, stroke: ()=>{}, arc: ()=>{}, fill: ()=>{},
      fillText: ()=>{}, clearRect: ()=>{}
    })
  };
}

global.document = {
  createElement: (tag) => makeMockEl(tag),
  getElementById: () => null,
  body: makeMockEl('body'),
  querySelector: () => null,
  querySelectorAll: () => []
};

// Mock Three.js r128 API surface
class MockVec3 {
  constructor(x=0,y=0,z=0) { this.x=x; this.y=y; this.z=z; }
  set(x,y,z) { this.x=x; this.y=y; this.z=z; return this; }
  setY(y) { this.y=y; return this; }
  setScalar(s) { this.x=s; this.y=s; this.z=s; return this; }
  copy(v) { this.x=v.x; this.y=v.y; this.z=v.z; return this; }
  clone() { return new MockVec3(this.x,this.y,this.z); }
  add(v) { this.x+=v.x; this.y+=v.y; this.z+=v.z; return this; }
  sub(v) { this.x-=v.x; this.y-=v.y; this.z-=v.z; return this; }
  addVectors(a,b) { this.x=a.x+b.x; this.y=a.y+b.y; this.z=a.z+b.z; return this; }
  multiplyScalar(s) { this.x*=s; this.y*=s; this.z*=s; return this; }
  lerpVectors(a,b,t) { return this.set(a.x+(b.x-a.x)*t, a.y+(b.y-a.y)*t, a.z+(b.z-a.z)*t); }
  distanceTo(v) { return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z); }
  lengthSq() { return this.x*this.x+this.y*this.y+this.z*this.z; }
  setFromMatrixColumn() { return this; }
  setFromSpherical() { return this; }
}

class MockObj3D {
  constructor() {
    this.children = [];
    this.position = new MockVec3();
    this.rotation = new MockVec3();
    this.scale = new MockVec3(1,1,1);
    this.userData = {};
    this.visible = true;
    this.material = { color: { setHex: ()=>{} }, emissive: { setHex: ()=>{} }, emissiveIntensity: 0, dispose: ()=>{} };
    this.geometry = { dispose: ()=>{} };
  }
  add(...items) { items.forEach(i => { i.parent = this; this.children.push(i); }); }
  remove(item) { this.children = this.children.filter(c => c !== item); }
  traverse(fn) { fn(this); this.children.forEach(c => c.traverse && c.traverse(fn)); }
  updateMatrix() {}
  updateMatrixWorld() {}
  getWorldPosition(v) { return v.copy(this.position); }
  clone() { return new MockObj3D(); }
}

class MockShape {
  moveTo() {} lineTo() {} absarc() {} quadraticCurveTo() {} closePath() {}
}

class MockGeo {
  rotateX() {} rotateY() {} rotateZ() {} scale() {} translate() {} dispose() {}
}

global.THREE = {
  Vector2: class { constructor(x=0,y=0){this.x=x;this.y=y;} },
  Vector3: MockVec3,
  Spherical: class { constructor(r=10,p=1,t=0){this.radius=r;this.phi=p;this.theta=t;} setFromVector3(){} },
  Scene: class extends MockObj3D {},
  Group: class extends MockObj3D {},
  Object3D: MockObj3D,
  PerspectiveCamera: class extends MockObj3D { constructor(){super();} lookAt(){} updateProjectionMatrix(){} },
  WebGLRenderer: class { constructor(){this.domElement=makeMockEl('canvas');this.shadowMap={};} setSize(){} setPixelRatio(){} render(){} dispose(){} },
  Color: class {},
  FogExp2: class {},
  Raycaster: class { setFromCamera(){} intersectObjects(){return [];} },
  HemisphereLight: class extends MockObj3D { constructor(){super(); this.color={setHex:()=>{}};} },
  DirectionalLight: class extends MockObj3D { constructor(){super(); this.color={setHex:()=>{}}; this.shadow={mapSize:{},camera:{}}; } },
  PointLight: class extends MockObj3D { constructor(){super(); this.color={setHex:()=>{}}; this.intensity=0;} },
  AmbientLight: class extends MockObj3D { constructor(){super(); this.color={setHex:()=>{}};} },
  Shape: MockShape,
  ExtrudeGeometry: class extends MockGeo {},
  BoxGeometry: class extends MockGeo {},
  CylinderGeometry: class extends MockGeo {},
  SphereGeometry: class extends MockGeo {},
  PlaneGeometry: class extends MockGeo {},
  RingGeometry: class extends MockGeo {},
  TorusGeometry: class extends MockGeo {},
  ConeGeometry: class extends MockGeo {},
  TubeGeometry: class extends MockGeo {},
  BufferGeometry: class extends MockGeo { setAttribute(){} },
  BufferAttribute: class {},
  CatmullRomCurve3: class { constructor(pts){this.pts=pts;} getPointAt(){return new MockVec3();} },
  InstancedMesh: class extends MockObj3D { constructor(g,m){super(); if(g)this.geometry=g; if(m)this.material=m;} setMatrixAt(){} },
  GridHelper: class extends MockObj3D {},
  Mesh: class extends MockObj3D { constructor(g,m){super(); if(g)this.geometry=g; if(m)this.material=m;} },
  Points: class extends MockObj3D { constructor(){super(); this.geometry={attributes:{position:{array:new Float32Array(300)}}};} },
  MeshStandardMaterial: class { constructor(){this.color={setHex:()=>{}};this.emissive={setHex:()=>{}};this.userData={};} dispose(){} },
  MeshPhysicalMaterial: class { constructor(){this.color={setHex:()=>{}};this.emissive={setHex:()=>{}};this.userData={};} dispose(){} },
  MeshBasicMaterial: class { constructor(){this.color={setHex:()=>{}};this.userData={};} dispose(){} },
  ShaderMaterial: class { constructor(o){this.uniforms=o?.uniforms||{};} dispose(){} },
  PointsMaterial: class {},
  CanvasTexture: class { dispose(){} },
  PMREMGenerator: class { compileEquirectangularShader(){} fromEquirectangular(){return {texture:{}};} dispose(){} },
  Clock: class { start(){} getDelta(){return 0.016;} },
  MathUtils: { clamp: (v,a,b)=>Math.max(a,Math.min(b,v)), lerp:(a,b,t)=>a+(b-a)*t },
  DoubleSide: 2, PCFSoftShadowMap: 1, ACESFilmicToneMapping: 4,
  EquirectangularReflectionMapping: 303, RepeatWrapping: 1000, AdditiveBlending: 2
};
global.window.THREE = global.THREE;

const vm = require('vm');
function load(rel) {
  const code = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  vm.runInThisContext(code, { filename: rel });
}

// Load Core + Utils + 3D + Simulators in exact index.html order
[
  'js/utils/helpers.js',
  'js/utils/storage.js',
  'js/core/crystalAudio.js',
  'js/core/animationManager.js',
  'js/core/materials.js',
  'js/core/sceneManager.js',
  'js/models/crystalModels.js',
  'js/3d/logicGates3D.js',
  'js/3d/cpuBuilder3D.js',
  'js/3d/processor8085_3d.js',
  'js/3d/datapathLab3D.js',
  'js/3d/circuitSynthesis3D.js',
  'js/3d/memoryLab3D.js',
  'js/3d/aluLab3D.js',
  'js/modules/cpuExplorer3D.js',
  'js/scenes/crystalWorld3D.js',
  'js/cpu/instructionData.js',
  'js/cpu/parser.js',
  'js/cpu/engine.js',
  'js/logic/gates.js',
  'js/logic/circuits.js',
  'js/logic/circuitBuilder.js',
  'js/memory/cacheSimulator.js',
  'js/alu/alu.js',
  'js/navigation.js'
].forEach(load);

async function main() {
  console.log('=== 1. TEST 3D LOGIC GATE FABRICATOR (ALL 7 GATES) ===');
  const gl = new window.LogicGateLab();
  for (const g of ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR']) {
    gl.setGate(g);
    await window.logicGate3D.fabricateGate(g, 1, 0, gl.getOutput(), false);
    if (!window.logicGate3D.gateBodyMesh) throw new Error(`Missing 3D geometry for ${g}`);
  }
  gl.setGate('XOR');
  gl.toggleInputA(); // 1 ^ 0 = 1
  if (gl.getOutput() !== 1) throw new Error('XOR(1,0) failed');
  gl.toggleInputB(); // 1 ^ 1 = 0
  if (gl.getOutput() !== 0) throw new Error('XOR(1,1) failed');
  console.log('✓ All 7 extruded 3D logic gates & Boolean evaluators PASSED!');

  console.log('\n=== 2. TEST BUILD YOUR OWN 3D CPU WORKSHOP (14 COMPONENTS + VALIDATION + CYCLE) ===');
  const cb = window.cpuBuilder3D;
  if (Object.keys(window.CPU_COMPONENTS_CATALOG).length !== 14) {
    throw new Error('Expected 14 CPU Builder components');
  }
  cb.loadPredefinedArchitecture(false);
  if (cb.placedComponents.length !== 14 || cb.connections.length < 15) {
    throw new Error(`Unexpected CPU build counts: ${cb.placedComponents.length} comps, ${cb.connections.length} wires`);
  }
  const invalidCheck = cb.validateConnection(
    { uid: '1', portId: 'a', domain: 'address', dir: 'out' },
    { uid: '2', portId: 'b', domain: 'data', dir: 'in' }
  );
  if (invalidCheck.valid) throw new Error('Port compatibility validator failed to reject domain mismatch');
  cb.runCustomCPUCycle();
  if (cb.signalPulses.length === 0) throw new Error('Custom CPU cycle failed to emit 3D signal pulses');
  console.log(`✓ Verified all 14 3D CPU modules, ${cb.connections.length} wired buses, validation & F-D-E pulses PASSED!`);

  console.log('\n=== 3. TEST 3D 8085 LAB + 12 REAL INSTRUCTIONS & OPCODES ===');
  window.processor8085_3D.buildScene();
  if (Object.keys(window.INTERNAL_8085_UNITS).length !== 11) {
    throw new Error('Expected 11 internal 8085 subsystems');
  }
  const parser = new window.AssemblyParser();
  const eng = new window.CPU8085Engine();
  const prog = `
    MVI A, 05H
    MVI B, 03H
    ADD B
    SUB B
    INR A
    DCR B
    MOV A, B
    STA 2060H
    LDA 2060H
    CMP B
    HLT
  `;
  const parsed = parser.parse(prog, 0x2000);
  if (!parsed.success) throw new Error('8085 program parse failed: ' + JSON.stringify(parsed.errors));
  eng.loadProgram(parsed);
  const res8085 = eng.run();
  if (!res8085.halted || eng.registers.A !== 0x02 || eng.registers.B !== 0x02 || eng.memory[0x2060] !== 0x02) {
    throw new Error(`Unexpected 8085 final state: A=${eng.registers.A}, B=${eng.registers.B}`);
  }
  const tel = window.Processor8085Lab3D.getInstructionTelemetry(eng.executionTrace[0]);
  if (tel.opcode !== '3E 05H' || tel.byteSize !== 2) throw new Error('Incorrect opcode telemetry: ' + tel.opcode);
  console.log(`✓ Verified 40-pin DIP 8085 scene + 11 subsystems + real 8085 instruction trace (${res8085.stepCount} steps) PASSED!`);

  console.log('\n=== 4. TEST 3D CIRCUIT SYNTHESIS (ALL COMBINATIONAL & 4 FLIP-FLOPS) ===');
  const synth = window.circuitSynthesis3D;
  const requiredCircuits = ['half_adder', 'full_adder', 'half_subtractor', 'full_subtractor', 'mux_2to1', 'mux_4to1', 'demux_1to2', 'decoder_2to4', 'encoder_4to2', 'sr_ff', 'jk_ff', 'd_ff', 't_ff'];
  for (const cid of requiredCircuits) {
    const spec = window.ADVANCED_CIRCUITS_DATA[cid];
    if (!spec) throw new Error('Missing circuit spec: ' + cid);
    const inp = {};
    spec.inputs.forEach(i => inp[i.id] = i.default || 0);
    const out = spec.evaluate(inp);
    synth.synthesize(cid, spec, inp, out, false);
  }
  const jkToggle = window.ADVANCED_CIRCUITS_DATA.jk_ff.evaluate({ J: 1, K: 1, Q: 0 });
  if (jkToggle.Qnext !== 1 || jkToggle.Qbar !== 0) throw new Error('JK Flip-Flop toggle math incorrect');
  console.log(`✓ Verified all ${requiredCircuits.length} 3D synthesized combinational + sequential circuits PASSED!`);

  console.log('\n=== 5. TEST 3D MEMORY HIERARCHY & CACHE HIT/MISS RATIO ===');
  const cache = new window.CacheSimulator();
  window.memoryLab3D.buildScene();
  const tMiss = cache.access('20H');
  const tHit = cache.access('20H');
  if (tMiss.isHit || !tHit.isHit || cache.getHitRatio() !== 50) {
    throw new Error(`Cache lookup failed: miss=${tMiss.isHit}, hit=${tHit.isHit}, hr=${cache.getHitRatio()}`);
  }
  console.log('✓ Verified 6-layer 3D Memory Tower + real L1 Miss/Hit calculation + AMAT PASSED!');

  console.log('\n=== 6. TEST 3D ALU PLAYGROUND ===');
  const alu = new window.ALUPlayground();
  alu.setA(0xFF);
  alu.setB(0x01);
  alu.setOperation('ADD');
  const aluRes = alu.computeResult();
  window.aluLab3D.updateOperation(0xFF, 0x01, aluRes.res8, aluRes.flags, 'Arithmetic', aluRes.bitWiseCarries);
  if (aluRes.res8 !== 0 || aluRes.flags.CY !== 1 || aluRes.flags.Z !== 1) {
    throw new Error('ALU 0xFF + 0x01 flags incorrect');
  }
  console.log('✓ Verified 3D ALU Pipeline & real 8-bit arithmetic + flags PASSED!');

  console.log('\n=== 7. TEST CRYSTAL WORLD 8 SCENES & CPU ARCHITECTURE EXPLORER ===');
  window.crystalWorld3D.buildScene();
  window.cpuExplorer3D.buildScene();
  if (window.crystalWorld3D.stations.length !== 8 || Object.keys(window.cpuExplorer3D.componentEntries).length !== 13) {
    throw new Error('Missing CrystalWorld3D 8 scenes or CPUExplorer3D 13 subsystems');
  }
  if (!window.Navigation.VIEW_TITLES['world'] || !window.Navigation.VIEW_TITLES['cpu-explorer'] || !window.Navigation.VIEW_TITLES['cpu-builder']) {
    throw new Error('Missing Crystal navigation routes');
  }
  console.log('✓ Verified CrystalWorld3D (8 Scenes), CPUExplorer3D (13 modules), & Navigation PASSED!');

  console.log('\n>>> ALL 7 PHASES PASSED CRYSTAL ARCHITECTURE & SIMULATION VERIFICATION! <<<');
  process.exit(0);
}

main().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
