// Tiny WebAudio engine hum, ring chime and warning beep. No audio files.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, seconds, type = 'sine', volume = 0.16, when = 0) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    engine(throttle, speed) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 52 + throttle * 74 + speed * 0.12;
      engineGain.gain.value = 0.018 + throttle * 0.03;
    },
    ring() { tone(880, 0.22); tone(1318, 0.3, 'sine', 0.14, 0.09); },
    miss() { tone(220, 0.3, 'triangle', 0.14); },
    warn() { tone(1175, 0.12, 'square', 0.05); },
    thump() { tone(74, 0.4, 'sine', 0.3); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, i * 0.13)); },
  };
}
