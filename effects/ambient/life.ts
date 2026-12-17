import { bump, clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';

// The timeline, in seconds. The bean splits, the root slips out, the stem pushes up through the soil as a bent
// elbow, straightens, and two seed leaves open out of their husk; then the whole seedling draws away.
const D = 3.1;
const GROW0 = 0.45; // the stem starts to push
const GROW1 = 1.6; // the stem has reached its height
const FOLD = 1.45; // the folded leaves and their husk appear at the tip
const LEAVES = 0.5; // seconds the leaves take to open
const AWAY = 2.7; // the seedling starts to draw away
const UP = Math.PI / 2;

/** How far the stem has pushed, as a share of its full length. */
const pushed = (t: number): number => ease.inOut(clamp01((t - GROW0) / (GROW1 - GROW0)));
/** Inverse of `ease.inOut`, for the moment the stem is a given share of the way. */
const pushedAt = (f: number): number => (f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2));
/** 1 until the seedling draws away, then 0. */
const staying = keys([AWAY, 1], [D, 0]);
/** A ribbon fades with the seedling: its band thins in flat themes and is gone at the end. */
const ending = keys([AWAY + 0.2, 1], [D - 0.04, 0]);

export default defineEffect({
  id: 'ambient.life',
  title: 'Living ecosystems',
  category: 'ambient',
  kind: 'growth',
  objects: ['soil'],
  use: 'A seed sprouts: a bean splits, a root slips down, the stem pushes up through the soil and lifts two seed leaves. Play it on the spot where something should grow, such as a garden plot, a planted seed or a level-up of a farm.',
  find: {
    en: ['seed', 'sprout', 'germination', 'bean', 'seedling', 'plant grows', 'grow plant', 'garden', 'farm', 'planting', 'life'],
    zh: ['发芽', '种子', '豆芽', '幼苗', '植物生长', '种植', '生命'],
  },
  events: ['spawn', 'respawn'],
  timing: 'once',
  duration: D,
  extent: 2.4,
  // The root, the stem and the leaves all at their longest: a deep bean, a tall stem and wide leaves.
  extentMax: 3.6,
  center: [0, 0.25],
  source: 'life/bean-hook',
  params: {
    soilDepth: { default: 0.9, min: 0.4, max: 1.5, about: 'How deep the bean lies under the soil line, in units: the stem has further to push.' },
    stemBend: { default: 1, min: 0.3, max: 1.3, about: 'How tightly the stem is hooked over as it pushes through: 0.3 a slight stoop, 1.3 a tight elbow.' },
    huskDelay: { default: 0.25, min: 0, max: 0.5, about: 'Seconds the husk stays on the stem tip before the leaves open out of it; 0 opens them at once.' },
    stemHeight: { default: 1.4, min: 0.8, max: 2.2, about: 'Height of the straightened stem above the soil line, in units.' },
    leafSize: { default: 1, min: 0.6, max: 1.7, about: 'Length and thickness of the two seed leaves, and of the husk that holds them.' },
    rootLength: { default: 0.9, min: 0.4, max: 1.6, about: 'How far the root reaches down below the bean, in units.' },
    crumbs: { default: 10, min: 4, max: 30, about: 'How many clods of soil are thrown up as the stem breaks the surface.' },
    thickness: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of the stem and the root.' },
  },
  variants: {
    giant: {
      about: 'A towering beanstalk: a deep bean, a very tall stem and huge leaves.',
      scale: 1.2, params: { soilDepth: 1.3, stemHeight: 2.1, leafSize: 1.6, thickness: 1.6 },
    },
    mini: {
      about: 'A tiny cress sprout in fresh greens: a shallow seed and a short stem, quick and small.',
      scale: 0.85, params: { soilDepth: 0.5, stemHeight: 1, leafSize: 0.9, thickness: 1.2, crumbs: 5 }, speed: 1.3, colors: ['#7dff9a', '#2fd06a', '#fff5a0'],
    },
    autumn: {
      about: 'A late-season seedling in gold and rust, with a hard hooked elbow and a long pause before the leaves open.',
      colors: ['#e0a21f', '#a8561b', '#ffd77a'], params: { stemBend: 1.3, huskDelay: 0.5, crumbs: 20 },
    },
    toxic: {
      about: 'A poisonous sprout: glowing violet vine with a stiff, thick stem, no soil thrown up and no roots.',
      colors: ['#b36bff', '#4f2dff', '#7dfcff'], params: { thickness: 1.5, stemBend: 0.5 },
      parts: { root: { off: true }, crumbs: { off: true } },
    },
    glowing: {
      about: 'A magic seed sprouting in bright glowing cyan-green light, with a soft halo around the stem and leaves.',
      colors: ['#6dffd0', '#3dff9a', '#fffbb0'], glow: 2, intensity: 1.3, params: { huskDelay: 0.35, leafSize: 1.2 },
    },
    branchingRoot: {
      about: 'An earthy root growing downward from a split seed beneath the soil line and branching into two side roots.',
      colors: ['#b5824a', '#6e4c2e', '#deb47c'],
      scale: 1.15,
      glow: 1.4,
      params: { soilDepth: 0.4, rootLength: 1.45, thickness: 1.8 },
      parts: {
        stem: { off: true },
        husk: { off: true },
        leaves: { off: true },
        crumbs: { off: true },
        dew: { off: true },
      },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const L = fx.p.leafSize;
    const depth = fx.p.soilDepth;
    const height = fx.p.stemHeight;
    const thick = fx.p.thickness;
    const rootLen = fx.p.rootLength;
    const bendMax = 2.5 * fx.p.stemBend;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    // Marks the stem starts from: the top of the bean, and its full length.
    const y0 = -depth + 0.2;
    const full = depth - 0.2 + height;
    // The moment the tip is level with the soil line, and the moment the leaves begin to open.
    const tBreak = GROW0 + (GROW1 - GROW0) * pushedAt(Math.min(0.95, (depth - 0.2) / full));
    const tOpen = FOLD + 0.15 + fx.p.huskDelay;

    // Unrecoloured, a plant is green, the soil and the husk brown-ish: its meaning asks for it. Given colours of its own
    // (the play, or the part), every part takes the role that colour list lands on.
    const own = (part: string, role: Role, natural: Role): Role => (fx.recoloured(part) ? role : natural);
    const stemPaint = own('stem', 'primary', 'good');
    const leafPaint = own('leaves', 'secondary', 'good');
    const rootPaint = own('root', 'accent', 'core');
    const beanPaint = own('bean', 'accent', 'gold');

    // ---- the stem: a bent elbow that straightens. A point on it, for the age t.
    const bend = (t: number): number => bendMax * (1 - ease.smooth(clamp01((t - (tBreak + 0.2)) / 0.7)));
    const stemLen = (t: number): number => Math.max(0.04, full * pushed(t));
    /** The point a share `s` of the way up the stem, which has pushed to length `len` and is hooked over by `b`. */
    const stemAt = (s: number, len: number, b: number): Vec2 => {
      const steps = Math.max(1, Math.ceil(s * 22));
      const da = (s * len) / steps;
      let x = 0;
      let y = y0;
      for (let i = 0; i < steps; i += 1) {
        const a = ((i + 0.5) * da) / len;
        const hook = ease.smooth(clamp01((a - 0.45) / 0.55));
        const ang = UP - b * hook;
        x += Math.cos(ang) * da;
        y += Math.sin(ang) * da;
      }
      return [x, y];
    };
    const tipAt = (t: number): Vec2 => stemAt(1, stemLen(t), bend(t));

    // ---- the soil: a thin line at the surface and a mound that heaves up as the stem breaks through.
    fx.ribbon({
      name: 'soil', path: (s) => [(s - 0.5) * 4, 0], width: (u) => 0.07 * thick ** 0.3 * staying(u * D), color: 'secondary', glow: 0.2, alpha: (u) => ending(u * D),
      segments: 4, taper: () => 1,
    });
    fx.shape(disc, {
      name: 'soil', at: tBreak - 0.3, dur: 0.75, pos: [0, 0.02], size: [(u) => 0.55 * bump(0.45)(u) + 0.001, (u) => 0.13 * bump(0.45)(u) + 0.001],
      color: 'secondary', color2: 'secondary', glow: 0.1, p: { radius: 0.72, bloom: 0.3 },
    });

    // ---- the root: slips out of the split bean and wanders down, with two side roots behind it.
    const rootAt = (s: number, len: number): Vec2 => [0.16 * Math.sin(s * len * 3.4) * Math.min(1, s * 3), -depth - 0.04 - s * len];
    const rootThin = keys([0, 0], [0.18, 1], [2.3, 1], [D - 0.45, 0]);
    fx.ribbon({
      name: 'root', at: 0.3, path: (s, u) => rootAt(s, rootLen * ease.outCubic(clamp01(u * (D - 0.3) / 1.1)) + 0.02),
      width: (u) => 0.09 * thick * rootThin(u * (D - 0.3) + 0.3), color: [rootPaint, rootPaint], glow: 0.35, alpha: (u) => ending(u * (D - 0.3) + 0.3),
      taper: (s) => 0.2 + 0.8 * (1 - s) ** 0.8, segments: 20,
    });
    for (const side of [-1, 1] as const) {
      const f = side < 0 ? 0.45 : 0.7;
      fx.ribbon({
        name: 'root', at: 0.85, path: (s, u) => {
          const len = 0.45 * rootLen * ease.outCubic(clamp01(u * (D - 0.85) / 0.8));
          const [bx, by] = rootAt(f, rootLen);
          return [bx + side * s * len * 0.9, by - s * len * 0.45];
        },
        width: (u) => 0.05 * thick * rootThin(u * (D - 0.85) + 0.85), color: [rootPaint, rootPaint], glow: 0.3, alpha: (u) => ending(u * (D - 0.85) + 0.85),
        taper: (s) => 0.2 + 0.8 * (1 - s), segments: 10,
      });
    }

    // ---- the bean: two halves that part, then shrink as the seedling feeds on them.
    const beanSize = keys([0, 0], [0.25, 1], [1.0, 1], [2.2, 0]);
    const gap = (t: number): number => 0.025 + 0.11 * ease.outBack(clamp01((t - 0.2) / 0.3));
    for (const side of [-1, 1] as const) {
      fx.shape(disc, {
        name: 'bean', pos: (u) => [side * (0.1 + gap(u * D)), -depth], rot: side * 0.12,
        size: [(u) => 0.19 * beanSize(u * D) + 0.001, (u) => 0.26 * beanSize(u * D) + 0.001],
        color: beanPaint, color2: 'core', glow: 0.25, p: { radius: 0.72, bloom: 0.3 },
      });
    }

    // ---- the stem: grows from the top of the bean, hooked over, then straightens. Paler at the base.
    fx.ribbon({
      name: 'stem', at: GROW0 - 0.1, path: (s, u) => {
        const t = GROW0 - 0.1 + u * (D - GROW0 + 0.1);
        return stemAt(s, stemLen(t), bend(t));
      },
      width: (u) => {
        const t = GROW0 - 0.1 + u * (D - GROW0 + 0.1);
        return (pix ? 0.2 : 0.18) * thick * clamp01((t - GROW0 + 0.1) / 0.15) * staying(t);
      },
      color: ['core', stemPaint, stemPaint], glow: 0.4, alpha: (u) => ending(GROW0 - 0.1 + u * (D - GROW0 + 0.1)), taper: (s) => 1 - 0.3 * s, segments: 28,
    });

    // ---- the husk: a hood on the tip that holds the folded leaves until the delay is up, then splits and falls.
    fx.shape(disc, {
      name: 'husk', at: FOLD, dur: tOpen - FOLD + 0.05, pos: (u) => {
        const [x, y] = tipAt(FOLD + u * (tOpen - FOLD + 0.05));
        return [x, y + 0.1 * L];
      },
      size: [(u) => (0.2 * L) * ease.outBack(clamp01(u * 5)) * (u > 0.97 ? 0 : 1) + 0.001, (u) => (0.3 * L) * ease.outBack(clamp01(u * 5)) * (u > 0.97 ? 0 : 1) + 0.001],
      color: own('husk', 'accent', 'gold'), color2: 'core', glow: 0.25, p: { radius: 0.72, bloom: 0.3 },
    });
    // Its two halves fall away: real gravity, so a game's own gravity and wind reach them.
    fx.sprites({
      name: 'husk', at: tOpen, sprite: 'shard', count: 6 * n, emit: 0.05, life: [0.5, 0.8],
      from: { shape: 'disc', r: 0.12 * L, at: [tipAt(tOpen)[0], tipAt(tOpen)[1] + 0.1 * L] }, dir: UP, spread: 2.2, speed: [1.2, 2.6], gravity: 6, drag: 0.5,
      size: [0.07 * L, 0.11 * L], sizeOver: keys([0, 1], [0.6, 1], [1, 0]), rot: [0, 6.28], spin: [-6, 6], color: own('husk', 'accent', 'gold'), glow: 0.3,
    });

    // ---- the seed leaves: two thick leaves, folded upright at first, opening out and drooping a little at the tips.
    for (const side of [-1, 1] as const) {
      fx.ribbon({
        name: 'leaves', at: FOLD, path: (s, u) => {
          const t = FOLD + u * (D - FOLD);
          const open = ease.outCubic(clamp01((t - tOpen) / LEAVES));
          const [tx, ty] = tipAt(t);
          const len = L * (0.35 + 0.6 * open);
          const droop = 0.7 * open;
          const a0 = UP - side * (0.22 + 0.95 * open);
          const steps = Math.max(1, Math.ceil(s * 12));
          const da = (s * len) / steps;
          let x = tx;
          let y = ty;
          for (let i = 0; i < steps; i += 1) {
            const ang = a0 - side * droop * ((i + 0.5) / steps) * s;
            x += Math.cos(ang) * da;
            y += Math.sin(ang) * da;
          }
          return [x, y];
        },
        width: (u) => {
          const t = FOLD + u * (D - FOLD);
          const open = ease.outCubic(clamp01((t - tOpen) / LEAVES));
          return L * (0.12 + 0.38 * open) * clamp01((t - FOLD) / 0.2) * staying(t);
        },
        color: [leafPaint, leafPaint, 'core'], glow: 0.45, alpha: (u) => ending(FOLD + u * (D - FOLD)), taper: (s) => Math.sin(Math.PI * (0.1 + 0.85 * s)) ** 0.75, segments: 16,
      });
    }

    // ---- soil thrown up as the tip breaks the surface, and a little as the bean splits.
    fx.sprites({
      name: 'crumbs', at: tBreak - 0.05, sprite: 'shard', count: fx.p.crumbs * n, emit: 0.12, life: [0.5, 0.9],
      from: { shape: 'box', w: 0.5, h: 0.05 }, dir: UP, spread: 1.7, speed: [1.2, 3], gravity: 7, drag: 0.4,
      size: [0.04, 0.09], sizeOver: keys([0, 1], [0.7, 1], [1, 0]), rot: [0, 6.28], spin: [-5, 5], color: 'secondary', glow: 0.2,
    });
    fx.sprites({
      name: 'crumbs', at: 0.2, sprite: 'shard', count: 5 * n, emit: 0.08, life: [0.3, 0.55],
      from: { shape: 'disc', r: 0.15, at: [0, -depth] }, spread: 6.28, speed: [0.5, 1.4], gravity: 5, drag: 1,
      size: [0.03, 0.06], sizeOver: keys([0, 1], [0.7, 1], [1, 0]), rot: [0, 6.28], color: 'secondary', glow: 0.2,
    });

    // ---- dew: motes of light lifted as the leaves open, and a few glints as the seedling draws away.
    const dewPaint: readonly Role[] = ['core', 'accent', 'primary'];
    fx.sprites({
      name: 'dew', at: tOpen, sprite: 'mote', count: 12 * n, emit: 0.3, life: [0.6, 1.1],
      from: { shape: 'disc', r: 0.35 * L, at: [tipAt(tOpen)[0], tipAt(tOpen)[1] + 0.15] }, dir: UP, spread: 2.4, speed: [0.3, 1], gravity: -0.5, drag: 1,
      size: [0.05, 0.09], sizeOver: bump(0.25), color: dewPaint, glow: 1,
    });
    fx.sprites({
      name: 'dew', at: AWAY, sprite: 'mote', count: 8 * n, emit: 0.1, life: [0.15, 0.25],
      from: { shape: 'disc', r: 0.5 * L, at: [0, height * 0.7] }, dir: UP, spread: 2.5, speed: [0.5, 1.3], gravity: -1, drag: 0.8,
      size: [0.05, 0.08], sizeOver: keys([0, 1], [0.6, 1], [1, 0]), color: dewPaint, glow: flat ? 0.3 : 1,
    });

    fx.light({ name: 'dew', at: tOpen, dur: 0.8, pos: [0, height], color: 'good', intensity: keys([0, 0], [0.3, 0.7], [1, 0]), radius: 2.5 });
    fx.sound('pop', { at: 0.25, volume: 0.5 });
    fx.sound('rise', { at: tBreak - 0.2, volume: 0.6 });
    fx.sound('sparkle', { at: tOpen, volume: 0.6 });
  },
});
