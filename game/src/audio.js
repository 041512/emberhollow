// Tiny synthesized sound effects — WebAudio oscillators only, no audio files.
export function createAudio() {
  let ctx = null, muted = false;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.08, slideTo = null) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  return {
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    chop() { tone(180, 0.09, 'triangle', 0.1, 90); },
    gather() { tone(660, 0.12, 'sine', 0.07, 880); },
    build() { tone(220, 0.15, 'square', 0.05, 330); tone(440, 0.1, 'sine', 0.05); },
    hit() { tone(140, 0.12, 'sawtooth', 0.09, 70); },
    hurt() { tone(220, 0.25, 'sawtooth', 0.1, 110); },
    eat() { tone(520, 0.1, 'sine', 0.07, 700); },
    night() { tone(110, 0.7, 'sine', 0.06, 55); },
    win() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sine', 0.08), i * 140)); },
  };
}
