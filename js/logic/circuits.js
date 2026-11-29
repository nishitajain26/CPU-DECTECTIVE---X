/**
 * CPU DETECTIVE X — Advanced Digital Circuits Simulator
 * Implementations of Half/Full Adders, Subtractors, MUX, DEMUX, Encoders, and Decoders.
 */

const ADVANCED_CIRCUITS_DATA = {
  half_adder: {
    name: 'Half Adder',
    category: 'Arithmetic',
    inputs: [
      { id: 'A', name: 'Operand A', default: 0 },
      { id: 'B', name: 'Operand B', default: 1 }
    ],
    outputs: [
      { id: 'Sum', name: 'Sum (S)' },
      { id: 'Carry', name: 'Carry (C)' }
    ],
    formulas: [
      'Sum = A ⊕ B',
      'Carry = A · B'
    ],
    evaluate: (inputs) => {
      const { A, B } = inputs;
      return {
        Sum: A ^ B,
        Carry: A & B
      };
    },
    truthTableHeaders: ['A', 'B', 'Sum', 'Carry'],
    generateCombinations: () => [
      { inputs: { A: 0, B: 0 } },
      { inputs: { A: 0, B: 1 } },
      { inputs: { A: 1, B: 0 } },
      { inputs: { A: 1, B: 1 } }
    ],
    description: 'A fundamental combinational circuit that computes the arithmetic addition of two single binary digits (A and B), yielding a Sum and a Carry. Because it lacks a Carry-In input, it cannot chain multiple bits together.',
    schematicSvg: (inp, out) => `
      <svg viewBox="0 0 460 220" width="100%" height="220" class="circuit-diagram-svg">
        <!-- Input lines -->
        <line x1="40" y1="60" x2="160" y2="60" stroke="${inp.A ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <line x1="40" y1="160" x2="160" y2="160" stroke="${inp.B ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        
        <!-- Cross lines for AND gate -->
        <circle cx="80" cy="60" r="4" fill="${inp.A ? '#78b78c' : '#4a5568'}"/>
        <line x1="80" y1="60" x2="80" y2="130" stroke="${inp.A ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <line x1="80" y1="130" x2="160" y2="130" stroke="${inp.A ? '#78b78c' : '#4a5568'}" stroke-width="3"/>

        <circle cx="110" cy="160" r="4" fill="${inp.B ? '#78b78c' : '#4a5568'}"/>
        <line x1="110" y1="160" x2="110" y2="90" stroke="${inp.B ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <line x1="110" y1="90" x2="160" y2="90" stroke="${inp.B ? '#78b78c' : '#4a5568'}" stroke-width="3"/>

        <!-- Labels -->
        <text x="15" y="65" fill="#cfd7e3" font-family="monospace" font-size="14">A (${inp.A})</text>
        <text x="15" y="165" fill="#cfd7e3" font-family="monospace" font-size="14">B (${inp.B})</text>

        <!-- XOR Gate for Sum -->
        <path d="M 155 45 Q 180 75 155 105" fill="none" stroke="#d8a657" stroke-width="2.5"/>
        <path d="M 165 45 Q 190 75 165 105 Q 220 105 245 75 Q 220 45 165 45 Z" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <text x="190" y="80" fill="#cfd7e3" font-size="11" font-weight="bold">XOR</text>

        <!-- AND Gate for Carry -->
        <path d="M 160 120 L 200 120 A 25 25 0 0 1 200 170 L 160 170 Z" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <text x="180" y="150" fill="#cfd7e3" font-size="11" font-weight="bold">AND</text>

        <!-- Output wires -->
        <line x1="245" y1="75" x2="380" y2="75" stroke="${out.Sum ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <circle cx="380" cy="75" r="5" fill="${out.Sum ? '#78b78c' : '#4a5568'}"/>
        <text x="395" y="80" fill="${out.Sum ? '#78b78c' : '#cfd7e3'}" font-family="monospace" font-weight="bold" font-size="14">Sum = ${out.Sum}</text>

        <line x1="225" y1="145" x2="380" y2="145" stroke="${out.Carry ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <circle cx="380" cy="145" r="5" fill="${out.Carry ? '#78b78c' : '#4a5568'}"/>
        <text x="395" y="150" fill="${out.Carry ? '#78b78c' : '#cfd7e3'}" font-family="monospace" font-weight="bold" font-size="14">Carry = ${out.Carry}</text>
      </svg>
    `
  },

  full_adder: {
    name: 'Full Adder',
    category: 'Arithmetic',
    inputs: [
      { id: 'A', name: 'Operand A', default: 1 },
      { id: 'B', name: 'Operand B', default: 1 },
      { id: 'Cin', name: 'Carry In (Cin)', default: 0 }
    ],
    outputs: [
      { id: 'Sum', name: 'Sum (S)' },
      { id: 'Cout', name: 'Carry Out (Cout)' }
    ],
    formulas: [
      'Sum = A ⊕ B ⊕ Cin',
      'Cout = (A · B) + (Cin · (A ⊕ B))'
    ],
    evaluate: (inputs) => {
      const { A, B, Cin } = inputs;
      const xorAB = A ^ B;
      return {
        Sum: xorAB ^ Cin,
        Cout: (A & B) | (Cin & xorAB)
      };
    },
    truthTableHeaders: ['A', 'B', 'Cin', 'Sum', 'Cout'],
    generateCombinations: () => {
      const arr = [];
      for (const a of [0, 1]) {
        for (const b of [0, 1]) {
          for (const cin of [0, 1]) {
            arr.push({ inputs: { A: a, B: b, Cin: cin } });
          }
        }
      }
      return arr;
    },
    description: 'A Full Adder adds three 1-bit binary inputs (A, B, and Carry-In), generating a Sum and Carry-Out. By chaining multiple Full Adders together, an n-bit Ripple Carry Adder or Arithmetic Logic Unit (ALU) is formed.',
    schematicSvg: (inp, out) => `
      <svg viewBox="0 0 480 240" width="100%" height="240" class="circuit-diagram-svg">
        <rect x="140" y="30" width="180" height="170" rx="10" fill="#1d222b" stroke="#d8a657" stroke-width="2"/>
        <text x="180" y="125" fill="#d8a657" font-size="18" font-weight="bold">FULL ADDER</text>
        
        <!-- Input Lines -->
        <line x1="30" y1="60" x2="140" y2="60" stroke="${inp.A ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="10" y="65" fill="#cfd7e3" font-family="monospace">A: ${inp.A}</text>

        <line x1="30" y1="115" x2="140" y2="115" stroke="${inp.B ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="10" y="120" fill="#cfd7e3" font-family="monospace">B: ${inp.B}</text>

        <line x1="30" y1="170" x2="140" y2="170" stroke="${inp.Cin ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="10" y="175" fill="#cfd7e3" font-family="monospace">Cin: ${inp.Cin}</text>

        <!-- Output Lines -->
        <line x1="320" y1="80" x2="410" y2="80" stroke="${out.Sum ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <circle cx="410" cy="80" r="5" fill="${out.Sum ? '#78b78c' : '#4a5568'}"/>
        <text x="420" y="85" fill="${out.Sum ? '#78b78c' : '#cfd7e3'}" font-family="monospace" font-weight="bold">Sum = ${out.Sum}</text>

        <line x1="320" y1="150" x2="410" y2="150" stroke="${out.Cout ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <circle cx="410" cy="150" r="5" fill="${out.Cout ? '#78b78c' : '#4a5568'}"/>
        <text x="420" y="155" fill="${out.Cout ? '#78b78c' : '#cfd7e3'}" font-family="monospace" font-weight="bold">Cout = ${out.Cout}</text>
      </svg>
    `
  },

  half_subtractor: {
    name: 'Half Subtractor',
    category: 'Arithmetic',
    inputs: [
      { id: 'A', name: 'Minuend (A)', default: 0 },
      { id: 'B', name: 'Subtrahend (B)', default: 1 }
    ],
    outputs: [
      { id: 'Diff', name: 'Difference (D)' },
      { id: 'Borrow', name: 'Borrow (Bout)' }
    ],
    formulas: [
      'Difference = A ⊕ B',
      'Borrow = A̅ · B'
    ],
    evaluate: (inputs) => {
      const { A, B } = inputs;
      return {
        Diff: A ^ B,
        Borrow: ((~A) & 1) & B
      };
    },
    truthTableHeaders: ['A', 'B', 'Difference', 'Borrow'],
    generateCombinations: () => [
      { inputs: { A: 0, B: 0 } },
      { inputs: { A: 0, B: 1 } },
      { inputs: { A: 1, B: 0 } },
      { inputs: { A: 1, B: 1 } }
    ],
    description: 'Subtracts single-bit subtrahend B from minuend A, producing Difference (D) and Borrow-Out (Bout). Notice that Difference has the same XOR behavior as Full Adder Sum, while Borrow requires the inversion of input A.',
    schematicSvg: (inp, out) => `
      <svg viewBox="0 0 460 220" width="100%" height="220" class="circuit-diagram-svg">
        <line x1="40" y1="60" x2="160" y2="60" stroke="${inp.A ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <line x1="40" y1="160" x2="160" y2="160" stroke="${inp.B ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        
        <circle cx="70" cy="60" r="4" fill="${inp.A ? '#78b78c' : '#4a5568'}"/>
        <line x1="70" y1="60" x2="70" y2="125" stroke="${inp.A ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <line x1="70" y1="125" x2="110" y2="125" stroke="${inp.A ? '#78b78c' : '#4a5568'}" stroke-width="3"/>

        <!-- Inverter for A -->
        <polygon points="110,115 110,135 130,125" fill="#1d222b" stroke="#d8a657" stroke-width="2"/>
        <circle cx="134" cy="125" r="3" fill="#1d222b" stroke="#d8a657" stroke-width="2"/>
        <line x1="137" y1="125" x2="160" y2="125" stroke="${((~inp.A)&1) ? '#78b78c' : '#4a5568'}" stroke-width="3"/>

        <!-- B to AND -->
        <circle cx="95" cy="160" r="4" fill="${inp.B ? '#78b78c' : '#4a5568'}"/>
        <line x1="95" y1="160" x2="95" y2="145" stroke="${inp.B ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <line x1="95" y1="145" x2="160" y2="145" stroke="${inp.B ? '#78b78c' : '#4a5568'}" stroke-width="3"/>

        <!-- XOR for Diff -->
        <path d="M 155 45 Q 180 75 155 105" fill="none" stroke="#d8a657" stroke-width="2.5"/>
        <path d="M 165 45 Q 190 75 165 105 Q 220 105 245 75 Q 220 45 165 45 Z" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        
        <!-- AND for Borrow -->
        <path d="M 160 115 L 195 115 A 20 20 0 0 1 195 155 L 160 155 Z" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>

        <line x1="245" y1="75" x2="380" y2="75" stroke="${out.Diff ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="390" y="80" fill="${out.Diff ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Diff = ${out.Diff}</text>

        <line x1="215" y1="135" x2="380" y2="135" stroke="${out.Borrow ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="390" y="140" fill="${out.Borrow ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Borrow = ${out.Borrow}</text>
      </svg>
    `
  },

  mux_2to1: {
    name: '2:1 Multiplexer (Data Selector)',
    category: 'Data Routing',
    inputs: [
      { id: 'D0', name: 'Input D0', default: 1 },
      { id: 'D1', name: 'Input D1', default: 0 },
      { id: 'S', name: 'Select Line (S)', default: 0 }
    ],
    outputs: [
      { id: 'Y', name: 'Output (Y)' }
    ],
    formulas: [
      'Y = (S̅ · D0) + (S · D1)'
    ],
    evaluate: (inputs) => {
      const { D0, D1, S } = inputs;
      return {
        Y: S === 0 ? D0 : D1
      };
    },
    truthTableHeaders: ['S', 'D0', 'D1', 'Output Y'],
    generateCombinations: () => [
      { inputs: { S: 0, D0: 0, D1: 0 } },
      { inputs: { S: 0, D0: 1, D1: 0 } },
      { inputs: { S: 1, D0: 0, D1: 1 } },
      { inputs: { S: 1, D0: 1, D1: 1 } }
    ],
    description: 'A 2:1 Multiplexer routes one of two data inputs (D0 or D1) to a single output line based on the digital level of the select input S. If S=0, Y=D0; if S=1, Y=D1.',
    schematicSvg: (inp, out) => `
      <svg viewBox="0 0 460 220" width="100%" height="220" class="circuit-diagram-svg">
        <polygon points="170,40 250,70 250,150 170,180" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <text x="195" y="115" fill="#d8a657" font-size="16" font-weight="bold">MUX</text>
        <text x="200" y="135" fill="#cfd7e3" font-size="11">2:1</text>

        <!-- D0 line -->
        <line x1="60" y1="75" x2="170" y2="75" stroke="${inp.D0 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="25" y="80" fill="#cfd7e3" font-family="monospace">D0: ${inp.D0}</text>

        <!-- D1 line -->
        <line x1="60" y1="145" x2="170" y2="145" stroke="${inp.D1 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="25" y="150" fill="#cfd7e3" font-family="monospace">D1: ${inp.D1}</text>

        <!-- Select line S from bottom -->
        <line x1="210" y1="210" x2="210" y2="165" stroke="${inp.S ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="200" y="215" fill="#d8a657" font-weight="bold" font-family="monospace">S: ${inp.S}</text>

        <!-- Output Line -->
        <line x1="250" y1="110" x2="380" y2="110" stroke="${out.Y ? '#78b78c' : '#4a5568'}" stroke-width="4"/>
        <circle cx="380" cy="110" r="6" fill="${out.Y ? '#78b78c' : '#4a5568'}"/>
        <text x="395" y="115" fill="${out.Y ? '#78b78c' : '#cfd7e3'}" font-family="monospace" font-size="16" font-weight="bold">Y = ${out.Y}</text>
      </svg>
    `
  },

  mux_4to1: {
    name: '4:1 Multiplexer',
    category: 'Data Routing',
    inputs: [
      { id: 'D0', name: 'D0', default: 1 },
      { id: 'D1', name: 'D1', default: 0 },
      { id: 'D2', name: 'D2', default: 1 },
      { id: 'D3', name: 'D3', default: 0 },
      { id: 'S1', name: 'Select S1', default: 1 },
      { id: 'S0', name: 'Select S0', default: 0 }
    ],
    outputs: [
      { id: 'Y', name: 'Output (Y)' }
    ],
    formulas: [
      'Y = S̅1·S̅0·D0 + S̅1·S0·D1 + S1·S̅0·D2 + S1·S0·D3'
    ],
    evaluate: (inputs) => {
      const { D0, D1, D2, D3, S1, S0 } = inputs;
      const sel = (S1 << 1) | S0;
      const dataArr = [D0, D1, D2, D3];
      return { Y: dataArr[sel] };
    },
    truthTableHeaders: ['S1', 'S0', 'Selected Line', 'Output Y'],
    generateCombinations: () => [
      { inputs: { S1: 0, S0: 0, D0: 1, D1: 0, D2: 0, D3: 0 } },
      { inputs: { S1: 0, S0: 1, D0: 0, D1: 1, D2: 0, D3: 0 } },
      { inputs: { S1: 1, S0: 0, D0: 0, D1: 0, D2: 1, D3: 0 } },
      { inputs: { S1: 1, S0: 1, D0: 0, D1: 0, D2: 0, D3: 1 } }
    ],
    description: 'Selects 1 of 4 inputs using 2 select bits (S1, S0). Used extensively in processor datapath ALU multiplexing to select input operands from register files or memory buffers.',
    schematicSvg: (inp, out) => {
      const sel = (inp.S1 << 1) | inp.S0;
      return `
        <svg viewBox="0 0 460 240" width="100%" height="240" class="circuit-diagram-svg">
          <polygon points="170,30 260,60 260,180 170,210" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
          <text x="195" y="115" fill="#d8a657" font-size="16" font-weight="bold">4:1 MUX</text>
          <text x="190" y="135" fill="#cfd7e3" font-size="12">Active: D${sel}</text>

          <line x1="50" y1="50" x2="170" y2="50" stroke="${inp.D0 ? '#78b78c' : '#4a5568'}" stroke-width="${sel === 0 ? 4 : 2}"/>
          <text x="20" y="55" fill="#cfd7e3" font-family="monospace">D0: ${inp.D0}</text>

          <line x1="50" y1="90" x2="170" y2="90" stroke="${inp.D1 ? '#78b78c' : '#4a5568'}" stroke-width="${sel === 1 ? 4 : 2}"/>
          <text x="20" y="95" fill="#cfd7e3" font-family="monospace">D1: ${inp.D1}</text>

          <line x1="50" y1="130" x2="170" y2="130" stroke="${inp.D2 ? '#78b78c' : '#4a5568'}" stroke-width="${sel === 2 ? 4 : 2}"/>
          <text x="20" y="135" fill="#cfd7e3" font-family="monospace">D2: ${inp.D2}</text>

          <line x1="50" y1="170" x2="170" y2="170" stroke="${inp.D3 ? '#78b78c' : '#4a5568'}" stroke-width="${sel === 3 ? 4 : 2}"/>
          <text x="20" y="175" fill="#cfd7e3" font-family="monospace">D3: ${inp.D3}</text>

          <!-- Select lines -->
          <line x1="200" y1="230" x2="200" y2="195" stroke="${inp.S1 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
          <text x="188" y="238" fill="#d8a657" font-family="monospace" font-size="11">S1:${inp.S1}</text>

          <line x1="230" y1="230" x2="230" y2="190" stroke="${inp.S0 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
          <text x="220" y="238" fill="#d8a657" font-family="monospace" font-size="11">S0:${inp.S0}</text>

          <!-- Output -->
          <line x1="260" y1="120" x2="380" y2="120" stroke="${out.Y ? '#78b78c' : '#4a5568'}" stroke-width="4"/>
          <circle cx="380" cy="120" r="6" fill="${out.Y ? '#78b78c' : '#4a5568'}"/>
          <text x="395" y="125" fill="${out.Y ? '#78b78c' : '#cfd7e3'}" font-family="monospace" font-size="16" font-weight="bold">Y = ${out.Y}</text>
        </svg>
      `;
    }
  },

  demux_1to2: {
    name: '1:2 Demultiplexer',
    category: 'Data Routing',
    inputs: [
      { id: 'Din', name: 'Data In (Din)', default: 1 },
      { id: 'S', name: 'Select Line (S)', default: 0 }
    ],
    outputs: [
      { id: 'Y0', name: 'Output Y0' },
      { id: 'Y1', name: 'Output Y1' }
    ],
    formulas: [
      'Y0 = S̅ · Din',
      'Y1 = S · Din'
    ],
    evaluate: (inputs) => {
      const { Din, S } = inputs;
      return {
        Y0: S === 0 ? Din : 0,
        Y1: S === 1 ? Din : 0
      };
    },
    truthTableHeaders: ['S', 'Din', 'Y0', 'Y1'],
    generateCombinations: () => [
      { inputs: { S: 0, Din: 0 } },
      { inputs: { S: 0, Din: 1 } },
      { inputs: { S: 1, Din: 0 } },
      { inputs: { S: 1, Din: 1 } }
    ],
    description: 'A 1:2 Demultiplexer takes a single input data signal and steers it to one of two output channels determined by select line S. Essential for serial-to-parallel conversion and address decoding.',
    schematicSvg: (inp, out) => `
      <svg viewBox="0 0 460 220" width="100%" height="220" class="circuit-diagram-svg">
        <polygon points="180,60 250,40 250,180 180,160" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <text x="195" y="115" fill="#d8a657" font-size="14" font-weight="bold">DEMUX</text>

        <!-- Din Line -->
        <line x1="50" y1="110" x2="180" y2="110" stroke="${inp.Din ? '#78b78c' : '#4a5568'}" stroke-width="4"/>
        <text x="15" y="115" fill="#cfd7e3" font-family="monospace">Din: ${inp.Din}</text>

        <!-- Select line S from bottom -->
        <line x1="215" y1="205" x2="215" y2="165" stroke="${inp.S ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="205" y="215" fill="#d8a657" font-family="monospace">S: ${inp.S}</text>

        <!-- Y0 & Y1 outputs -->
        <line x1="250" y1="75" x2="370" y2="75" stroke="${out.Y0 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="385" y="80" fill="${out.Y0 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Y0 = ${out.Y0}</text>

        <line x1="250" y1="145" x2="370" y2="145" stroke="${out.Y1 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="385" y="150" fill="${out.Y1 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Y1 = ${out.Y1}</text>
      </svg>
    `
  },

  decoder_2to4: {
    name: '2-to-4 Binary Decoder',
    category: 'Decoders & Encoders',
    inputs: [
      { id: 'EN', name: 'Enable (E)', default: 1 },
      { id: 'A1', name: 'Address A1', default: 1 },
      { id: 'A0', name: 'Address A0', default: 0 }
    ],
    outputs: [
      { id: 'Y0', name: 'Y0' },
      { id: 'Y1', name: 'Y1' },
      { id: 'Y2', name: 'Y2' },
      { id: 'Y3', name: 'Y3' }
    ],
    formulas: [
      'Y0 = E · A̅1 · A̅0',
      'Y1 = E · A̅1 · A0',
      'Y2 = E · A1 · A̅0',
      'Y3 = E · A1 · A0'
    ],
    evaluate: (inputs) => {
      const { EN, A1, A0 } = inputs;
      if (!EN) return { Y0: 0, Y1: 0, Y2: 0, Y3: 0 };
      const sel = (A1 << 1) | A0;
      return {
        Y0: sel === 0 ? 1 : 0,
        Y1: sel === 1 ? 1 : 0,
        Y2: sel === 2 ? 1 : 0,
        Y3: sel === 3 ? 1 : 0
      };
    },
    truthTableHeaders: ['Enable', 'A1', 'A0', 'Y0', 'Y1', 'Y2', 'Y3'],
    generateCombinations: () => [
      { inputs: { EN: 0, A1: 0, A0: 0 } },
      { inputs: { EN: 1, A1: 0, A0: 0 } },
      { inputs: { EN: 1, A1: 0, A0: 1 } },
      { inputs: { EN: 1, A1: 1, A0: 0 } },
      { inputs: { EN: 1, A1: 1, A0: 1 } }
    ],
    description: 'Decodes an n-bit binary code (n=2) into $2^n$ ($4$) unique active-high output lines when Enable is active. Forms the basis of memory chip select lines (address bus decoding).',
    schematicSvg: (inp, out) => `
      <svg viewBox="0 0 460 240" width="100%" height="240" class="circuit-diagram-svg">
        <rect x="160" y="30" width="140" height="180" rx="8" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <text x="180" y="115" fill="#d8a657" font-size="16" font-weight="bold">2:4 DECODER</text>
        <text x="195" y="135" fill="#cfd7e3" font-size="12">EN=${inp.EN}</text>

        <!-- Inputs -->
        <line x1="50" y1="60" x2="160" y2="60" stroke="${inp.EN ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="15" y="65" fill="#d8a657" font-family="monospace">EN: ${inp.EN}</text>

        <line x1="50" y1="120" x2="160" y2="120" stroke="${inp.A1 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="15" y="125" fill="#cfd7e3" font-family="monospace">A1: ${inp.A1}</text>

        <line x1="50" y1="170" x2="160" y2="170" stroke="${inp.A0 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="15" y="175" fill="#cfd7e3" font-family="monospace">A0: ${inp.A0}</text>

        <!-- Outputs -->
        <line x1="300" y1="50" x2="390" y2="50" stroke="${out.Y0 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="400" y="55" fill="${out.Y0 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Y0: ${out.Y0}</text>

        <line x1="300" y1="90" x2="390" y2="90" stroke="${out.Y1 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="400" y="95" fill="${out.Y1 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Y1: ${out.Y1}</text>

        <line x1="300" y1="140" x2="390" y2="140" stroke="${out.Y2 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="400" y="145" fill="${out.Y2 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Y2: ${out.Y2}</text>

        <line x1="300" y1="180" x2="390" y2="180" stroke="${out.Y3 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="400" y="185" fill="${out.Y3 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">Y3: ${out.Y3}</text>
      </svg>
    `
  },

  encoder_4to2: {
    name: '4-to-2 Priority Encoder',
    category: 'Decoders & Encoders',
    inputs: [
      { id: 'D3', name: 'Input D3 (Highest)', default: 0 },
      { id: 'D2', name: 'Input D2', default: 1 },
      { id: 'D1', name: 'Input D1', default: 0 },
      { id: 'D0', name: 'Input D0 (Lowest)', default: 0 }
    ],
    outputs: [
      { id: 'A1', name: 'Binary A1' },
      { id: 'A0', name: 'Binary A0' },
      { id: 'Valid', name: 'Valid (V)' }
    ],
    formulas: [
      'A1 = D3 + D2',
      'A0 = D3 + (D̅2 · D1)',
      'Valid = D3 + D2 + D1 + D0'
    ],
    evaluate: (inputs) => {
      const { D3, D2, D1, D0 } = inputs;
      if (D3) return { A1: 1, A0: 1, Valid: 1 };
      if (D2) return { A1: 1, A0: 0, Valid: 1 };
      if (D1) return { A1: 0, A0: 1, Valid: 1 };
      if (D0) return { A1: 0, A0: 0, Valid: 1 };
      return { A1: 0, A0: 0, Valid: 0 };
    },
    truthTableHeaders: ['D3', 'D2', 'D1', 'D0', 'A1', 'A0', 'Valid'],
    generateCombinations: () => [
      { inputs: { D3: 0, D2: 0, D1: 0, D0: 0 } },
      { inputs: { D3: 0, D2: 0, D1: 0, D0: 1 } },
      { inputs: { D3: 0, D2: 0, D1: 1, D0: 0 } },
      { inputs: { D3: 0, D2: 1, D1: 0, D0: 0 } },
      { inputs: { D3: 1, D2: 0, D1: 0, D0: 0 } }
    ],
    description: 'Compresses multiple active lines into an equivalent binary representation, establishing priority for the highest index. Crucial in CPU hardware interrupt controllers (such as the 8259 PIC) to prioritize requests.',
    schematicSvg: (inp, out) => `
      <svg viewBox="0 0 460 240" width="100%" height="240" class="circuit-diagram-svg">
        <rect x="160" y="30" width="140" height="180" rx="8" fill="#1d222b" stroke="#d8a657" stroke-width="2.5"/>
        <text x="175" y="115" fill="#d8a657" font-size="15" font-weight="bold">PRIORITY ENC</text>
        <text x="200" y="135" fill="#cfd7e3" font-size="12">4:2</text>

        <!-- Inputs D0..D3 -->
        <line x1="50" y1="50" x2="160" y2="50" stroke="${inp.D3 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="15" y="55" fill="#cfd7e3" font-family="monospace">D3: ${inp.D3}</text>

        <line x1="50" y1="90" x2="160" y2="90" stroke="${inp.D2 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="15" y="95" fill="#cfd7e3" font-family="monospace">D2: ${inp.D2}</text>

        <line x1="50" y1="130" x2="160" y2="130" stroke="${inp.D1 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="15" y="135" fill="#cfd7e3" font-family="monospace">D1: ${inp.D1}</text>

        <line x1="50" y1="170" x2="160" y2="170" stroke="${inp.D0 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="15" y="175" fill="#cfd7e3" font-family="monospace">D0: ${inp.D0}</text>

        <!-- Outputs A1, A0, Valid -->
        <line x1="300" y1="65" x2="390" y2="65" stroke="${out.A1 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="400" y="70" fill="${out.A1 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">A1: ${out.A1}</text>

        <line x1="300" y1="115" x2="390" y2="115" stroke="${out.A0 ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="400" y="120" fill="${out.A0 ? '#78b78c' : '#cfd7e3'}" font-family="monospace">A0: ${out.A0}</text>

        <line x1="300" y1="165" x2="390" y2="165" stroke="${out.Valid ? '#78b78c' : '#4a5568'}" stroke-width="3"/>
        <text x="400" y="170" fill="${out.Valid ? '#78b78c' : '#cfd7e3'}" font-family="monospace">V: ${out.Valid}</text>
      </svg>
    `
  },

  full_subtractor: {
    name: 'Full Subtractor',
    category: 'Arithmetic',
    inputs: [
      { id: 'A', name: 'Minuend (A)', default: 1 },
      { id: 'B', name: 'Subtrahend (B)', default: 0 },
      { id: 'Bin', name: 'Borrow In (Bin)', default: 1 }
    ],
    outputs: [
      { id: 'Diff', name: 'Difference (D)' },
      { id: 'Bout', name: 'Borrow Out (Bout)' }
    ],
    formulas: [
      'Diff = A ⊕ B ⊕ Bin',
      'Bout = (A̅ · B) + Bin · (A ⊕ B)̅'
    ],
    evaluate: (inputs) => {
      const { A, B, Bin } = inputs;
      const xorAB = A ^ B;
      return {
        Diff: xorAB ^ Bin,
        Bout: (((~A) & 1) & B) | (Bin & ((~xorAB) & 1))
      };
    },
    truthTableHeaders: ['A', 'B', 'Bin', 'Diff', 'Bout'],
    generateCombinations: () => {
      const arr = [];
      for (const a of [0, 1]) for (const b of [0, 1]) for (const bin of [0, 1]) arr.push({ inputs: { A: a, B: b, Bin: bin } });
      return arr;
    },
    description: 'Subtracts three binary bits (A − B − Bin) producing Difference and Borrow Out. Cascaded full subtractors enable multi-bit hardware subtraction.'
  },

  sr_ff: {
    name: 'SR Flip-Flop (Clocked)',
    category: 'Sequential',
    isSequential: true,
    inputs: [
      { id: 'S', name: 'Set (S)', default: 1 },
      { id: 'R', name: 'Reset (R)', default: 0 },
      { id: 'Q', name: 'Prev Q', default: 0 }
    ],
    outputs: [
      { id: 'Qnext', name: 'Next Q(t+1)' },
      { id: 'Qbar', name: 'Q̅(t+1)' }
    ],
    formulas: [
      'Q(t+1) = S + R̅ · Q (when CLK ↑)',
      'S=1, R=1 is Forbidden / Invalid'
    ],
    evaluate: (inputs) => {
      const { S, R, Q } = inputs;
      if (S === 1 && R === 1) return { Qnext: 1, Qbar: 1 }; // Indeterminate state visual
      if (S === 1 && R === 0) return { Qnext: 1, Qbar: 0 };
      if (S === 0 && R === 1) return { Qnext: 0, Qbar: 1 };
      return { Qnext: Q, Qbar: Q ? 0 : 1 };
    },
    truthTableHeaders: ['S', 'R', 'Q(t)', 'Q(t+1)', 'Q̅(t+1)'],
    generateCombinations: () => [
      { inputs: { S: 0, R: 0, Q: 0 } }, { inputs: { S: 0, R: 0, Q: 1 } },
      { inputs: { S: 0, R: 1, Q: 0 } }, { inputs: { S: 0, R: 1, Q: 1 } },
      { inputs: { S: 1, R: 0, Q: 0 } }, { inputs: { S: 1, R: 0, Q: 1 } }
    ],
    description: 'Bistable sequential storage element. Set (S=1) forces output Q=1; Reset (R=1) clears Q=0; S=0,R=0 holds previous state.'
  },

  jk_ff: {
    name: 'JK Flip-Flop (Master-Slave)',
    category: 'Sequential',
    isSequential: true,
    inputs: [
      { id: 'J', name: 'J Input', default: 1 },
      { id: 'K', name: 'K Input', default: 1 },
      { id: 'Q', name: 'Prev Q', default: 0 }
    ],
    outputs: [
      { id: 'Qnext', name: 'Next Q(t+1)' },
      { id: 'Qbar', name: 'Q̅(t+1)' }
    ],
    formulas: [
      'Q(t+1) = J · Q̅ + K̅ · Q',
      'J=1, K=1 -> Toggle (Q̅)'
    ],
    evaluate: (inputs) => {
      const { J, K, Q } = inputs;
      let qn = Q;
      if (J === 1 && K === 1) qn = Q ? 0 : 1;
      else if (J === 1 && K === 0) qn = 1;
      else if (J === 0 && K === 1) qn = 0;
      return { Qnext: qn, Qbar: qn ? 0 : 1 };
    },
    truthTableHeaders: ['J', 'K', 'Q(t)', 'Q(t+1)', 'Q̅(t+1)'],
    generateCombinations: () => {
      const arr = [];
      for (const j of [0, 1]) for (const k of [0, 1]) for (const q of [0, 1]) arr.push({ inputs: { J: j, K: k, Q: q } });
      return arr;
    },
    description: 'Universal clocked flip-flop resolving the SR forbidden state: when J=1 and K=1, output cleanly toggles on every clock edge.'
  },

  d_ff: {
    name: 'D Flip-Flop (Data Latch)',
    category: 'Sequential',
    isSequential: true,
    inputs: [
      { id: 'D', name: 'Data (D)', default: 1 },
      { id: 'Q', name: 'Prev Q', default: 0 }
    ],
    outputs: [
      { id: 'Qnext', name: 'Next Q(t+1)' },
      { id: 'Qbar', name: 'Q̅(t+1)' }
    ],
    formulas: [
      'Q(t+1) = D (on CLK ↑ Edge)'
    ],
    evaluate: (inputs) => {
      const { D } = inputs;
      return { Qnext: D, Qbar: D ? 0 : 1 };
    },
    truthTableHeaders: ['D', 'Q(t)', 'Q(t+1)', 'Q̅(t+1)'],
    generateCombinations: () => [
      { inputs: { D: 0, Q: 0 } }, { inputs: { D: 0, Q: 1 } },
      { inputs: { D: 1, Q: 0 } }, { inputs: { D: 1, Q: 1 } }
    ],
    description: 'Data / Delay flip-flop forming the building block of CPU registers (MAR, MDR, Accumulator). Captures input D cleanly on clock edge.'
  },

  t_ff: {
    name: 'T Flip-Flop (Toggle Counter)',
    category: 'Sequential',
    isSequential: true,
    inputs: [
      { id: 'T', name: 'Toggle (T)', default: 1 },
      { id: 'Q', name: 'Prev Q', default: 0 }
    ],
    outputs: [
      { id: 'Qnext', name: 'Next Q(t+1)' },
      { id: 'Qbar', name: 'Q̅(t+1)' }
    ],
    formulas: [
      'Q(t+1) = T ⊕ Q'
    ],
    evaluate: (inputs) => {
      const { T, Q } = inputs;
      const qn = T ^ Q;
      return { Qnext: qn, Qbar: qn ? 0 : 1 };
    },
    truthTableHeaders: ['T', 'Q(t)', 'Q(t+1)', 'Q̅(t+1)'],
    generateCombinations: () => [
      { inputs: { T: 0, Q: 0 } }, { inputs: { T: 0, Q: 1 } },
      { inputs: { T: 1, Q: 0 } }, { inputs: { T: 1, Q: 1 } }
    ],
    description: 'Toggle flip-flop that divides clock frequency by 2 when T=1. Cascaded T flip-flops build asynchronous ripple counters like Program Counters.'
  }
};

