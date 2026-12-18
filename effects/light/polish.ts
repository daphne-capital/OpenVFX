import { bump, clamp01, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { rosetteLight, rosettePaper } from '../../shapes/light-rosette.ts';

type Param = 'folds' | 'bladeSpeed' | 'petalDepth' | 'radius' | 'gape' | 'spread' | 'glare' | 'slant' | 'chips' | 'dust';

/** Length of the whole play, in seconds. */
const D = 2.8;
/** When the blade starts cutting. */
const CUT_AT = 0.1;
/** Seconds the sheet takes to open once the blade is through. */
const OPEN_FOR = 0.55;
/** When the sheet and its light start to leave. */
const LEAVE_AT = 2.1;
/** The paper pattern's radius as a share of its quad's half-size: the rest is room for the light's soft edge. */
const FILL = 0.86;

/**
 * The rosette: a folded sheet is cut from the rim inward by a bright blade, opens into a round sheet full of openings,
 * and the light of a window comes through every opening onto the table as the same stars. `calm` is the
 * reduced-motion version: no blade, no falling chips and no turning, the sheet simply opens and the light settles.
 */
function rosette(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const folds = Math.max(3, Math.round(fx.p.folds));
  const hs = Math.PI / folds;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;

  // The timeline in seconds. A faster blade finishes its cut sooner, and the opening and the light follow it.
  const cutFor = calm ? 0.25 : 0.7 / fx.p.bladeSpeed;
  const openAt = CUT_AT + cutFor + 0.05;
  const lightAt = calm ? CUT_AT : CUT_AT + 0.12;
  const seconds = (u: number): number => u * D;
  const cutProgress = (u: number): number => ease.inOut(clamp01((seconds(u) - CUT_AT) / cutFor));
  const openProgress = (u: number): number => ease.inOut(clamp01((seconds(u) - openAt) / OPEN_FOR));
  const leaving = (u: number): number => clamp01((seconds(u) - LEAVE_AT) / (D - LEAVE_AT));
  // The pattern both layers draw. A calm play is already open, a little at a time.
  const pattern = {
    folds, depth: fx.p.petalDepth, gape: fx.p.gape,
    cut: cutProgress,
    unfold: calm ? ramp(0.4, 1, ease.outCubic) : openProgress,
  };
  const turn = (u: number): number => (calm ? 0 : -0.45 * (1 - ease.outCubic(openProgress(u))));

  // Where the sheet stands above the table, and the patch of light the window throws beside it.
  const paperY = 1.05 * R;
  const paperQuad = R / FILL;
  const patchAt: [number, number] = [fx.p.slant * 0.9 * R, -0.62 * R];
  const patchQuad = (R * fx.p.spread) / FILL;
  const glare = fx.p.glare;

  // ---- the light on the table: soft pool in soft themes, then the star-shaped openings themselves

  if (soft) {
    fx.shape(glow, {
      name: 'glow', pos: patchAt, size: patchQuad * 1.05, color: 'accent', color2: 'core', glow: 1,
      alpha: (u) => Math.min(1, 0.4 * glare) * ease.smooth(clamp01((seconds(u) - lightAt) / 0.5)) * (1 - ease.in(leaving(u))),
      p: { power: 1.8 },
    });
  }
  fx.shape(rosetteLight, {
    name: 'patches', space: 'ground', pos: patchAt, size: patchQuad, rot: turn, color: 'accent', color2: 'core', glow: 0.8,
    alpha: (u) => Math.min(1, 0.9 * glare) * ease.smooth(clamp01((seconds(u) - lightAt) / 0.25)) * (1 - leaving(u)),
    p: { ...pattern, blur: 0.08 },
  });

  // ---- the sheet: a folded wedge, cut, opening into a rosette

  fx.shape(rosettePaper, {
    name: 'paper', pos: [0, paperY], rot: turn, color: 'primary', color2: 'secondary',
    size: (u) => paperQuad * (0.7 + 0.3 * ease.outCubic(clamp01(seconds(u) / 0.15))) * (1 - 0.18 * ease.in(leaving(u))),
    alpha: (u) => Math.min(clamp01(seconds(u) / 0.08), 1 - ease.in(leaving(u))),
    p: pattern,
  });

  // ---- the blade: a bright line that zig-zags in along the wedge, a little ahead of the cut
  if (!calm) {
    const lag = 0.12;
    const route = (s: number): [number, number] => {
      const radius = R * (1 - 0.92 * s);
      const swing = hs * 0.75 * Math.sin(s * Math.PI * 3);
      return [radius * Math.sin(swing), paperY + radius * Math.cos(swing)];
    };
    fx.ribbon({
      name: 'blade', at: CUT_AT, dur: cutFor + lag, path: (s) => route(s),
      head: (u) => ease.inOut(clamp01((u * (cutFor + lag)) / cutFor)),
      tail: (u) => ease.inOut(clamp01((u * (cutFor + lag) - lag) / cutFor)),
      width: ramp(0.1, 0.05), color: ['accent', 'core'], alpha: keys([0, 1], [0.85, 1], [1, 0]), glow: 1,
    });
  }

  // ---- the paper that falls away as it is cut, and dust that turns over in the light

  if (!calm && fx.p.chips >= 1) {
    fx.sprites({
      name: 'chips', sprite: 'shard', at: CUT_AT, count: fx.p.chips * n, emit: cutFor, life: [0.7, 1.1],
      from: { shape: 'box', w: 0.3 * R, h: 0.5 * R, at: [0, paperY + 0.5 * R] }, speed: [0.2 * R, 1 * R], drag: 1.2, gravity: 5 * R,
      size: [0.06, 0.11], sizeOver: keys([0, 0.3], [0.12, 1], [0.7, 1], [1, 0]), rot: [0, 6.28], spin: [-5, 5],
      alphaOver: flat ? undefined : fade(0.05, 0.35), color: ['primary', 'secondary', 'primary'], glow: 0.1,
    });
  }
  if (fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'mote', at: lightAt + 0.15, count: fx.p.dust * n, emit: 0.9, life: [0.8, 1.2],
      from: { shape: 'disc', r: 0.7 * patchQuad * FILL, at: patchAt }, dir: Math.PI / 2, spread: 1.6, speed: [0.05, 0.3], gravity: -0.35 * R, drag: 1,
      size: [0.05, 0.09], sizeOver: bump(0.35), alphaOver: flat ? undefined : fade(0.2, 0.4), color: ['core', 'accent', 'core'], glow: 1,
    });
  }

  fx.light({
    name: 'light', at: lightAt, dur: D - lightAt, pos: [patchAt[0], 0.4], color: 'accent',
    intensity: keys([0, 0], [0.1, 0.9 * Math.min(1.5, glare)], [0.7, 0.8 * Math.min(1.5, glare)], [1, 0]), radius: 3.5 * R * fx.p.spread,
  });

  fx.sound('slash', { at: CUT_AT, volume: calm ? 0.3 : 0.45 });
  fx.sound('sweep', { at: calm ? 0 : openAt, volume: 0.5 });
  fx.sound('sparkle', { at: calm ? 0.1 : openAt + 0.25, volume: 0.5 });
}

