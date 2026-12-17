import { clamp01, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { chairLeg, floorSheen, fridgeWedge, shelfShadow } from '../../shapes/ambient-fridge.ts';

/** Length of the wedge in its shapes' own units (a share of the box's half-size): the box is sized so this is `reach`. */
const LEN = 1.1;
/** Where the fridge gap sits in the box, in the same units: the wedge starts here, so the box is shifted to put it on the origin. */
const APEX = 0.8;
/** The standing shadow bars sit this many gaps out along the light and up the leg; the ending slides them a few more. */
const REST = 1;
/** Gaps the shadow bars slide on the floor, and climb up the leg, between the door starting to shut and it shut. */
const SLIDE = 3.4;
const CLIMB = 3;
/** The leg's box is this many units wide on each side of its centre line. */
const CHAIR_HALF = 0.6;

export default defineEffect({
  id: 'ambient.everyday',
  title: 'Everyday Life',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['shelves', 'chair'],
  use: 'A fridge door open in a dark kitchen at night: a wedge of light across the floor tiles with the shelves\' shadow bars in it, a chair leg lit beside it. Place it at the fridge gap on the floor; stop() it to swing the door shut.',
  find: {
    en: ['open fridge', 'fridge light', 'midnight snack', 'kitchen at night', 'light across the floor', 'shelf shadows', 'door ajar', 'late night kitchen', 'refrigerator'],
    zh: ['冰箱灯光', '深夜厨房', '半夜觅食', '开门的冰箱', '地板光影', '夜宵'],
  },
  events: ['ambient.dust'],
  timing: 'reactive',
  duration: 3,
  release: 0.8,
  extent: 2.8,
  extentMax: 4.6,
  center: [1.7, 0],
  params: {
    doorAngle: { default: 0.5, min: 0.18, max: 0.9, about: 'How far the door stands open: the wedge of light fans out this many radians to each side of the fridge\'s line. The game can drive it live with handle.set("door", 0..1).' },
    reach: { default: 3.2, min: 1.8, max: 4.6, about: 'How far the light runs across the floor, in units.' },
    shelfSpacing: { default: 0.55, min: 0.3, max: 1.1, about: 'Distance between the shadow bars the shelves leave in the light and on the chair leg, in units.' },
    barWeight: { default: 0.36, min: 0.15, max: 0.6, about: 'How thick each shelf shadow bar is, as a share of the spacing.' },
    floorGloss: { default: 0.5, min: 0.2, max: 1, about: 'How glossy the tiles are: the size and brightness of the streaks of light mirrored in them.' },
    tileSize: { default: 0.62, min: 0.3, max: 1.2, about: 'Width of one floor tile in units, where its joints cut the light.' },
    chairAt: { default: 0.62, min: 0.35, max: 0.9, about: 'Where the chair stands along the light, as a share of its reach.' },
    chairHeight: { default: 1.4, min: 0.8, max: 2.2, about: 'Height of the chair seat above the floor, in units.' },
    openTime: { default: 0.5, min: 0.2, max: 1.4, about: 'Seconds the door takes to swing open when the effect starts.' },
    flicker: { default: 0.35, min: 0, max: 1, about: 'How much the light hums and wavers: 0 holds it perfectly steady, 1 dips it by about a third.' },
    dust: { default: 12, min: 0, max: 36, about: 'Specks of dust drifting up through the light: 0 for none.' },
    spill: { default: 0.9, min: 0.4, max: 1.8, about: 'Radius of the bright bloom at the fridge gap, in units.' },
  },
  variants: {
    freezer: {
      about: 'A cold freezer door: pale blue light in a narrow wedge that wavers, with plenty of frosty dust.',
      colors: ['#a8ecff', '#3f7bff', '#effcff'],
      params: { doorAngle: 0.34, flicker: 0.8, dust: 30, floorGloss: 0.9 },
    },
    pantry: {
      about: 'A small warm cupboard light: amber, a short throw with close-set shelves and a low chair.',
      colors: ['#ffb54a', '#ff6f1e', '#fff0c4'],
      params: { reach: 2.1, shelfSpacing: 0.36, chairHeight: 1, chairAt: 0.7, spill: 0.6 },
    },
    wideOpen: {
      about: 'The door flung wide: a huge, steady wedge across the whole room with wide-spaced shelves.',
      params: { doorAngle: 0.88, reach: 4.4, shelfSpacing: 1, barWeight: 0.5, flicker: 0, floorGloss: 0.3, openTime: 0.25 },
    },
    haunted: {
      about: 'A sickly green glow that stutters, with a slow door and no gloss on the floor.',
      colors: ['#6bff7a', '#0f8f4a', '#d9ffc9'],
      params: { flicker: 1, openTime: 1.3, floorGloss: 0.2, dust: 4 },
      speed: 0.85,
    },
    bare: {
      about: 'Only the wedge of light and its shadow bars: no chair, no gloss streaks, no dust.',
      parts: { chair: { off: true }, sheen: { off: true }, dust: { off: true } },
    },
    fastShadowBars: {
      about: 'Parallel shadow bars sweep quickly across the floor as a fan of light opens.',
      colors: ['#ffe8ad', '#181834', '#fff7db'],
      intensity: 1.4,
      params: { openTime: 0.2, doorAngle: 0.76, reach: 4.4, shelfSpacing: 0.81, barWeight: 0.39, tileSize: 0.69, flicker: 0, spill: 0.42 },
      parts: { chair: { off: true }, sheen: { off: true }, dust: { off: true } },
    },
  },
  source: 'everyday/midnight-snack',
  build(fx) {
    const { doorAngle, reach, shelfSpacing, barWeight, floorGloss, tileSize, chairAt, chairHeight, openTime, flicker, spill } = fx.p;
    const soft = fx.look.edge > 0.2;
    // The floor shapes share one box, a square sized so the wedge's length LEN comes to `reach` units, and shifted
    // along the light so the fridge gap is on the effect's origin.
    const S = reach / LEN;
    const at: [number, number] = [APEX * S, 0];
    const gap = shelfSpacing / S;
    const tile = tileSize / S;
    // The light hums: a slow dip twice a period, closed so it repeats without a seam.
    const lum = (u: number): number => 1 - 0.34 * flicker * 0.5 * (1 - Math.cos(TAU * 2 * u));
    // The door follows the game's live number 0..1 (handle.set('door', n)), 1 when it sets none.
    const door = (): number => Math.max(0, Math.min(1.15, fx.input('door', 1)));
    const standing = (): number => doorAngle * door();
    const swing = (u: number): number => doorAngle * door() * ease.outCubic(u);
    const shut = (u: number): number => 1 - ease.inOut(clamp01(u / 0.85));
    // What is left of the floor light after the door has shut is nothing: it ends well before the release does.
    const gone = keys([0, 1], [0.7, 1], [0.88, 0], [1, 0]);
    const level = soft ? 0.9 : 1;

    // ---- the door swings open: the wedge fans out and the shadow bars slide out along it and settle. The standing
    // layers carry on from where this ends.
    fx.shape(fridgeWedge, {
      name: 'wedge', dur: openTime, loop: false, space: 'ground', pos: at, size: S, color: 'primary', color2: 'core', color3: 'secondary', alpha: level, glow: 0.9,
      p: { open: swing, len: LEN, tile, lum: 1, fall: 0.6, gap, thick: barWeight, cut: 0.7, phase: ramp(REST - 1.5, REST, ease.outCubic) },
      close: { size: gone, p: { open: shut } },
    });
    // ---- the door stands open: the light holds and hums; at stop() the door swings shut, the wedge narrows to nothing
    // and the shadow bars slide on out along it.
    fx.shape(fridgeWedge, {
      name: 'wedge', at: openTime, space: 'ground', pos: at, size: S, color: 'primary', color2: 'core', color3: 'secondary', alpha: level, glow: 0.9,
      p: { open: standing, len: LEN, tile, lum, fall: 0.6, gap, thick: barWeight, cut: 0.7, phase: REST },
      close: { size: gone, p: { open: shut, phase: ramp(1, 1 + SLIDE / REST, ease.in) } },
    });
    fx.shape(shelfShadow, {
      name: 'shelves', dur: openTime, loop: false, space: 'ground', pos: at, size: S, color: 'secondary', alpha: 1, glow: soft ? 0.7 : 0,
      p: { open: swing, len: LEN, gap, thick: barWeight, phase: ramp(REST - 1.5, REST, ease.outCubic), dim: 0.85 },
      close: { size: gone, p: { open: shut } },
    });
    fx.shape(shelfShadow, {
      name: 'shelves', at: openTime, space: 'ground', pos: at, size: S, color: 'secondary', alpha: 1, glow: soft ? 0.7 : 0,
      p: { open: standing, len: LEN, gap, thick: barWeight, phase: REST, dim: 0.85 },
      close: { size: gone, p: { open: shut, phase: ramp(1, 1 + SLIDE / REST, ease.in) } },
    });
    fx.shape(floorSheen, {
      name: 'sheen', at: openTime * 0.6, space: 'ground', pos: at, size: S, color: 'core', color2: 'accent', alpha: level, glow: 0.8,
      p: { open: standing, len: LEN, gloss: floorGloss },
      close: { size: keys([0, 1], [0.4, 1], [0.7, 0], [1, 0]), p: { open: shut } },
    });

    // ---- the chair: its legs are lit from the fridge, and the shelves' shadow bars sit on them. When the door shuts the
    // bars climb the leg and pinch off under the seat, then the chair goes dark.
    const dark = keys([0, 1], [0.6, 1], [0.85, 0], [1, 0]);
    fx.shape(chairLeg, {
      name: 'chair', at: openTime * 0.5, pos: [reach * chairAt, chairHeight / 2], size: [CHAIR_HALF, chairHeight / 2],
      color: 'accent', color2: 'secondary', color3: 'core', alpha: level, glow: 0.35,
      p: { gap: shelfSpacing / (chairHeight / 2), thick: barWeight, phase: REST, half: chairHeight / 2, lum },
      close: { size: dark, alpha: dark, p: { phase: ramp(1, 1 + CLIMB / REST, ease.in) } },
    });
    fx.shape(chairLeg, {
      name: 'chair', dur: openTime * 0.5, loop: false, pos: [reach * chairAt, chairHeight / 2], size: [CHAIR_HALF, chairHeight / 2],
      color: 'accent', color2: 'secondary', color3: 'core', alpha: (u) => level * clamp01(u * 4), glow: 0.35,
      p: { gap: shelfSpacing / (chairHeight / 2), thick: barWeight, phase: REST, half: chairHeight / 2, lum: 1 },
    });

    // ---- the bloom at the fridge gap.
    if (soft) {
      fx.shape(glow, {
        name: 'spill', pos: [0.15, 0], size: [(u) => spill * (0.9 + 0.1 * lum(u)), (u) => spill * 0.8], color: 'primary', color2: 'core',
        alpha: (u) => 0.85 * lum(u), glow: 1, p: { radius: 1, power: 1.4 },
        close: { size: shut, alpha: shut },
      });
    } else {
      fx.shape(disc, {
        name: 'spill', pos: [0.15, 0], size: spill * 0.3, color: 'primary', color2: 'core', alpha: 1, glow: 0,
        p: { radius: 0.8, hole: 0, bloom: 0 },
        close: { size: shut },
      });
    }

    // ---- dust hangs in the beam and drifts up on warm air.
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [0.8, 1.5],
      from: { shape: 'box', w: reach * 0.85, h: Math.max(0.6, 1.6 * reach * Math.sin(doorAngle) * 0.7), at: [reach * 0.5, 0] },
      speed: [0, 0.12], dir: Math.PI / 2, spread: 3, gravity: -0.12, drag: 0.5,
      size: [0.04, 0.075], sizeOver: fall(0.5), alphaOver: keys([0, 0], [0.25, 0.9], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.9,
      close: { size: ramp(1, 0, ease.in) },
    });

    fx.sound('whoosh', { volume: 0.3, pitch: 0.6 });
    fx.sound('hit', { when: 'stop', at: 0.42, volume: 0.3, pitch: 0.55 });
  },
});
