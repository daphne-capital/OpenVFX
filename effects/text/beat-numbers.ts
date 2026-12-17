import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';

type Knob = 'height' | 'bars' | 'amplitude' | 'spread' | 'decay' | 'bloom' | 'rain';

function play(fx: Fx<Knob>, calm: boolean) {
  const p = fx.p;
  const soft = fx.look.edge > 0.2;
  const count = Math.round(p.bars);
  const scale = 0.75 + 0.25 * Math.sqrt(fx.intensity);
  const label = fx.label.trim();
  const length = Array.from(label).reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 1.6 : 1), 0);
  const height = p.height / Math.max(1, (1 + 0.28 * (p.height - 1)) * length / 2.4) * scale;
  const gap = Math.max(0.58, height * Math.max(1, length) * 0.32 + 0.12);

  for (let i = 0; i < 4; i++) {
    const at = 0.2 + i * 0.5;
    const dur = 0.49;
    const release = fall(p.decay, ease.in);
    const decay = (u: number) => release(Math.min(1, u / 0.92));
    const pulse = keys([0, 0.75], [0.12, 1], [0.52, 0.75], [1, 0]);
    const text = label || String(i + 1);
    const size = (u: number) => height * (calm ? 1 : 1 + 0.2 * (1 - ease.outCubic(u)))
      * (soft ? 1 : decay(u));

    if (p.rain > 0) {
      // Drops reach the top of the numeral just as the beat lands under normal gravity.
      const top = height * 0.58 + 1.05;
      fx.sprites({
        name: 'drops', at: at - 0.2, sprite: 'spark', count: Math.ceil(p.rain * fx.intensity),
        from: { shape: 'line', from: [-0.38, top], to: [0.38, top] },
        speed: 0, gravity: calm ? 10 : 52, life: [0.2, 0.24], size: [0.055, 0.1],
        aspect: [2.2, 3.2], rot: Math.PI / 2, color: ['secondary', 'primary', 'accent'],
        sizeOver: keys([0, 0], [0.3, 1], [0.86, 1], [1, 0]),
      });
      fx.shape(ring, {
        name: 'drops', at, dur: 0.34, pos: [0, height * 0.56],
        size: [1.25, 0.32], color: 'primary', color2: 'accent',
        p: { radius: ramp(0.15, 0.86, ease.out), width: ramp(0.22, 0) },
        alpha: fall(0.32),
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'halo', at, dur, color: 'secondary', color2: 'primary', glow: 1,
        size: [p.bloom * 1.2, p.bloom], alpha: u => pulse(u) * 0.72, p: { power: 1.6 },
      });
    }
    // A mirrored wave travels from the number to the edges of the meter.
    for (let j = 0; j < count; j++) {
      const t = j / (count - 1);
      const lag = calm ? 0 : t * 0.13;
      const strength = fx.rand.range(0.65, 1) * (1 - 0.65 * t);
      const half = strength * p.amplitude * scale;
      const envelope = keys([0, 0.14], [0.2, 1], [0.48, 0.38], [0.64, 0.51], [1, 0]);
      for (const side of [-1, 1]) {
        const x = side * (gap + p.spread * t);
        fx.ribbon({
          name: 'meter', at: at + lag, dur: dur - lag, segments: 4,
          path: (s, u) => [x, (2 * s - 1) * half * (calm ? 0.55 * decay(u) : envelope(u))],
          width: u => (0.72 * p.spread / (count - 1)) * decay(u),
          taper: s => Math.min(1, 0.75 + Math.sin(Math.PI * s)),
          color: ['secondary', 'secondary', 'accent', 'accent', 'primary'],
          alpha: soft ? decay : 1, glow: soft ? 0.7 : 0,
        });
      }
    }
    // The lit segment advances one place per beat, even with a fixed score label.
    const step = Math.min(0.48 * gap, 0.2 + 0.11 * p.bloom);
    for (let j = 0; j < 4; j++) {
      const current = i === j;
      fx.ribbon({
        name: 'halo', at, dur, segments: 4,
        path: (s, u) => [(j - 1.5 + 0.4 * (2 * s - 1) * decay(u)) * step, -0.52 * height - 0.2],
        width: u => (current ? 0.24 : 0.135) * decay(u),
        taper: () => 1, color: current ? 'accent' : 'secondary',
        alpha: soft ? decay : 1, glow: current ? 0.9 : 0,
      });
    }
    fx.text({
      name: 'number', at, dur, text, color: 'primary', size, alpha: soft ? decay : 1,
    });
    fx.sound('pop', { at, pitch: i === 0 ? 1.35 : 1, volume: i === 0 ? 0.56 : 0.4 });
    fx.signal('beat', at);
  }
}

export default defineEffect({
  id: 'text.beat-numbers',
  title: 'Glowing beat numbers',
  category: 'text',
  kind: 'hud',
  objects: [],
  use: 'Play at a rhythm counter to count four beats at 120 BPM or pass text to pulse the same score each beat.',
  find: {
    en: ['glowing numbers fading on beat', 'pulsing digits', 'metronome count', 'rhythm score', 'equalizer number'],
    zh: ['节拍数字', '发光数字淡出', '节奏计数', '节拍器', '音量条'],
  },
  events: ['combo', 'score.gain'],
  timing: 'once',
  duration: 2.25,
  extent: 2.45,
  extentMax: 3.3,
  needs: ['text'],
  params: {
    height: { default: 1.55, min: 0.8, max: 2, about: 'Digit height in units, fitted down for long labels.' },
    bars: { default: 6, min: 3, max: 9, about: 'Number of meter bars on each side.' },
    amplitude: { default: 0.85, min: 0.35, max: 1.4, about: 'Peak half-height of the innermost bars.' },
    spread: { default: 1.06, min: 0.8, max: 1.75, about: 'Width of each bank of bars.' },
    decay: { default: 0.27, min: 0.05, max: 0.66, about: 'Fraction of each beat held before fading.' },
    bloom: { default: 1.55, min: 0.85, max: 2.25, about: 'Width of the beat indicator and radius of the soft light.' },
    rain: { default: 0, min: 0, max: 8, about: 'Raindrops that strike each beat, 0 for none.' },
  },
  variants: {
    raindrops: {
      about: 'Place at a HUD corner for a small blue number that lights up under each raindrop.',
      colors: ['#62e7ff', '#4261dc', '#c3fff8'], scale: 0.8,
      params: { rain: 3, height: 1.2, decay: 0.5 }, parts: { meter: { off: true } },
    },
    bass: {
      about: 'Wide violet bars punch out around a heavy number on slow bass beats.',
      colors: ['#ff70cb', '#7842ff', '#ffe342'], speed: 0.75,
      params: { bars: 4, spread: 1.65, amplitude: 1.35, height: 1.9 },
    },
    treble: {
      about: 'Short amber ticks surround a tight high register count.',
      colors: ['#ffd352', '#ff6830', '#fff8cc'],
      params: { bars: 8, height: 1, amplitude: 0.44, decay: 0.1, spread: 1.5 },
    },
  },
  build(fx) { play(fx, false); },
  reduced(fx) { play(fx, true); },
});
