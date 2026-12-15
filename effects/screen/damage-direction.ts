import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { damageArc } from '../../shapes/damage-direction.ts';

type Params = 'angle' | 'wedgeWidth' | 'fadeTime' | 'depth' | 'notchSize' | 'pulse' | 'softness';

const DURATION = 0.9;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for normal and reduced motion (`calm` removes the arrival pulse spike and camera shake). */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.min(1.35, Math.sqrt(fx.intensity));
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const px = fx.look.theme.pixel;
  // When not recoloured over a light background, some themes give `core` a dark cool ink; use warm `gold` there so the
  // highlight stays fiery against `bad`, while always keeping `core` when the game recolours the effect.
  const hot: Role = fx.recoloured() || lum(fx.look.rgb.core) > lum(fx.look.rgb.bad) ? 'core' : 'gold';
  // Reach 0 slightly before `fadeTime` ends so stepped themes (12/15 fps) never hold a last faint drawing.
  const activeDur = Math.max(0.24, Math.min(DURATION - 0.05, fx.p.fadeTime * 0.96));
  const activeFrac = activeDur / DURATION;

  // Use aim target if the game supplied an attacker position; otherwise follow the explicit `angle` parameter.
  const angleCurve = (): number => {
    const t = fx.target;
    if (t && Math.hypot(t[0], t[1]) > 1e-4) return Math.atan2(t[1], t[0]);
    return fx.p.angle;
  };

  // Single arrival pulse over the first ~0.24 s; reduced motion holds calm with no flash-like pulse.
  const pulseAt = (u: number): number => {
    if (calm || fx.p.pulse <= 0) return 0;
    const t = (u * DURATION) / 0.24;
    if (t <= 0 || t >= 1) return 0;
    const peak = 0.26;
    const shape = t < peak ? ease.out(t / peak) : ease.out((1 - t) / (1 - peak));
    return fx.p.pulse * shape;
  };

  // Smooth fade over `fadeTime`: soft themes fade smoothly (avoiding rapid strobing when hits stack);
  // flat themes retract cleanly back into the screen edge while staying crisp and solid.
  const env = (u: number, riseEnd: number, power: number): number => {
    if (u >= activeFrac) return 0;
    const x = u / activeFrac;
    const rise = x < riseEnd ? ease.out(x / riseEnd) : 1;
    const fall = x <= riseEnd ? 1 : (1 - (x - riseEnd) / (1 - riseEnd)) ** power;
    return clamp01(rise * fall);
  };

  const retract = (u: number): number => {
    if (!flat) return 1;
    if (u >= activeFrac) return 0;
    const x = u / activeFrac;
    if (x < 0.18) return 0.72 + 0.28 * ease.out(x / 0.18);
    return clamp01(1 - ease.in((x - 0.18) / 0.82));
  };

  const baseDepth = Math.min(0.56, fx.p.depth * (0.85 + 0.15 * k));
  const baseNotch = Math.min(0.30, fx.p.notchSize * (0.85 + 0.15 * k));

  const shared = {
    angle: angleCurve,
    width: fx.p.wedgeWidth,
    depth: (u: number) => baseDepth * retract(u),
    notch: (u: number) => baseNotch * (flat ? Math.max(0, (retract(u) - 0.18) / 0.82) ** 0.7 : 1),
    soft: fx.p.softness,
    px,
  };

  // ---- 1. Curved edge crescent wedge in the `bad` role (steady, smooth rise/fade so stacked hits never strobe)
  const wedgeMax = calm ? 0.56 : soft ? 0.78 : 1;
  fx.post(damageArc, {
    name: 'wedge', color: 'bad', color2: hot, color3: 'secondary',
    alpha: (u) => {
      if (u >= activeFrac) return 0;
      if (flat) return wedgeMax;
      return env(u, calm ? 0.16 : 0.11, calm ? 1.3 : 1.35) * wedgeMax;
    },
    p: { ...shared, pulse: 0, part: 0, recol: fx.recoloured('wedge') ? 1 : 0 },
  });

  // ---- 2. Bright arrival pulse crest riding inside the wedge (marked `flash: true` so the flash limiter caps rapid stacks)
  if (!calm) {
    const rimMax = soft ? 0.96 : 1;
    fx.post(damageArc, {
      name: 'rim', color: 'bad', color2: hot, color3: 'secondary', flash: true,
      alpha: (u) => {
        if (u >= activeFrac) return 0;
        if (flat) return retract(u) > 0.30 ? rimMax : 0;
        const p = pulseAt(u);
        return clamp01(env(u, 0.04, 1.5) * (0.48 + 0.52 * Math.min(1, p)) * rimMax);
      },
      p: { ...shared, pulse: pulseAt, part: 1, recol: fx.recoloured('rim') ? 1 : 0 },
    });
  }

  // ---- 3. Short inward-pointing arrow notch at the middle apex of the wedge
  const notchMax = calm ? 0.72 : soft ? 0.88 : 1;
  fx.post(damageArc, {
    name: 'notch', color: 'bad', color2: hot, color3: 'secondary',
    alpha: (u) => {
      if (u >= activeFrac) return 0;
      if (flat) return retract(u) > 0.28 ? notchMax : 0;
      return env(u, calm ? 0.14 : 0.08, 1.25) * notchMax;
    },
    p: { ...shared, pulse: (u: number) => pulseAt(u) * 0.5, part: 2, recol: fx.recoloured('notch') ? 1 : 0 },
  });

  fx.sound('hit', { pitch: 0.78, volume: 0.65 });
  if (!calm) fx.feel({ shake: 0.12 });
}

