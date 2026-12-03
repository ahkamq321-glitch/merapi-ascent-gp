// Merapi Ascent GP — synthesized WebAudio sound, no audio files.
const AudioSys = {
  ctx: null,
  engine: null,
  engineGain: null,
  engineFilter: null,
  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.engine = this.ctx.createOscillator();
      this.engine.type = 'sawtooth';
      this.engine.frequency.value = 60;
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 700;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engine.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engine.start();
    } catch (e) {
      this.ctx = null;
    }
  },
  setEngine(frac, offRoad) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(55 + frac * 240, t, 0.05);
    this.engineGain.gain.setTargetAtTime(offRoad ? 0.05 : 0.03 + frac * 0.05, t, 0.1);
  },
  beep(freq, dur) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  fanfare() {
    if (!this.ctx) return;
    const notes = [523, 659, 784, 1047];
    for (let i = 0; i < notes.length; i++) {
      const self = this;
      setTimeout(function () { self.beep(notes[i], 0.35); }, i * 140);
    }
  }
};
