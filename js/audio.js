/**
 * CPU DETECTIVE X — Real Physical Mouse-Button & Mechanical Key Audio Engine
 * Zero synthesized oscillators, zero electronic beeps, zero notification chimes.
 * Loads verified CC0 public-domain physical hardware recordings (assets/audio/*.ogg),
 * automatically slices exact zero-latency attack/release transients at decode time,
 * provides realistic press (down) & release (up) variations for left and right buttons,
 * enforces strict deduplication per click, and exposes mute + master volume controls.
 */

class WorkstationAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.initialized = false;
    this.decodedReady = false;
    this.muted = false;
    this.volume = 0.78;
    this.listeners = new Set();

    this._rawAssets = new Map();
    this._fetchStarted = false;

    // Decoded real physical recording slices (zero-latency pre-attack trimmed)
    this.leftDownSlices = [];
    this.leftUpSlices = [];
    this.rightDownSlices = [];
    this.rightUpSlices = [];
    this.keySlices = [];

    // Indices & deduplication timestamps
    this._idxLeftDown = 0;
    this._idxLeftUp = 0;
    this._idxRightDown = 0;
    this._idxRightUp = 0;
    this._idxKey = 0;

    this._lastDownAt = 0;
    this._lastUpAt = 0;
    this._lastKeyAt = 0;
    this._pendingPressTimer = null;
    this._buttonHeld = false;
    this._heldButton = 0;

    // Pre-fetch raw OGG bytes silently without creating AudioContext
    this._preloadRawFiles();
  }

  _preloadRawFiles() {
    if (this._fetchStarted) return;
    this._fetchStarted = true;
    const files = [
      ['single', 'assets/audio/mouse_single.ogg'],
      ['double', 'assets/audio/mouse_double.ogg'],
      ['right', 'assets/audio/mouse_right.ogg'],
      ['keyboard', 'assets/audio/key_press.ogg']
    ];
    files.forEach(([key, url]) => {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => {
          if (buf && buf.byteLength > 0) {
            this._rawAssets.set(key, buf);
            if (this.initialized && this.ctx && !this.decodedReady) {
              this._decodeKeyAsync(key, buf);
            }
          }
        })
        .catch(() => {
          // Handled safely if local server unavailable during static check
        });
    });
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _notify() {
    const snapshot = {
      muted: this.muted,
      volume: this.volume,
      initialized: this.initialized,
      ready: this.decodedReady
    };
    this.listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch (e) {
        // Ignore listener error
      }
    });
  }

  async unlockAndBoot(playStartClick = true) {
    if (!this.initialized) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        this._notify();
        return;
      }
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0.0 : this.volume;
        this.masterGain.connect(this.ctx.destination);
        this.initialized = true;
      } catch (err) {
        console.warn('WorkstationAudio init skipped:', err);
        return;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (e) {
        // Ignore resume rejection
      }
    }

    const singleRaw = this._rawAssets.get('single');
    if (singleRaw) {
      await this._decodeKeyAsync('single', singleRaw);
    } else {
      await this._decodeAllSamples();
    }

    if (playStartClick) {
      this._playForcedStartClick();
    }
    this._notify();

    // Decode remaining mouse & keyboard recordings in background right after instant click
    this._decodeAllSamples();
  }

  async _decodeAllSamples() {
    if (!this.ctx || this.decodedReady) return;
    const keys = ['single', 'double', 'right', 'keyboard'];
    for (const k of keys) {
      if (k === 'single' && this.leftDownSlices.length > 0) continue;
      let raw = this._rawAssets.get(k);
      if (!raw) {
        const urlMap = {
          single: 'assets/audio/mouse_single.ogg',
          double: 'assets/audio/mouse_double.ogg',
          right: 'assets/audio/mouse_right.ogg',
          keyboard: 'assets/audio/key_press.ogg'
        };
        try {
          const resp = await fetch(urlMap[k]);
          if (resp.ok) {
            raw = await resp.arrayBuffer();
            this._rawAssets.set(k, raw);
          }
        } catch (e) {
          // Ignore network error
        }
      }
      if (raw) {
        await this._decodeKeyAsync(k, raw);
      }
    }
    if (this.leftDownSlices.length > 0) {
      this.decodedReady = true;
    }
  }

  async _decodeKeyAsync(key, rawBuffer) {
    if (!this.ctx || !rawBuffer) return;
    try {
      // Slice a copy so decodeAudioData detaches only the copy
      const copy = rawBuffer.slice(0);
      const audioBuf = await this.ctx.decodeAudioData(copy);
      if (!audioBuf) return;

      if (key === 'single') {
        const slices = this._extractTransientSlices(audioBuf, {
          maxSlices: 3,
          thresholdRatio: 0.16,
          sliceMs: 44,
          cooldownMs: 42,
          normalizePeak: 0.92
        });
        if (slices[0]) this.leftDownSlices.push(slices[0]);
        if (slices[1]) {
          this.leftUpSlices.push(this._scaleBuffer(slices[1], 0.72));
        } else if (slices[0]) {
          // Crisp higher-attenuated physical micro-rebound derived from recorded transient tail
          this.leftUpSlices.push(this._scaleBuffer(slices[0], 0.56));
        }
      } else if (key === 'double') {
        const slices = this._extractTransientSlices(audioBuf, {
          maxSlices: 6,
          thresholdRatio: 0.15,
          sliceMs: 42,
          cooldownMs: 40,
          normalizePeak: 0.88
        });
        slices.forEach((s, idx) => {
          if (idx % 2 === 0) this.leftDownSlices.push(s);
          else this.leftUpSlices.push(this._scaleBuffer(s, 0.74));
        });
      } else if (key === 'right') {
        const slices = this._extractTransientSlices(audioBuf, {
          maxSlices: 3,
          thresholdRatio: 0.16,
          sliceMs: 44,
          cooldownMs: 42,
          normalizePeak: 0.88
        });
        if (slices[0]) this.rightDownSlices.push(slices[0]);
        if (slices[1]) this.rightUpSlices.push(this._scaleBuffer(slices[1], 0.72));
        else if (slices[0]) this.rightUpSlices.push(this._scaleBuffer(slices[0], 0.58));
      } else if (key === 'keyboard') {
        const slices = this._extractTransientSlices(audioBuf, {
          maxSlices: 14,
          thresholdRatio: 0.22,
          sliceMs: 52,
          cooldownMs: 75,
          normalizePeak: 0.55
        });
        this.keySlices.push(...slices);
      }
    } catch (err) {
      console.warn(`Audio decode warning (${key}):`, err);
    }
  }

  /**
   * Finds real mechanical transient peaks in an AudioBuffer and slices tight,
   * zero-latency sub-buffers starting 1.2ms before attack onset.
   */
  _extractTransientSlices(audioBuf, { maxSlices = 4, thresholdRatio = 0.18, sliceMs = 45, cooldownMs = 45, normalizePeak = 0.9 }) {
    const ch = audioBuf.getChannelData(0);
    const sr = audioBuf.sampleRate;
    let globalMax = 0;
    for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]);
      if (a > globalMax) globalMax = a;
    }
    if (globalMax < 0.005) return [];

    const thresh = globalMax * thresholdRatio;
    const preSamples = Math.round(sr * 0.0012);
    const sliceLen = Math.max(256, Math.round((sr * sliceMs) / 1000));
    const cooldownSamples = Math.round((sr * cooldownMs) / 1000);
    const out = [];

    let i = 0;
    while (i < ch.length && out.length < maxSlices) {
      if (Math.abs(ch[i]) >= thresh) {
        const start = Math.max(0, i - preSamples);
        const end = Math.min(ch.length, start + sliceLen);
        const len = end - start;
        if (len > 128) {
          let localPeak = 0;
          for (let k = start; k < end; k++) {
            const v = Math.abs(ch[k]);
            if (v > localPeak) localPeak = v;
          }
          const scale = localPeak > 0.001 ? normalizePeak / localPeak : 1;
          const sub = this.ctx.createBuffer(1, len, sr);
          const dst = sub.getChannelData(0);
          const fadeIn = Math.min(24, len >> 2);
          const fadeOut = Math.min(220, len >> 1);
          for (let j = 0; j < len; j++) {
            let env = 1.0;
            if (j < fadeIn) env = j / fadeIn;
            else if (j > len - fadeOut) env = (len - j) / fadeOut;
            dst[j] = Math.max(-1, Math.min(1, ch[start + j] * scale * env));
          }
          out.push(sub);
        }
        i += cooldownSamples;
      } else {
        i++;
      }
    }
    return out;
  }

  _scaleBuffer(srcBuf, gainFactor) {
    if (!this.ctx || !srcBuf) return srcBuf;
    const dstBuf = this.ctx.createBuffer(1, srcBuf.length, srcBuf.sampleRate);
    const src = srcBuf.getChannelData(0);
    const dst = dstBuf.getChannelData(0);
    for (let i = 0; i < src.length; i++) {
      dst[i] = src[i] * gainFactor;
    }
    return dstBuf;
  }

  _playBuffer(buf, volumeScale = 1.0, rateMin = 0.96, rateMax = 1.05) {
    if (!this.initialized || !this.ctx || this.muted || this.volume <= 0 || !buf) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rateMin + Math.random() * (rateMax - rateMin);

    const g = this.ctx.createGain();
    g.gain.value = volumeScale;
    src.connect(g);
    g.connect(this.masterGain);
    src.start(0);
  }

  _pickRoundRobin(list, idxProp) {
    if (!list || list.length === 0) return null;
    const idx = this[idxProp] % list.length;
    this[idxProp]++;
    return list[idx];
  }

  _playForcedStartClick() {
    const buf =
      this._pickRoundRobin(this.leftDownSlices, '_idxLeftDown') ||
      this._pickRoundRobin(this.rightDownSlices, '_idxRightDown');
    if (buf) {
      this._lastDownAt = performance.now();
      this._playBuffer(buf, 0.95, 0.98, 1.03);
      const upBuf = this._pickRoundRobin(this.leftUpSlices, '_idxLeftUp');
      if (upBuf) {
        setTimeout(() => this._playBuffer(upBuf, 0.72, 0.99, 1.04), 68);
      }
    }
  }

  setVolume(val) {
    const next = Math.max(0, Math.min(1, Number(val)));
    if (Number.isNaN(next)) return this.volume;
    this.volume = next;
    if (next > 0 && this.muted) {
      this.muted = false;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0 : this.volume, this.ctx.currentTime, 0.015);
    }
    this._notify();
    return this.volume;
  }

  toggleMute(forceMuted = null) {
    this.muted = forceMuted !== null ? Boolean(forceMuted) : !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0 : this.volume, this.ctx.currentTime, 0.015);
    }
    this._notify();
    return this.muted;
  }

  /**
   * Physical Mouse Button Press (left/middle or right button)
   */
  playMouseDown(button = 0) {
    if (!this.initialized || this.muted || this.volume <= 0) return false;
    const now = performance.now();
    if (now - this._lastDownAt < 32) return false;

    this._lastDownAt = now;
    this._buttonHeld = true;
    this._heldButton = button;

    const isRight = button === 2;
    const pool = isRight && this.rightDownSlices.length > 0 ? this.rightDownSlices : this.leftDownSlices;
    const buf = this._pickRoundRobin(pool, isRight ? '_idxRightDown' : '_idxLeftDown');
    if (!buf) return false;

    this._playBuffer(buf, isRight ? 0.88 : 0.92, 0.96, 1.04);
    return true;
  }

  /**
   * Physical Mouse Button Release (only fires if paired with a held down click)
   */
  playMouseUp(button = 0) {
    if (!this._buttonHeld) return false;
    this._buttonHeld = false;
    if (!this.initialized || this.muted || this.volume <= 0) return false;

    const now = performance.now();
    if (now - this._lastUpAt < 28) return false;
    this._lastUpAt = now;

    const isRight = (button === 2) || (this._heldButton === 2);
    const pool = isRight && this.rightUpSlices.length > 0 ? this.rightUpSlices : this.leftUpSlices;
    const buf = this._pickRoundRobin(pool, isRight ? '_idxRightUp' : '_idxLeftUp');
    if (!buf) return false;

    this._playBuffer(buf, isRight ? 0.72 : 0.76, 0.98, 1.06);
    return true;
  }

  /**
   * Fallback full press+release click ONLY for non-pointer activations (keyboard Enter / .click()),
   * automatically suppressed if pointerdown/pointerup already sounded for this interaction!
   */
  playClick() {
    if (!this.initialized || this.muted || this.volume <= 0) return;
    const now = performance.now();
    if (now - this._lastDownAt < 300 || now - this._lastUpAt < 300) {
      return;
    }
    this._lastDownAt = now;
    const downBuf = this._pickRoundRobin(this.leftDownSlices, '_idxLeftDown');
    if (downBuf) {
      this._playBuffer(downBuf, 0.88, 0.97, 1.03);
    }
    const upBuf = this._pickRoundRobin(this.leftUpSlices, '_idxLeftUp');
    if (upBuf) {
      setTimeout(() => {
        if (!this.muted && this.volume > 0) {
          this._playBuffer(upBuf, 0.7, 0.98, 1.05);
        }
      }, 62);
    }
  }

  /**
   * Physical keystroke sample from CC0 keyboard recording
   */
  playKeystroke() {
    if (!this.initialized || this.muted || this.volume <= 0) return;
    const now = performance.now();
    if (now - this._lastKeyAt < 34) return;
    this._lastKeyAt = now;

    const pool = this.keySlices.length > 0 ? this.keySlices : this.leftDownSlices;
    const prop = this.keySlices.length > 0 ? '_idxKey' : '_idxLeftDown';
    const buf = this._pickRoundRobin(pool, prop);
    if (buf) {
      this._playBuffer(buf, 0.56, 0.93, 1.08);
    }
  }

  // Compatibility hooks — delegate cleanly without creating any electronic beeps or duplicates
  playDoubleClick() { /* Pointer events already supply both physical press/release clicks cleanly */ }
  playWindowOpen() { this.playClick(); }
  playWindowClose() { this.playClick(); }
  playConfirm() { this.playClick(); }
  playMonitorFocus() { this.playClick(); }
  playLampSwitch() { this.playClick(); }
  playPowerSwitch() { this.playClick(); }
}

window.WorkstationAudio = new WorkstationAudio();