export default defineEffect({
  id: 'light.polish',
  title: 'Cut paper rosette',
  category: 'light',
  kind: 'lightcast',
  objects: ['paper', 'blade'],
  use: 'A craft or festival moment: a folded sheet is cut and opens into a lace rosette that throws star-shaped light on the table. Play it at the table or ledge where the light falls.',
  find: {
    en: ['paper cut', 'papercut', 'rosette', 'paper cutting', 'cut paper', 'lace light', 'window light', 'star shadows', 'craft reveal', 'folk art'],
    zh: ['剪纸', '窗花', '纸花', '光影', '镂空', '手工'],
  },
  events: ['chest.open', 'reward.big', 'achievement', 'level.complete'],
  timing: 'once',
  duration: D,
  extent: 2.7,
  center: [0.5, 0.05],
  extentMax: 9,
  source: 'polish/single-fold-rosette',
  params: {
    folds: { default: 8, min: 4, max: 14, about: 'How many times the sheet is folded: the petals of the rosette. Rounded to a whole number.' },
    bladeSpeed: { default: 1, min: 0.6, max: 2, about: 'How fast the blade cuts: 2 is a quick snip, 0.6 a slow careful cut. The sheet opens after it.' },
    petalDepth: { default: 0.35, min: 0.1, max: 0.7, about: 'How deep the cuts bite: shallow nicks at the rim, or long petals and deep notches reaching toward the centre.' },
    radius: { default: 1.2, min: 0.7, max: 2.2, about: 'Radius of the paper sheet in units; 1.2 is a little wider than a character.' },
    gape: { default: 1, min: 0.6, max: 1.3, about: 'Size of the openings: small holes in a mostly solid sheet, or wide ones in lace.' },
    spread: { default: 1.3, min: 1, max: 1.9, about: 'How large the light falls on the table, as a share of the sheet.' },
    glare: { default: 1, min: 0.3, max: 1.6, about: 'How strong the light is: a pale patch to a blazing one.' },
    slant: { default: 0.5, min: -1, max: 1, about: 'Where the light falls: to the left at -1, straight under the sheet at 0, to the right at 1.' },
    chips: { default: 14, min: 0, max: 40, about: 'Chips of paper that fall as the blade cuts; 0 for none.' },
    dust: { default: 10, min: 0, max: 30, about: 'Specks of dust turning over in the light; 0 for none.' },
  },
  variants: {
    wycinanka: {
      about: 'Red folk paper over warm window light, the colours of the classic paper cutting.',
      colors: { primary: '#d3202c', secondary: '#8c0f1d', accent: '#ffd27a', core: '#fff1d0' },
    },
    snowflake: {
      about: 'A six-fold paper snowflake with deep cuts and cold blue light.',
      colors: { primary: '#7cc4ff', secondary: '#2b6cc0', accent: '#2f9bff', core: '#cdeaff' },
      params: { folds: 6, petalDepth: 0.6, gape: 1.15 }, parts: { chips: { off: true } },
    },
    lantern: {
      about: 'A warm lantern: broad gold light, plenty of drifting dust, a wide pool on the table.',
      colors: ['#e0561a', '#ffb23c', '#ffe9a8'], params: { glare: 1.5, spread: 1.7, dust: 28, folds: 10 },
    },
    mini: {
      about: 'A small quick cut, such as a card or a charm: a little rosette with few chips.',
      scale: 0.6, params: { bladeSpeed: 2, chips: 6, dust: 4 },
    },
    careful: {
      about: 'A slow, careful cut, with the light creeping in as each opening is made.',
      params: { bladeSpeed: 0.6, petalDepth: 0.5, folds: 12 }, speed: 0.9,
    },
    cutoutFlash: {
      about: 'A white gold flash shines through a violet paper cutout as the last fold opens.',
      colors: { primary: '#9052df', secondary: '#321059', accent: '#ff921d', core: '#fffdeb' },
      speed: 1.35, glow: 1.4,
      params: { folds: 7, bladeSpeed: 2, gape: 1.2, spread: 1.23, glare: 1.6, slant: 0, chips: 6, dust: 0 },
      parts: {
        glow: { offset: [0, 2], delay: 0.72, speed: 4, size: 1.3 },
        patches: { offset: [0, 2], delay: 0.72, speed: 4 },
        light: { offset: [0, 0.86], delay: 0.72, speed: 4 },
      },
    },
    paperSpotlight: {
      about: 'A warm spotlight picks out the folds of an ivory sheet as it opens.',
      colors: { primary: '#e3d6bb', secondary: '#403452', accent: '#ffba50', core: '#fff3cb' },
      params: { folds: 5, bladeSpeed: 0.6, petalDepth: 0.24, gape: 0.6, slant: 0, spread: 1.2, glare: 1.4, chips: 0, dust: 5 },
      parts: {
        blade: { off: true }, patches: { off: true },
        paper: { offset: [0, -1.1], size: 1.3 },
        glow: { offset: [0.25, 1.6], size: 1.25, speed: 1.15 },
        light: { offset: [0.25, 0.45], speed: 1.15 }, dust: { offset: [0.25, 1.6] },
      },
    },
  },
  build(fx) {
    rosette(fx, false);
  },
  reduced(fx) {
    rosette(fx, true);
  },
});
