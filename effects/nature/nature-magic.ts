import { bump, clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { crackStar, flagstone } from '../../shapes/nature-flagstone.ts';

type Param = 'vines' | 'leaves' | 'stones' | 'lift' | 'spread' | 'height' | 'thickness' | 'curl' | 'chips' | 'blossoms';

const DURATION = 1.5;
/** Seconds the stones are in the air, from the first heave to the moment they are gone. */
const STONE_LIFE = 0.8;
const VINE_LIFE = 1.3;

/**
 * Vine burst under flagstones. Cracks glow green across the pavement, the slabs heave up, tilt aside and drop away,
 * and vines run up out of the gaps while leaves fly after them and hang in a curtain where the pavement was. `calm`
 * is the reduced-motion version: the same story with slabs that barely rise, slower vines, gentler leaves and no
 * flying chips.
 */
function burstUp(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const S = fx.p.spread;
  const H = fx.p.height;
  const lift = fx.p.lift * (calm ? 0.45 : 1);
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // The hot highlight: core over a dark backdrop; over a light one every theme turns core to deep ink, which would
  // stain a green effect, so there the green itself is the highlight.
  const hot: Role = fx.look.backdrop === 'light' ? 'good' : 'core';
  const own = (part: string): boolean => fx.recoloured(part);
  const hotFor = (part: string): Role => (fx.recoloured(part, true) ? 'primary' : hot);
  // Plants are the healthy green of a plant unless the game gave colours of its own, then they take the roles a
  // recolour reaches: the main colour first, then secondary, accent and the hot core.
  const green = (part: string, recoloured: readonly Role[], plain: readonly Role[]): readonly Role[] => (own(part) ? recoloured : plain);
  // Paving is stone-coloured unless recoloured.
  const stoneTop: Role = own('stones') ? 'secondary' : 'dark';
  const stoneSide: Role = own('stones') ? 'accent' : 'ink';
  const stoneLight: Role = own('stones') ? 'core' : 'light';
  const rand = fx.rand;

  // ---- the ground: cracks run out of the centre, lit green from below, then close up as the plants take over
  const arms = Math.round(Math.max(5, Math.min(16, 4 + fx.p.vines * 0.8)));
  const crackW = (0.075 + (soft ? 0.04 : 0.03)) * Math.sqrt(chunk);
  fx.shape(crackStar, {
    name: 'cracks', space: 'ground', dur: 1.0, size: 1.4 * S, color: own('cracks') ? 'primary' : 'good',
    color2: hotFor('cracks'), color3: 'accent', glow: 0.7,
    p: {
      reach: (u) => 0.1 + 0.8 * ease.outExpo(clamp01(u / 0.28)),
      width: keys([0, 0], [0.04, crackW * 0.6], [0.3, crackW], [0.75, crackW], [1, 0]),
      arms,
      wander: 0.6,
    },
  });

  // Green light pooling under the slabs and spilling out of the gaps.
  const pool = fx.recoloured('glow') ? 'secondary' : 'good';
  if (soft) {
    fx.shape(glow, {
      name: 'glow', pos: [0, 0.3 * H], size: [1.2 * S + 0.4, 0.55 * H + 0.4], dur: 1.1, color: pool, color2: hot, glow: 1,
      alpha: keys([0, 0], [0.12, 0.5], [0.5, 0.3], [1, 0]), p: { power: 1.5 },
    });
  }
  fx.light({ name: 'glow', dur: 1.0, pos: [0, 0.6], color: 'good', intensity: keys([0, 0], [0.12, 1.6], [0.5, 1.0], [1, 0]), radius: 3 * S + 1 });

  // ---- the stones: slabs of paving heave up, tilt aside and drop away. Each is a layer of its own.
  const count = Math.round(fx.p.stones);
  const slabs: { x: number; y: number; side: number; tilt: number; late: number }[] = [];
  const turn = rand.angle();
  for (let i = 0; i < count; i += 1) {
    const r = i === 0 ? 0 : S * 1.0 * Math.sqrt((i + 0.4) / count);
    const a = turn + i * 2.39996;
    const x = r * Math.cos(a);
    slabs.push({
      x, y: r * Math.sin(a) * 0.5 - 0.05, side: x === 0 ? rand.sign() : Math.sign(x), tilt: rand.range(0.5, 1), late: rand.range(0, 0.06),
    });
  }
  // The back slabs are drawn first, so the near ones lie over them.
  slabs.sort((a, b) => b.y - a.y);
  const slabSize = 0.46 * S * (6 / Math.max(count, 3)) ** 0.3;
  for (const s of slabs) {
    const phase = (u: number): number => clamp01((u - s.late / STONE_LIFE) / (1 - s.late / STONE_LIFE));
    const up = (u: number): number => ease.outCubic(clamp01(phase(u) / 0.3));
    const away = (u: number): number => ease.inOut(clamp01((phase(u) - 0.28) / 0.5));
    fx.shape(flagstone, {
      name: 'stones', at: 0.1, dur: STONE_LIFE,
      pos: (u) => [s.x + s.side * away(u) * 0.75 * S, s.y + lift * up(u) * (1 - 0.7 * away(u)) - 0.55 * lift * away(u) * away(u)],
      size: (u) => slabSize * (1 - ease.in(clamp01((phase(u) - 0.8) / 0.2))),
      rot: (u) => -s.side * s.tilt * (0.3 * up(u) + 1.1 * away(u)),
      color: stoneTop, color2: stoneSide, color3: stoneLight, glow: 0.15,
      p: { w: 0.78, h: 0.52, round: 0.1, depth: 0.22, crack: 1 },
    });
  }

  // Chips knocked off the slabs, and a puff of dust where they heave.
  if (fx.p.chips >= 1 && !calm) {
    fx.sprites({
      name: 'debris', sprite: 'shard', at: 0.05, count: fx.p.chips * n, emit: 0.1, life: [0.5, 0.85], from: { shape: 'box', w: 1.5 * S, h: 0.3 },
      dir: Math.PI / 2, spread: 1.5, speed: [3 + 0.8 * lift, 6 + 2.2 * lift], drag: 0.6, gravity: 14, size: [0.06, 0.13],
      sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]), rot: [0, 6.28], spin: [-8, 8],
      color: own('debris') ? ['secondary', 'accent', 'primary'] : ['dark', 'light', 'dark'], glow: 0.1,
    });
  }
  fx.sprites({
    name: 'debris', sprite: 'puff', at: 0.05, count: (calm ? 6 : 10) * n, emit: 0.1, life: [0.55, 0.85], from: { shape: 'box', w: 1.6 * S, h: 0.25 },
    dir: Math.PI / 2, spread: 1.6, speed: [0.5, 1.6], drag: 1.6, size: [0.22 * S, 0.4 * S], sizeOver: ramp(0.6, 1.3),
    rot: [0, 6.28], color: own('debris') ? 'secondary' : 'dark', alpha: 0.5, alphaOver: bump(0.25), glow: 0.1,
  });

  // ---- the vines: they run up out of the gaps, lean away from the middle and hang
  const vines = Math.round(fx.p.vines);
  const curl = fx.p.curl;
  const thick = fx.p.thickness * (0.85 + 0.15 * chunk) * (pix ? 1.15 : 1);
  const vinePaint = green('vines', ['secondary', 'primary'], ['good', 'good']);
  const grow = calm ? 0.5 : 0.3;
  const vineWidth = keys([0, 0.5], [0.12, 1], [0.78, 1], [1, 0.1]);
  for (let i = 0; i < vines; i += 1) {
    const spot = vines === 1 ? 0 : (i / (vines - 1) - 0.5) * 1.5;
    const bx = spot * S + rand.range(-0.1, 0.1) * S;
    const by = rand.range(-0.15, 0.1);
    const top = H * rand.range(0.72, 1.12);
    const phase = rand.range(0, 6.28);
    const wave = rand.range(3.5, 6);
    const lean = (bx === 0 ? rand.sign() * 0.15 : Math.sign(bx) * (0.18 + 0.2 * Math.abs(bx) / S)) * curl * top;
    const delay = 0.12 + 0.1 * rand.next();
    fx.ribbon({
      name: 'vines', at: delay, dur: VINE_LIFE,
      path: (s, u) => {
        const sway = Math.sin(s * wave + phase + u * 3.2) * 0.1 * top * s * (0.6 + 0.4 * u);
        return [bx + lean * s * s + sway, by + top * (1.25 * s - 0.55 * curl * s * s * s)];
      },
      head: (u) => ease.outCubic(clamp01(u / grow)),
      tail: (u) => 0.98 * ease.in(clamp01((u - 0.72) / 0.28)),
      width: (u) => thick * vineWidth(u),
      taper: (s) => 1.15 - 0.95 * s,
      color: [vinePaint[0] ?? 'good', vinePaint[1] ?? 'good', hotFor('vines')],
      glow: 0.45, segments: 26,
    });
  }

  // ---- the leaves: thrown up after the vines, they spread into a curtain and flutter where they stop
  const leafPaint = green('leaves', ['primary', 'secondary', 'accent', 'primary'], ['good', 'good', 'good', hot]);
  fx.sprites({
    name: 'leaves', sprite: 'petal', at: 0.2, count: fx.p.leaves * n, emit: calm ? 0.3 : 0.2, life: [0.95, 1.1],
    from: { shape: 'box', w: 2.2 * S, h: 0.3, at: [0, 0.1] }, dir: Math.PI / 2, spread: 0.5,
    speed: calm ? [0.6 * H, 1.8 * H] : [0.9 * H, 3.2 * H], drag: 3, gravity: 1.6, wobble: { amp: 0.1, freq: 2.2 },
    size: [0.12 * (1 + 0.4 * fx.look.edge), 0.21 * (1 + 0.4 * fx.look.edge)], aspect: [1.1, 1.7], sizeOver: pix ? keys([0, 0.3], [0.1, 1], [0.8, 1], [1, 0]) : keys([0, 0.3], [0.1, 1], [0.78, 0.95], [1, 0.1]),
    rot: [0, 6.28], spin: calm ? [-0.6, 0.6] : [-2, 2], color: leafPaint, alphaOver: pix ? undefined : fade(0.05, 0.3), glow: 0.6,
  });

  // Blossoms open on the curtain.
  if (fx.p.blossoms >= 1) {
    const bloom = green('blossoms', ['accent', 'core', 'primary'], ['gold', 'gold', hot]);
    fx.sprites({
      name: 'blossoms', sprite: 'flare', at: 0.34, count: fx.p.blossoms * n, emit: 0.2, life: [0.55, 0.75],
      from: { shape: 'box', w: 1.5 * S, h: 0.3, at: [0, 0.1] }, dir: Math.PI / 2, spread: 0.6,
      speed: [0.8 * H, 2.1 * H], drag: 3.2, gravity: 0.5, wobble: { amp: 0.06, freq: 2 }, size: [0.11, 0.19],
      sizeOver: keys([0, 0], [0.25, 1], [0.8, 1], [1, 0]), rot: [-0.4, 0.4], color: bloom, glow: 0.7,
    });
  }

  fx.feel(calm ? { hitstop: 40 } : { shake: 0.4, hitstop: 50 });
  fx.sound('heavy');
  fx.sound('rise', { at: 0.12 });
  fx.sound('sparkle', { at: 0.4, volume: 0.7 });
}

