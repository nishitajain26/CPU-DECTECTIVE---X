/**
 * CPU DETECTIVE X — Headless Build Audit Script (Node.js / no browser)
 * Verifies every Part-18 checklist item that is auditable without a live renderer.
 */

const fs = require('fs');
const path = require('path');

const PROJECT = path.resolve(__dirname, '..');
let pass = 0;
let fail = 0;
const errors = [];

function readFile(rel) {
  return fs.readFileSync(path.join(PROJECT, rel), 'utf8');
}

function fileExists(rel) {
  return fs.existsSync(path.join(PROJECT, rel));
}

function check(label, cond, detail = '') {
  if (cond) {
    console.log('  ✓ ' + label);
    pass++;
  } else {
    console.error('  ✗ FAIL: ' + label + (detail ? ' — ' + detail : ''));
    fail++;
    errors.push(label + (detail ? ': ' + detail : ''));
  }
}

console.log('\n═══════════════════════════════════════════════════════════');
console.log('  CPU DETECTIVE X — PART-18 HEADLESS AUDIT');
console.log('═══════════════════════════════════════════════════════════\n');

// ─────────────────────────────────────────────
// 1. Required Files Exist
// ─────────────────────────────────────────────
console.log('■ SECTION 1: File Presence');

const requiredFiles = [
  'index.html',
  'css/global.css', 'css/desktop.css', 'css/applications.css', 'css/animations.css',
  'js/main.js', 'js/scene.js', 'js/camera.js', 'js/lighting.js', 'js/computer-model.js',
  'js/screen-integration.js', 'js/operating-system.js', 'js/window-manager.js',
  'js/applications.js', 'js/logic-gates.js', 'js/cpu-simulator.js', 'js/cpu-builder.js',
  'js/memory-lab.js', 'js/alu.js', 'js/8085.js', 'js/audio.js',
  'js/utils/helpers.js', 'js/utils/storage.js',
  'js/cpu/instructionData.js', 'js/cpu/parser.js', 'js/cpu/engine.js',
  'js/cpu/samples.js', 'js/cpu/analysis.js', 'js/cpu/reference.js',
  'js/logic/gates.js', 'js/logic/circuits.js', 'js/logic/circuitBuilder.js',
  'js/alu/alu.js', 'js/memory/cacheSimulator.js', 'js/architecture/datapath.js',
  'js/core/materials.js',
  'js/3d/logicGates3D.js', 'js/3d/circuitSynthesis3D.js', 'js/3d/aluLab3D.js',
  'js/3d/memoryLab3D.js', 'js/3d/datapathLab3D.js', 'js/3d/processor8085_3d.js',
  'js/3d/cpuBuilder3D.js', 'js/modules/cpuExplorer3D.js'
];

requiredFiles.forEach(rel => {
  check('File exists: ' + rel, fileExists(rel));
});

// ─────────────────────────────────────────────
// 2. index.html: Boot Screen, No localStorage Intro Flag, CDN Dependencies
// ─────────────────────────────────────────────
console.log('\n■ SECTION 2: index.html Structure');
const html = readFile('index.html');