class DigitalCircuitSimulator {
  constructor(containerId = 'circuits-view') {
    this.container = document.getElementById(containerId);
    this.activeCircuitId = 'half_adder';
    this.currentInputs = {};
    this.initCurrentInputs();
  }

  initCurrentInputs() {
    const c = ADVANCED_CIRCUITS_DATA[this.activeCircuitId];
    this.currentInputs = {};
    if (c) {
      for (const inp of c.inputs) {
        this.currentInputs[inp.id] = inp.default || 0;
      }
    }
  }

  setCircuit(circuitId) {
    if (ADVANCED_CIRCUITS_DATA[circuitId]) {
      this.activeCircuitId = circuitId;
      this.initCurrentInputs();
      this.render(true);
    }
  }

  toggleInput(inputId) {
    if (this.currentInputs[inputId] !== undefined) {
      this.currentInputs[inputId] = this.currentInputs[inputId] === 1 ? 0 : 1;
      this.render(false);
    }
  }

  pulseClockEdge() {
    const c = ADVANCED_CIRCUITS_DATA[this.activeCircuitId];
    if (!c || !c.isSequential) return;
    const out = c.evaluate(this.currentInputs);
    // Feed Qnext back into Q(t) on rising clock edge!
    this.currentInputs.Q = out.Qnext;
    if (window.Helpers) Helpers.showToast(`CLK ↑ Edge Pulsed: Q latched to ${out.Qnext}`, 'info', 1600);
    this.render(false);
  }

