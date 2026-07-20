/**
 * audio.js — Procedural sound engine built on the Web Audio API.
 *
 * Every voice is synthesised from oscillators and noise buffers, so the app
 * ships with zero binary audio assets and no licensing concerns. A single
 * master gain node feeds the destination and doubles as the global mute.
 *
 * Voices:
 *   winder()  — ゼンマイ: a rising filtered saw with ratchet clicks
 *   gear()    — 歯車: a soft looping mechanical texture (start/stop)
 *   wood()    — 木が動く音: a short filtered "knock"
 *   bell()    — ベル: bright additive chime, fast decay
 *   chime()   — 鐘: a deep, long tower bell with a touch of feedback
 *   tick()    — カチッ: a dry escapement click
 *
 * The AudioContext is created lazily on the first user gesture to satisfy
 * browser autoplay policies.
 */

export class AudioEngine {
  constructor() {
    /** @type {AudioContext|null} */
    this.ctx = null;
    /** @type {GainNode|null} */
    this.master = null;
    /** @type {boolean} user-facing sound toggle */
    this.enabled = true;
    /** @type {AudioBuffer|null} cached white-noise buffer */
    this._noiseBuffer = null;
    /** @type {{stop: Function}|null} handle for the looping gear texture */
    this._gearVoice = null;
  }

  /**
   * Create the AudioContext if needed. Must be called from within a user
   * gesture the first time. Safe to call repeatedly.
   */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.9 : 0;
    this.master.connect(this.ctx.destination);
    this._noiseBuffer = this._makeNoiseBuffer(1.5);
  }

  /** Toggle global mute with a short ramp to avoid clicks. */
  setEnabled(on) {
    this.enabled = on;
    if (!this.master || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(on ? 0.9 : 0, now, 0.02);
    if (!on) this.stopGear();
  }

  /** Build a reusable white-noise buffer. */
  _makeNoiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** A noise source node drawn from the cached buffer. */
  _noiseSource() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer;
    src.loop = true;
    return src;
  }

  // ─── Voices ────────────────────────────────────────────────────────────

  /** カチッ — a dry escapement tick. */
  tick(time = 0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + time;
    const src = this._noiseSource();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.6, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.08);
  }

  /** 木が動く音 — a soft wooden knock. */
  wood(time = 0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + time;
    const src = this._noiseSource();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    // A low sine gives the knock some body.
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.2);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.4, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    src.connect(bp).connect(g).connect(this.master);
    osc.connect(og).connect(this.master);
    src.start(t); src.stop(t + 0.25);
    osc.start(t); osc.stop(t + 0.25);
  }

  /** ゼンマイ — a winding spring: rising filtered saw + ratchet clicks. */
  winder(time = 0, duration = 1.6) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + time;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(60, t);
    osc.frequency.linearRampToValueAtTime(150, t + duration);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(1400, t + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.15);
    g.gain.setValueAtTime(0.22, t + duration - 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(lp).connect(g).connect(this.master);
    osc.start(t); osc.stop(t + duration + 0.05);
    // Ratchet clicks accelerate as the spring tightens.
    let clickT = 0.08;
    let gap = 0.14;
    while (clickT < duration) {
      this.tick(time + clickT);
      gap = Math.max(0.05, gap * 0.9);
      clickT += gap;
    }
  }

  /** 歯車 — start a soft looping gear texture. Idempotent. */
  startGear() {
    if (!this._ready() || this._gearVoice) return;
    const t = this.ctx.currentTime;
    const src = this._noiseSource();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.6);
    // A slow amplitude wobble evokes teeth meshing.
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 6;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(lp).connect(g).connect(this.master);
    src.start(t);
    lfo.start(t);
    this._gearVoice = {
      stop: () => {
        const now = this.ctx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setTargetAtTime(0.0001, now, 0.3);
        src.stop(now + 1.2);
        lfo.stop(now + 1.2);
      },
    };
  }

  /** Stop the looping gear texture. */
  stopGear() {
    if (this._gearVoice) {
      this._gearVoice.stop();
      this._gearVoice = null;
    }
  }

  /** ベル — a bright little bell using inharmonic partials. */
  bell(time = 0, base = 880) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + time;
    const partials = [1, 2.01, 2.98, 4.1];
    const gains = [1, 0.5, 0.28, 0.14];
    partials.forEach((ratio, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * ratio;
      const g = this.ctx.createGain();
      const peak = 0.25 * gains[i];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(g).connect(this.master);
      osc.start(t); osc.stop(t + 1.7);
    });
  }

  /** 鐘 — a deep tower bell, longer decay with subtle feedback shimmer. */
  chime(time = 0, base = 220) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + time;
    const partials = [1, 2.0, 2.4, 3.03, 4.16, 5.43];
    const gains = [1, 0.6, 0.4, 0.32, 0.2, 0.12];
    const out = this.ctx.createGain();
    out.gain.value = 0.9;
    // A short feedback delay adds a metallic tail.
    const delay = this.ctx.createDelay();
    delay.delayTime.value = 0.13;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.35;
    out.connect(delay); delay.connect(fb); fb.connect(delay);
    delay.connect(this.master);
    out.connect(this.master);
    partials.forEach((ratio, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * ratio;
      const g = this.ctx.createGain();
      const peak = 0.28 * gains[i];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
      osc.connect(g).connect(out);
      osc.start(t); osc.stop(t + 3.5);
    });
  }

  _ready() {
    return this.ctx && this.master && this.enabled;
  }
}
