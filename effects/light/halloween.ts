import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { lanternBody, lanternLid, lightWedges } from '../../shapes/light-pumpkin.ts';

const DURATION = 1.8;
/** The lantern's own size: the body quad's half-size in units at pumpkinSize 1 (the face and rind are drawn inside it). */
const BODY = 1.15;
/** Where the opening sits in the body's quad, and the lid's half-size next to it (both as shares of that half-size). */
const OPENING = 0.47;
const LID = 0.65;
/** The lantern's foot, as a share of the body's half-size below its centre. */
const FOOT = 0.72;
/** The beams reach this share of their quad's half-size (the shape's `len` is in its own uv). */
const REACH = 0.95;

export default defineEffect({
  id: 'light.halloween',
  title: 'Lid off the lantern',
  category: 'light',
  kind: 'lightcast',
  objects: ['pumpkin', 'lid'],
  use: 'A carved lantern is opened: its lid tips off on a stem hinge and warm light pours from the face across the boards in two wedges. Play it on the lantern, on a chest or a door that opens onto light.',
  find: {
    en: ['halloween', 'pumpkin', 'jack-o-lantern', 'lantern', 'spooky', 'carved pumpkin', 'lid off', 'chest open', 'light spill', 'porch', 'candle glow'],
    zh: ['万圣节', '南瓜灯', '南瓜', '灯笼', '诡异', '开盖', '烛光', '光线', '门廊'],
  },
  events: ['chest.open', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  extentMax: 4.9,
  center: [0, -0.75],
  params: {
    lidAngle: { default: 62, min: 20, max: 110, about: 'How far the lid tips open on its hinge, in degrees.' },
    lidLift: { default: 0.6, min: 0.1, max: 1.2, about: 'How high the lid floats off the lantern, in units.' },
    lightSpill: { default: 2.4, min: 1.2, max: 4.5, about: 'How far the beams reach across the boards, in units.' },
    beamAngle: { default: 70, min: 30, max: 110, about: 'Angle between the two beams, in degrees: narrow is a pair of lamps side by side, wide a fan.' },
    beamSpread: { default: 0.42, min: 0.2, max: 0.8, about: 'Half-width of each beam, in radians: narrow shafts or broad wedges.' },
    flickerRate: { default: 6, min: 0, max: 12, about: 'How fast the candle flame flickers, in beats a second: 0 holds the light steady.' },
    flickerDepth: { default: 0.25, min: 0, max: 0.6, about: 'How deeply the flame flickers, as the share of its light it loses at the dip: 0 holds the light steady.' },
    pumpkinSize: { default: 1, min: 0.6, max: 1.4, about: 'Size of the lantern, as a share of the usual size.' },
    boards: { default: 6, min: 0, max: 12, about: 'Rows of porch boards the beams cross; 0 leaves the light unbroken.' },
    embers: { default: 14, min: 0, max: 36, about: 'Embers and motes that drift up out of the open top; 0 for none.' },
  },
  variants: {
    ghostly: {
      about: 'A cold, haunted lantern: pale green flame and violet shade, a stronger flicker and a slow hover.',
      colors: ['#7dffb0', '#5a3dff', '#d6fff0', '#f4fff9'], params: { flickerDepth: 0.5, flickerRate: 9, lidLift: 1 }, speed: 0.85,
    },
    candle: {
      about: 'A small lantern with a single candle: a tiny pumpkin, short beams and a quick, deep flicker.',
      params: { pumpkinSize: 0.7, lightSpill: 1.8, flickerRate: 10, flickerDepth: 0.5, embers: 6, lidAngle: 45 },
    },
    floodlight: {
      about: 'A blazing lantern: wide, long beams over a steady light, with the lid flung back and a shower of embers.',
      params: { lightSpill: 4.4, beamAngle: 105, beamSpread: 0.7, flickerDepth: 0.05, lidAngle: 105, lidLift: 1.1, embers: 32 },
    },
    chestGlow: {
      about: 'A warm glow brightens over a chest as tiny gold specks drift gently upward.',
      colors: ['#ffa21a', '#9e3904', '#d87306', '#ffdb74'], speed: 0.72, scale: 1.4, glow: 0.8, intensity: 1.5,
      params: { flickerDepth: 0, pumpkinSize: 1.15, lightSpill: 1.4, embers: 24 },
      parts: {
        pumpkin: { off: true }, lid: { off: true }, beams: { off: true },
        glow: { colors: ['#ff910a', '#f96306', '#ff8108', '#ffac16'], stretch: [1.2, 0.72], offset: [0, 0.4] },
        embers: { size: 2, offset: [0, -0.15] },
      },
    },
    smoulder: {
      about: 'A dying ember glow: dark red light, narrow beams without board lines and a lazy flicker.',
      colors: ['#ff4a1c', '#8a0f00', '#ffa244'], params: { beamSpread: 0.25, boards: 0, flickerRate: 3, flickerDepth: 0.45, embers: 24 }, speed: 0.8,
    },
  },
  source: 'halloween/lid-off-the-lantern',
  build(fx) {
    const { lidAngle, lidLift, lightSpill, flickerRate, flickerDepth, pumpkinSize, boards } = fx.p;
    const size = BODY * pumpkinSize;
    const alpha = Math.max(0, (lidAngle * Math.PI) / 180);
    const hinge: Vec2 = [LID * size * 0.62, OPENING * size];
    const rest: Vec2 = [0, OPENING * size + 0.02 * size];
    const phase1 = fx.rand.range(0, TAU);
    const phase2 = fx.rand.range(0, TAU);

    // The unrecoloured lantern is orange rind, a green stem and cream light, as its meaning asks; given colours of its
    // own (the whole play or the part) every part takes the roles those colours are laid on. Over light the theme's
    // `core` is a deep ink colour, so the light there is the gold itself.
    const light: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';
    const own = (part: string, plain: Role, given: Role): Role => (fx.recoloured(part) ? given : plain);

    // ---- the timeline: the lid pops, the eyes catch, the beams pour out, the flame flickers, then it all goes out
    const out = (u: number): number => 1 - ease.in(clamp01((u - 0.78) / 0.21));
    const ignite = (u: number): number => ease.outCubic(clamp01((u - 0.06) / 0.2));
    const flicker = (u: number): number => {
      if (flickerDepth <= 0 || flickerRate <= 0) return 1;
      const t = u * DURATION;
      const w = 0.6 * Math.sin(TAU * flickerRate * t + phase1) + 0.4 * Math.sin(TAU * flickerRate * 1.73 * t + phase2);
      const settle = clamp01((u - 0.2) / 0.15);
      return 1 - flickerDepth * settle * (0.5 - 0.5 * w);
    };
    const lit = (u: number): number => clamp01(ignite(u) * flicker(u) * out(u));
    // Flat styles cannot fade cleanly (a grey ghost in toon, a checker in pixel), so there everything shrinks away solid.
    const flat = fx.look.solid > 0;
    const gone = flat ? keys([0, 1], [0.97, 1], [1, 0]) : (u: number): number => (u < 0.78 ? 1 : 1 - ease.in(clamp01((u - 0.78) / 0.22)));
    const shrink = (u: number): number => (flat ? 1 - ease.in(clamp01((u - 0.78) / 0.21)) : 1);
    const pour = (u: number): number => ease.outCubic(clamp01((u - 0.1) / 0.3));

    // ---- the lantern: a ribbed body whose face and open top shine
    fx.shape(lanternBody, {
      name: 'pumpkin', size: (u) => size * shrink(u), color: own('pumpkin', 'gold', 'primary'), color2: light, color3: own('pumpkin', 'bad', 'secondary'), glow: 0.15,
      alpha: gone, p: { lit },
    });

    // ---- the lid: tips up on its hinge of stem, then floats away
    const lidPos = (u: number): Vec2 => {
      const open = ease.outBack(clamp01(u / 0.22)) * alpha;
      const float = ease.outCubic(clamp01((u - 0.04) / 0.45));
      const dx = rest[0] - hinge[0];
      const dy = rest[1] - hinge[1];
      const c = Math.cos(-open);
      const s = Math.sin(-open);
      return [hinge[0] + dx * c - dy * s - 0.35 * lidLift * float, hinge[1] + dx * s + dy * c + lidLift * float];
    };
    fx.shape(lanternLid, {
      name: 'lid', size: (u) => LID * size * shrink(u), pos: lidPos, rot: (u) => -ease.outBack(clamp01(u / 0.22)) * alpha,
      color: own('lid', 'gold', 'primary'), color2: own('lid', 'good', 'accent'), color3: own('lid', 'bad', 'secondary'), glow: 0.4,
      alpha: gone, p: { shade: 0.2 },
    });

    // ---- the light: a soft pool round the lantern, and two wedges across the boards
    if (fx.look.edge > 0.2) {
      fx.shape(glow, {
        name: 'glow', pos: [0, 0.1 * size], size: 2.4 * size, color: own('glow', 'gold', 'accent'), color2: light, glow: 1,
        alpha: (u) => 0.14 * lit(u), p: { power: 1.7 },
      });
    }
    const W = lightSpill / REACH;
    fx.shape(lightWedges, {
      name: 'beams', space: 'ground', pos: [0, -FOOT * size], size: W,
      color: own('beams', 'gold', 'accent'), color2: light, color3: own('beams', 'bad', 'secondary'), glow: 0.8,
      alpha: gone,
      p: {
        ang: (fx.p.beamAngle * Math.PI) / 180, spread: fx.p.beamSpread, boards,
        len: (u) => REACH * pour(u) * (0.92 + 0.08 * flicker(u)) * (1 - (flat ? 1 : 0.25) * ease.in(clamp01((u - 0.78) / 0.21))),
        lit,
      },
    });

    // ---- embers and motes drifting up out of the open top
    if (fx.p.embers >= 1) {
      fx.sprites({
        name: 'embers', at: 0.12, sprite: 'mote', count: Math.round(fx.p.embers * fx.intensity), emit: 0.8, life: [0.6, 1.1],
        from: { shape: 'line', from: [-0.28 * size, OPENING * size], to: [0.28 * size, OPENING * size] }, dir: Math.PI / 2, spread: 0.7, speed: [0.9, 2.2],
        gravity: -1, drag: 0.8, size: [0.04, 0.09], sizeOver: keys([0, 0.4], [0.15, 1], [0.7, 0.8], [1, 0]),
        alphaOver: fx.look.theme.pixel > 0 ? undefined : keys([0, 0], [0.1, 1], [0.7, 0.8], [1, 0]), wobble: { amp: 0.12, freq: 1.4 },
        color: [light, own('embers', 'gold', 'accent'), own('embers', 'bad', 'secondary')], glow: 1,
      });
    }

    fx.light({ name: 'light', pos: [0, 0.2], color: own('light', 'gold', 'accent'), intensity: (u) => 1.6 * lit(u), radius: 2 + 0.8 * lightSpill });

    fx.sound('whoosh', { volume: 0.4 });
    fx.sound('sparkle', { at: 0.12, volume: 0.5 });
  },
});
