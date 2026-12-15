import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { roofSkyAperture, tavernRafters } from '../../shapes/ambient-room-scale-giant-reveal.ts';

type Params =
  | 'beamCount'
  | 'recedeDepth'
  | 'liftSpeed'
  | 'beamWidth'
  | 'skyGlow'
  | 'trackWeight'
  | 'debris'
  | 'dust';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
const DURATION = 1.35;

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const beams = Math.round(fx.p.beamCount);
  const depth = fx.p.recedeDepth;
  const liftSpd = fx.p.liftSpeed;
  const beamW = fx.p.beamWidth;
  const sky = fx.p.skyGlow;
  const trackW = fx.p.trackWeight;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // How quickly the rafters finish sliding outward (0.35..0.75 of DURATION).
  const recedeEnd = Math.max(0.32, Math.min(0.78, 0.58 / liftSpd));
  const recedeCurve = (u: number): number => (calm ? 0.55 + 0.3 * ease.out(u) : ease.outCubic(Math.min(1, u / recedeEnd)));
  const flatThin = (u: number): number => {
    if (!flat) return 1;
    if (u >= 0.86) return 0;
    if (u <= 0.7) return 1;
    return 1 - ease.in((u - 0.7) / 0.16);
  };
  const flatQuad = (u: number): number => (flat && u >= 0.88 ? 0 : 1);

  // ---- 1. Opening pitched skylight aperture with downward sunbeams (`skyBreak`) ----
  const skyQuad = depth * 1.18;
  fx.shape(roofSkyAperture, {
    name: 'skyBreak', at: 0.04, dur: DURATION * 0.88,
    size: (u) => skyQuad * flatQuad(u),
    color: 'accent', color2: 'primary', color3: 'core', glow: soft ? 0.82 : 0,
    alpha: flat ? 1 : (u) => Math.min(0.95, keys([0, 0], [0.14, 0.92], [0.7, 0.78], [0.96, 0], [1, 0])(u)),
    p: {
      open: recedeCurve,
      rays: Math.min(5, beams + 1),
      glow: sky,
      thin: flatThin,
      scale: 1,
    },
  });

  // ---- 2. Diverging perspective slide-track ribbons trailing behind the receding rafters (`recedeTracks`) ----
  const trackWBase = Math.max(0.068 * trackW * (flat ? Math.sqrt(chunk) : 1), pix ? 0.095 : 0);
  const trackAngles: readonly number[] = [0.62, 2.52, -0.35, 3.49];
  for (let i = 0; i < trackAngles.length; i += 1) {
    const a = trackAngles[i]!;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const innerR = depth * 0.24;
    const outerR = depth * 1.06;
    fx.ribbon({
      name: 'recedeTracks', at: 0.02 + (i % 2) * 0.04, dur: DURATION * 0.74, segments: 12,
      path: (s) => [dx * (innerR + (outerR - innerR) * s), dy * (innerR + (outerR - innerR) * s)],
      head: (u) => (calm ? 0.85 : ease.outCubic(Math.min(1, u / 0.55))),
      tail: (u) => (calm ? 0.15 : ease.in(Math.max(0, (u - 0.25) / 0.65))),
      width: (u) => {
        if (flat) return trackWBase * keys([0, 0], [0.12, 1], [0.68, 0.75], [0.85, 0], [1, 0])(u);
        return trackWBase * keys([0, 0], [0.12, 1.05], [0.75, 0.35], [1, 0])(u);
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.55,
      color: ['accent', 'primary', 'core'],
      alpha: flat ? keys([0, 1], [0.85, 1], [0.87, 0]) : keys([0, 0.9], [0.78, 0.65], [1, 0]),
      glow: soft ? 0.85 : 0,
    });
  }

  // ---- 3. Paired pitched oak tavern rafters sliding upward and outward (`rafters`) ----
  const rafterSize: [number, number] = [depth * 1.28, depth * 1.14];
  const rafterW = Math.max(0.088 * beamW * (flat ? Math.sqrt(chunk) : 1), pix ? 0.115 : 0);
  fx.shape(tavernRafters, {
    name: 'rafters', dur: DURATION * 0.92,
    size: [(u) => rafterSize[0] * flatQuad(u), (u) => rafterSize[1] * flatQuad(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.68 : 0,
    alpha: flat ? 1 : keys([0, 0.42], [0.08, 0.98], [0.72, 0.88], [0.96, 0], [1, 0]),
    p: {
      beams,
      recede: recedeCurve,
      width: flat ? (u) => rafterW * flatThin(u) : rafterW,
      scale: 1,
    },
  });

  // ---- 4. Rising colossal giant reveal wave surging upward through the parted roof (`giantHalo`) ----
  const haloQuad = depth * 0.88;
  const haloPos = (u: number): [number, number] => [0, -0.34 * depth + 0.56 * depth * ease.outCubic(u)];
  if (soft) {
    fx.shape(glow, {
      name: 'giantHalo', at: 0.05, dur: DURATION * 0.64, pos: haloPos, size: haloQuad * 0.82,
      color: 'primary', color2: 'core', glow: 0.95,
      alpha: (u) => Math.min(0.92, 0.65 * sky * keys([0, 0], [0.22, 0.92], [1, 0])(u)),
      p: { power: 1.7 },
    });
    fx.shape(ring, {
      name: 'giantHalo', at: 0.06, dur: DURATION * 0.52, pos: haloPos, size: [haloQuad, haloQuad * 0.52],
      color: 'primary', color2: 'core', glow: 0.9,
      alpha: keys([0, 0], [0.14, 0.85], [0.72, 0.3], [1, 0]),
      p: { radius: ramp(0.24, 0.88, ease.outCubic), width: ramp(0.11, 0.02, ease.out), bloom: 0.85 },
    });
  } else {
    fx.shape(solidRing, {
      name: 'giantHalo', at: 0.06, dur: DURATION * 0.48, pos: haloPos,
      size: [(u) => haloQuad * (u >= 0.88 ? 0 : 1), (u) => haloQuad * 0.52 * (u >= 0.88 ? 0 : 1)],
      color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: ramp(0.26, 0.88, ease.outCubic),
        width: keys([0, 0], [0.12, Math.max(0.11 * Math.sqrt(chunk), pix ? 0.145 : 0)], [0.62, 0.085], [0.86, 0], [1, 0]),
      },
    });
  }
  fx.light({
    name: 'giantHalo', at: 0.04, dur: DURATION * 0.82, pos: [0, 0.15 * depth], color: 'primary', radius: depth * 2.8,
    intensity: (u) => (0.65 + 0.6 * sky) * keys([0, 0.25], [0.24, 1.1], [0.75, 0.5], [1, 0])(u),
  });

  // ---- 5. Roof thatch & oak splinters falling from the parted rafters (`thatchDebris`) ----
  // Real downward gravity drops splinters and straw clumps naturally through the room.
  const debrisCount = Math.round(fx.p.debris * k);
  const debrisSizeOver = pix
    ? keys([0, 0.85], [0.2, 1], [0.72, 0.8], [0.82, 0], [1, 0])
    : flat
      ? keys([0, 0.8], [0.2, 1], [0.74, 0.72], [0.85, 0], [1, 0])
      : fall(0.5);
  fx.sprites({
    name: 'thatchDebris', at: 0.06, sprite: 'shard', count: debrisCount, emit: 0.26,
    life: [0.38, 0.66],
    from: { shape: 'line', from: [-depth * 0.72, depth * 0.52], to: [depth * 0.72, depth * 0.52] },
    dir: DOWN, spread: calm ? 0.45 : 1.1,
    speed: calm ? [0.25, 0.6] : [0.55, 1.35], gravity: 3.2, drag: 1.0,
    size: pix ? [0.065, 0.105] : [0.07, 0.12], aspect: pix ? [1.1, 1.6] : [1.8, 3.2],
    rot: pix ? 0 : [0, 6.283], spin: calm || pix ? 0 : [-6, 6],
    sizeOver: debrisSizeOver, alphaOver: flat ? undefined : fade(0.08, 0.32),
    color: ['secondary', 'primary', 'accent'], glow: soft ? 0.45 : 0,
  });

  // ---- 6. Sunlit tavern dust motes billowing off the sliding beams (`rafterDust`) ----
  // Buoyant negative gravity lifts warm lit dust motes into the opened roof light.
  const dustCount = Math.round(fx.p.dust * k);
  const dustSizeOver = pix
    ? keys([0, 0.55], [0.22, 1], [0.72, 0.78], [0.82, 0], [1, 0])
    : flat
      ? keys([0, 0.45], [0.22, 1], [0.74, 0.72], [0.84, 0], [1, 0])
      : keys([0, 0.35], [0.22, 1], [0.78, 0.9], [1, 0.2]);
  fx.sprites({
    name: 'rafterDust', at: 0.1, sprite: 'mote', count: dustCount, emit: 0.3,
    life: [0.4, 0.68],
    from: { shape: 'box', w: depth * 1.25, h: depth * 0.85 },
    dir: UP, spread: calm ? 0.4 : 1.0,
    speed: calm ? [0.18, 0.42] : [0.35, 0.82], gravity: -1.15, drag: 1.1,
    size: [0.065, 0.115], sizeOver: dustSizeOver, alphaOver: flat ? undefined : fade(0.14, 0.38),
    wobble: calm ? undefined : { amp: 0.09, freq: 1.8 },
    color: ['core', 'accent', 'secondary'], glow: soft ? 0.88 : 0,
  });

  // ---- Audio and colossal scale feel ----
  fx.sound('heavy', { at: 0.04, pitch: 0.62, volume: 0.7 });
  fx.sound('rise', { at: 0.08, pitch: 0.78, volume: 0.65 });
  fx.sound('whoosh', { at: 0.22 / Math.sqrt(liftSpd), pitch: 0.7, volume: 0.5 });

  if (!calm) {
    fx.feel({ at: 0.06, shake: Math.min(0.28, 0.11 * depth), zoom: -0.025 });
  }
}

export default defineEffect({
  id: 'ambient.room-scale-giant-reveal',
  title: 'Room Scale Giant Reveal',
  category: 'ambient',
  use: 'Pitched oak tavern rafters slide upward and outward along perspective tracks as a giant rises through the roof, opening a radiant sky break with falling thatch and dust.',
  find: {
    en: ['giant reveal', 'tavern rafters', 'roof lift', 'room recede', 'perspective pullback', 'oak beams', 'scale shift', 'inn roof'],
    zh: ['巨人现身', '酒馆房梁后退', '屋顶掀开', '透视拉远', '尺度巨变'],
  },
  events: ['spawn', 'level.start', 'break.wood'],
  timing: 'once',
  duration: DURATION,
  extent: 1.95,
  // At max recedeDepth (2.2), rafters quad reaches 2.2 * 1.22 = 2.68 units and falling thatch stays inside 3.2 units.
  extentMax: 3.2,
  elemental: true,
  source: 'room-scale-giant-reveal/tavern-oak-beam-recede',
  params: {
    beamCount: {
      default: 3, min: 2, max: 5,
      about: 'Number of paired pitched oak tavern rafters sliding outward along perspective tracks; rounded to a whole number.',
    },
    recedeDepth: {
      default: 1.4, min: 0.85, max: 2.2,
      about: 'How far outward the oak rafters and tavern walls recede toward the edges of the frame, in units.',
    },
    liftSpeed: {
      default: 1, min: 0.55, max: 1.7,
      about: 'How rapidly the roof rafters part and slide upward as the giant rises through the inn.',
    },
    beamWidth: {
      default: 1, min: 0.55, max: 1.8,
      about: 'Thickness of the heavy oak rafters and wall posts: 0.55 slender joists, 1.8 massive timber trusses.',
    },
    skyGlow: {
      default: 1, min: 0.35, max: 2,
      about: 'Brightness and spread of the skylight aperture and radiating shafts pouring through the opened roof.',
    },
    trackWeight: {
      default: 1, min: 0.4, max: 1.8,
      about: 'Thickness of the diverging perspective motion ribbons trailing behind the receding rafters.',
    },
    debris: {
      default: 16, min: 0, max: 36,
      about: 'Roof thatch clumps and wood splinters dislodged from the parted rafters; 0 for none.',
    },
    dust: {
      default: 18, min: 0, max: 40,
      about: 'Sunlit tavern dust motes shaken loose from the oak beams; 0 for none.',
    },
  },
  variants: {
    hearthAmber: {
      about: 'Lantern-lit oak inn: warm chestnut-amber rafters sliding wide under a golden skylight with swirling dust.',
      colors: ['#f59e0b', '#7c2d12', '#fef3c7'],
      params: { beamCount: 4, beamWidth: 1.35, dust: 30 },
    },
    moonlitRoof: {
      about: 'Midnight giant reveal: cool silver moonlight breaking through five steep indigo rafters with tumbling thatch.',
      colors: ['#93c5fd', '#1e293b', '#e0f2fe'],
      params: { beamCount: 5, skyGlow: 1.6, debris: 26 },
      speed: 0.85,
    },
    cathedralHall: {
      about: 'Colossal grand timber hall: massive rafters receding deep and wide with bold perspective tracks and heavy tremor.',
      params: { recedeDepth: 2.05, beamCount: 4, beamWidth: 1.5, trackWeight: 1.5, skyGlow: 1.7 },
      shake: 1.6,
    },
    quickJolt: {
      about: 'Sudden snappy attic roof pop: two slim joists parting briskly with a compact sky break and light dust.',
      params: { beamCount: 2, recedeDepth: 1.0, liftSpeed: 1.6, beamWidth: 0.7, dust: 6 },
      speed: 1.3,
    },
    bareRafters: {
      about: 'Clean architectural rafter pullback: four receding oak beam pairs and perspective tracks with no debris or dust.',
      params: { debris: 0, dust: 0, beamCount: 4, trackWeight: 1.4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
