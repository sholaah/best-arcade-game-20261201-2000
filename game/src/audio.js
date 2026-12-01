// Synthesized sound effects with WebAudio — no audio files, no network.
// One clear job: every beep, ding, horn and rumble the game makes.
// All calls are safe before any user gesture (context starts muted until resumed).

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineOn = false;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  resume() {
    if (this.ensure() && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain) this.engineGain.gain.value = this.muted ? 0 : 0.035;
    return this.muted;
  }

  // Short tone: freq slides to freqEnd over `dur` seconds.
  tone(freq, dur, type = 'sine', vol = 0.12, freqEnd = null, delay = 0) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  coin() { this.tone(990, 0.09, 'sine', 0.1); this.tone(1320, 0.14, 'sine', 0.1, null, 0.07); }
  pickup() { this.tone(523, 0.1, 'triangle', 0.12); this.tone(784, 0.16, 'triangle', 0.12, null, 0.09); }
  dropoff() { this.tone(523, 0.1, 'triangle', 0.12); this.tone(659, 0.1, 'triangle', 0.12, null, 0.08); this.tone(784, 0.2, 'triangle', 0.14, null, 0.16); }
  nearMiss() { this.tone(1800, 0.06, 'square', 0.05, 2400); }
  fuel() { this.tone(440, 0.12, 'sine', 0.1, 660); }
  horn() { this.tone(370, 0.16, 'sawtooth', 0.07, 340); this.tone(370, 0.16, 'sawtooth', 0.07, 340, 0.2); }
  feat() { this.tone(880, 0.1, 'sine', 0.1); this.tone(1174, 0.18, 'sine', 0.1, null, 0.09); }
  shiftUp() { this.tone(392, 0.1, 'triangle', 0.11); this.tone(523, 0.1, 'triangle', 0.11, null, 0.09); this.tone(659, 0.16, 'triangle', 0.12, null, 0.18); }
  crash() {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = 0.35;
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.25, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      src.connect(gain).connect(this.ctx.destination);
      src.start(t0);
      this.tone(160, 0.3, 'sawtooth', 0.14, 40);
    } catch { /* decoration only */ }
  }

  // Continuous engine hum whose pitch follows speed. Call every frame.
  engine(speedRatio) {
    if (this.muted) {
      if (this.engineGain) this.engineGain.gain.value = 0;
      return;
    }
    if (!this.ensure()) return;
    try {
      if (!this.engineOsc) {
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.0;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
        this.engineOsc.start();
        this.engineOn = true;
      }
      const target = 55 + speedRatio * 90;
      this.engineOsc.frequency.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      this.engineGain.gain.setTargetAtTime(this.engineOn ? 0.035 : 0, this.ctx.currentTime, 0.1);
    } catch { /* decoration only */ }
  }

  engineOff() {
    this.engineOn = false;
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }
}
