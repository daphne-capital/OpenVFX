import { defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { hangingLamp, rackGlints, rackLampWash, rackShadows, weaponRack } from '../../shapes/light-training-weapon-rack-glints.ts';

type Params = 'lampSweepSpeed' | 'slotCount' | 'shadowLength' | 'rackWidth' | 'swingArc' | 'glintSize' | 'dustRate' | 'beamSpread';

// Three seconds: a whole number of drawings at both 15 fps (45 in toon) and 12 fps (36 in pixel), so stepped loops never stutter.
const PERIOD = 3;
// Seconds the opening grow-in takes before handing off seamlessly into the swinging loop.
const OPEN = 0.25;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// Share of the release by which standing shapes have shrunk cleanly to nothing.
const GONE = 0.78;

/** Clean solid shrink-out over the release: a slight settle then a swift shut to 0, leaving no flat-theme ghost. */
const shut = (e: number): number => {
  if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
  if (e >= GONE) return 0;
  return 1.04 * (1 - ease.in((e - 0.14) / (GONE - 0.14)));
};

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.rackWidth;
  const slots = Math.round(fx.p.slotCount);
  const cycles = Math.round(fx.p.lampSweepSpeed);
  const shLen = fx.p.shadowLength;
  const arc = fx.p.swingArc;
  const spread = fx.p.beamSpread;
  const glintSz = fx.p.glintSize;
  const k = Math.sqrt(fx.intensity);

  // Look traits read from the look's own numbers, never by theme id.
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0 || !soft;
  const pix = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';

  // Seeded starting phase of the pendulum swing: different seeds begin at different points of the arc while every loop closes cleanly.
  const phase = fx.rand.next();

  // Geometry of the hornbeam wall rack and the hanging lamp bracket at its right end.
  const rackCx = -0.20 * W;
  const rackW = 0.58 * W;
  const rackH = 0.72 * W;
  const pivotX = 0.62 * W;
  const pivotY = 0.66 * W;
  const cordLen = 0.48 * W;
  const lampR = 0.30 * W;

  // Normalized swing in -1..+1: +1 is swung wide to the right (long shadows), -1 is swung back left (shortened shadows).
  // In reduced motion the lamp rests gently off-centre so the rack, shadows and glints remain readable without sweeping.
  const calmSwing = 0.36;
  const swingLoop = (u: number): number => (calm ? calmSwing : Math.sin((u * cycles + phase) * TAU));
  // Intro arrives at the exact angle and velocity of u = 0 of the loop, so the hand-off at OPEN has no jump.
  const swingIntro = (u: number): number =>
    calm ? calmSwing : Math.sin(((u - 1) * (OPEN / PERIOD) * cycles + phase) * TAU);

  const lampXAt = (sw: number): number => pivotX + cordLen * Math.sin(sw * arc);
  const lampYAt = (sw: number): number => pivotY - cordLen * Math.cos(sw * arc);
  const lampRotAt = (sw: number): number => sw * arc * 0.85;

  // Quad framing for each layered shape in exact effect-unit coordinates.
  const rackQuadCx = 0;
  const rackQuadCy = 0;
  const rackQuadW = 1.0 * W;
  const rackQuadH = 0.86 * W;

  const shExtraX = (0.22 + 0.50 * shLen) * W;
  const shExtraY = (0.18 + 0.32 * shLen) * W;
  const shMinX = rackCx - 0.64 * W - shExtraX;
  const shMaxX = rackCx + 0.64 * W;
  const shMinY = -0.78 * W - shExtraY;
  const shMaxY = 0.82 * W;
  const shQuadCx = (shMinX + shMaxX) * 0.5;
  const shQuadCy = (shMinY + shMaxY) * 0.5;
  const shQuadW = (shMaxX - shMinX) * 0.5;
  const shQuadH = (shMaxY - shMinY) * 0.5;

  const washMinX = -0.96 * W - 0.34 * spread * W;
  const washMaxX = 0.90 * W + 0.34 * W * Math.sin(arc);
  const washMinY = -0.88 * W - 0.26 * spread * W;
  const washMaxY = 0.90 * W + 0.14 * spread * W;
  const washQuadCx = (washMinX + washMaxX) * 0.5;
  const washQuadCy = (washMinY + washMaxY) * 0.5;
  const washQuadW = (washMaxX - washMinX) * 0.5;
  const washQuadH = (washMaxY - washMinY) * 0.5;
  const washReach = (1.55 + 0.30 * spread) * W;
  const coneHalfAngle = 0.42 + 0.32 * spread;

  // Intro grows solidly from small to full size (avoids flat-theme fade-in ghosts) and steps aside at u = 1 where the loop begins.
  const introScale = (u: number): number => 0.2 + 0.8 * ease.outCubic(u);
  const introAlpha = (u: number): number => (u < 1 ? 1 : 0);

  // Common parameter builders for opening and looping copies so both stay identically aligned.
  const washParams = (swFn: (u: number) => number) => ({
    cx: washQuadCx, cy: washQuadCy, qw: washQuadW, qh: washQuadH,
    lampX: (u: number) => lampXAt(swFn(u)),
    lampY: (u: number) => lampYAt(swFn(u)),
    aimX: (u: number) => rackCx - 0.28 * W * swFn(u),
    aimY: (u: number) => -0.18 * W - 0.12 * W * swFn(u),
    spread: coneHalfAngle,
    reach: washReach,
    flat: flat ? 1 : 0,
  });

  const shadowParams = (swFn: (u: number) => number) => ({
    cx: shQuadCx, cy: shQuadCy, qw: shQuadW, qh: shQuadH,
    rackCx, rackW, rackH, slots,
    lampX: (u: number) => lampXAt(swFn(u)),
    lampY: (u: number) => lampYAt(swFn(u)),
    shLen,
    swing: swFn,
    flat: flat ? 1 : 0,
  });

  const rackParams = (swFn: (u: number) => number) => ({
    cx: rackQuadCx, cy: rackQuadCy, qw: rackQuadW, qh: rackQuadH,
    rackCx, rackW, rackH, slots,
    lampX: (u: number) => lampXAt(swFn(u)),
    lampY: (u: number) => lampYAt(swFn(u)),
    pivotX, pivotY,
  });

  const glintParams = (swFn: (u: number) => number) => ({
    cx: rackQuadCx, cy: rackQuadCy, qw: rackQuadW, qh: rackQuadH,
    rackCx, rackW, rackH, slots,
    lampX: (u: number) => lampXAt(swFn(u)),
    lampY: (u: number) => lampYAt(swFn(u)),
    glintSize: glintSz,
    swing: swFn,
  });

  // ---- 1. Sweeping lamplight wash on the plaster wall
  fx.shape(rackLampWash, {
    name: 'lampWash', loop: false, dur: OPEN,
    pos: [washQuadCx, washQuadCy],
    size: [(u) => washQuadW * introScale(u), (u) => washQuadH * introScale(u)],
    color: 'primary', color2: 'secondary', color3: 'core',
    glow: soft ? 0.55 : 0,
    alpha: introAlpha,
    p: washParams(swingIntro),
  });
  fx.shape(rackLampWash, {
    name: 'lampWash', at: OPEN,
    pos: [washQuadCx, washQuadCy],
    size: [washQuadW, washQuadH],
    color: 'primary', color2: 'secondary', color3: 'core',
    glow: soft ? 0.55 : 0,
    close: { size: shut },
    p: washParams(swingLoop),
  });

  // ---- 2. Cast shadows of the pegged practice staves sliding and shortening across the plaster
  fx.shape(rackShadows, {
    name: 'shadows', loop: false, dur: OPEN,
    pos: [shQuadCx, shQuadCy],
    size: [(u) => shQuadW * introScale(u), (u) => shQuadH * introScale(u)],
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: 0,
    alpha: introAlpha,
    p: shadowParams(swingIntro),
  });
  fx.shape(rackShadows, {
    name: 'shadows', at: OPEN,
    pos: [shQuadCx, shQuadCy],
    size: [shQuadW, shQuadH],
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: 0,
    close: { size: shut },
    p: shadowParams(swingLoop),
  });

  // ---- 3. Hornbeam wall rack, bracket arm, curved pegs, and horizontal practice staves
  fx.shape(weaponRack, {
    name: 'rack', loop: false, dur: OPEN,
    pos: [rackQuadCx, rackQuadCy],
    size: [(u) => rackQuadW * introScale(u), (u) => rackQuadH * introScale(u)],
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.2 : 0,
    alpha: introAlpha,
    p: rackParams(swingIntro),
  });
  fx.shape(weaponRack, {
    name: 'rack', at: OPEN,
    pos: [rackQuadCx, rackQuadCy],
    size: [rackQuadW, rackQuadH],
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.2 : 0,
    close: { size: shut },
    p: rackParams(swingLoop),
  });

  // ---- 4. Travelling polished-grain glints and 4-point star sparkles along the staves
  fx.shape(rackGlints, {
    name: 'glints', loop: false, dur: OPEN,
    pos: [rackQuadCx, rackQuadCy],
    size: [(u) => rackQuadW * introScale(u), (u) => rackQuadH * introScale(u)],
    color: 'accent', color2: 'core', color3: 'primary',
    glow: soft ? 0.9 : 0,
    alpha: introAlpha,
    p: glintParams(swingIntro),
  });
  fx.shape(rackGlints, {
    name: 'glints', at: OPEN,
    pos: [rackQuadCx, rackQuadCy],
    size: [rackQuadW, rackQuadH],
    color: 'accent', color2: 'core', color3: 'primary',
    glow: soft ? 0.9 : 0,
    close: { size: shut },
    p: glintParams(swingLoop),
  });

  // ---- 5. Swinging hanging lamp: lantern housing (placed first so picture swaps land on it), pendulum cord, and dynamic light
  const cordWidth = Math.max(0.036 * W, pix ? 0.065 : 0);
  const cordPath = (swFn: (u: number) => number) => (s: number, u: number): readonly [number, number] => {
    const sw = swFn(u);
    const lx = lampXAt(sw);
    const ly = lampYAt(sw);
    const rot = lampRotAt(sw);
    const topX = lx - Math.sin(rot) * lampR * 0.62;
    const topY = ly + Math.cos(rot) * lampR * 0.62;
    return [lerp(pivotX, topX, s), lerp(pivotY, topY, s)];
  };

  // Lantern housing first so game picture swaps replace the lantern body at its swinging position.
  fx.shape(hangingLamp, {
    name: 'lamp', loop: false, dur: OPEN,
    pos: (u) => {
      const sc = introScale(u);
      return [lampXAt(swingIntro(u)) * sc, lampYAt(swingIntro(u)) * sc];
    },
    size: (u) => lampR * introScale(u),
    rot: (u) => lampRotAt(swingIntro(u)),
    color: 'primary', color2: 'core', color3: 'accent',
    glow: soft ? 0.85 : 0,
    alpha: introAlpha,
    p: { flicker: (u) => (calm ? 0.25 : u * 2) },
  });
  fx.shape(hangingLamp, {
    name: 'lamp', at: OPEN,
    pos: (u) => [lampXAt(swingLoop(u)), lampYAt(swingLoop(u))],
    size: lampR,
    rot: (u) => lampRotAt(swingLoop(u)),
    color: 'primary', color2: 'core', color3: 'accent',
    glow: soft ? 0.85 : 0,
    close: { size: shut },
    p: { flicker: (u) => (calm ? 0.25 : u * 6) },
  });

  // Pendulum suspension cord connecting the hornbeam bracket hook to the lantern top ring.
  const cordIntroPath = (s: number, u: number): readonly [number, number] => {
    const sc = introScale(u);
    const pt = cordPath(swingIntro)(s, u);
    return [pt[0] * sc, pt[1] * sc];
  };
  fx.ribbon({
    name: 'lamp', loop: false, dur: OPEN,
    path: cordIntroPath,
    width: (u) => cordWidth * introScale(u),
    taper: () => 1,
    segments: 6,
    color: ['secondary', 'accent'],
    alpha: introAlpha,
    glow: 0,
  });
  fx.ribbon({
    name: 'lamp', at: OPEN,
    path: cordPath(swingLoop),
    width: cordWidth,
    taper: () => 1,
    segments: 6,
    color: ['secondary', 'accent'],
    alpha: 1,
    glow: 0,
    close: {
      size: shut,
      // Stay solid until shut reaches 0 at GONE, then drop alpha to 0 so zero-width ribbon vertices stop being emitted.
      alpha: keys([0, 1], [GONE - 0.02, 1], [GONE, 0]),
    },
  });

  // Soft lamp bloom on stop: soft themes only so flat themes never show a grey or checkered puff.
  if (soft) {
    fx.shape(glow, {
      name: 'lamp', when: 'stop', dur: RELEASE * 0.72,
      pos: [pivotX, pivotY - cordLen],
      size: lampR * 1.4,
      color: 'primary', color2: 'core',
      glow: 1,
      alpha: keys([0, 0.55], [0.25, 0.45], [1, 0]),
      p: { power: 1.8 },
    });
  }

  fx.light({
    name: 'lamp', at: OPEN,
    pos: [pivotX, pivotY - cordLen * 0.85],
    color: 'primary',
    intensity: (u) => 0.9 + 0.15 * Math.cos((calm ? 0 : u * cycles + phase) * TAU),
    radius: W * 2.8,
    close: { alpha: keys([0, 1], [0.15, 1.1], [GONE, 0]) },
  });

  // ---- 6. Illuminated hall sawdust and dust motes drifting and settling under real gravity and wind
  // Max life 1.0 s divides the 3.0 s period evenly (3 cycles), so the continuous stream loops seamlessly.
  const dustRate = fx.p.dustRate * fx.intensity;
  const dustColors: readonly Role[] = onLight ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];
  const dustSizeOver = pix
    ? keys([0, 0.4], [0.15, 1], [0.75, 0.85], [1, 0])
    : keys([0, 0.25], [0.18, 1], [0.8, 0.8], [1, 0.2]);
  fx.sprites({
    name: 'dust',
    sprite: 'mote',
    rate: dustRate,
    life: [0.6, 1.0],
    from: { shape: 'box', w: 1.55 * W, h: 1.05 * W, at: [0.04 * W, 0.22 * W] },
    dir: Math.PI * 1.12,
    spread: 1.25,
    speed: [0.15, 0.36],
    gravity: 1.35,
    drag: 0.45,
    wobble: calm ? undefined : { amp: 0.08, freq: 1.4 },
    size: [0.058, 0.098],
    sizeOver: dustSizeOver,
    alphaOver: pix ? undefined : fade(0.15, 0.3),
    color: dustColors,
    glow: soft ? 0.9 : 0,
    close: { size: keys([0, 1], [0.35, 0]) },
  });

  // Subtle opening settle feel (removed automatically in reduced motion) and timed ambient audio.
  fx.feel({ at: 0.04, zoom: 0.015 });
  fx.sound('sweep', { loop: true, volume: 0.26 * Math.min(1.4, k), pitch: 0.78 });
  fx.sound('sparkle', { at: 0.16, volume: 0.22, pitch: 1.15 });
  fx.sound('whoosh', { when: 'stop', volume: 0.32, pitch: 0.85 });
}

