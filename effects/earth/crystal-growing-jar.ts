import { bump, defineEffect, ease, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { crystalJarPencil, crystalJarVessel, growingCrystalCluster } from '../../shapes/earth-crystal-growing-jar.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'jarSize' | 'facetCount' | 'growthRate' | 'threadSway' | 'liquidLevel' | 'windowGlint' | 'sugarGrains' | 'glints';

const DOWN = -Math.PI / 2;
/** Two seconds: a whole number of drawings at both 15 fps (toon) and 12 fps (pixel) for smooth stepped loops. */
const PERIOD = 2;
/** Opening growth duration: the jar settles and clear facets push outward from the tiny seed crystal. */
const OPEN = 0.7;
/** Release duration after stop() in seconds. */
const RELEASE = 0.52;
/** Pencil rest vertical coordinate inside the jar quad (in uv units). */
const PENCIL_UV_Y = 0.60;
/** Mapping from `jarSize` to the jar quad half-size, keeping pencil and glow safely inside the quad. */
const QUAD_RATIO = 1 / 0.76;

/**
 * Closing curve for the jar & pencil (0..1 over release): gives a gentle final glint swell,
 * then collapses cleanly to zero well before the release finishes.
 */
function closeVessel(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.14
      ? 1 + 0.04 * ease.out(e / 0.14)
      : 1.04 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.58)));
    return s < (flat ? 0.22 : 0.06) ? 0 : s;
  };
}

