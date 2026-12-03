// Suara synth WebAudio tanpa file: dengung mesin mengikuti kecepatan,
// bip hitung mundur, dan bunyi saat melewati garis start. Semua dibungkus
// try/catch supaya game tetap jalan di browser tanpa audio.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 60;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
    } catch {
      this.ctx = null;
    }
  }

  /** Dengung mesin: frekuensi + volume naik dengan kecepatan. */
  engine(speedRatio, racing) {
    if (!this.ctx || !this.engineOsc) return;
    try {
      const target = racing ? 0.045 + speedRatio * 0.05 : 0.0;
      this.engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, this.ctx.currentTime, 0.08);
      this.engineGain.gain.setTargetAtTime(this.muted ? 0 : target, this.ctx.currentTime, 0.08);
    } catch { /* abaikan */ }
  }

  /** Bip pendek pada frekuensi tertentu. */
  beep(freq = 880, seconds = 0.12) {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + seconds);
      osc.stop(this.ctx.currentTime + seconds);
    } catch { /* abaikan */ }
  }
}
