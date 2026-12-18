import { defineEffect, ease, fall } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { snapTape } from '../../shapes/snap-tape.ts';

const clamp = (t: number) => Math.max(0, Math.min(1, t));

function snap(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const at = p.tension!;
  const life = 0.86;
  const reach = p.span! * k;
  const curl = p.curl! * k * (calm ? 0.28 : 1) * (0.92 + fx.rand.next() * 0.16);
  const depth = p.width! * k;
  const height = curl * 1.65 + depth;
  const recoil = (u: number) => clamp((u * life - at) / (life - at));
  const draw = (u: number) => ease.outCubic(clamp(u * life / 0.105));
  const exit = (u: number) => 1 - ease.outCubic(clamp((u - 0.69) / 0.31));
  const trailEnd = (u: number) => 1 - ease.outCubic(clamp((u - 0.64) / 0.24));
  const pull = (r: number) => ease.outCubic(clamp(r * (calm ? 1.2 : 2.1)));
  const gap = (r: number) => reach * ((calm ? 0.26 : 0.53) * pull(r) + 0.38 * r * r);
  const bend = (r: number) => curl * pull(r) * (1 - r) * Math.sin(2.24 - r * 5.3);
  const anchor = (u: number) => reach * (0.83 + 0.17 * clamp(u * life / at) + 0.16 * pull(recoil(u)));
  const lip = (u: number) => anchor(u) - (anchor(u) - gap(recoil(u))) * exit(u);
  const band = (u: number) => depth * draw(u) * exit(u) * (1.12 - 0.24 * clamp(u * life / at) + 0.12 * pull(recoil(u)));

  for (const side of [-1, 1]) {
    // The two short grips become the edges of a split frame at full length.
    const rail = (u: number) => reach * (0.06 + 0.58 * p.frame!) * draw(u) * exit(u);
    const grip = (u: number) => side * anchor(u);
    fx.ribbon({
      name: 'frame', dur: life, segments: 2, taper: () => 1,
      path: (s, u) => [grip(u), (2 * s - 1) * rail(u)],
      width: u => 0.092 * k * draw(u) * exit(u), color: ['secondary', 'accent', 'secondary'],
    });
    for (const edge of [-1, 1]) {
      fx.ribbon({
        name: 'frame', dur: life, segments: 4, taper: () => 1,
        path: (s, u) => [grip(u) - side * s * Math.min(reach, anchor(u)) * p.frame! * draw(u) * exit(u), edge * rail(u)],
        width: u => (0.065 + 0.048 * p.frame!) * k * draw(u) * exit(u), color: ['secondary', 'primary', 'accent'],
      });
    }

    // Sample the recent path of the lip, not the surrounding particles.
    for (const edge of [-1, 1]) {
      const path = (s: number, u: number): [number, number] => {
        const r = recoil(u) * (1 - (1 - s) * trailEnd(u));
        const v = (at + r * (life - at)) / life;
        return [side * lip(v), side * (bend(r) * exit(v) + edge * band(v) * 0.32 * s)];
      };
      const width = (u: number) => p.trailWidth! * k * pull(recoil(u)) * Math.sqrt(trailEnd(u));
      if (fx.look.edge > 0.2) {
        fx.ribbon({
          name: 'trails', dur: life, path, segments: 20, width: u => 2.8 * width(u),
          color: ['secondary', 'primary'], alpha: 0.24, glow: 1, taper: s => s,
        });
      }
      fx.ribbon({
        name: 'trails', dur: life, path, segments: 20, width, taper: s => Math.sqrt(s),
        color: edge === 1 ? ['secondary', 'primary', 'core'] : ['accent', 'core'], glow: 0.85,
      });
    }
    fx.shape(snapTape, {
      name: 'tape', dur: life, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      pos: u => [side * (anchor(u) + lip(u)) / 2, 0],
      size: [u => (anchor(u) - lip(u)) / 1.76, height],
      p: {
        side, thick: u => band(u) / (2 * height), tear: u => pull(recoil(u)),
        repeats: u => p.stripes! * (1 - 0.38 * pull(recoil(u))),
        bend: u => bend(recoil(u)) * exit(u) / height,
        wave: u => (0.14 * curl / height) * exit(u) * (1 - clamp(u * life / at) + Math.sin(recoil(u) * 12) * pull(recoil(u))),
      },
    });
  }
  const flash = p.flare! * k * (calm ? 0.57 : 1);
  if (fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'snap', at, dur: 0.23, size: flash * 1.4, color: 'primary', glow: 1, alpha: fall(0.03),
    });
  }
  fx.shape(burst, {
    name: 'snap', at, dur: 0.19, size: u => flash * (1 - u * u), rot: fx.rand.angle(),
    color: 'core', color2: 'accent', glow: 0.65, p: { spikes: 8, inner: 0.16, sharp: 2.3 },
  });
  fx.sprites({
    name: 'fibres', at, sprite: 'shard', count: p.count! * fx.intensity, life: [0.23, 0.52],
    dir: 0, spread: 6.28, speed: calm ? [0.8, 2] : [3, 6.4], drag: 3, gravity: 3,
    size: [0.048 * k, 0.083 * k], aspect: [1.3, 3], sizeOver: fall(0.18),
    color: ['core', 'accent', 'primary'], glow: 0.55,
  });
  fx.signal('snap', at);
  fx.sound('slash', { at, pitch: 1.45, volume: 0.65 });
  fx.sound('pop', { at, pitch: 1.18, volume: 0.8 });
  fx.feel({ at, shake: 0.09, hitstop: 24 });
}

