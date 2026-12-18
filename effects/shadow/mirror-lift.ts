import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lookingGlass, mirrorBezel, peelingShade } from '../../shapes/mirror-lift.ts';

function reflect(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const count = Math.round(p.count!);
  const start = fx.rand.next() * TAU;
  const show = keys([0, 0], [0.07, 0.82], [0.15, 1], [0.71, 1], [0.8, 0.92], [0.95, 0]);
  const rock = (u: number) => calm ? 0 : Math.sin(u * p.beats! * TAU);
  const tilt = (u: number) => p.tilt! * rock(u);
  const width = (u: number) => p.radius! * k * show(u);
  const height = (u: number) => width(u) * 1.24;
  fx.shape(lookingGlass, {
    name: 'glass', dur: fx.duration, size: [width, height], rot: tilt,
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { sweep: u => -0.36 + (calm ? 0 : (u - 0.4) * 0.86 + 0.64 * tilt(u)) },
  });
  fx.shape(mirrorBezel, {
    name: 'frame', dur: fx.duration, size: [width, height], rot: tilt,
    color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
    p: { rim: p.rim! },
  });

  // The root rides the glass at first. As each shade peels off, its head
  // keeps the lateral impulse but its tail lags behind the turning frame.
  for (let i = 0; i < count; i++) {
    const lane = count === 1 ? 0 : (2 * i / (count - 1) - 1);
    const phase = start + i * 2.4;
    const delay = 0.1 + 0.14 * Math.abs(lane) + 0.05 * fx.rand.next();
    const span = 0.91 - delay + 0.04 * fx.rand.next();
    const clock = (u: number) => delay + span * u;
    const lift = (u: number) => {
      const t = Math.min(1, u * 1.12);
      return t * t * (3 - 2 * t);
    };
    const envelope = keys([0, 0], [0.16, 0.82], [0.32, 1], [0.72, 1], [0.85, 0.8], [0.97, 0]);
    const breadth = k * p.size! * (1 - 0.09 * Math.abs(lane)) * Math.min(1.25, 3.2 / count);
    const sx = (u: number) => breadth * envelope(u);
    const sy = (u: number) => sx(u) * (1.1 + (calm ? 0.32 : 0.85 * Math.sin(Math.PI * u)));
    fx.shape(peelingShade, {
      name: 'shadows', at: delay * fx.duration, dur: span * fx.duration,
      size: [sx, sy],
      pos: u => {
        const t = clock(u);
        const rise = lift(u);
        const angle = tilt(t);
        const x = p.radius! * lane * (0.39 + p.spread! * rise);
        const y = p.radius! * (0.05 - 0.32 * Math.abs(lane));
        const sway = calm ? 0 : 0.1 * Math.sin(phase + TAU * u) + 0.52 * angle;
        return [k * (x * Math.cos(angle) - y * Math.sin(angle) - sway),
          k * (y * Math.cos(angle) + x * Math.sin(angle) + p.lift! * (calm ? 0.28 + 0.3 * rise : rise))];
      },
      rot: u => tilt(clock(u)) * 0.64 - lane * 0.22 * lift(u),
      color: fx.recoloured('shadows') ? 'secondary' : 'dark', color2: 'accent', color3: 'core', glow: 0,
      p: { phase: u => phase + (calm ? 0 : 6 * u), curl: calm ? 0.08 : 0.29, stretch: u => 1.1 + (calm ? 0.32 : 0.85 * Math.sin(Math.PI * u)) },
    });
  }
  fx.sound('rise', { at: 0.12 * fx.duration, volume: 0.55 });
}

export default defineEffect({
  id: 'shadow.mirror-lift',
  title: 'Shadows lifting from a mirror',
  category: 'shadow',
  use: 'Place at the centre of a haunted mirror as the reflections pull loose and float away.',
  find: {
    en: ['shadows lifting from mirror', 'haunted looking glass', 'reflections peeling away', 'mirror wraiths rising'],
    zh: ['镜中黑影升起', '幽灵脱离镜面', '魔镜鬼影', '倒影浮出镜子'],
  },
  events: ['spawn.enemy'],
  timing: 'once', duration: 2.4,
  center: [0, 0.52], extent: 2, extentMax: 2.55,
  kind: 'strips', objects: ['glass', 'frame'],
  params: {
    count: { default: 3, min: 1, max: 5, about: 'Number of shadows released by the glass.' },
    radius: { default: 1.18, min: 0.88, max: 1.42, about: 'Half width of the mirror and spacing of the reflections.' },
    rim: { default: 0.115, min: 0.065, max: 0.165, about: 'Thickness of the bevel around the glass.' },
    size: { default: 0.44, min: 0.32, max: 0.56, about: 'Breadth of each shadow before its tail stretches.' },
    lift: { default: 1.92, min: 1.18, max: 2.47, about: 'Distance the shadows lift above their starting reflections.' },
    spread: { default: 0.48, min: 0.18, max: 0.82, about: 'How far the outer shadows fan out as they rise.' },
    tilt: { default: 0.13, min: 0, max: 0.64, about: 'Rocking angle in radians, or 0 for an upright mirror.' },
    beats: { default: 1.4, min: 0.6, max: 4, about: 'Number of swings during the release.' },
  },
  variants: {
    pendulum: {
      about: 'The mirror tilts in time with a pair of swinging shadows for a rhythmic puzzle.',
      params: { tilt: 0.61, beats: 3, count: 2, lift: 1.25, spread: 0.24 },
    },
    loneWatcher: {
      about: 'A single broad shade climbs slowly from a still violet mirror for a quiet haunting.',
      params: { count: 1, tilt: 0, size: 0.56, rim: 0.16 }, speed: 0.78,
      colors: ['#ac8cec', '#24153f', '#df94fc', '#fff8dd'],
    },
    swarm: {
      about: 'Five small shades scatter quickly from a wide green mirror as a seal breaks.',
      params: { count: 5, spread: 0.81, radius: 1.39, size: 0.38, lift: 2.3 }, speed: 1.35,
      colors: ['#56dca7', '#142637', '#f0bc74', '#ddfffb'],
    },
  },
  build(fx) { reflect(fx, false); },
  reduced(fx) { reflect(fx, true); },
});
