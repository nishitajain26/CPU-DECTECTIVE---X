/**
 * CPU DETECTIVE X — Utility & Helper Functions
 * Robust formatting, conversions, sanitization, and UI helpers.
 */

const Helpers = {
  /**
   * Escape HTML to prevent XSS vulnerabilities
   */
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * Convert number to 8-bit Hex string (e.g., 0x2A -> "2A")
   */
  toHex8(val) {
    val = (val || 0) & 0xFF;
    return val.toString(16).toUpperCase().padStart(2, '0');
  },

  /**
   * Convert number to 16-bit Hex string (e.g., 0x2050 -> "2050")
   */
  toHex16(val) {
    val = (val || 0) & 0xFFFF;
    return val.toString(16).toUpperCase().padStart(4, '0');
  },

  /**
   * Convert number to 8-bit Binary string (e.g., 5 -> "00000101")
   */
  toBin8(val) {
    val = (val || 0) & 0xFF;
    return val.toString(2).padStart(8, '0');
  },

  /**
   * Convert number to 16-bit Binary string
   */
  toBin16(val) {
    val = (val || 0) & 0xFFFF;
    return val.toString(2).padStart(16, '0');
  },

  /**
   * Parse hex or decimal string to integer
   */
  parseNumber(str) {
    if (typeof str === 'number') return str;
    if (!str) return 0;
    str = String(str).trim();
    if (str.toUpperCase().endsWith('H')) {
      return parseInt(str.slice(0, -1), 16) || 0;
    }
    if (str.toLowerCase().startsWith('0x')) {
      return parseInt(str, 16) || 0;
    }
    if (str.toUpperCase().endsWith('B')) {
      return parseInt(str.slice(0, -1), 2) || 0;
    }
    return parseInt(str, 10) || 0;
  },

  /**
   * Calculate parity flag (1 if even number of 1-bits, else 0)
   */
  calculateParity(val) {
    val = val & 0xFF;
    let count = 0;
    for (let i = 0; i < 8; i++) {
      if ((val >> i) & 1) count++;
    }
    return (count % 2 === 0) ? 1 : 0;
  },

  /**
   * Convert signed 8-bit integer (-128 to 127) to unsigned (0 to 255)
   */
  signedToUnsigned8(val) {
    return val & 0xFF;
  },

  /**
   * Convert unsigned 8-bit integer (0 to 255) to signed (-128 to 127)
   */
  unsignedToSigned8(val) {
    val = val & 0xFF;
    return val > 127 ? val - 256 : val;
  },

  /**
   * Display a non-intrusive toast notification
   */
  showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-slide-in`;
    
    const iconMap = {
      success: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
      error: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
      warning: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
      info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
    };

    toast.innerHTML = `
      <div class="toast-icon">${iconMap[type] || iconMap.info}</div>
      <div class="toast-message">${this.escapeHtml(message)}</div>
      <button class="toast-close" aria-label="Close">&times;</button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 250);
    });

    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement) {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 250);
      }
    }, duration);
  },

  /**
   * Simple Debounce helper
   */
  debounce(func, wait = 250) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  /**
   * Format number with commas (e.g. 1024 -> "1,024")
   */
  formatNumber(num) {
    return Number(num || 0).toLocaleString();
  },

  /**
   * Format percentage
   */
  formatPercent(val) {
    return (Number(val) || 0).toFixed(1) + '%';
  }
};

window.Helpers = Helpers;
