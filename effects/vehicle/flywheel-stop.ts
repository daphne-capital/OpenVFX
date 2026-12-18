import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { brakeShoe, flywheel } from '../../shapes/flywheel-stop.ts';

type Param = 'radius' | 'spokes' | 'band' | 'web' | 'turns' | 'brakeAt' | 'jolt' | 'grip' | 'count' | 'sweep';
const duration = 2.2;
const tau = 2 * Math.PI;

function build(fx: Fx<Param>) {
  const { radius, spokes, band, web, turns, brakeAt, jolt, grip, count, sweep } = fx.p as Record<Param, number>;
  const calm = fx.reduced;
  const r = radius * Math.sqrt(fx.intensity);
  const start = fx.rand.range(0, tau);
  const travel = turns * tau * (calm ? 0.065 : 1);
  const snap = jolt * (calm ? 0.09 : 1);
  const size = (u: number) => r * (1 - ease.smooth(Math.max(0, (u - 0.81) / 0.19)));
  // Keep a little momentum at contact. The clamp takes it out in one short stroke,
  // then the axle twists back and settles without completing another turn.
  const recoil = keys([0, 0], [0.055, 0.42], [0.13, -0.8], [0.215, 0.21], [0.31, -0.05], [0.39, 0]);
  const angle = (u: number) => {
    const t = Math.min(1, u * duration / brakeAt);
    return start - travel * t * (1.76 - 0.76 * t) - snap * recoil(u * duration - brakeAt);
  };
  const axle = (u: number): Vec2 => {
    const kick = snap * size(u) * recoil(u * duration - brakeAt);
    return [-0.14 * kick, -0.4 * kick];
  };

  fx.shape(flywheel, {
    name: 'wheel', dur: duration, size, pos: axle, rot: angle, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { spokes: Math.round(spokes), band, web },
  });
  fx.shape(disc, {
    name: 'hub', dur: duration, pos: axle, size: u => size(u) * 0.18, color: 'secondary', color2: 'primary',
    p: { radius: 0.82, hole: -0.1, bloom: 0 }, glow: 0,
  });
  fx.ribbon({
    name: 'hub', dur: duration, width: u => size(u) * 0.062, color: 'core', taper: () => 1, segments: 2,
    path(s, u) {
      const [x, y] = axle(u);
      const d = (s - 0.5) * 0.19 * size(u);
      return [x + d * Math.cos(angle(u)), y + d * Math.sin(angle(u))];
    },
  });

  // Separate trailing arcs shorten as the rim loses speed, disappearing at the catch.
  for (let i = 0; i < 3; i++) {
    const offset = i * tau / 3;
    fx.ribbon({
      name: 'slipstream', dur: brakeAt, segments: 26, color: ['secondary', 'primary', 'accent'], glow: 0.4,
      width: u => r * (0.045 - 0.006 * i) * (1 - u * u), taper: s => Math.sqrt(s),
      path(s, u) {
        const a = angle(u * brakeAt / duration) + offset + (1 - s) * sweep * (1 - 0.85 * u) * (calm ? 0.24 : 1);
        const d = r * (0.98 + 0.032 * i);
        return [d * Math.cos(a), d * Math.sin(a)];
      },
    });
  }
  fx.shape(brakeShoe, {
    name: 'brake', dur: duration, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
    size: u => 0.32 * size(u), p: { grip },
    pos(u) {
      const gap = Math.min(1, Math.max(0, (brakeAt - u * duration) / 0.32));
      return [axle(u)[0] + size(u) * (1.013 + 0.15 * ease.smooth(gap)), 0];
    },
  });
  fx.shape(ring, {
    name: 'catch', at: brakeAt, dur: 0.32, pos: [0.92 * r, 0], size: u => r * (calm ? 0.16 : 0.35) * (0.4 + ease.out(u)),
    color: 'core', color2: 'accent', glow: 0.55, p: { radius: 0.73, width: u => 0.27 * (1 - u), bloom: 0.35 },
    alpha: u => 1 - u * u,
  });
  const speed = r * (calm ? 0.82 : 3.65);
  fx.sprites({
    name: 'sparks', sprite: 'spark', at: brakeAt, emit: 0.075, count: count * fx.intensity,
    from: { shape: 'point', at: [0.91 * r, -0.29 * grip * r] },
    life: [0.18, 0.36], dir: -1.31, spread: 1.08, speed: [0.46 * speed, speed], drag: 4.5, gravity: 2.4 * r,
    size: [0.024 * r, 0.047 * r], aspect: [1.8, 3.5], sizeOver: u => 1 - u * u,
    color: ['core', 'accent', 'primary', 'secondary'], glow: 0.65,
  });
  fx.sound('hit', { at: brakeAt, pitch: 0.68, volume: 0.85 });
  fx.sound('hit', { at: brakeAt + 0.135, pitch: 1.18, volume: 0.26 });
  fx.feel({ at: brakeAt, shake: 0.68 * snap, hitstop: 45 * snap });
}

export default defineEffect({
  id: 'vehicle.flywheel-stop', title: 'Flywheel braking with a jolt', category: 'vehicle',
  use: 'Place at the axle when a big spinning wheel slows and the brake grabs it with a final kick.',
  find: {
    en: ['big wheel slowing with jolt', 'flywheel braking', 'spinning wheel jerks to a stop', 'wheel deceleration', 'brake shoe sparks'],
    zh: ['大轮减速急停', '飞轮刹停', '车轮停下时猛震', '刹车火花'],
  },
  events: ['hit.heavy'], timing: 'once', duration, extent: 2.65, extentMax: 3.6,
  kind: 'orbit', objects: ['wheel', 'hub', 'brake'],
  params: {
    radius: { default: 1.85, min: 1.2, max: 2.5, about: 'Size of the wheel and brake assembly in effect units.' },
    spokes: { default: 6, min: 4, max: 9, about: 'Number of cast spokes and matching rim bolts.' },
    band: { default: 0.19, min: 0.13, max: 0.28, about: 'Thickness of the outer band relative to wheel size.' },
    web: { default: 0.074, min: 0.047, max: 0.105, about: 'Half-width of the swept spokes relative to wheel size.' },
    turns: { default: 1.14, min: 0.46, max: 1.8, about: 'Clockwise revolutions before the brake catches.' },
    brakeAt: { default: 1.28, min: 0.94, max: 1.48, about: 'Seconds of free rotation before the brake bites.' },
    jolt: { default: 0.29, min: 0.11, max: 0.5, about: 'Strength of the twist and axle kick on contact.' },
    grip: { default: 0.7, min: 0.46, max: 0.93, about: 'Length of the brake pad along the rim.' },
    count: { default: 13, min: 5, max: 26, about: 'Number of sparks sheared off at the brake.' },
    sweep: { default: 1.26, min: 0.55, max: 1.91, about: 'Initial angular length of each speed streak in radians.' },
  },
  variants: {
    mill: { about: 'A heavy four-spoke mill wheel rolls slowly into a hard stop.', params: { spokes: 4, band: 0.27, web: 0.102, turns: 0.54, brakeAt: 1.46, jolt: 0.46 } },
    racing: { about: 'A fine nine-spoke wheel locks early with a shower of sparks.', params: { spokes: 9, web: 0.05, turns: 1.7, brakeAt: 0.98, count: 25, sweep: 1.85 } },
    handwheel: { about: 'A small, lightly braked handwheel settles with barely a twitch.', params: { radius: 1.24, spokes: 5, band: 0.14, count: 5, grip: 0.48, jolt: 0.12, sweep: 0.62 } },
  },
  build, reduced: build,
});
