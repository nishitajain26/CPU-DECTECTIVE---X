# SYSTEM ARCHITECTURE SPECIFICATION
## CPU DETECTIVE X — Microarchitecture & Simulation Mathematical Model

---

## 1. Top-Level Architectural Hierarchy

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CPU DETECTIVE X APPLICATION                     │
├────────────────────────────────┬───────────────────────────────────────┤
│           FRONTEND             │              SIMULATION ENGINES       │
│  - Black & Red Neon System     │ - CPU8085Engine                      │
│  - SPA Hash Router             │  - AssemblyParser & Analyzer          │
│  - Technical Engineering UI    │  - LogicGateLab & CircuitBuilder      │
│  - Precision SVG Microchip Core│  - CacheSimulator (Direct/Set/Full)   │
│  - LocalStorage Vault Manager  │  - ALUPlayground & Carry Ripple       │
└────────────────────────────────┴───────────────────────────────────────┘
```

---

## 2. Memory Hierarchy & Cache Mathematical Model

### 2.1 Cache Parameters
- Address bit width: $m = 8\text{ bits}$ (Address space: $00\text{H} - \text{FFH} = 256\text{ bytes}$)
- Cache capacity: $C\text{ bytes}$
- Block (line) size: $B\text{ bytes}$
- Total number of cache lines (blocks):
  $$L = \frac{C}{B}$$
- Associativity degree: $k$ ($k=1$ for Direct-Mapped, $k=2$ for 2-Way, $k=L$ for Fully Associative)
- Number of Sets:
  $$S = \frac{L}{k}$$

### 2.2 Address Bit Decomposition
An arbitrary memory address $A$ is split into three contiguous bitfields:

$$\underbrace{A_{7} \dots A_{b+s}}_{\text{Tag bits } (t)} \quad \underbrace{A_{b+s-1} \dots A_{b}}_{\text{Set Index bits } (s)} \quad \underbrace{A_{b-1} \dots A_{0}}_{\text{Block Offset bits } (b)}$$

Where:
- Offset bit width: $b = \log_2(B)$
- Index bit width: $s = \log_2(S)$
- Tag bit width: $t = m - (s + b)$

### 2.3 Average Memory Access Time (AMAT)
$$\text{AMAT} = T_{\text{hit}} + (M_{\text{rate}} \times T_{\text{penalty}})$$
Where:
- $T_{\text{hit}}$ = L1 Hit latency (Default: 1 clock cycle)
- $M_{\text{rate}} = \frac{\text{Misses}}{\text{Total Accesses}}$
- $T_{\text{penalty}}$ = Miss penalty (Main memory access delay, Default: 20 clock cycles)

---

## 3. ALU Condition Flag Equations

Given 8-bit operands $A$ and $B$, resulting in 8-bit output $R$:

1. **Zero Flag ($Z$)**:
   $$Z = \begin{cases} 1 & \text{if } R = 0x00 \\ 0 & \text{otherwise} \end{cases}$$

2. **Sign Flag ($S$)**:
   $$S = R_7 \quad (\text{MSB of } R)$$

3. **Parity Flag ($P$)**:
   $$P = \begin{cases} 1 & \text{if } \sum_{i=0}^7 R_i \equiv 0 \pmod 2 \quad (\text{Even parity}) \\ 0 & \text{otherwise} \end{cases}$$

4. **Carry Flag ($CY$) for Addition**:
   $$CY = \begin{cases} 1 & \text{if } A + B > 255 \\ 0 & \text{otherwise} \end{cases}$$

5. **Borrow ($CY$) for Subtraction**:
   $$CY = \begin{cases} 1 & \text{if } A < B \\ 0 & \text{otherwise} \end{cases}$$

6. **Signed Overflow ($OV$)**:
   $$OV = (A_7 \land B_7 \land \overline{R_7}) \lor (\overline{A_7} \land \overline{B_7} \land R_7)$$

7. **Auxiliary Carry ($AC$)**:
   $$AC = \begin{cases} 1 & \text{if } (A_{3..0} + B_{3..0}) > 15 \\ 0 & \text{otherwise} \end{cases}$$

---

## 4. Von Neumann Datapath State Transitions

The execution cycle models the classical 3-bus architecture:
1. **Fetch Phase**:
   - $T_1: \text{MAR} \leftarrow \text{PC}$
   - $T_2: \text{MDR} \leftarrow \text{Memory}[\text{MAR}]$
   - $T_3: \text{IR} \leftarrow \text{MDR}, \quad \text{PC} \leftarrow \text{PC} + 1$
2. **Decode Phase**:
   - $T_4: \text{Control Unit} \leftarrow \text{Decode}(\text{IR})$
3. **Execute Phase**:
   - $T_5$: Source register placed onto internal bus $\rightarrow$ ALU operand input
   - $T_6$: ALU computes result $\rightarrow$ Written to Accumulator / Register, Flags updated.
