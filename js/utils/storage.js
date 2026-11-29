/**
 * CPU DETECTIVE X — Storage & Persistence Manager
 * LocalStorage wrapper with backup, import/export, and schema defaults.
 */

const StorageManager = {
  PREFIX: 'cpux_',

  KEYS: {
    SETTINGS: 'settings',
    SAVED_PROGRAMS: 'saved_programs',
    SAVED_CIRCUITS: 'saved_circuits',
    STATS: 'stats',
    QUIZ_HISTORY: 'quiz_history',
    RECENT_MODULES: 'recent_modules'
  },

  getDefaults() {
    return {
      settings: {
        theme: 'dark-default', // dark-default, dark-contrast, dark-slate
        stepSpeed: 300,
        cacheSize: 32,
        blockSize: 4,
        associativity: 1, // 1: Direct, 2: 2-way, 4: 4-way, 0: Full
        replacementPolicy: 'LRU',
        editorFontSize: 14,
        autoSave: true
      },
      stats: {
        totalSimulations: 0,
        programsAnalyzed: 0,
        logicSimulations: 0,
        cacheLookups: 0,
        quizCompleted: 0
      },
      saved_programs: [
        {
          id: 'sample_opt',
          title: 'Optimized 8-bit Array Sum',
          description: 'Sum of elements using HL register pair as a memory pointer',
          timestamp: Date.now(),
          code: `; 8085 Program: Optimized Array Sum
; Adds 5 bytes stored starting at 2050H
; Result stored at 2060H

        LXI H, 2050H    ; Point HL to data array
        MVI C, 05H      ; Count = 5
        XRA A           ; Clear Accumulator (Sum = 0)

LOOP:   ADD M           ; Add memory byte to A
        INX H           ; Move to next byte
        DCR C           ; Decrement counter
        JNZ LOOP        ; Repeat until count is 0

        STA 2060H       ; Store final sum
        HLT             ; Terminate execution`
        },
        {
          id: 'sample_ineff',
          title: 'Demonstration of 6 Inefficiencies',
          description: 'Contains common anti-patterns for CPU Detective X detection engine',
          timestamp: Date.now() - 3600000,
          code: `; 8085 Program: Inefficiency Demonstration
; Rule 1: Suboptimal Accumulator Zeroing
        MVI A, 00H      ; Inefficiency: Use XRA A instead

; Rule 2: Redundant Register Move
        MOV B, A
        MOV A, B        ; Inefficiency: Redundant reverse move

; Rule 3: Redundant Memory Access
        STA 2050H
        LDA 2050H        ; Inefficiency: Value already in Accumulator

; Rule 4: Redundant Comparison after Decrement
        MVI C, 03H
DCR_LP: DCR C
        CPI 00H         ; Inefficiency: DCR already sets Zero flag
        JNZ DCR_LP

; Rule 5: Inefficient 16-bit Pointer Increment
        MOV A, L
        ADI 01H
        MOV L, A        ; Inefficiency: Use INX H instead

        HLT

; Rule 6: Dead / Unreachable Code
        MVI D, 99H      ; Inefficiency: Never reached after HLT
        MOV E, D`
        }
      ],
      saved_circuits: [],
      quiz_history: [],
      recent_modules: ['cpu-analyzer', 'logic-lab', 'cache-lab']
    };
  },

  /**
   * Initialize storage with defaults if not already present
   */
  init() {
    const defaults = this.getDefaults();
    for (const [key, defaultVal] of Object.entries(defaults)) {
      const fullKey = this.PREFIX + key;
      if (localStorage.getItem(fullKey) === null) {
        this.set(key, defaultVal);
      }
    }
  },

  /**
   * Get value from LocalStorage
   */
  get(key) {
    try {
      const item = localStorage.getItem(this.PREFIX + key);
      return item ? JSON.parse(item) : this.getDefaults()[key] || null;
    } catch (e) {
      console.warn(`StorageManager.get error for ${key}:`, e);
      return this.getDefaults()[key] || null;
    }
  },

  /**
   * Set value into LocalStorage
   */
  set(key, val) {
    try {
      localStorage.setItem(this.PREFIX + key, JSON.stringify(val));
      return true;
    } catch (e) {
      console.error(`StorageManager.set error for ${key}:`, e);
      return false;
    }
  },

  /**
   * Increment a statistic counter
   */
  incrementStat(statKey, amount = 1) {
    const stats = this.get(this.KEYS.STATS) || this.getDefaults().stats;
    stats[statKey] = (stats[statKey] || 0) + amount;
    this.set(this.KEYS.STATS, stats);
    return stats[statKey];
  },

  /**
   * Save a user program
   */
  saveProgram(title, code, description = '') {
    const programs = this.get(this.KEYS.SAVED_PROGRAMS) || [];
    const id = 'prog_' + Date.now();
    const newProg = { id, title: title || 'Untitled Program', code, description, timestamp: Date.now() };
    programs.unshift(newProg);
    this.set(this.KEYS.SAVED_PROGRAMS, programs);
    return newProg;
  },

  /**
   * Delete a saved program
   */
  deleteProgram(id) {
    let programs = this.get(this.KEYS.SAVED_PROGRAMS) || [];
    programs = programs.filter(p => p.id !== id);
    this.set(this.KEYS.SAVED_PROGRAMS, programs);
    return programs;
  },

  /**
   * Export all user data as a JSON file
   */
  exportAllData() {
    const data = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      platform: 'CPU Detective X',
      settings: this.get(this.KEYS.SETTINGS),
      stats: this.get(this.KEYS.STATS),
      saved_programs: this.get(this.KEYS.SAVED_PROGRAMS),
      saved_circuits: this.get(this.KEYS.SAVED_CIRCUITS),
      quiz_history: this.get(this.KEYS.QUIZ_HISTORY)
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cpu_detective_x_export_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /**
   * Import data from JSON object
   */
  importData(jsonData) {
    try {
      if (typeof jsonData === 'string') {
        jsonData = JSON.parse(jsonData);
      }
      if (jsonData.settings) this.set(this.KEYS.SETTINGS, jsonData.settings);
      if (jsonData.saved_programs) this.set(this.KEYS.SAVED_PROGRAMS, jsonData.saved_programs);
      if (jsonData.saved_circuits) this.set(this.KEYS.SAVED_CIRCUITS, jsonData.saved_circuits);
      if (jsonData.stats) this.set(this.KEYS.STATS, jsonData.stats);
      if (jsonData.quiz_history) this.set(this.KEYS.QUIZ_HISTORY, jsonData.quiz_history);
      return true;
    } catch (e) {
      console.error('Failed to import JSON data:', e);
      return false;
    }
  }
};

StorageManager.init();
window.StorageManager = StorageManager;
