import { bump, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { bladeCut } from '../../shapes/blade-cut.ts';

type Params = 'cutLength' | 'cutAngle' | 'sparkCount' | 'cutWidth' | 'splitGap' | 'droplets' | 'sparkSpeed' | 'flashSize';

// Total clip length: the blade cut finishes splitting and fading by 0.25 s; sparks and droplets clear cleanly by 0.35 s.
const DURATION = 0.36;
const CUT_DUR = 0.25;

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const len = fx.p.cutLength * k;
  const ang = fx.p.cutAngle;
  const cw = fx.p.cutWidth;
  const gapScale = fx.p.splitGap;
  const speedTop = fx.p.sparkSpeed;
  const flashR = fx.p.flashSize * k;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;

  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  // Line segment along the cut where sparks, droplets and edge glints originate.
  const halfLine = len * 0.44;
  const cutLine = {
    shape: 'line' as const,
    from: [-ca * halfLine, -sa * halfLine] as const,
    to: [ca * halfLine, sa * halfLine] as const,
  };

  // Quad framing the blade cut: elongated along the cut with room for the split cleft and glow halo.
  const quadW = len * 0.6;
  const quadH = Math.max(0.42, Math.min(len * 0.5, (0.4 + 0.19 * gapScale + 0.08 * cw) * k));
  const quadAspect = quadW / Math.max(0.1, quadH);
  // Base line width in uv.y (scales gently with theme chunkiness so flat/pixel themes stay crisp).
  const baseEdgeW = Math.min(0.22, (0.068 + 0.02 * Math.max(0, chunk - 1)) * cw);
  const maxGap = Math.min(0.58, 0.31 * gapScale);

  // ---- 1. Centre contact flash: crisp cross glint aligned exactly to the blade's cutAngle (no off-axis burst).
  const flashDur = calm ? 0.11 : 0.095;
  fx.sprites({
    name: 'flash', sprite: 'star', count: 1, life: flashDur, from: { shape: 'point' }, speed: 0,
    rot: ang, size: flashR * 0.52, aspect: 1.55,
    sizeOver: keys([0, 0.55], [0.22, 1], [0.68, 0.72], [1, 0]),
    alphaOver: keys([0, 1], [0.7, 1], [1, 0]),
    color: ['core', 'primary'], glow: 1,
  });
  if (soft) {
    fx.shape(glow, {
      name: 'flash', dur: 0.11, rot: ang,
      size: [flashR * 1.1, flashR * 0.52], color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0.88], [0.3, 0.72], [1, 0]), p: { power: 2.1 },
    });
  }

  // ---- 2. The blade cut itself:
  //   0.00..0.04 s (u 0..0.16): razor-thin bright line zips across the contact point
  //   0.04..0.06 s (u 0.16..0.24): holds crisp for a frame
  //   0.06..0.25 s (u 0.24..1.0): widens and snaps open from the middle, retracting into two short glowing edges that shrink to 0
  const drawCurve = (u: number): number => (u < 0.16 ? ease.outCubic(u / 0.16) : 1);
  const splitCurve = (u: number): number => (u < 0.24 ? 0 : ease.outQuint((u - 0.24) / 0.76));
  const retractCurve = (u: number): number => (u < 0.28 ? 1 : 1 - (calm ? 0.34 : 0.48) * ease.inOut((u - 0.28) / 0.72));
  const edgeWCurve = (u: number): number => {
    if (u < 0.16) return baseEdgeW * (0.62 + 0.38 * (u / 0.16));
    if (u < 0.24) return baseEdgeW;
    if (u < 0.38) return baseEdgeW * (1 + 0.3 * ease.out((u - 0.24) / 0.14));
    const t = Math.min(1, (u - 0.38) / 0.58);
    return baseEdgeW * 1.3 * (1 - ease.in(t));
  };
  fx.shape(bladeCut, {
    name: 'cut', dur: CUT_DUR, rot: ang, size: [quadW, quadH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.95,
    // Keep alpha solid through the shrink so flat themes never leave a grey smudge or pixel checker.
    alpha: keys([0, 1], [0.84, 1], [0.96, 0]),
    p: {
      draw: drawCurve,
      retract: retractCurve,
      split: splitCurve,
      gap: maxGap,
      edgeW: edgeWCurve,
      bloom: soft ? 1 : 0,
      aspect: quadAspect,
    },
  });

  // ---- 3. Tight spray of sparks leaving along the cut line (forward and back along the blade, not round).
  const sparks = fx.p.sparkCount * fx.intensity;
  const sparkSpeed = calm ? speedTop * 0.55 : speedTop;
  if (sparks > 0) {
    const fwd = Math.max(1, Math.round(sparks * 0.7));
    const back = Math.max(0, Math.round(sparks * 0.3));
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.015, emit: 0.035, count: fwd, life: [0.14, 0.29],
      from: cutLine, dir: ang, spread: 0.24, speed: [sparkSpeed * 0.52, sparkSpeed], drag: 4.4, gravity: 5.5,
      size: [0.048, 0.082], aspect: [2.8, 5.2], sizeOver: keys([0, 1], [0.55, 0.85], [1, 0]),
      alphaOver: fall(0.72), color: ['core', 'primary', 'secondary'], glow: 1,
    });
    if (back > 0) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: 0.02, emit: 0.035, count: back, life: [0.13, 0.26],
        from: cutLine, dir: ang + Math.PI, spread: 0.22, speed: [sparkSpeed * 0.38, sparkSpeed * 0.76], drag: 4.8, gravity: 5.5,
        size: [0.042, 0.072], aspect: [2.4, 4.4], sizeOver: keys([0, 1], [0.55, 0.85], [1, 0]),
        alphaOver: fall(0.72), color: ['primary', 'secondary'], glow: 0.95,
      });
    }
  }

  // ---- 4. Tight spray of droplets/chips flung along the cut line, arcing downward under real gravity.
  const dropCount = fx.p.droplets * fx.intensity;
  const dropSpeed = (calm ? 0.55 : 1) * speedTop * 0.76;
  if (dropCount > 0) {
    fx.sprites({
      name: 'droplets', sprite: 'drop', at: 0.025, emit: 0.045, count: dropCount, life: [0.16, 0.29],
      from: cutLine, dir: ang, spread: 0.3, speed: [dropSpeed * 0.45, dropSpeed], drag: 2.6, gravity: 11,
      size: [0.058, 0.095], aspect: [1.35, 2.1], rot: 'velocity',
      sizeOver: keys([0, 0.72], [0.15, 1], [0.7, 0.85], [1, 0]),
      alphaOver: fall(0.76), color: ['primary', 'secondary'], glow: soft ? 0.65 : 0.1,
    });
  }

  // ---- 5. Tiny glowing edge motes peeling off the two splitting lips once the cut parts open.
  const edgeCount = Math.max(4, Math.round((4 + fx.p.sparkCount * 0.32) * fx.intensity));
  const nx = -sa;
  const ny = ca;
  const peelOut = (p: Particle): void => {
    const side = p.i % 2 === 0 ? 1 : -1;
    const push = side * (0.16 + 0.16 * gapScale) * ease.outCubic(p.u);
    p.x += nx * push;
    p.y += ny * push;
  };
  fx.sprites({
    name: 'edges', sprite: 'mote', at: 0.085, emit: 0.04, count: edgeCount, life: [0.12, 0.2],
    from: { shape: 'line', from: [-ca * halfLine * 0.62, -sa * halfLine * 0.62], to: [ca * halfLine * 0.62, sa * halfLine * 0.62] },
    dir: ang, spread: 0.45, speed: [0.4, 1.3], drag: 4, gravity: 1.5,
    size: [0.045, 0.072], sizeOver: bump(0.25), alphaOver: fall(0.7), color: ['core', 'primary', 'secondary'], glow: 0.9,
    each: peelOut,
  });

  // ---- 6. Light, camera feel and sound.
  fx.light({ name: 'light', dur: 0.2, color: 'primary', intensity: keys([0, 1.5], [0.25, 1.2], [1, 0]), radius: Math.max(2.4, len * 1.3) });
  fx.feel({ shake: 0.14, hitstop: 42, zoom: 0.025 });
  fx.sound('slash', { volume: 0.85, pitch: 1.25 });
  fx.sound('hit', { at: 0.02, volume: 0.72, pitch: 1.15 });
}