export default defineEffect({
  id: 'impact.tape-snap',
  title: 'Tape snap with light trails',
  category: 'impact',
  use: 'Place at the break in a finish line or barrier to pull striped tape taut and whip the torn ends apart in light trails.',
  find: {
    en: ['snapping tape with light trails', 'finish line ribbon breaks', 'striped barrier tape tear', 'tape recoil streaks'],
    zh: ['胶带断裂光轨', '冲线彩带断开', '警戒带绷断', '断带回弹拖光'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.9, extent: 2.45, extentMax: 3.25,
  kind: 'strips', objects: ['frame', 'tape'],
  params: {
    span: { default: 1.87, min: 1.35, max: 2.5, about: 'Half the length of the stretched tape.' },
    width: { default: 0.45, min: 0.28, max: 0.66, about: 'Width of the striped tape.' },
    tension: { default: 0.22, min: 0.13, max: 0.31, about: 'Seconds of tension before the tape tears.' },
    curl: { default: 1.05, min: 0.48, max: 1.43, about: 'How far the loose ends buckle away from the seam.' },
    stripes: { default: 5, min: 2, max: 8, about: 'Number of diagonal stripes on each half.' },
    frame: { default: 0.12, min: 0.07, max: 1, about: 'Length of each grip as a fraction of a full frame half.' },
    trailWidth: { default: 0.15, min: 0.07, max: 0.23, about: 'Thickness of the light trails behind each torn edge.' },
    flare: { default: 0.71, min: 0.42, max: 1.04, about: 'Reach of the pointed glint at the tear.' },
    count: { default: 15, min: 5, max: 30, about: 'Number of loose fibres thrown from the break.' },
  },
  variants: {
    frameHalves: {
      about: 'A complete frame splits into two brackets as the tape across it snaps.',
      params: { frame: 1, width: 0.32, stripes: 3, curl: 0.62, tension: 0.29 },
      colors: ['#ffb338', '#9f365e', '#ffe798'],
    },
    photoFinish: {
      about: 'A broad race ribbon breaks in a shower of fibres at the finish line.',
      params: { width: 0.64, stripes: 2, count: 28, flare: 0.95 }, speed: 1.28,
      colors: ['#ff355b', '#c41a46', '#fff6d4'],
    },
    laserWire: {
      about: 'A narrow luminous seal whips back slowly with long bright twin wakes.',
      params: { width: 0.28, curl: 1.4, trailWidth: 0.16, count: 6 }, speed: 0.78,
      colors: ['#26e7ff', '#535aff', '#ee7bff'], parts: { frame: { off: true } },
    },
  },
  build(fx) { snap(fx, false); },
  reduced(fx) { snap(fx, true); },
});
