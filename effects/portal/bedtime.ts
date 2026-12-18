import { clamp01, defineEffect, ease, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { doorLeaf, floorSheen, hallStrip } from '../../shapes/portal-bedtime.ts';

type Params = 'length' | 'dim' | 'lights' | 'sheen' | 'strip' | 'door' | 'dust';

/** The standing thread breathes once every two seconds, a whole number of drawings in the stepped themes. */
const PERIOD = 2;
const RELEASE = 0.8;
/** Seconds the strip takes to grow open under the door. */
const OPEN = 0.6;
/** Seconds one switch takes to go off. */
const SOFT = 0.2;
/** How bright the thread is once every light is off. */
const FINAL = 0.12;
/** Height of the door, and of the lamps above it, in units. */
const H = 2;

function make(fx: Fx<Params>, calm: boolean): void {
  const hw = fx.p.door;
  const n = Math.round(fx.p.lights);
  const dim = calm ? 1.2 : fx.p.dim;
  const length = Math.max(fx.p.length, hw + 1);
  const len0 = hw + 0.4;
  const t0 = 0.07 * fx.p.strip;
  const tMin = 0.045;
  const intro = OPEN + dim + 0.4;
  const off = (k: number): number => OPEN + ((k + 0.7) * dim) / n;
  const smooth = (x: number): number => ease.smooth(clamp01(x));
  // How far the lights have gone out: 0 all on, 1 all off.
  const gone = (t: number): number => {
    let sum = 0;
    for (let k = 0; k < n; k += 1) sum += smooth((t - off(k)) / SOFT);
    return sum / n;
  };
  interface State { level: number; open: number; len: number; t: number; pale: number }
  const state = (t: number): State => {
    const g = gone(t);
    return {
      level: 1 - (1 - FINAL) * g, open: ease.outCubic(clamp01(t / OPEN)), len: len0 + (length - len0) * g ** 0.9,
      t: tMin + (t0 - tMin) * (1 - g) ** 1.5, pale: g ** 0.8,
    };
  };
  const last = state(intro);

  // One quad holds the strip and its tail: from a little left of the door to the end of the longest tail.
  const xMin = -hw - 0.4;
  const xMax = length + 0.3;
  const cx = (xMin + xMax) / 2;
  const stripSize = [(xMax - xMin) / 2, 0.5] as const;
  const shut = keys([0, 1], [0.7, 0]);

  // Every light-dependent part is drawn twice: once as the lights go out, once standing on the end of it.
  const draw = (build: (when: { at: number; dur?: number; loop: boolean }, f: (u: number) => State, breath: boolean) => void): void => {
    build({ at: 0, dur: intro, loop: false }, (u) => state(u * intro), false);
    build({ at: intro, loop: true }, () => last, true);
  };
  const live = (f: (u: number) => State, key: keyof State, breath: boolean, span: number) => (u: number): number => {
    const v = f(u)[key];
    return key === 'level' && breath ? v * (1 + 0.25 * Math.sin(TAU * u)) : v;
  };

  // ---- The door, lit along its foot.
  draw((when, f, breath) => {
    const p = (key: keyof State) => live(f, key, breath, intro);
    fx.shape(doorLeaf, {
      name: 'door', ...when, size: [hw + 0.12, H / 2 + 0.12], pos: [0, 0.1 + H / 2], color: 'secondary', color2: 'gold', color3: 'accent', glow: 0.1,
      close: when.loop ? { size: shut, p: { hw: shut, h: shut, cy: shut } } : undefined,
      p: { hw, h: H, level: p('level'), open: p('open'), cy: H / 2 },
    });
    // ---- The strip and its tail.
    fx.shape(hallStrip, {
      name: 'strip', ...when, size: stripSize, pos: [cx, 0], color: 'gold', color2: 'core', glow: 0.9,
      close: when.loop ? { size: shut, p: { hw: shut, len: shut, t: shut, cx: shut } } : undefined,
      p: { hw, len: p('len'), t: p('t'), pale: p('pale'), level: p('level'), open: p('open'), cx },
    });
    // ---- The floor's reflection.
    if (fx.p.sheen > 0) {
      fx.shape(floorSheen, {
        name: 'sheen', ...when, size: [(xMax - xMin) / 2, 0.5], pos: [cx, -0.5], color: 'accent', color2: 'core', color3: 'secondary', glow: 0.5, alpha: Math.min(1, fx.p.sheen),
        close: when.loop ? { size: shut, p: { hw: shut, len: shut, boards: shut, cx: shut } } : undefined,
        p: { hw, len: p('len'), level: p('level'), open: p('open'), boards: 0.55, pale: p('pale'), cx },
      });
    }
  });

  // ---- The hall lamps above the door, going out one by one. An out lamp stays as a small dark bead.
  for (let k = 0; k < n; k += 1) {
    const x = -hw + ((k + 0.5) * 2 * hw) / n;
    const size = (t: number): number => 0.13 * (1 - 0.65 * smooth((t - off(k)) / SOFT));
    const shared = { name: 'lamps', pos: [x, H + 0.6] as const, color: 'gold' as const, color2: 'core' as const, glow: 0.8, p: { radius: 0.45, hole: 0, bloom: 1 } };
    fx.shape(disc, { ...shared, loop: false, dur: intro, size: (u) => (size(u * intro) / 0.45) * ease.outCubic(clamp01(u * intro / OPEN)) });
    fx.shape(disc, { ...shared, at: intro, size: size(intro) / 0.45, close: { size: shut } });
    fx.sound('pop', { at: off(k) + 0.05, volume: 0.35, pitch: 0.7 });
  }

  // ---- Dust drifting in the spill.
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: 1, from: { shape: 'box', w: (length - hw) * 0.8, h: 0.5, at: [hw + (length - hw) * 0.4, 0.4] },
      speed: 0, gravity: -0.15, size: [0.02, 0.045], sizeOver: keys([0, 0], [0.2, 1], [0.8, 1], [1, 0]), alphaOver: 1,
      wobble: { amp: 0.06, freq: 1.5 }, color: ['gold', 'core', 'accent'], glow: 0.8, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }
  void ramp;
}

