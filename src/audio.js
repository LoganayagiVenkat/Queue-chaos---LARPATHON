/* ==========================================================
   AUDIO ENGINE — Crisp SFX + Gentle Background Music Loop
   Web Audio API (Zero external MP3 files, separate SFX & BGM toggles)
   ========================================================== */

const SFX_KEY = "qc_sfx_on";
const BGM_KEY = "qc_bgm_on";

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxOn = true;
    this.bgmOn = true;
    this.bgmTimer = null;
    this.bgmStep = 0;

    try {
      const s = localStorage.getItem(SFX_KEY);
      const b = localStorage.getItem(BGM_KEY);
      if (s !== null) this.sfxOn = s === "true";
      if (b !== null) this.bgmOn = b === "true";
    } catch (_) {}
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone({ freq = 440, endFreq = null, type = "sine", dur = 0.12, gain = 0.08, delay = 0, ignoreSfxFlag = false }) {
    if (!ignoreSfxFlag && !this.sfxOn) return;
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  startMusic() {
    if (!this.bgmOn || this.bgmTimer) return;
    const melody = [261.6, 329.6, 392.0, 493.9, 392.0, 329.6, 293.7, 349.2];
    const bass = [130.8, 130.8, 146.8, 146.8, 164.8, 164.8, 146.8, 146.8];
    this.bgmTimer = setInterval(() => {
      if (!this.bgmOn) return;
      const i = this.bgmStep % melody.length;
      this.tone({ freq: melody[i], type: "sine", dur: 0.28, gain: 0.022, ignoreSfxFlag: true });
      if (i % 2 === 0) {
        this.tone({ freq: bass[i], type: "triangle", dur: 0.45, gain: 0.018, ignoreSfxFlag: true });
      }
      this.bgmStep++;
    }, 460);
  }

  stopMusic() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  toggleSfx() {
    this.sfxOn = !this.sfxOn;
    try { localStorage.setItem(SFX_KEY, String(this.sfxOn)); } catch (_) {}
    if (this.sfxOn) this.click();
    return this.sfxOn;
  }

  toggleBgm() {
    this.bgmOn = !this.bgmOn;
    try { localStorage.setItem(BGM_KEY, String(this.bgmOn)); } catch (_) {}
    if (this.bgmOn) this.startMusic();
    else this.stopMusic();
    return this.bgmOn;
  }

  click() { this.tone({ freq: 580, endFreq: 840, type: "triangle", dur: 0.055, gain: 0.065 }); }
  pickup() { this.tone({ freq: 380, endFreq: 600, type: "sine", dur: 0.07, gain: 0.065 }); }
  arrival() {
    this.tone({ freq: 494, type: "sine", dur: 0.07, gain: 0.05 });
    this.tone({ freq: 659, type: "sine", dur: 0.09, gain: 0.05, delay: 0.07 });
  }
  alert() {
    this.tone({ freq: 240, endFreq: 190, type: "sawtooth", dur: 0.24, gain: 0.075 });
    this.tone({ freq: 480, endFreq: 420, type: "sawtooth", dur: 0.22, gain: 0.055 });
  }
  emergency() {
    this.tone({ freq: 640, endFreq: 900, type: "sawtooth", dur: 0.14, gain: 0.055 });
    this.tone({ freq: 640, endFreq: 900, type: "sawtooth", dur: 0.14, gain: 0.055, delay: 0.18 });
  }
  assign() {
    this.tone({ freq: 392, endFreq: 680, type: "triangle", dur: 0.1, gain: 0.07 });
    this.tone({ freq: 880, type: "sine", dur: 0.09, gain: 0.045, delay: 0.07 });
  }
  blocked() {
    this.tone({ freq: 185, endFreq: 120, type: "sawtooth", dur: 0.18, gain: 0.075 });
  }
  ripple() {
    this.tone({ freq: 310, endFreq: 145, type: "sawtooth", dur: 0.22, gain: 0.07 });
    this.tone({ freq: 460, endFreq: 200, type: "triangle", dur: 0.25, gain: 0.055, delay: 0.09 });
  }
  taskDone() {
    this.tone({ freq: 587, type: "sine", dur: 0.09, gain: 0.07 });
    this.tone({ freq: 784, type: "sine", dur: 0.11, gain: 0.07, delay: 0.07 });
    this.tone({ freq: 1046, type: "sine", dur: 0.16, gain: 0.065, delay: 0.14 });
  }
  victory() {
    [523, 659, 784, 1046].forEach((n, i) => {
      this.tone({ freq: n, type: "triangle", dur: 0.24, gain: 0.08, delay: i * 0.095 });
    });
  }
}

export const audio = new AudioEngine();
