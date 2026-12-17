import { clamp01, defineEffect, ease, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { desatCrest, desatVignette, desatWake, desatWash } from '../../shapes/screen-desaturation-wave.ts';

type Param =
  | 'strength'
  | 'desaturation'
  | 'angle'
  | 'radial'
  | 'feather'
  | 'crest'
  | 'wake'
  | 'vignette'
  | 'speed'
  | 'hold';

// 1.05 s sweep-in + 0.45 s default hold + 0.85 s sweep-out = 2.35 s, leaving a clean zero tail for stepped themes.
const DURATION = 2.6;

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * Normal: a luminous wave front washes across the scene (directionally along `angle` or radially outward),
 * laying down a desaturated ash/slate veil with flowing current wake and soft perimeter framing, holds briefly,
 * then washes cleanly off the scene.
 * Reduced motion: a gentle, still dissolve with the same timing and sounds, keeping scenes calm and flash-free.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.min(1.25, Math.sqrt(fx.intensity));
  const strength = Math.min(1, fx.p.strength * k);
  const sat = 1 - fx.p.desaturation;
  const angleRad = (fx.p.angle * Math.PI) / 180;
  const radial = fx.p.radial;
  const feather = fx.p.feather;
  const rip = calm ? 0.15 : 0.85;

  // Phase timings scaled cleanly inside `duration - 0.16` so stepped themes (12/15 fps) end spotless with zero pop.
  const rawIn = 1.05 / fx.p.speed;
  const rawHold = fx.p.hold;
  const rawOut = 0.85 / fx.p.speed;
  const maxSpan = fx.duration - 0.16;
  const rawTotal = rawIn + rawHold + rawOut;
  const fit = rawTotal > maxSpan ? maxSpan / rawTotal : 1;
  const inDur = rawIn * fit;
  const holdDur = rawHold * fit;
  const outDur = rawOut * fit;
  const span = inDur + holdDur + outDur;

  const u1 = inDur / span;
  const u2 = (inDur + holdDur) / span;

  // Advancing wave enters promptly (fast out, smooth glide) and clearing wave sweeps cleanly through.
  const leadCurve = (u: number): number => {
    if (u <= 0) return 0;
    if (u >= u1) return 1;
    const t = clamp01(u / Math.max(1e-4, u1));
    return 0.58 * ease.out(t) + 0.42 * ease.smooth(t);
  };
  const clrCurve = (u: number): number => {
    if (u <= u2) return 0;
    if (u >= 1) return 1;
    const t = clamp01((u - u2) / Math.max(1e-4, 1 - u2));
    return 0.5 * ease.out(t) + 0.5 * ease.smooth(t);
  };

  // Smooth fade envelope strictly 0 at both ends so nothing lingers or pops on the first/last frame.
  const env = (u: number): number => {
    if (u <= 0.002 || u >= 0.992) return 0;
    const rise = Math.min(0.08, u1 * 0.22);
    const fallStart = Math.max(u2, 1 - (1 - u2) * 0.25);
    if (u < rise) return ease.smooth(u / Math.max(1e-4, rise));
    if (u > fallStart) return ease.smooth((0.992 - u) / Math.max(1e-4, 0.992 - fallStart));
    return 1;
  };
  const calmEnv = (u: number): number => {
    if (u <= 0.002 || u >= 0.992) return 0;
    if (u < u1) return ease.inOut(u / Math.max(1e-4, u1));
    if (u > u2) return 1 - ease.inOut((u - u2) / Math.max(1e-4, 0.992 - u2));
    return 1;
  };

  const lead = calm ? 1 : leadCurve;
  const clr = calm ? 0 : clrCurve;
  const drift = calm ? 0 : ramp(0, 2.2);

  // ---- 1. Sweeping desaturation wash: drains visual vibrancy behind the front while keeping the scene legible.
  const washRecol = fx.recoloured('wash') ? 1 : 0;
  fx.post(desatWash, {
    name: 'wash',
    anchored: true,
    at: 0,
    dur: span,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: (u) => (calm ? calmEnv(u) : env(u)) * strength * (calm ? 0.50 : 0.56),
    p: {
      lead,
      clr,
      angle: angleRad,
      radial,
      feather,
      sat,
      recol: washRecol,
      rip,
      drift,
    },
  });

  // ---- 2. Flowing wash wake: elongated trailing ripples and subtle film grain inside the washed region.
  if (fx.p.wake > 0.005) {
    const wakeRecol = fx.recoloured('wake') ? 1 : 0;
    const wakeAlpha = Math.min(0.56, 0.34 * fx.p.wake) * strength;
    fx.post(desatWake, {
      name: 'wake',
      anchored: true,
      at: 0,
      dur: span,
      color: 'accent',
      color2: 'secondary',
      color3: 'core',
      alpha: (u) => (calm ? calmEnv(u) * 0.72 : env(u)) * wakeAlpha,
      p: {
        lead,
        clr,
        angle: angleRad,
        radial,
        feather,
        sat: Math.min(1, sat + 0.08),
        recol: wakeRecol,
        rip,
        drift: calm ? 0 : ramp(0, 2.6),
        calm: calm ? 1 : 0,
      },
    });
  }

  // ---- 3. Soft perimeter vignette framing the drained view as the wave covers the scene.
  if (fx.p.vignette > 0.005) {
    const vigRecol = fx.recoloured('vignette') ? 1 : 0;
    const vigAlpha = Math.min(0.72, 0.54 * fx.p.vignette) * strength;
    const innerR = calm ? 0.44 : Math.max(0.24, 0.58 - 0.22 * fx.p.vignette);
    fx.post(desatVignette, {
      name: 'vignette',
      anchored: true,
      at: 0,
      dur: span,
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: (u) => (calm ? calmEnv(u) * 0.62 : env(u)) * vigAlpha,
      p: {
        lead,
        clr,
        angle: angleRad,
        radial,
        feather,
        inner: innerR,
        outer: 1.08,
        sat,
        recol: vigRecol,
        rip,
        drift: calm ? 0 : ramp(0, 1.5),
      },
    });
  }

  // ---- 4. Sculpted luminous wave crest riding the advancing wash front and softening on the clearing pass.
  if (fx.p.crest > 0.005) {
    const crestRecol = fx.recoloured('crest') ? 1 : 0;
    const crestAlpha = Math.min(0.92, 0.68 * fx.p.crest) * strength;
    fx.post(desatCrest, {
      name: 'crest',
      anchored: true,
      flash: !calm,
      at: 0,
      dur: span,
      color: 'core',
      color2: 'accent',
      color3: 'primary',
      alpha: (u) => (calm ? calmEnv(u) * 0.52 : env(u)) * crestAlpha,
      p: {
        lead,
        clr,
        angle: angleRad,
        radial,
        feather,
        thick: Math.max(0.45, Math.min(1.6, fx.p.crest)),
        sat: Math.min(1, sat + 0.10),
        recol: crestRecol,
        rip,
        drift: calm ? 0 : ramp(0, 2.8),
        calm: calm ? 1 : 0,
      },
    });
  }

  // ---- 5. Subtle tactile feel and sweeping audio cues for wash-in and colour return.
  fx.feel(calm ? { hitstop: 35 } : { shake: 0.1, hitstop: 40 });
  fx.sound('sweep', { at: 0, pitch: 0.68, volume: 0.68 });
  fx.sound('whoosh', { at: inDur + holdDur, pitch: 1.02, volume: 0.44 });
}

