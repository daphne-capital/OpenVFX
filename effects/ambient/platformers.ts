import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { figure } from '../../shapes/ambient-figure.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

/** The whole play, in seconds. */
const DUR = 1;
/** The figure is gone by DUR: it holds its usual shape near the top until here, then shrinks away. */
const GONE = 0.8;
/** ...and is fully shrunk here, a little before the end, so the last drawn frame of a stepped theme is empty. */
const SHRINK_END = 0.93;
// A resting figure: half-width and half-height in units, so it is one unit wide and 1.5 units tall, standing on y = 0.
const W0 = 0.5;
const H0 = 0.75;

/** The figure's pose at time t: half-width, half-height, and the height of its feet above the ledge. */
interface Pose { w: number; h: number; feet: number; k: number }

export default defineEffect({
  id: 'ambient.platformers',
  title: 'Crouch before launch',
  category: 'ambient',
  use: 'The player presses jump: a stand-in figure sinks into a flat crouch, stretches tall as it leaves the ledge, and is back in shape near the top. Play it at the character\'s feet.',
  find: {
    en: ['crouch before jump', 'jump anticipation', 'squash and stretch', 'platformer jump', 'game feel', 'jump windup', 'takeoff', 'jump squash', 'launch'],
    zh: ['起跳蓄力', '下蹲起跳', '挤压拉伸', '跳跃准备', '平台跳跃', '起跳手感'],
  },
  events: ['jump'],
  timing: 'once',
  duration: DUR,
  extent: 2.7,
  // Over the ledge: the figure and the puffs reach from about 1 unit below the feet to 3.5 above.
  center: [0, 1.3],
  // At height 3 the figure's feet rise to 3 units and its head to 4.5, the glints another 1.5 above that.
  extentMax: 4.8,
  source: 'platformers/crouch-before-launch',
  params: {
    crouchDepth: { default: 0.5, min: 0.2, max: 0.75, about: 'How deep the crouch goes, as a share of the figure\'s height: 0.2 a light bend, 0.75 flattened wide.' },
    reboundSpeed: { default: 1, min: 0.5, max: 2, about: 'How fast the body snaps up out of the crouch: 0.5 a slow rise, 2 an instant spring.' },
    stretch: { default: 0.5, min: 0.1, max: 1, about: 'How much taller the body stretches as it leaves the ledge: 0.1 barely, 1 twice its height.' },
    height: { default: 1.4, min: 0.4, max: 3, about: 'How high the jump carries the figure, in units.' },
    crouchTime: { default: 0.28, min: 0.12, max: 0.5, about: 'How long the crouch takes before the launch, in seconds.' },
    bodyWidth: { default: 1, min: 0.6, max: 1.6, about: 'Width of the figure as a share of the usual one unit; the dust follows it.' },
    dust: { default: 10, min: 0, max: 30, about: 'Puffs of dust kicked out at the feet when it launches; 0 for none.' },
    streaks: { default: 6, min: 2, max: 14, about: 'Speed lines left behind as the body stretches upward.' },
    ringSize: { default: 1, min: 0.5, max: 2, about: 'Size of the ring that spreads over the ledge at the launch.' },
    glints: { default: 5, min: 0, max: 14, about: 'Glints that pop where the figure is back in shape near the top; 0 for none.' },
  },
  variants: {
    heavy: {
      about: 'A heavy figure: a long, deep crouch, a short low hop and a big cloud of dust.',
      params: { crouchDepth: 0.72, crouchTime: 0.45, reboundSpeed: 0.7, stretch: 0.25, height: 0.8, bodyWidth: 1.3, dust: 26, ringSize: 1.5, glints: 0 },
    },
    springy: {
      about: 'A spring-loaded jump in green: a deep quick crouch, a very tall stretch and a high leap.',
      colors: ['#7dff5a', '#2fb83a', '#ffee66', '#f4ffe0'],
      params: { crouchDepth: 0.7, crouchTime: 0.18, reboundSpeed: 2, stretch: 1, height: 2.6, streaks: 12, glints: 10 },
    },
    tiny: {
      about: 'A small, quick hop for a small character, with few puffs and lines.',
      scale: 0.6, speed: 1.3, params: { dust: 4, streaks: 3, glints: 2 },
    },
    slime: {
      about: 'A wobbly slime: wide, slow and squashed, with a gentle stretch and no dust.',
      colors: ['#58e0a8', '#1d9c78', '#c9ffe6'],
      params: { bodyWidth: 1.45, crouchDepth: 0.65, reboundSpeed: 0.6, stretch: 0.35, height: 1, dust: 0, ringSize: 0.8 },
    },
    outline: {
      about: 'Only the body and its shadow: no dust, lines, ring or glints, to lay over the game\'s own effects.',
      parts: { dust: { off: true }, streaks: { off: true }, ring: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const { crouchDepth: depth, stretch, height: H, bodyWidth: bw } = fx.p;
    const tc = fx.p.crouchTime;
    // The rebound (the stretch) takes 0.17 s, shorter at a higher speed, and never more than 45% of what is left.
    const tr = Math.min(0.17 / fx.p.reboundSpeed, 0.45 * (GONE - tc));
    // The settle back to the usual shape ends just before the figure shrinks away.
    const ts = GONE - 0.04 - (tc + tr);
    const hCrouch = H0 * (1 - depth);
    const hStretch = H0 * (1 + stretch);

    // The whole pose is a function of time alone, so a restyle or a seek draws the same.
    const pose = (t: number): Pose => {
      let h = H0;
      if (t < tc) h = H0 + (hCrouch - H0) * ease.inOut(t / tc);
      else if (t < tc + tr) h = hCrouch + (hStretch - hCrouch) * ease.outCubic((t - tc) / tr);
      else if (t < tc + tr + ts) h = hStretch + (H0 - hStretch) * ease.out((t - tc - tr) / ts);
      // Volume stays nearly the same: a squashed body goes wide, a stretched one thin.
      const w = W0 * bw * Math.pow(H0 / h, h < H0 ? 0.7 : 0.45);
      const s = Math.min(1, Math.max(0, (t - tc) / (GONE - tc)));
      const feet = t < tc ? 0 : H * (1 - (1 - s) * (1 - s));
      // It pops in over the first frames, and shrinks to nothing at the end.
      const gone = t < GONE ? 1 : 1 - ease.in(Math.min(1, (t - GONE) / (SHRINK_END - GONE)));
      const born = 0.6 + 0.4 * Math.min(1, t / 0.05);
      return { w, h, feet, k: gone * born };
    };

    // Dust is the main colour in the theme's own colours, and follows the game's second colours once recoloured.
    const dustRole: Role = fx.recoloured('dust') ? 'secondary' : 'primary';

    // ---- the ground under it: a shadow that shrinks as the figure rises
    fx.shape(disc, {
      name: 'shadow', space: 'ground',
      size: (u) => {
        const t = u * DUR;
        const p = pose(t);
        const crouchWide = 1 + 0.25 * (1 - p.h / H0 > 0 ? (1 - p.h / H0) : 0);
        return p.k * (flat ? 0.5 : 0.6) * bw * crouchWide * (1 - 0.6 * Math.min(1, p.feet / Math.max(H, 0.4)));
      },
      color: 'accent', color2: 'accent', alpha: flat ? 1 : 0.4, glow: 0,
      p: { radius: 0.85, bloom: 0 },
    });

    // ---- the ring over the ledge as it leaves
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', at: tc, dur: 0.3, space: 'ground', size: 1.5 * fx.p.ringSize, color: 'accent', color2: 'core', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.2 * chunk, 0.02) },
      });
    } else {
      fx.shape(ring, {
        name: 'ring', at: tc, dur: 0.3, space: 'ground', size: 1.5 * fx.p.ringSize, color: 'accent', color2: 'core',
        alpha: keys([0, 0.9], [1, 0]), glow: 0.8,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.2, 0.03, ease.out) },
      });
    }

    // ---- dust: a squeeze of small puffs as it sinks, a bigger kick at the launch, thrown out to both sides
    const puffs = (side: 1 | -1, at: number, dur: number, count: number, speed: [number, number]): void => {
      if (count < 0.5) return;
      fx.sprites({
        name: 'dust', sprite: 'puff', at, count, emit: dur, life: [0.3, 0.5],
        from: { shape: 'line', from: [side * 0.2 * bw, 0.06], to: [side * 0.55 * bw, 0.06] },
        dir: side > 0 ? 0.12 : Math.PI - 0.12, spread: 0.45, speed, drag: 3.2, gravity: -0.6,
        size: [0.2, 0.32], sizeOver: pix ? keys([0, 0.6], [0.3, 1], [0.85, 0.6], [1, 0]) : keys([0, 0.5], [0.3, 1], [1, 0.2]),
        alphaOver: pix ? undefined : fade(0.05, 0.55), color: [dustRole, 'accent', 'accent'], glow: 0.4,
      });
    };
    const kick = fx.p.dust * n;
    for (const side of [1, -1] as const) {
      puffs(side, 0.02, Math.max(0.05, tc - 0.04), kick * 0.12, [0.5, 1.3]);
      puffs(side, tc, 0.06, kick * 0.44, [1.6, 3.4]);
    }

    // ---- speed lines the stretching body leaves behind
    fx.sprites({
      name: 'streaks', sprite: 'spark', at: tc, count: fx.p.streaks * n, emit: tr + 0.05, life: [0.12, 0.2],
      from: { shape: 'box', w: 0.9 * bw, h: 0.4 + 0.3 * H, at: [0, 0.5 + 0.3 * H] }, rot: Math.PI / 2, aspect: [5, 9], speed: 0,
      size: [0.06, 0.1], sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]), color: ['accent', 'core', 'secondary'], glow: 0.9,
    });

    // ---- the figure itself
    fx.shape(figure, {
      name: 'body',
      pos: (u) => {
        const p = pose(u * DUR);
        return [0, p.feet + p.h * p.k];
      },
      size: [(u) => { const p = pose(u * DUR); return p.w * p.k; }, (u) => { const p = pose(u * DUR); return p.h * p.k; }],
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0.3,
      p: { round: 0.62, eyes: 1 },
    });

    // ---- glints where it is back in its usual shape near the top
    if (fx.p.glints >= 0.5) {
      const top = H + 2 * H0 * 0.9;
      fx.sprites({
        name: 'glints', sprite: 'flare', at: GONE - 0.16, count: fx.p.glints * n, emit: 0.1, life: [0.18, 0.3],
        from: { shape: 'ring', r: 0.55 * bw, at: [0, top - H0] }, speed: [0.6, 1.6], drag: 2,
        size: [0.16, 0.26], sizeOver: bump(0.3), rot: pix ? 0 : [0, 1.5], color: ['core', 'accent', 'secondary'], glow: 0.9,
        alphaOver: flat ? undefined : fade(0.05, 0.5),
      });
    }

    fx.light({ name: 'light', at: tc, dur: 0.25, pos: [0, 0.3], color: 'accent', intensity: keys([0, 0], [0.2, 0.8], [1, 0]), radius: 2.5 });
    fx.sound('pop', { volume: 0.35 });
    fx.sound('whoosh', { at: tc, volume: 0.5 });
  },
});
