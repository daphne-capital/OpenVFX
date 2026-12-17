import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { plasterPatch } from '../../shapes/ambient-plaster.ts';

type Params = 'size' | 'dryingSpeed' | 'patchWidth' | 'patchHeight' | 'joint' | 'rough' | 'sheen' | 'glints' | 'tone' | 'grain';

const DURATION = 4;
// Where the drying starts and how long it takes at dryingSpeed 1 (shares of the play). The wall is gone again by 0.93.
const START = 0.1;
const SPAN = 0.78;
// The joint at its finest, in the shape's own units, at joint 1.
const HAIRLINE = 0.012;
// The patch's centre, as a share of the wall.
const GLINT_Y = 0;

/** Both versions share one builder; `calm` is the reduced-motion one: the sheen holds still, the glints are few. */
function make(fx: Fx<Params>, calm: boolean): void {
  const Q = fx.p.size;
  const flat = fx.look.solid > 0;
  const speed = fx.p.dryingSpeed;
  // 0 wet, 1 dry. Eased out, so the plaster lightens fast at first and slows to its final tone.
  const dry = (u: number): number => ease.out(clamp01(((u - START) * speed) / SPAN));
  // The wall and everything on it grows in and shrinks away at the end, so flat themes show no ghost of it.
  const grow = keys([0, 0], [0.07, 1], [0.92, 1], [1, 0]);
  const quad = (u: number): number => Q * ease.out(grow(u));
  const pw = fx.p.patchWidth;
  const ph = fx.p.patchHeight;
  const base = { pw, ph, rough: fx.p.rough, grain: fx.p.grain, tone: fx.p.tone };
  const constant = (v: number) => (): number => v;
  const asParams = (mode: number, more: Record<string, (u: number) => number>): Record<string, (u: number) => number> => ({
    mode: constant(mode),
    pw: constant(base.pw), ph: constant(base.ph), rough: constant(base.rough), grain: constant(base.grain), tone: constant(base.tone),
    dry,
    ...more,
  });
  const done = { loop: false } as const;

  // ---- The dry wall beside it.
  fx.shape(plasterPatch, { ...done, name: 'wall', dur: DURATION, size: quad, color: 'primary', color3: 'accent', glow: 0.2, p: asParams(0, {}) });
  // ---- The day's patch: dark and wet, lightening from its edges to its final pale tone.
  fx.shape(plasterPatch, { ...done, name: 'patch', dur: DURATION, size: quad, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.3, p: asParams(1, {}) });
  // ---- The glisten: a band of light that crosses the wet patch, passes times, thinning as it dries.
  const passes = Math.round(fx.p.sheen);
  if (passes > 0) {
    fx.shape(plasterPatch, {
      ...done, name: 'sheen', dur: DURATION, size: quad, color: 'core', color2: 'core', color3: 'core', glow: 0.8,
      p: asParams(2, {
        gloss: () => 1,
        pos: (u) => (calm ? 0.4 : clamp01(((u - START) * passes) / 0.7 % 1)),
      }),
    });
  }
  // ---- The joint: a thick dark band round the wet patch that draws in to a hairline.
  const hair = HAIRLINE * fx.p.joint * (flat ? fx.look.chunk * 0.7 : 1);
  fx.shape(plasterPatch, {
    ...done, name: 'seam', dur: DURATION, size: quad, color: 'accent', color2: 'secondary', glow: 0.1,
    p: asParams(3, { joint: (u) => 0.1 * (1 - dry(u)) + hair * 2 }),
  });

  // ---- Sparkles caught on the wet plaster, while it is wet.
  fx.sprites({
    ...done, name: 'glints', sprite: 'spark', count: fx.p.glints * fx.intensity, emit: DURATION * 0.55, at: DURATION * START, life: [0.25, 0.55],
    from: { shape: 'box', w: 1.7 * pw * Q, h: 1.7 * ph * Q, at: [0, GLINT_Y * Q] }, speed: 0, size: [0.05, 0.1], aspect: [1, 1.6],
    sizeOver: keys([0, 0], [0.3, 1], [1, 0]), spin: calm ? 0 : [-2, 2], rot: [0, 1], color: ['core', 'accent'], glow: 1,
  });
  fx.sound('sweep', { volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.renaissance',
  title: 'Drying plaster patch',
  category: 'ambient',
  kind: 'creep',
  objects: ['wall'],
  use: 'A fresco wall repaired in a day: a dark, glistening patch of fresh plaster that lightens to the colour of the wall as the scene passes, its joint shrinking to a hairline. Centre it on the patch of wall.',
  find: {
    en: ['wet plaster', 'fresco', 'drying plaster', 'plaster patch', 'wall repair', 'renaissance', 'venice', 'giornata', 'wall', 'time passing', 'drying paint'],
    zh: ['湿灰泥', '壁画', '灰泥修补', '文艺复兴', '威尼斯', '墙面', '干燥', '时间流逝'],
  },
  events: ['level.complete', 'checkpoint'],
  source: 'renaissance/days-patch-seam',
  timing: 'once',
  duration: DURATION,
  extent: 1.8,
  extentMax: 2.9,
  params: {
    size: { default: 1.6, min: 1, max: 2.6, about: 'Half the width of the piece of wall, in units, almost; 1.6 is a wall about 3 units wide.' },
    dryingSpeed: { default: 1, min: 0.9, max: 2.5, about: 'How fast the plaster dries: 2.5 is over in a moment and holds its final tone, 0.9 dries slowly up to the end.' },
    patchWidth: { default: 0.5, min: 0.3, max: 0.75, about: 'Width of the patch of fresh plaster, as a share of the wall.' },
    patchHeight: { default: 0.42, min: 0.25, max: 0.7, about: 'Height of the patch of fresh plaster, as a share of the wall.' },
    joint: { default: 1, min: 0.4, max: 3, about: 'How sharp the joint between the two days stays when the plaster is dry: 0.4 is a faint line, 3 a bold one.' },
    rough: { default: 0.5, min: 0, max: 1.2, about: 'How uneven the patch\'s edge is; 0 gives straight edges.' },
    sheen: { default: 2, min: 0, max: 4, about: 'Times a band of light glistens across the wet plaster; 0 for none. Rounded to a whole number.' },
    glints: { default: 12, min: 0, max: 30, about: 'Sparkles caught on the wet plaster; 0 for none.' },
    tone: { default: 0.5, min: 0, max: 1, about: 'How much darker the dried patch stays than the old wall; 0 makes the two match exactly.' },
    grain: { default: 1, min: 0, max: 2, about: 'Strength of the grain and trowel strokes in the plaster; 0 for smooth plaster.' },
  },
  variants: {
    terracotta: {
      about: 'Warm red-brown plaster of a Venetian palace wall, drying slowly with a bold joint.',
      colors: ['#d98a5b', '#8c3b24', '#ffd9a0', '#fff0cf'], params: { dryingSpeed: 0.9, joint: 2, tone: 0.8 },
    },
    marble: {
      about: 'Cool, near-white lime plaster that dries fast to a seamless pale wall with a glassy, many-pass sheen.',
      colors: ['#e8e4dc', '#9aa5b5', '#8fb8d8', '#ffffff'], params: { dryingSpeed: 2, joint: 0.4, tone: 0.1, sheen: 4, grain: 0.4 },
    },
    mini: {
      about: 'A small patch on a small piece of wall, for a minor repair far from the camera.',
      params: { size: 1, patchWidth: 0.4, patchHeight: 0.35, glints: 5 }, volume: 0.6,
    },
    plain: {
      about: 'A matt plaster patch with no sheen and no sparkles, for a calm scene that should not shine.',
      params: { glints: 0, sheen: 0, grain: 1.5 }, parts: { glints: { off: true }, sheen: { off: true } }, volume: 0.4,
    },
    dryingSoil: {
      about: 'A dark patch of wet soil lightens from its ragged edges until it blends into the dusty earth.',
      colors: ['#bf9059', '#452b1c', '#825630', '#ffdda1'], glow: 0, volume: 0.25,
      params: { dryingSpeed: 0.9, patchWidth: 0.64, patchHeight: 0.45, rough: 1.2, grain: 2, tone: 0, glints: 0, sheen: 0 },
      parts: { seam: { off: true }, patch: { rotation: 0.37 } },
    },
    adhesiveSeam: {
      about: 'A narrow bead of wet adhesive loses its shine and sets to a pale ivory seam.',
      colors: ['#fff2c9', '#a66b2c', '#a57540', '#ffffff'], stretch: [1, 0.32], glow: 0.12, volume: 0.35,
      params: { patchWidth: 0.75, patchHeight: 0.25, rough: 0.23, grain: 0.1, joint: 0.55, tone: 0.12, glints: 0, sheen: 2 },
      parts: { wall: { off: true } },
    },
    roadPaint: {
      about: 'Yellow road paint fills in a worn patch of dark asphalt across a lane marking.',
      colors: ['#ffcc32', '#393a3b', '#e6a426', '#fff9ce'], stretch: [1, 0.22], glow: 0, volume: 0.5,
      params: { patchWidth: 0.45, patchHeight: 0.66, rough: 1.1, grain: 1.8, tone: 0, glints: 0, sheen: 0, dryingSpeed: 0.95 },
      parts: { seam: { off: true } },
    },
    dryingSand: {
      about: 'Dark waterlogged sand dries from its ragged edges inward to a pale, gritty dry bed.',
      colors: ['#f2e4c4', '#362c22', '#dcc99e', '#fff9e8'], stretch: [1.3, 0.72], glow: 0.1, volume: 0.2,
      params: { dryingSpeed: 0.9, patchWidth: 0.7, patchHeight: 0.56, rough: 1.2, grain: 2, tone: 0, sheen: 0, glints: 12 },
      parts: {
        seam: { off: true },
        sheen: { off: true },
        glints: { size: 0.6, opacity: 0.65, glow: 0.45 },
      },
    },
    dryingRock: {
      about: 'A dark wet patch on grainy grey rock dries unevenly from the edges as its glints fade.',
      colors: ['#979994', '#24313a', '#565d5f', '#e4f6ff'], glow: 0, volume: 0.18,
      params: { dryingSpeed: 0.9, patchWidth: 0.52, patchHeight: 0.25, rough: 1.2, grain: 2, tone: 0, sheen: 0, glints: 18 },
      parts: {
        seam: { off: true },
        patch: { rotation: 0.52, size: 1.35 },
        sheen: { off: true },
        glints: { rotation: 0.52, size: 0.68, opacity: 0.78 },
      },
    },
    dryingStreet: {
      about: 'Dark rain-soaked asphalt dries from its ragged edges into pale grey pavement with fading wet glints.',
      colors: ['#858b94', '#1b2028', '#525963', '#eaf3ff'], stretch: [1.3, 0.64], glow: 0.12, volume: 0.22,
      params: { size: 1.5, dryingSpeed: 0.9, patchWidth: 0.68, patchHeight: 0.52, rough: 1.2, grain: 2, tone: 0.18, sheen: 0, glints: 16 },
      parts: {
        seam: { off: true },
        sheen: { off: true },
        patch: { rotation: 0.16 },
        glints: { size: 0.55, opacity: 0.72, glow: 0.45 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
