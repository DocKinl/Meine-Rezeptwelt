// Web Audio API synthesizer for warm, unmistakable kitchen timer chimes (no external MP3 required).

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

/**
 * Unlocks AudioContext on user gesture (critical for iOS Safari & Chrome Android).
 */
export function unlockAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Ignore browser autoplay restrictions silently
      });
    }
  } catch {
    // Ignore errors
  }
}

/**
 * Plays a clear, warm kitchen bell sequence (three crisp harmonic chimes).
 */
export function playKitchenChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const chimeTimes = [0, 0.36, 0.72];

    chimeTimes.forEach((offset, idx) => {
      const start = now + offset;
      // Primary bell tone (clear A5 / C#6 feel)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(idx === 2 ? 1046.5 : 880, start);

      // Subtle harmonic overtone so it cuts through kitchen noise
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(idx === 2 ? 2093 : 1760, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.32, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (idx === 2 ? 0.65 : 0.32));

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + (idx === 2 ? 0.7 : 0.35));
      osc2.stop(start + (idx === 2 ? 0.7 : 0.35));
    });
  } catch {
    // Audio playback optional if device blocks it
  }
}