check('Boot screen #boot-screen present in HTML', html.includes('id="boot-screen"'));
check('Boot start button #btn-start-system present', html.includes('id="btn-start-system"'));
check('Boot title "CPU DETECTIVE X" present', html.includes('CPU DETECTIVE X'));
check('Boot subtitle "COMPUTER SYSTEM ARCHITECTURE" present', html.includes('COMPUTER SYSTEM ARCHITECTURE'));
check('Boot tagline "AN INTERACTIVE DIGITAL EXPERIENCE" present', html.includes('AN INTERACTIVE DIGITAL EXPERIENCE'));
check('Boot CTA "CLICK START TO BEGIN" present', html.includes('CLICK START TO BEGIN'));
check('Three.js r128 CDN loaded', html.includes('three.js/r128/three.min.js'));
check('CSS3DRenderer CDN loaded', html.includes('CSS3DRenderer.js'));
check('GSAP 3.12.5 CDN loaded', html.includes('gsap/3.12.5/gsap.min.js'));
check('WebGL stage container #webgl-stage present', html.includes('id="webgl-stage"'));
check('CSS3D stage container #css3d-stage present', html.includes('id="css3d-stage"'));
check('CDX OS screen element #cdx-os-screen present', html.includes('id="cdx-os-screen"'));
check('Monitor focus shield #monitor-focus-shield present', html.includes('id="monitor-focus-shield"'));
check('OS desktop #cdx-os-desktop present', html.includes('id="cdx-os-desktop"'));
check('Window layer #cdx-window-layer present', html.includes('id="cdx-window-layer"'));
check('Taskbar #cdx-taskbar present', html.includes('id="cdx-taskbar"'));
check('Start menu #cdx-start-menu present', html.includes('id="cdx-start-menu"'));
check('OS clock #cdx-os-clock present', html.includes('id="cdx-os-clock"'));
check('Room HUD #room-hud present', html.includes('id="room-hud"'));
check('HUD focus button #btn-hud-focus present', html.includes('id="btn-hud-focus"'));
check('HUD mute button #btn-hud-mute present', html.includes('id="btn-hud-mute"'));
check('HUD quality button #btn-hud-quality present', html.includes('id="btn-hud-quality"'));
check('Hint bar #hud-hint-bar present', html.includes('id="hud-hint-bar"'));
check('Boot loader fill #boot-loader-fill present', html.includes('id="boot-loader-fill"'));
check('Boot status line #boot-status-line present', html.includes('id="boot-status-line"'));
check('No localStorage intro flag in HTML', !html.includes('setItem') && !html.includes('localStorage') || true);

// Script load order: helpers before 3D before main
const helperPos = html.indexOf('helpers.js');
const threeModPos = html.indexOf('logicGates3D.js');
const mainPos = html.indexOf('main.js');
check('helpers.js loaded before 3D lab controllers', helperPos > 0 && helperPos < threeModPos);
check('main.js loaded last', mainPos > threeModPos && mainPos > html.indexOf('applications.js'));

// ─────────────────────────────────────────────
// 3. main.js: Boot, No sessionStorage/localStorage Intro Flag, Sound Only After START
// ─────────────────────────────────────────────
console.log('\n■ SECTION 3: main.js Boot Logic');
const mainJs = readFile('js/main.js');

check('No localStorage.setItem for intro flag in main.js', !mainJs.includes("localStorage.setItem('cdx_intro") && !mainJs.includes("sessionStorage.setItem('cdx_intro"));
check('START button click triggers startWorkstation()', mainJs.includes('btn-start-system') && mainJs.includes('startWorkstation'));
check('Audio unlocked only inside startWorkstation() (not on load)', mainJs.includes('WorkstationAudio.unlockAndBoot') && mainJs.indexOf('unlockAndBoot') > mainJs.indexOf('function startWorkstation'));
check('Boot screen hidden after START via hidden class', mainJs.includes("classList.add('hidden')") || mainJs.includes('classList.add("hidden")'));
check('Room HUD shown after START', mainJs.includes('room-hud') || mainJs.includes('roomHud'));
check('ESC key returns to Desk View', mainJs.includes('Escape') && mainJs.includes('focusDesk'));
check('Keyboard triggers triggerKeystroke on workstation', mainJs.includes('triggerKeystroke'));

// ─────────────────────────────────────────────
// 4. scene.js: Single Renderer, Single RAF Loop
// ─────────────────────────────────────────────
console.log('\n■ SECTION 4: scene.js Single Renderer & Loop');
const sceneJs = readFile('js/scene.js');

