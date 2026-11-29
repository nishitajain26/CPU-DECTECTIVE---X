/**
 * CPU DETECTIVE X — 8085 Assembly Parser
 * High-precision lexical analyzer and parser with robust error reporting and label resolution.
 */

class AssemblyParser {
  constructor(instructionData = INSTRUCTION_DATA) {
    this.instructionData = instructionData;
    this.validRegisters = new Set(['A', 'B', 'C', 'D', 'E', 'H', 'L', 'M']);
    this.validRegisterPairs = new Set(['B', 'D', 'H', 'SP']);
  }

  /**
   * Parse assembly code string into structured program AST
   * @param {string} sourceCode 
   * @param {number} baseAddress 
   * @returns {Object} { success, instructions, labels, errors, rawLines }
   */
  parse(sourceCode, baseAddress = 0x2000) {
    const rawLines = sourceCode.split('\n');
    const instructions = [];
    const labels = new Map();
    const errors = [];
    let currentAddress = baseAddress;

    // --- PASS 1: Identify lines, extract labels, count bytes ---
    const lineEntries = [];

    for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex++) {
      const rawText = rawLines[lineIndex];
      const lineNumber = lineIndex + 1;

      // Strip comments
      let cleanText = rawText;
      const commentIndex = cleanText.search(/[;//]/);
      let comment = '';
      if (commentIndex !== -1) {
        comment = cleanText.slice(commentIndex);
        cleanText = cleanText.slice(0, commentIndex);
      }
      cleanText = cleanText.trim();

      if (!cleanText) {
        lineEntries.push({ lineNumber, rawText, isEmpty: true });
        continue;
      }

      // Check for label
      let label = null;
      const colonIndex = cleanText.indexOf(':');
      if (colonIndex !== -1) {
        label = cleanText.slice(0, colonIndex).trim().toUpperCase();
        cleanText = cleanText.slice(colonIndex + 1).trim();

        if (!/^[A-Z_][A-Z0-9_]*$/.test(label)) {
          errors.push({
            line: lineNumber,
            message: `Invalid label identifier '${label}'. Labels must start with a letter or underscore.`
          });
        } else if (labels.has(label)) {
          errors.push({
            line: lineNumber,
            message: `Duplicate label '${label}' detected.`
          });
        } else {
          labels.set(label, currentAddress);
        }
      }

      if (!cleanText) {
        // Line had only a label
        lineEntries.push({ lineNumber, rawText, label, isEmpty: true });
        continue;
      }

      // Tokenize mnemonic and operands
      const spaceIndex = cleanText.search(/\s/);
      let mnemonic = '';
      let operandStr = '';

      if (spaceIndex === -1) {
        mnemonic = cleanText.toUpperCase();
        operandStr = '';
      } else {
        mnemonic = cleanText.slice(0, spaceIndex).trim().toUpperCase();
        operandStr = cleanText.slice(spaceIndex).trim();
      }

      // Validate mnemonic
      const meta = this.instructionData[mnemonic];
      if (!meta) {
        errors.push({
          line: lineNumber,
          message: `Unknown or unsupported 8085 instruction '${mnemonic}'.`
        });
        continue;
      }

      // Split operands by comma
      const operands = operandStr ? operandStr.split(',').map(s => s.trim().toUpperCase()) : [];

      // Validate operand counts based on instruction
      const byteSize = meta.bytes;

      const instEntry = {
        index: instructions.length,
        lineNumber,
        address: currentAddress,
        byteSize,
        label,
        mnemonic,
        operands,
        rawText,
        comment,
        meta
      };

      instructions.push(instEntry);
      lineEntries.push(instEntry);

      currentAddress += byteSize;
    }

    // --- PASS 2: Semantic operand validation & label resolution ---
    for (const inst of instructions) {
      const err = this.validateInstruction(inst, labels);
      if (err) {
        errors.push({ line: inst.lineNumber, message: err });
      }
    }

    return {
      success: errors.length === 0,
      instructions,
      labels,
      errors,
      rawLines,
      baseAddress,
      totalBytes: currentAddress - baseAddress
    };
  }

  /**
   * Validate operands and types for each instruction
   */
  validateInstruction(inst, labels) {
    const { mnemonic, operands } = inst;

    switch (mnemonic) {
      case 'MOV': {
        if (operands.length !== 2) return 'MOV requires exactly 2 operands (e.g. MOV A, B).';
        const [dest, src] = operands;
        if (!this.validRegisters.has(dest) || !this.validRegisters.has(src)) {
          return `Invalid register in MOV. Valid registers are A, B, C, D, E, H, L, M.`;
        }
        if (dest === 'M' && src === 'M') {
          return 'MOV M, M is not allowed (both operands cannot be Memory).';
        }
        break;
      }
      case 'MVI': {
        if (operands.length !== 2) return 'MVI requires destination register and 8-bit immediate data.';
        const [dest, dataStr] = operands;
        if (!this.validRegisters.has(dest)) return `Invalid register '${dest}' in MVI.`;
        const val = this.resolveValue(dataStr, labels);
        if (val === null || isNaN(val)) return `Invalid 8-bit immediate value '${dataStr}'.`;
        if (val < 0 || val > 255) return `Immediate value '${dataStr}' exceeds 8-bit range (00H - FFH).`;
        inst.resolvedData = val;
        break;
      }
      case 'LXI': {
        if (operands.length !== 2) return 'LXI requires register pair (B, D, H, SP) and 16-bit address/data.';
        const [rp, dataStr] = operands;
        if (!this.validRegisterPairs.has(rp)) return `Invalid register pair '${rp}'. Must be B, D, H, or SP.`;
        const val = this.resolveValue(dataStr, labels);
        if (val === null || isNaN(val)) return `Invalid 16-bit value or label '${dataStr}'.`;
        inst.resolvedAddress = val & 0xFFFF;
        break;
      }
      case 'LDA':
      case 'STA':
      case 'LHLD':
      case 'SHLD': {
        if (operands.length !== 1) return `${mnemonic} requires a 16-bit memory address or label.`;
        const val = this.resolveValue(operands[0], labels);
        if (val === null || isNaN(val)) return `Invalid 16-bit address or label '${operands[0]}'.`;
        inst.resolvedAddress = val & 0xFFFF;
        break;
      }
      case 'LDAX':
      case 'STAX': {
        if (operands.length !== 1 || (operands[0] !== 'B' && operands[0] !== 'D')) {
          return `${mnemonic} requires register pair B or D (e.g. ${mnemonic} B).`;
        }
        break;
      }
      case 'ADD':
      case 'SUB':
      case 'ANA':
      case 'ORA':
      case 'XRA':
      case 'CMP': {
        if (operands.length !== 1 || !this.validRegisters.has(operands[0])) {
          return `${mnemonic} requires a single valid register (A, B, C, D, E, H, L, M).`;
        }
        break;
      }
      case 'ADI':
      case 'SUI':
      case 'ANI':
      case 'ORI':
      case 'XRI':
      case 'CPI': {
        if (operands.length !== 1) return `${mnemonic} requires 8-bit immediate data.`;
        const val = this.resolveValue(operands[0], labels);
        if (val === null || isNaN(val)) return `Invalid 8-bit value '${operands[0]}'.`;
        if (val < 0 || val > 255) return `Immediate value exceeds 8 bits: '${operands[0]}'.`;
        inst.resolvedData = val;
        break;
      }
      case 'INR':
      case 'DCR': {
        if (operands.length !== 1 || !this.validRegisters.has(operands[0])) {
          return `${mnemonic} requires a single register (A, B, C, D, E, H, L, M).`;
        }
        break;
      }
      case 'INX':
      case 'DCX':
      case 'DAD': {
        if (operands.length !== 1 || !this.validRegisterPairs.has(operands[0])) {
          return `${mnemonic} requires a register pair (B, D, H, SP).`;
        }
        break;
      }
      case 'JMP':
      case 'JZ':
      case 'JNZ':
      case 'JC':
      case 'JNC':
      case 'JP':
      case 'JM': {
        if (operands.length !== 1) return `${mnemonic} requires a destination target label or address.`;
        const target = operands[0];
        if (labels.has(target)) {
          inst.targetLabel = target;
          inst.resolvedAddress = labels.get(target);
        } else {
          const val = this.resolveValue(target, labels);
          if (val === null || isNaN(val)) {
            return `Undefined target label or invalid address '${target}'.`;
          }
          inst.resolvedAddress = val & 0xFFFF;
        }
        break;
      }
      case 'HLT':
      case 'NOP':
      case 'XCHG':
      case 'CMA':
      case 'RLC':
      case 'RRC': {
        if (operands.length > 0) return `${mnemonic} takes no operands.`;
        break;
      }
    }

    return null;
  }

  /**
   * Helper to parse string as number or label reference
   */
  resolveValue(valStr, labels) {
    if (!valStr) return null;
    valStr = valStr.trim().toUpperCase();
    if (labels && labels.has(valStr)) {
      return labels.get(valStr);
    }
    return Helpers.parseNumber(valStr);
  }
}

window.AssemblyParser = AssemblyParser;
