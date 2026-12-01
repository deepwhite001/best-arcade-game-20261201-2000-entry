// SoundBank: all sound effects are synthesised with WebAudio oscillators.
// No audio files are loaded; the game makes zero network requests.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Create the AudioContext on the first user gesture (browsers require one). */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One short oscillator blip: frequency slide from `fromHz` to `toHz`. */
  blip(fromHz, toHz, durationSec, type, volume) {
    if (this.muted || !this.context) return;
    try {
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + durationSec);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain).connect(this.context.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Audio is cosmetic: never let a sound error break the game.
    }
  }

  shootBolt() { this.blip(720, 240, 0.08, 'square', 0.05); }
  shatterShard() { this.blip(320, 60, 0.16, 'sawtooth', 0.09); }
  collectMote() { this.blip(880, 1320, 0.09, 'sine', 0.08); }
  playerHit() { this.blip(200, 40, 0.35, 'sawtooth', 0.14); }
  waveClear() {
    this.blip(523, 523, 0.1, 'sine', 0.08);
    window.setTimeout(() => this.blip(784, 784, 0.14, 'sine', 0.08), 90);
  }
  gameOver() {
    this.blip(392, 392, 0.18, 'triangle', 0.1);
    window.setTimeout(() => this.blip(311, 311, 0.18, 'triangle', 0.1), 170);
    window.setTimeout(() => this.blip(233, 180, 0.4, 'triangle', 0.1), 340);
  }
}
