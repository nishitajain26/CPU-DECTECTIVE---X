# MODULE DOCUMENTATION
## CPU DETECTIVE X — Subsystems, APIs & Component Reference

---

## 1. 8085 Execution Engine (`CPU8085Engine`)
**Location**: `js/cpu/engine.js`

### State Representation
- `registers`: Object mapping `{ A, B, C, D, E, H, L }` with values constrained to $[0, 255]$.
- `PC`: 16-bit unsigned Program Counter.
- `SP`: 16-bit unsigned Stack Pointer (initialized to `0xFFFF`).
- `flags`: Hardware condition flags `{ S, Z, AC, P, CY }`.
- `memory`: Virtual 64KB array (`Uint8Array(0x10000)`).
- `executionTrace`: Array of trace objects generated after each step.

### Methods
- `loadProgram(parsedProgram, memoryPreloads)`: Clears state, assigns instructions to addresses, and maps preloads.
- `step()`: Executes the single instruction located at current `PC`, updates state and flags, increments cycle counters, and logs trace entry.
- `run(limit = 3000)`: Loops `step()` until `halted === true` or limit is reached to guard against infinite loops.
- `resetState()`: Clears all registers, flags, and memory.

---

## 2. Inefficiency Detection Engine (`AssemblyAnalyzer`)
**Location**: `js/cpu/analysis.js`

### Methods
- `analyze(parsedProgram, engine)`: Produces static metrics, dynamic metrics, and array of detected anti-pattern findings.
- `detectInefficiencies(parsedProgram)`: Evaluates parsed instruction sequence against rules 1 through 6. Returns structured objects containing:
  - `ruleId`: String identifier.
  - `ruleName`: Descriptive human-readable rule name.
  - `severity`: `'High' | 'Medium' | 'Low'`.
  - `line`: Source line number.
  - `codeSnippet`: Exact code excerpt.
  - `explanation`: Architectural reasoning for the inefficiency.
  - `suggestion`: Concrete code optimization recommendation.
  - `costDiff`: Byte and $T$-state savings.

---

## 3. Interactive Logic Gate Laboratory (`LogicGateLab`)
**Location**: `js/logic/gates.js`

### Methods
- `setGate(gateName)`: Selects active gate (`AND, OR, NOT, NAND, NOR, XOR, XNOR`).
- `toggleInputA()` / `toggleInputB()`: Inverts input levels between $0$ and $1$.
- `getOutput()`: Computes deterministic logic output.
- `render()`: Updates the interactive SVG diagram, truth table with highlighted active row, and CMOS theoretical notes.

---

## 4. Visual Circuit Builder (`CircuitBuilder`)
**Location**: `js/logic/circuitBuilder.js`

### Methods
- `addNode(type, x, y)`: Instantiates a gate, input switch, or LED probe onto the canvas.
- `connect(fromNode, fromPin, toNode, toPin)`: Routes a directional signal wire between two pins.
- `toggleSwitch(nodeId)`: Flips switch output and propagates signals topologically.
- `evaluate()`: Evaluates the directed acyclic graph (DAG) iteratively until signal equilibrium is achieved.
- `loadPreset(presetName)`: Loads multi-gate assemblies (e.g. Half Adder, XOR synthesized from 4 NAND gates).

---

## 5. Cache Memory Simulator (`CacheSimulator`)
**Location**: `js/memory/cacheSimulator.js`

### Methods
- `reconfigure()`: Recalculates cache blocks, sets, and address bit splits (Tag, Index, Offset) upon parameter change.
- `access(addr)`: Decomposes address, queries target set, records Hit or Miss, applies LRU/FIFO eviction, and calculates AMAT.
- `loadPresetTrace(presetName)`: Ingests address sequences demonstrating spatial locality, loops, or cache thrashing.

---

## 6. 8-bit ALU Playground (`ALUPlayground`)
**Location**: `js/alu/alu.js`

### Methods
- `toggleBitA(bitIdx)` / `toggleBitB(bitIdx)`: Flips individual bits on Operands A and B.
- `setOperation(opKey)`: Selects arithmetic, logical, or shift operation.
- `computeResult()`: Generates 8-bit output, full flag register (CY, Z, S, P, OV, AC), and ripple adder carry trace.
