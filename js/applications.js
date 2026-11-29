/**
 * CPU DETECTIVE X — CDX OS Application Registry (9 Applications Only — No Experience App)
 */

window.buildCDXApplications = function buildCDXApplications({ openApp }) {
  const TEAM_MEMBERS = [
    { num: '01', name: 'Sourabh Paliwal', roll: '992610170004' },
    { num: '02', name: 'Riya Rawat', roll: '9926101700005' },
    { num: '03', name: 'Astha Bharadwaj', roll: '992610170021' },
    { num: '04', name: 'Nishita Jain', roll: '992610170001' },
    { num: '05', name: 'Jatin Sharma', roll: '992610170058' }
  ];

  const MODULES_SUMMARY = [
    { id: 'cpu-arch', name: 'CPU Architecture Lab', desc: '12 processor units, system buses & live Fetch-Decode-Execute cycles.' },
    { id: 'logic-gates', name: 'Logic Gate Lab', desc: 'Visual multi-gate builder, Boolean expressions, truth tables, adders, MUX, decoder & encoder.' },
    { id: 'cpu-8085', name: '8085 Microprocessor', desc: 'Interactive assembler, registers, flags, memory viewer & 3D 40-pin DIP die.' },
    { id: 'memory-lab', name: 'Memory Hierarchy Lab', desc: '6-tier memory stack (Registers -> L1/L2/L3 -> RAM -> Storage) & cache hits/misses.' },
    { id: 'alu-lab', name: 'ALU Playground', desc: '8-bit binary arithmetic (ADD, SUB, MUL, DIV), logic, comparisons & flags.' },
    { id: 'cpu-builder', name: 'CPU Builder', desc: 'Place, move, rotate, connect, validate & simulate custom motherboard datapaths.' }
  ];

  const ICONS = {
    about: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    project: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    cpuArch: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="2" x2="9" y2="5"/><line x1="15" y1="2" x2="15" y2="5"/><line x1="9" y1="19" x2="9" y2="22"/><line x1="15" y1="19" x2="15" y2="22"/></svg>',
    logic: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h6a5 5 0 0 1 0 10H4z"/><line x1="2" y1="10" x2="4" y2="10"/><line x1="2" y1="14" x2="4" y2="14"/><line x1="15" y1="12" x2="22" y2="12"/></svg>',
    cpu8085: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="7" y="4" width="10" height="16" rx="1"/><line x1="4" y1="7" x2="7" y2="7"/><line x1="4" y1="12" x2="7" y2="12"/><line x1="4" y1="17" x2="7" y2="17"/><line x1="17" y1="7" x2="20" y2="7"/><line x1="17" y1="12" x2="20" y2="12"/><line x1="17" y1="17" x2="20" y2="17"/></svg>',
    memory: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="4" rx="1"/><rect x="4" y="10" width="16" height="4" rx="1"/><rect x="4" y="16" width="16" height="4" rx="1"/></svg>',
    alu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="4 4 20 8 20 16 4 20 8 12 4 4"/></svg>',
    builder: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><line x1="10" y1="6.5" x2="14" y2="6.5"/><line x1="17.5" y1="10" x2="17.5" y2="14"/><rect x="3" y="14" width="7" height="7"/></svg>',
    contact: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>'
  };

  return [
    {
      id: 'about',
      code: 'DOC',
      title: 'ABOUT CPU DETECTIVE X',
      desktopLabel: 'ABOUT',
      shortTitle: 'ABOUT',
      width: 810,
      height: 600,
      x: 248,
      y: 24,
      iconSvg: ICONS.about,
      mount(container) {
        container.innerHTML = `
          <div class="app-shell">
            <div class="app-header">
              <div>
                <h2>ABOUT CPU DETECTIVE X</h2>
                <p>Interactive 3D Computer System Architecture & Microprocessor Workstation</p>
              </div>
              <span class="os-title-badge">CDX OS // CSA</span>
            </div>

            <div class="app-card">
              <h3>Project Overview</h3>
              <p>
                <strong>CPU DETECTIVE X</strong> transforms classic Computer System Architecture concepts into a cohesive
                3D desk workstation running a custom interactive operating system (<code>CDX OS</code>). Rather than passive
                slides, learners inspect hardware directly inside the CRT workspace—building multi-gate logic networks,
                executing Intel 8085 assembly programs, tracing cache hits across memory levels, computing 8-bit ALU flags,
                and wiring custom processor datapaths.
              </p>
            </div>

            <div class="app-grid-3">
              <div class="app-card">
                <h3>Core Objectives</h3>
                <p style="font-size:12px;color:var(--os-text-muted);">
                  Visualize digital logic, register transfers, bus synchronization, and memory hierarchies in real time.
                </p>
              </div>
              <div class="app-card">
                <h3>Interactive Pedagogy</h3>
                <p style="font-size:12px;color:var(--os-text-muted);">
                  Bridge Boolean equations directly to live truth tables, ALU flag latches, and 8085 machine cycles.
                </p>
              </div>
              <div class="app-card">
                <h3>Hands-On Synthesis</h3>
                <p style="font-size:12px;color:var(--os-text-muted);">
                  Enable students to design circuits and modular CPU architectures, validate wiring, and simulate data flow.
                </p>
              </div>
            </div>

            <div class="app-card">
              <h3>OUR TEAM / PROJECT MEMBERS</h3>
              <div class="team-grid">
                ${TEAM_MEMBERS.map(
                  (m) => `
                  <div class="team-card">
                    <div class="team-card-head">
                      <span class="team-num">MEMBER ${m.num}</span>
                      <span class="team-dot" aria-hidden="true"></span>
                    </div>
                    <div class="team-name">${Helpers.escapeHtml(m.name)}</div>
                    <div class="team-roll">
                      <span class="team-roll-label">Roll No</span>
                      <span class="team-roll-val">${Helpers.escapeHtml(m.roll)}</span>
                    </div>
                  </div>
                `
                ).join('')}
              </div>
            </div>

            <div class="app-card">
              <h3>Educational Modules Included</h3>
              <div class="app-grid-2" style="margin-bottom:10px;">
                ${MODULES_SUMMARY.map(
                  (mod) => `
                  <div style="background:#171b22;border:1px solid #353e4e;padding:8px 10px;border-radius:3px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div>
                      <div style="font-family:var(--font-mono);font-size:11px;color:#f3d296;font-weight:600;">${Helpers.escapeHtml(mod.name)}</div>
                      <div style="font-size:11px;color:#9aa5b5;">${Helpers.escapeHtml(mod.desc)}</div>
                    </div>
                    <button type="button" class="cdx-btn" data-about-launch="${mod.id}">Open</button>
                  </div>
                `
                ).join('')}
              </div>
              <h3>Technologies Used</h3>
              <div class="tech-pills">
                <span class="tech-pill">HTML5</span>
                <span class="tech-pill">CSS3</span>
                <span class="tech-pill">Vanilla JavaScript</span>
                <span class="tech-pill">Three.js r128</span>
                <span class="tech-pill">CSS3DRenderer</span>
                <span class="tech-pill">WebGL</span>
                <span class="tech-pill">GSAP 3.12.5</span>
                <span class="tech-pill">Web Audio API</span>
              </div>
            </div>
          </div>
        `;

        container.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-about-launch]');
          if (btn && openApp) openApp(btn.dataset.aboutLaunch);
        });
      }
    },

    {
      id: 'project',
      code: 'CSA',
      title: 'PROJECT — CSA ATLAS',
      desktopLabel: 'PROJECT',
      shortTitle: 'PROJECT',
      width: 820,
      height: 590,
      x: 256,
      y: 34,
      iconSvg: ICONS.project,
      mount(container) {
        let activeStage = 0;
        const STAGES = [
          {
            title: 'Stage 1 — Instruction Fetch (MAR <- PC, MDR <- RAM[MAR])',
            path: 'Program Counter places 2000H on the Address Bus -> Control Bus asserts RD -> Memory returns opcode byte onto Data Bus into IR.',
            lab: 'cpu-arch'
          },
          {
            title: 'Stage 2 — Decode & Combinational Logic Gate Activation',
            path: 'Control Unit decodes bits of IR through logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR), multiplexers, and decoders.',
            lab: 'logic-gates'
          },
          {
            title: 'Stage 3 — ALU Execution & Flag Latch',
            path: 'ALU computes arithmetic (ADD, SUB, MUL, DIV) and bitwise operations across operands A & B, updating status flags.',
            lab: 'alu-lab'
          },
          {
            title: 'Stage 4 — Memory Hierarchy Write-Back',
            path: 'Operands resolve across CPU Registers -> L1 SRAM Cache -> L2/L3 -> DRAM Main Memory -> Secondary Storage via tag matching.',
            lab: 'memory-lab'
          }
        ];

        container.innerHTML = `
          <div class="app-shell">
            <div class="app-header">
              <div>
                <h2>PROJECT: CPU DETECTIVE X</h2>
                <p>Objectives, Architecture Topics & Interactive CSA Laboratory Modules</p>
              </div>
            </div>

            <div class="app-grid-2">
              <div class="app-card">
                <h3>1. Digital Logic & Boolean Synthesis</h3>
                <p style="font-size:12px;color:var(--os-text-muted);">
                  Every digital system starts from AND, OR, NOT, NAND, NOR, XOR, and XNOR gates wired into Half/Full
                  Adders, Multiplexers, Decoders, Encoders, and sequential Flip-Flops.
                </p>
              </div>
              <div class="app-card">
                <h3>2. CPU Architecture & 8085 Assembly</h3>
                <p style="font-size:12px;color:var(--os-text-muted);">
                  Instructions move step-by-step through PC, MAR, MDR, IR, Control Unit, General-Purpose Registers,
                  Accumulator, ALU, Flags, and decoupled Address/Data/Control buses.
                </p>
              </div>
              <div class="app-card">
                <h3>3. Memory Hierarchy & Cache Mapping</h3>
                <p style="font-size:12px;color:var(--os-text-muted);">
                  Demonstrates latency tradeoffs from Registers and L1/L2/L3 SRAM caches down to Main RAM and NVMe
                  storage through live cache hit and miss lookups.
                </p>
              </div>
              <div class="app-card">
                <h3>4. Custom CPU Construction</h3>
                <p style="font-size:12px;color:var(--os-text-muted);">
                  Interactive hardware workbench to place, move, rotate, connect, validate, and simulate processor
                  topologies in real time.
                </p>
              </div>
            </div>

            <div class="app-card">
              <h3>Interactive Architecture Data-Travel Walkthrough</h3>
              <div class="cdx-btn-row" style="margin-bottom:10px;">
                ${STAGES.map(
                  (s, i) => `<button type="button" class="cdx-btn ${i === 0 ? 'active' : ''}" data-proj-stage="${i}">Phase 0${i + 1}</button>`
                ).join('')}
              </div>
              <div id="proj-stage-box" style="background:#161a21;border:1px solid #353e4e;padding:10px 12px;border-radius:3px;"></div>
            </div>
          </div>
        `;

        function renderStage() {
          const st = STAGES[activeStage];
          const box = container.querySelector('#proj-stage-box');
          if (box) {
            box.innerHTML = `
              <div style="font-family:var(--font-mono);font-size:12px;color:#f3d296;margin-bottom:4px;">${Helpers.escapeHtml(st.title)}</div>
              <p style="font-size:12px;color:#d6dde8;margin-bottom:8px;">${Helpers.escapeHtml(st.path)}</p>
              <button type="button" class="cdx-btn primary" data-proj-launch="${st.lab}">Launch Related Lab -></button>
            `;
          }
          container.querySelectorAll('[data-proj-stage]').forEach((b) => {
            b.classList.toggle('active', Number(b.dataset.projStage) === activeStage);
          });
        }

        container.addEventListener('click', (e) => {
          const stBtn = e.target.closest('[data-proj-stage]');
          if (stBtn) {
            activeStage = Number(stBtn.dataset.projStage);
            renderStage();
          } else if (e.target.closest('[data-proj-launch]')) {
            const labId = e.target.closest('[data-proj-launch]').dataset.projLaunch;
            if (openApp) openApp(labId);
          }
        });

        renderStage();
      }
    },

    {
      id: 'cpu-arch',
      code: 'ARCH',
      title: 'CPU ARCHITECTURE LAB',
      desktopLabel: 'CPU ARCHITECTURE LAB',
      shortTitle: 'CPU ARCH',
      width: 900,
      height: 625,
      x: 170,
      y: 22,
      iconSvg: ICONS.cpuArch,
      mount(container, ctx) {
        return window.mountCPUSimulatorLab(container, ctx);
      }
    },

    {
      id: 'logic-gates',
      code: 'GATE',
      title: 'LOGIC GATE LAB',
      desktopLabel: 'LOGIC GATE LAB',
      shortTitle: 'LOGIC LAB',
      width: 930,
      height: 645,
      x: 155,
      y: 20,
      iconSvg: ICONS.logic,
      mount(container, ctx) {
        return window.mountLogicGateLab(container, ctx);
      }
    },

    {
      id: 'cpu-8085',
      code: '8085',
      title: '8085 MICROPROCESSOR',
      desktopLabel: '8085 MICROPROCESSOR',
      shortTitle: '8085 LAB',
      width: 925,
      height: 640,
      x: 162,
      y: 18,
      iconSvg: ICONS.cpu8085,
      mount(container, ctx) {
        return window.mount8085Microprocessor(container, ctx);
      }
    },

    {
      id: 'memory-lab',
      code: 'MEM',
      title: 'MEMORY HIERARCHY LAB',
      desktopLabel: 'MEMORY HIERARCHY LAB',
      shortTitle: 'MEMORY LAB',
      width: 900,
      height: 620,
      x: 180,
      y: 28,
      iconSvg: ICONS.memory,
      mount(container, ctx) {
        return window.mountMemoryLab(container, ctx);
      }
    },

    {
      id: 'alu-lab',
      code: 'ALU',
      title: 'ALU PLAYGROUND',
      desktopLabel: 'ALU PLAYGROUND',
      shortTitle: 'ALU LAB',
      width: 900,
      height: 625,
      x: 184,
      y: 32,
      iconSvg: ICONS.alu,
      mount(container, ctx) {
        return window.mountALUPlayground(container, ctx);
      }
    },

    {
      id: 'cpu-builder',
      code: 'BLD',
      title: 'CPU BUILDER',
      desktopLabel: 'CPU BUILDER',
      shortTitle: 'CPU BUILD',
      width: 920,
      height: 635,
      x: 166,
      y: 24,
      iconSvg: ICONS.builder,
      mount(container, ctx) {
        return window.mountCPUBuilder(container, ctx);
      }
    },

    {
      id: 'contact',
      code: 'MSG',
      title: 'CONTACT & TEAM DIRECTORY',
      desktopLabel: 'CONTACT',
      shortTitle: 'CONTACT',
      width: 760,
      height: 560,
      x: 245,
      y: 42,
      iconSvg: ICONS.contact,
      mount(container, { showToast }) {
        container.innerHTML = `
          <div class="app-shell">
            <div class="app-header">
              <div>
                <h2>CONTACT & PROJECT TEAM</h2>
                <p>CPU DETECTIVE X Academic Project Contributors & Feedback Terminal</p>
              </div>
            </div>

            <div class="app-split-lab">
              <div class="app-card">
                <h3>PROJECT TEAM MEMBERS</h3>
                <div class="team-list-rows">
                  ${TEAM_MEMBERS.map(
                    (m) => `
                    <div class="team-card team-row">
                      <div class="team-row-left">
                        <span class="team-num">${m.num}</span>
                        <span class="team-name">${Helpers.escapeHtml(m.name)}</span>
                      </div>
                      <div class="team-roll-val">${Helpers.escapeHtml(m.roll)}</div>
                    </div>
                  `
                  ).join('')}
                </div>
              </div>

              <div class="app-card">
                <h3>Send Project Inquiry / Note</h3>
                <form id="cdx-contact-form" style="display:flex;flex-direction:column;gap:10px;">
                  <div>
                    <label style="font-family:var(--font-mono);font-size:11px;color:var(--os-text-muted);display:block;margin-bottom:4px;">Your Name</label>
                    <input type="text" id="contact-name" class="cdx-input" placeholder="Enter your name" required />
                  </div>
                  <div>
                    <label style="font-family:var(--font-mono);font-size:11px;color:var(--os-text-muted);display:block;margin-bottom:4px;">Sender Contact / Reference</label>
                    <input type="text" id="contact-ref" class="cdx-input" placeholder="Your department or contact handle" required />
                  </div>
                  <div>
                    <label style="font-family:var(--font-mono);font-size:11px;color:var(--os-text-muted);display:block;margin-bottom:4px;">Message</label>
                    <textarea id="contact-msg" class="cdx-textarea" style="min-height:110px;" placeholder="Questions or feedback about CPU DETECTIVE X..." required></textarea>
                  </div>
                  <button type="submit" class="cdx-btn primary">Submit Message</button>
                  <div id="contact-status" style="font-family:var(--font-mono);font-size:11px;color:#8de0a8;min-height:18px;"></div>
                </form>
              </div>
            </div>
          </div>
        `;

        const form = container.querySelector('#cdx-contact-form');
        const statusEl = container.querySelector('#contact-status');
        if (form) {
          form.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameVal = container.querySelector('#contact-name').value.trim();
            if (!nameVal) return;
            if (statusEl) {
              statusEl.textContent = `Message logged locally from ${nameVal}. Thank you for reviewing CPU DETECTIVE X.`;
            }
            if (window.WorkstationAudio) window.WorkstationAudio.playConfirm();
            if (showToast) showToast('Contact form note recorded.');
            form.reset();
          });
        }
      }
    }
  ];
};
