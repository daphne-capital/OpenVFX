import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { stripFalloff, stripFitting, stripMoth } from '../../shapes/strip-light-moths.ts';

type Param = 'count' | 'length' | 'thickness' | 'radius' | 'span' | 'laps' | 'flutter' | 'trail' | 'bloom' | 'lamp';

function flight(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { count, length, thickness, radius, span, laps, flutter, trail, bloom, lamp } = fx.p as Record<Param, number>;
    const globe = Math.round(lamp);
    const h = thickness * (globe ? 1.8 : 1);
    const w = globe ? h : length;
    const run = globe ? 0 : length - 0.5 * h;
    const phase = fx.rand.next() * TAU;
    const power = (u: number) => 1 - (calm ? 0.012 : 0.085) * (1 + Math.sin(u * TAU * 3 + phase));
    const close = { size: keys([0, 1], [0.15, 0.93], [0.78, 0]) };
    const soft = fx.look.edge > 0.2;
    fx.shape(stripFalloff, {
      name: 'aura', size: [run + bloom, bloom], color: 'primary', color2: 'secondary',
      p: { run: run / (run + bloom), power }, glow: soft ? 0.72 : 0, alpha: soft ? 0.68 : 1, close,
    });
    fx.shape(stripFitting, {
      name: 'fixture', size: [w, h], color: 'primary', color2: 'secondary', color3: 'core',
      p: { lamp: globe, power }, glow: soft ? 0.13 : 0, close,
    });

    const total = Math.max(2, Math.min(7, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.63 : 1))));
    for (let i = 0; i < total; ++i) {
      const drift = TAU * (i + 0.26 * fx.rand.next()) / total;
      const start = phase + (globe ? drift : i * 2.4) + 0.37 * fx.rand.next();
      const sign = i % 3 === 1 ? -1 : 1;
      const cycles = sign * (Math.round(laps) + (i % 3 === 2 ? 1 : 0));
      const r = radius * (0.63 + 0.37 * fx.rand.next());
      const size = span * (0.89 + 0.21 * fx.rand.next()) * (fx.look.theme.pixel ? 1.17 : 1);
      const beats = calm ? 2 : Math.round(flutter * (0.85 + 0.3 * fx.rand.next()));
      const beatPhase = fx.rand.next() * TAU;
      // A moth circles a moving patch of light instead of following a fixed ellipse.
      // Sample the very same curve in the past for the thin phosphorescent wake.
      const path = (u: number): [number, number] => {
        const t = u * TAU;
        const sweep = drift + (calm ? 0.045 * Math.sin(t + phase) : t);
        const a = start + (calm ? 0.09 * Math.cos(t + drift) : cycles * t + 0.23 * Math.sin(5 * t + drift));
        const swing = r * (1 + 0.13 * Math.sin(3 * a + beatPhase));
        return [0.68 * run * Math.sin(sweep) + swing * (globe ? 1 : 0.82) * Math.cos(a),
          swing * Math.sin(a) + r * 0.11 * Math.cos(4 * a + drift)];
      };
      const turn = (u: number) => {
        const [x, y] = path(u - 0.007);
        const [nx, ny] = path(u + 0.007);
        return calm ? start : Math.atan2(x - nx, ny - y);
      };
      const tint = i % 3 === 1 ? 'primary' : 'accent';
      if (!calm) {
        fx.ribbon({
          name: 'trails', path: (s, u) => path(u - (1 - s) * trail / Math.abs(cycles)),
          width: size * (0.095 + 0.42 * trail), segments: 16, head: 1, tail: 0, taper: s => s * (2 - s),
          color: ['secondary', tint, 'core'], glow: soft ? 0.82 : 0,
          close: { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.2, 1], [0.42, 0]) },
        });
      }
      fx.shape(stripMoth, {
        name: 'moths', pos: path, rot: turn, size, color: tint, color2: 'secondary', color3: 'core',
        p: { open: u => 1 - (calm ? 0.06 : 0.21) * (1 + Math.sin(TAU * beats * u + beatPhase)) },
        close: { size: keys([0, 1], [0.17, 0.89], [0.43 + 0.10 * fx.rand.next(), 0]) },
      });
    }
    fx.sound('whoosh', { loop: true, pitch: 1.8, volume: calm ? 0.025 : 0.065 });
  };
}

export default defineEffect({
  id: 'ambient.strip-light-moths', title: 'Moths looping around strip lights', category: 'ambient',
  use: 'Place at the centre of a fluorescent fitting to send moths spiralling along the tubes and back around their ends.',
  find: {
    en: ['moths looping around strip lights', 'insects circling fluorescent tubes', 'moths around a light bar', 'bugs fluttering around tube lights'],
    zh: ['飞蛾绕着灯管飞舞', '飞虫环绕日光灯', '灯带旁的飞蛾', '荧光灯下的虫群'],
  },
  events: ['ambient.fireflies'], kind: 'flock', objects: ['fixture'],
  timing: 'loop', duration: 5, release: 0.56, extent: 2.68, extentMax: 3.65,
  params: {
    count: { default: 6, min: 3, max: 7, about: 'Number of moths at normal intensity.' },
    length: { default: 1.68, min: 1.05, max: 2.12, about: 'Half length of the strip fixture in units.' },
    thickness: { default: 0.23, min: 0.15, max: 0.32, about: 'Half height of the double tube fitting, also sizing the globe.' },
    radius: { default: 1.12, min: 0.78, max: 1.55, about: 'Reach of each loop away from the light.' },
    span: { default: 0.32, min: 0.18, max: 0.39, about: 'Half span of an open pair of wings.' },
    laps: { default: 3, min: 1, max: 5, about: 'Whole turns per cycle for the slower moths.' },
    flutter: { default: 21, min: 9, max: 32, about: 'Typical number of wingbeats per cycle.' },
    trail: { default: 0.105, min: 0.05, max: 0.38, about: 'Fraction of a lap traced by the light behind each moth.' },
    bloom: { default: 0.92, min: 0.65, max: 1.34, about: 'Radius of the pool of light around the tubes.' },
    lamp: { default: 0, min: 0, max: 1, about: 'Use 0 for parallel strips or 1 for a single round lamp.' },
  },
  variants: {
    lampTrails: {
      about: 'Golden moths draw long luminous arcs around a single round lamp.',
      colors: ['#ffc05e', '#87426a', '#fff6b2'], params: { lamp: 1, trail: 0.35, radius: 1.48, bloom: 1.3, count: 6, laps: 2 },
    },
    nightShift: {
      about: 'Three large, slow moths flutter around a short blue work light.',
      colors: ['#529af6', '#484481', '#b9f7fc'], params: { count: 3, length: 1.16, span: 0.35, laps: 1, flutter: 11 },
    },
    bugZapper: {
      about: 'Small, fast moths hug a long violet pair of tubes.',
      colors: ['#ba69ff', '#643394', '#75ffef'], params: { count: 7, length: 2, radius: 0.79, span: 0.19, laps: 5, trail: 0.18 },
    },
  },
  build: flight(false), reduced: flight(true),
});
