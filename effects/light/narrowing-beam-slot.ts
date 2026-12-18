import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { slotLeaves, slotRock, slotShaft } from '../../shapes/narrowing-beam-slot.ts';

type Controls = 'height' | 'opening' | 'focus' | 'lean' | 'pinch' | 'dust' | 'stoneSize' | 'haze';
const duration = 1.8;

function cast(fx: Fx<Controls>, calm: boolean) {
  const { height, opening, focus, lean, pinch, dust, stoneSize, haze } = fx.p;
  const soft = fx.look.edge > 0.2;
  const gain = Math.sqrt(fx.intensity);
  const width = opening * (0.82 + 0.18 * gain);
  const top = lean * (calm ? 0.65 : 1);
  const iris = (u: number) => {
    const progress = Math.max(0, Math.min(1, (u - 0.13) / (pinch - 0.13)));
    const smooth = progress * progress * (3 - 2 * progress);
    return width * (1 - (calm ? 0.61 : 0.84) * smooth);
  };
  const lit = keys([0, 0], [0.09, 1], [0.72, 1], [0.87, 0]);
  const gap = (u: number) => iris(u) * lit(u);
  const frame = keys([0, 0], [0.085, 1], [0.82, 1], [0.95, 0]);
  const lens = width * 1.65 + Math.abs(top) * 0.5;
  const housing = width * 1.72;
  const plate = (u: number) => stoneSize * frame(u);

  fx.shape(slotRock, {
    name: 'stone', dur: duration, pos: u => [0, -0.125 * plate(u)],
    size: [plate, u => 0.41 * plate(u)], color: 'secondary', color2: 'accent', color3: 'primary',
    p: { glint: lit },
  });
  fx.shape(slotShaft, {
    name: 'shaft', dur: duration * 0.87, pos: [top / 2, height / 2], size: [lens, height / 1.8],
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.54 : 0,
    p: { aperture: u => gap(u * 0.87) / lens, focus, shift: top / (2 * lens),
      phase: u => u * (calm ? 0.4 : 3.6), veil: haze },
  });
  fx.shape(slotLeaves, {
    name: 'shutters', dur: duration * 0.95, pos: [top, height], size: [housing, u => 0.18 * frame(u * 0.95)],
    color: 'secondary', color2: 'primary', color3: 'accent', p: { gap: u => gap(u * 0.95) / housing },
  });
  fx.shape(disc, {
    name: 'slit', dur: duration * 0.87, pos: [top, height],
    size: [u => 2.66 * gap(u * 0.87), u => 0.21 * lit(u * 0.87)],
    color: 'accent', color2: 'core', glow: 0.85, p: { radius: 0.4, hole: -0.1 },
  });
  // Let the pool linger a little after the pinched-off beam.
  const after = keys([0, 0], [0.11, 1], [pinch, 1.22], [0.83, 0.8], [0.94, 0]);
  fx.shape(disc, {
    name: 'pool', dur: duration, space: 'ground',
    size: [u => (iris(u) * focus * 3.04 + 0.4) * after(u), u => 0.3 * after(u)],
    color: 'accent', color2: 'core', glow: 0.8, p: { radius: 0.395, hole: -0.1 },
  });
  fx.sprites({
    name: 'dust', sprite: 'mote', at: 0.09, emit: 0.96, count: dust * fx.intensity,
    from: { shape: 'line', from: [top * 0.06, height * 0.06], to: [top * 0.93, height * 0.93] },
    life: [0.29, 0.57], dir: 0, spread: Math.PI * 2, speed: calm ? [0.05, 0.23] : [0.28, 1.4],
    gravity: -0.58, drag: 1.1, size: [0.035, 0.079], sizeOver: fade(0.18, 0.45),
    color: ['accent', 'core', 'primary'], glow: 0.85,
  });
  fx.sprites({
    name: 'chips', at: duration * pinch, sprite: 'shard', count: 8 * fx.intensity,
    from: { shape: 'line', from: [-0.12, 0], to: [0.12, 0] },
    dir: Math.PI / 2, spread: 2.32, speed: calm ? [0.6, 1.2] : [2.1, 4.1],
    gravity: 12, drag: 1.1, size: [0.05, 0.095], aspect: [1.1, 2.1], life: [0.22, 0.44],
    sizeOver: u => 1 - ease.in(u), color: ['core', 'accent', 'secondary'], glow: 0.45,
  });
  fx.sound('sweep', { pitch: 0.78, volume: 0.38 });
  fx.sound('sparkle', { at: duration * pinch, pitch: 1.15, volume: 0.32 });
}

export default defineEffect({
  id: 'light.narrowing-beam-slot', title: 'Narrowing light beam slot', category: 'light',
  use: 'Place at the landing point of a shaft of light as two overhead shutters squeeze it down to a bright slit and close.',
  find: {
    en: ['narrowing light beam slot', 'closing slit of light', 'converging sunbeam', 'shutter aperture', 'shaft of light hitting stone'],
    zh: ['逐渐收窄的光束', '狭缝透光', '闭合的光隙', '光束照射石板'],
  },
  events: ['hit.heavy'], timing: 'once', duration, extent: 2.22, center: [0, 1.53], extentMax: 3.55,
  kind: 'lightcast', objects: ['shutters', 'stone'], elemental: true,
  params: {
    height: { default: 3.25, min: 2.1, max: 4.6, about: 'Distance from the landing point to the overhead slot.' },
    opening: { default: 0.79, min: 0.38, max: 1.12, about: 'Half the initial opening between the two shutters.' },
    focus: { default: 0.47, min: 0.26, max: 0.88, about: 'Fraction of the slot width that reaches the landing surface.' },
    lean: { default: -0.57, min: -1.22, max: 1.22, about: 'Horizontal offset of the source from the landing point.' },
    pinch: { default: 0.57, min: 0.36, max: 0.67, about: 'Fraction of the play when the shutters reach their narrow hold.' },
    dust: { default: 38, min: 9, max: 76, about: 'Number of specks lit up along the shaft.' },
    stoneSize: { default: 0.91, min: 0.54, max: 1.52, about: 'Half-width of the chipped landing stone.' },
    haze: { default: 0.68, min: 0.32, max: 0.95, about: 'Amount of scattered light filling the gaps between rays.' },
  },
  variants: {
    stoneHit: {
      about: 'A thin sunbeam strikes a broad slate block and kicks up bright fragments.',
      colors: ['#ffcd75', '#c56739', '#ffe394', '#fff6ce'],
      params: { opening: 0.39, focus: 0.38, lean: -0.85, stoneSize: 1.48, pinch: 0.44, haze: 0.92 },
      parts: { stone: { colors: ['#857f7a', '#454351', '#cabbb0'] }, chips: { size: 1.55 }, shutters: { off: true } },
    },
    moonSlit: {
      about: 'A quiet silver shaft slopes in from the right and slowly dwindles above the floor.',
      colors: ['#86bcff', '#5046af', '#b9f7ff'], speed: 0.72,
      params: { lean: 1.08, pinch: 0.66, focus: 0.72, dust: 16 }, parts: { chips: { off: true }, stone: { off: true } },
    },
    quickSeal: {
      about: 'Wide copper shutters snap shut on a short vertical warning beam.',
      colors: ['#fe7547', '#ad243a', '#ffcf4b'], speed: 1.48,
      params: { height: 2.35, lean: 0, opening: 1.08, focus: 0.76, pinch: 0.37, dust: 55 },
    },
  },
  build: fx => cast(fx, false), reduced: fx => cast(fx, true),
});
