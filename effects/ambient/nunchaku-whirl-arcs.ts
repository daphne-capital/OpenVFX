import { clamp01, defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { foamStick, gripPressureWave, practiceMat } from '../../shapes/ambient-nunchaku-whirl-arcs.ts';

type Params =
  | 'foamThickness'
  | 'gripWear'
  | 'stitchShine'
  | 'dentDepth'
  | 'stickLength'
  | 'splayAngle'
  | 'squeezeTime'
  | 'matDust';

/** Total duration of the tactile grip-squeeze and stitch-highlight moment, in seconds. */
const DURATION = 1.18;

/**
 * Shared builder for normal and reduced-motion modes.
 * In `calm` mode, the stick shift and dust puff are gentler while the padded sticks, foam dent,
 * sliding stitch highlight and soft sounds remain fully legible.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.stickLength;
  const thick = fx.p.foamThickness;
  const wear = fx.p.gripWear;
  const shine = fx.p.stitchShine;
  const dent = fx.p.dentDepth;
  const splay = fx.p.splayAngle;
  const peakFrac = fx.p.squeezeTime;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Per-part recolour helper: keep single-part recolours vivid instead of washing hot core to white.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Shared unified enter/exit scale curve so the mat, both sticks, and linking chain swell in and shrink out
  // together as one cohesive vignette (sticks never poke outside a shrinking mat, and flat themes leave zero ghosts).
  const bodyEnd = pixel ? DURATION - 0.12 : DURATION - 0.06;
  const exitCut = pixel ? 0.24 : flat ? 0.14 : 0.04;
  const enterExit = (u: number): number => {
    if (u < 0.09) return lerp(0.18, 1, ease.outBack(u / 0.09));
    if (u > 0.84) {
      const s = 1 - ease.in(clamp01((u - 0.84) / 0.13));
      return s < exitCut ? 0 : s;
    }
    return 1;
  };
  const bodyAlpha = flat ? 1 : keys([0, 0], [0.08, 1], [0.84, 1], [0.96, 0]);
  const cleanW = (w: number): number => (pixel && w < 0.075 ? 0 : w);

  // Squeeze envelope peaking cleanly at `squeezeTime`: hand closes around the lower stick's grip,
  // dents the foam smoothly, then releases as the highlight finishes sliding along the stitching.
  const tPeak = peakFrac * bodyEnd;
  const tSqueezeStart = Math.max(0.13, tPeak - 0.19);
  const tSqueezeEnd = Math.min(bodyEnd - 0.14, tPeak + 0.32);

  const squeezeCurve = (t: number): number => {
    if (t <= tSqueezeStart || t >= tSqueezeEnd) return 0;
    if (t < tPeak) return ease.outCubic((t - tSqueezeStart) / Math.max(0.06, tPeak - tSqueezeStart));
    return 1 - ease.inOut((t - tPeak) / Math.max(0.08, tSqueezeEnd - tPeak));
  };

  // Layout of the resting nunchaku pair on the practice mat (`space: 'ground'` so the entire resting pair
  // stays flush with the mat even in 3/4 side-view squash, while puffed dust rises upward in `view` space!).
  const capX = -0.34 * L;
  const capGap = (0.14 + 0.08 * splay) * L;
  const capA: readonly [number, number] = [capX, capGap];
  const capB: readonly [number, number] = [capX, -capGap];

  const angA = 0.08 + splay * 0.54;
  const angBBase = -0.08 - splay * 0.50;
  const stickHalfW = L * 0.56;
  const stickHalfH = L * 0.29;
  const capOffset = 0.87 * stickHalfW;

  // Point along a stick from its swivel cap (`f = 0` at swivel cap, `f = 1` at butt cap), scaled by `sc` around (0,0)
  // so sticks and chain remain seamlessly joined during enter/exit scaling.
  const alongStick = (
    cap: readonly [number, number],
    ang: number,
    frac: number,
    normalOff = 0,
    sc = 1,
  ): [number, number] => {
    const dist = frac * (2 * capOffset);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    return [(cap[0] + ca * dist - sa * normalOff) * sc, (cap[1] + sa * dist + ca * normalOff) * sc];
  };

  // Subtle realistic tilt when the unseen hand presses the gripped stick onto the mat.
  const angBAt = (t: number): number => angBBase + (calm ? 0.012 : 0.048) * dent * squeezeCurve(t);
  const gripMid = alongStick(capB, angBBase, 0.52);

  // ---- 1. Practice mat cushion resting beneath the padded sticks (`space: 'ground'`).
  const matW = L * 1.18;
  const matH = L * (0.86 + 0.24 * splay);
  fx.shape(practiceMat, {
    name: 'mat',
    at: 0,
    dur: bodyEnd,
    space: 'ground',
    pos: [0.02 * L, 0],
    size: [matW, matH],
    color: own('mat') ? 'primary' : 'secondary',
    color2: own('mat') ? 'secondary' : 'primary',
    color3: own('mat') ? 'primary' : 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.09, 0.94], [0.84, 0.94], [0.96, 0]),
    glow: soft ? 0.2 : 0,
    p: {
      scale: enterExit,
      press: (u) => squeezeCurve(u * bodyEnd) * Math.min(1.25, 0.58 + 0.45 * dent),
      pressX: gripMid[0] / Math.max(matW, 0.1),
      pressY: gripMid[1] / Math.max(matH, 0.1),
    },
  });

  // ---- 2. Short linking chain/cord joining the swivel caps of the two padded sticks (`space: 'ground'`).
  const chainW = Math.max(pixel ? 0.09 : 0.06, 0.072 * L * (0.75 + 0.25 * thick));
  const chainPath = (s: number, u: number): [number, number] => {
    const t = u * bodyEnd;
    const sc = enterExit(u);
    const sq = squeezeCurve(t);
    // Graceful catenary U-loop curving left from capA to capB, tightening slightly as the hand grips.
    const sag = (0.33 - (calm ? 0.02 : 0.07) * sq) * L;
    const arch = Math.sin(s * Math.PI);
    const x = (lerp(capA[0], capB[0], s) - sag * arch) * sc;
    const y = (lerp(capA[1], capB[1], s) + 0.03 * L * sq * arch) * sc;
    return [x, y];
  };
  fx.ribbon({
    name: 'chain',
    at: 0,
    dur: bodyEnd,
    space: 'ground',
    path: chainPath,
    head: 1,
    tail: 0,
    width: (u) => cleanW(chainW * enterExit(u)),
    taper: (s) => 0.72 + 0.28 * Math.sin(clamp01(s) * Math.PI),
    color: own('chain') ? ['primary', 'secondary'] : ['secondary', 'accent', 'secondary'],
    alpha: bodyAlpha,
    glow: soft ? 0.45 : 0,
    segments: 20,
  });

  // Inner bright metallic link sheen running along the middle of the chain.
  const chainCoreW = Math.max(pixel ? 0.075 : 0.028, chainW * 0.44);
  fx.ribbon({
    name: 'chain',
    at: 0,
    dur: bodyEnd,
    space: 'ground',
    path: chainPath,
    head: 1,
    tail: 0,
    width: (u) => cleanW(chainCoreW * enterExit(u)),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.5,
    color: own('chain') ? ['secondary', 'primary'] : ['accent', hot('chain'), 'accent'],
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.85], [0.84, 0.85], [0.96, 0]),
    glow: soft ? 0.85 : 0,
    segments: 18,
  });

  // ---- 3. Pair of foam-wrapped practice sticks (`sticks`, `space: 'ground'`): resting upper + gripped lower.
  // Both scale proportionally with `enterExit(u)` so they stay neatly seated inside the practice mat at every frame.
  fx.shape(foamStick, {
    name: 'sticks',
    at: 0,
    dur: bodyEnd,
    space: 'ground',
    pos: (u) => alongStick(capA, angA, 0.5, 0, enterExit(u)),
    size: [(u) => stickHalfW * enterExit(u), (u) => stickHalfH * enterExit(u)],
    rot: angA,
    color: 'primary',
    color2: 'secondary',
    color3: own('sticks') ? 'primary' : 'accent',
    alpha: bodyAlpha,
    glow: soft ? 0.36 : 0,
    p: {
      thickness: thick,
      dent: 0,
      dentAt: 0.52,
      wear,
      shinePos: ramp(0.22, 0.78, ease.inOut),
      shine: shine * 0.48,
    },
  });

  // Lower gripped stick: foam visibly dents as the hand closes, and a bright highlight slides down its stitching.
  const shineStart = tSqueezeStart;
  const shineDur = Math.max(0.24, Math.min(0.45, bodyEnd - shineStart - 0.10));
  fx.shape(foamStick, {
    name: 'sticks',
    at: 0,
    dur: bodyEnd,
    space: 'ground',
    pos: (u) => alongStick(capB, angBAt(u * bodyEnd), 0.5, 0, enterExit(u)),
    size: [(u) => stickHalfW * enterExit(u), (u) => stickHalfH * enterExit(u)],
    rot: (u) => angBAt(u * bodyEnd),
    color: 'primary',
    color2: 'secondary',
    color3: own('sticks') ? 'primary' : 'accent',
    alpha: bodyAlpha,
    glow: soft ? 0.42 : 0,
    p: {
      thickness: thick,
      dent: (u) => squeezeCurve(u * bodyEnd) * dent * (calm ? 0.7 : 1.05),
      dentAt: 0.52,
      wear,
      shinePos: (u) => {
        const t = u * bodyEnd;
        const p = clamp01((t - shineStart) / shineDur);
        return lerp(0.16, 0.86, ease.inOut(p));
      },
      shine: (u) => {
        const t = u * bodyEnd;
        const p = clamp01((t - shineStart) / shineDur);
        const pulse = Math.sin(p * Math.PI);
        return shine * (0.28 + 1.2 * pulse);
      },
    },
  });

  // ---- 4. Sliding stitch highlight (`stitchGlint`, `space: 'ground'`): luminous streak gliding directly along the seam.
  const seamOff = 0.045 * L * thick;
  const glintW = Math.max(pixel ? 0.095 : 0.052, (0.072 + 0.048 * shine) * (L / 1.45));
  const glintWidthRaw = keys([0, glintW * 0.5], [0.22, glintW], [0.74, glintW * 0.85], [0.94, 0]);
  const glintPath = (s: number, u: number): [number, number] => {
    const t = shineStart + u * shineDur;
    const ang = angBAt(t);
    return alongStick(capB, ang, lerp(0.17, 0.86, s), seamOff);
  };

  if (!soft && fx.look.outline <= 0 && fx.look.backdrop === 'light') {
    fx.ribbon({
      name: 'stitchGlint',
      at: shineStart,
      dur: shineDur,
      space: 'ground',
      path: glintPath,
      head: ramp(0.08, 1, ease.outCubic),
      tail: keys([0, 0], [0.22, 0.04], [0.94, 1]),
      width: (u) => {
        const w = cleanW(glintWidthRaw(u));
        return w > 0 ? w + 0.055 : 0;
      },
      taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.6,
      color: 'secondary',
      alpha: 1,
      glow: 0,
      segments: 20,
    });
  }

  fx.ribbon({
    name: 'stitchGlint',
    at: shineStart,
    dur: shineDur,
    space: 'ground',
    path: glintPath,
    head: ramp(0.08, 1, ease.outCubic),
    tail: keys([0, 0], [0.22, 0.04], [0.94, 1]),
    width: (u) => cleanW(glintWidthRaw(u)),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.6,
    color: own('stitchGlint')
      ? ['secondary', 'primary', 'primary']
      : ['accent', 'primary', hot('stitchGlint')],
    alpha: flat ? 1 : fall(0.55, ease.out),
    glow: soft ? 0.95 : 0,
    segments: 20,
  });

  // Soft warm highlight light centred on the stitched grip seam as the sheen glides across.
  fx.light({
    name: 'stitchGlint',
    at: shineStart,
    dur: shineDur,
    pos: alongStick(capB, angBBase, 0.52, seamOff),
    color: 'accent',
    intensity: (u) => (0.5 + 0.55 * shine) * Math.sin(clamp01(u) * Math.PI),
    radius: L * 1.9,
  });

  // ---- 5. Tactile grip compression wave (`gripWave`, `space: 'ground'`): opposing curved pressure contours.
  const waveAt = Math.max(0.12, tPeak - 0.14);
  const waveDur = Math.min(0.40, bodyEnd - waveAt - 0.06);
  const waveBaseSize = L * (0.36 + 0.14 * dent) * (0.85 + 0.2 * thick);
  fx.shape(gripPressureWave, {
    name: 'gripWave',
    at: waveAt,
    dur: waveDur,
    space: 'ground',
    pos: (u) => alongStick(capB, angBAt(waveAt + u * waveDur), 0.52),
    size: [waveBaseSize * 1.12, waveBaseSize * 0.98],
    rot: (u) => angBAt(waveAt + u * waveDur),
    color: own('gripWave') ? 'primary' : 'accent',
    color2: hot('gripWave'),
    alpha: flat ? 1 : fall(0.42, ease.out),
    glow: soft ? 0.8 : 0,
    p: {
      spread: calm ? ramp(0.32, 0.52, ease.outCubic) : ramp(0.28, 0.74, ease.outCubic),
      width: keys([0, 0.05], [0.24, 0.17 * Math.min(1.35, chunk) * (0.72 + 0.3 * dent)], [0.9, 0]),
      span: ramp(0.54, 0.88, ease.outCubic),
    },
  });

  // ---- 6. Fine mat chalk & foam dust specks (`foamDust`, `space: 'view'`): puffed upward off the mat, settling under gravity.
  const dustCount = Math.round(fx.p.matDust);
  if (dustCount >= 1) {
    const dustAt = Math.max(0.15, tPeak - 0.06);
    const dustEmit = 0.12;
    const avail = Math.max(0.18, DURATION - dustAt - dustEmit - (pixel ? 0.09 : 0.04));
    const maxLife = Math.min(pixel ? 0.40 : 0.52, avail);
    const minLife = Math.min(0.24, maxLife * 0.62);
    const gripStart = alongStick(capB, angBBase, 0.25);
    const gripEnd = alongStick(capB, angBBase, 0.78);

    fx.sprites({
      name: 'foamDust',
      sprite: 'mote',
      count: dustCount * fx.intensity,
      at: dustAt,
      emit: dustEmit,
      life: [minLife, maxLife],
      from: { shape: 'line', from: gripStart, to: gripEnd },
      dir: Math.PI * 0.5,
      spread: 2.2,
      speed: calm ? [0.35, 0.75] : [0.85 * (L / 1.45), 1.95 * (L / 1.45)],
      // Real downward gravity so puffed mat chalk & foam specks arc upward off the mat and settle back down.
      gravity: 3.3,
      drag: 2.0,
      size: flat ? [0.048, 0.074] : [0.068, 0.115],
      sizeOver: pixel
        ? keys([0, 0.55], [0.18, 1], [0.75, 0.8], [1, 0])
        : keys([0, 0.3], [0.16, 1], [0.78, 0.72], [1, 0]),
      alphaOver: pixel ? undefined : fall(0.5, ease.out),
      color: own('foamDust')
        ? ['primary', 'secondary']
        : [hot('foamDust'), 'accent', 'secondary'],
      glow: soft ? 0.72 : 0,
    });
  }

  // ---- Tactile audio & subtle grip feel.
  fx.sound('pop', { at: tPeak * 0.92, pitch: 0.75 + 0.15 * dent, volume: 0.5 });
  fx.sound('sparkle', { at: shineStart + shineDur * 0.35, pitch: 1.15, volume: 0.36 });
  fx.sound('sweep', { at: shineStart + shineDur * 0.15, pitch: 0.95, volume: 0.32 });
  if (!calm) {
    fx.feel({ at: tPeak, shake: 0.025, zoom: 0.014 });
  }
}

export default defineEffect({
  id: 'ambient.nunchaku-whirl-arcs',
  title: 'Nunchaku Whirl Arcs',
  category: 'ambient',
  use: 'A pair of foam-wrapped practice sticks rests on a training mat; as a hand closes around the grip, the padded foam dents softly and a pale highlight slides along the stitching. Place on a weapon rack, mat or item pedestal.',
  find: {
    en: [
      'nunchaku',
      'practice sticks',
      'foam grip',
      'padded weapon',
      'training mat',
      'stitch highlight',
      'dojo gear',
      'martial arts prop',
    ],
    zh: ['双节棍', '泡棉护套', '训练垫', '握柄凹陷', '缝线高光', '练功器材'],
  },
  events: ['ui.ready', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  extent: 2.05,
  // At max stickLength (2.05), splayAngle (0.78), foamThickness (1.55), dentDepth (1.8), matDust (32):
  // mat reaches ~2.45 wide and puffed dust settles within ~3.2 units.
  extentMax: 3.2,
  elemental: true,
  source: 'nunchaku-whirl-arcs/foam-wrapped-nunchaku-grip',
  params: {
    foamThickness: {
      default: 1.0,
      min: 0.65,
      max: 1.55,
      about: 'Padded thickness of the foam wraps around each practice stick: 0.65 slim wraps, 1.55 plush training foam.',
    },
    gripWear: {
      default: 0.35,
      min: 0,
      max: 1.0,
      about: 'Scuffing and matte wear across the foam wrap: 0 is brand-new bright foam, 1 is heavily broken-in grip texture.',
    },
    stitchShine: {
      default: 1.0,
      min: 0.3,
      max: 1.8,
      about: 'Strength and width of the sliding highlight gliding along the stitched foam seam.',
    },
    dentDepth: {
      default: 1.0,
      min: 0.3,
      max: 1.8,
      about: 'How deeply the foam compresses inward and pulses outward as the hand closes around the grip.',
    },
    stickLength: {
      default: 1.45,
      min: 0.95,
      max: 2.05,
      about: 'Length of each padded practice stick in units; scales the pair, linking chain and training mat together.',
    },
    splayAngle: {
      default: 0.42,
      min: 0.18,
      max: 0.78,
      about: 'Spread angle in radians between the resting stick and gripped stick on the mat.',
    },
    squeezeTime: {
      default: 0.45,
      min: 0.25,
      max: 0.68,
      about: 'Normalized point in the play when the hand squeeze peaks and the stitch highlight sweeps across the grip.',
    },
    matDust: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Fine mat chalk and foam specks puffed out as the grip compresses and settling under gravity; 0 for none.',
    },
  },
  variants: {
    dojoFresh: {
      about: 'Brand-new crimson and ivory training foam: plush padding, spotless wrap and a vivid sliding stitch gleam.',
      colors: ['#e84a5f', '#732234', '#ffd166'],
      params: { foamThickness: 1.4, gripWear: 0.05, stitchShine: 1.55, dentDepth: 1.25, matDust: 8 },
    },
    wornClub: {
      about: 'Well-used gym practice sticks: scuffed ochre and slate foam, deep grip squeeze and a cloud of mat chalk.',
      colors: ['#d49a4a', '#4a5568', '#f0c987'],
      speed: 0.85,
      params: { gripWear: 0.95, dentDepth: 1.65, foamThickness: 1.15, stitchShine: 0.6, matDust: 28 },
    },
    cobaltDrill: {
      about: 'Slim cobalt speed-practice sticks: narrow firm foam splayed wide with a brisk squeeze and no ground mat.',
      colors: ['#3b82f6', '#1e3a8a', '#67e8f9'],
      speed: 1.25,
      params: { foamThickness: 0.72, splayAngle: 0.7, squeezeTime: 0.34, stitchShine: 1.4, matDust: 10 },
      parts: { mat: { off: true } },
    },
    quietMat: {
      about: 'A calm close-up: soft sage foam resting close together with a slow gentle stitch gleam and no pressure ripples.',
      colors: ['#52b788', '#1b4332', '#d8f3dc'],
      speed: 0.8,
      params: { splayAngle: 0.22, foamThickness: 1.25, dentDepth: 0.65, stitchShine: 1.15, matDust: 0 },
      parts: { gripWave: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
