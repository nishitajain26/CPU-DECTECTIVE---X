# CSA VIVA VOCE & EXAMINATION QUESTIONS GUIDE
## 50+ In-Depth Questions & Answers for Architecture Professors & Students

---

### CATEGORY 1: INTEL 8085 MICROPROCESSOR ARCHITECTURE

**Q1: What is the word length and data/address bus width of the Intel 8085?**  
*Answer*: The 8085 is an 8-bit microprocessor. It has an 8-bit bidirectional data bus ($D_0 - D_7$) multiplexed with the lower 8 bits of the address bus ($AD_0 - AD_7$), and a 16-bit address bus ($A_0 - A_{15}$) enabling it to address up to $2^{16} = 65,536\text{ bytes } (64\text{ KB})$ of memory.

**Q2: What is the purpose of the ALE (Address Latch Enable) signal?**  
*Answer*: Since the lower address bus and data bus are time-multiplexed on pins $AD_0 - AD_7$, the ALE signal goes HIGH during the $T_1$ state of each machine cycle to signal external demultiplexing latches (e.g. 74LS373) to latch the lower 8 bits of the address.

**Q3: Explain the difference between Machine Cycles and T-States.**  
*Answer*: A $T$-state is a single period of the internal CPU clock oscillator. A Machine Cycle is the time required by the processor to complete one basic operation (such as Opcode Fetch, Memory Read, Memory Write, I/O Read, or I/O Write). Each machine cycle consists of between 3 to 6 $T$-states.

**Q4: Why does "XRA A" take fewer bytes and cycles than "MVI A, 00H"?**  
*Answer*: `XRA A` is a 1-byte instruction executing in a single Opcode Fetch machine cycle (4 $T$-states). `MVI A, 00H` is a 2-byte instruction requiring an Opcode Fetch (4 $T$) plus an additional Memory Read cycle (3 $T$) to fetch the immediate byte $00\text{H}$, totaling 7 $T$-states.

**Q5: Which condition flags are affected by INR and DCR instructions?**  
*Answer*: $S$ (Sign), $Z$ (Zero), $P$ (Parity), and $AC$ (Auxiliary Carry) flags are updated based on the result. The $CY$ (Carry) flag is deliberately left unaffected to allow counter manipulation inside multi-byte addition/subtraction carry loops.

**Q6: What is the difference between direct and indirect addressing modes in 8085? Give examples.**  
*Answer*: In Direct Addressing, the 16-bit memory address is specified directly inside the instruction operands (e.g. `LDA 2050H` or `STA 2060H`). In Register Indirect Addressing, the memory address is held inside a register pair, usually HL (e.g. `MOV A, M` or `ADD M`).

---

### CATEGORY 2: MEMORY HIERARCHY & CACHE MEMORY

**Q7: What is the Principle of Locality? Differentiate between Temporal and Spatial locality.**  
*Answer*: The Principle of Locality states that programs access a relatively small portion of their address space at any given time.
- **Temporal Locality**: An item accessed now is likely to be accessed again in the near future (e.g. loop variables, subroutines).
- **Spatial Locality**: Items stored at addresses adjacent to a recently accessed item are likely to be accessed soon (e.g. sequential array traversal, sequential instruction execution).

**Q8: Explain the three cache mapping architectures.**  
*Answer*:
1. **Direct-Mapped Cache**: Each main memory block maps to exactly one predetermined cache line: $\text{Set Index} = (\text{Block Address}) \pmod{\text{Number of Lines}}$.
2. **Fully Associative Cache**: A memory block can be placed in any line within the cache. Requires parallel tag comparators across all lines.
3. **Set-Associative Cache**: The cache is divided into sets, each containing $k$ lines. A memory block maps to a unique set: $\text{Set Index} = (\text{Block Address}) \pmod{\text{Number of Sets}}$, but can occupy any line within that set.

**Q9: What are the "3 C's" of cache misses?**  
*Answer*:
1. **Compulsory (Cold) Misses**: The first access to a block cannot be in cache and must be brought in from main memory.
2. **Capacity Misses**: Occur when the cache cannot hold all the blocks needed during execution of a program even with full associativity.
3. **Conflict Misses**: Occur in direct-mapped or set-associative caches when multiple active memory blocks compete for the same set.

**Q10: What is Average Memory Access Time (AMAT)?**  
*Answer*: $\text{AMAT} = T_{\text{hit}} + (M_{\text{rate}} \times T_{\text{penalty}})$, where $T_{\text{hit}}$ is the time to hit in cache, $M_{\text{rate}}$ is the miss rate ($1 - \text{hit rate}$), and $T_{\text{penalty}}$ is the latency to fetch the missing block from the lower memory hierarchy.

---

### CATEGORY 3: DIGITAL LOGIC & COMBINATIONAL CIRCUITS

**Q11: Differentiate between a Half Adder and a Full Adder.**  
*Answer*: A Half Adder adds two single-bit inputs ($A$ and $B$) producing $\text{Sum} = A \oplus B$ and $\text{Carry} = A \cdot B$. It cannot accept a carry from a previous stage. A Full Adder adds three 1-bit inputs ($A, B, C_{\text{in}}$), producing $\text{Sum} = A \oplus B \oplus C_{\text{in}}$ and $C_{\text{out}} = (A \cdot B) + (C_{\text{in}} \cdot (A \oplus B))$.

**Q12: Why are Multiplexers called "Data Selectors"?**  
*Answer*: A Multiplexer takes $2^n$ data inputs and steers exactly one selected input to a single output line based on an $n$-bit control select word.

**Q13: How does a Priority Encoder resolve multiple simultaneous inputs?**  
*Answer*: Unlike standard encoders that produce erroneous outputs when multiple lines are HIGH, a Priority Encoder enforces a strict hardware hierarchy, outputting the binary code corresponding only to the highest-indexed active line.

---

### CATEGORY 4: ARITHMETIC LOGIC UNIT & COMPUTER ARITHMETIC

**Q14: How does 2's complement subtraction work in hardware using an adder?**  
*Answer*: Subtraction $A - B$ is evaluated as addition of $A$ and the 2's complement of $B$: $A - B = A + (\overline{B} + 1)$. In hardware, this is accomplished by inverting the bits of operand $B$ via XOR gates and setting the initial Carry-In ($C_{\text{in}}$) of the bit-0 adder to 1.

**Q15: What is the condition for detecting signed 2's complement overflow?**  
*Answer*: Signed overflow occurs when adding two numbers of the same sign produces a result of the opposite sign. Mathematically, $OV = C_n \oplus C_{n-1}$, where $C_n$ is the carry out of the sign bit and $C_{n-1}$ is the carry into the sign bit.
