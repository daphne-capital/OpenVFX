import { clamp01, defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { barrelGrid, barrelRim, barrelWarp, domeGlint } from '../../shapes/screen-fisheye-barrel-bulge.ts';

type Params =
  | 'swellStrength'
  | 'pulseRate'
  | 'rimFalloff'
  | 'gridDensity'
  | 'lineWidth'
  | 'rimGlow'
  | 'moteRate';

/** Two seconds: a whole number of drawings in both 15 fps (toon) and 12 fps (pixel) themes. */
const PERIOD = 2;
const RELEASE = 0.5;
const UP = Math.PI / 2;

/** Clean solid shrink curve over the release so flat and pixel themes exit without ghosts or checkerboards. */
function closeShrink(flat: boolean): (e: number) => number {
  return (e) => {
    const x = clamp01(e / 0.74);
    if (x >= 1) return 0;
    const s = 1 - ease.in(x);
    return flat && s < 0.16 ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const strength = fx.p.swellStrength * (0.75 + 0.25 * k);
  const pulses = Math.round(fx.p.pulseRate);
  const falloff = fx.p.rimFalloff;
  const density = fx.p.gridDensity;
  const lineW = fx.p.lineWidth * (0.85 + 0.15 * fx.look.chunk);
  const rimW = fx.p.rimGlow * (0.85 + 0.15 * fx.look.chunk);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  // Seamless rounded bulge wave: swells outward in the middle and eases back flat at every loop wrap.
  const breath = pulse(pulses);
  const swellAt = (u: number): number => (calm ? strength * 0.42 : strength * (0.1 + 0.9 * breath(u)));
  const shrink = closeShrink(flat);
  const closeFalloff = (e: number): number => Math.max(0.04, 1 - ease.in(clamp01(e / 0.74)));
  const closeAlpha = (e: number): number => 1 - ease.out(clamp01(e / 0.78));

  // ---- 1. True scene-image fisheye barrel warp (magnifies the picture behind the effect; shares 'dome' part).
  fx.post(barrelWarp, {
    name: 'dome',
    anchored: true,
    fallback: 'none',
    p: {
      strength: swellAt,
      falloff,
    },
    close: {
      p: { strength: shrink, falloff: closeFalloff },
      alpha: closeAlpha,
    },
  });

  // ---- 2. Whole-screen bowed optical barrel grid: lines push apart near the centre and bow smoothly toward the rim.
  fx.post(barrelGrid, {
    name: 'grid',
    anchored: true,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    alpha: flat ? 0.92 : 0.78,
    p: {
      swell: swellAt,
      falloff,
      density,
      width: lineW,
      px,
    },
    close: {
      p: {
        width: shrink,
        falloff: closeFalloff,
        swell: keys([0, 1], [0.55, 0]),
      },
      alpha: closeAlpha,
    },
  });

  // ---- 3. Curved fisheye dome rim collar & glass meniscus crescent framing the swelling bulge.
  fx.post(barrelRim, {
    name: 'rim',
    anchored: true,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: calm ? (flat ? 0.85 : 0.54) : (flat ? 0.95 : 0.88),
    p: {
      swell: swellAt,
      falloff,
      width: calm ? rimW * 0.72 : rimW,
      px,
    },
    close: {
      p: {
        width: shrink,
        falloff: closeFalloff,
        swell: keys([0, 1], [0.55, 0]),
      },
      alpha: closeAlpha,
    },
  });

  // ---- 4. Central convex dome lens focus ring & specular glass crescent swelling over the bulge apex.
  const baseDome = (0.72 + 0.58 * falloff) * k;
  fx.shape(domeGlint, {
    name: 'dome',
    size: (u) => baseDome * (0.86 + 0.28 * clamp01(swellAt(u) / 1.1)),
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    alpha: flat ? 1 : (u) => 0.62 + 0.32 * clamp01(swellAt(u) / 1.1),
    glow: 0.68,
    p: {
      radius: (u) => 0.58 + 0.14 * clamp01(swellAt(u) / 1.1),
      width: (u) => (0.095 + 0.025 * fx.look.chunk) * (0.75 + 0.35 * rimW * 0.55) * (0.85 + 0.25 * clamp01(swellAt(u) / 1.1)),
      sheen: 0.9,
    },
    close: { size: shrink },
  });
  fx.light({
    name: 'dome',
    color: 'accent',
    intensity: (u) => 0.65 + 0.55 * clamp01(swellAt(u) / 1.1),
    radius: 3.4 * k,
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // ---- 5. Subtle buoyant optical dust motes drifting across the curved glass (max life 1.0 divides PERIOD = 2).
  if (fx.p.moteRate >= 0.5) {
    const moteR = Math.min(2.1, falloff * 1.45) * k;
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.moteRate * fx.intensity,
      life: [0.55, 1.0],
      from: { shape: 'disc', r: moteR },
      dir: UP,
      spread: 2.6,
      speed: [0.22, 0.55],
      gravity: -0.55,
      drag: 1.6,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.2 },
      size: [0.06 * k, 0.11 * k],
      sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.78, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.16, 0.32),
      color: ['core', 'accent', 'secondary'],
      glow: 0.9,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- Optical glass hum & settle audio.
  fx.sound('sweep', { at: 0.02, pitch: 0.9, volume: 0.45 });
  fx.sound('portal', { loop: true, pitch: 0.72 + 0.14 * pulses, volume: 0.32 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.85, volume: 0.5 });
}

export default defineEffect({
  id: 'screen.fisheye-barrel-bulge',
  title: 'Fisheye Barrel Bulge',
  category: 'screen',
  source: 'fisheye-barrel-bulge/barrel-centre-swell-pulse',
  use: 'A looping whole-screen fisheye barrel bulge that swells outward from the centre, bowing optical grid lines and warping the scene behind it before easing flat again. Place at the screen centre or focal point.',
  find: {
    en: ['fisheye', 'barrel bulge', 'lens distortion', 'screen warp', 'convex lens', 'bulge pulse', 'grid warp', 'peephole'],
    zh: ['鱼眼畸变', '桶形鼓胀', '镜头扭曲', '屏幕凸起', '网格弯曲', '呼吸镜头'],
  },
  events: ['world.quake', 'debuff.confuse', 'ui.target'],
  needs: ['scene-image'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 3.0,
  extentMax: 3.2,
  elemental: true,
  params: {
    swellStrength: {
      default: 0.72, min: 0.2, max: 1.25,
      about: 'How strongly the centre bulges outward, magnifying the scene and bowing the optical grid lines.',
    },
    pulseRate: {
      default: 1, min: 1, max: 3,
      about: 'Whole swell-and-settle pulses per 2 s loop; rounded to a whole number so the loop never jumps.',
    },
    rimFalloff: {
      default: 1.05, min: 0.65, max: 1.55,
      about: 'Radius of the fisheye dome collar and how far toward the screen edges the barrel bulge reaches.',
    },
    gridDensity: {
      default: 4.5, min: 2.5, max: 8,
      about: 'Number of optical calibration grid divisions across the bulging lens.',
    },
    lineWidth: {
      default: 0.045, min: 0.02, max: 0.095,
      about: 'Thickness of the bowed barrel grid lines.',
    },
    rimGlow: {
      default: 1.0, min: 0.3, max: 1.8,
      about: 'Thickness and prominence of the curved fisheye rim collar and glass crescent.',
    },
    moteRate: {
      default: 8, min: 0, max: 24,
      about: 'Buoyant optical dust motes drifting across the curved lens per second; 0 for none.',
    },
  },
  variants: {
    peephole: {
      about: 'A tight brass door spyhole with strong curvature, a heavy amber rim collar and a dense bowed grid.',
      colors: ['#ffbe42', '#7a3f12', '#fff0a8', '#ffffff'],
      params: { rimFalloff: 0.75, swellStrength: 1.15, gridDensity: 6, rimGlow: 1.55, moteRate: 4 },
    },
    aquaDome: {
      about: 'An underwater bubble dome in cyan and indigo pulsing twice per loop with buoyant shimmering motes.',
      colors: ['#38e8ff', '#1b4799', '#8cfff5', '#ffffff'],
      params: { pulseRate: 2, swellStrength: 0.9, rimFalloff: 1.3, gridDensity: 3.5, moteRate: 20 },
    },
    crtGlass: {
      about: 'A vintage green phosphor monitor glass with a gentle curve, fine dense grid lines and no central focus dome.',
      colors: ['#52ff88', '#155930', '#c4ff6e', '#ffffff'],
      params: { swellStrength: 0.45, gridDensity: 7.5, lineWidth: 0.03, rimFalloff: 1.4, moteRate: 0 },
      parts: { dome: { off: true } },
    },
    shockLens: {
      about: 'A dramatic rapid-pulsing magenta warp lens with bold thick grid lines and a broad glowing rim.',
      colors: ['#ff4db8', '#4f1b82', '#ffd24d', '#ffffff'],
      params: { pulseRate: 3, swellStrength: 1.2, lineWidth: 0.08, rimGlow: 1.65 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
