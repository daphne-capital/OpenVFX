import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { shutterFrame, silkCurtain } from '../../shapes/tech-focal-plane-curtain-sweep.ts';

type Params =
  | 'rippleCount'
  | 'tensionSlack'
  | 'curtainSheen'
  | 'frameWidth'
  | 'frameHeight'
  | 'slitWidth'
  | 'sparks'
  | 'motes';

// One second: exact whole frames in stepped themes (15 at 15 fps toon, 12 at 12 fps pixel).
const DUR = 1.0;
const ROOM = 1.22;

function make(fx: Fx<Params>, calm: boolean): void {
  const ripN = calm ? Math.min(3, Math.round(fx.p.rippleCount)) : Math.round(fx.p.rippleCount);
  const slack = fx.p.tensionSlack * (calm ? 0.25 : 1);
  const sheen = fx.p.curtainSheen;
  const fw = fx.p.frameWidth;
  const fh = fx.p.frameHeight;
  const slitW = fx.p.slitWidth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Frame open -> taut hold -> crisp clean shut before DUR = 1.0 (zero ghosts).
  const frameEnv = (u: number): number => {
    if (u < 0.12) return 0.28 + 0.72 * ease.outBack(u / 0.12);
    if (u < 0.80) return 1;
    const c = 1 - ease.in(clamp01((u - 0.80) / 0.17));
    return flat && c < 0.22 ? 0 : c;
  };
  const CURTAIN_DUR = 0.94;
  const SWEEP_AT = 0.06;
  const SWEEP_DUR = 0.66;
  const sweepProg = (u: number): number => ease.inOut(clamp01((u * CURTAIN_DUR - SWEEP_AT) / SWEEP_DUR));

  // Pad quads by 1.32 so outer shutter halo never touches quad edges.
  const quadW = fw * 1.32 * k;
  const quadH = fh * 1.32 * k;

  // ---- 1. Taut silk curtain with travelling tension ripples & sweeping exposure slit.
  if (soft) {
    fx.shape(glow, {
      name: 'curtain',
      at: 0.04,
      dur: 0.88,
      size: [(u) => quadW * 0.95 * frameEnv(u), (u) => quadH * 0.95 * frameEnv(u)],
      color: 'secondary',
      color2: 'primary',
      glow: 0.65,
      alpha: (u) => (0.2 + 0.2 * sheen) * fade(0.12, 0.22)(u),
      p: { power: 1.8 },
    });
  }
  fx.shape(silkCurtain, {
    name: 'curtain',
    at: 0,
    dur: 0.94,
    size: [(u) => quadW * frameEnv(u), (u) => quadH * frameEnv(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.75,
    alpha: flat ? 1 : fade(0.08, 0.14),
    p: {
      sweep: sweepProg,
      ripples: ripN,
      slack,
      sheen,
      slit: slitW / Math.max(fw, 0.5),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Brass/optical shutter frame with guide rails & glowing corner stop pins.
  fx.shape(shutterFrame, {
    name: 'frame',
    at: 0,
    dur: 0.94,
    size: [(u) => quadW * frameEnv(u), (u) => quadH * frameEnv(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.7,
    alpha: flat ? 1 : fade(0.08, 0.14),
    p: {
      width: Math.max(0.068 * Math.sqrt(chunk), pix ? 0.095 : 0.068),
      sheen,
      sweep: sweepProg,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Sweeping vertical focal-plane light slit ribbon, locked exactly to silkCurtain's slitX and tension bow.
  const innerW = quadW * 0.62;
  const innerH = quadH * 0.56;
  const slitPath = (s: number, u: number): Vec2 => {
    const sw = ease.inOut(u);
    const baseX = -innerW + 2 * innerW * sw;
    const yNorm = s * 2 - 1;
    const bow = slack * 0.20 * quadW * (1 - yNorm * yNorm) * Math.sin(sw * Math.PI);
    return [baseX + bow, yNorm * innerH];
  };
  const slitWidthEnv = (u: number): number => {
    if (u < 0.12) return ease.outCubic(u / 0.12);
    if (u < 0.82) return 0.9 + 0.15 * Math.sin(u * Math.PI);
    const c = 1 - ease.in(clamp01((u - 0.82) / 0.18));
    return flat && c < 0.22 ? 0 : c;
  };
  const slitAlphaEnv = (u: number): number => (slitWidthEnv(u) > 0.005 ? 1 : 0);

  if (soft) {
    fx.ribbon({
      name: 'slit',
      at: SWEEP_AT,
      dur: SWEEP_DUR,
      path: slitPath,
      width: (u) => slitW * (2.2 + 0.65 * sheen) * k * slitWidthEnv(u),
      taper: (s) => 0.75 + 0.25 * Math.sin(s * Math.PI),
      color: ['secondary', 'accent', 'core'],
      alpha: (u) => (0.4 + 0.22 * sheen) * fade(0.1, 0.16)(u),
      glow: 1,
      segments: 18,
    });
  }
  fx.ribbon({
    name: 'slit',
    at: SWEEP_AT,
    dur: SWEEP_DUR,
    path: slitPath,
    width: (u) => Math.max(slitW * (flat ? Math.max(1.1, chunk * 0.75) : 1), pix ? 0.12 : 0) * k * slitWidthEnv(u),
    taper: (s) => 0.8 + 0.2 * Math.sin(s * Math.PI),
    color: ['accent', 'core', 'accent'],
    alpha: slitAlphaEnv,
    glow: 0.95,
    segments: 18,
  });

  // ---- 4. Far-edge soft vertical light fold & stop-pin catch pulse where the curtain lands (finishes before frame shuts).
  const foldAt = 0.56;
  const foldDur = 0.24;
  const foldPeak = (0.42 + 0.56 * fh + 0.18 * sheen) * k;
  const foldPos: Vec2 = [innerW * 0.96, 0];
  if (soft) {
    fx.shape(glow, {
      name: 'edgeFold',
      at: foldAt,
      dur: foldDur,
      pos: foldPos,
      size: [foldPeak * 0.45, foldPeak * 1.1],
      color: 'accent',
      color2: 'core',
      glow: 0.95,
      alpha: keys([0, 0], [0.22, 0.78], [1, 0]),
      p: { power: 1.75 },
    });
  }
  if (flat) {
    fx.shape(solidRing, {
      name: 'edgeFold',
      at: foldAt,
      dur: foldDur,
      pos: foldPos,
      size: [foldPeak * 0.52, foldPeak * 0.98],
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.24, 0.92, ease.outCubic),
        width: keys([0, 0.095 * chunk], [0.28, 0.08 * chunk], [0.88, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'edgeFold',
      at: foldAt,
      dur: foldDur,
      pos: foldPos,
      size: [foldPeak * 0.52 * ROOM, foldPeak * 0.98 * ROOM],
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: keys([0, 0], [0.18, 0.8], [1, 0]),
      p: {
        radius: ramp(0.24 / ROOM, 0.92 / ROOM, ease.outCubic),
        width: ramp(0.11 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 0.85,
      },
    });
  }

  // ---- 5. Spring-release metallic sparks snapping off top and bottom guide rails (real gravity).
  fx.sprites({
    name: 'sparks',
    at: 0.06,
    sprite: 'spark',
    count: fx.p.sparks * 0.6 * fx.intensity,
    emit: 0.48,
    life: [0.18, 0.34],
    from: { shape: 'line', from: [-innerW, innerH], to: [innerW, innerH] },
    dir: 0,
    spread: 1.1,
    speed: [1.3, 3.2],
    gravity: 3.6,
    drag: 2.6,
    size: [0.05, 0.085],
    aspect: [2.0, 3.6],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.65], [1, 0]) : fall(0.25),
    alphaOver: pix ? undefined : fade(0.08, 0.32),
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });
  fx.sprites({
    name: 'sparks',
    at: 0.08,
    sprite: 'spark',
    count: fx.p.sparks * 0.4 * fx.intensity,
    emit: 0.46,
    life: [0.18, 0.32],
    from: { shape: 'line', from: [-innerW, -innerH], to: [innerW, -innerH] },
    dir: 0,
    spread: 1.0,
    speed: [1.2, 2.8],
    gravity: 3.4,
    drag: 2.6,
    size: [0.05, 0.08],
    aspect: [2.0, 3.4],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.65], [1, 0]) : fall(0.25),
    alphaOver: pix ? undefined : fade(0.08, 0.32),
    color: ['core', 'accent', 'primary'],
    glow: 1,
  });

  // ---- 6. Optical dust motes catching the sweeping light slit (real negative buoyancy gravity).
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      at: 0.10,
      sprite: 'mote',
      count: fx.p.motes * fx.intensity,
      emit: 0.44,
      life: [0.20, 0.36],
      from: { shape: 'box', w: innerW * 1.7, h: innerH * 1.4 },
      dir: 0,
      spread: 1.8,
      speed: [0.3, 0.95],
      gravity: -1.5,
      drag: 1.8,
      size: [0.055, 0.10],
      sizeOver: pix
        ? keys([0, 0.35], [0.2, 1], [0.74, 0.7], [1, 0])
        : keys([0, 0.25], [0.2, 1], [0.75, 0.7], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.34),
      color: ['accent', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 7. Ambient shutter flash light peaking mid-sweep.
  fx.light({
    name: 'light',
    at: 0.04,
    dur: 0.88,
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => (0.55 + 0.55 * sheen) * keys([0, 0], [0.35, 1.15], [0.72, 0.9], [1, 0])(u),
    radius: fw * 2.2 + fh,
  });

  fx.feel({ at: 0.07, shake: 0.06, zoom: 0.02 });
  fx.feel({ at: 0.62, shake: 0.05 });
  fx.sound('slash', { at: 0.06, volume: 0.48, pitch: 1.25 });
  fx.sound('pop', { at: 0.62, volume: 0.36, pitch: 1.3 });
}

export default defineEffect({
  id: 'tech.focal-plane-curtain-sweep',
  title: 'Focal Plane Curtain Sweep',
  category: 'tech',
  kind: 'sweep',
  objects: ['curtain', 'frame'],
  source: 'focal-plane-curtain-sweep/silk-curtain-tension-ripple',
  use: 'A taut silk focal-plane shutter blind sweeps a bright light slit across a framed aperture, sending silk tension ripples to the edge where they die in a soft fold of light. Play it on a camera, scan, or optical lock.',
  find: {
    en: [
      'focal plane',
      'curtain sweep',
      'shutter sweep',
      'silk blind',
      'slit scan',
      'camera shutter',
      'tension ripple',
      'optical sweep',
      'light slit',
    ],
    zh: ['焦平面快门', '帘幕扫光', '丝帘波纹', '狭缝扫描', '快门闪光', '光学扫描'],
  },
  events: ['ui.confirm', 'ui.select'],
  timing: 'once',
  duration: DUR,
  extent: 2.5,
  // At max params (frameWidth 2.35, frameHeight 1.65, curtainSheen 1.4), the 1.32x padded frame reaches 3.10 horizontally
  // and edgeFold / guide-rail sparks reach ~3.75 horizontally.
  extentMax: 4.1,
  elemental: true,
  params: {
    rippleCount: {
      default: 4,
      min: 1,
      max: 8,
      about: 'Number of silk tension ripples travelling across the blind; rounded to a whole number.',
    },
    tensionSlack: {
      default: 0.35,
      min: 0,
      max: 0.85,
      about: 'How much the silk curtain and sweeping light slit bow under spring release; 0 stays straight.',
    },
    curtainSheen: {
      default: 0.8,
      min: 0.2,
      max: 1.4,
      about: 'Brightness and breadth of the silk sheen bands, rail glint and edge light fold.',
    },
    frameWidth: {
      default: 1.55,
      min: 0.85,
      max: 2.35,
      about: 'Half-width of the optical shutter frame in units.',
    },
    frameHeight: {
      default: 1.05,
      min: 0.6,
      max: 1.65,
      about: 'Half-height of the optical shutter frame in units.',
    },
    slitWidth: {
      default: 0.14,
      min: 0.06,
      max: 0.3,
      about: 'Width of the bright focal-plane light slit sweeping across the aperture, in units.',
    },
    sparks: {
      default: 14,
      min: 3,
      max: 32,
      about: 'Guide-rail release sparks snapping off as the curtain sweeps.',
    },
    motes: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Luminous dust motes catching the sweeping light slit; 0 for none.',
    },
  },
  variants: {
    brassShutter: {
      about: 'A warm vintage brass shutter: taut straight sweep, rich golden sheen, five ripples and crisp rail sparks.',
      colors: ['#f5c352', '#7a4919', '#fff4c8'],
      params: { tensionSlack: 0.1, curtainSheen: 1.25, rippleCount: 5, sparks: 22 },
    },
    wideCinema: {
      about: 'A wide cyan-indigo optical sweep: broad aperture, wide glowing slit, slow pace and dense illuminated motes.',
      colors: ['#4ce6ff', '#1c3b8a', '#d4faff'],
      speed: 0.8,
      params: { frameWidth: 2.15, frameHeight: 0.9, slitWidth: 0.24, rippleCount: 6, motes: 24 },
    },
    highSpeed: {
      about: 'A rapid emerald mechanical snap: brisk sweep, narrow razor slit, zero slack and no floating motes.',
      colors: ['#54f2a6', '#156e4c', '#e6fff4'],
      speed: 1.45,
      params: { slitWidth: 0.08, tensionSlack: 0, rippleCount: 2, motes: 0 },
    },
    silkVeil: {
      about: 'A loose magenta silk curtain ripple with the outer shutter frame switched off and generous tension bow.',
      colors: ['#ff5eb8', '#681d78', '#ffd9f0'],
      params: { tensionSlack: 0.78, curtainSheen: 1.2, rippleCount: 7, slitWidth: 0.18 },
      parts: { frame: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
