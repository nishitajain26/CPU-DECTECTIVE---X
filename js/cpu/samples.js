/**
 * CPU DETECTIVE X — Curated 8085 Sample Programs
 * Standard academic benchmarks, optimization case studies, and algorithm implementations.
 */

const CPU_SAMPLES = {
  'inefficient_demo': {
    title: 'Inefficiency Diagnostic Demo (All 6 Anti-Patterns)',
    description: 'Demonstrates 6 classic assembly inefficiencies detected by CPU Detective X.',
    memoryPreloads: { '2050H': 0x42 },
    code: `; =======================================================
; CPU DETECTIVE X: 8085 Inefficiency Demonstration
; This benchmark triggers all 6 heuristic analysis rules.
; =======================================================

        ; RULE 2: Suboptimal Accumulator Zeroing
        MVI A, 00H          ; [Suboptimal]: Use 'XRA A' (1B, 4T vs 2B, 7T)

        ; RULE 1: Redundant Register Move
        MOV B, A            ; Copy A to B
        MOV A, B            ; [Redundant]: Inverse move has zero effect!

        ; RULE 3: Redundant Memory Reload
        STA 2050H           ; Save A into memory
        LDA 2050H           ; [Redundant]: A already contains this value!

        ; RULE 4: Redundant CPI 00H after Decrement
        MVI C, 03H          ; Initialize loop counter
COUNT_LOOP:
        DCR C               ; Decrement counter (automatically sets Z flag!)
        CPI 00H             ; [Redundant]: Unnecessary comparison!
        JNZ COUNT_LOOP      ; Branch while C != 0

        ; RULE 6: Inefficient Pointer Increment
        MOV A, L
        ADI 01H
        MOV L, A            ; [Inefficient]: 3 instructions vs 1 'INX H'

        HLT                 ; Halt system

        ; RULE 5: Unreachable Dead Code
        MVI D, 99H          ; [Dead Code]: Never executed after HLT
        MOV E, D`
  },

  'optimized_demo': {
    title: 'Optimized Equivalent of Diagnostic Demo',
    description: 'The clean, optimal equivalent of the diagnostic demo with zero anti-patterns.',
    memoryPreloads: {},
    code: `; =======================================================
; CPU DETECTIVE X: Fully Optimized Equivalent
; Zero anti-patterns detected. Minimal bytes and T-states.
; =======================================================

        XRA A               ; Optimized zeroing: 1 Byte, 4 T-states, CY=0
        MOV B, A            ; Initialize B with 0
        STA 2050H           ; Store once (no redundant reload)

        MVI C, 03H          ; Loop counter = 3
COUNT_LOOP:
        DCR C               ; Decrement counter (Z flag updated directly)
        JNZ COUNT_LOOP      ; Direct test of Z flag

        INX H               ; 16-bit pointer increment in 1 Byte, 6 T-states

        HLT                 ; Clean halt with no trailing dead code`
  },

  'array_sum': {
    title: 'Array Summation via Memory Pointer',
    description: 'Calculates sum of 5 numbers from 2050H-2054H and writes sum to 2060H.',
    memoryPreloads: {
      '2050H': 0x05,
      '2051H': 0x0C,
      '2052H': 0x08,
      '2053H': 0x0F,
      '2054H': 0x02
    },
    code: `; =======================================================
; 8085 Program: Array Summation
; Memory 2050H-2054H contains: 05H, 0CH, 08H, 0FH, 02H
; Final Sum is stored at 2060H
; =======================================================

        LXI H, 2050H        ; HL points to base address of array
        MVI C, 05H          ; C holds element count (5)
        XRA A               ; Initialize Sum (Accumulator) = 0

SUM_LOOP:
        ADD M               ; A = A + Memory[HL]
        INX H               ; Advance pointer to next byte
        DCR C               ; Decrement remaining count
        JNZ SUM_LOOP        ; Continue until C becomes 0

        STA 2060H           ; Save final total to 2060H
        HLT                 ; End of program`
  },

  'find_max': {
    title: 'Find Maximum Value in 5-Byte Array',
    description: 'Scans array at 2050H and places largest element at 2060H.',
    memoryPreloads: {
      '2050H': 0x1A,
      '2051H': 0x4E,
      '2052H': 0x22,
      '2053H': 0x7F,
      '2054H': 0x33
    },
    code: `; =======================================================
; 8085 Program: Find Maximum Element
; Scans 5 bytes starting at 2050H
; Result (largest byte) stored at 2060H
; =======================================================

        LXI H, 2050H        ; Pointer to array start
        MVI C, 04H          ; 4 comparisons required for 5 elements
        MOV A, M            ; Assume first element is max

CHECK_NEXT:
        INX H               ; Move to next element
        CMP M               ; Compare A with Memory[HL]
        JNC SKIP_UPDATE     ; If A >= M (CY=0), keep current max
        MOV A, M            ; Otherwise, update max: A = Memory[HL]

SKIP_UPDATE:
        DCR C               ; Decrement comparison counter
        JNZ CHECK_NEXT      ; Repeat for remaining elements

        STA 2060H           ; Store max value at 2060H
        HLT`
  },

  'multiplication': {
    title: '8-bit Multiplication by Repeated Addition',
    description: 'Multiplies byte at 2050H with byte at 2051H, result at 2060H.',
    memoryPreloads: {
      '2050H': 0x07,  // 7
      '2051H': 0x06   // 6 -> 7 x 6 = 42 (2AH)
    },
    code: `; =======================================================
; 8085 Program: Multiplication (Successive Addition)
; Multiplicand at 2050H, Multiplier at 2051H
; Product stored at 2060H
; =======================================================

        LDA 2050H           ; Load multiplicand
        MOV B, A            ; Store in register B
        LDA 2051H           ; Load multiplier
        MOV C, A            ; Store in counter C
        XRA A               ; Clear Product (A = 0)

        CPI 00H             ; Check if multiplier is 0
        JZ DONE

MULT_LOOP:
        ADD B               ; A = A + B
        DCR C               ; Counter = Counter - 1
        JNZ MULT_LOOP       ; Repeat until C = 0

DONE:
        STA 2060H           ; Store product (42 = 2AH)
        HLT`
  },

  'fibonacci': {
    title: 'Fibonacci Series Generator (6 Terms)',
    description: 'Generates first 6 terms (0, 1, 1, 2, 3, 5) starting at 2050H.',
    memoryPreloads: {},
    code: `; =======================================================
; 8085 Program: Fibonacci Series Generator
; Generates 6 terms at 2050H, 2051H, 2052H, 2053H, ...
; =======================================================

        LXI H, 2050H        ; Pointer to storage
        MVI C, 04H          ; Remaining terms after initial 2
        MVI D, 00H          ; First term F0 = 0
        MVI E, 01H          ; Second term F1 = 1

        MOV M, D            ; Store F0 at 2050H
        INX H
        MOV M, E            ; Store F1 at 2051H

FIBO_LOOP:
        INX H
        MOV A, D
        ADD E               ; Next term = D + E
        MOV M, A            ; Store next term
        MOV D, E            ; Shift terms: D = E
        MOV E, A            ; E = Next term
        DCR C
        JNZ FIBO_LOOP

        HLT`
  }
};

window.CPU_SAMPLES = CPU_SAMPLES;