  render(animateAssembly = true) {
    if (!this.container) return;
    const circuit = ADVANCED_CIRCUITS_DATA[this.activeCircuitId];
    const outputs = circuit.evaluate(this.currentInputs);

    // Build Truth Table Rows
    const combinations = circuit.generateCombinations();
    let ttHtml = '';
    for (const combo of combinations) {
      const out = circuit.evaluate(combo.inputs);
      const isCurrent = Object.keys(combo.inputs).every(k => combo.inputs[k] === this.currentInputs[k]);

      ttHtml += `<tr class="${isCurrent ? 'row-active' : ''}">`;
      for (const val of Object.values(combo.inputs)) {
        ttHtml += `<td class="cell-val ${val ? 'val-high' : 'val-low'}">${val}</td>`;
      }
      for (const val of Object.values(out)) {
        ttHtml += `<td class="cell-val ${val ? 'val-high' : 'val-low'}">${val}</td>`;
      }
      ttHtml += `</tr>`;
    }

    this.container.innerHTML = `
      <div class="logic-lab-grid">
        <!-- 3D Circuit Synthesis Stage -->
        <div class="glass-card gate-canvas-card">
          <div class="card-header-flex">
            <div>
              <h3 class="gate-title">3D ${circuit.name}</h3>
              <p class="gate-subtitle">Category: <span class="badge-accent">${circuit.category}</span></p>
            </div>
            <div class="circuit-output-pills">
              ${circuit.outputs.map(o => `
                <span class="status-pill ${outputs[o.id] ? 'status-pill-high' : 'status-pill-low'}">
                  ${o.name}: <strong>${outputs[o.id]}</strong>
                </span>
              `).join('')}
            </div>
          </div>

          <div class="viewport-3d-shell">
            <div class="hud-overlay-top">
              <div class="hud-status-badge">
                <span class="hud-dot amber"></span>
                <span>3D SYNTHESIS: ${circuit.name.toUpperCase()}</span>
              </div>
              ${circuit.isSequential ? `
                <button class="btn btn-primary btn-sm" id="btn-circuit-clock-pulse">Pulse CLK ↑ Edge</button>
              ` : ''}
            </div>

            <div class="viewport-3d-mount" id="circuits-3d-mount"></div>

            <div class="hud-overlay-bottom">
              <div class="hud-hint-pill">Drag to Orbit • Click 3D Input Switches or Buttons Below</div>
            </div>
          </div>

          <div class="input-controls-strip" style="margin-top:1rem;">
            <span class="control-strip-title">Interactive Inputs:</span>
            ${circuit.inputs.map(inp => `
              <button class="toggle-btn ${this.currentInputs[inp.id] ? 'btn-active-high' : ''}" data-input-id="${inp.id}">
                <span class="btn-label">${inp.name}</span>
                <span class="btn-state">${this.currentInputs[inp.id]}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Theory, Equations & Truth Table -->
        <div class="glass-card gate-theory-card">
          <div class="tab-header">
            <h4>Boolean Equations & Truth Table</h4>
          </div>

          <div class="formula-box-list">
            ${circuit.formulas.map(f => `<div class="formula-chip"><code>${f}</code></div>`).join('')}
          </div>

          <div class="truth-table-container">
            <table class="truth-table">
              <thead>
                <tr>
                  ${circuit.truthTableHeaders.map(h => `<th>${h}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${ttHtml}
              </tbody>
            </table>
          </div>

          <div class="gate-theory-content">
            <div class="theory-section">
              <h5>Circuit Theory & Function</h5>
              <p>${circuit.description}</p>
            </div>
          </div>
        </div>
      </div>
    `;

    // Mount 3D Circuit Synthesis View
    const mountEl = this.container.querySelector('#circuits-3d-mount');
    if (window.circuitSynthesis3D && mountEl) {
      window.circuitSynthesis3D.onToggleInput3D = (inpId) => this.toggleInput(inpId);
      window.circuitSynthesis3D.mount(mountEl);
      window.circuitSynthesis3D.synthesize(this.activeCircuitId, circuit, this.currentInputs, outputs, animateAssembly);
    }

    // Attach listeners
    this.container.querySelectorAll('[data-input-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-input-id');
        this.toggleInput(id);
      });
    });

    this.container.querySelector('#btn-circuit-clock-pulse')?.addEventListener('click', () => {
      this.pulseClockEdge();
    });
  }
}

window.ADVANCED_CIRCUITS_DATA = ADVANCED_CIRCUITS_DATA;
window.DigitalCircuitSimulator = DigitalCircuitSimulator;
