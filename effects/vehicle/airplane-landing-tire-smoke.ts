import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'vehicle.airplane-landing-tire-smoke',
  title: 'Airplane landing tire smoke',
  category: 'vehicle',
  use: 'Play at first main-wheel contact with the runway, with the aircraft rolling toward +x and the smoke trailing behind.',
  find: {
    en: ['airplane landing tire smoke', 'aircraft touchdown tyre puff', 'runway wheel spin up', 'landing gear rubber smoke', 'jet touchdown skid marks'],
    zh: ['飞机降落轮胎冒烟', '主起落架接地', '飞机着陆白烟', '跑道轮胎擦痕'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.16,
  extent: 2.05,
  extentMax: 2.95,
  center: [-0.52, 0.55],
  kind: 'vapour',
  objects: [],
  params: {
    count: { default: 15, min: 10, max: 28, about: 'Number of billows thrown back by the tires.' },
    radius: { default: 0.44, min: 0.30, max: 0.58, about: 'Half width of a fully opened smoke curl.' },
    speed: { default: 5.6, min: 3.6, max: 7.2, about: 'Initial backward speed of the tire smoke.' },
    rise: { default: 1.65, min: 0.55, max: 2.65, about: 'Buoyancy of the hot rubber plume.' },
    run: { default: 1.32, min: 0.84, max: 1.82, about: 'Distance along the runway before the tires grip.' },
    gauge: { default: 0.23, min: 0.14, max: 0.36, about: 'Spacing between the parallel rubber streaks.' },
    slip: { default: 0.22, min: 0.14, max: 0.32, about: 'Seconds of wheel slip before smoke production stops.' },
    linger: { default: 0.96, min: 0.68, max: 1.04, about: 'Lifetime of the longest lasting rolls of smoke.' },
  },
  variants: {
    lightPlane: { about: 'A fast, shallow puff with a short wheelbase for a light aircraft.', speed: 1.32, params: { count: 17, run: 0.91, gauge: 0.15, radius: 0.47, rise: 0.85, slip: 0.15, linger: 0.9, speed: 6.7 } },
    heavyJet: { about: 'A heavy arrival with broad twin tracks and a thick rising wake.', params: { count: 27, radius: 0.56, rise: 2.5, gauge: 0.34, slip: 0.3 }, colors: ['#c4cbd6', '#59677c', '#f4f5fc'] },
    wetRunway: { about: 'A cold, low sheet of spray without dry rubber marks.', colors: ['#a5d6e9', '#467999', '#e9ffff'], params: { speed: 7, rise: 0.6, run: 1.75, radius: 0.34 }, parts: { tracks: { off: true } } },
  },
  build(fx) {
    const { count, radius, speed, rise, run, gauge, slip, linger } = fx.p;
    const flat = fx.look.solid > 0;
    const reach = run * Math.sqrt(fx.intensity);
    const grow = keys([0, 0.24], [0.2, 0.77], [0.56, 1.12], [0.8, 1.17], [1, flat ? 0 : 1.22]);
    const disperse = keys([0, 0.55], [0.14, 1], [0.43, 0.88], [0.8, 0.23], [1, 0]);

    // The contact patch travels forward only during spin-up. The two swipes it leaves stay put.
    for (const side of [-1, 1]) {
      const offset = side * gauge * 0.5;
      const dur = slip + linger * 0.7;
      fx.ribbon({
        name: 'tracks', space: 'ground', dur,
        path: s => [s * reach, offset],
        head: u => Math.min(1, u * dur / slip),
        width: keys([0, 0.105], [0.38, 0.09], [0.74, 0.048], [1, 0]),
        taper: s => (1 - s * s) * (0.92 + 0.08 * Math.cos(54 * s)),
        color: fx.recoloured('tracks') ? 'secondary' : 'dark', glow: 0,
      });
      // The hot film follows each tread until it grips, then breaks up from the leading end.
      const film = slip + 0.24;
      fx.ribbon({
        name: 'shear', dur: film,
        path: (s, u) => [s * reach, offset + (1 - s) * radius * u * (0.65 + 0.08 * Math.sin(12 * s + u * 5))],
        head: u => Math.min(1, u * film / slip) * (1 - 0.55 * Math.max(0, (u * film - slip) / 0.24)),
        width: keys([0, 0.04], [0.27, radius * 0.29], [0.5, radius * 0.21], [1, 0]),
        taper: s => 1 - 0.83 * s, color: fx.recoloured('shear', true) ? 'primary' : 'core', alpha: flat ? 1 : 0.51, glow: 0,
      });
    }

    // A flattened pulse races along the pavement before the larger rolls lift free.
    fx.sprites({
      name: 'scuff', sprite: flat ? 'puff' : 'mote', count: 0.55 * count * fx.intensity, emit: slip * 0.52,
      life: [0.24, 0.42], speed: [speed, 1.42 * speed], dir: Math.PI, spread: 0.095, drag: 5,
      gravity: -0.9 * rise, rot: 0, size: [radius * 0.18, radius * 0.35], aspect: [2, 3.3],
      sizeOver: keys([0, 0.3], [0.24, 1], [0.68, 0.88], [1, 0]),
      color: ['core', 'primary', 'secondary'], alphaOver: disperse, glow: 0,
    });

    // Earlier smoke is faster and denser; the last thin wisps peel off near the end of the tracks.
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      const v = speed * (1 - 0.6 * t);
      const r = radius * (1 - 0.5 * t);
      const start = t * slip;
      const age = linger * (1 - t * 0.27);
      const tint = fx.recoloured('billows');
      fx.sprites({
        name: 'billows', sprite: 'puff', at: start, emit: slip / 5,
        count: count * fx.intensity / 5, life: [age * 0.72, age],
        dir: Math.PI - 0.25, spread: 0.38, speed: [v * 0.52, v], gravity: -rise, drag: 3.45,
        size: [0.64 * r, r], sizeOver: grow, aspect: [1.04, 1.36], spin: [-2.6, -0.5],
        color: i % 2 ? 'primary' : 'secondary', alpha: flat ? 0.92 : 0.72, alphaOver: disperse, glow: 0,
        each(p) {
          if (!tint) {
            const [red, green, blue] = p.rgb;
            const gray = (red + green + blue) / 3;
            p.rgb = [gray * 0.79 + red * 0.21, gray * 0.79 + green * 0.21, gray * 0.79 + blue * 0.21];
          }
        },
      });
      fx.sprites({
        name: 'crests', sprite: flat ? 'puff' : 'mote', at: start + 0.025, emit: slip / 5,
        count: count * fx.intensity / 8, life: [age * 0.58, age * 0.87],
        dir: Math.PI - 0.39, spread: 0.34, speed: [v * 0.68, v * 0.98], gravity: -rise, drag: 3.45,
        size: [0.35 * r, 0.73 * r], sizeOver: grow, aspect: [1, 1.45], spin: [-3, -0.6],
        color: 'core', alpha: flat ? 0.85 : 0.67, alphaOver: disperse, glow: 0,
      });
    }
    fx.feel({ shake: 0.095 });
    fx.sound('hit', { volume: 0.42, pitch: 0.65 });
    fx.sound('whoosh', { at: 0.03, volume: 0.46, pitch: 1.6 });
  },
});
