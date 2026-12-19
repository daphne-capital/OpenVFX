import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { orbitBadge, twinRotor } from '../../shapes/drone-stun.ts';

const span = (u: number, start: number, end: number) => Math.max(0, Math.min(1, (u - start) / (end - start)));

export default defineEffect({
  id: 'status.drone-stun', title: 'Dimming drone under orbiting stars', category: 'status',
  use: 'Play at the camera of a hovering scout when a stun cuts its motors and the lens goes dark.',
  find: {
    en: ['dimming drone under orbiting stars', 'stunned drone', 'dizzy flying robot', 'drone power down', 'disabled rotors'],
    zh: ['无人机眩晕', '星星绕着无人机旋转', '无人机断电', '飞行机器人灯光变暗'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 2,
  kind: 'orbit', objects: ['drone', 'lens'], extent: 2, extentMax: 2.5, center: [0, 0.3],
  params: {
    hull: { default: 1.24, min: 0.92, max: 1.5, about: 'Size of the whole drone and its camera.' },
    blade: { default: 0.28, min: 0.17, max: 0.34, about: 'Rotor blade length relative to the hull.' },
    blackout: { default: 0.56, min: 0.34, max: 0.78, about: 'Fraction of the play when the camera loses power.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of stars circling the drone.' },
    radius: { default: 0.83, min: 0.65, max: 1.15, about: 'Horizontal radius of the star orbit.' },
    depth: { default: 0.23, min: 0.14, max: 0.34, about: 'Vertical radius of the projected orbit.' },
    starSize: { default: 0.245, min: 0.16, max: 0.32, about: 'Size of a star halfway around the orbit.' },
    turns: { default: 1.65, min: 0.72, max: 2.3, about: 'Revolutions of the stars before the effect clears.' },
    wake: { default: 1.13, min: 0.35, max: 1.48, about: 'Length of the arc behind each star in radians.' },
  },
  variants: {
    shortCircuit: { about: 'A quick motor cut with a wide corona of five small stars.', speed: 1.3,
      params: { blackout: 0.35, count: 5, radius: 1.07, starSize: 0.17, turns: 2.1 } },
    dazed: { about: 'Two large stars drift lazily above a compact scout.', speed: 0.82,
      params: { hull: 0.97, count: 2, starSize: 0.32, depth: 0.32, turns: 0.8, wake: 1.15 } },
    interceptor: { about: 'A broad red interceptor coasts on reserve power under a tight orbit.',
      colors: ['#ff6140', '#6b3a86', '#ffbe38', '#fff7da'],
      params: { hull: 1.48, blade: 0.33, blackout: 0.76, radius: 0.69, wake: 0.43 } },
  },
  build(fx) {
    const { hull, blade, blackout, count, radius, depth, starSize, turns, wake } = fx.p as
      Record<'hull' | 'blade' | 'blackout' | 'count' | 'radius' | 'depth' | 'starSize' | 'turns' | 'wake', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const phase = fx.rand.range(0, TAU);
    const tilt = fx.rand.range(-0.09, 0.09);
    const power = (u: number) => 1 - ease.smooth(span(u, 0.08, blackout));
    const land = (u: number) => (calm ? 0.05 : 0.29) * ease.smooth(span(u, 0.12, blackout + 0.1));
    const bank = (u: number) => calm ? 0 : 0.13 * Math.sin(phase + 11 * u) * (1 - u) + tilt * (1 - power(u));
    const size = (u: number) => hull * k * (1 - ease.smooth(span(u, 0.74, 0.935)));
    const pos = (u: number): [number, number] => [0, -k * land(u)];
    const coast = (u: number) => phase + (calm ? 0 : 18 * blackout * ease.out(span(u, 0, blackout)));
    fx.shape(twinRotor, {
      name: 'drone', size, pos, rot: bank, color: 'secondary', color2: 'primary', color3: 'core',
      p: { power, coast, blade }, glow: 0,
    });
    fx.shape(disc, {
      name: 'lens', size: u => 0.19 * size(u) * Math.sqrt(power(u)),
      pos: u => [0.064 * size(u) * Math.sin(bank(u)), pos(u)[1] - 0.064 * size(u) * Math.cos(bank(u))],
      color: 'accent', color2: 'core', p: { radius: 0.57, hole: -0.2, bloom: 0.8 }, glow: 0.75,
    });

    // Each wake follows the same projected ellipse as its star. The near side
    // sits lower, so its badges grow while the far ones recede.
    const n = Math.round(count);
    const level = hull * 0.36 + depth + starSize * 0.92 + 0.05;
    const travel = (u: number) => calm ? 0.18 * u : TAU * turns * (u + 0.32 * u * (1 - u));
    const expand = keys([0, 0.68], [0.17, 1.05], [0.28, 1], [0.78, 1], [1, 0.83]);
    const point = (a: number, u: number): [number, number] => [
      k * radius * expand(u) * Math.cos(a),
      k * (level - land(u) * 0.65 + depth * Math.sin(a) + tilt * Math.cos(a)),
    ];
    for (let i = 0; i < n; i++) {
      const start = phase + TAU * i / n;
      const angle = (u: number) => start + travel(u);
      const weight = (u: number) => 1 - 0.21 * Math.sin(angle(u));
      const show = (u: number) => ease.outBack(span(u, 0.035 + i * 0.018, 0.18 + i * 0.018))
        * (1 - ease.smooth(span(u, 0.76 + i * 0.014, 0.91 + i * 0.008)));
      fx.ribbon({
        name: 'trails', segments: 18, tail: u => 1 - Math.min(1, show(u)),
        path: (s, u) => point(angle(u) - wake * (1 - s) * Math.min(1, 4 / n), u),
        width: u => k * starSize * (fx.look.theme.pixel > 0 ? 0.41 : 0.31) * weight(u) * show(u), taper: s => s ** 0.54,
        color: ['secondary', 'primary', 'core'], glow: 0.45,
      });
      fx.shape(orbitBadge, {
        name: 'stars', pos: u => point(angle(u), u), size: u => 1.31 * k * starSize * weight(u) * show(u),
        rot: u => 0.38 * Math.cos(angle(u)), color: 'accent', color2: 'primary', color3: 'core', glow: 0.32,
      });
    }
    fx.sound('hit', { pitch: 0.83, volume: 0.37 });
    fx.sound('sparkle', { at: 0.18, pitch: 1.18, volume: 0.44 });
    fx.sound('pop', { at: 2 * blackout, pitch: 0.62, volume: 0.28 });
  },
});
