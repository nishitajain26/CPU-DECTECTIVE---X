# CPU DETECTIVE X — Advanced Computer System Architecture Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Vanilla%20JS%20%7C%20HTML5%20%7C%20CSS3-00f0ff)](index.html)
[![Live Server](https://img.shields.io/badge/Server-VS%20Code%20Live%20Server%20Ready-green)](#quick-start)

**CPU Detective X** is an enterprise-grade academic Computer System Architecture (CSA) simulation and visualization platform. Designed for computer engineering students, professors, and researchers, it seamlessly bridges theoretical microarchitecture with interactive, cycle-accurate simulation.

---

## 🌟 Key Modules & Capabilities

1. **CPU Detective 8085 Analyzer & IDE**:
   - Modern assembly editor with line numbers, syntax validation, and sample library.
   - Cycle-accurate Intel 8085 execution simulator tracking general purpose registers (A, B, C, D, E, H, L), register pairs (BC, DE, HL), PC, SP, and condition flags (S, Z, AC, P, CY).
   - Step-by-step execution, run, pause, variable clock delay, and dynamic trace timeline.
   - **6-Rule Intelligent Inefficiency Detector**: Heuristic engine highlighting suboptimal zeroing, redundant register moves, memory reloads, unnecessary comparisons, unreachable code, and 16-bit pointer operations.

2. **Interactive Logic Gate Laboratory**:
   - Real-time simulation of basic gates: AND, OR, NOT, NAND, NOR, XOR, XNOR.
   - Dynamic truth tables highlighting active input combinations in real time.
   - CMOS transistor-level operational theory.
   - **Interactive Visual Circuit Builder**: Drag-and-drop canvas with live wiring, switch toggles, and LED probes.
   - **9 Combinational Digital Circuits**: Half/Full Adders, Half/Full Subtractors, 2:1 & 4:1 Multiplexers, 1:2 Demultiplexer, 2-to-4 Decoder, 4-to-2 Priority Encoder.

3. **CPU Architecture Visual Simulator**:
   - Complete interactive Von Neumann datapath diagram: Control Unit, ALU, Accumulator, Register Bank, PC, IR, MAR, MDR, and RAM.
   - Tri-state address, data, and control bus visualization with live signal pulses.
   - Step-by-step Fetch-Decode-Execute micro-operation breakdown with cycle descriptions.

4. **Memory Hierarchy & Cache Simulator**:
   - Models CPU $\leftrightarrow$ L1 Cache $\leftrightarrow$ RAM hierarchy.
   - Direct-Mapped, 2-Way/4-Way Set-Associative, and Fully Associative mapping schemes.
   - LRU (Least Recently Used) and FIFO (First-In, First-Out) line replacement policies.
   - Live 8-bit memory address decomposition into Tag, Set Index, and Line Offset.
   - AMAT (Average Memory Access Time) calculation: $\text{AMAT} = \text{Hit Time} + (\text{Miss Rate} \times \text{Miss Penalty})$.

5. **8-bit Interactive ALU Playground**:
   - Dual 8-bit operands with synchronized bit switches, Decimal, Hexadecimal, and Binary inputs.
   - Arithmetic (ADD, SUB, INC, DEC), Logical (AND, OR, XOR, NOT), and Shifts/Rotates (SHL, SHR, SAR, ROL).
   - Bit-by-bit Carry Ripple Adder animation showing propagation of carries from Bit 0 to Bit 7.
   - Complete condition flag computation: CY, Z, S, P, OV (Signed Overflow), and AC (Auxiliary Carry).

6. **Program Comparison & Benchmarking**:
   - Side-by-side assembly code diff and execution profiling.
   - Quantitative comparison of program size (bytes), dynamic steps, machine cycles, T-states, and memory bus traffic.

7. **8085 Instruction Set Reference Manual**:
   - Searchable, filterable catalog of supported 8085 instructions.
   - Comprehensive timing details: byte size, machine cycles, T-states, flags affected, addressing mode, and descriptions.

8. **CSA Learning & Challenge System**:
   - 30+ multiple-choice exam questions across digital logic, 8085 architecture, caches, and arithmetic.
   - Synchronous 4-way Radix Converter (Binary, Octal, Decimal, Hexadecimal, 2's Complement) with step-by-step mathematical working.

---

## 🚀 Quick Start (Zero Build, Zero Setup)

CPU Detective X runs purely in modern web browsers without requiring npm, Node.js, Webpack, or external frameworks.

### Method 1: VS Code Live Server
1. Open the project directory in **Visual Studio Code**.
2. Right-click `index.html` and click **"Open with Live Server"**.
3. The platform opens immediately at `http://127.0.0.1:5500`.

### Method 2: Direct File Launch
Double-click `index.html` in your file explorer to open it directly in Chrome, Firefox, Safari, or Edge.

---

## 📂 Project Organization

```
CPU-DETECTIVE-X/
│
├── index.html                   # Unified SPA application shell
├── favicon.svg                  # Vector microchip branding icon
│
├── css/
│   ├── style.css                # Design tokens, layouts, buttons, modals, toasts
│   ├── dashboard.css            # Hero visualizer, animated canvas, metrics
│   ├── components.css           # Code editor, registers, trace, flags, quiz
│   ├── simulator.css            # Gate circuits, buses, cache matrix, ALU
│   └── responsive.css           # Breakpoints for mobile, tablet, desktop
│
├── js/
│   ├── app.js                   # Application master bootstrap
│   ├── navigation.js            # Routing, Cmd+K search, theme switcher
│   ├── dashboard.js             # Overview controller & canvas engine
│   │
│   ├── cpu/
│   │   ├── instructionData.js   # 8085 instruction metadata, cycles, T-states
│   │   ├── parser.js            # Lexical tokenizer & syntax validator
│   │   ├── engine.js            # Cycle-accurate 8085 execution simulator
│   │   ├── analysis.js          # Heuristics & 6 inefficiency detection rules
│   │   ├── samples.js           # Curated academic benchmarks
│   │   ├── comparison.js        # Side-by-side program benchmarking
│   │   └── reference.js         # Searchable 8085 instruction manual
│   │
│   ├── logic/
│   │   ├── gates.js             # Basic logic gates & truth tables
│   │   ├── circuits.js          # 9 combinational digital circuits
│   │   └── circuitBuilder.js    # Interactive drag-and-wire circuit builder
│   │
│   ├── architecture/
│   │   └── datapath.js          # Interactive Von Neumann datapath & F-D-E
│   │
│   ├── memory/
│   │   └── cacheSimulator.js    # Direct/Associative cache & AMAT engine
│   │
│   ├── alu/
│   │   └── alu.js               # 8-bit ALU with carry ripple animation
│   │
│   ├── learning/
│   │   ├── quiz.js              # CSA mastery quiz & challenge system
│   │   └── numberSystem.js      # Multi-base radix & 2's complement converter
│   │
│   └── utils/
│       ├── helpers.js           # Formatting, conversions, sanitization, toasts
│       └── storage.js           # LocalStorage persistence & JSON export/import
│
└── docs/
    ├── README.md                # Project overview and quick start guide
    ├── PROJECT_REPORT.md        # Formal academic submission report
    ├── ARCHITECTURE.md          # System architecture and simulation models
    ├── MODULE_DOCUMENTATION.md  # Detailed API and component documentation
    ├── TEST_CASES.md            # Academic verification test suite
    └── VIVA_QUESTIONS.md        # Viva Voce preparation Q&A guide
```

---

## 🎓 Academic Integrity & Validation

- All mathematical formulas (AMAT, Parity, 2's complement overflow, Boolean logic) are implemented deterministically from first principles.
- Heuristics in the Inefficiency Detector are presented with estimated savings and explicitly documented as educational heuristics.
- No external heavy CDN libraries are strictly required; fallback Canvas and SVG renderers ensure 100% offline functionality.
