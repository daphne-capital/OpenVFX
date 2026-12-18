import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { drumRipple } from '../../shapes/vehicle-drum-ripple.ts';

type Param = 'beats' | 'reach' | 'ringWidth' | 'fade' | 'bend' | 'wake' | 'ahead' | 'crests' | 'ragged' | 'thump' | 'spray' | 'glitter';

/** One bar of drumming. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 2;
/** Half-length and half-width of a hull, in units. */
const HULL = 1;
const BEAM = 0.28;
/** Where the stern wake spreads out from the hull, in radians either side of the boat's line. */
const SPLAY = 0.3;
/** Colours the rings take in turn, so a row of them is more than one colour. */
const TURN: readonly Role[] = ['primary', 'secondary', 'accent'];

/**
 * The drum beat: every beat a ring of ripples leaves the drum at the bow and spreads across the river; the boat
 * ahead drags a V of white water, and where a ring runs into it, its front is held back and swings round it.
 * `calm` is the reduced-motion version: the same rings and wake, still water between them, no spray and no glitter.
 */
function drumBeat(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const R = fx.p.reach;
  // Rings start every interval; each lives a whole bar, so a ring is on the river for `beats` beats.
  const beats = Math.round(fx.p.beats);
  const iv = PERIOD / beats;
  // Half-size of the ring quad: room for the bulge beside the dent, which swings past the rim.
  const Q = R * 1.25;
  const boat = Math.max(2.4, fx.p.ahead * R);
  const stern = boat - HULL;
  // The V of white water behind the boat ahead, as long as asked and never longer than the gap back to the drum.
  const len = Math.max(0.3, Math.min(fx.p.wake, (stern - 0.35) / Math.cos(SPLAY)));
  const reachBack = stern - len * Math.cos(SPLAY);
  const w = fx.p.ringWidth;
  const thump = fx.p.thump;

  // ---- the rings: one layer per beat in the bar, each a ring that spreads for the whole bar
  for (let k = 0; k < beats; k++) {
    fx.shape(drumRipple, {
      name: 'rings', at: k * iv, dur: PERIOD, size: Q, space: 'ground', color: TURN[k % 3] ?? 'primary', color2: 'core', color3: TURN[(k + 1) % 3] ?? 'accent',
      alpha: keys([0, 0], [0.05, 1], [fx.p.fade, 0.9], [1, 0]), glow: 0.8,
      p: {
        radius: ramp(0.04, R / Q, ease.out), width: ramp(w / Q, (w * 0.55) / Q), crests: fx.p.crests, gap: (w * 1.9) / Q,
        bend: fx.p.bend, aim: 0, arc: 0.34, meet: reachBack / Q, ragged: fx.p.ragged,
      },
    });
  }

  // ---- the boats: ours with the drum at its bow, and the one ahead
  fx.shape(disc, {
    name: 'boats', size: [HULL * 1.25, BEAM * 1.25], pos: [-HULL - 0.12, 0], space: 'ground', color: 'secondary', color2: 'accent', alpha: 0.95,
    p: { radius: 0.7, bloom: 0 },
  });
  fx.shape(disc, {
    name: 'boats', size: [HULL * 1.25, BEAM * 1.25], pos: [boat, 0], space: 'ground', color: 'secondary', color2: 'accent', alpha: 0.95,
    p: { radius: 0.7, bloom: 0 },
  });

  // ---- the wake: a V of white water streaming back from the stern of the boat ahead
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'wake', space: 'ground', width: 0.34, color: ['secondary', 'accent', 'core'], alpha: 0.9, glow: 0.7, segments: 14,
      path: (s, u) => {
        const t = (1 - s) * len;
        // Water streaming back: the edge ripples along the arm. One whole wave per bar, so the loop joins up.
        const sway = calm ? 0 : 0.06 * Math.sin(Math.PI * 2 * (u - 1.6 * (1 - s)));
        return [stern - t * Math.cos(SPLAY), side * (BEAM * 0.9 + t * Math.sin(SPLAY) + sway)];
      },
    });
  }

  // ---- the drum: the hide jumps on every beat and a small shock leaves it
  fx.shape(disc, {
    name: 'drum', dur: iv, size: ramp(0.4 + 0.25 * thump, 0.42, ease.outCubic), color: 'accent', color2: 'core', alpha: keys([0, 1], [0.7, 0.95], [1, 0.9]),
    p: { radius: 0.6, bloom: 0.8 },
  });
  fx.shape(ring, {
    name: 'drum', dur: Math.min(0.3, iv), size: ramp(0.6, 1.1 + 0.9 * thump, ease.outCubic), color: 'core', color2: 'primary', alpha: fall(0.25, ease.out), glow: 0.9,
    p: { radius: ramp(0.3, 0.9, ease.outCubic), width: ramp(0.3, 0.05, ease.out) },
  });

  if (!calm) {
    // ---- spray: drops shaken off the hide on every beat
    if (fx.p.spray >= 1) {
      fx.sprites({
        name: 'spray', sprite: 'mote', dur: iv, count: (fx.p.spray / beats + 3) * n, emit: 0.04, life: [0.5 * iv, 0.9 * iv], dir: Math.PI / 2, spread: 1.3,
        speed: [1.6, 4.2], gravity: 11, drag: 0.4, size: [0.06, 0.12], sizeOver: fall(0.5), alphaOver: fall(0.5),
        color: ['core', 'primary', 'accent'], glow: 0.9,
      });
    }
    // ---- glitter: low sun catching the moving water
    if (fx.p.glitter >= 1) {
      fx.sprites({
        name: 'glitter', sprite: 'spark', rate: fx.p.glitter * n, life: [0.33, 0.5], from: { shape: 'disc', r: R * 0.95 },
        size: [0.05, 0.1], aspect: [1, 2], rot: [0, 6.28], sizeOver: bump(0.5), alphaOver: bump(0.5), color: ['core', 'accent', 'primary', 'secondary'], glow: 1,
      });
    }
  }

  fx.light({ name: 'light', dur: iv, color: 'primary', radius: 3 + R * 0.5, intensity: keys([0, 0.9 * thump], [0.4, 0.3], [1, 0.1]) });
  fx.sound('heavy', { loop: true, volume: 0.45 });
}