export default defineEffect({
  id: 'nature.nature-magic',
  title: 'Vine burst under flagstones',
  category: 'nature',
  use: 'A druid or a spell makes plants erupt from paved ground: play it on the spot where the pavement breaks, at floor level.',
  find: {
    en: ['vine burst', 'vines', 'flagstones', 'nature magic', 'druid', 'entangle', 'roots', 'plant growth', 'thorns', 'overgrowth', 'leaves'],
    zh: ['藤蔓', '藤蔓爆发', '石板', '自然魔法', '德鲁伊', '植物生长', '缠绕', '树叶'],
  },
  events: ['spell.cast', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  center: [0, 1.2],
  extentMax: 4.8,
  params: {
    vines: { default: 9, min: 3, max: 16, about: 'How many vines run up out of the gaps: few is a handful of stems, many is a thicket. Rounded to a whole number.' },
    leaves: { default: 44, min: 12, max: 90, about: 'How many leaves fly up and hang in the curtain: few leaves leave the vines bare, many make a dense wall.' },
    stones: { default: 6, min: 3, max: 10, about: 'How many slabs of paving heave up and tilt aside. Rounded to a whole number.' },
    lift: { default: 1.3, min: 0.5, max: 2.4, about: 'How high the slabs heave up, in units, before they tilt aside.' },
    spread: { default: 1.5, min: 0.9, max: 2.6, about: 'Half-width of the paving that breaks, in units: how far the cracks run and the vines stand apart.' },
    height: { default: 2.6, min: 1.4, max: 4.4, about: 'How tall the vines grow and how high the leaves reach, in units.' },
    thickness: { default: 0.14, min: 0.07, max: 0.3, about: 'Width of the vine stems at the base, in units: thin runners or thick roots.' },
    curl: { default: 0.6, min: 0, max: 1.1, about: 'How far the vines lean away from the middle and arch over at the tips; 0 for straight stems.' },
    chips: { default: 14, min: 0, max: 40, about: 'How many chips of stone are knocked into the air; 0 for none.' },
    blossoms: { default: 8, min: 0, max: 22, about: 'How many blossoms open on the leaf curtain; 0 for none.' },
  },
  variants: {
    autumn: {
      about: 'Dying-season growth: red and amber leaves on dry vines, with no blossoms.',
      colors: ['#e8761f', '#a8321a', '#ffd25a'], params: { leaves: 60, blossoms: 0, curl: 0.9 },
    },
    thicket: {
      about: 'A choking thicket: many thick vines and a wall of leaves grown tall, with the slabs thrown high.',
      params: { vines: 15, leaves: 85, thickness: 0.24, height: 3.6, lift: 1.9, blossoms: 4 },
    },
    sprout: {
      about: 'A small sprout: a few slabs shifting and slim green shoots, for a seed or a minor spell.',
      scale: 0.6, params: { vines: 4, leaves: 16, stones: 4, chips: 4, blossoms: 3, height: 1.8 },
    },
    spirit: {
      about: 'A moonlit spirit grove: cold blue vines and glowing blossoms, with no stone chips.',
      colors: ['#5fd3ff', '#3a5bff', '#e6f6ff'], params: { blossoms: 22, curl: 1, chips: 0 }, parts: { debris: { speed: 0.6 } },
    },
    thorns: {
      about: 'A thorn bramble: dark red whips that arch over, with almost no leaves.',
      colors: ['#c4243a', '#5a0f2a', '#ff8a5a'], params: { vines: 13, leaves: 14, curl: 1.1, thickness: 0.2, blossoms: 0 },
    },
  },
  source: 'nature-magic/vine-burst-under-flagstones',
  build(fx) {
    burstUp(fx, false);
  },
  reduced(fx) {
    burstUp(fx, true);
  },
});