export default defineEffect({
  id: 'portal.bedtime',
  title: 'Hallway light under the door',
  category: 'portal',
  kind: 'glow',
  objects: ['door'],
  use: 'A bedroom door at bedtime: play it at the middle of the door\'s foot and stop it when the child is asleep; the hall lights go off one by one, the amber strip thins to a pale thread and stretches along the floor toward the bed.',
  find: {
    en: ['hallway light', 'light under door', 'door gap', 'bedtime', 'night light', 'lights out', 'bedroom door', 'glow strip', 'goodnight'],
    zh: ['门缝光', '睡前', '夜灯', '关灯', '卧室门', '晚安', '走廊灯'],
  },
  events: ['portal.open'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.4,
  // The door and the lamps are above the floor line, the tail runs toward the bed along +x.
  center: [1.15, 1.2],
  extentMax: 5.2,
  source: 'bedtime/hallway-strip',
  params: {
    length: { default: 3.2, min: 2, max: 6, about: 'How far the pale thread stretches along the floor when the lights are out, in units.' },
    dim: { default: 3.6, min: 1.5, max: 8, about: 'Seconds the lights take to go out, one after the other.' },
    lights: { default: 4, min: 2, max: 6, about: 'How many hall lights go out, one by one. Rounded to a whole number.' },
    sheen: { default: 1, min: 0, max: 2, about: 'How strongly the floorboards reflect the strip; 0 for none.' },
    strip: { default: 1, min: 0.6, max: 2, about: 'Thickness of the strip while the lights are on.' },
    door: { default: 0.8, min: 0.6, max: 1.1, about: 'Half the door\'s width in units.' },
    dust: { default: 6, min: 0, max: 16, about: 'Specks of dust drifting in the light each second; 0 for none.' },
  },
  variants: {
    amberHall: {
      about: 'Five amber hallway lamps dim one by one from left to right.',
      colors: { gold: '#ed7905', core: '#ffdc85' },
      params: { lights: 5, door: 1.1, dim: 3, length: 2, sheen: 0, dust: 0 },
      parts: {
        door: { off: true },
        strip: { offset: [0.95, 0.81], stretch: [1.05, 1.2] },
        lamps: { offset: [1.15, -2.96], stretch: [1.25, 1.6], size: 1.2 },
      },
    },
    paleMotes: {
      about: 'Pale flecks curl in a thin band of moonlight under the door.',
      colors: { secondary: '#374866', gold: '#afc7e6', core: '#ffffff', accent: '#edf8ff' },
      params: { dust: 16, door: 1, length: 3.4, dim: 5, sheen: 0.35, lights: 2, strip: 0.7 },
      parts: {
        lamps: { off: true },
        dust: { offset: [-1.96, -0.48], size: 2.35, colors: ['#ddefff', '#ffffff', '#fffbe6'] },
      },
    },
    icyHall: {
      about: 'Six bright lamps flood the hall with blue-white light that reflects on the floor.',
      colors: { secondary: '#226adc', gold: '#9ddaff', core: '#ffffff', accent: '#5dbdff' },
      params: { lights: 6, dim: 8, door: 1.1, strip: 2, dust: 0, length: 4.5 },
      glow: 1.6,
      parts: {
        lamps: { size: 1.15 },
        strip: { stretch: [1.15, 2], offset: [0.25, 0], brightness: 1.15 },
        sheen: { stretch: [1.15, 1.15], offset: [0.25, 0.08] },
      },
    },
    nightlight: {
      about: 'A soft blue night light: a slower dimming, a long thread and plenty of dust.',
      colors: ['#7fb2ff', '#3a4fc4', '#d8e6ff'], params: { dim: 6, length: 5, dust: 12 },
    },
    quickOut: {
      about: 'Lights out quickly: two switches in under two seconds and a short thread.',
      params: { dim: 1.6, lights: 2, length: 2.2 },
    },
    longHall: {
      about: 'A long hallway: a wide door, six lights and a thread that runs most of the way across the room.',
      params: { door: 1.05, lights: 6, length: 6, dim: 6.5 },
    },
    ember: {
      about: 'A red emergency glow: a thick strip, strong reflections and almost no dust.',
      colors: ['#ff4a2a', '#8c1500', '#ffd0a0'], params: { strip: 1.8, sheen: 1.8, dust: 1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
