import { defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { glazedTile } from '../../shapes/ambient-glazed-tile.ts';

/** The tile fills this share of its quad, so the quad's size is the tile's half-size over it. */
const FILL = 0.86;
/** Seconds into the play at which the tap lands: the blade scores the line before it. */
const TAP = 0.42;

export default defineEffect({
  id: 'ambient.north-african',
  title: 'Score and snap a glazed tile',
  category: 'ambient',
  use: 'A craft or workshop beat: a blade scores a glazed square along a ruled line, one tap cracks it, and the halves part with a bright flash. Place it at the tile.',
  find: {
    en: ['tile snap', 'score and snap', 'glazed tile', 'ceramic crack', 'zellige', 'tile cutting', 'craft workshop', 'break in two'],
    zh: ['瓷砖断裂', '划线掰开', '釉面砖', '手工作坊', '裂开'],
  },
  events: ['break.stone', 'ui.confirm'],
  timing: 'once',
  duration: 1.55,
  extent: 3.3,
  // At a half-size of 2 and the halves 2.5 apart each lies out to 4.5, and its chips fly past that.
  extentMax: 6.2,
  params: {
    depth: { default: 1, min: 0.4, max: 2, about: 'How deep the blade scores: the groove is wider and brighter, and the crack throws more chips.' },
    snap: { default: 1, min: 0.7, max: 2, about: 'How fast the crack runs and the halves part; 2 is twice as fast.' },
    glint: { default: 0.35, min: 0.1, max: 1, about: 'Width of the bright flash along the break, in units.' },
    size: { default: 1.1, min: 0.6, max: 2, about: 'Half-width of the tile, in units.' },
    gap: { default: 0.9, min: 0.3, max: 2.5, about: 'How far each half moves away from the break, in units.' },
    turn: { default: 0.22, min: 0, max: 0.8, about: 'How far the halves tip as they part, in radians; 0 for none.' },
    offset: { default: 0, min: -0.5, max: 0.5, about: 'Where the ruled line lies across the tile: 0 in the middle, -0.5 and 0.5 a quarter in from each side.' },
    jag: { default: 0.04, min: 0, max: 0.2, about: 'How ragged the break is, as a share of the tile; 0 is a clean straight snap.' },
    chips: { default: 14, min: 0, max: 40, about: 'How many chips fly from the break; 0 for none.' },
    dust: { default: 10, min: 0, max: 30, about: 'How many motes of glaze dust drift up from the break; 0 for none.' },
  },
  variants: {
    deep: {
      about: 'A deep score and a violent snap: a wide bright seam, a ragged break and a spray of chips.',
      params: { depth: 2, jag: 0.14, chips: 36, glint: 0.7, gap: 1.6, turn: 0.5, snap: 1.5 }, volume: 1.2,
    },
    gentle: {
      about: 'A slow, careful snap: a thin flash, a narrow parting and almost no chips, for a calm craft scene.',
      params: { snap: 0.7, gap: 0.4, glint: 0.15, chips: 2, dust: 4, turn: 0.05, depth: 0.6 }, volume: 0.7,
    },
    gilded: {
      about: 'A gold-glazed tile that parts in a wide, bright flash, for a precious or royal piece.',
      colors: ['#ffc83d', '#a35a00', '#fff2b8'], params: { glint: 0.8, chips: 22, dust: 24 },
    },
    jade: {
      about: 'A green-glazed tile with a thin cool flash and fine dust, as in a water-green mosaic.',
      colors: ['#18b48a', '#0b5d57', '#e8ffe2'], params: { glint: 0.2, dust: 22, size: 0.8, gap: 0.6 },
    },
    shatter: {
      about: 'The break throws its halves far and wide with a big tip, as when a tile is dropped.',
      params: { gap: 2.2, turn: 0.75, jag: 0.18, chips: 40, size: 1.5 }, parts: { dust: { off: true } },
    },
  },
  build(fx) {
    const S = fx.p.size;
    const quad = S / FILL;
    const cutX = fx.p.offset * S;
    const snap = fx.p.snap;
    const cut = 0.1 / snap;
    const whole = TAP + cut;
    const part = 0.7 / snap;
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const pixel = fx.look.theme.pixel > 0;
    const depth = fx.p.depth;
    const top = S * 0.97;

    // The tile is one piece until the crack has run; the halves are drawn from there. Both are `tile`.
    const tileLook = { color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.25 } as const;
    const tileP = (side: number): Record<string, number> => ({ round: 0.08, cut: cutX / quad, side, jag: fx.p.jag * FILL });
    fx.shape(glazedTile, {
      name: 'tile', dur: whole, size: ramp(quad * 0.94, quad, ease.outCubic), ...tileLook,
      p: { ...tileP(0), jag: 0, half: FILL },
    });
    const away = (side: number) => (u: number): Vec2 => [side * fx.p.gap * ease.outExpo(u), 0];
    const tip = (side: number) => (u: number): number => side * fx.p.turn * ease.outCubic(u);
    for (const side of [-1, 1]) {
      fx.shape(glazedTile, {
        name: 'tile', at: whole, dur: part, size: quad, pos: away(side), rot: tip(-side), ...tileLook,
        alpha: fall(0.55, ease.in), p: { ...tileP(side), half: FILL },
      });
    }

    // The score: the blade draws the ruled line down the tile and a spark of light rides its point.
    const scoreDur = TAP - 0.08;
    const line = (a: number, b: number) => (s: number): Vec2 => [cutX, lerp(a, b, s)];
    fx.ribbon({
      name: 'score', at: 0.06, dur: scoreDur + cut + 0.02, path: line(top, -top), head: keys([0, 0], [0.5, 1], [1, 1]),
      tail: 0, width: 0.07 + 0.08 * depth, color: ['accent', 'core'], alpha: 1, glow: 0.6, segments: 12,
    });
    fx.shape(burst, {
      name: 'blade', at: 0.06, dur: scoreDur * 0.55,
      pos: (u) => [cutX, lerp(top, -top, ease.out(u))], size: (u) => (0.42 + 0.2 * Math.sin(u * 20)) * Math.max(0.7, S) * fall(0.85)(u),
      rot: (u) => u * 4, color: 'core', color2: 'accent', glow: 0.9, p: { spikes: 4, sharp: 2.2, inner: 0.2, jitter: 0 },
    });

    // The tap: a small ring where the line is struck, then the crack runs both ways along it.
    if (flat) {
      fx.shape(solidRing, {
        name: 'tap', at: TAP, dur: 0.2, pos: [cutX, 0], size: 0.55 * S + 0.3, color: 'accent', color2: 'core', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.22, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'tap', at: TAP, dur: 0.22, pos: [cutX, 0], size: 0.55 * S + 0.3, color: 'accent', color2: 'core', alpha: fall(0.2), glow: 0.8,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.22, 0.02) },
      });
    }
    const wobble = fx.rand.range(0, 6.28);
    const jagAt = (s: number): number => fx.p.jag * S * Math.sin(s * 29 + wobble) * (0.4 + 0.6 * Math.sin(s * 7 + 1));
    const crack = (dir: number) => (s: number): Vec2 => [cutX + jagAt(s), dir * top * s];
    for (const dir of [1, -1]) {
      fx.ribbon({
        name: 'crack', at: TAP, dur: cut + 0.14, path: crack(dir), head: keys([0, 0], [cut / (cut + 0.14), 1], [1, 1]),
        tail: keys([0, 0], [cut / (cut + 0.14), 0], [1, 1]), width: 0.06 + 0.05 * depth, color: ['accent', 'core'], alpha: 1, glow: 0.9, segments: 18,
      });
    }

    // The flash: as the halves part, a bright seam fills the break and a four-pointed glint opens at its middle.
    const glint = fx.p.glint;
    const beam = (u: number): number => glint * keys([0, 1.2], [0.2, 1], [1, 0])(u);
    fx.ribbon({
      name: 'flash', at: whole, dur: 0.32, path: line(-S * 1.05, S * 1.05), head: 1, tail: 0, taper: () => 1,
      width: beam, color: ['accent', 'core', 'accent'], alpha: fall(0.3), glow: 1, segments: 8,
    });
    fx.shape(burst, {
      name: 'flash', at: whole, dur: 0.24, pos: [cutX, 0], size: ramp(S * 0.45, S * 0.95 + glint * 0.5, ease.outExpo), rot: fx.rand.angle(),
      color: 'core', color2: 'accent', alpha: fall(0.3), glow: 0.9, p: { spikes: 4, sharp: 2.4, inner: ramp(0.3, 0.08), jitter: 0 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'flash', at: whole, dur: 0.3, pos: [cutX, 0], size: ramp(S * 0.7, S * 1.6, ease.outCubic), color: 'accent', color2: 'primary',
        alpha: keys([0, 0.7], [1, 0]), glow: 1, p: { power: 2 },
      });
    }

    // Chips fly off both sides of the break and fall; glaze dust drifts up from it.
    const k = S / 1.1;
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'chips', sprite: 'shard', at: whole, count: fx.p.chips * 0.5 * (0.5 + 0.5 * depth) * fx.intensity, life: [0.35, 0.7],
        from: { shape: 'line', from: [cutX, -S * 0.8], to: [cutX, S * 0.8] }, dir: side > 0 ? 0 : Math.PI, spread: 1.1, speed: [1.5 * k, 4 * k],
        drag: 2.5, gravity: 6, size: [0.06, 0.13], sizeOver: fall(0.4), rot: [0, 6.28], spin: [-8, 8], color: ['primary', 'secondary', 'core', 'accent'], glow: 0.4,
      });
    }
    fx.sprites({
      name: 'dust', sprite: 'mote', at: TAP, count: fx.p.dust * fx.intensity, emit: cut + 0.05, life: [0.4, 0.8],
      from: { shape: 'line', from: [cutX, -S * 0.8], to: [cutX, S * 0.8] }, dir: Math.PI / 2, spread: 2.4, speed: [0.3, 1.2], drag: 1.5, gravity: -0.4,
      size: [0.05, 0.1], sizeOver: pixel ? fall(0.5) : keys([0, 0.6], [0.2, 1], [1, 0]), color: ['secondary', 'primary', 'accent'], glow: 0.6,
    });

    fx.light({ name: 'light', at: whole, dur: 0.35, color: 'accent', intensity: fall(0.2), radius: 3 });
    fx.sound('slash', { at: 0.06, volume: 0.5 });
    fx.sound('hit', { at: TAP, volume: 0.8 });
    fx.sound('sparkle', { at: whole, volume: 0.7 });
    fx.feel({ at: TAP, shake: 0.05 });
    fx.signal('snap', whole);
  },
});
