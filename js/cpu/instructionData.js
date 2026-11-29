/**
 * CPU DETECTIVE X — 8085 Instruction Set Database
 * Comprehensive reference for bytes, machine cycles, T-states, flags, and descriptions.
 * Academically validated based on Intel 8085 Microprocessor Architecture Manual.
 */

const INSTRUCTION_DATA = {
  // --- DATA TRANSFER GROUP ---
  'MOV': {
    category: 'Data Transfer',
    bytes: 1,
    cycles: 1, // 1 Fetch for Reg-Reg, 2 for Reg-M or M-Reg
    tStates: 4, // 4 for Reg-Reg, 7 for Reg-M or M-Reg
    flags: 'None',
    description: 'Move data between registers or between register and memory.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (dest, src) => (dest === 'M' || src === 'M') ? 2 : 1,
    tStatesFn: (dest, src) => (dest === 'M' || src === 'M') ? 7 : 4
  },
  'MVI': {
    category: 'Data Transfer',
    bytes: 2,
    cycles: 2, // 2 for Reg, 3 for M
    tStates: 7, // 7 for Reg, 10 for M
    flags: 'None',
    description: 'Move immediate 8-bit data into register or memory.',
    addressing: 'Immediate / Immediate Indirect',
    cyclesFn: (dest) => dest === 'M' ? 3 : 2,
    tStatesFn: (dest) => dest === 'M' ? 10 : 7
  },
  'LXI': {
    category: 'Data Transfer',
    bytes: 3,
    cycles: 3,
    tStates: 10,
    flags: 'None',
    description: 'Load immediate 16-bit data into register pair.',
    addressing: 'Immediate'
  },
  'LDA': {
    category: 'Data Transfer',
    bytes: 3,
    cycles: 4,
    tStates: 13,
    flags: 'None',
    description: 'Load Accumulator directly from memory address.',
    addressing: 'Direct'
  },
  'STA': {
    category: 'Data Transfer',
    bytes: 3,
    cycles: 4,
    tStates: 13,
    flags: 'None',
    description: 'Store Accumulator directly into memory address.',
    addressing: 'Direct'
  },
  'LHLD': {
    category: 'Data Transfer',
    bytes: 3,
    cycles: 5,
    tStates: 16,
    flags: 'None',
    description: 'Load H and L registers directly from memory address and next address.',
    addressing: 'Direct'
  },
  'SHLD': {
    category: 'Data Transfer',
    bytes: 3,
    cycles: 5,
    tStates: 16,
    flags: 'None',
    description: 'Store H and L registers directly into memory address and next address.',
    addressing: 'Direct'
  },
  'LDAX': {
    category: 'Data Transfer',
    bytes: 1,
    cycles: 2,
    tStates: 7,
    flags: 'None',
    description: 'Load Accumulator indirect from memory pointed by B-C or D-E.',
    addressing: 'Register Indirect'
  },
  'STAX': {
    category: 'Data Transfer',
    bytes: 1,
    cycles: 2,
    tStates: 7,
    flags: 'None',
    description: 'Store Accumulator indirect into memory pointed by B-C or D-E.',
    addressing: 'Register Indirect'
  },
  'XCHG': {
    category: 'Data Transfer',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'None',
    description: 'Exchange contents of H-L pair with D-E pair.',
    addressing: 'Register'
  },

  // --- ARITHMETIC GROUP ---
  'ADD': {
    category: 'Arithmetic',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC, P, CY',
    description: 'Add register or memory contents to Accumulator.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (src) => src === 'M' ? 2 : 1,
    tStatesFn: (src) => src === 'M' ? 7 : 4
  },
  'ADI': {
    category: 'Arithmetic',
    bytes: 2,
    cycles: 2,
    tStates: 7,
    flags: 'S, Z, AC, P, CY',
    description: 'Add immediate 8-bit data to Accumulator.',
    addressing: 'Immediate'
  },
  'SUB': {
    category: 'Arithmetic',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC, P, CY',
    description: 'Subtract register or memory contents from Accumulator.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (src) => src === 'M' ? 2 : 1,
    tStatesFn: (src) => src === 'M' ? 7 : 4
  },
  'SUI': {
    category: 'Arithmetic',
    bytes: 2,
    cycles: 2,
    tStates: 7,
    flags: 'S, Z, AC, P, CY',
    description: 'Subtract immediate 8-bit data from Accumulator.',
    addressing: 'Immediate'
  },
  'INR': {
    category: 'Arithmetic',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC, P (CY unaffected)',
    description: 'Increment register or memory contents by 1.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (reg) => reg === 'M' ? 3 : 1,
    tStatesFn: (reg) => reg === 'M' ? 10 : 4
  },
  'DCR': {
    category: 'Arithmetic',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC, P (CY unaffected)',
    description: 'Decrement register or memory contents by 1.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (reg) => reg === 'M' ? 3 : 1,
    tStatesFn: (reg) => reg === 'M' ? 10 : 4
  },
  'INX': {
    category: 'Arithmetic',
    bytes: 1,
    cycles: 1,
    tStates: 6,
    flags: 'None',
    description: 'Increment 16-bit register pair (B, D, H, SP) by 1.',
    addressing: 'Register'
  },
  'DCX': {
    category: 'Arithmetic',
    bytes: 1,
    cycles: 1,
    tStates: 6,
    flags: 'None',
    description: 'Decrement 16-bit register pair (B, D, H, SP) by 1.',
    addressing: 'Register'
  },
  'DAD': {
    category: 'Arithmetic',
    bytes: 1,
    cycles: 3,
    tStates: 10,
    flags: 'CY only',
    description: 'Add 16-bit register pair to H-L pair.',
    addressing: 'Register'
  },

  // --- LOGICAL GROUP ---
  'ANA': {
    category: 'Logical',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC=1, P, CY=0',
    description: 'Logical AND register or memory with Accumulator.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (src) => src === 'M' ? 2 : 1,
    tStatesFn: (src) => src === 'M' ? 7 : 4
  },
  'ANI': {
    category: 'Logical',
    bytes: 2,
    cycles: 2,
    tStates: 7,
    flags: 'S, Z, AC=1, P, CY=0',
    description: 'Logical AND immediate 8-bit data with Accumulator.',
    addressing: 'Immediate'
  },
  'ORA': {
    category: 'Logical',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC=0, P, CY=0',
    description: 'Logical OR register or memory with Accumulator.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (src) => src === 'M' ? 2 : 1,
    tStatesFn: (src) => src === 'M' ? 7 : 4
  },
  'ORI': {
    category: 'Logical',
    bytes: 2,
    cycles: 2,
    tStates: 7,
    flags: 'S, Z, AC=0, P, CY=0',
    description: 'Logical OR immediate 8-bit data with Accumulator.',
    addressing: 'Immediate'
  },
  'XRA': {
    category: 'Logical',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC=0, P, CY=0',
    description: 'Logical Exclusive-OR register or memory with Accumulator.',
    addressing: 'Register / Register Indirect',
    cyclesFn: (src) => src === 'M' ? 2 : 1,
    tStatesFn: (src) => src === 'M' ? 7 : 4
  },
  'XRI': {
    category: 'Logical',
    bytes: 2,
    cycles: 2,
    tStates: 7,
    flags: 'S, Z, AC=0, P, CY=0',
    description: 'Logical Exclusive-OR immediate 8-bit data with Accumulator.',
    addressing: 'Immediate'
  },
  'CMA': {
    category: 'Logical',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'None',
    description: 'Complement Accumulator (1s complement).',
    addressing: 'Implied'
  },
  'CMP': {
    category: 'Logical',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'S, Z, AC, P, CY',
    description: 'Compare register or memory with Accumulator (A - Reg/Mem).',
    addressing: 'Register / Register Indirect',
    cyclesFn: (src) => src === 'M' ? 2 : 1,
    tStatesFn: (src) => src === 'M' ? 7 : 4
  },
  'CPI': {
    category: 'Logical',
    bytes: 2,
    cycles: 2,
    tStates: 7,
    flags: 'S, Z, AC, P, CY',
    description: 'Compare immediate 8-bit data with Accumulator (A - data).',
    addressing: 'Immediate'
  },
  'RLC': {
    category: 'Logical',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'CY only',
    description: 'Rotate Accumulator left through carry bit 7 to bit 0 and CY.',
    addressing: 'Implied'
  },
  'RRC': {
    category: 'Logical',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'CY only',
    description: 'Rotate Accumulator right through carry bit 0 to bit 7 and CY.',
    addressing: 'Implied'
  },

  // --- BRANCHING GROUP ---
  'JMP': {
    category: 'Branching',
    bytes: 3,
    cycles: 3,
    tStates: 10,
    flags: 'None',
    description: 'Jump unconditionally to 16-bit memory address.',
    addressing: 'Immediate'
  },
  'JZ': {
    category: 'Branching',
    bytes: 3,
    cycles: 3,
    tStates: 10, // 7 if condition false, 10 if true
    flags: 'None',
    description: 'Jump if Zero flag is set (Z = 1).',
    addressing: 'Immediate',
    tStatesFn: (taken) => taken ? 10 : 7,
    cyclesFn: (taken) => taken ? 3 : 2
  },
  'JNZ': {
    category: 'Branching',
    bytes: 3,
    cycles: 3,
    tStates: 10,
    flags: 'None',
    description: 'Jump if Zero flag is reset (Z = 0).',
    addressing: 'Immediate',
    tStatesFn: (taken) => taken ? 10 : 7,
    cyclesFn: (taken) => taken ? 3 : 2
  },
  'JC': {
    category: 'Branching',
    bytes: 3,
    cycles: 3,
    tStates: 10,
    flags: 'None',
    description: 'Jump if Carry flag is set (CY = 1).',
    addressing: 'Immediate',
    tStatesFn: (taken) => taken ? 10 : 7,
    cyclesFn: (taken) => taken ? 3 : 2
  },
  'JNC': {
    category: 'Branching',
    bytes: 3,
    cycles: 3,
    tStates: 10,
    flags: 'None',
    description: 'Jump if Carry flag is reset (CY = 0).',
    addressing: 'Immediate',
    tStatesFn: (taken) => taken ? 10 : 7,
    cyclesFn: (taken) => taken ? 3 : 2
  },
  'JP': {
    category: 'Branching',
    bytes: 3,
    cycles: 3,
    tStates: 10,
    flags: 'None',
    description: 'Jump if Sign flag is reset / Positive (S = 0).',
    addressing: 'Immediate',
    tStatesFn: (taken) => taken ? 10 : 7,
    cyclesFn: (taken) => taken ? 3 : 2
  },
  'JM': {
    category: 'Branching',
    bytes: 3,
    cycles: 3,
    tStates: 10,
    flags: 'None',
    description: 'Jump if Sign flag is set / Minus (S = 1).',
    addressing: 'Immediate',
    tStatesFn: (taken) => taken ? 10 : 7,
    cyclesFn: (taken) => taken ? 3 : 2
  },

  // --- CONTROL / MACHINE GROUP ---
  'HLT': {
    category: 'Machine Control',
    bytes: 1,
    cycles: 1,
    tStates: 5,
    flags: 'None',
    description: 'Halt processor execution until interrupt or reset.',
    addressing: 'Implied'
  },
  'NOP': {
    category: 'Machine Control',
    bytes: 1,
    cycles: 1,
    tStates: 4,
    flags: 'None',
    description: 'No operation. Consumes 4 T-states.',
    addressing: 'Implied'
  }
};

window.INSTRUCTION_DATA = INSTRUCTION_DATA;
