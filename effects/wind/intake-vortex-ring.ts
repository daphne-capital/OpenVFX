import { bump, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { engineIntake, vortexFunnel, wetApron } from '../../shapes/wind-intake-vortex-ring.ts';

type Params =
  | 'funnelWidth'
  | 'humidityLevel'
  | 'spinRate'
  | 'intakeScale'
  | 'coilTightness'
  | 'apronRipple'
  | 'mistCount'
  | 'vaneCount';

const DURATION = 1.85;
const UP = Math.PI / 2;

/** Shared builder for full and reduced-motion versions. `calm` slows fan rotation, calms sway, and removes shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.intakeScale;
  const sqrtS = Math.sqrt(S);
  const fw = fx.p.funnelWidth;
  const hum = fx.p.humidityLevel;
  const spin = calm ? fx.p.spinRate * 0.25 : fx.p.spinRate;
  const tight = fx.p.coilTightness;
  const ripple = fx.p.apronRipple;
  const mistCount = fx.p.mistCount;
  const vanes = Math.round(fx.p.vaneCount);
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const solid = flat ? 1 : 0;

  // Vertical layout: circular engine intake mouth above, wet concrete apron below, vortex funnel bridging them.
  const intakePos: Vec2 = [0, 0.56 * S];
  const apronPos: Vec2 = [0, -0.74 * S];
  const funnelPos: Vec2 = [0, -0.08 * S];

  // Clean pop-in and shrink-out envelope so flat and pixel themes leave zero ghosts before end.
  const stageEnv = (u: number): number => {
    if (u < 0.08) return 0.25 + 0.75 * ease.outCubic(u / 0.08);
    if (u > 0.87) return Math.max(0, 1 - ease.in((u - 0.87) / 0.13));
    return 1;
  };
  // Funnel tightening envelope: thin thread curls up 0.08..0.44, tightens into full funnel 0.44..0.95, holds, then shrinks.
  const funnelForm = (u: number): number => {
    const t = u * 1.78;
    if (t < 0.06) return 0;
    if (t < 0.42) return 0.22 * ease.outCubic((t - 0.06) / 0.36);
    if (t < 0.96) return 0.22 + 0.78 * ease.inOut((t - 0.42) / 0.54);
    if (t > 1.54) return Math.max(0, 1 - ease.in((t - 1.54) / 0.24));
    return 1;
  };
  // Cumulative spool angle: starts gently at idle and accelerates quadratically as the fan spools up.
  const spoolTurns = (u: number): number => spin * (0.45 * u + 2.4 * u * u);

  // ---- 1. Wet dawn concrete apron patch with concentric suction ripples beneath the vortex foot.
  fx.shape(wetApron, {
    name: 'apron', at: 0, dur: 1.78, pos: apronPos,
    size: [(u) => 1.08 * S * (0.78 + 0.22 * ripple) * stageEnv(u), (u) => 0.42 * S * (0.78 + 0.22 * ripple) * stageEnv(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: flat ? 0.05 : 0.25,
    p: { ripple, phase: (u) => spoolTurns(u) * 0.55, humid: hum, solid },
  });

  // ---- 2. Circular jet-engine intake cowl with spinning fan vanes and gleaming bevel lip.
  fx.shape(engineIntake, {
    name: 'intake', at: 0, dur: 1.78, pos: intakePos,
    size: (u) => 0.72 * S * stageEnv(u),
    color: 'secondary', color2: 'primary', color3: 'accent', glow: flat ? 0.08 : 0.22,
    p: { angle: (u) => spoolTurns(u) * TAU, vanes, humid: (u) => hum * funnelForm(u), solid },
  });

  // ---- 3. Humid dawn condensation funnel rising from wet concrete into the spinning intake lip.
  fx.shape(vortexFunnel, {
    name: 'funnel', at: 0, dur: 1.78, pos: funnelPos,
    size: [(u) => 0.95 * S * stageEnv(u), (u) => 0.84 * S * stageEnv(u)],
    color: 'primary', color2: 'core', color3: 'accent', glow: flat ? 0.12 : 0.72,
    p: { width: fw, humid: hum, form: funnelForm, spin: spoolTurns, solid, calm: calm ? 1 : 0 },
  });

  // ---- 4. Two opposing helical condensation mist ribbons winding up the outer funnel into the intake lip.
  const turns = 1.6 + 1.4 * tight;
  const ribbonWidth = (u: number): number => {
    const t = u * 1.50;
    const grow = ease.outCubic(Math.min(1, t / 0.35));
    const shut = t > 1.24 ? Math.max(0, 1 - ease.in((t - 1.24) / 0.26)) : 1;
    return (0.048 + 0.032 * hum) * S * grow * shut;
  };
  for (let side = 0; side < 2; side += 1) {
    const offset = side * Math.PI;
    fx.ribbon({
      name: 'coils', at: 0.22, dur: 1.50, segments: 56,
      path: (s, u) => {
        const tLayer = 0.22 + u * 1.50;
        const formNow = funnelForm(Math.min(1, tLayer / 1.78));
        const y = (-0.72 + 1.18 * s) * S;
        const rBase = (0.09 + 0.07 * fw) * S;
        const rFlare = (0.20 + 0.11 * fw) * S * s * s;
        const rad = Math.min(0.06 * S + (rBase + rFlare) * formNow, 0.46 * S);
        const theta = s * turns * TAU - spoolTurns(u) * TAU * 1.25 + offset;
        return [Math.cos(theta) * rad, y + Math.sin(theta) * rad * 0.15];
      },
      head: (u) => ease.outCubic(Math.min(1, u / 0.38)),
      tail: (u) => (u > 0.78 ? ease.in((u - 0.78) / 0.22) : 0),
      width: ribbonWidth,
      taper: (s) => Math.sin(s * Math.PI) ** 0.65,
      color: ['accent', 'core', 'primary'],
      alpha: flat ? 1 : keys([0, 0], [0.16, 0.82], [0.82, 0.78], [1, 0]),
      glow: flat ? 0.15 : 0.85,
    });
  }

  // ---- 5. Lifted humid mist droplets & fine apron grit spiralling upward into the intake (real negative gravity).
  if (mistCount > 0) {
    const moteSize = pix ? keys([0, 0.4], [0.18, 1], [0.75, 0.75], [1, 0]) : bump(0.32);
    const moteAlpha = pix ? undefined : fade(0.14, 0.36);

    fx.sprites({
      name: 'mist', at: 0.30, emit: 0.78, sprite: 'mote', count: Math.max(2, Math.round(mistCount * 0.65 * k)),
      life: [0.42, 0.68], from: { shape: 'ring', r: 0.42 * S * (0.75 + 0.25 * fw), at: apronPos },
      dir: UP, spread: 0.55, speed: [0.42 * sqrtS, 0.92 * sqrtS], gravity: -(calm ? 1.2 : 2.35) * sqrtS, drag: 1.2,
      size: [0.06 * S, 0.105 * S], sizeOver: moteSize, alphaOver: moteAlpha,
      ...(calm ? {} : { wobble: { amp: 0.12 * S * fw, freq: 2.6 + spin * 0.8 } }),
      color: ['core', 'primary', 'accent'], glow: 0.88,
    });

    fx.sprites({
      name: 'mist', at: 0.36, emit: 0.72, sprite: 'spark', count: Math.max(2, Math.round(mistCount * 0.35 * k)),
      life: [0.34, 0.58], from: { shape: 'disc', r: 0.36 * S, at: apronPos },
      dir: UP, spread: 0.42, speed: [0.65 * sqrtS, 1.35 * sqrtS], gravity: -(calm ? 1.3 : 2.55) * sqrtS, drag: 1.0,
      size: [0.042 * S, 0.072 * S], aspect: [1.8, 3.2], sizeOver: moteSize, alphaOver: moteAlpha,
      ...(calm ? {} : { wobble: { amp: 0.10 * S * fw, freq: 3.0 } }),
      color: ['core', 'accent', 'primary'], glow: 0.92,
    });
  }

  // ---- 6. Cool humid dawn light reflecting off the intake lip as the funnel forms.
  fx.light({
    name: 'light', at: 0.15, dur: 1.56, pos: intakePos, color: 'primary',
    intensity: (u) => 1.05 * hum * fade(0.32, 0.24)(u), radius: 2.8 * S,
  });

  // ---- Timed sounds and subtle turbine rumble feel.
  fx.sound('charge', { at: 0.08, volume: 0.38, pitch: 0.62 + 0.18 * Math.min(2, spin) });
  fx.sound('whoosh', { at: 0.44, volume: 0.52, pitch: 0.85 + 0.15 * Math.min(2, spin) });
  if (!calm) {
    fx.feel({ at: 0.52, shake: 0.045 * Math.min(1.6, spin), zoom: 0.016 });
  }
}

export default defineEffect({
  id: 'wind.intake-vortex-ring',
  title: 'Intake Vortex Ring',
  category: 'wind',
  kind: 'vortex',
  objects: ['apron', 'intake'],
  use: 'An engine spools up on a humid dawn apron: a thin white thread curls up from the wet concrete and tightens into a standing condensation funnel feeding the spinning intake lip.',
  find: {
    en: [
      'intake vortex',
      'jet vortex',
      'condensation funnel',
      'turbine intake',
      'humid vortex',
      'apron whirl',
      'suction funnel',
      'engine spool up',
      'air vortex',
    ],
    zh: ['进气口涡流', '发动机进气涡旋', '凝结漏斗云', '涡扇进气', '水汽涡流', '地面吸入旋涡'],
  },
  events: ['charge.release', 'dash', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 1.8,
  center: [0, 0.04],
  // At max intakeScale 1.45, funnelWidth 1.75, apronRipple 1.85 and mistCount 28, all layers stay inside 2.8 units.
  extentMax: 2.8,
  elemental: true,
  source: 'intake-vortex-ring/humid-dawn-funnel-birth',
  params: {
    funnelWidth: {
      default: 1.0, min: 0.55, max: 1.75,
      about: 'Width of the tightened condensation funnel and flared bell at the intake lip.',
    },
    humidityLevel: {
      default: 1.0, min: 0.45, max: 1.85,
      about: 'Density and brightness of the condensed vapour column, mist coils and apron sheen.',
    },
    spinRate: {
      default: 1.0, min: 0.4, max: 2.4,
      about: 'Rotational speed of the spooling fan blades, helical vapour bands and swirling coils.',
    },
    intakeScale: {
      default: 1.0, min: 0.65, max: 1.45,
      about: 'Overall scale of the engine intake cowl, condensation funnel and wet apron in units.',
    },
    coilTightness: {
      default: 1.0, min: 0.5, max: 1.85,
      about: 'How tightly the outer condensation mist ribbons wind around the vortex column.',
    },
    apronRipple: {
      default: 1.0, min: 0.35, max: 1.85,
      about: 'Strength and reach of the wet suction ripples circling the concrete apron beneath the funnel.',
    },
    mistCount: {
      default: 14, min: 0, max: 28,
      about: 'Lifted humid droplets and apron flecks spiralling upward into the intake; 0 for none.',
    },
    vaneCount: {
      default: 10, min: 6, max: 16,
      about: 'Number of spinning fan blades visible inside the engine intake mouth; rounded to a whole number.',
    },
  },
  variants: {
    monsoon: {
      about: 'Heavy tropical humidity: a thick, dense condensation funnel with wide wet apron ripples and rich swirling mist.',
      colors: ['#7ad8ff', '#1e4a7a', '#d8f6ff'],
      params: { funnelWidth: 1.65, humidityLevel: 1.75, apronRipple: 1.65, mistCount: 26 },
      intensity: 1.2,
    },
    dryIdle: {
      about: 'Low humidity at idle: a slender delicate thread, slow fan vanes and no lifted mist.',
      params: { funnelWidth: 0.6, humidityLevel: 0.5, spinRate: 0.45, mistCount: 0 },
      parts: { mist: { off: true } }, speed: 0.78, volume: 0.6,
    },
    dawnAmber: {
      about: 'Low morning sunlight catching the humid funnel in warm gold and peach over a deep slate apron.',
      colors: ['#ffb05c', '#3c2e59', '#ffe8a3'],
      params: { humidityLevel: 1.35, coilTightness: 1.45, spinRate: 1.35 },
    },
    fullSpool: {
      about: 'Maximum throttle run-up: furiously spinning blades, tightly coiled vortex ribbons and vigorous mist lift.',
      params: { spinRate: 2.35, funnelWidth: 1.4, coilTightness: 1.8, vaneCount: 16, mistCount: 24 },
      shake: 1.6, pitch: 1.25,
    },
    compactTurbine: {
      about: 'A small auxiliary turbine intake with six wide blades and a tight crisp condensation funnel.',
      params: { intakeScale: 0.68, vaneCount: 6, funnelWidth: 0.8, apronRipple: 0.65 },
      volume: 0.7, pitch: 1.3,
    },
    ignitionSparks: {
      about: 'Orange sparks rise through white vapor as the engine intake spins up.',
      colors: ['#e1edf6', '#273647', '#ffffff'],
      params: { spinRate: 1.65, funnelWidth: 0.85, humidityLevel: 1.15, mistCount: 26, vaneCount: 8 },
      parts: {
        apron: { off: true },
        coils: { opacity: 0.26 },
        funnel: { opacity: 0.79 },
        intake: { colors: ['#9cabb9', '#202d39', '#e0ecf4'] },
        mist: { colors: ['#ff6410', '#e53b08', '#ff981c'], size: 1.4, offset: [0, 0.82] },
      },
      density: 1.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
