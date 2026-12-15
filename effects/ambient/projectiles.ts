import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { arrowhead, fletching } from '../../shapes/ambient-arrow.ts';

type Params =
  | 'length' | 'headSize' | 'vaneHeight' | 'vanes' | 'pitch' | 'spin' | 'spinUp' | 'dust' | 'trailFade' | 'streaks';

// One period. 2 s is a whole number of drawings at 12 and 15 a second, and every dust life below (1/3, 2/3 and 1 s)
// divides it, so the stream of dust closes exactly.
const PERIOD = 2;
const RELEASE = 0.6;
// The dust a play makes while the spin is still building, as a multiple of the steady rate: the trail is thick at
// the start and thins once the feathers have settled into their blur.
const LAUNCH = 2.4;

/** Both versions share one builder; `calm` is the reduced-motion one: the feathers turn slowly and nothing streaks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const L = p.length;
  const nock = -L / 2;
  // ---- the pale dust hanging in the air behind it: left where it was born when the game moves the arrow on.
  const life = Math.max(1 / 3, Math.round(p.trailFade * 3) / 3);
  const puff = {
    sprite: 'puff' as const, from: { shape: 'disc' as const, r: 0.1, at: [nock - 0.15, 0] as [number, number] }, dir: Math.PI, spread: 1.1,
    speed: [0.5, 1.4] as [number, number], drag: 1.2, size: [0.1, 0.19] as [number, number], sizeOver: ramp(0.7, 1.9, ease.out),
    alpha: 0.8, color: ['core', 'accent', 'primary'] as ['core', 'accent', 'primary'], world: true, glow: 0.4,
  };
  const out = { size: ramp(1, 0) };
  fx.sprites({
    ...puff, name: 'dust', loop: false, dur: p.spinUp + life, rate: p.dust * LAUNCH * k, life: [life * 0.6, life],
    alphaOver: fade(0.15, 0.6), close: out,
  });
  fx.sprites({
    ...puff, name: 'dust', at: p.spinUp, rate: p.dust * 0.5 * k, life: [life * 0.6, life], alphaOver: fade(0.15, 0.6), close: out,
  });
  // ---- the shaft and its head, one thing that never moves off its line, so shapes and a ribbon, never particles.
  const headS = 0.3 * p.headSize * (1 + (chunk - 1) * 0.35);
  const headX = L / 2 - 0.95 * headS;
  const shaftW = 0.07 * (1 + (chunk - 1) * 0.5);
  // The shaft flexes a little as it flies, as a real one does after it leaves the string: three swings a second.
  const flex = calm ? 0 : 0.035 * Math.min(1, L / 2);
  const closing = { size: keys([0, 1], [0.1, 1], [0.8, 0]) };
  fx.ribbon({
    name: 'shaft', path: (s, u) => [nock + (headX - nock) * s, flex * Math.sin(Math.PI * s) * Math.sin(u * TAU * 6)], width: shaftW, taper: () => 1,
    color: ['secondary', 'primary'], glow: 0.5, close: { size: closing.size, alpha: keys([0, 1], [0.5, 1], [0.85, 0]) },
  });
  fx.shape(arrowhead, {
    name: 'head', pos: [headX, 0], size: headS, color: 'core', color2: 'primary', glow: 0.7, p: { width: 0.5, notch: 0.4 }, close: closing,
  });
  if (!flat) {
    fx.shape(glow, {
      name: 'head', pos: [L / 2 - 0.5 * headS, 0], size: headS * 2.6, color: 'primary', color2: 'core', alpha: 0.5, glow: 1, p: { power: 2.5 }, close: closing,
    });
  }

  // ---- the feathers: one square quad over the rear of the shaft. Its spin builds up with the layer's own clock
  // (T counts on across periods, so the layer simply loops), from standing still through a slow turn to a blur.
  const fl = L * 0.36;
  const H = p.vaneHeight;
  const S = Math.max(fl / 2 / 0.92, H / 0.86);
  const turns = calm ? p.spin * 0.12 : p.spin;
  fx.shape(fletching, {
    name: 'fletching', pos: [nock + fl / 2, 0], size: S, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.6,
    p: {
      len: fl / 2 / S, height: H / S, vanes: p.vanes, pitch: p.pitch, phase: fx.rand.angle(),
      rate: turns * TAU, spinup: p.spinUp, blur: calm ? 0.3 : 1, quill: (0.022 * chunk) / S,
    },
    close: { size: closing.size, p: { blur: ramp(1, 0.2) } },
  });

  // ---- thin lines of air the arrow cuts through, sliding back past the feathers.
  const n = calm ? 0 : Math.round(p.streaks);
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * 0.26 + (i % 2 === 0 ? 0.05 : -0.05);
    const reach = 0.7 + 0.25 * ((i * 5) % 3);
    fx.ribbon({
      name: 'streaks', at: (i * 0.23) % (2 / 3), dur: 2 / 3, path: (s, u) => [nock - 0.2 - 0.9 * u - s * reach, y],
      head: 1, tail: ramp(0, 0.5, ease.out), width: (u) => 0.05 * chunk * bump(0.3)(u), color: ['accent', 'core'], alpha: fall(0.5), glow: 0.5,
      close: { size: ramp(1, 0), alpha: keys([0, 1], [0.5, 1], [0.85, 0]) },
    });
  }
  fx.sound('shoot', { volume: 0.5 });
  fx.sound('whoosh', { at: 0.2, volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.projectiles',
  title: 'Spinning arrow',
  category: 'ambient',
  source: 'projectiles/feather-spin',
  use: 'An arrow or bolt in flight: its feathers begin to turn and blur into a spin while a pale dust trail hangs behind. Play it on the shot and stop it on the hit.',
  find: {
    en: ['arrow', 'spinning arrow', 'feather spin', 'fletching', 'arrow in flight', 'bolt', 'dust trail', 'ballistic', 'shaft'],
    zh: ['箭', '旋转箭矢', '羽毛旋转', '箭羽', '飞行箭', '尘土轨迹'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.1,
  extent: 2.5,
  center: [-0.9, 0],
  extentMax: 3.7,
  params: {
    length: { default: 2.2, min: 1.2, max: 3.6, about: 'Length of the shaft in units, nock to tip.' },
    headSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the arrowhead; 2 is twice as big.' },
    vaneHeight: { default: 0.28, min: 0.12, max: 0.5, about: 'How far the feathers stand out from the shaft, in units.' },
    vanes: { default: 3, min: 2, max: 4, about: 'Feathers round the shaft. Rounded to a whole number.' },
    pitch: { default: 0.6, min: 0, max: 2, about: 'How far the feathers twist along the shaft; 0 keeps them straight.' },
    spin: { default: 6, min: 2, max: 12, about: 'Full turns a second once the feathers are up to speed.' },
    spinUp: { default: 0.7, min: 0.3, max: 1.2, about: 'Seconds the spin takes to build from still to a blur.' },
    dust: { default: 20, min: 0, max: 40, about: 'Dust puffs shed a second when the trail is thick; 0 for none.' },
    trailFade: { default: 0.67, min: 0.33, max: 1, about: 'Seconds a puff of dust hangs before it is gone. Rounded to a third of a second.' },
    streaks: { default: 2, min: 0, max: 4, about: 'Lines of air sliding back past the feathers; 0 for none. Rounded to a whole number.' },
  },
  variants: {
    ember: {
      about: 'A burning arrow shedding hot orange dust that hangs a little longer.',
      colors: ['#ff7a1a', '#ff3d14', '#ffe27a'], params: { dust: 26, trailFade: 1, streaks: 3 },
    },
    swift: {
      about: 'A short, fast bolt: a tight, quickly blurred spin on a thin shaft with many air lines and little dust.',
      params: { length: 1.6, vaneHeight: 0.18, spin: 11, spinUp: 0.3, pitch: 1.4, streaks: 4, dust: 6 }, speed: 1.2,
    },
    heavy: {
      about: 'A long siege bolt with a big head and four broad feathers, turning slowly through a thick dust trail.',
      params: { length: 3.2, headSize: 1.5, vaneHeight: 0.45, vanes: 4, spin: 3, spinUp: 1.1, dust: 30, trailFade: 1, streaks: 1 },
    },
    ghost: {
      about: 'A pale spectral arrow with two wide feathers and a long, faint trail and no air lines.',
      colors: ['#bfe8ff', '#6aa6ff', '#ffffff'], params: { vanes: 2, vaneHeight: 0.36, dust: 8, trailFade: 1 },
      parts: { streaks: { off: true } },
    },
    dart: {
      about: 'A short amber dart with fat feathers and a dense puff of dust, for a light, quick shot.',
      colors: ['#ff8a1f', '#c2410c', '#ffd27a'], volume: 0.7, params: { length: 1.6, headSize: 0.8, vaneHeight: 0.42, vanes: 4, dust: 32, streaks: 1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