/** Both standard and reduced-motion versions share one builder; `calm` holds the thread still and slows facet flashes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.jarSize;
  const k = Math.sqrt(fx.intensity);
  const quad = S * QUAD_RATIO;
  const scale = S / 1.5;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  const facets = Math.round(fx.p.facetCount);
  const growthRate = fx.p.growthRate;
  const swayAmp = calm ? 0 : fx.p.threadSway * 0.125;
  const fillLevel = fx.p.liquidLevel;
  const glint = fx.p.windowGlint;

  // Whole cycles per period keep the sustained loop seamless across wraps.
  const lightCycles = calm ? 0 : Math.max(1, Math.round(growthRate));
  const swayCycles = 1;

  // Submerge the hanging crystal comfortably beneath the sugar-water meniscus even at low liquidLevel.
  const waterTopUv = -0.58 + 0.92 * fillLevel;
  const crystalUvY = Math.max(-0.4, Math.min(-0.15, waterTopUv - 0.22));
  const knotWorldY = PENCIL_UV_Y * quad;
  const hangLen = (PENCIL_UV_Y - crystalUvY) * quad;
  const pendulumAngle = (u: number): number => swayAmp * Math.sin(TAU * (u * swayCycles + phase));
  const crystalPos = (u: number): Vec2 => {
    const a = pendulumAngle(u);
    return [Math.sin(a) * hangLen, knotWorldY - Math.cos(a) * hangLen];
  };
  const startCrystalPos = crystalPos(0);
  const startSway = Math.sin(pendulumAngle(0)) * 4;

  // Standing crystal size & growth reach: bold jewel cluster scaling visibly with growthRate while staying inside the jar walls.
  const crystalQuad = (0.58 + 0.22 * Math.min(2.2, growthRate)) * scale;
  const standGrowth = Math.min(0.78, 0.5 + 0.14 * growthRate);
  const breathe = pulse(1);

  const shut = closeVessel(flat);
  const closeJar = { size: shut };
  // Crystal and cotton thread dissolve cleanly inside the jar just before the jar finishes collapsing.
  const closeCrystal = {
    size: keys([0, 1.1], [0.16, 1.05], [0.54, 0]),
    p: { growth: keys([0, 1.08], [0.16, 1.0], [0.52, 0]) },
  };
  const closeThread = {
    size: keys([0, 1], [0.46, 0]),
    alpha: keys([0, 1], [0.46, 0]),
  };
  const closeParticles = { size: keys([0, 1], [0.3, 0]) };

  // ---- Opening (0..OPEN): the jar appears, the cotton thread lowers the tiny seed, and clear facets push outward.
  const openScale = (u: number): number => 0.42 + 0.58 * ease.outCubic(u);
  const openJarSize = (u: number): number => quad * openScale(u);
  const openGrowth = (u: number): number => standGrowth * (0.22 + 0.78 * ease.outCubic(u));

  fx.shape(crystalJarVessel, {
    name: 'jar', loop: false, dur: OPEN, size: openJarSize,
    color: 'secondary', color2: 'core', color3: 'primary', glow: 0.22,
    p: { fillLevel, sway: startSway, glint, solid: flat ? 1 : 0 },
    close: closeJar,
  });

  // Opening cotton thread from pencil knot down to the growing seed crystal.
  const threadW = (flat ? 0.044 : 0.036) * scale * Math.sqrt(chunk);
  fx.ribbon({
    name: 'thread', loop: false, dur: OPEN,
    path: (s, u) => {
      const f = openScale(u);
      const topY = knotWorldY * f;
      const cx = startCrystalPos[0] * f;
      const cy = startCrystalPos[1] * f;
      const bow = Math.sin(s * Math.PI) * cx * 0.22;
      return [cx * s + bow, topY + (cy - topY) * s];
    },
    head: 1, tail: 0, width: threadW, taper: () => 1,
    color: ['core', 'accent'], alpha: 0.95, glow: 0.35, segments: 12,
    close: closeThread,
  });

  fx.shape(crystalJarPencil, {
    name: 'pencil', loop: false, dur: OPEN, size: openJarSize,
    color: 'accent', color2: 'core', color3: 'secondary', glow: 0.25,
    p: { yPos: PENCIL_UV_Y, glint, solid: flat ? 1 : 0 },
    close: closeJar,
  });

  fx.shape(growingCrystalCluster, {
    name: 'crystal', loop: false, dur: OPEN,
    pos: (u) => {
      const f = openScale(u);
      return [startCrystalPos[0] * f, startCrystalPos[1] * f];
    },
    size: (u) => crystalQuad * openScale(u),
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.4,
    p: { growth: openGrowth, facets, cycles: 0, phase, glint, solid: flat ? 1 : 0 },
    close: closeCrystal,
  });

  // Subtle opening crystal nucleation ring flashing around the seed as first facets lock in.
  if (flat) {
    fx.shape(solidRing, {
      name: 'crystal', loop: false, at: 0.16, dur: 0.28, pos: startCrystalPos, size: crystalQuad * 1.15,
      color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.22, 0.84, ease.outCubic), width: ramp(0.11, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'crystal', loop: false, at: 0.16, dur: 0.3, pos: startCrystalPos, size: crystalQuad * 1.15,
      color: 'primary', color2: 'core', glow: 0.9, alpha: fall(0.25, ease.out),
      p: { radius: ramp(0.22, 0.84, ease.outCubic), width: ramp(0.1, 0.02, ease.outCubic), bloom: 0.75 },
    });
  }

  // ---- Sustained hold (at: OPEN, period: 2 s): facets catch window light one flat plane at a time as the thread sways.
  fx.shape(crystalJarVessel, {
    name: 'jar', at: OPEN, size: quad,
    color: 'secondary', color2: 'core', color3: 'primary', glow: 0.22,
    p: {
      fillLevel,
      sway: (u) => Math.sin(pendulumAngle(u)) * 4,
      glint, solid: flat ? 1 : 0,
    },
    close: closeJar,
  });

  // Hanging cotton thread curving gently with pendulum fluid drag between the pencil knot and the crystal.
  fx.ribbon({
    name: 'thread', at: OPEN,
    path: (s, u) => {
      const [cx, cy] = crystalPos(u);
      const bow = Math.sin(s * Math.PI) * cx * 0.26;
      return [cx * s + bow, knotWorldY + (cy - knotWorldY) * s];
    },
    head: 1, tail: 0, width: threadW, taper: () => 1,
    color: ['core', 'accent'], alpha: 0.95, glow: 0.35, segments: 12,
    close: closeThread,
  });

  fx.shape(crystalJarPencil, {
    name: 'pencil', at: OPEN, size: quad,
    color: 'accent', color2: 'core', color3: 'secondary', glow: 0.25,
    p: { yPos: PENCIL_UV_Y, glint, solid: flat ? 1 : 0 },
    close: closeJar,
  });

  fx.shape(growingCrystalCluster, {
    name: 'crystal', at: OPEN,
    pos: crystalPos,
    size: crystalQuad,
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.4,
    p: {
      growth: (u) => (calm ? standGrowth : standGrowth * (0.94 + 0.06 * breathe(u))),
      facets, cycles: lightCycles, phase, glint, solid: flat ? 1 : 0,
    },
    close: closeCrystal,
  });

  // Suspended sugar crystals drifting and settling gently downward inside the jar under real gravity.
  const jarInnerW = 0.72 * quad;
  const jarInnerH = 0.78 * quad;
  fx.sprites({
    name: 'sugarGrains', sprite: 'shard', rate: fx.p.sugarGrains * fx.intensity, life: [0.55, 1.0],
    from: { shape: 'box', w: jarInnerW, h: jarInnerH * 0.75, at: [0, -0.05 * quad] },
    dir: DOWN, spread: 0.7, speed: [0.08 * scale, 0.22 * scale], gravity: 1.55 * scale, drag: 1.8,
    size: pix ? [0.052 * scale, 0.085 * scale] : [0.055 * scale, 0.095 * scale],
    aspect: pix ? [1, 1.3] : [1.1, 1.6], rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-4, 4],
    sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.78, 0.85], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.8, 0.85], [1, 0.15]),
    ...(pix ? {} : { alphaOver: keys([0, 0], [0.15, 0.9], [0.75, 0.85], [1, 0]) }),
    wobble: calm ? undefined : { amp: 0.05, freq: 1.6 },
    color: ['core', 'primary', 'accent'], glow: 0.85, close: closeParticles,
  });

  // Crisp window-light star glints flashing off the growing crystal's flat facet planes.
  fx.sprites({
    name: 'facetGlints', sprite: 'flare', rate: fx.p.glints * fx.intensity, life: [0.4, 1.0],
    from: { shape: 'disc', r: crystalQuad * 0.62, at: [0, crystalUvY * quad] },
    speed: [0.04 * scale, 0.14 * scale], gravity: -0.45 * scale, drag: 2.0,
    size: pix ? [0.085 * scale, 0.135 * scale] : [0.105 * scale, 0.18 * scale],
    sizeOver: bump(0.38), ...(pix ? {} : { alphaOver: bump(0.38) }),
    spin: calm || pix ? 0 : [-2.2, 2.2],
    color: ['core', 'accent'], glow: 1, close: closeParticles,
  });

  // Window-light glow inside the jar centered on the hanging crystal.
  fx.light({
    name: 'light', color: 'primary',
    pos: [0, crystalUvY * quad],
    intensity: (u) => (0.45 + 0.32 * glint) * (calm ? 0.9 : 0.82 + 0.18 * breathe(u)),
    radius: 2.4 * S + 0.6,
    close: { alpha: keys([0, 1], [0.15, 1.2], [0.68, 0]) },
  });

  // ---- Ending (when: 'stop'): prismatic chime ring & dissolving shower of sugar crystal grains.
  if (flat) {
    fx.shape(solidRing, {
      name: 'crystal', when: 'stop', dur: 0.22, pos: [0, crystalUvY * quad], size: crystalQuad * 1.35,
      color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.35, 0.86, ease.outCubic), width: ramp(0.11, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'crystal', when: 'stop', dur: 0.24, pos: [0, crystalUvY * quad], size: crystalQuad * 1.35,
      color: 'primary', color2: 'core', glow: 0.95, alpha: keys([0, 0.8], [0.22, 0.92], [1, 0]),
      p: { radius: ramp(0.35, 0.86, ease.outCubic), width: ramp(0.075, 0.02, ease.outCubic), bloom: 0.78 },
    });
  }

  fx.sprites({
    name: 'sugarGrains', when: 'stop', at: flat ? 0.03 : 0.01, sprite: 'shard', count: Math.max(0, fx.p.sugarGrains) * 0.9 * k,
    life: flat ? [0.16, 0.26] : [0.2, 0.34],
    from: { shape: 'disc', r: crystalQuad * 0.58, at: [0, crystalUvY * quad] },
    speed: [0.8 * scale, 1.9 * scale], drag: 3.6, gravity: 3.2,
    size: pix ? [0.055 * scale, 0.09 * scale] : [0.062 * scale, 0.11 * scale],
    aspect: pix ? [1, 1.3] : [1.2, 1.9], rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-7, 7],
    sizeOver: flat ? keys([0, 1], [0.7, 0.8], [1, 0]) : fall(0.35),
    ...(flat ? {} : { alphaOver: fall(0.5) }),
    color: ['core', 'accent', 'primary'], glow: 0.85,
  });

  fx.sound('sparkle', { volume: 0.6 });
  fx.sound('pop', { when: 'stop', volume: 0.55 });
  if (!calm) {
    fx.feel({ shake: 0.02, zoom: 0.008 });
    fx.feel({ when: 'stop', shake: 0.03 });
  }
}

export default defineEffect({
  id: 'earth.crystal-growing-jar',
  title: 'Crystal growing jar',
  category: 'earth',
  kind: 'growth',
  objects: ['jar', 'pencil'],
  use: 'A glass jar of sugar water with a pencil across its rim and a cotton thread suspending a growing faceted seed crystal that catches window light one flat plane at a time.',
  find: {
    en: ['crystal jar', 'crystal growing', 'sugar crystal', 'seed crystal', 'cotton thread', 'rock candy', 'science jar', 'faceted crystal', 'mineral jar'],
    zh: ['晶体培养罐', '糖水结晶', '棉线晶种', '结晶玻璃罐', '生长晶体', '晶面反光'],
  },
  events: ['objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.15,
  // At max jarSize 2.2 with close swell and settling sugar grains, everything stays cleanly inside 3.2 units.
  extentMax: 3.2,
  elemental: true,
  params: {
    jarSize: { default: 1.5, min: 0.8, max: 2.2, about: 'Half-height scale of the crystal growing jar in units.' },
    facetCount: { default: 7, min: 4, max: 12, about: 'Number of clear flat crystal planes pushing out from the hanging seed; rounded to a whole number.' },
    growthRate: { default: 1, min: 0.4, max: 2.2, about: 'How fast and far the crystal facets push outward from the seed and cycle window-light glints.' },
    threadSway: { default: 1, min: 0, max: 2.2, about: 'How far the hanging cotton thread and crystal gently sway inside the sugar water; 0 holds the thread plumb.' },
    liquidLevel: { default: 0.72, min: 0.35, max: 0.92, about: 'Fill height of the sugar water inside the jar, from shallow base to near the glass neck.' },
    windowGlint: { default: 1, min: 0.25, max: 2, about: 'Brightness of the window light flashing across each flat crystal plane and the glass wall.' },
    sugarGrains: { default: 12, min: 0, max: 30, about: 'Suspended sugar grains settling slowly through the jar per second; 0 for none.' },
    glints: { default: 7, min: 0, max: 20, about: 'Crisp star glints popping off the crystal facets per second; 0 for none.' },
  },
  variants: {
    rockCandy: {
      about: 'Warm golden kitchen sugar water with a caramel rock-candy cluster and bright window sunlight.',
      colors: ['#ffc845', '#8a3d0a', '#fff0a8'],
      params: { facetCount: 9, growthRate: 1.4, windowGlint: 1.5 },
    },
    copperAlum: {
      about: 'Vivid laboratory copper-sulfate blue crystal suspended in deep sapphire solution with brisk settling grains.',
      colors: ['#47b8ff', '#0b2b8a', '#7cf2ff'],
      params: { facetCount: 6, liquidLevel: 0.86, sugarGrains: 20 },
    },
    amethyst: {
      about: 'Large faceted violet crystal cluster swaying gently in deep indigo solution with sparkling glints.',
      colors: ['#c56bff', '#3b0e78', '#ff9ae8'],
      params: { facetCount: 11, growthRate: 1.8, threadSway: 1.8, glints: 16 },
    },
    miniSeed: {
      about: 'Compact starter jar in the first hour with a small four-facet seed crystal and low sugar solution.',
      params: { jarSize: 0.9, facetCount: 4, growthRate: 0.5, threadSway: 0.3, liquidLevel: 0.48, sugarGrains: 4, glints: 3 },
      volume: 0.65,
    },
    goldenReflection: {
      about: 'Golden window light reflects off the rim and curved walls of a glass jar.',
      colors: ['#386478', '#638c98', '#ffe397', '#ffc438'],
      params: { liquidLevel: 0.43, windowGlint: 2, threadSway: 0.6 },
      parts: {
        pencil: { off: true }, thread: { off: true }, crystal: { off: true },
        sugarGrains: { off: true }, facetGlints: { off: true }, light: { off: true },
      },
    },
    stillShelf: {
      about: 'A quiet classroom shelf study with a still plumb thread, crisp window-lit facets and no loose sugar grains.',
      params: { threadSway: 0, windowGlint: 1.8, facetCount: 8 },
      parts: { sugarGrains: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