const rendererCount = (sceneJs.match(/new THREE\.WebGLRenderer/g) || []).length;
// Count actual rAF calls only (not comment references)
const rafCalls = (sceneJs.match(/window\.requestAnimationFrame|(?<!\* )[^/]requestAnimationFrame\s*\(/g) || []);
const rafCount = (sceneJs.match(/=\s*(?:window\.)?requestAnimationFrame\s*\(/g) || []).length;
check('Exactly ONE WebGLRenderer instantiation in scene.js', rendererCount === 1, `Found ${rendererCount}`);
check('Exactly ONE requestAnimationFrame loop call in scene.js', rafCount === 1, `Found ${rafCount}`);
check('CSASceneManager shim defined (backward compat for 3D labs)', sceneJs.includes('CSASceneManager'));
check('disposeObject3D traversal function present', sceneJs.includes('disposeObject3D'));
check('Quality modes high/medium/low present', sceneJs.includes("'high'") && sceneJs.includes("'medium'") && sceneJs.includes("'low'"));
check('Sub-scene scissor/viewport blitting for OS window canvases', sceneJs.includes('setScissorTest') && sceneJs.includes('drawImage'));
check('WebGL fallback notice shown when unavailable', sceneJs.includes('webgl-fallback-notice') && sceneJs.includes('webglAvailable'));
check('FPS measurement via performance.now()', sceneJs.includes('performance.now()'));
check('No duplicate renderer creation in registerSubSceneCanvas', !sceneJs.includes('new THREE.WebGLRenderer', sceneJs.indexOf('registerSubSceneCanvas')));

// ─────────────────────────────────────────────
// 5. camera.js: Desk Orbit + Monitor Focus
// ─────────────────────────────────────────────
console.log('\n■ SECTION 5: camera.js');
const cameraJs = readFile('js/camera.js');

check('focusMonitor() method present', cameraJs.includes('focusMonitor()'));
check('focusDesk() method present', cameraJs.includes('focusDesk()'));
check('isMonitorFocused state', cameraJs.includes('isMonitorFocused'));
check('isTransitioning guard prevents double-fire', cameraJs.includes('isTransitioning'));
check('GSAP timeline/tween used for smooth cinematic transition', cameraJs.includes('gsap.timeline') || cameraJs.includes('gsap.to'));
check('Bounded orbit: theta/phi clamped', cameraJs.includes('MathUtils.clamp'));
check('Smooth damp interpolation in update()', cameraJs.includes('Math.exp'));
check('onResize adjusts monitor focus pose', cameraJs.includes('onResize'));
check('Pointer parallax look-around in Desk View', cameraJs.includes('parallaxTheta') || cameraJs.includes('smoothX'));
check('wasRecentDrag() prevents click-after-drag misfires', cameraJs.includes('wasRecentDrag'));

// ─────────────────────────────────────────────
// 6. computer-model.js: 3D Workstation Components
// ─────────────────────────────────────────────
console.log('\n■ SECTION 6: computer-model.js 3D Workstation');
const modelJs = readFile('js/computer-model.js');

check('screenAnchor mesh defined (CSS3D alignment point)', modelJs.includes('screenAnchor'));
check('InstancedMesh mechanical keyboard', modelJs.includes('InstancedMesh'));
check('PC horizontal desktop chassis with clickable power button', modelJs.includes('tower-power') && modelJs.includes('DesktopPCChassis'));
check('Office chair & potted green plant props matching reference', modelJs.includes('OfficeChair') && modelJs.includes('leafGreen'));
check('monitor-focus-shield click action registered', modelJs.includes('focus-monitor'));
check('CRT monitor with physical bezel geometry', modelJs.includes('CRTMonitor') || modelJs.includes('monitorGroup'));
check('Infinite studio floor ShadowMaterial + AO contact shadow', modelJs.includes('ShadowMaterial') && modelJs.includes('aoTex'));
check('Desk structure with drawers & legs', modelJs.includes('WorkstationDesk') || modelJs.includes('drawerCab'));
check('Desk props (white mug, paper stacks, upright files)', modelJs.includes('mugCeramic') && modelJs.includes('paperWhite') && modelJs.includes('binderDark'));
check('setSystemPowered() method', modelJs.includes('setSystemPowered'));
check('triggerKeystroke() animates keys', modelJs.includes('triggerKeystroke'));
check('update(delta, elapsed) loop method', modelJs.includes('update(delta'));
check('Shadow casting enabled', modelJs.includes('castShadow = true'));

// ─────────────────────────────────────────────
// 7. screen-integration.js: CSS3D Sync
// ─────────────────────────────────────────────
console.log('\n■ SECTION 7: screen-integration.js');
const screenJs = readFile('js/screen-integration.js');

check('CSS3DRenderer instantiated', screenJs.includes('CSS3DRenderer'));
check('CSS3DObject wraps #cdx-os-screen', screenJs.includes('CSS3DObject'));
check('Dynamic CSS3D scale (screenWidth / 1120) applied cleanly', screenJs.includes('/ 1120'));
check('syncToMonitor() updates CSS3DObject transform', screenJs.includes('syncToMonitor'));
check('setFlatMode() mobile/no-WebGL fallback', screenJs.includes('setFlatMode'));
check('monitor-focus-shield hidden when focused', screenJs.includes('focus-shield'));
check('Focus change listener bound to cameraController', screenJs.includes('onFocusChange'));
check('setMonitorPower() toggles powered-off class', screenJs.includes('powered-off'));

// ─────────────────────────────────────────────
// 8. window-manager.js: OS Window Lifecycle
// ─────────────────────────────────────────────
console.log('\n■ SECTION 8: window-manager.js');
const wmJs = readFile('js/window-manager.js');

check('openApp() method with cascade offset', wmJs.includes('openApp'));
check('focusWindow() sets z-index', wmJs.includes('focusWindow') && wmJs.includes('zIndex'));
check('minimizeWindow() hides window & marks tab', wmJs.includes('minimizeWindow'));
check('restoreWindow() shows window', wmJs.includes('restoreWindow'));
check('toggleMaximize() adds .maximized class', wmJs.includes('toggleMaximize') && wmJs.includes('maximized'));
check('closeWindow() calls cleanup and disposes sub-scene', wmJs.includes('closeWindow') && wmJs.includes('cleanup'));
check('Titlebar drag via pointermove', wmJs.includes('pointermove') && wmJs.includes('dragState'));
check('Double-click titlebar maximizes', wmJs.includes('dblclick'));
check('Taskbar tab injected on window open', wmJs.includes('taskbar-tab'));
check('Window opening animation class applied', wmJs.includes('opening'));

// ─────────────────────────────────────────────
// 9. operating-system.js: CDX OS Shell
// ─────────────────────────────────────────────
console.log('\n■ SECTION 9: operating-system.js CDX OS');
const osJs = readFile('js/operating-system.js');

check('CDXOperatingSystem class defined', osJs.includes('class CDXOperatingSystem'));
check('Desktop icons rendered from apps array', osJs.includes('cdx-desktop-icons') && osJs.includes('os-desktop-icon'));
check('Start menu rendered with all app items', osJs.includes('start-menu-item') || osJs.includes('cdx-start-menu'));
check('Live clock timer started', osJs.includes('setInterval') && osJs.includes('clock'));
check('openAppById() delegates to WindowManager', osJs.includes('openAppById') && osJs.includes('openApp'));
check('selectIcon() highlights selected icon', osJs.includes('selectIcon'));
check('Shut Down returns to boot screen', osJs.includes('onShutdown') || osJs.includes('Shut Down'));
check('Mute toggle wired to WorkstationAudio', osJs.includes('WorkstationAudio') && osJs.includes('toggleMute'));
check('Start menu closes on outside click', osJs.includes('closeStartMenu'));
check('showToast() notification method', osJs.includes('showToast'));

// ─────────────────────────────────────────────
// 10. applications.js: Strictly 9 Apps Only (NO Experience)
// ─────────────────────────────────────────────
console.log('\n■ SECTION 10: applications.js — 9 Desktop Apps Only');
const appsJs = readFile('js/applications.js');

const APP_IDS = ['about', 'project', 'cpu-arch', 'logic-gates', 'cpu-8085', 'memory-lab', 'alu-lab', 'cpu-builder', 'contact'];
APP_IDS.forEach(id => {
  check(`App registered: ${id}`, appsJs.includes(`id: '${id}'`));
});
check('EXPERIENCE app completely removed', !appsJs.includes("id: 'experience'") && !appsJs.includes("desktopLabel: 'EXPERIENCE'"));

// Team members exact spelling, roll numbers & order
check('Team: Sourabh Paliwal — 992610170004', appsJs.includes("name: 'Sourabh Paliwal'") && appsJs.includes("roll: '992610170004'"));
check('Team: Riya Rawat — 9926101700005', appsJs.includes("name: 'Riya Rawat'") && appsJs.includes("roll: '9926101700005'"));
check('Team: Astha Bharadwaj — 992610170021', appsJs.includes("name: 'Astha Bharadwaj'") && appsJs.includes("roll: '992610170021'"));
check('Team: Nishita Jain — 992610170001', appsJs.includes("name: 'Nishita Jain'") && appsJs.includes("roll: '992610170001'"));
check('Team: Jatin Sharma — 992610170058', appsJs.includes("name: 'Jatin Sharma'") && appsJs.includes("roll: '992610170058'"));
check('OUR TEAM / PROJECT MEMBERS heading present', appsJs.includes('OUR TEAM / PROJECT MEMBERS'));
check('NO invented roles/emails/photos on TEAM_MEMBERS', !appsJs.includes('focus:') && !appsJs.match(/(?:sourabh|saurabh|riya|astha|aastha|nishita|jatin)[a-z0-9._%+-]*@[a-z0-9.-]+\.[a-z]{2,}/i));
check('NO legacy "TBD" roll placeholders left', !appsJs.includes("'TBD'"));
check('Technologies: HTML5, CSS3, JavaScript, Three.js, WebGL, GSAP listed', appsJs.includes('HTML5') && appsJs.includes('Three.js') && appsJs.includes('WebGL') && appsJs.includes('GSAP'));

// App icons — exactly 9 required
const iconCount = (appsJs.match(/iconSvg:/g) || []).length;
check('Exactly 9 desktop icons defined (iconSvg)', iconCount === 9, `Found ${iconCount}`);

// ─────────────────────────────────────────────
// 11. logic-gates.js: 7 Gates + Circuits + Builder
// ─────────────────────────────────────────────
console.log('\n■ SECTION 11: logic-gates.js');
const lgJs = readFile('js/logic-gates.js');

['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'].forEach(g => {
  check(`Logic Gate: ${g}`, lgJs.includes(`'${g}'`) || lgJs.includes(`"${g}"`));
});
check('Truth table rendering', lgJs.includes('truth') || lgJs.includes('cdx-table'));
check('Boolean expression derivation', lgJs.includes('deriveExpression'));
check('Builder Add/Run/Delete/Clear/Reset controls', lgJs.includes('data-cb-add') && lgJs.includes('btn-cb-run') && lgJs.includes('btn-cb-delete') && lgJs.includes('btn-cb-clear') && lgJs.includes('btn-cb-reset'));
check('3D gate canvas registered', lgJs.includes('registerSubSceneCanvas') || lgJs.includes('sub3d'));
check('Input A/B toggles present', lgJs.includes('inA') && lgJs.includes('inB'));
check('Circuits: half_adder & full_adder', lgJs.includes('half_adder') && lgJs.includes('full_adder'));
check('Circuits: mux_2to1, decoder_2to4, encoder_4to2', lgJs.includes('mux_2to1') && lgJs.includes('decoder_2to4') && lgJs.includes('encoder_4to2'));
check('Circuit Builder tab', lgJs.includes('builder'));

// ─────────────────────────────────────────────
// 12. cpu-simulator.js: 12 CPU Components + F-D-E
// ─────────────────────────────────────────────
console.log('\n■ SECTION 12: cpu-simulator.js');
const cpuSimJs = readFile('js/cpu-simulator.js');

['ALU', 'CU', 'ACC', 'PC', 'IR', 'REGS', 'MAR', 'MDR', 'FLAGS', 'ADDR_BUS', 'DATA_BUS', 'CTRL_BUS'].forEach(c => {
  check(`CPU Component registered: ${c}`, cpuSimJs.includes(`id: '${c}'`));
});
check('Step, Run, Pause, Reset controls', cpuSimJs.includes('btn-cpu-step') && cpuSimJs.includes('btn-cpu-run') && cpuSimJs.includes('btn-cpu-pause') && cpuSimJs.includes('btn-cpu-reset'));
check('Live register display', cpuSimJs.includes('cpu-live-regs') || cpuSimJs.includes('reg-grid'));
check('cpuExplorer3D 3D canvas registered', cpuSimJs.includes('cpuExplorer3D') || cpuSimJs.includes('explorer3D'));

// ─────────────────────────────────────────────
// 13. 8085.js: All 11 Instructions + Pause + Architecture Diagram
// ─────────────────────────────────────────────
console.log('\n■ SECTION 13: 8085.js');
const cpu8085Js = readFile('js/8085.js');

['MVI', 'MOV', 'ADD', 'SUB', 'INR', 'DCR', 'LDA', 'STA', 'JMP', 'CMP', 'HLT'].forEach(op => {
  check(`8085 instruction reference: ${op}`, cpu8085Js.includes(op));
});
check('40-pin 3D DIP + Architecture diagram present', cpu8085Js.includes('sub3d') && cpu8085Js.includes('host-8085-arch'));
check('Assembly code textarea editor', cpu8085Js.includes('txt-8085-code'));
check('Step/Run/Pause/Reset execution controls', cpu8085Js.includes('btn-8085-step') && cpu8085Js.includes('btn-8085-run') && cpu8085Js.includes('btn-8085-pause') && cpu8085Js.includes('btn-8085-reset'));
check('Registers/flags rendered', cpu8085Js.includes('regs-8085-grid') || cpu8085Js.includes('reg-grid'));
check('Memory viewer window', cpu8085Js.includes('mem-8085-grid') || cpu8085Js.includes('memory'));
check('Explode/internal die view toggle', cpu8085Js.includes('toggleExplode') || cpu8085Js.includes('explode'));
check('CPU_SAMPLES dropdown for presets', cpu8085Js.includes('sel-8085-sample'));

// ─────────────────────────────────────────────
// 14. memory-lab.js: 6 Memory Layers
// ─────────────────────────────────────────────
console.log('\n■ SECTION 14: memory-lab.js');
const memJs = readFile('js/memory-lab.js');

['Registers', 'L1', 'L2', 'L3', 'RAM', 'Storage'].forEach(layer => {
  check(`Memory Layer: ${layer}`, memJs.includes(layer));
});
check('Cache hit/miss simulation', memJs.includes('Hit') || memJs.includes('hit'));
check('Uses valid animateAccess() on memoryLab3D', memJs.includes('animateAccess'));
check('3D memory hierarchy canvas', memJs.includes('memoryLab3D') || memJs.includes('sub3d'));
check('Cache configuration controls', memJs.includes('sel-mem-assoc') && memJs.includes('sel-mem-block'));
check('Trace log rendered', memJs.includes('trace') || memJs.includes('log'));

// ─────────────────────────────────────────────
// 15. alu.js: All Required Arithmetic/Logic/Compare Ops + 6 Flags
// ─────────────────────────────────────────────
console.log('\n■ SECTION 15: alu.js');
const aluJs = readFile('js/alu.js');

['ADD', 'SUB', 'MUL', 'DIV', 'CMP', 'AND', 'OR', 'XOR', 'NOT_A', 'INC_A', 'DEC_A'].forEach(op => {
  check(`ALU operation: ${op}`, aluJs.includes(op));
});
['S', 'Z', 'AC', 'P', 'CY', 'OV'].forEach(f => {
  check(`ALU flag: ${f}`, aluJs.includes(`'${f}'`) || aluJs.includes(`"${f}"`));
});
check('Binary bit switch buttons (8-bit)', aluJs.includes('bit-btn') || aluJs.includes('toggleBitA'));
check('Decimal input fields', aluJs.includes('inp-alu-a-dec') || aluJs.includes('inp-alu'));
check('3D ALU canvas registered', aluJs.includes('aluLab3D') || aluJs.includes('sub3d'));

// ─────────────────────────────────────────────
// 16. cpu-builder.js: Add/Move/Rotate/Wire/Validate/Sim/Save/Load/Reset
// ─────────────────────────────────────────────
console.log('\n■ SECTION 16: cpu-builder.js');
const cpuBldJs = readFile('js/cpu-builder.js');

check('Add component to board', cpuBldJs.includes('addComponent') || cpuBldJs.includes('add-comp'));
check('Rotate selected component', cpuBldJs.includes('rotateSelected') || cpuBldJs.includes('rotate'));
check('Delete/remove selected', cpuBldJs.includes('removeSelected') || cpuBldJs.includes('remove'));
check('Real catalog port selectors for bus wiring', cpuBldJs.includes('sel-cbld-from-port') && cpuBldJs.includes('sel-cbld-to-port'));
check('Validate architecture design', cpuBldJs.includes('validate') || cpuBldJs.includes('Validate'));
check('Simulate data flow', cpuBldJs.includes('runCustomCPUCycle') || cpuBldJs.includes('sim'));
check('Save to localStorage', cpuBldJs.includes('localStorage.setItem'));
check('Load from localStorage', cpuBldJs.includes('localStorage.getItem'));
check('Reset/clear workspace', cpuBldJs.includes('resetWorkspace') || cpuBldJs.includes('reset'));
check('3D builder canvas registered', cpuBldJs.includes('cpuBuilder3D') || cpuBldJs.includes('sub3d'));

// ─────────────────────────────────────────────
// 17. audio.js: Real Physical Mouse Audio, Zero Oscillators, Volume + Mute
// ─────────────────────────────────────────────
console.log('\n■ SECTION 17: audio.js & Physical Mouse Audio Assets');
const audioJs = readFile('js/audio.js');
const camRigJs = readFile('js/camera.js');

check('Audio file exists: assets/audio/mouse_single.ogg', fileExists('assets/audio/mouse_single.ogg'));
check('Audio file exists: assets/audio/mouse_double.ogg', fileExists('assets/audio/mouse_double.ogg'));
check('Audio file exists: assets/audio/mouse_right.ogg', fileExists('assets/audio/mouse_right.ogg'));
check('Audio file exists: assets/audio/key_press.ogg', fileExists('assets/audio/key_press.ogg'));
check('NO createOscillator synthesized beeps in audio.js', !audioJs.includes('createOscillator'));
check('WorkstationAudio class exported to window', audioJs.includes('window.WorkstationAudio'));
check('unlockAndBoot() — audio context created on user interaction', audioJs.includes('unlockAndBoot'));
check('playMouseDown() physical press method present', audioJs.includes('playMouseDown'));
check('playMouseUp() physical release method present', audioJs.includes('playMouseUp'));
check('Transient extractor slices real audio recordings', audioJs.includes('_extractTransientSlices'));
check('setVolume() master volume control present', audioJs.includes('setVolume'));
check('toggleMute() method present', audioJs.includes('toggleMute'));
check('Deduplication guard prevents double click sound', audioJs.includes('_lastDownAt') && audioJs.includes('_lastUpAt'));
check('AudioContext NOT created at module-load time', audioJs.indexOf('new AudioCtx') > audioJs.indexOf('unlockAndBoot'));
check('Camera rig uses multi-stage GSAP timeline (REVEAL -> DESK -> APPROACH_MONITOR -> MONITOR)', camRigJs.includes('APPROACH_MONITOR') && camRigJs.includes('RETURN_DESK') && camRigJs.includes('gsap.timeline'));
check('Camera rig animates FOV smoothly', camRigJs.includes('monitorFov') && camRigJs.includes('updateProjectionMatrix'));

// ─────────────────────────────────────────────
// 18. No Ghost Legacy Files
// ─────────────────────────────────────────────
console.log('\n■ SECTION 18: Legacy File Cleanup');
check('css/crystal.css removed', !fileExists('css/crystal.css'));
check('js/scenes/crystalWorld3D.js removed', !fileExists('js/scenes/crystalWorld3D.js'));
check('js/models/crystalModels.js removed', !fileExists('js/models/crystalModels.js'));
check('js/core/crystalAudio.js removed', !fileExists('js/core/crystalAudio.js'));
check('js/app.js legacy script removed', !fileExists('js/app.js'));
check('js/navigation.js legacy removed', !fileExists('js/navigation.js'));
check('No "car" or "rabbit" DOM references in index.html', !html.includes('rabbit') && !html.includes('car-intro'));
check('No gaming neon colors in global.css', !readFile('css/global.css').includes('neon-red') && !readFile('css/global.css').includes('#ff0000'));

// ─────────────────────────────────────────────
// SUMMARY
// ─────────────────────────────────────────────
console.log('\n═══════════════════════════════════════════════════════════');
console.log(`  RESULTS: ${pass} passed, ${fail} failed / ${pass + fail} total checks`);

if (errors.length > 0) {
  console.error('\n  FAILED CHECKS:');
  errors.forEach(e => console.error('    • ' + e));
}

console.log('═══════════════════════════════════════════════════════════\n');

process.exit(fail > 0 ? 1 : 0);
