import { defineEffect } from '../../core/index.ts';
import { mistPrint } from '../../shapes/mist-print.ts';

export default defineEffect({
  id: 'liquid.foggy-handprints',
  title: 'Foggy handprints on glass',
  category: 'liquid',
  use: 'Place on a cold window or mirror to reveal two damp handprints that fade as the glass clears.',
  find: {
    en: ['foggy handprints fading on glass', 'steamy window palm marks', 'condensation on a mirror', 'ghost handprint'],
    zh: ['玻璃上逐渐消失的手印', '雾气手掌印', '镜面水汽', '幽灵手印'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: 3.6,
  extent: 2.25,
  extentMax: 3,
  kind: 'fog',
  objects: [],
  params: {
    count: { default: 2, min: 1, max: 2, about: 'One centred impression or both hands.' },
    size: { default: 1.24, min: 0.91, max: 1.52, about: 'Scale of the prints and the film of moisture around them.' },
    tilt: { default: 0.13, min: -0.12, max: 0.36, about: 'Outward turn of each hand in radians.' },
    spread: { default: 1, min: 0.72, max: 1.28, about: 'How far the fingertips fan apart.' },
    mist: { default: 0.12, min: 0.045, max: 0.2, about: 'Thickness of the fog around each mark.' },
    linger: { default: 0.27, min: 0.13, max: 0.57, about: 'Share of the play before moisture begins to evaporate.' },
    grain: { default: 15, min: 8, max: 26, about: 'Fineness of the condensation droplets and dry patches.' },
  },
  variants: {
    faintGlow: {
      about: 'A faint glowing handprint fades slowly on a haunted window.',
      params: { count: 1, size: 1.5, tilt: -0.1, mist: 0.19, linger: 0.16 },
      colors: ['#7de8d9', '#28879e', '#bdfff7'], speed: 0.77, glow: 1.5, opacity: 0.73,
      parts: { beads: { off: true } },
    },
    frost: {
      about: 'Broad blue prints with coarse frost stay visible on an icy pane.',
      colors: ['#8ab6fb', '#364db7', '#dcfaff'], params: { grain: 8, tilt: 0.32, mist: 0.19, linger: 0.55 },
    },
    smallHands: {
      about: 'Two small pink prints clear quickly after a child touches the mirror.',
      params: { size: 0.93, spread: 1.22, mist: 0.055, tilt: -0.07 }, speed: 1.55,
      colors: ['#ef799d', '#ad497d', '#ffd59f'],
    },
  },
  build(fx) {
    const { count, size, tilt, spread, mist, linger, grain } = fx.p;
    const pair = count >= 1.5;
    const radius = size * Math.sqrt(fx.intensity);
    for (let i = 0; i < (pair ? 2 : 1); i++) {
      const side = i ? 1 : -1;
      const stamp = {
        pos: [pair ? side * radius * 0.65 : 0, pair ? -side * radius * 0.092 : 0] as const,
        rot: -side * tilt + (fx.rand.next() - 0.5) * 0.12,
        size: radius,
      };
      const at = i * 0.23;
      const p = { side, spread, mist, linger, grain, salt: fx.rand.next() };
      fx.shape(mistPrint, {
        ...stamp, name: 'mist', at, dur: 3.06, color: 'secondary', color2: 'primary',
        glow: 0.35, p: { ...p, pass: 0 },
      });
      fx.shape(mistPrint, {
        ...stamp, name: 'print', at: at + 0.07, dur: 3.23, color: 'primary', color2: 'accent', color3: 'core',
        glow: 0.45, p: { ...p, pass: 1 },
      });
      fx.shape(mistPrint, {
        ...stamp, name: 'beads', at: at + 0.21, dur: 3.12, color: 'accent', color2: 'core',
        glow: 0.16, p: { ...p, pass: 2 },
      });
      fx.sound('whoosh', { at, volume: 0.17, pitch: 0.69 + 0.14 * i });
    }
  },
});