export default defineEffect({
  id: 'screen.desaturation-wave',
  title: 'Desaturation wave',
  category: 'screen',
  kind: 'wash',
  objects: [],
  use: 'Wash a desaturation wave across the entire scene on a time-stop, memory shift, or dramatic turn; sweeps a luminous crest and colour-drained tide across the screen, holds briefly, then clears smoothly.',
  find: {
    en: [
      'desaturation wave',
      'desaturate scene',
      'colour drain wave',
      'color drain wave',
      'greyscale wave',
      'grayscale sweep',
      'monochrome wash',
      'colored light wave',
      'light wave washing',
      'screen wash wave',
    ],
    zh: ['去色波', '褪色波浪', '全屏去色', '黑白波纹', '失色浪潮', '彩光波浪', '画面褪色波'],
  },
  events: ['scene.change', 'player.death', 'game.over'],
  timing: 'once',
  duration: DURATION,
  extent: 4,
  elemental: true,
  params: {
    strength: {
      default: 0.72,
      min: 0.3,
      max: 1,
      about: 'How strongly the desaturation wave tints and drains the scene; keeps the scene legible even at 1.',
    },
    desaturation: {
      default: 0.74,
      min: 0,
      max: 1,
      about: 'How much colour is drained from the wave on the plain theme: 1 is stark ash monochrome, 0 keeps vivid colour.',
    },
    angle: {
      default: 0,
      min: -90,
      max: 180,
      about: 'Direction the wave washes across the screen in degrees: 0 sweeps left to right, -90 top to bottom, 180 right to left.',
    },
    radial: {
      default: 0,
      min: 0,
      max: 1,
      about: 'Wave front geometry: 0 sweeps straight across along angle, 1 expands outward radially from the effect origin.',
    },
    feather: {
      default: 0.28,
      min: 0.08,
      max: 0.65,
      about: 'Softness of the advancing and clearing wave fronts: low gives a crisp wash edge, high a wide gradual tide.',
    },
    crest: {
      default: 1,
      min: 0,
      max: 1.6,
      about: 'Strength and thickness of the luminous wave crest riding the moving front; 0 for none.',
    },
    wake: {
      default: 0.78,
      min: 0,
      max: 1.4,
      about: 'Intensity of trailing current ripples and fine film grain inside the washed region; 0 for none.',
    },
    vignette: {
      default: 0.68,
      min: 0,
      max: 1.3,
      about: 'Depth of the soft perimeter framing around the washed scene; 0 for none.',
    },
    speed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'How fast the wave sweeps across the screen and washes clear.',
    },
    hold: {
      default: 0.45,
      min: 0.15,
      max: 1.05,
      about: 'Seconds the drained wash holds across the scene before the clearing wave sweeps through.',
    },
  },
  variants: {
    coloredLight: {
      about: 'A vivid colored light wave washing across the scene: vibrant cyan, violet and magenta luminous bands with a glowing crest and no dark vignette.',
      colors: ['#22d3ee', '#7c3aed', '#f43f5e', '#fef08a'],
      params: { desaturation: 0, strength: 0.85, crest: 1.4, wake: 1.1, vignette: 0, speed: 1.12 },
    },
    monochrome: {
      about: 'A stark silver-ash monochrome drain sweeping briskly across the screen with a crisp bleached crest and dark corners.',
      colors: ['#94a3b8', '#334155', '#cbd5e1', '#f8fafc'],
      params: { desaturation: 1, strength: 0.88, crest: 1.2, speed: 1.25, vignette: 1.05, wake: 0.9 },
    },
    sepiaSweep: {
      about: 'A slow antique sepia wave drifting diagonally across the scene with warm film grain and shadowed corners.',
      colors: ['#c99e67', '#4a2e16', '#e8cfa4', '#fff3d6'],
      params: { angle: -30, desaturation: 0.22, speed: 0.72, hold: 0.85, wake: 1.15, vignette: 1.05 },
    },
    radialPulse: {
      about: 'An outward radial desaturation pulse expanding from the centre to the edges with a bold glowing front.',
      params: { radial: 1, crest: 1.32, feather: 0.32, hold: 0.65 },
    },
    prismTide: {
      about: 'A dreamy diagonal pastel light tide washing softly across the view with wide feathering and gentle shimmer.',
      colors: ['#38bdf8', '#a855f7', '#fb7185', '#fef3c7'],
      params: { angle: 35, desaturation: 0.05, feather: 0.54, speed: 0.8, crest: 1.2, vignette: 0.25 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
