import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { sunflecks, trunkShade } from '../../shapes/nature-sunflecks.ts';

type Params = 'area' | 'spacing' | 'size' | 'slide' | 'sway' | 'flutter' | 'gap' | 'trunk' | 'pinch' | 'shade' | 'motes' | 'leaves';

// Six seconds, a whole number of drawings in the stepped themes. The coins make `sway` whole swings in it.
const PERIOD = 6;
// Seconds the patch takes to close after stop().
const RELEASE = 1;
// The patch is this much taller than wide: a width of 8 units is a floor patch 4.4 units deep.
const DEPTH = 0.55;

/** Both versions share one builder; `calm` is the reduced-motion one: coins hold nearly still and no leaves fall. */
function make(fx: Fx<Params>, calm: boolean): void {
  const half = fx.p.area / 2;
  const deep = half * DEPTH;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // The coins and the trunk shadows read one row of trunks, so they agree where a coin thins.
  const trunks = { gap: fx.p.gap, trunk: fx.p.trunk };
  // The patch closes by its coins and shadows shrinking to nothing, so a flat theme never shows a ghost.
  const shut = { size: keys([0, 1], [0.8, 1], [1, 0]), p: { open: keys([0, 1], [0.7, 0], [1, 0]) } };

  // A wide pool of warm light on the floor, in themes with soft light only.
  if (soft) {
    fx.shape(glow, {
      name: 'pool', space: 'ground', size: [half * 1.1, deep * 1.15], color: 'primary', color2: 'core', glow: 1,
      alpha: 0.22, p: { radius: 1, power: 1.6 }, close: { alpha: ramp(1, 0) },
    });
    fx.light({ name: 'pool', color: 'primary', intensity: 0.5, radius: half * 1.4, close: { alpha: ramp(1, 0) } });
  }
  fx.shape(trunkShade, {
    name: 'trunks', space: 'ground', size: [half * 1.4, deep * 1.4], color: 'dark',
    p: { ...trunks, shade: fx.p.shade, open: 1 }, close: shut,
  });
  const coins = {
    ...trunks, pinch: fx.p.pinch, open: 1, sway: calm ? 1 : Math.round(fx.p.sway),
  };
  const slide = calm ? fx.p.slide * 0.35 : fx.p.slide;
  const flutter = calm ? fx.p.flutter * 0.2 : fx.p.flutter;
  // Small, dimmer coins of light that come through the far leaves, in the gaps between the near ones.
  fx.shape(sunflecks, {
    name: 'flecks', space: 'ground', size: [half * 1.4, deep * 1.4], color: 'core', color2: 'accent', color3: 'secondary', glow: 0.3,
    p: { ...coins, spacing: fx.p.spacing * 0.55, radius: fx.p.size * 0.56, slide: slide * 0.6, flutter, salt: 41 }, close: shut,
  });
  fx.shape(sunflecks, {
    name: 'flecks', space: 'ground', size: [half * 1.4, deep * 1.4], color: 'core', color2: 'primary', color3: 'secondary', glow: 0.45,
    p: { ...coins, spacing: fx.p.spacing, radius: fx.p.size, slide, flutter, salt: 0 }, close: shut,
  });

  // Pollen and dust hanging in the light, drifting up. Longest life is half the period, so the loop closes.
  const motes = fx.p.motes * fx.intensity * (calm ? 0.5 : 1);
  if (motes > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: motes, life: [1.5, 3], from: { shape: 'box', w: fx.p.area * 0.9, h: deep * 1.6 },
      dir: Math.PI / 2, spread: 0.9, speed: [0.05, 0.25], gravity: -0.12, size: [0.045, 0.08],
      sizeOver: pix || flat ? keys([0, 0.3], [0.2, 1], [0.7, 1], [1, 0]) : keys([0, 0.3], [0.2, 1], [1, 0.6]),
      alphaOver: flat ? undefined : fade(0.2, 0.3), color: ['core', 'accent', 'primary'], glow: 0.9,
      wobble: { amp: 0.15, freq: 0.7 }, close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  // A few leaves let go of the high branches and turn down through the light: real gravity, so the game's gravity
  // and wind reach them.
  const leaves = fx.p.leaves * k * (calm ? 0 : 1);
  if (leaves > 0) {
    fx.sprites({
      name: 'leaves', sprite: 'petal', rate: leaves, life: 3, from: { shape: 'box', w: fx.p.area * 0.8, h: 0.4, at: [0, deep * 0.95] },
      dir: -Math.PI / 2, spread: 0.6, speed: [0.2, 0.7], gravity: 1.3, drag: 0.9, rot: [0, 6.28], spin: [-3, 3],
      wobble: { amp: 0.5, freq: 1.3 }, size: [0.09, 0.16], aspect: [1.5, 2.2],
      sizeOver: keys([0, 0.2], [0.15, 1], [0.7, 1], [1, 0]), color: ['accent', 'secondary', 'primary'], glow: 0.2,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  fx.sound('whoosh', { loop: true, volume: 0.2 });
}

export default defineEffect({
  id: 'nature.forests',
  title: 'Sunfleck Dance',
  category: 'nature',
  kind: 'lightcast',
  objects: ['trunks'],
  use: 'Dappled sunlight plays across a forest floor under a moving canopy: play it centred on the patch of ground and stop it when the scene leaves the wood.',
  find: {
    en: ['sunflecks', 'dappled light', 'forest light', 'forest floor', 'canopy light', 'sun through leaves', 'jungle sun', 'woodland', 'sunlight patches'],
    zh: ['林间光斑', '树荫光影', '森林', '斑驳阳光', '树叶透光', '丛林', '林地'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 5.4,
  // At the widest patch, with its leaves and the light pool.
  extentMax: 8,
  source: 'forests/sunfleck-dance',
  params: {
    area: { default: 9, min: 3, max: 14, about: 'Width of the floor patch in units; it is a little over half as deep.' },
    spacing: { default: 1.5, min: 1.2, max: 3, about: 'Distance between coins of light: 1.2 packs them close, 3 leaves a few far apart.' },
    size: { default: 0.5, min: 0.25, max: 0.8, about: 'Size of each coin of light: 0.25 small flecks, 0.8 broad pools.' },
    slide: { default: 0.4, min: 0, max: 0.6, about: 'How far each coin slides to and fro as the leaves move; 0 holds them still.' },
    sway: { default: 2, min: 1, max: 4, about: 'Swings of the canopy in each 6 s loop, rounded to a whole number: 1 is slow and wide, 4 quick.' },
    flutter: { default: 0.35, min: 0, max: 1, about: 'How much each coin shimmers as single leaves flutter; 0 for steady coins.' },
    gap: { default: 5, min: 3, max: 9, about: 'Distance between trunks in units: 3 a crowded wood, 9 a few wide-set trees.' },
    trunk: { default: 0.3, min: 0.12, max: 0.6, about: 'Typical half-width of a trunk shadow in units; the coins thin to a line where they cross one.' },
    pinch: { default: 0.15, min: 0.08, max: 0.6, about: 'Share of its width a coin keeps at the middle of a trunk: 0.08 a hair line, 0.6 barely narrowed.' },
    shade: { default: 0.6, min: 0.2, max: 1, about: 'How dark the trunk shadows are.' },
    motes: { default: 6, min: 0, max: 16, about: 'Specks of pollen drifting up in the light per second; 0 for none.' },
    leaves: { default: 0.7, min: 0, max: 2.5, about: 'Leaves turning down through the light per second; 0 for none.' },
  },
  variants: {
    fenceSunlight: {
      about: 'Slanting bands of golden sunlight fall across the boards when placed over a fence.',
      colors: ['#ffca47', '#efa829', '#ffefac', '#ffc455'], glow: 0.32, speed: 0.65,
      params: { area: 10, spacing: 1.32, size: 0.8, slide: 0.055, sway: 1, flutter: 0.045, gap: 3, trunk: 0.23, pinch: 0.14, shade: 0.6, leaves: 0, motes: 0 },
      parts: { pool: { off: true }, flecks: { stretch: [0.4, 1.53], rotation: -0.82 }, trunks: { stretch: [0.61, 1.22] } },
    },
    sunlitPlanks: {
      about: 'Patches of golden sunlight wobble across the floorboards when placed on a wooden floor.',
      colors: ['#ffe19a', '#d2904c', '#fff8d8', '#ffca76'], glow: 0.18,
      params: { area: 8.4, spacing: 1.68, size: 0.63, slide: 0.59, sway: 3, flutter: 0.38, gap: 3, trunk: 0.12, pinch: 0.52, shade: 0.52, leaves: 0, motes: 0 },
      parts: { flecks: { stretch: [1.08, 0.8], rotation: -0.18 }, trunks: { stretch: [1.08, 0.8], rotation: -0.18 } },
    },
    doorwayLeafShadow: {
      about: 'A small cluster of long leaf shadows sways across a doorway threshold.',
      colors: ['#554f4c', '#615b56', '#39363a', '#484446'], glow: 0, speed: 0.84,
      params: { area: 4.2, spacing: 1.84, size: 0.74, slide: 0.38, sway: 1, flutter: 0.06, gap: 9, trunk: 0.12, pinch: 0.6, leaves: 0, motes: 0 },
      parts: { trunks: { off: true }, pool: { off: true }, flecks: { stretch: [0.7, 1.92], rotation: -0.48 } },
    },
    benchShade: {
      about: 'A patch of dappled leaf shade sways slowly over the surface beneath it.',
      colors: ['#867360', '#99816b', '#655647', '#796c5c'], glow: 0, speed: 0.8,
      params: { area: 6.8, spacing: 1.25, size: 0.4, slide: 0.5, sway: 1, flutter: 0.14, gap: 9, trunk: 0.12, pinch: 0.6, leaves: 0, motes: 0 },
      parts: { trunks: { off: true }, pool: { off: true }, flecks: { stretch: [1.4, 0.65], rotation: 0.12 } },
    },
    blossomLight: {
      about: 'Peach and gold sunlight dapples the ground as pink petals tumble through it.',
      colors: ['#ffcd77', '#ee9945', '#fff4bb', '#ffb997'], speed: 0.85,
      params: { spacing: 1.75, size: 0.4, slide: 0.32, flutter: 0.5, gap: 9, trunk: 0.12, pinch: 0.6, leaves: 2.5, motes: 3 },
      parts: { trunks: { off: true }, leaves: { size: 3.2, colors: ['#ff689c', '#e72d6f', '#fff5ca', '#ff8fbf'] } },
    },
    swayingStripes: {
      about: 'Narrow stripes of pale gold sway across the floor in a gentle breeze.',
      colors: ['#ffda86', '#d79650', '#ffface', '#ffeca5'], speed: 0.8,
      params: { area: 4.5, spacing: 1.85, size: 0.58, slide: 0.48, flutter: 0.1, gap: 9, trunk: 0.12, pinch: 0.6, leaves: 0, motes: 0 },
      parts: { trunks: { off: true }, pool: { off: true }, flecks: { stretch: [2.2, 0.4], rotation: 0.32 } },
    },
    dusk: {
      about: 'Low evening sun: big, slow, amber coins and long trunk shadows.',
      colors: ['#ffa43a', '#7a2d12', '#ffe3a0', '#ff6a2a'], speed: 0.7, params: { size: 0.7, spacing: 2.4, shade: 0.9, trunk: 0.45 },
    },
    jungle: {
      about: 'Dense green jungle: many small flecks, crowded trunks and falling leaves.',
      colors: ['#b6ff6a', '#1f6a2a', '#f4ffc0', '#58d36a'], params: { spacing: 1.3, size: 0.32, gap: 3.4, leaves: 1.8, motes: 12 },
    },
    breezy: {
      about: 'A gusty day: the canopy swings fast and the coins shimmer.',
      params: { sway: 4, slide: 0.55, flutter: 1, leaves: 1.8 },
    },
    still: {
      about: 'Windless noon: steady coins that barely move and no falling leaves.',
      params: { slide: 0.05, sway: 1, flutter: 0, leaves: 0, motes: 3 }, speed: 0.6,
    },
    moonlitMoss: {
      about: 'A small pool of pale moonlight shimmers gently when placed on moss.',
      colors: ['#cee4ff', '#659972', '#ecfcff', '#a0caba'], speed: 0.55, glow: 0.35, intensity: 0.85,
      params: { area: 14, spacing: 1.2, size: 0.59, slide: 0.16, sway: 1, flutter: 0.12, gap: 9, trunk: 0.12, pinch: 0.6, leaves: 0, motes: 0 },
      parts: {
        trunks: { off: true }, pool: { stretch: [0.54, 0.68], rotation: -0.28 },
        flecks: { stretch: [0.36, 0.46], rotation: -0.28, colors: ['#467779', '#214936', '#7297ad', '#3b614a'] },
      },
    },
    moonlit: {
      about: 'Cold moonlight through the leaves: pale blue flecks that drift slowly.',
      colors: ['#a9c8ff', '#1d2f6a', '#eaf2ff', '#6f8cff'], speed: 0.6, glow: 0.8, params: { size: 0.6, shade: 0.8, motes: 9 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
