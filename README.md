# CPU DETECTIVE X — CDX OS
## Immersive 3D Computer System Architecture Laboratory

A cinematic, fully interactive web experience built as a **3D studio workstation** containing a custom operating system (**CDX OS**) with 9 applications and interactive Computer System Architecture laboratories inside it.

Inspired by [henryheffernan.com](https://henryheffernan.com/) — the user explores a 3D desk environment, clicks into a CRT monitor, and runs an interactive desktop OS with draggable windows, apps, and simulations.

---

## Project Team Members

| # | Name | Roll Number |
|---|------|-------------|
| 1 | **Sourabh Paliwal** | 992610170004 |
| 2 | **Riya Rawat** | 9926101700005 |
| 3 | **Astha Bharadwaj** | 992610170021 |
| 4 | **Nishita Jain** | 992610170001 |
| 5 | **Jatin Sharma** | 992610170058 |

---

## Technology Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| HTML5 / CSS3 | — | Structure & styling |
| Vanilla JavaScript | ES2020+ | All logic & interactions |
| Three.js | r128 | 3D workstation scene |
| CSS3DRenderer | r128 | HTML OS screen inside 3D monitor |
| GSAP | 3.12.5 | Camera choreography & animations |
| Web Audio API | — | Synthesized boot/ambient sounds |

**Zero build steps. Zero npm. Zero compilation.**

---

## How to Run

1. Open the project folder in **VS Code**
2. Install the **Live Server** extension (if not already)
3. Right-click `index.html` → **Open with Live Server**
4. Open `http://localhost:5500` (or whichever port Live Server uses) in **Chrome**

> **Important:** Always use Live Server or another local HTTP server. Opening `index.html` directly as a `file://` URL will cause CORS errors with the CDN scripts.

---

## Application Structure

### Boot Experience
- Pure black boot screen with animated ASCII ticker and loading bar
- Restart on every page reload — no intro skip via localStorage
- Audio unlocked only after user clicks **START**

### 3D Workstation (Desk View)
After clicking START, a 3D studio room renders with:
- **CRT Monitor** — the CDX OS interface
- **Mechanical Keyboard** — 64 keys (InstancedMesh)
- **PC Tower** — with power LED and button
- **Articulated Desk Lamp** — with glow bulb
- **Stereo Speakers**
- **Room enclosure** — walls, floor, shelf, books, framed print, CDX mug

**Controls:**
- 🖱️ **Drag** to orbit the desk
- 🖱️ **Click the monitor** to zoom in and enter CDX OS
- **ESC** / **FOCUS button** to return to Desk View
- **MUTE** to toggle audio
- **QUALITY** to cycle High / Medium / Low rendering

### CDX OS (Monitor View)
A full desktop OS running inside the CSS3D-mapped monitor screen:
- **9 desktop app icons** — click to open windows
- **Draggable windows** with minimize/maximize/close
- **Start Menu** with all apps + system actions
- **Live clock** (bottom-right taskbar)
- **Toast notifications**

---

## CDX OS Applications

| App | Description |
|-----|-------------|
| 👤 **ABOUT** | Project overview, team members, objectives, technologies |
| 🗂️ **PROJECT** | CSA overview, architecture goals, deliverables & data-travel walkthrough |
| 🧠 **CPU ARCHITECTURE LAB** | Full Fetch-Decode-Execute simulation with 12 CPU components & buses |
| ⚡ **LOGIC GATE LAB** | Visual multi-gate circuit builder (AND/OR/NOT/NAND/NOR/XOR/XNOR), Boolean algebra, truth tables, adders, MUX, decoder, encoder |
| 🔧 **8085 MICROPROCESSOR** | 8085 architecture diagram, 40-pin 3D DIP, assembly editor, step/run/pause/reset, registers & flags |
| 🗄️ **MEMORY HIERARCHY LAB** | 6-layer hierarchy (Reg→L1→L2→L3→RAM→Storage), cache hit/miss simulator & latency |
| ➕ **ALU PLAYGROUND** | 8-bit binary inputs, arithmetic (ADD, SUB, MUL, DIV), logic, comparison (CMP), all 6 flags |
| 🔨 **CPU BUILDER** | Place, move, rotate, connect ports, validate & simulate 3D motherboard topologies |
| 📬 **CONTACT** | Project team directory & local inquiry terminal |

---

## File Structure

```
CSAPROJECT/
├── index.html                  # Single entry point
├── css/
│   ├── global.css              # Boot screen, stage containers, HUD, mobile
│   ├── desktop.css             # CDX OS desktop, icons, windows, taskbar
│   ├── applications.css        # App UIs (team cards, registers, bit-switches...)
│   └── animations.css          # Keyframes (bootBlink, windowOpen, statusPulse...)
├── js/
│   ├── main.js                 # IIFE bootstrap, boot ticker, START handler
│   ├── scene.js                # WorkstationSceneController — single WebGLRenderer + RAF loop
│   ├── camera.js               # CameraController — orbit, parallax, GSAP monitor zoom
│   ├── lighting.js             # setupRoomLighting()
│   ├── computer-model.js       # ComputerWorkstation — all 3D geometry & materials
│   ├── screen-integration.js   # ScreenIntegration — CSS3DRenderer, monitor shield
│   ├── operating-system.js     # CDXOperatingSystem — desktop icons, start menu, clock
│   ├── window-manager.js       # WindowManager — open/drag/minimize/close/taskbar
│   ├── applications.js         # buildCDXApplications() — 9 app definitions (no Experience)
│   ├── audio.js                # WorkstationAudio — Web Audio synthesis, toggleMute
│   ├── logic-gates.js          # mountLogicGateLab()
│   ├── cpu-simulator.js        # mountCPUSimulatorLab()
│   ├── 8085.js                 # mount8085Microprocessor()
│   ├── memory-lab.js           # mountMemoryLab()
│   ├── alu.js                  # mountALUPlayground()
│   ├── cpu-builder.js          # mountCPUBuilder()
│   ├── utils/
│   │   ├── helpers.js          # Shared utilities (escapeHtml, toHex8, parseNumber...)
│   │   └── storage.js          # localStorage wrapper
│   ├── cpu/                    # CPU simulation engine (preserved)
│   │   ├── instructionData.js  # 8085 ISA data
│   │   ├── parser.js           # Assembly parser
│   │   ├── engine.js           # CPU8085Engine step/run
│   │   ├── samples.js          # Sample programs
│   │   ├── analysis.js         # Timing analysis
│   │   └── reference.js        # ISA reference tables
│   ├── logic/                  # Logic gate & circuit modules (preserved)
│   ├── alu/                    # ALU simulation (preserved)
│   ├── memory/                 # Cache simulator (preserved)
│   ├── architecture/           # CPU datapath simulation (preserved)
│   ├── core/
│   │   └── materials.js        # CSAMaterials — shared Three.js material helpers
│   ├── 3d/                     # 3D lab controllers (preserved)
│   │   ├── logicGates3D.js
│   │   ├── circuitSynthesis3D.js
│   │   ├── aluLab3D.js
│   │   ├── memoryLab3D.js
│   │   ├── datapathLab3D.js
│   │   ├── processor8085_3d.js
│   │   └── cpuBuilder3D.js
│   └── modules/
│       └── cpuExplorer3D.js    # CPU 3D explorer (preserved)
└── scratch/
    └── audit_app.js            # 265-check headless Node.js audit script
```

---

## Architecture Notes

### Single Renderer Guarantee
- **Exactly ONE** `THREE.WebGLRenderer` instance (`scene.js`)
- **Exactly ONE** `requestAnimationFrame` loop
- 3D lab sub-scenes inside OS windows use **scissor/viewport blitting** (the main renderer renders each sub-scene into a scissored region, then copies pixels into a `<canvas>` element via `ctx2d.drawImage`)

### CSS3D Monitor Screen
- Scale factor: `2.0 / 1120` ≈ `0.001786` — maps the 1120 px DOM element to 2.0 Three.js units (CRT aperture width)
- `#css3d-stage` has `pointer-events: none`; `#cdx-os-screen` inside CSS3DObject has `pointer-events: auto` once monitor is focused

### Backward Compatibility Shim
`window.sceneManager` and `window.CSASceneManager` are provided as full no-op shims in `scene.js` so that the preserved 3D lab controllers (which were written for the old sceneManager API) don't throw TypeErrors.

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `ESC` | Return to Desk View (unfocus monitor) |
| Any letter/number key | Triggers keyboard click sound + animation on 3D desk keyboard |
