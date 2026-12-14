// ============================================================================
// GAIA MONOLITH v2.0 — Sintetizador WebAudio Procedural
// ============================================================================

window.GM = window.GM || {};

GM.Audio = {
  ctx: null,
  muted: false,
  lastPlay: {},

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  },

  canPlay(key, minGapMs = 70) {
    if (this.muted) return false;
    this.init();
    if (!this.ctx) return false;
    const now = performance.now();
    if (this.lastPlay[key] && now - this.lastPlay[key] < minGapMs) return false;
    this.lastPlay[key] = now;
    return true;
  },

  playClick() {
    if (!this.canPlay('click', 40)) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.05);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.06);
  },

  playBrush() {
    if (!this.canPlay('brush', 60)) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.06);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.07);
  },

  playMonolithPulse() {
    if (!this.canPlay('monolith', 350)) return;
    const t = this.ctx.currentTime;
    [110, 165, 220, 330].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.75);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.045 / (idx + 1), t + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.9);
    });
  },

  playEraUp() {
    if (!this.canPlay('era', 500)) return;
    const t = this.ctx.currentTime;
    [330, 440, 554.37, 659.25].forEach((n, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n, t + i * 0.07);
      gain.gain.setValueAtTime(0.05, t + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.35);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.36);
    });
  },

  playExplosion(big = false) {
    if (!this.canPlay('boom', 120)) return;
    const t = this.ctx.currentTime;
    const dur = big ? 0.9 : 0.4;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, big ? 1.35 : 2.1);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 400 : 650, t);
    filter.frequency.exponentialRampToValueAtTime(55, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.18 : 0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    noise.start(t); noise.stop(t + dur);
  },

  playAvatarStrike() {
    if (!this.canPlay('strike', 110)) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(85, t + 0.15);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.17);
  },

  playCoin() {
    if (!this.canPlay('coin', 90)) return;
    const t = this.ctx.currentTime;
    [880, 1174.66].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.06);
      gain.gain.setValueAtTime(0.05, t + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.14);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t + i * 0.06); osc.stop(t + i * 0.06 + 0.15);
    });
  },

  playBless() {
    if (!this.canPlay('bless', 130)) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.04);
      gain.gain.setValueAtTime(0.04, t + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.25);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t + i * 0.04); osc.stop(t + i * 0.04 + 0.26);
    });
  }
};
