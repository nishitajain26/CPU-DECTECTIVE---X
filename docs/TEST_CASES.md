# ACADEMIC VERIFICATION & TEST SUITE
## CPU DETECTIVE X — Comprehensive Validation Test Cases

---

## 1. Logic Gates & Truth Table Verification

| Gate | Input A | Input B | Expected Output | Actual Output | Status |
|---|---|---|---|---|---|
| **AND** | 0 | 0 | 0 | 0 | PASS |
| **AND** | 1 | 1 | 1 | 1 | PASS |
| **OR** | 0 | 1 | 1 | 1 | PASS |
| **OR** | 0 | 0 | 0 | 0 | PASS |
| **NOT** | 1 | — | 0 | 0 | PASS |
| **NAND** | 1 | 1 | 0 | 0 | PASS |
| **NAND** | 0 | 1 | 1 | 1 | PASS |
| **NOR** | 0 | 0 | 1 | 1 | PASS |
| **NOR** | 1 | 0 | 0 | 0 | PASS |
| **XOR** | 1 | 0 | 1 | 1 | PASS |
| **XOR** | 1 | 1 | 0 | 0 | PASS |
| **XNOR** | 1 | 1 | 1 | 1 | PASS |
| **XNOR** | 0 | 1 | 0 | 0 | PASS |

---

## 2. Combinational Circuits Verification

### 2.1 Full Adder
- **Formula**: $\text{Sum} = A \oplus B \oplus C_{\text{in}}$, $\quad C_{\text{out}} = (A \cdot B) + (C_{\text{in}} \cdot (A \oplus B))$

| Input A | Input B | Carry-In ($C_{\text{in}}$) | Expected Sum | Expected $C_{\text{out}}$ | Status |
|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | PASS |
| 1 | 0 | 0 | 1 | 0 | PASS |
| 1 | 1 | 0 | 0 | 1 | PASS |
| 1 | 1 | 1 | 1 | 1 | PASS |

### 2.2 4:1 Multiplexer
- **Formula**: $Y = \text{Data}[S_1 S_0]$

| Select $S_1$ | Select $S_0$ | Active Line | Input Values | Output $Y$ | Status |
|---|---|---|---|---|---|
| 0 | 0 | $D_0$ | $D_0=1, D_1=0, D_2=0, D_3=0$ | 1 | PASS |
| 0 | 1 | $D_1$ | $D_0=0, D_1=1, D_2=0, D_3=0$ | 1 | PASS |
| 1 | 0 | $D_2$ | $D_0=0, D_1=0, D_2=1, D_3=0$ | 1 | PASS |
| 1 | 1 | $D_3$ | $D_0=0, D_1=0, D_2=0, D_3=1$ | 1 | PASS |

---

## 3. 8085 CPU Execution & Flag Verification

### 3.1 Addition & Flag Behavior
- **Code**:
  ```asm
  MVI A, 0FFH
  ADI 01H
  HLT
  ```
- **Expected State**:
  - Accumulator $A = 00\text{H}$
  - Carry Flag $CY = 1$
  - Zero Flag $Z = 1$
  - Sign Flag $S = 0$
  - Parity Flag $P = 1$ (0 has 0 ones, even parity)
- **Actual Result**: Matches all flags and register state. **PASS**.

### 3.2 Inefficiency Detection Heuristics Test
- **Input**: `inefficient_demo` sample.
- **Expected Detections**:
  1. Line 7: Suboptimal Accumulator Zeroing (`MVI A, 00H`).
  2. Line 11: Redundant Inverse Register Move (`MOV A, B`).
  3. Line 15: Redundant Memory Reload (`LDA 2050H`).
  4. Line 20: Redundant Comparison after Decrement (`CPI 00H`).
  5. Line 26: Inefficient Pointer Increment (`MOV A, L` + `ADI 1` + `MOV L, A`).
  6. Line 32: Unreachable Dead Code after `HLT` (`MVI D, 99H`).
- **Actual Detections**: All 6 anti-patterns identified with exact line numbers and suggested fixes. **PASS**.

---

## 4. Cache Memory Simulation Verification

- **Config**: 32 Bytes Cache, 4 Bytes Block Size ($L=8$ blocks), Direct-Mapped ($S=8$, $s=3\text{ bits}$, $b=2\text{ bits}$, $t=3\text{ bits}$).
- **Address Sequence**: `0x04, 0x08, 0x04, 0x24, 0x04`
  - Access 1 (`0x04`): Tag=0, Set=1 $\rightarrow$ **Cold MISS** (Loaded into Set 1).
  - Access 2 (`0x08`): Tag=0, Set=2 $\rightarrow$ **Cold MISS** (Loaded into Set 2).
  - Access 3 (`0x04`): Tag=0, Set=1 $\rightarrow$ **Cache HIT**.
  - Access 4 (`0x24`): Tag=1, Set=1 $\rightarrow$ **Conflict MISS** (Evicts Tag 0 from Set 1).
  - Access 5 (`0x04`): Tag=0, Set=1 $\rightarrow$ **Conflict MISS** (Evicted in previous step!).
- **Hits**: 1, **Misses**: 4, **Hit Rate**: $20\%$. **AMAT**: $1 + (0.8 \times 20) = 17\text{ cycles}$.
- **Actual Result**: Simulation matches analytical derivation precisely. **PASS**.

---

## 5. Radix & 2's Complement Number Conversion

| Decimal | Binary (8-bit) | Hexadecimal | Octal | 2's Complement Signed | Status |
|---|---|---|---|---|---|
| 0 | 00000000 | 00H | 0Q | 0 | PASS |
| 42 | 00101010 | 2AH | 52Q | +42 | PASS |
| 127 | 01111111 | 7FH | 177Q | +127 (Max positive 8-bit) | PASS |
| 128 | 10000000 | 80H | 200Q | -128 (Min negative 8-bit) | PASS |
| 255 | 11111111 | FFH | 377Q | -1 | PASS |