export default defineEffect({
  id: 'vehicle.dragon-boat-mid-autumn',
  title: 'Drum beat ripples',
  category: 'vehicle',
  kind: 'rings',
  objects: ['boats', 'drum'],
  use: 'A dragon boat race on a river: loop it where the drummer sits at the bow of a boat, and the rings of the beat spread across the water.',
  find: {
    en: ['drum ripples', 'dragon boat', 'drum beat', 'water ripples', 'boat wake', 'river ripples', 'rowing beat', 'race drum'],
    zh: ['龙舟', '鼓点涟漪', '划船鼓点', '水波纹', '船尾波', '端午'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  attack: 0.3,
  extent: 6.4,
  // Reach 9 sends the rings 9 units out, in a quad a quarter larger than that.
  extentMax: 11.4,
  elemental: true,
  params: {
    beats: { default: 2, min: 1, max: 6, about: 'Drum beats in each two-second bar, and so rings on the river at once. Rounded to a whole number.' },
    reach: { default: 5, min: 3, max: 9, about: 'How far a ring spreads before it is gone, in units; also how far apart the beats leave the rings.' },
    ringWidth: { default: 0.34, min: 0.14, max: 0.8, about: 'Width of a ring\'s crest, in units: a thread of water or a broad swell.' },
    fade: { default: 0.5, min: 0.2, max: 0.85, about: 'How far through its spread a ring begins to fade: early is a short-lived ring, late holds it to the edge.' },
    bend: { default: 0.6, min: 0, max: 1, about: 'How far the wake of the boat ahead holds a ring back and bends it round; 0 leaves the rings round.' },
    wake: { default: 1.7, min: 0.5, max: 3.2, about: 'Length of the V of white water behind the boat ahead, in units.' },
    ahead: { default: 0.62, min: 0.45, max: 0.85, about: 'How far up the river the boat ahead is, as a share of the reach.' },
    crests: { default: 2, min: 1, max: 3, about: 'Crests in each ring: 1 is a single line, 3 a ripple with two more behind it.' },
    ragged: { default: 0.5, min: 0, max: 1.2, about: 'How uneven the rings are, as a breeze and the current make them; 0 for perfect circles.' },
    thump: { default: 1, min: 0.4, max: 2, about: 'How hard the drum hits: the jump of the hide, the size of its shock and its light.' },
    spray: { default: 8, min: 0, max: 24, about: 'Drops shaken off the hide in each bar; 0 for none.' },
    glitter: { default: 8, min: 0, max: 24, about: 'Sun glints a second on the water; 0 for none.' },
  },
  variants: {
    sprint: {
      about: 'The final sprint: six beats a bar, a short sharp ripple and a long wake.',
      params: { beats: 6, reach: 4, fade: 0.4, wake: 2.8, thump: 1.4 },
    },
    moonlit: {
      about: 'A moonlit river for the Mid-Autumn night: slow silver rings, a lone drum and glitter on the water.',
      colors: ['#bcd6ff', '#5f7fc4', '#fff3c4', '#ffffff'], params: { beats: 1, reach: 7, glitter: 20, spray: 0, thump: 0.5, ringWidth: 0.5 },
      parts: { boats: { off: true } },
    },
    storm: {
      about: 'Rough water: ragged, thin, crowded rings that the wake tears up, with the spray flying.',
      colors: { primary: '#7aa3a8', secondary: '#2d4f5c', accent: '#d7e5e8', core: '#f2fbff' },
      params: { ragged: 1.2, bend: 1, ringWidth: 0.2, crests: 3, spray: 24, beats: 4 },
    },
    glass: {
      about: 'Calm glass-still water: one clean round ring at a time and no wake bending it.',
      params: { bend: 0, ragged: 0, crests: 1, beats: 1, glitter: 3, spray: 0 }, parts: { wake: { off: true } },
    },
    waterPulse: {
      about: 'Turquoise rings of light pulse outward across the water, leaving glints between the crests.',
      colors: ['#38f4ff', '#429fff', '#6dffdd', '#edffff'], glow: 1.6,
      params: { beats: 3, reach: 5.6, ringWidth: 0.3, crests: 2, fade: 0.58, bend: 0, ragged: 0.78, thump: 1.6, spray: 0, glitter: 16 },
      parts: { boats: { off: true }, wake: { off: true }, drum: { off: true }, glitter: { size: 1.9 } },
    },
  },
  build(fx) {
    drumBeat(fx, false);
  },
  reduced(fx) {
    drumBeat(fx, true);
  },
});
