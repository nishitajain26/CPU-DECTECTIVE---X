/**
 * CPU DETECTIVE X — Code Analysis & Intelligent Inefficiency Detection Engine
 * Static & dynamic program profiling, register utilization, memory heatmaps,
 * and academic 8085 anti-pattern heuristics.
 */

class AssemblyAnalyzer {
  constructor() {
    this.rules = [
      {
        id: 'RULE_1_REDUNDANT_MOV',
        name: 'Redundant Register Move',
        severity: 'Medium',
        description: 'Detects consecutive inverse register copies or overwrites without intermediate read.'
      },
      {
        id: 'RULE_2_SUBOPTIMAL_ZERO',
        name: 'Suboptimal Accumulator Zeroing',
        severity: 'High',
        description: 'MVI A, 00H takes 2 bytes and 7 T-states. XRA A takes only 1 byte and 4 T-states.'
      },
      {
        id: 'RULE_3_REDUNDANT_MEM_ACCESS',
        name: 'Redundant Memory Reload',
        severity: 'High',
        description: 'Storing Accumulator to memory and immediately re-loading from the same address.'
      },
      {
        id: 'RULE_4_REDUNDANT_CPI_ZERO',
        name: 'Redundant Comparison after DCR/INR',
        severity: 'Medium',
        description: 'DCR and INR automatically update the Zero (Z) flag. CPI 00H is redundant.'
      },
      {
        id: 'RULE_5_UNREACHABLE_CODE',
        name: 'Unreachable Dead Code',
        severity: 'Low',
        description: 'Instructions located directly after an unconditional JMP or HLT without a target label.'
      },
      {
        id: 'RULE_6_INEFFICIENT_POINTER_MATH',
        name: 'Inefficient 16-bit Pointer Operation',
        severity: 'Medium',
        description: 'Using multiple 8-bit operations to increment pointers or load addresses instead of INX or LXI.'
      }
    ];
  }

  /**
   * Run static and dynamic analysis
   * @param {Object} parsedProgram AST from AssemblyParser
   * @param {Object} engine CPU8085Engine instance after execution
   */
  analyze(parsedProgram, engine = null) {
    const staticMetrics = this.computeStaticMetrics(parsedProgram);
    const dynamicMetrics = engine ? this.computeDynamicMetrics(engine) : null;
    const inefficiencies = this.detectInefficiencies(parsedProgram);

    return {
      staticMetrics,
      dynamicMetrics,
      inefficiencies
    };
  }

  computeStaticMetrics(parsedProgram) {
    const instructions = parsedProgram.instructions || [];
    const categoryCounts = {
      'Data Transfer': 0,
      'Arithmetic': 0,
      'Logical': 0,
      'Branching': 0,
      'Machine Control': 0
    };

    const registerUsage = { A: 0, B: 0, C: 0, D: 0, E: 0, H: 0, L: 0, M: 0, SP: 0 };
    let totalBytes = 0;
    let minStaticCycles = 0;
    let minStaticTStates = 0;

    for (const inst of instructions) {
      const cat = inst.meta.category || 'Machine Control';
      if (categoryCounts[cat] !== undefined) categoryCounts[cat]++;
      totalBytes += inst.byteSize;
      minStaticCycles += inst.meta.cycles;
      minStaticTStates += inst.meta.tStates;

      // Track register references
      for (const op of inst.operands) {
        if (registerUsage[op] !== undefined) {
          registerUsage[op]++;
        }
      }
    }

    return {
      instructionCount: instructions.length,
      totalBytes,
      minStaticCycles,
      minStaticTStates,
      categoryCounts,
      registerUsage
    };
  }

