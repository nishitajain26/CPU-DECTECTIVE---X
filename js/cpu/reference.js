/**
 * CPU DETECTIVE X — 8085 Instruction Reference Database & Search Engine
 * Searchable, filterable interactive encyclopedia of all supported 8085 instructions.
 */

class InstructionReference {
  constructor(containerId = 'reference-view') {
    this.container = document.getElementById(containerId);
    this.searchQuery = '';
    this.selectedCategory = 'All';
  }

  setCategory(cat) {
    this.selectedCategory = cat;
    this.render();
  }

  setSearchQuery(q) {
    this.searchQuery = q.toLowerCase().trim();
    this.render();
  }

  getFilteredList() {
    let list = Object.entries(INSTRUCTION_DATA).map(([mnemonic, data]) => ({
      mnemonic,
      ...data
    }));

    if (this.selectedCategory !== 'All') {
      list = list.filter(item => item.category === this.selectedCategory);
    }

    if (this.searchQuery) {
      list = list.filter(item =>
        item.mnemonic.toLowerCase().includes(this.searchQuery) ||
        item.description.toLowerCase().includes(this.searchQuery) ||
        item.flags.toLowerCase().includes(this.searchQuery) ||
        item.addressing.toLowerCase().includes(this.searchQuery)
      );
    }

    return list;
  }

  render() {
    if (!this.container) return;

    const list = this.getFilteredList();
    const categories = ['All', 'Data Transfer', 'Arithmetic', 'Logical', 'Branching', 'Machine Control'];

    this.container.innerHTML = `
      <div class="glass-card reference-wrapper">
        <div class="card-header-flex">
          <div>
            <h3 class="gate-title">8085 Instruction Set Reference Manual</h3>
            <p class="gate-subtitle">Searchable catalog with opcode timings, bytes, flags, and addressing modes</p>
          </div>
          <div class="status-pill status-pill-high">
            ${list.length} Instructions Found
          </div>
        </div>

        <!-- Search & Filter Controls -->
        <div class="reference-filter-bar">
          <div class="search-input-wrapper">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="ref-search-input" class="search-input" placeholder="Search mnemonic, flags, addressing mode, keyword..." value="${Helpers.escapeHtml(this.searchQuery)}">
          </div>

          <div class="ref-cat-tabs">
            ${categories.map(c => `
              <button class="cat-pill-btn ${c === this.selectedCategory ? 'cat-pill-active' : ''}" data-ref-cat="${c}">
                ${c}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Instructions Table -->
        <div class="ref-table-container">
          <table class="ref-table">
            <thead>
              <tr>
                <th>Mnemonic</th>
                <th>Category</th>
                <th>Bytes</th>
                <th>Machine Cycles</th>
                <th>T-States</th>
                <th>Flags Affected</th>
                <th>Addressing Mode</th>
                <th>Functional Description</th>
              </tr>
            </thead>
            <tbody>
              ${list.length ? list.map(item => `
                <tr>
                  <td><code class="ref-mnemonic">${item.mnemonic}</code></td>
                  <td><span class="ref-cat-tag cat-${item.category.toLowerCase().replace(/\s+/g, '-')}">${item.category}</span></td>
                  <td><strong>${item.bytes} Byte(s)</strong></td>
                  <td>${item.cycles} MC</td>
                  <td><strong>${item.tStates} T</strong></td>
                  <td><span class="ref-flags">${item.flags}</span></td>
                  <td><span class="ref-addressing">${item.addressing}</span></td>
                  <td class="ref-desc">${item.description}</td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="8" class="text-center text-muted">No instructions match "${Helpers.escapeHtml(this.searchQuery)}".</td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.attachEvents();
  }

  attachEvents() {
    const input = document.getElementById('ref-search-input');
    input?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.toLowerCase().trim();
      // Debounce or direct render
      this.render();
      // Keep focus on input after re-render
      const newInput = document.getElementById('ref-search-input');
      if (newInput) {
        newInput.focus();
        newInput.selectionStart = newInput.selectionEnd = newInput.value.length;
      }
    });

    this.container.querySelectorAll('[data-ref-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.setCategory(btn.getAttribute('data-ref-cat'));
      });
    });
  }
}

window.InstructionReference = InstructionReference;