export default defineEffect({
  id: 'screen.damage-direction',
  title: 'Damage direction',
  category: 'screen',
  use: 'Shows which side a hit came from: a curved red wedge with an inward-pointing arrow notch pulses once at the screen edge facing the attacker and fades out. Pass params.angle (radians) or target; several can stack.',
  find: {
    en: ['damage direction', 'hit indicator', 'directional damage', 'attacker direction', 'hit arc', 'damage arrow', 'hurt indicator', 'screen edge hit'],
    zh: ['受击方向', '受击指示器', '伤害方向', '攻击方向提示', '屏幕边缘受击', '方向箭头'],
  },
  events: ['player.hurt'],
  timing: 'once',
  duration: DURATION,
  extent: 4,
  params: {
    angle: { default: 0, min: -3.14159, max: 3.14159, about: 'Direction the hit came from in radians: 0 is right (+x), pi/2 top, pi left, -pi/2 bottom. Passing target also aims it.' },
    wedgeWidth: { default: 1.55, min: 0.55, max: 2.5, about: 'Angular span of the curved edge wedge in radians: 0.55 is a tight arc, 2.5 sweeps a full side.' },
    fadeTime: { default: 0.8, min: 0.3, max: 0.9, about: 'Seconds the indicator takes to fade out after arriving (combine with speed for longer fades).' },
    depth: { default: 0.34, min: 0.14, max: 0.52, about: 'How far inward from the screen edge the curved wedge reaches, as a share of the half-screen.' },
    notchSize: { default: 0.17, min: 0.06, max: 0.28, about: 'Size of the inward-pointing arrow notch at the middle of the wedge, as a share of screen height.' },
    pulse: { default: 1, min: 0, max: 2, about: 'Strength of the single arrival pulse in brightness and inward kick; 0 holds a steady rim without pulsing.' },
    softness: { default: 1, min: 0.2, max: 2, about: 'Softness of the wedge inner feather on soft themes: 0.2 is a crisp band, 2 a wide misty glow.' },
  },
  variants: {
    sniper: {
      about: 'A sharp pinpoint hit warning: tight crimson arc, oversized crisp arrow notch and a punchy arrival pulse.',
      colors: ['#ff1e42', '#7a0024', '#fff2d6'],
      params: { wedgeWidth: 0.62, depth: 0.22, notchSize: 0.25, pulse: 1.85, softness: 0.28, fadeTime: 0.88 },
      pitch: 1.35,
    },
    heavy: {
      about: 'A crushing broadside hit: wide deep-red wedge sweeping across the screen edge with a slow fade and heavier shake.',
      colors: ['#ff2a3c', '#7a0014', '#ffd0a8'],
      params: { wedgeWidth: 2.38, depth: 0.48, notchSize: 0.20, pulse: 1.55, softness: 1.35, fadeTime: 0.9 },
      shake: 2, pitch: 0.72,
    },
    shieldHit: {
      about: 'A deflected directional hit on an energy shield: cool cyan arc with a crisp glowing rim and quick fade.',
      colors: ['#3fd8ff', '#2855ff', '#e8fbff'],
      params: { wedgeWidth: 1.35, depth: 0.28, notchSize: 0.14, softness: 0.55, fadeTime: 0.52 },
      pitch: 1.4,
    },
    toxic: {
      about: 'A poisoned or acid directional sting: sickly venom-green wide soft mist fading slowly with a small subtle notch.',
      colors: ['#8dff2b', '#2b7a00', '#eaffb0'],
      params: { wedgeWidth: 1.9, depth: 0.42, notchSize: 0.09, softness: 1.8, fadeTime: 0.9 },
    },
    tactical: {
      about: 'A clean minimal amber HUD chevron with no edge wedge, for stealth or shooter interfaces.',
      colors: ['#ff9824', '#c93800', '#fff7d6'],
      params: { wedgeWidth: 0.75, depth: 0.20, notchSize: 0.23, pulse: 1.3, fadeTime: 0.72 },
      parts: { wedge: { off: true }, rim: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