  computeDynamicMetrics(engine) {
    const trace = engine.executionTrace || [];
    const memoryReads = engine.memoryAccessLog.filter(m => m.type === 'R').length;
    const memoryWrites = engine.memoryAccessLog.filter(m => m.type === 'W').length;

    const dynamicCategoryCounts = {
      'Data Transfer': 0,
      'Arithmetic': 0,
      'Logical': 0,
      'Branching': 0,
      'Machine Control': 0
    };

    const dynamicRegUsage = { A: 0, B: 0, C: 0, D: 0, E: 0, H: 0, L: 0, M: 0, SP: 0 };

    for (const entry of trace) {
      const cat = entry.instruction.meta.category || 'Machine Control';
      if (dynamicCategoryCounts[cat] !== undefined) dynamicCategoryCounts[cat]++;

      for (const op of entry.instruction.operands) {
        if (dynamicRegUsage[op] !== undefined) {
          dynamicRegUsage[op]++;
        }
      }
    }

    return {
      dynamicInstructions: trace.length,
      totalCycles: engine.totalCycles,
      totalTStates: engine.totalTStates,
      memoryReads,
      memoryWrites,
      dynamicCategoryCounts,
      dynamicRegUsage
    };
  }

  /**
   * Run the 6 intelligent heuristic rules
   */
  detectInefficiencies(parsedProgram) {
    const instructions = parsedProgram.instructions || [];
    const findings = [];

    for (let i = 0; i < instructions.length; i++) {
      const curr = instructions[i];
      const next = (i + 1 < instructions.length) ? instructions[i + 1] : null;
      const next2 = (i + 2 < instructions.length) ? instructions[i + 2] : null;

      // --- RULE 1: Redundant Register Move ---
      // Pattern 1: MOV A, B followed immediately by MOV B, A
      if (curr.mnemonic === 'MOV' && next && next.mnemonic === 'MOV') {
        const [cDest, cSrc] = curr.operands;
        const [nDest, nSrc] = next.operands;
        if (cDest === nSrc && cSrc === nDest && cDest !== 'M' && cSrc !== 'M') {
          findings.push({
            ruleId: 'RULE_1_REDUNDANT_MOV',
            ruleName: 'Redundant Inverse Register Move',
            severity: 'Medium',
            line: next.lineNumber,
            lines: [curr.lineNumber, next.lineNumber],
            codeSnippet: `${curr.rawText}\n${next.rawText}`,
            explanation: `Instruction '${next.rawText.trim()}' is redundant because '${cDest}' was just loaded with '${cSrc}' in the preceding instruction. Both registers already contain the same value.`,
            suggestion: `Remove the redundant '${next.rawText.trim()}'.`,
            costDiff: 'Saves 1 Byte & 4 T-states per execution.'
          });
        }
      }

      // --- RULE 2: Suboptimal Accumulator Zeroing ---
      // Pattern: MVI A, 00H or MVI A, 0
      if (curr.mnemonic === 'MVI' && curr.operands[0] === 'A' && curr.resolvedData === 0) {
        findings.push({
          ruleId: 'RULE_2_SUBOPTIMAL_ZERO',
          ruleName: 'Suboptimal Accumulator Zeroing',
          severity: 'High',
          line: curr.lineNumber,
          lines: [curr.lineNumber],
          codeSnippet: curr.rawText,
          explanation: `Using 'MVI A, 00H' consumes 2 bytes of memory and 7 T-states. In contrast, 'XRA A' (Exclusive-OR Accumulator with itself) zeroes the Accumulator in a single byte (1 Byte) and only 4 T-states while clearing the Carry flag.`,
          suggestion: `Replace '${curr.rawText.trim()}' with 'XRA A'.`,
          costDiff: 'Saves 1 Byte (50% reduction) and 3 T-states (43% faster).'
        });
      }

      // --- RULE 3: Redundant Memory Access ---
      // Pattern: STA addr immediately followed by LDA same_addr
      if (curr.mnemonic === 'STA' && next && next.mnemonic === 'LDA') {
        if (curr.resolvedAddress === next.resolvedAddress) {
          findings.push({
            ruleId: 'RULE_3_REDUNDANT_MEM_ACCESS',
            ruleName: 'Redundant Memory Reload',
            severity: 'High',
            line: next.lineNumber,
            lines: [curr.lineNumber, next.lineNumber],
            codeSnippet: `${curr.rawText}\n${next.rawText}`,
            explanation: `'STA' stored Accumulator to memory address ${Helpers.toHex16(curr.resolvedAddress)}H. The immediate subsequent 'LDA' re-fetches the identical value back into the Accumulator, which already retains that value.`,
            suggestion: `Delete the redundant '${next.rawText.trim()}' instruction.`,
            costDiff: 'Saves 3 Bytes and 13 T-states (4 Machine Cycles).'
          });
        }
      }

      // --- RULE 4: Redundant Comparison after Decrement / Increment ---
      // Pattern: DCR reg or INR reg followed by CPI 00H before JNZ / JZ
      if ((curr.mnemonic === 'DCR' || curr.mnemonic === 'INR') && next && next.mnemonic === 'CPI' && next.resolvedData === 0) {
        if (next2 && (next2.mnemonic === 'JNZ' || next2.mnemonic === 'JZ')) {
          findings.push({
            ruleId: 'RULE_4_REDUNDANT_CPI_ZERO',
            ruleName: 'Redundant Comparison after DCR/INR',
            severity: 'Medium',
            line: next.lineNumber,
            lines: [curr.lineNumber, next.lineNumber, next2.lineNumber],
            codeSnippet: `${curr.rawText}\n${next.rawText}\n${next2.rawText}`,
            explanation: `'${curr.mnemonic}' inherently modifies the Zero (Z) flag based on the resulting value. Executing 'CPI 00H' immediately afterwards is completely unnecessary before conditional jumps like '${next2.mnemonic}'.`,
            suggestion: `Remove '${next.rawText.trim()}'. The conditional jump '${next2.mnemonic}' will evaluate the Zero flag set by '${curr.mnemonic}'.`,
            costDiff: 'Saves 2 Bytes and 7 T-states per loop iteration.'
          });
        }
      }

      // --- RULE 5: Dead / Unreachable Code ---
      // Pattern: Instruction immediately following unconditional JMP or HLT without an intervening label
      if ((curr.mnemonic === 'JMP' || curr.mnemonic === 'HLT') && next) {
        if (!next.label) {
          findings.push({
            ruleId: 'RULE_5_UNREACHABLE_CODE',
            ruleName: 'Unreachable Dead Code',
            severity: 'Low',
            line: next.lineNumber,
            lines: [next.lineNumber],
            codeSnippet: next.rawText,
            explanation: `Instruction '${next.rawText.trim()}' immediately follows an unconditional '${curr.mnemonic}' and lacks a target label. Control flow will never naturally reach this line.`,
            suggestion: `Attach an entry label if this is an intended jump destination, or delete if obsolete.`,
            costDiff: `Saves ${next.byteSize} Byte(s) of program memory.`
          });
        }
      }

      // --- RULE 6: Inefficient Pointer / 16-bit Increment ---
      // Pattern: MOV A, L -> ADI 1 -> MOV L, A instead of INX H
      if (curr.mnemonic === 'MOV' && curr.operands[0] === 'A' && curr.operands[1] === 'L' &&
          next && next.mnemonic === 'ADI' && next.resolvedData === 1 &&
          next2 && next2.mnemonic === 'MOV' && next2.operands[0] === 'L' && next2.operands[1] === 'A') {
        findings.push({
          ruleId: 'RULE_6_INEFFICIENT_POINTER_MATH',
          ruleName: 'Inefficient 16-bit Pointer Increment',
          severity: 'Medium',
          line: curr.lineNumber,
          lines: [curr.lineNumber, next.lineNumber, next2.lineNumber],
          codeSnippet: `${curr.rawText}\n${next.rawText}\n${next2.rawText}`,
          explanation: `Using three separate 8-bit instructions to increment the lower half of the HL pointer occupies 4 bytes and 15 T-states, and risks failing on 8-bit page boundary overflows. 'INX H' accomplishes a full 16-bit pointer increment in 1 byte and 6 T-states.`,
          suggestion: `Replace the 3-instruction sequence with 'INX H'.`,
          costDiff: 'Saves 3 Bytes (75% code reduction) and 9 T-states (60% faster).'
        });
      }
    }

    return findings;
  }
}

window.AssemblyAnalyzer = AssemblyAnalyzer;
