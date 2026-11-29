# ACADEMIC PROJECT REPORT
## Title: CPU DETECTIVE X — Advanced Computer System Architecture Visualization & Simulation Platform
**Course**: Computer System Architecture (CSA) / Microprocessor Systems  
**Evaluation Level**: Senior Undergraduate / Engineering Laboratory Evaluation  

---

## 1. ABSTRACT
Modern computing education frequently suffers from a severe abstraction barrier: students memorize microprocessor assembly instructions, truth tables, and cache formulas without being able to visualize the underlying physical signals, register-transfer micro-operations, and memory bus transactions.

**CPU Detective X** resolves this challenge by providing an integrated, browser-native Computer System Architecture simulation environment. The platform incorporates:
1. A cycle-accurate Intel 8085 execution simulator equipped with an intelligent 6-rule heuristic inefficiency diagnostic engine.
2. An interactive Digital Logic Laboratory featuring IEEE standard logic gates, 9 fundamental combinational circuits, and a live topological wire routing canvas.
3. An educational Von Neumann datapath and control unit visualizer demonstrating the Fetch-Decode-Execute micro-sequence.
4. A configurable cache memory hierarchy simulator supporting Direct-Mapped, Set-Associative, and Fully Associative mapping with LRU/FIFO eviction and dynamic AMAT calculations.
5. An interactive 8-bit Arithmetic Logic Unit (ALU) displaying synchronized radix representations and bit-level carry-ripple propagation.
6. A side-by-side assembly program comparison benchmarker.

Built entirely using standard HTML5, CSS3, and Vanilla JavaScript (ES6+), the system executes client-side without compilation steps or third-party server backends.

---

## 2. INTRODUCTION & PROBLEM STATEMENT
Microprocessor education typically relies on command-line terminal emulators or static textbook schematics. While terminal emulators provide raw hex dumps, they fail to reveal:
- How individual machine cycles ($T$-states) accumulate.
- Why common coding anti-patterns degrade performance.
- How signals physically route through buses during the instruction lifecycle.
- How memory access addresses split into Tag, Index, and Offset bits to index cache SRAM.

### Project Objectives
- **Empirical Understanding**: Enable students to step through micro-operations and view immediate register and bus state transitions.
- **Optimization Heuristics**: Detect assembly inefficiencies in student programs and provide actionable guidance on code size and cycle savings.
- **Seamless Accessibility**: Require zero npm installations, build steps, or backend databases. Runs out-of-the-box via VS Code Live Server or standard browsers.

---

## 3. SYSTEM ARCHITECTURE & COMPONENT DESIGN

The application follows a strictly modular Model-View-Controller (MVC) paradigm:

```
[UI Layer: Ultimate Red Neon Engineering SPA (HTML5/CSS3)]
               │
               ▼
[Routing & State: Navigation & StorageManager (LocalStorage)]
   │           │               │              │             │
   ▼           ▼               ▼              ▼             ▼
[8085 Engine] [Logic Lab]   [Datapath Sim] [Cache Sim]   [ALU Engine]
   │           │               │              │             │
[Parser &     [Combinational [Tri-state     [LRU/FIFO &   [Ripple Adder
 Heuristics]   & Builder]      Buses]         AMAT Model]   & Flags]
```

### 3.1 8085 Assembly Parser & Execution Engine
The parser conducts a two-pass lexical and semantic analysis:
1. **Pass 1**: Strips comments, identifies labels, allocates instruction memory addresses, and calculates instruction byte sizes.
2. **Pass 2**: Validates operands against valid general-purpose registers (`A, B, C, D, E, H, L, M`), register pairs (`B, D, H, SP`), immediate bounds (`00H - FFH`), and resolves label addresses.

The execution engine maintains hardware-accurate representations of:
- General Purpose Registers: $A, B, C, D, E, H, L \in [0, 255]$
- Condition Flags: Sign ($S$), Zero ($Z$), Auxiliary Carry ($AC$), Parity ($P$), Carry ($CY$)
- Virtual Memory: $64\text{ KB}$ contiguous array ($0000\text{H} - \text{FFFFH}$)
- Trace Buffer: Records exact machine cycles, $T$-states, and memory bus operations for every step.

---

## 4. INTELLIGENT INEFFICIENCY DETECTION HEURISTICS

The CPU Detective X diagnostic engine evaluates assembly ASTs against six classical academic anti-patterns:

| Rule ID | Anti-Pattern | Inefficient Example | Optimized Alternative | Theoretical Savings |
|---|---|---|---|---|
| **RULE 1** | Redundant Inverse Move | `MOV B, A` $\rightarrow$ `MOV A, B` | Remove second instruction | $1\text{ Byte}$, $4\text{ }T$-states |
| **RULE 2** | Suboptimal Accumulator Zeroing | `MVI A, 00H` | `XRA A` | $1\text{ Byte}$ (50%), $3\text{ }T$-states (43%) |
| **RULE 3** | Redundant Memory Reload | `STA 2050H` $\rightarrow$ `LDA 2050H` | Remove redundant reload | $3\text{ Bytes}$, $13\text{ }T$-states |
| **RULE 4** | Redundant Comparison after Decrement | `DCR C` $\rightarrow$ `CPI 00H` $\rightarrow$ `JNZ` | `DCR C` $\rightarrow$ `JNZ` | $2\text{ Bytes}$, $7\text{ }T$-states / iteration |
| **RULE 5** | Unreachable Dead Code | Instructions after unconditional `JMP`/`HLT` | Delete or add label | 1–3 Bytes per dead instruction |
| **RULE 6** | Inefficient 16-bit Pointer Increment | `MOV A, L` $\rightarrow$ `ADI 1` $\rightarrow$ `MOV L, A` | `INX H` | $3\text{ Bytes}$ (75%), $9\text{ }T$-states (60%) |

---

## 5. EXPERIMENTAL RESULTS & BENCHMARKING

Using the Program Comparison Module, we compared the unoptimized diagnostic benchmark against its optimized counterpart:

| Benchmark Metric | Program A (Baseline) | Program B (Optimized) | Empirical Improvement |
|---|---|---|---|
| **Program Size** | 22 Bytes | 10 Bytes | **-54.5% Code Footprint** |
| **Dynamic Steps** | 16 Steps | 9 Steps | **-43.8% Steps** |
| **Total T-States** | 98 T-states | 45 T-states | **-54.1% Clock Duration** |
| **Memory Bus Accesses** | 6 Read/Write Operations | 1 Write Operation | **-83.3% Bus Contention** |

---

## 6. CONCLUSION
CPU Detective X successfully modernizes computer architecture pedagogy. By combining cycle-accurate simulation with intuitive scientific visual design, live signal tracing, and automated anti-pattern diagnostics, it bridges the gap between hardware theory and practical software engineering.
