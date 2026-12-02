// Tiny sounds, made with the Web Audio oscillator and nothing else: no sound files, no
// network. The context is created on the first user gesture (browsers refuse it before one),
// and M toggles mute. Every call is safe when sound is off or the context never started.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function beep(frequency, duration, type, volume, when = 0) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const start = audio.currentTime + when;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    caught() {
      beep(660, 0.09, 'sine', 0.12);
    },
    wrong() {
      beep(140, 0.22, 'sawtooth', 0.1);
    },
    star() {
      beep(880, 0.1, 'sine', 0.12);
      beep(1320, 0.14, 'sine', 0.1, 0.08);
    },
    word() {
      beep(523, 0.12, 'triangle', 0.14);
      beep(659, 0.12, 'triangle', 0.14, 0.09);
      beep(784, 0.2, 'triangle', 0.14, 0.18);
    },
    over() {
      beep(392, 0.18, 'triangle', 0.12);
      beep(311, 0.18, 'triangle', 0.12, 0.15);
      beep(233, 0.3, 'triangle', 0.12, 0.3);
    },
  };
}
