import { clamp01, defineEffect, ease, fall, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { airshowDiamondPlanes } from '../../shapes/smoke-airshow-smoke-formation-loops.ts';

type Params =
  | 'wingtipGap'
  | 'streamWidth'
  | 'streamLength'
  | 'loopRadius'
  | 'loopHeight'
  | 'planeSize'
  | 'puffRate'
  | 'cornerBand';

/** Shared builder for full and reduced-motion versions so both hold the tight diamond formation cleanly. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { wingtipGap, streamWidth, streamLength, loopRadius, loopHeight, planeSize, puffRate, cornerBand } = fx.p;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const soft = !flat;
  const k = Math.sqrt(fx.intensity);

  // Smooth periodic sky-oval path (exact 1 lap per 2 s period, zero seam jump).
  // In reduced motion (`calm`), the diamond glides serenely across a gentle horizontal sky wave without spinning!
  const rx = loopRadius;
  const ry = loopHeight;
  const thetaOf = (u: number): number => u * TAU - Math.PI * 0.5;
  const centerAt = (th: number): Vec2 =>
    calm
      ? [Math.sin(th) * rx * 0.35 + 0.25, Math.cos(th) * ry * 0.22]
      : [Math.cos(th) * rx, Math.sin(th) * ry];
  const headingAt = (th: number): number =>
    calm
      ? 0.08 * Math.sin(th)
      : Math.atan2(Math.cos(th) * ry, -Math.sin(th) * rx);

  // Local diamond-four offsets in formation frame (+x forward, +y left wing): Lead, Left, Right, Slot.
  const fwd = wingtipGap * 1.12;
  const lat = wingtipGap;
  const tailShift = -planeSize * 0.65;
  const corners: readonly { lx: number; ly: number; colors: readonly Role[] }[] = [
    { lx: fwd + tailShift, ly: 0, colors: ['primary', 'primary', 'core'] },
    { lx: tailShift, ly: lat, colors: ['accent', 'accent', 'core'] },
    { lx: tailShift, ly: -lat, colors: ['secondary', 'secondary', 'core'] },
    { lx: -fwd + tailShift, ly: 0, colors: ['secondary', 'secondary', 'accent'] },
  ];

  // World position of a formation-local point (lx, ly) at orbit angle `th`.
  const worldAt = (th: number, lx: number, ly: number): Vec2 => {
    const c = centerAt(th);
    const h = headingAt(th);
    const ch = Math.cos(h);
    const sh = Math.sin(h);
    return [c[0] + ch * lx - sh * ly, c[1] + sh * lx + ch * ly];
  };

  // Clean pop-and-shrink closing curves over release (0.45 s): both size and alpha reach 0 well before release ends!
  const streamClose = { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 0]) };
  const planeClose = { size: keys([0, 1], [0.14, 1.05], [0.46, 0]), alpha: keys([0, 1], [0.46, 0]) };
  const puffClose = { size: keys([0, 1], [0.32, 0]) };

  // Exact radius of curvature of the sky oval at angle `th`, so the inside wingman's smoke stream never folds into a cusp.
  const curvR = (th: number): number => {
    const dx = -rx * Math.sin(th);
    const dy = ry * Math.cos(th);
    return (dx * dx + dy * dy) ** 1.5 / Math.max(1e-4, rx * ry);
  };

  // 1. Four pastel wingtip smoke streams trailing smoothly along each aircraft's exact sky arc!
  const arcRad = streamLength * TAU;
  const calmTailLen = streamLength * (rx * 3.8);
  for (let i = 0; i < 4; i += 1) {
    const corner = corners[i]!;
    fx.ribbon({
      name: 'streams',
      path: (s, u) => {
        const thNow = thetaOf(u);
        if (calm) {
          const back = (1 - s) * calmTailLen;
          return worldAt(thNow, corner.lx - back, corner.ly);
        }
        const th = thNow - (1 - s) * arcRad;
        // Slight organic billowing wave along the older tail end, clamped inside the oval's curvature to stay cusp-free.
        const age = 1 - s;
        const safeIn = corner.ly > 0 ? lerp(corner.ly, Math.min(corner.ly, 0.72 * curvR(th)), clamp01(age * 3.2)) : corner.ly;
        const drift = Math.sin(s * 8.0 - u * TAU * 2 + i * 1.5) * 0.028 * age;
        return worldAt(th, corner.lx, safeIn + drift);
      },
      width: () => streamWidth * (i === 0 ? 1.08 : 0.96),
      // Smoothly pinched tail widening into a crisp steady pastel stream up to the wingtip nozzle.
      taper: (s) => Math.sin(clamp01(s) * Math.PI * 0.72) ** 0.65 * (0.25 + 0.75 * ease.out(s)),
      color: corner.colors,
      alpha: soft ? 0.88 : 1,
      glow: soft ? 0.65 : 0,
      segments: 26,
      close: streamClose,
    });
  }

  // 2. Diamond corner-lock smoke bridge joining all four corners (Lead -> Left -> Slot -> Right -> Lead) as one cohesive kite!
  const loopOrder = [0, 1, 3, 2, 0] as const;
  fx.ribbon({
    name: 'cornerLinks',
    path: (s, u) => {
      const th = thetaOf(u);
      const seg = clamp01(s) * 4;
      const idx = Math.min(3, Math.floor(seg));
      const f = seg - idx;
      const a = corners[loopOrder[idx]!]!;
      const b = corners[loopOrder[idx + 1]!]!;
      const lx = lerp(a.lx, b.lx, f);
      const ly = lerp(a.ly, b.ly, f);
      return worldAt(th, lx, ly);
    },
    width: () => cornerBand * (flat ? 1.15 : 1),
    taper: () => 1,
    color: ['secondary', 'accent', 'secondary'],
    alpha: soft ? 0.72 : 1,
    glow: soft ? 0.55 : 0,
    segments: 20,
    close: streamClose,
  });

  // 3. Four small propeller aircraft locked in the diamond (single WGSL-portable shape, 1 draw item!).
  const planeQuadR = fwd + planeSize * 1.05 + 0.25;
  fx.shape(airshowDiamondPlanes, {
    name: 'aircraft',
    pos: (u) => centerAt(thetaOf(u)),
    size: planeQuadR,
    rot: (u) => headingAt(thetaOf(u)),
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.18 : 0,
    p: {
      quadR: planeQuadR,
      gap: wingtipGap,
      planeR: planeSize,
      prop: (u) => (calm ? 0 : u * TAU * 18),
      solid: flat ? 1 : 0,
    },
    close: planeClose,
  });

  // 4. Pastel smoke puffs gently drifting off the streams and settling under real gravity (longest life 0.5s divides 2s period!).
  const pRate = puffRate * fx.intensity;
  const puffHalf = pRate * 0.55;
  const puffScale = pixel ? 0.62 : flat ? 0.78 : 1;
  fx.sprites({
    name: 'puffs',
    sprite: 'puff',
    rate: puffHalf,
    life: [0.32, 0.5],
    from: { shape: 'ring', r: Math.max(0.3, (rx + ry) * 0.45) },
    speed: [0.15, 0.42],
    drag: 2.0,
    gravity: 2.2,
    size: [(0.062 + streamWidth * 0.22) * puffScale, (0.105 + streamWidth * 0.34) * puffScale],
    sizeOver: keys([0, 0.55], [0.35, 1.1], [1, 0]),
    ...(flat ? {} : { alphaOver: keys([0, 0.68], [0.55, 0.45], [1, 0]) }),
    color: ['primary', 'secondary'],
    glow: soft ? 0.48 : 0,
    close: puffClose,
  });
  if (pRate - puffHalf > 0) {
    fx.sprites({
      name: 'puffs',
      sprite: 'mote',
      rate: pRate - puffHalf,
      life: [0.3, 0.5],
      from: { shape: 'ring', r: Math.max(0.3, (rx + ry) * 0.45) },
      speed: [0.15, 0.40],
      drag: 2.2,
      gravity: 2.4,
      size: [(0.052 + streamWidth * 0.14) * puffScale, (0.088 + streamWidth * 0.22) * puffScale],
      sizeOver: fall(0.35),
      ...(flat ? {} : { alphaOver: fall(0.45) }),
      color: ['core', 'accent'],
      glow: soft ? 0.65 : 0,
      close: puffClose,
    });
  }

  // 5. Crisp sunlit wingtip/propeller glints sparkling along the flight path under real gravity.
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: (calm ? 4 : 7) * fx.intensity,
    life: [0.25, 0.5],
    from: { shape: 'ring', r: Math.max(0.3, (rx + ry) * 0.45) },
    speed: [0.2, 0.55],
    drag: 2.5,
    gravity: 1.8,
    spin: calm || pixel ? 0 : [-4, 4],
    size: [0.06 * (pixel ? 0.72 : 1), 0.105 * (pixel ? 0.72 : 1)],
    sizeOver: keys([0, 0.4], [0.28, 1], [1, 0]),
    ...(flat ? {} : { alphaOver: fall(0.45) }),
    color: ['core', 'accent'],
    glow: soft ? 0.85 : 0,
    close: puffClose,
  });

  // Closing formation-break dispersion burst on stop() (finishes cleanly before 0.24s so last frames are spotless).
  fx.sprites({
    name: 'puffs',
    when: 'stop',
    dur: 0.24,
    sprite: 'puff',
    count: Math.round(9 * k),
    life: [0.14, 0.22],
    from: { shape: 'ring', r: Math.max(0.35, wingtipGap * 1.1) },
    speed: [0.5, 1.2],
    drag: 3.2,
    gravity: 2.2,
    size: [0.068 * puffScale, 0.115 * puffScale],
    sizeOver: fall(0.3),
    ...(flat ? {} : { alphaOver: fall(0.4) }),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 0.55 : 0,
  });

  // Soft looping airshow prop/sky breeze sound + formation lock chime + flypast close sweep.
  fx.sound('whoosh', { loop: true, volume: 0.34, pitch: 0.96 });
  fx.sound('sparkle', { at: 0.12, volume: 0.24, pitch: 1.16 });
  fx.sound('sweep', { when: 'stop', volume: 0.46, pitch: 1.12 });
  if (!calm) {
    fx.feel({ shake: 0.025, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'smoke.airshow-smoke-formation-loops',
  title: 'Airshow Smoke Formation Loops',
  category: 'smoke',
  use: 'Four small propeller aircraft glide in a locked diamond formation, trailing joined pastel wingtip smoke streams across a clear sky.',
  find: {
    en: ['airshow smoke', 'diamond formation', 'smoke trails', 'aerobatics', 'propeller planes', 'pastel streams', 'formation loop', 'wingtip smoke'],
    zh: ['航展拉烟', '菱形编队', '彩烟航迹', '特技飞行', '螺旋桨飞机'],
  },
  events: ['buff.speed', 'slide'],
  timing: 'sustained',
  duration: 2,
  release: 0.45,
  attack: 0,
  extent: 2.55,
  extentMax: 3.85,
  elemental: true,
  params: {
    wingtipGap: { default: 0.48, min: 0.28, max: 0.82, about: 'Spacing between the four propeller aircraft in the diamond formation, in units.' },
    streamWidth: { default: 0.17, min: 0.06, max: 0.30, about: 'Thickness of each pastel smoke stream trailing from the four wingtips, in units.' },
    streamLength: { default: 0.36, min: 0.14, max: 0.58, about: 'Arc length of the four trailing smoke streams behind the diamond, as a share of the loop.' },
    loopRadius: { default: 1.22, min: 0.78, max: 1.70, about: 'Horizontal glide reach of the diamond formation sliding across the sky, in units.' },
    loopHeight: { default: 0.94, min: 0.56, max: 1.25, about: 'Vertical arc depth of the diamond formation sky loop, in units.' },
    planeSize: { default: 0.38, min: 0.24, max: 0.52, about: 'Wingspan scale of each small propeller aircraft in the diamond, in units.' },
    puffRate: { default: 10, min: 0, max: 24, about: 'Pastel smoke puffs drifting off the formation streams per second; 0 for none.' },
    cornerBand: { default: 0.09, min: 0.03, max: 0.18, about: 'Width of the gossamer smoke link holding the four diamond corners joined, in units.' },
  },
  variants: {
    pastelSky: {
      about: 'Soft pastel airshow ribbons in powder blue, blush rose and buttercup yellow with lush trailing plumes.',
      colors: ['#7ec8ff', '#ff9ec4', '#ffe07d'],
      params: { streamWidth: 0.24, streamLength: 0.50, puffRate: 18, cornerBand: 0.12 },
    },
    tightLock: {
      about: 'A razor-tight aerobatic diamond in crimson, navy and bright gold with slim crisp trails and brisk pace.',
      colors: ['#ff4b5c', '#3d5a99', '#ffd447'],
      params: { wingtipGap: 0.30, streamWidth: 0.11, streamLength: 0.44, loopRadius: 1.55, cornerBand: 0.06 },
      speed: 1.25,
      pitch: 1.12,
    },
    wideLoop: {
      about: 'A grand sweeping sky display with wide wingtip spacing, larger aircraft and tall graceful loops.',
      colors: ['#56e3b8', '#6e64d8', '#ff9457'],
      params: { wingtipGap: 0.74, loopRadius: 1.62, loopHeight: 1.18, planeSize: 0.48, streamWidth: 0.22 },
      speed: 0.8,
      volume: 0.8,
    },
    miniSquad: {
      about: 'A compact pocket formation flying a tight oval with light delicate smoke trails.',
      params: { loopRadius: 0.80, loopHeight: 0.60, wingtipGap: 0.30, planeSize: 0.26, streamWidth: 0.08, puffRate: 5 },
      volume: 0.65,
      shake: 0.4,
    },
    ribbonsOnly: {
      about: 'Pure joined pastel smoke streams and diamond corners gliding through the sky, with aircraft and puffs off.',
      parts: { aircraft: { off: true }, puffs: { off: true } },
      params: { streamWidth: 0.25, streamLength: 0.52, cornerBand: 0.14 },
    },
  },
  source: 'airshow-smoke-formation-loops/diamond-four-tight-lock',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