export default defineEffect({
  id: 'light.training-weapon-rack-glints',
  title: 'Training weapon rack glints',
  category: 'light',
  kind: 'shadow',
  objects: ['rack', 'lamp'],
  source: 'training-weapon-rack-glints/hornbeam-rack-lamp-sweep',
  use: 'A swinging hall lamp hangs beside a hornbeam wall rack of practice staves, casting sweeping shadows and polished wood glints across the plaster.',
  find: {
    en: ['weapon rack', 'lamp sweep', 'stave shadows', 'training hall', 'wall rack glints', 'swinging lantern', 'wood sheen'],
    zh: ['兵器架', '提灯摆动', '木棍投影', '演武厅光影', '木纹反光'],
  },
  events: ['ambient.dust', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.5,
  extentMax: 4.2,
  elemental: true,
  params: {
    lampSweepSpeed: {
      default: 2, min: 1, max: 3,
      about: 'Whole swings the hanging lamp makes per 3 s loop; rounded to a whole number so the loop stays seamless.',
    },
    slotCount: {
      default: 4, min: 2, max: 6,
      about: 'Number of pegged practice staves held in the hornbeam wall rack; rounded to a whole number.',
    },
    shadowLength: {
      default: 1.0, min: 0.4, max: 1.8,
      about: 'How far the cast stave shadows stretch across the plaster wall as the lamp swings wide.',
    },
    rackWidth: {
      default: 1.5, min: 0.9, max: 2.1,
      about: 'Span scale of the hornbeam wall rack and hanging bracket in units; 1.5 fits a standard wall bay.',
    },
    swingArc: {
      default: 0.65, min: 0.25, max: 1.15,
      about: 'Peak pendulum swing angle of the hanging lamp in radians; wider arcs lengthen and pivot the shadows further.',
    },
    glintSize: {
      default: 1.0, min: 0.4, max: 1.8,
      about: 'Scale of the polished-grain glints and star sparkles sliding along each practice staff.',
    },
    dustRate: {
      default: 14, min: 0, max: 36,
      about: 'Illuminated hall dust motes drifting and settling through the lamplight per second; 0 for none.',
    },
    beamSpread: {
      default: 1.0, min: 0.5, max: 1.6,
      about: 'Width of the swinging lamp cone cast onto the plaster behind the rack.',
    },
  },
  variants: {
    amberDusk: {
      about: 'Warm evening lantern light with slow deep shadows and amber drifting dust.',
      colors: ['#ffb84d', '#5c2c16', '#ffe999'],
      params: { lampSweepSpeed: 1, shadowLength: 1.5, dustRate: 22 },
    },
    moonlitSilver: {
      about: 'Cool midnight training hall with a narrow silver beam, six staves and sharp polished glints.',
      colors: ['#a8d4ff', '#283d6b', '#f0f8ff'],
      params: { slotCount: 6, beamSpread: 0.65, glintSize: 1.6, dustRate: 6 },
    },
    draftStorm: {
      about: 'Restless wind from an open shutter swinging the lamp briskly in a wide arc with heavy dust.',
      colors: ['#ff7838', '#4d1b18', '#ffd24d'],
      params: { lampSweepSpeed: 3, swingArc: 1.1, shadowLength: 1.4, dustRate: 32 },
      speed: 1.2,
    },
    compactPegs: {
      about: 'A narrow two-stave alcove rack with short tidy shadows and still air free of dust.',
      params: { rackWidth: 0.95, slotCount: 2, shadowLength: 0.5, dustRate: 0 },
      parts: { lampWash: { brightness: 1.15 } },
    },
    inkNoir: {
      about: 'High-contrast crimson silhouette with stretched shadows and the soft plaster wash switched off.',
      colors: ['#ff4769', '#2b1038', '#ffb3c6'],
      params: { shadowLength: 1.7, swingArc: 0.95, glintSize: 1.3 },
      parts: { lampWash: { off: true } },
    },
    recedingShadow: {
      about: 'A swinging brass lamp casts long twin shadows that draw back across the wall.',
      colors: ['#ffbb62', '#342544', '#fff3b8'],
      params: { lampSweepSpeed: 1, slotCount: 2, swingArc: 1.15, shadowLength: 1.65, rackWidth: 1.27, dustRate: 0, beamSpread: 1.35 },
      parts: { glints: { off: true } },
    },
    warmStand: {
      about: 'Warm amber light pulses across a wooden stand and catches its polished edges.',
      colors: ['#ff903c', '#682411', '#ffec90'],
      params: { lampSweepSpeed: 1, slotCount: 3, rackWidth: 1.95, swingArc: 1.05, dustRate: 0, glintSize: 1.05 },
      parts: { lamp: { off: true }, shadows: { off: true }, lampWash: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
