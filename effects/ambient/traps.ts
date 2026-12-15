import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { flagstone, flagstoneRim } from '../../shapes/ambient-flagstone.ts';

/** Seconds the whole play takes. 1.3 s is a whole number of drawings at 15 fps (toon) and close to one at 12 (pixel). */
const DUR = 1.3;
// Seconds the stone takes to leave once it has settled: it eases out over the last of the play.
const LEAVE_AT = 0.72;

/** 0 to 1 over a span of seconds, eased. */
function span(t: number, from: number, to: number): number {
  return ease.out(Math.min(1, Math.max(0, (t - from) / Math.max(1e-4, to - from))));
}

export default defineEffect({
  id: 'ambient.traps',
  title: 'Sinking tile',
  category: 'ambient',
  use: 'A floor plate registers weight: play it on the flagstone a character steps on, as a trap or puzzle trigger gives way. It is seen from above, one stone wide.',
  find: {
    en: ['sinking tile', 'pressure plate', 'floor trap', 'trap trigger', 'dungeon trap', 'stone plate', 'press plate', 'trap tile', 'weight switch'],
    zh: ['下沉地砖', '压力板', '地板陷阱', '陷阱触发', '地牢陷阱', '石板下陷', '机关踏板'],
  },
  events: ['footstep', 'land'],
  timing: 'once',
  duration: DUR,
  extent: 2,
  // Tile 1.4 units, flare 1.2: the ring spreads to 1.4 * (1 + 1.2) = 3.1 and its glow a little past it; dust and flecks stay close.
  extentMax: 3.7,
  source: 'traps/sinking-tile',
  params: {
    size: { default: 0.9, min: 0.5, max: 1.4, about: 'Half the width of the flagstone, in units; 0.9 is a stone a little wider than a character.' },
    depth: { default: 0.14, min: 0.04, max: 0.3, about: 'How far the stone sinks, as a share of its half-width: 0.04 a hairline, 0.3 a deep step.' },
    pressTime: { default: 0.14, min: 0.05, max: 0.5, about: 'Seconds the stone takes to go down: 0.05 a snap, 0.5 a slow give.' },
    settle: { default: 0.5, min: 0, max: 1, about: 'How far the stone comes back up after the plunge; 0 holds it fully down, 1 lets it rise well back.' },
    flare: { default: 0.45, min: 0.1, max: 1.2, about: 'How far the ring of light spreads past the edge, as a share of the stone\'s half-width.' },
    rimWidth: { default: 1, min: 0.5, max: 2.5, about: 'Thickness of the ring of light on the stone\'s edge: 0.5 a fine thread, 2.5 a broad band.' },
    dust: { default: 10, min: 0, max: 30, about: 'Puffs of dust that leak up from the seams; 0 for none.' },
    flecks: { default: 8, min: 0, max: 24, about: 'Bright flecks thrown off the edge; 0 for none.' },
  },
  variants: {
    brass: {
      about: 'A brass-trimmed plate: warm gold light round the edge of a dark stone, with a lazier ring.',
      colors: ['#d9a441', '#6b4416', '#ffe08a', '#fff2c2'], params: { flare: 0.7, rimWidth: 1.4 },
    },
    mini: {
      about: 'A small pebble-sized plate: a narrow stone with a shallow dip, a little dust and few flecks.',
      params: { size: 0.5, depth: 0.1, dust: 4, flecks: 3, flare: 0.3 }, shake: 0.3,
    },
    slow: {
      about: 'A slow, heavy give: the stone eases down, settles fully and its ring spreads wide and unhurried.',
      speed: 0.7, params: { pressTime: 0.45, settle: 1, flare: 0.9, depth: 0.22, dust: 16 },
    },
    snap: {
      about: 'A violent drop: the stone slams deep and fast, hurling flecks and a thick cloud of dust.',
      colors: ['#ff6a2b', '#7a1d0c', '#ffd27a', '#fff0cf'],
      params: { pressTime: 0.05, depth: 0.3, settle: 0, flecks: 22, dust: 26, rimWidth: 1.8 }, shake: 2,
    },
    glint: {
      about: 'Only the ring of light: no stone, no gap, a wide thin ring marking where the plate is.',
      parts: { stone: { off: true }, gap: { off: true } }, params: { flare: 1, rimWidth: 0.6, dust: 0 },
    },
  },
  build(fx) {
    const T = fx.p.size;
    const n = fx.intensity;
    const depth = fx.p.depth;
    const press = fx.p.pressTime;
    const settle = fx.p.settle;
    const flare = fx.p.flare;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // One quad for every shape, big enough for the ring at its widest spread plus its glow, so all of them share a
    // frame and the stone's edge lines up between layers.
    const Q = T * (1 + flare) * 1.15;
    const H = T / Q;
    const corner = 0.14 * H;

    // How far down the stone is (0 flush, 1 as deep as `depth`), over seconds: it dips a little past the bottom, then
    // lifts back by `settle` of the way.
    const down = (t: number): number => {
      const dip = 1.1 * ease.outCubic(Math.min(1, t / press));
      const rest = 1 - 0.4 * settle;
      return t < press ? dip : dip + (rest - 1.1) * span(t, press, press + 0.4);
    };
    // The stone's half-size in the quad as it sinks: it shrinks a little, as a slab seen from above going away from us.
    const half = (u: number): number => H * (1 - depth * down(u * DUR));
    // Everything leaves at the end: a fade, or in flat themes, by the core thinning and shrinking.
    const leave = (u: number): number => 1 - ease.inOut(Math.min(1, Math.max(0, (u - LEAVE_AT) / (1 - LEAVE_AT))));

    // The dark gap that opens round the stone as it goes down: the band between its old edge and its new one.
    fx.shape(flagstoneRim, {
      name: 'gap', space: 'ground', size: Q, color: 'secondary', color2: 'secondary', alpha: leave, glow: 0,
      p: {
        half: (u) => (H + half(u)) / 2 + 0.005, round: corner * 1.1, bloom: 0, shade: 1,
        width: (u) => Math.max(0, H - half(u) - 0.005) + 0.012 * chunk * span(u * DUR, 0, 0.1),
      },
    });

    // The stone itself: pale from the weight at the middle, lit along its edge. Faint over the scene in soft styles; a
    // flat style has no see-through paint, so there it is solid and shrinks away instead.
    fx.shape(flagstone, {
      name: 'stone', space: 'ground', size: Q, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.2,
      alpha: (u) => (soft ? 0.7 : 1) * leave(u),
      p: { half: half, round: corner, bevel: 0.2, press: (u) => 0.4 * span(u * DUR, 0, press + 0.1) },
    });

    const glimmer = keys([0, 0.4], [press / DUR, 1], [0.35, 0.55], [0.7, 0.35], [1, 0]);
    // The ring of brass light on the stone's edge: it flares as the stone goes down, then fades as it settles.
    fx.shape(flagstoneRim, {
      name: 'rim', space: 'ground', size: Q, color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => leave(u) * (flat ? 1 : glimmer(u)),
      p: {
        half: () => H + 0.01, round: corner * 1.2,
        width: (u) => (0.028 + 0.04 * bump(press / DUR * 1.2)(u)) * fx.p.rimWidth * chunk, bloom: 1, shade: 0,
      },
    });

    // The flare: a second, wider ring that leaves the edge and thins to nothing.
    fx.shape(flagstoneRim, {
      name: 'flare', space: 'ground', dur: 0.7, size: Q, color: 'accent', color2: 'core', glow: 0.9, alpha: fade(0.05, 0.6),
      p: {
        half: ramp(H * 1.02, H * (1 + flare), ease.outCubic), round: ramp(corner, H * (1 + flare) * 0.4, ease.out),
        width: ramp(0.07 * chunk * fx.p.rimWidth, 0.012, ease.out), bloom: 0.8, shade: 0,
      },
    });

    // Dust leaking up out of the seams: it rises and thins. Pixel art draws a fade as a checker, so there it shrinks.
    if (fx.p.dust > 0) {
      fx.sprites({
        name: 'dust', sprite: 'puff', at: press * 0.4, count: fx.p.dust * n, emit: 0.2, life: [0.5, 0.95],
        from: { shape: 'ring', r: T * 1.05 }, speed: [0.3, 1], drag: 2.2, gravity: -0.5,
        size: [0.07, 0.14], sizeOver: pix ? keys([0, 0.4], [0.25, 1], [1, 0]) : bump(0.3), alphaOver: pix ? undefined : fade(0.15, 0.6),
        color: ['secondary', 'primary'], glow: 0,
      });
    }

    // Bright flecks flicked off the edge as it drops; they arc and fall.
    if (fx.p.flecks > 0) {
      fx.sprites({
        name: 'flecks', sprite: 'spark', at: 0.01, count: fx.p.flecks * n, emit: 0.06, life: [0.25, 0.55],
        from: { shape: 'ring', r: T * 1 }, speed: [1.2, 3], drag: 2, gravity: 6,
        size: [0.04, 0.07], aspect: [1.8, 3.4], sizeOver: ramp(1, 0), color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    fx.light({ name: 'light', dur: 0.8, color: 'primary', intensity: keys([0, 0], [0.08, 0.9], [1, 0]), radius: 2.2 * T + 0.6 });
    fx.feel({ shake: 0.05 });
    fx.sound('hit', { pitch: 0.55, volume: 0.8 });
    fx.sound('pop', { at: press + 0.02, pitch: 0.7, volume: 0.5 });
  },
});