export default defineEffect({
  id: 'impact.blade-hit',
  title: 'Blade hit',
  category: 'impact',
  kind: 'spray',
  objects: [],
  use: 'A sword, axe or claw cuts into a target: place it on the contact point and match cutAngle (or rotation) to the blade.',
  find: {
    en: ['blade hit', 'sword hit', 'cut', 'slice', 'slash hit', 'claw mark', 'gash', 'melee cut', 'cleave'],
    zh: ['刀光命中', '斩击受击', '劈砍命中', '切口', '剑伤', '利刃命中'],
  },
  events: ['hit.light', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  // At cutLength 4.5, sparkSpeed 16 and flashSize 1.6, the cut and spray reach about 4.6 units.
  extentMax: 4.8,
  elemental: true,
  params: {
    cutLength: { default: 2.4, min: 1.1, max: 4.5, about: 'Total length of the cut line across the target, in units; 2.4 reaches cleanly past a character.' },
    cutAngle: { default: 0.48, min: -1.57, max: 1.57, about: 'Angle of the blade cut in radians: 0 is horizontal, 0.48 diagonal, 1.57 vertical.' },
    sparkCount: { default: 14, min: 0, max: 36, about: 'Number of bright sparks sprayed tightly along the cut line; 0 for none.' },
    cutWidth: { default: 1, min: 0.45, max: 2.2, about: 'Thickness of the blade line and its splitting edges: 0.45 is a fine katana, 2.2 a heavy cleaver.' },
    splitGap: { default: 1, min: 0.25, max: 2.2, about: 'How wide the cut splits open from the middle before the two glowing edges fade.' },
    droplets: { default: 10, min: 0, max: 28, about: 'Number of droplets and chips sprayed along the cut line; 0 leaves sparks only.' },
    sparkSpeed: { default: 10.5, min: 4, max: 16, about: 'Top speed of the sparks and droplets along the cut line, in units per second.' },
    flashSize: { default: 0.85, min: 0.3, max: 1.6, about: 'Size of the centre contact flash in units.' },
  },
  variants: {
    katana: {
      about: 'A razor-thin iaido cut: a long, hair-fine steel-white line slicing fast at a steep angle with needle sparks.',
      colors: ['#dff4ff', '#6aaeff', '#ffffff'], speed: 1.25,
      params: { cutLength: 3.6, cutAngle: 0.72, cutWidth: 0.52, splitGap: 0.65, sparkCount: 18, droplets: 4, sparkSpeed: 13 },
    },
    cleave: {
      about: 'A heavy axe cleave: a thick fiery gash splitting wide open with heavy droplets and strong camera shake.',
      colors: ['#ff6b2b', '#a81c0e', '#ffe066'], shake: 2.2, hitstop: 1.5,
      params: { cutLength: 3.2, cutAngle: -0.62, cutWidth: 1.95, splitGap: 1.9, sparkCount: 24, droplets: 22, flashSize: 1.35 },
    },
    claw: {
      about: 'A savage crimson rend: a short, steep scarlet cut flinging heavy droplets with no lingering edge motes.',
      colors: ['#ff2e4c', '#8a0822', '#ff99aa'],
      params: { cutLength: 1.8, cutAngle: -0.95, cutWidth: 1.35, splitGap: 1.4, sparkCount: 6, droplets: 24, flashSize: 0.55 },
      parts: { edges: { off: true } },
    },
    dagger: {
      about: 'A quick dagger nick: a short, fast near-horizontal jade-steel cut with a sharp glint and a tight flick of sparks.',
      colors: ['#14b8a6', '#0f4c5c', '#e6fffb'], speed: 1.2,
      params: { cutLength: 1.85, cutAngle: 0.12, cutWidth: 0.95, splitGap: 0.85, sparkCount: 14, droplets: 6, sparkSpeed: 7.5, flashSize: 0.82 },
    },
    gloveFlash: {
      about: 'A sharp white glint flashes across the knuckles as a glove makes contact.',
      colors: ['#f4faff', '#bdd8f5', '#ffffff', '#ffffff'], glow: 0.35, shake: 0, hitstop: 0,
      params: { cutAngle: -0.24, flashSize: 1.38, sparkCount: 0, droplets: 0 },
      parts: { flash: { speed: 0.6, size: 1.25 }, cut: { off: true }, edges: { off: true }, light: { off: true } },
    },
    plasma: {
      about: 'An energy-blade slice: a glowing violet-cyan cut that splits wide and sheds crackling sparks without droplets.',
      colors: ['#a855ff', '#38d9ff', '#f0e6ff'], glow: 1.5, jitter: 0.45,
      params: { cutLength: 3.0, cutAngle: 0.35, cutWidth: 1.3, splitGap: 1.6, sparkCount: 28, droplets: 0, sparkSpeed: 12 },
      parts: { droplets: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
