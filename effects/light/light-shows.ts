import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

const PERIOD = 1.8;
// Shares of the effect's length: the single beam shoots out, the fan opens, the fan holds, the beams draw back in.
const SHOOT = 0.14;
const OPEN_AT = 0.12;
const OPEN_TO = 0.5;
const CLOSE_AT = 0.72;
const CLOSE_TO = 0.96;
// The fan's middle angle at the start and the end, in radians: it rises a little at first and folds down over the crowd.
const LIFT = 0.22;
const DROP = -0.05;
// Beams are drawn in turn in these three colours, so a list of colours shows in the fan.
const TURNS: readonly Role[] = ['primary', 'accent', 'secondary'];

export default defineEffect({
  id: 'light.light-shows',
  title: 'Laser fan',
  category: 'light',
  kind: 'lightcast',
  objects: [],
  use: 'A rig sends one laser beam into the haze, then splits it into a fan of thin beams that folds down over the crowd. Play it at the rig and aim it along +x, for a concert, a club level or a ceremony.',
  find: {
    en: ['laser', 'laser show', 'laser fan', 'light show', 'concert beams', 'stage lights', 'club lasers', 'beam fan', 'haze beams', 'rave'],
    zh: ['激光', '激光秀', '舞台灯光', '光束', '演唱会', '雾中光束', '灯光秀'],
  },
  events: ['level.start', 'victory'],
  timing: 'once',
  duration: PERIOD,
  extent: 4,
  center: [2.5, -0.3],
  extentMax: 7.2,
  params: {
    beams: { default: 7, min: 1, max: 16, about: 'How many beams the fan splits into; 1 leaves a single beam. Rounded to a whole number.' },
    fan: { default: 1.1, min: 0.3, max: 1.9, about: 'Angle the fan opens to, in radians: 0.3 a tight sheaf, 1.9 nearly flat out.' },
    reach: { default: 5, min: 3, max: 7, about: 'How far the beams reach from the rig, in units.' },
    width: { default: 0.1, min: 0.05, max: 0.22, about: 'Width of each beam, in units: 0.05 a fine thread, 0.22 a thick bar of light.' },
    fold: { default: 0.4, min: 0, max: 0.9, about: 'How far the fan folds down at its tips as it comes over the crowd, in radians; 0 keeps the beams straight.' },
    haze: { default: 16, min: 0, max: 40, about: 'Specks of haze lit by the beams; 0 for none. In soft styles a faint cloud of haze also fills the fan.' },
    glints: { default: 10, min: 0, max: 24, about: 'Glints at the far tips of the beams as the fan reaches full width; 0 for none.' },
    hold: { default: 1, min: 0.5, max: 1.8, about: 'How long the full fan holds before the beams draw back in, as a share of the usual time.' },
  },
  variants: {
    rave: {
      about: 'A rave: a dense fan of sixteen thin pink and cyan beams with a lot of lit haze.',
      colors: ['#ff2fd1', '#2fe8ff', '#b7ff3a'], params: { beams: 16, fan: 1.6, width: 0.07, haze: 36, glints: 20 },
    },
    sheaf: {
      about: 'A tight sheaf of a few bright beams that barely folds, for a spotlight sweep.',
      colors: ['#fff3b0', '#ffc94a', '#ffffff'], params: { beams: 3, fan: 0.4, width: 0.16, fold: 0.1, reach: 6.5 },
    },
    mini: {
      about: 'A small club laser: short thin beams over a faint haze, with no glints.',
      scale: 0.75, colors: ['#35e0a0', '#1f9fff', '#b6ff66'], params: { beams: 6, width: 0.16, glints: 0, haze: 12 },
    },
    goldenSilk: {
      about: 'A pleated sheet of golden light unfurls from a point and folds down at the hem.',
      colors: ['#eba11b', '#914009', '#ffe48a'], speed: 0.7, glow: 0.3,
      params: { beams: 16, fan: 0.6, width: 0.22, reach: 3, fold: 0.65, haze: 0, glints: 0, hold: 0.75 },
      parts: { beams: { size: 1.85 }, rig: { off: true }, haze: { off: true } },
    },
    faintJointFan: {
      about: 'Five faint blue rays fan out from a small glowing joint.',
      colors: ['#506d85', '#425d74', '#658a9f'], glow: 0.15, intensity: 0.4,
      params: { beams: 5, fan: 1.35, reach: 4.4, width: 0.14, fold: 0, haze: 0, glints: 0, hold: 1.3 },
      parts: { rig: { size: 0.6 }, haze: { off: true }, light: { off: true } },
    },
    northernLights: {
      about: 'Green, teal and violet rays streak outward and curl into a fan of northern lights.',
      colors: ['#33ef8c', '#6943b8', '#0cae89', '#127667'], speed: 0.72, glow: 0.68,
      params: { beams: 16, fan: 0.82, reach: 5, width: 0.22, fold: 0.32, haze: 0, glints: 0, hold: 1.4 },
      parts: { beams: { size: 1.8 }, rig: { off: true }, light: { off: true } },
    },
    cathedral: {
      about: 'A slow warm shaft of light fanning out wide and folding deeply, with a thick haze.',
      colors: ['#ffd27a', '#ff9d3d', '#fff2d0'], speed: 0.8, params: { beams: 9, fan: 1.7, fold: 0.9, width: 0.18, haze: 40, hold: 1.4 },
    },
  },
  source: 'light-shows/fan-over-the-crowd',
  build(fx) {
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const count = Math.max(1, Math.round(fx.p.beams));
    const { fan, reach, fold } = fx.p;
    const w = fx.p.width * Math.sqrt(chunk);
    // The hold stretches the fan's still time; the shooting and the opening stay as they are, and the draw-back starts later.
    const closeAt = Math.min(CLOSE_AT + (fx.p.hold - 1) * 0.18, 0.84);
    const closeTo = Math.min(CLOSE_TO, closeAt + 0.24);

    const centre = (u: number): number => lerp(LIFT, DROP, ease.inOut(clamp01(u / closeTo)));
    const opened = (u: number): number => ease.inOut(clamp01((u - OPEN_AT) / (OPEN_TO - OPEN_AT)));
    const curl = (u: number): number => -fold * opened(u);
    const head = (u: number): number => ease.out(clamp01(u / SHOOT));
    const tail = (u: number): number => ease.in(clamp01((u - closeAt) / (closeTo - closeAt)));

    // ---- the beams: one ribbon each, straight out of the rig, fanning apart and curling down at the tips
    for (let i = 0; i < count; i += 1) {
      const slot = count === 1 ? 0 : i / (count - 1) - 0.5;
      const turn = TURNS[i % TURNS.length] ?? 'primary';
      const angle = (u: number): number => centre(u) + fan * slot * opened(u);
      fx.ribbon({
        name: 'beams', segments: 14,
        path: (s, u) => {
          const a = angle(u) + curl(u) * s * s * (0.4 + 0.6 * Math.abs(slot * 2));
          return [Math.cos(a) * reach * s, Math.sin(a) * reach * s];
        },
        head, tail, width: (u) => (u > closeTo + 0.01 ? 0 : w * (u < SHOOT ? 1.5 : 1)), taper: (s) => 0.55 + 0.45 * s,
        color: ['core', turn, turn], alpha: (u) => (u > closeTo ? 0 : 0.95), glow: 1,
      });
    }

    // ---- the rig: a flare where the beams leave, brightest as the beam shoots and as the fan opens
    const flare = (u: number): number => 0.55 * (0.6 + 0.6 * Math.sin(Math.PI * clamp01(u / closeTo))) * Math.sqrt(chunk);
    if (soft) {
      fx.shape(glow, {
        name: 'rig', size: flare, color: 'core', color2: 'primary', glow: 1,
        alpha: keys([0, 0], [0.04, 1], [closeAt, 0.9], [closeTo, 0]), p: { power: 1.6 },
      });
    } else {
      // Flat styles have no see-through paint: the flare is a solid disc that grows in and shrinks away.
      fx.shape(disc, {
        name: 'rig', size: (u) => (u > closeTo ? 0 : flare(u) * 0.6 * keys([0, 0], [0.05, 1], [closeAt, 1], [closeTo, 0])(u)), color: 'core', color2: 'primary', glow: 0.6,
        p: { radius: 0.8, hole: -1, bloom: 0 },
      });
    }

    // ---- haze: a faint cloud filling the fan in soft styles, and specks lit where the beams cross it
    const mid = 0.5 * (LIFT + DROP) + 0.05;
    if (soft) {
      fx.shape(glow, {
        name: 'haze', pos: [Math.cos(mid) * reach * 0.5, Math.sin(mid) * reach * 0.5],
        size: [reach * 0.56, Math.max(0.8, reach * 0.5 * Math.sin(Math.min(1.5, fan * 0.5 + 0.3)))], rot: mid, color: 'secondary', color2: 'primary', glow: 1,
        alpha: keys([0, 0], [OPEN_AT, 0.02], [OPEN_TO, 0.2], [closeAt, 0.18], [closeTo, 0]), p: { power: 1.4 },
      });
    }
    fx.sprites({
      name: 'haze', sprite: 'mote', at: OPEN_AT * PERIOD, count: fx.p.haze * n, emit: 0.35, life: [0.6, 1.1],
      from: { shape: 'arc', r: reach * 0.62, a0: mid - fan * 0.5, a1: mid + fan * 0.5 }, speed: [0.05, 0.3], gravity: -0.1, drag: 0.5,
      size: [0.04, 0.1], sizeOver: pix ? keys([0, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.4], [0.2, 1], [1, 0.2]), alphaOver: pix ? undefined : fade(0.2, 0.5),
      color: ['secondary', 'primary', 'core'], glow: 0.9,
    });

    // ---- glints where the beams end, thrown off as the fan reaches its full width
    fx.sprites({
      name: 'glints', sprite: 'spark', at: OPEN_TO * PERIOD - 0.1, count: fx.p.glints * n, emit: 0.25, life: [0.25, 0.5],
      from: { shape: 'arc', r: reach * 0.97, a0: mid - fan * 0.5, a1: mid + fan * 0.5 }, speed: [0.4, 1.4], drag: 2,
      size: [0.05, 0.1], aspect: [1.5, 3], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), alphaOver: pix ? undefined : fade(0.05, 0.5),
      color: ['accent', 'core', 'primary'], glow: 1,
    });

    fx.light({ name: 'light', color: 'primary', intensity: keys([0, 0], [0.1, 1], [closeAt, 0.8], [closeTo, 0]), radius: 2 + reach * 0.5, pos: [reach * 0.4, 0] });
    fx.sound('charge', { volume: 0.4 });
    fx.sound('sweep', { at: OPEN_AT * PERIOD, volume: 0.35 });
  },
});
