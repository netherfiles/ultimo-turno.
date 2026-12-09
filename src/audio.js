// Áudio sintetizado (sem arquivos externos).
// Fase 1: ambiente, passos, portas, interface.
// A voz e o áudio espacial entram na Fase 4.

export class AudioEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.master = null;
    this.sfx = null;
    this.amb = null;
    this.ready = false;
    this._stepAcc = 0;
  }

  init() {
    if (this.ctx) { this.ctx.resume && this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.sfx = this.ctx.createGain();
    this.sfx.connect(this.master);
    this.amb = this.ctx.createGain();
    this.amb.connect(this.master);
    this.applyVolumes();
    this._noise = this._noiseBuffer(2.4);
    this._startAmbience();
    this.ready = true;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const s = this.settings;
    this.master.gain.value = s.volMaster;
    this.sfx.gain.value = s.volSfx * 0.9;
    this.amb.gain.value = 0.55 * (0.4 + s.volSfx * 0.6);
  }

  _noiseBuffer(seconds) {
    const n = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // Zumbido de geladeiras + ventilação de teto.
  _startAmbience() {
    const ctx = this.ctx;
    const loop = (filterType, freq, gain, q) => {
      const src = ctx.createBufferSource();
      src.buffer = this._noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
      const g = ctx.createGain(); g.gain.value = gain;
      src.connect(f); f.connect(g); g.connect(this.amb);
      src.start();
      return g;
    };
    this._hum = loop('lowpass', 120, 0.32, 0.7);
    this._air = loop('bandpass', 620, 0.035, 0.8);

    // Lâmpada fluorescente: 120 Hz com cliques ocasionais.
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth'; osc.frequency.value = 120;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 6;
    const og = ctx.createGain(); og.gain.value = 0.012;
    osc.connect(bp); bp.connect(og); og.connect(this.amb);
    osc.start();
    this._buzz = og;

    // Zumbido grave de tensão.
    const low = ctx.createOscillator();
    low.type = 'sine'; low.frequency.value = 42;
    const lg = ctx.createGain(); lg.gain.value = 0.028;
    low.connect(lg); lg.connect(this.amb);
    low.start();
  }

  setTension(t) {
    // t: 0..1 — usado na Fase 3 quando o monstro se aproxima.
    if (!this.ready) return;
    const v = Math.max(0, Math.min(1, t));
    this._hum.gain.value = 0.32 - v * 0.12;
    this._buzz.gain.value = 0.012 + v * 0.03;
  }

  step(running, crouch) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noise;
    src.playbackRate.value = 1 + Math.random() * 0.3;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = crouch ? 700 : running ? 1500 : 1100;
    const g = ctx.createGain();
    const peak = (crouch ? 0.09 : running ? 0.26 : 0.17) * (0.8 + Math.random() * 0.4);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    src.connect(f); f.connect(g); g.connect(this.sfx);
    src.start(t); src.stop(t + 0.14);
  }

  door(open) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noise;
    src.playbackRate.value = 1.4;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(open ? 900 : 500, t);
    f.frequency.exponentialRampToValueAtTime(open ? 240 : 1200, t + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    src.connect(f); f.connect(g); g.connect(this.sfx);
    src.start(t); src.stop(t + 0.55);
  }

  ui(kind) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = kind === 'ok' ? 660 : 320;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(this.sfx);
    o.start(t); o.stop(t + 0.2);
  }

  monsterStep(near) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(78, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.18);
    const g = ctx.createGain();
    const peak = 0.05 + 0.22 * Math.max(0, Math.min(1, near));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g); g.connect(this.sfx);
    o.start(t); o.stop(t + 0.26);
  }

  growl(near) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noise;
    src.playbackRate.value = 0.55;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 320; f.Q.value = 2;
    const g = ctx.createGain();
    const peak = 0.03 + 0.16 * Math.max(0, Math.min(1, near));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.35);
    g.gain.linearRampToValueAtTime(peak * 0.6, t + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    src.connect(f); f.connect(g); g.connect(this.amb);
    src.start(t); src.stop(t + 2.0);
  }

  sting() {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noise;
    src.playbackRate.value = 0.8;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(1800, t);
    f.frequency.exponentialRampToValueAtTime(180, t + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    src.connect(f); f.connect(g); g.connect(this.sfx);
    src.start(t); src.stop(t + 1.5);

    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 1.0);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(0.2, t + 0.05);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(og); og.connect(this.sfx);
    o.start(t); o.stop(t + 1.3);
  }

  heartbeat(intensity) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const beat = (at, peak) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(64, at);
      o.frequency.exponentialRampToValueAtTime(34, at + 0.16);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(peak, at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      o.connect(g); g.connect(this.master);
      o.start(at); o.stop(at + 0.22);
    };
    const v = 0.04 + 0.16 * Math.max(0, Math.min(1, intensity));
    beat(t, v);
    beat(t + 0.24, v * 0.7);
  }

  paper() {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noise;
    src.playbackRate.value = 1.8;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    src.connect(f); f.connect(g); g.connect(this.sfx);
    src.start(t); src.stop(t + 0.3);
  }
}