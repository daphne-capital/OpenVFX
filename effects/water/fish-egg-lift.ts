import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { roeEmbryo, roeMembrane, roeSand } from '../../shapes/fish-egg-lift.ts';

const smooth = (t: number) => ease.smooth(Math.min(1, Math.max(0, t)));

type EggParam = 'radius' | 'rise' | 'current' | 'release' | 'yolk' | 'rim' | 'bedWidth' | 'grains';

export default defineEffect({
  id: 'water.fish-egg-lift',
  title: 'Fish egg floating off sand',
  category: 'water',
  use: 'Place on a sandy spawning bed when a single translucent fish egg comes loose and floats upward.',
  find: {
    en: ['fish egg floating off sand', 'fish roe drifting upward', 'single translucent fish egg', 'fish embryo rising from the seabed', 'buoyant spawn in a sand hollow'],
    zh: ['鱼卵从沙床上浮起', '透明鱼卵', '鱼卵随水漂浮', '沙底的鱼胚胎'],
  },
  events: ['spawn'],
  timing: 'once', duration: 2.6, center: [0, 1.22], extent: 1.7, extentMax: 2.35,
  kind: 'bubbles', objects: ['sand'], elemental: true,
  params: {
    radius: { default: 0.56, min: 0.39, max: 0.7, about: 'Radius of the egg case in world units.' },
    rise: { default: 1.85, min: 1.15, max: 2.35, about: 'Distance the egg floats above its hollow.' },
    current: { default: 0.44, min: -0.86, max: 0.86, about: 'Sideways drift in the water, negative to the left.' },
    release: { default: 0.36, min: 0.18, max: 0.72, about: 'Seconds the egg rests on the sand before it lifts.' },
    yolk: { default: 0.38, min: 0.28, max: 0.46, about: 'Size of the yolk sac the fry curls around inside the egg.' },
    rim: { default: 0.083, min: 0.045, max: 0.135, about: 'Thickness of the outer membrane as a share of the case.' },
    bedWidth: { default: 1.52, min: 1.06, max: 1.95, about: 'Half width of the rippled spawning bed.' },
    grains: { default: 19, min: 7, max: 39, about: 'Number of sand grains disturbed by the release.' },
  },
  variants: {
    salmon: {
      about: 'A large amber egg with a full yolk lifts slowly from warm river sand.',
      colors: ['#ffaf57', '#ac4027', '#ffda58', '#fff6d2'], speed: 0.8,
      params: { radius: 0.68, yolk: 0.45, current: 0.12, release: 0.65, rise: 1.38 },
    },
    crossCurrent: {
      about: 'A small egg sweeps left in a cross current that kicks up loose grit.',
      params: { radius: 0.44, current: -0.84, grains: 36, bedWidth: 1.85, release: 0.2 }, speed: 1.24,
    },
    clearWater: {
      about: 'A thin silver shell rises almost straight up from a narrow bed in clear blue water.',
      colors: ['#9fe2ee', '#255585', '#ffc26d', '#ffffff'], params: { current: 0.04, rise: 2.32, rim: 0.05, bedWidth: 1.13, grains: 8 },
    },
  },
  build(fx) {
    const { radius, rise, current, release, yolk, rim, bedWidth, grains } = fx.p as Record<EggParam, number>;
    const flat = fx.look.solid > 0;
    const calm = fx.reduced;
    const phase = fx.rand.angle();
    const tilt = (fx.rand.next() - 0.5) * 0.52;
    const start = release / fx.duration;
    const radiusNow = radius * Math.sqrt(fx.intensity);
    const travel = (u: number) => Math.max(0, (u - start) / (1 - start));
    const retreat = (u: number) => smooth((u - 0.75) / (flat ? 0.19 : 0.23));
    const emerge = (u: number) => 0.68 + 0.32 * smooth(u / 0.065);
    const envelope = (u: number) => emerge(u) * (1 - (flat ? 1 : 0.35) * retreat(u));
    const fade = (u: number) => flat ? 1 : 1 - retreat(u);
    const pos = (u: number): [number, number] => {
      const t = travel(u);
      const drift = current * smooth(t) + 0.145 * Math.sin(phase + TAU * t) * Math.sin(Math.PI * t);
      const lift = (0.7 * smooth(t) + 0.3 * t) * rise;
      return [drift * (calm ? 0.16 : 1), radiusNow * emerge(u) + lift * (calm ? 0.45 : 1) * fx.look.gravity];
    };
    const size = (u: number) => radiusNow * envelope(u) / 0.89;
    const bed = (u: number) => 1 - smooth((u - 0.46) / 0.34);
    fx.shape(roeSand, {
      name: 'sand', dur: fx.duration, pos: [0, -0.022],
      size: [u => bedWidth * (flat ? bed(u) : 1), u => 0.385 * (0.5 + 0.5 * bedWidth / 1.52) * bed(u)],
      alpha: flat ? 1 : bed, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { shade: u => 1 - smooth(travel(u) * 3), grain: phase },
    });
    fx.shape(roeMembrane, {
      name: 'shell', dur: fx.duration, pos, size, alpha: fade, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { rim, glint: u => calm ? 0 : 0.048 * Math.sin(phase + TAU * u) },
    });
    fx.shape(roeEmbryo, {
      name: 'embryo', dur: fx.duration, pos, size, alpha: fade, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
      rot: u => tilt + (calm ? 0 : 0.28 * Math.sin(phase + 5 * travel(u)) - 0.5 * current * travel(u)),
      p: { yolk, curl: u => calm ? 0 : 0.19 * Math.sin(phase + TAU * u * 1.6) },
    });
    fx.sprites({
      name: 'grit', sprite: 'mote', count: grains * fx.intensity, at: release, emit: 0.23,
      from: { shape: 'box', w: 1.54 * radiusNow, h: 0.09, at: [0, 0.058] },
      life: [0.42, 0.83], dir: Math.PI / 2, spread: 1.96, speed: calm ? [0.32, 0.67] : [0.65, 1.72],
      gravity: 2.6, drag: 1.6, size: [0.026, 0.058], sizeOver: keys([0, 0.4], [0.14, 1], [0.59, 0.7], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.13,
    });
    fx.sound('pop', { at: release, volume: 0.16 });
  },
});
