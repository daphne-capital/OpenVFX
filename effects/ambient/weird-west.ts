import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { dustGrip, dustHand } from '../../shapes/ambient-dust-holster.ts';
import { burst, glow } from '../../shapes/basic.ts';

// Seconds the whole thing takes. The hand is gone by about 1.0, the grip is hard by about 1.15 and crumbles back to
// dust from CRUMBLE to the end.
const DURATION = 1.7;
const COLUMN_AT = 0.25;
const COLUMN_DUR = DURATION - COLUMN_AT;
const CRUMBLE = 1.38;
const HAND_DUR = 1.0;
// Where the column stands: the holster is the origin and the hand comes down onto the top of the column.
const COLUMN_POS: [number, number] = [0, 0.4];
const HAND_REST: [number, number] = [0.1, 1.0];

export default defineEffect({
  id: 'ambient.weird-west',
  title: 'Dust holster',
  category: 'ambient',
  kind: 'motes',
  objects: ['hand'],
  use: 'A ghost gunslinger draws: its hand crumbles into dust that hardens into a revolver grip. Play it at the holster, with the hand coming in from the right.',
  find: {
    en: ['dust holster', 'ghost draw', 'revenant draw', 'gunslinger draw', 'weird west', 'quick draw', 'ghost hand', 'dust hand', 'revolver grip', 'undead gunfighter'],
    zh: ['尘埃枪套', '幽灵拔枪', '西部亡灵', '亡灵枪手', '拔枪', '左轮枪柄', '幽灵之手'],
  },
  events: ['attack.warning', 'enemy.alert'],
  source: 'weird-west/dust-holster',
  timing: 'once',
  duration: DURATION,
  extent: 1.9,
  center: [0.45, 1.1],
  // At reach 1.6 and hand size 1.5 the hand starts about (2.0, 1.5) out from its resting place, and its quad is 0.9
  // across; the grip at size 1.5 reaches 1.35 round its centre.
  extentMax: 3.4,
  params: {
    reach: { default: 1, min: 0.5, max: 1.6, about: 'How far away the hand starts, in units: a short flick of the wrist or a long arm reaching in.' },
    handSize: { default: 1, min: 0.7, max: 1.5, about: 'Size of the ghostly hand and its sleeve.' },
    grip: { default: 1, min: 0.7, max: 1.5, about: 'Size of the dust column and of the revolver grip it hardens into.' },
    dust: { default: 28, min: 8, max: 60, about: 'How many motes of dust stream out of the fingers into the column.' },
    harden: { default: 0.85, min: 0.55, max: 1.1, about: 'Seconds after the start when the column sets into the grip: early is a snap, late is a long wait.' },
    spill: { default: 10, min: 0, max: 24, about: 'Puffs of dust kicked up at the foot of the column; 0 for none.' },
    bend: { default: 0.5, min: 0, max: 1, about: 'How far the grip curves back toward its butt: 0 is a straight handle, 1 a deep hook.' },
    swirl: { default: 0.6, min: 0, max: 1, about: 'How much the loose column twists and frays before it sets: 0 is a still, tidy column.' },
  },
  variants: {
    ashen: {
      about: 'Grey ash from a burnt-out town: a thick, drifting cloud and a deeply frayed column.',
      colors: ['#c9ccd1', '#6f7682', '#a59f94', '#f2f3f5'], params: { dust: 52, spill: 20, swirl: 1 },
    },
    brimstone: {
      about: 'A devil\'s draw: red-hot dust, a tall hooked grip and a lantern glow that sets early.',
      colors: ['#ff6a1a', '#b3200d', '#ffb347', '#fff0c8'], params: { grip: 1.3, bend: 1, harden: 0.65 }, sounds: { whoosh: 'charge' },
    },
    quick: {
      about: 'A fast draw: a short reach, little dust and the grip snaps into place in a blink.',
      speed: 1.5, params: { reach: 0.6, dust: 14, harden: 0.6, spill: 4 },
    },
    bare: {
      about: 'No hand, only the dust: the column sets into a grip by itself, for a holster that is already empty.',
      params: { dust: 48, spill: 18 }, parts: { hand: { off: true } },
    },
    bone: {
      about: 'A bone-white skeleton hand, large and slow, with no kicked-up dust.',
      colors: ['#f2ead3', '#c9bfa0', '#8a7f63', '#fffdf2'], params: { handSize: 1.4, reach: 1.4, harden: 1 }, speed: 0.85,
      parts: { spill: { off: true } },
    },
    paleSand: {
      about: 'A hand crumbling into a cascade of pale sand grains with no revolver grip.',
      colors: ['#f2e2c2', '#d9c094', '#b5986a', '#fcf4e3'], glow: 0.15, speed: 0.85, density: 1.4,
      params: { reach: 0.55, handSize: 1.45, grip: 0.85, dust: 60, spill: 24 },
      parts: {
        column: { off: true },
        flash: { off: true },
        glow: { off: true },
        hand: { speed: 0.74, colors: ['#f5e6c8', '#dfc89d', '#b89c70', '#e6d2aa'] },
        dust: { size: 1.2 },
        spill: { size: 1.15 },
      },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const reach = fx.p.reach;
    const gripSize = 0.9 * fx.p.grip;
    const handSize = 0.6 * fx.p.handSize;
    const harden = fx.p.harden;
    const swirl = fx.p.swirl;
    // Column time as a share of its layer: hardening runs from just before `harden` to 0.3 s after it.
    const cu = (t: number): number => (t - COLUMN_AT) / COLUMN_DUR;
    const setStart = cu(harden - 0.05);
    const setEnd = cu(harden + 0.3);
    const crumbleU = cu(CRUMBLE);
    const solidness = keys([0, 0], [setStart, 0], [setEnd, 1], [1, 1]);

    // A soft pale light that gathers round the column; flat themes have no soft light, so they skip it.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', at: 0.2, dur: DURATION - 0.2, pos: [0, COLUMN_POS[1] + 0.1], size: 1.5 * gripSize, color: 'secondary', color2: 'primary', glow: 1,
        alpha: keys([0, 0], [0.25, 0.3], [0.6, 0.45], [0.8, 0.4], [1, 0]), p: { power: 1.8 },
      });
    }
    fx.light({
      name: 'glow', at: 0.2, dur: DURATION - 0.2, pos: [0, 0.7], color: 'primary', radius: 3.5 * gripSize,
      intensity: keys([0, 0], [0.3, 0.6], [0.65, 1], [0.85, 0.8], [1, 0]),
    });

    // The column of dust that hardens into the grip: it rises from nothing, frays, sets, holds, then crumbles.
    fx.shape(dustGrip, {
      name: 'column', at: COLUMN_AT, dur: COLUMN_DUR, pos: COLUMN_POS,
      size: keys([0, 0.15 * gripSize], [0.14, gripSize], [crumbleU, gripSize], [1, 0]),
      color: 'accent', color2: 'core', color3: 'secondary', glow: 0.5,
      alpha: keys([0, 0], [0.08, 1], [crumbleU, 1], [1, 0]),
      p: {
        solid: solidness,
        rag: keys([0, 0.5 * swirl], [setStart, 0.7 * swirl], [setEnd, 0.04], [crumbleU, 0.04], [1, 0.8]),
        swirl: keys([0, swirl], [setEnd, 0.2 * swirl], [1, 0]),
        bend: fx.p.bend,
      },
    });

    // The hand comes in, tilted, settles over the top of the column, sinks into it and crumbles, fingers first.
    const from: [number, number] = [HAND_REST[0] + 1.0 * reach, HAND_REST[1] + 0.8 * reach];
    fx.shape(dustHand, {
      name: 'hand', dur: HAND_DUR,
      pos: (u) => {
        const a = ease.outCubic(Math.min(1, u / 0.5));
        const sink = ease.smooth(Math.max(0, Math.min(1, (u - 0.4) / 0.5)));
        return [from[0] + (HAND_REST[0] - from[0]) * a, from[1] + (HAND_REST[1] - from[1]) * a - 0.3 * sink];
      },
      size: keys([0, 0.7 * handSize], [0.15, handSize], [0.9, handSize], [1, 0]),
      rot: ramp(0.5, 0, ease.outCubic),
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0.4,
      alpha: keys([0, 0], [0.1, 1], [0.92, 1], [1, 0]),
      p: { melt: keys([0, 0], [0.3, 0], [0.95, 1], [1, 1]), rag: 1 },
    });

    // Dust falling off the fingers and streaming into the column, drawn to its middle.
    fx.sprites({
      name: 'dust', sprite: 'mote', at: 0.25, count: fx.p.dust * n, emit: 0.6, life: [0.35, 0.6],
      from: { shape: 'box', w: 0.5, h: 0.5, at: [0.08, 0.7] }, dir: -Math.PI / 2, spread: 2, speed: [0.2, 0.7], drag: 1.5,
      pull: { to: [0, COLUMN_POS[1] - 0.05], over: ramp(0, 1, ease.smooth) },
      size: [0.06, 0.11], sizeOver: keys([0, 0.4], [0.2, 1], [0.75, 0.9], [1, 0]), alphaOver: pix ? undefined : fall(0.6),
      wobble: { amp: 0.08, freq: 2 }, color: ['core', 'core', 'secondary', 'accent'], glow: 0.8,
    });
    // Larger, softer puffs that hang in the column while it is still loose.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: 0.35, count: (fx.look.solid > 0 ? 0.04 : 0.12) * fx.p.dust * n, emit: 0.5, life: [0.4, 0.65],
      from: { shape: 'box', w: 0.35, h: 0.9, at: [0, COLUMN_POS[1]] }, dir: -Math.PI / 2, spread: 0.6, speed: [0.1, 0.4], gravity: 1.2, drag: 1,
      size: [0.07, 0.12], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0.5]), alpha: 0.6, alphaOver: pix ? undefined : fall(0.5), rot: [0, 6.28], spin: [-0.8, 0.8],
      color: ['secondary', 'core', 'accent'], glow: 0.3,
    });
    // As the grip crumbles back into dust it falls away.
    fx.sprites({
      name: 'dust', sprite: 'mote', at: CRUMBLE - 0.02, count: fx.p.dust * 0.4 * n, emit: 0.05, life: [0.2, 0.26],
      from: { shape: 'box', w: 0.4, h: 1.1, at: [-0.05, COLUMN_POS[1] - 0.1] }, speed: [0.3, 1.2], gravity: 3, drag: 1,
      size: [0.04, 0.07], sizeOver: fall(0.3), color: ['accent', 'core', 'secondary'], glow: 0.6,
    });

    // Dust kicked up round the foot of the column as it forms.
    fx.sprites({
      name: 'spill', sprite: 'puff', at: 0.55, count: fx.p.spill * n, emit: 0.5, life: [0.3, 0.5],
      from: { shape: 'box', w: 0.7, h: 0.06, at: [0, COLUMN_POS[1] - 0.5 * gripSize] }, dir: Math.PI / 2, spread: 2.8, speed: [0.5, 1.4], gravity: 2.5, drag: 2,
      size: [0.09, 0.16], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), alpha: 0.7, alphaOver: pix ? undefined : fall(0.5), rot: [0, 6.28], spin: [-1, 1],
      color: ['secondary', 'accent', 'core'], glow: 0.2,
    });

    // The click as the grip sets, just before the hand would close on it.
    fx.shape(burst, {
      name: 'flash', at: harden + 0.28, dur: 0.14, pos: [0, COLUMN_POS[1]], size: ramp(0.5 * gripSize, 0.95 * gripSize, ease.outExpo), rot: fx.rand.angle(),
      color: 'primary', color2: 'core', alpha: fall(0.3), glow: 0.9, p: { spikes: 8, sharp: 1.8, inner: ramp(0.4, 0.15), jitter: 0.4 },
    });

    fx.sound('whoosh', { volume: 0.5 });
    fx.sound('sparkle', { at: 0.45, volume: 0.4, pitch: 0.8 });
    fx.sound('hit', { at: harden + 0.3, volume: 0.6, pitch: 0.8 });
  },
});
