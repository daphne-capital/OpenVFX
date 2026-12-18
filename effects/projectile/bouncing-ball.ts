import { defineEffect, ease, ramp } from '../../core/index.ts';
import { reboundBall } from '../../shapes/rebound-ball.ts';

const duration = 1.85;
const flight = 1.54;

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function bounce(fx: Builder, calm: boolean) {
  const p = fx.p;
  const r = p.radius! * Math.sqrt(fx.intensity);
  const travel = p.distance! * (calm ? 0.28 : 1);
  const height = p.height! * (calm ? 0.24 : 1);
  const n = Math.round(p.bounces!);
  // Successive flight times scale with impact speed, heights with its square.
  const first = flight * (1 - p.restitution!) / (1 - p.restitution! ** n);
  const hops: { start: number; end: number; peak: number; speed: number }[] = [];
  let start = 0;
  for (let i = 0; i < n; i++) {
    const speed = p.restitution! ** i;
    const end = start + first * speed;
    hops.push({ start, end, peak: height * speed * speed, speed });
    start = end;
  }
  const x = (t: number) => travel * (Math.min(1, t / flight) - 0.5);
  const size = (t: number) => Math.min(1, Math.max(0, (1.79 - t) / 0.2), 0.45 + 10 * t);
  function pose(t: number) {
    const hop = hops.find(h => t <= h.end) ?? hops[n - 1]!;
    const f = Math.min(1, (t - hop.start) / (hop.end - hop.start));
    const rise = 4 * f * (1 - f) * hop.peak;
    const contact = Math.min(Math.abs(t - hop.start), Math.abs(t - hop.end));
    const squash = 1 - (calm ? 0.08 : 0.21) * hop.speed * Math.max(0, 1 - contact / 0.067);
    return { y: rise + r * size(t) * squash, squash };
  }
  const trail = p.length! * (calm ? 0.72 : 1);
  const trailEnd = flight + 0.14;
  fx.ribbon({
    name: 'trail', dur: trailEnd,
    path(s, u) {
      const head = Math.min(flight, u * trailEnd);
      const remaining = Math.min(1, (trailEnd - u * trailEnd) / (trailEnd - flight));
      const t = head - (1 - s) * Math.min(head, trail * remaining);
      return [x(t), pose(t).y];
    },
    width: u => r * p.width! * Math.min(1, (1 - u) * trailEnd / (trailEnd - flight)),
    taper: s => s ** 0.8, color: ['secondary', 'primary', 'accent'],
    alpha: fx.look.solid > 0 ? 0.72 : 0.32, glow: 0.18,
  });
  for (const hop of hops) {
    const reach = r * p.ripple! * hop.speed;
    fx.ribbon({
      name: 'contact', at: hop.end, dur: 0.17, space: 'ground',
      path(s, u) {
        const a = 2 * Math.PI * s;
        const radius = reach * (0.28 + 0.72 * ease.outCubic(u));
        return [x(hop.end) + Math.cos(a) * radius, Math.sin(a) * radius * 0.24];
      },
      width: ramp(r * 0.31, 0, ease.in), color: ['secondary', 'accent', 'secondary'],
    });
    fx.sound('pop', { at: hop.end, volume: 0.46 * hop.speed, pitch: 1.5 - 0.55 * hop.speed });
  }
  fx.shape(reboundBall, {
    name: 'ball', dur: duration, pos: u => [x(u * duration), pose(u * duration).y],
    size: u => r * size(u * duration) / 0.73,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: {
      axisX: u => Math.cos(x(u * duration) / p.radius!),
      axisY: u => -Math.sin(x(u * duration) / p.radius!),
      squash: u => pose(u * duration).squash, band: p.band!,
    },
  });
}

export default defineEffect({
  id: 'projectile.bouncing-ball',
  title: 'Bouncing ball with a faint trail',
  category: 'projectile',
  use: 'Place at ground level midway along a striped ball’s run of shrinking bounces, with a faint trail tracing each arc.',
  find: {
    en: ['bouncing object with faint trail', 'bouncing ball', 'rubber ball rebound', 'skipping orb', 'ball motion trail'],
    zh: ['带淡淡拖尾的弹跳物体', '弹力球', '小球连续反弹', '弹跳轨迹'],
  },
  events: ['projectile.fire'],
  timing: 'once', duration, extent: 2.6, extentMax: 3.8, center: [0, 1.1],
  kind: 'trail', objects: ['ball'], elemental: true,
  params: {
    radius: { default: 0.38, min: 0.24, max: 0.54, about: 'Radius of the ball before it squashes at contact.' },
    distance: { default: 4, min: 2.4, max: 5, about: 'Horizontal distance from launch to final landing.' },
    height: { default: 2.1, min: 1, max: 3, about: 'Height gained on the first arc.' },
    bounces: { default: 3, min: 2, max: 4, about: 'Number of arcs before the ball settles.' },
    restitution: { default: 0.72, min: 0.58, max: 0.88, about: 'Fraction of upward speed retained at each bounce.' },
    length: { default: 0.22, min: 0.13, max: 0.29, about: 'Seconds of the last arc retained in the trail.' },
    width: { default: 0.64, min: 0.34, max: 1, about: 'Trail width in ball radii at the leading end.' },
    band: { default: 0.28, min: 0.14, max: 0.45, about: 'Half-width of the rotating stripe in ball radii.' },
    ripple: { default: 1.85, min: 1.35, max: 2.4, about: 'Reach of the first landing ring in ball radii.' },
  },
  variants: {
    superball: { about: 'A green ball keeps bouncing high for a springy trick shot.', colors: ['#52c52f', '#09554e', '#e0ff74'], params: { radius: 0.4, restitution: 0.87, bounces: 4, height: 2.7 } },
    medicineBall: { about: 'A heavy indigo ball makes two low thumps and settles quickly.', colors: ['#8576eb', '#352553', '#ffa765'], params: { radius: 0.53, height: 1.1, bounces: 2, distance: 2.8, ripple: 2.3 }, speed: 0.82 },
    skimmer: { about: 'A fast coral ball skips a long way with a slim, persistent wake.', colors: ['#ff664b', '#99184b', '#ffeab0'], params: { distance: 5, height: 1.25, length: 0.29, width: 0.44, band: 0.16 }, speed: 1.3 },
  },
  build(fx) { bounce(fx, false); },
  reduced(fx) { bounce(fx, true); },
});
