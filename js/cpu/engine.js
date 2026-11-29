/**
 * CPU DETECTIVE X — 8085 Execution Engine
 * Cycle-accurate educational simulator with deterministic state transitions,
 * full flag computation (S, Z, AC, P, CY), memory tracking, and execution trace recording.
 */

class CPU8085Engine {
  constructor() {
    this.resetState();
  }

  resetState() {
    // 8-bit General Purpose Registers
    this.registers = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      E: 0,
      H: 0,
      L: 0
    };

    // 16-bit Special Registers
    this.PC = 0x2000;
    this.SP = 0xFFFF;

    // 5 Hardware Flags
    this.flags = {
      S: 0,   // Sign
      Z: 0,   // Zero
      AC: 0,  // Auxiliary Carry
      P: 0,   // Parity
      CY: 0   // Carry
    };

    // 64KB Virtual Memory Map
    this.memory = new Uint8Array(0x10000);

    // Execution control
    this.halted = false;
    this.stepCount = 0;
    this.maxSteps = 3000;
    this.totalCycles = 0;
    this.totalTStates = 0;

    // Active program references
    this.parsedProgram = null;
    this.addressToInstruction = new Map();
    this.executionTrace = [];
    this.memoryAccessLog = []; // { type: 'R' | 'W', addr, value }
  }

  /**
   * Load parsed program AST and initialize memory
   */
  loadProgram(parsedProgram, memoryPreloads = {}) {
    this.resetState();
    this.parsedProgram = parsedProgram;
    this.PC = parsedProgram.baseAddress;

    // Map instructions by memory address
    for (const inst of parsedProgram.instructions) {
      this.addressToInstruction.set(inst.address, inst);
    }

    // Apply any initial memory presets (e.g. data arrays)
    for (const [addrStr, val] of Object.entries(memoryPreloads)) {
      const addr = Helpers.parseNumber(addrStr) & 0xFFFF;
      this.memory[addr] = (val || 0) & 0xFF;
    }
  }

  /**
   * Get 16-bit register pair value
   */
  getPair(rp) {
    switch (rp) {
      case 'B': return (this.registers.B << 8) | this.registers.C;
      case 'D': return (this.registers.D << 8) | this.registers.E;
      case 'H': return (this.registers.H << 8) | this.registers.L;
      case 'SP': return this.SP;
      default: return 0;
    }
  }

  /**
   * Set 16-bit register pair value
   */
  setPair(rp, val16) {
    val16 = val16 & 0xFFFF;
    switch (rp) {
      case 'B':
        this.registers.B = (val16 >> 8) & 0xFF;
        this.registers.C = val16 & 0xFF;
        break;
      case 'D':
        this.registers.D = (val16 >> 8) & 0xFF;
        this.registers.E = val16 & 0xFF;
        break;
      case 'H':
        this.registers.H = (val16 >> 8) & 0xFF;
        this.registers.L = val16 & 0xFF;
        break;
      case 'SP':
        this.SP = val16;
        break;
    }
  }

  /**
   * Read register or memory pointer 'M'
   */
  getRegisterOrMem(target) {
    if (target === 'M') {
      const addr = this.getPair('H');
      const val = this.memory[addr];
      this.memoryAccessLog.push({ type: 'R', addr, value: val });
      return val;
    }
    return this.registers[target] !== undefined ? this.registers[target] : 0;
  }

  /**
   * Write register or memory pointer 'M'
   */
  setRegisterOrMem(target, val8) {
    val8 = val8 & 0xFF;
    if (target === 'M') {
      const addr = this.getPair('H');
      this.memory[addr] = val8;
      this.memoryAccessLog.push({ type: 'W', addr, value: val8 });
      return;
    }
    if (this.registers[target] !== undefined) {
      this.registers[target] = val8;
    }
  }

  /**
   * Compute standard arithmetic flags: S, Z, AC, P, CY
   */
  updateArithmeticFlags(result, prevA, operand, isSub = false) {
    const rawResult = result;
    const res8 = result & 0xFF;

    this.flags.S = (res8 & 0x80) ? 1 : 0;
    this.flags.Z = (res8 === 0) ? 1 : 0;
    this.flags.P = Helpers.calculateParity(res8);

    if (!isSub) {
      this.flags.CY = rawResult > 0xFF ? 1 : 0;
      this.flags.AC = ((prevA & 0x0F) + (operand & 0x0F) > 0x0F) ? 1 : 0;
    } else {
      this.flags.CY = rawResult < 0 ? 1 : 0;
      this.flags.AC = ((prevA & 0x0F) < (operand & 0x0F)) ? 1 : 0;
    }
  }

  /**
   * Execute single instruction step
   * @returns {Object|null} Execution trace entry or null if halted
   */
  step() {
    if (this.halted) return null;

    if (this.stepCount >= this.maxSteps) {
      this.halted = true;
      throw new Error(`Execution halted: maximum limit of ${this.maxSteps} steps reached. Possible infinite loop.`);
    }

    const currentPC = this.PC;
    const inst = this.addressToInstruction.get(currentPC);

    if (!inst) {
      this.halted = true;
      throw new Error(`Execution error: No instruction found at memory address ${Helpers.toHex16(currentPC)}H.`);
    }

    // Snapshot state before step
    const regBefore = { ...this.registers };
    const flagsBefore = { ...this.flags };
    const stepMemoryOps = [];
    let branchTaken = false;
    let nextPC = currentPC + inst.byteSize;
    let stepExplanation = '';

    const { mnemonic, operands } = inst;

    switch (mnemonic) {
      case 'MOV': {
        const [dest, src] = operands;
        const val = this.getRegisterOrMem(src);
        this.setRegisterOrMem(dest, val);
        stepExplanation = `Copied ${Helpers.toHex8(val)}H from ${src} to ${dest}.`;
        break;
      }
      case 'MVI': {
        const [dest] = operands;
        const val = inst.resolvedData;
        this.setRegisterOrMem(dest, val);
        stepExplanation = `Loaded immediate ${Helpers.toHex8(val)}H into ${dest}.`;
        break;
      }
      case 'LXI': {
        const [rp] = operands;
        const addr = inst.resolvedAddress;
        this.setPair(rp, addr);
        stepExplanation = `Loaded 16-bit value ${Helpers.toHex16(addr)}H into pair ${rp}.`;
        break;
      }
      case 'LDA': {
        const addr = inst.resolvedAddress;
        const val = this.memory[addr];
        this.registers.A = val;
        stepMemoryOps.push({ type: 'R', addr, value: val });
        stepExplanation = `Loaded Accumulator directly from memory [${Helpers.toHex16(addr)}H] = ${Helpers.toHex8(val)}H.`;
        break;
      }
      case 'STA': {
        const addr = inst.resolvedAddress;
        const val = this.registers.A;
        this.memory[addr] = val;
        stepMemoryOps.push({ type: 'W', addr, value: val });
        stepExplanation = `Stored Accumulator (${Helpers.toHex8(val)}H) to memory [${Helpers.toHex16(addr)}H].`;
        break;
      }
      case 'LHLD': {
        const addr = inst.resolvedAddress;
        this.registers.L = this.memory[addr];
        this.registers.H = this.memory[(addr + 1) & 0xFFFF];
        stepMemoryOps.push({ type: 'R', addr, value: this.registers.L });
        stepMemoryOps.push({ type: 'R', addr: (addr + 1) & 0xFFFF, value: this.registers.H });
        stepExplanation = `Loaded HL directly from [${Helpers.toHex16(addr)}H] = ${Helpers.toHex16(this.getPair('H'))}H.`;
        break;
      }
      case 'SHLD': {
        const addr = inst.resolvedAddress;
        this.memory[addr] = this.registers.L;
        this.memory[(addr + 1) & 0xFFFF] = this.registers.H;
        stepMemoryOps.push({ type: 'W', addr, value: this.registers.L });
        stepMemoryOps.push({ type: 'W', addr: (addr + 1) & 0xFFFF, value: this.registers.H });
        stepExplanation = `Stored HL (${Helpers.toHex16(this.getPair('H'))}H) to memory [${Helpers.toHex16(addr)}H].`;
        break;
      }
      case 'LDAX': {
        const rp = operands[0];
        const addr = this.getPair(rp);
        const val = this.memory[addr];
        this.registers.A = val;
        stepMemoryOps.push({ type: 'R', addr, value: val });
        stepExplanation = `Loaded A indirect from [${Helpers.toHex16(addr)}H] = ${Helpers.toHex8(val)}H.`;
        break;
      }
      case 'STAX': {
        const rp = operands[0];
        const addr = this.getPair(rp);
        const val = this.registers.A;
        this.memory[addr] = val;
        stepMemoryOps.push({ type: 'W', addr, value: val });
        stepExplanation = `Stored A (${Helpers.toHex8(val)}H) indirect to [${Helpers.toHex16(addr)}H].`;
        break;
      }
      case 'XCHG': {
        const hVal = this.registers.H;
        const lVal = this.registers.L;
        this.registers.H = this.registers.D;
        this.registers.L = this.registers.E;
        this.registers.D = hVal;
        this.registers.E = lVal;
        stepExplanation = `Exchanged HL (${Helpers.toHex16((hVal << 8) | lVal)}H) with DE.`;
        break;
      }
      case 'ADD': {
        const val = this.getRegisterOrMem(operands[0]);
        const prevA = this.registers.A;
        const sum = prevA + val;
        this.registers.A = sum & 0xFF;
        this.updateArithmeticFlags(sum, prevA, val, false);
        stepExplanation = `Added ${operands[0]} (${Helpers.toHex8(val)}H) to A (${Helpers.toHex8(prevA)}H) -> ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'ADI': {
        const val = inst.resolvedData;
        const prevA = this.registers.A;
        const sum = prevA + val;
        this.registers.A = sum & 0xFF;
        this.updateArithmeticFlags(sum, prevA, val, false);
        stepExplanation = `Added immediate ${Helpers.toHex8(val)}H to A (${Helpers.toHex8(prevA)}H) -> ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'SUB': {
        const val = this.getRegisterOrMem(operands[0]);
        const prevA = this.registers.A;
        const diff = prevA - val;
        this.registers.A = diff & 0xFF;
        this.updateArithmeticFlags(diff, prevA, val, true);
        stepExplanation = `Subtracted ${operands[0]} (${Helpers.toHex8(val)}H) from A (${Helpers.toHex8(prevA)}H) -> ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'SUI': {
        const val = inst.resolvedData;
        const prevA = this.registers.A;
        const diff = prevA - val;
        this.registers.A = diff & 0xFF;
        this.updateArithmeticFlags(diff, prevA, val, true);
        stepExplanation = `Subtracted immediate ${Helpers.toHex8(val)}H from A (${Helpers.toHex8(prevA)}H) -> ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'INR': {
        const target = operands[0];
        const prevVal = this.getRegisterOrMem(target);
        const res = (prevVal + 1) & 0xFF;
        this.setRegisterOrMem(target, res);
        // CY is unaffected, other flags updated
        this.flags.S = (res & 0x80) ? 1 : 0;
        this.flags.Z = (res === 0) ? 1 : 0;
        this.flags.AC = ((prevVal & 0x0F) + 1 > 0x0F) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(res);
        stepExplanation = `Incremented ${target} from ${Helpers.toHex8(prevVal)}H to ${Helpers.toHex8(res)}H.`;
        break;
      }
      case 'DCR': {
        const target = operands[0];
        const prevVal = this.getRegisterOrMem(target);
        const res = (prevVal - 1) & 0xFF;
        this.setRegisterOrMem(target, res);
        // CY unaffected
        this.flags.S = (res & 0x80) ? 1 : 0;
        this.flags.Z = (res === 0) ? 1 : 0;
        this.flags.AC = ((prevVal & 0x0F) === 0) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(res);
        stepExplanation = `Decremented ${target} from ${Helpers.toHex8(prevVal)}H to ${Helpers.toHex8(res)}H (Z=${this.flags.Z}).`;
        break;
      }
      case 'INX': {
        const rp = operands[0];
        const val = (this.getPair(rp) + 1) & 0xFFFF;
        this.setPair(rp, val);
        stepExplanation = `Incremented pair ${rp} to ${Helpers.toHex16(val)}H.`;
        break;
      }
      case 'DCX': {
        const rp = operands[0];
        const val = (this.getPair(rp) - 1) & 0xFFFF;
        this.setPair(rp, val);
        stepExplanation = `Decremented pair ${rp} to ${Helpers.toHex16(val)}H.`;
        break;
      }
      case 'DAD': {
        const rp = operands[0];
        const hl = this.getPair('H');
        const operand16 = this.getPair(rp);
        const sum = hl + operand16;
        this.setPair('H', sum & 0xFFFF);
        this.flags.CY = sum > 0xFFFF ? 1 : 0;
        stepExplanation = `Double addition: HL = HL + ${rp} -> ${Helpers.toHex16(sum & 0xFFFF)}H (CY=${this.flags.CY}).`;
        break;
      }
      case 'ANA': {
        const val = this.getRegisterOrMem(operands[0]);
        this.registers.A = (this.registers.A & val) & 0xFF;
        this.flags.S = (this.registers.A & 0x80) ? 1 : 0;
        this.flags.Z = (this.registers.A === 0) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(this.registers.A);
        this.flags.AC = 1;
        this.flags.CY = 0;
        stepExplanation = `Logical AND with ${operands[0]} -> A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'ANI': {
        const val = inst.resolvedData;
        this.registers.A = (this.registers.A & val) & 0xFF;
        this.flags.S = (this.registers.A & 0x80) ? 1 : 0;
        this.flags.Z = (this.registers.A === 0) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(this.registers.A);
        this.flags.AC = 1;
        this.flags.CY = 0;
        stepExplanation = `Logical AND with immediate ${Helpers.toHex8(val)}H -> A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'ORA': {
        const val = this.getRegisterOrMem(operands[0]);
        this.registers.A = (this.registers.A | val) & 0xFF;
        this.flags.S = (this.registers.A & 0x80) ? 1 : 0;
        this.flags.Z = (this.registers.A === 0) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(this.registers.A);
        this.flags.AC = 0;
        this.flags.CY = 0;
        stepExplanation = `Logical OR with ${operands[0]} -> A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'ORI': {
        const val = inst.resolvedData;
        this.registers.A = (this.registers.A | val) & 0xFF;
        this.flags.S = (this.registers.A & 0x80) ? 1 : 0;
        this.flags.Z = (this.registers.A === 0) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(this.registers.A);
        this.flags.AC = 0;
        this.flags.CY = 0;
        stepExplanation = `Logical OR with immediate ${Helpers.toHex8(val)}H -> A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'XRA': {
        const val = this.getRegisterOrMem(operands[0]);
        this.registers.A = (this.registers.A ^ val) & 0xFF;
        this.flags.S = (this.registers.A & 0x80) ? 1 : 0;
        this.flags.Z = (this.registers.A === 0) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(this.registers.A);
        this.flags.AC = 0;
        this.flags.CY = 0;
        stepExplanation = `Logical XOR with ${operands[0]} -> A = ${Helpers.toHex8(this.registers.A)}H (Cleared=${this.flags.Z}).`;
        break;
      }
      case 'XRI': {
        const val = inst.resolvedData;
        this.registers.A = (this.registers.A ^ val) & 0xFF;
        this.flags.S = (this.registers.A & 0x80) ? 1 : 0;
        this.flags.Z = (this.registers.A === 0) ? 1 : 0;
        this.flags.P = Helpers.calculateParity(this.registers.A);
        this.flags.AC = 0;
        this.flags.CY = 0;
        stepExplanation = `Logical XOR with immediate ${Helpers.toHex8(val)}H -> A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'CMA': {
        this.registers.A = (~this.registers.A) & 0xFF;
        stepExplanation = `Complemented Accumulator (1s complement) -> A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'CMP': {
        const val = this.getRegisterOrMem(operands[0]);
        const diff = this.registers.A - val;
        this.updateArithmeticFlags(diff, this.registers.A, val, true);
        stepExplanation = `Compared A (${Helpers.toHex8(this.registers.A)}H) with ${operands[0]} (${Helpers.toHex8(val)}H).`;
        break;
      }
      case 'CPI': {
        const val = inst.resolvedData;
        const diff = this.registers.A - val;
        this.updateArithmeticFlags(diff, this.registers.A, val, true);
        stepExplanation = `Compared A (${Helpers.toHex8(this.registers.A)}H) with immediate ${Helpers.toHex8(val)}H (Z=${this.flags.Z}, CY=${this.flags.CY}).`;
        break;
      }
      case 'RLC': {
        const d7 = (this.registers.A >> 7) & 1;
        this.registers.A = ((this.registers.A << 1) | d7) & 0xFF;
        this.flags.CY = d7;
        stepExplanation = `Rotated A left: CY = bit 7 (${d7}), A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'RRC': {
        const d0 = this.registers.A & 1;
        this.registers.A = ((this.registers.A >> 1) | (d0 << 7)) & 0xFF;
        this.flags.CY = d0;
        stepExplanation = `Rotated A right: CY = bit 0 (${d0}), A = ${Helpers.toHex8(this.registers.A)}H.`;
        break;
      }
      case 'JMP': {
        nextPC = inst.resolvedAddress;
        branchTaken = true;
        stepExplanation = `Unconditional Jump to ${Helpers.toHex16(nextPC)}H.`;
        break;
      }
      case 'JZ': {
        if (this.flags.Z === 1) {
          nextPC = inst.resolvedAddress;
          branchTaken = true;
          stepExplanation = `Jump Taken (Z = 1) to ${Helpers.toHex16(nextPC)}H.`;
        } else {
          stepExplanation = `Jump Not Taken (Z = 0). Fallthrough to ${Helpers.toHex16(nextPC)}H.`;
        }
        break;
      }
      case 'JNZ': {
        if (this.flags.Z === 0) {
          nextPC = inst.resolvedAddress;
          branchTaken = true;
          stepExplanation = `Jump Taken (Z = 0) to ${Helpers.toHex16(nextPC)}H.`;
        } else {
          stepExplanation = `Jump Not Taken (Z = 1). Fallthrough to ${Helpers.toHex16(nextPC)}H.`;
        }
        break;
      }
      case 'JC': {
        if (this.flags.CY === 1) {
          nextPC = inst.resolvedAddress;
          branchTaken = true;
          stepExplanation = `Jump Taken (CY = 1) to ${Helpers.toHex16(nextPC)}H.`;
        } else {
          stepExplanation = `Jump Not Taken (CY = 0). Fallthrough to ${Helpers.toHex16(nextPC)}H.`;
        }
        break;
      }
      case 'JNC': {
        if (this.flags.CY === 0) {
          nextPC = inst.resolvedAddress;
          branchTaken = true;
          stepExplanation = `Jump Taken (CY = 0) to ${Helpers.toHex16(nextPC)}H.`;
        } else {
          stepExplanation = `Jump Not Taken (CY = 1). Fallthrough to ${Helpers.toHex16(nextPC)}H.`;
        }
        break;
      }
      case 'JP': {
        if (this.flags.S === 0) {
          nextPC = inst.resolvedAddress;
          branchTaken = true;
          stepExplanation = `Jump Taken (S = 0 / Positive) to ${Helpers.toHex16(nextPC)}H.`;
        } else {
          stepExplanation = `Jump Not Taken (S = 1). Fallthrough.`;
        }
        break;
      }
      case 'JM': {
        if (this.flags.S === 1) {
          nextPC = inst.resolvedAddress;
          branchTaken = true;
          stepExplanation = `Jump Taken (S = 1 / Minus) to ${Helpers.toHex16(nextPC)}H.`;
        } else {
          stepExplanation = `Jump Not Taken (S = 0). Fallthrough.`;
        }
        break;
      }
      case 'HLT': {
        this.halted = true;
        stepExplanation = `Processor halted. Execution complete.`;
        break;
      }
      case 'NOP': {
        stepExplanation = `No operation performed.`;
        break;
      }
    }

    // Machine cycle & T-state resolution
    let cycles = inst.meta.cycles;
    let tStates = inst.meta.tStates;
    if (inst.meta.cyclesFn) {
      cycles = inst.meta.cyclesFn(operands[0], operands[1] || branchTaken);
    }
    if (inst.meta.tStatesFn) {
      tStates = inst.meta.tStatesFn(branchTaken || operands[0]);
    }

    this.totalCycles += cycles;
    this.totalTStates += tStates;
    this.stepCount++;
    this.PC = nextPC;

    const traceEntry = {
      step: this.stepCount,
      pc: currentPC,
      instruction: inst,
      regBefore,
      regAfter: { ...this.registers },
      flagsBefore,
      flagsAfter: { ...this.flags },
      cycles,
      tStates,
      totalCycles: this.totalCycles,
      totalTStates: this.totalTStates,
      memoryOps: stepMemoryOps,
      explanation: stepExplanation
    };

    this.executionTrace.push(traceEntry);
    return traceEntry;
  }

  /**
   * Run entire program until HLT or maxSteps
   */
  run(limit = 3000) {
    this.maxSteps = limit;
    while (!this.halted && this.stepCount < this.maxSteps) {
      this.step();
    }
    return {
      stepCount: this.stepCount,
      halted: this.halted,
      totalCycles: this.totalCycles,
      totalTStates: this.totalTStates,
      traceLength: this.executionTrace.length
    };
  }
}

window.CPU8085Engine = CPU8085Engine;
