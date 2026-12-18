import { defineEffect, ease, keys } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { sconce, sconceCast } from '../../shapes/wall-lamp-pop-on.ts';

export default defineEffect({
  id: 'light.wall-lamp-pop-on',
  title: 'Wall lamp pop on',
  category: 'light',
  use: 'Place at the bulb of a wall sconce when power comes on and stop it when the switch turns off.',
  find: {
    en: ['wall lamp pop on', 'wall sconce lights up', 'switch on corridor light', 'porch lamp turns on', 'wall light clicks on', 'bulb warming up'],
    zh: ['壁灯突然亮起', '打开壁灯', '走廊灯亮起', '门廊灯点亮', '灯泡通电'],
  },
  events: ['objective'],
  timing: 'sustained', duration: 2, attack: 0, release: 0.4,
  extent: 1.6, extentMax: 2.1, center: [0, -0.24],
  kind: 'glow', objects: ['fixture'], elemental: true,
  params: {
    brim: { default: 0.49, min: 0.35, max: 0.59, about: 'Half-width of the shade and the opening it lights.' },
    bulb: { default: 0.235, min: 0.15, max: 0.32, about: 'Radius of the glass under the shade.' },
    reach: { default: 1.7, min: 1.05, max: 2.22, about: 'Length of the fan of light down the wall.' },
    spread: { default: 1.17, min: 0.78, max: 1.64, about: 'How far the light fans out to either side.' },
    radius: { default: 1.23, min: 0.78, max: 1.65, about: 'Radius of the pool of light around the bulb.' },
    rays: { default: 7, min: 3, max: 11, about: 'Number of short rays at the instant the switch closes.' },
    delay: { default: 0.1, min: 0.04, max: 0.32, about: 'Seconds the lamp stays dark before it clicks on.' },
  },
  variants: {
    porch: {
      about: 'An amber porch light with a wide shade and a low pool of light.',
      colors: ['#ffba4a', '#a45625', '#ffdf80', '#fff8dc'], params: { brim: 0.59, reach: 1.23, spread: 1.55, rays: 5 },
    },
    nightLight: {
      about: 'A small blue night light that comes on quietly without a spray of rays.',
      colors: ['#67bcff', '#3e4a98', '#98edff'], scale: 0.78, params: { bulb: 0.16, radius: 0.82, reach: 1.1, spread: 0.8 },
      parts: { rays: { off: true } }, volume: 0.5,
    },
    emergency: {
      about: 'A red emergency lamp that snaps on fast and casts a long narrow beam.',
      colors: ['#ff4334', '#9c1c41', '#ff9666', '#fff4d8'], params: { delay: 0.04, rays: 11, reach: 2.2, spread: 0.82, bulb: 0.305 },
    },
  },
  build(fx) {
    const { brim, bulb, reach, spread, radius, rays, delay } = fx.p as Record<'brim' | 'bulb' | 'reach' | 'spread' | 'radius' | 'rays' | 'delay', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const focus = (fx.rand.next() - 0.5) * 0.33;
    const phase = fx.rand.angle();
    const breathe = (u: number) => 1 + 0.034 * Math.sin(phase + u * Math.PI * 2);
    const shut = { size: keys([0, 1], [0.21, 0.83], [0.64, 0]) };
    const body = { size: keys([0, 1], [0.35, 1], [0.85, 0]) };
    const on = { at: delay, close: shut };

    // A backwash on the plaster and a separate, more sharply cut fan below the lip.
    if (!flat) {
      fx.shape(glow, {
        ...on, name: 'halo', size: u => radius * k * breathe(u), color: 'secondary', color2: 'primary',
        alpha: 0.81, glow: 0.65, p: { power: 1.5 },
      });
    }
    fx.shape(sconceCast, {
      ...on, name: 'spill', size: [spread * k, u => reach * k * breathe(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: flat ? 0 : 0.48,
      p: { mouth: brim / spread, spread: 0.96, focus },
    });
    fx.shape(disc, {
      name: 'fixture', size: bulb * k * 1.76, color: 'secondary', color2: 'secondary',
      glow: 0, p: { radius: 0.55, hole: -0.1, bloom: 0 }, close: body,
    });
    fx.shape(disc, {
      ...on, name: 'bulb', size: u => bulb * k * 1.85 * breathe(u), color: 'accent', color2: 'core',
      glow: 0.64, p: { radius: 0.55, hole: -0.1, bloom: 0.7 },
    });
    // Keep the flash behind the shade so its lip stays sharp as the bulb catches.
    const catchLight = keys([0, 0.15], [0.19, 1], [0.5, 0.75], [1, 0]);
    fx.shape(flat ? disc : glow, {
      name: 'halo', at: delay, loop: false, dur: 0.33, color: 'accent', color2: 'core', glow: 0.8,
      size: u => radius * k * (flat ? 0.465 : 0.88) * catchLight(u),
      p: flat ? { radius: 0.55, hole: -0.1 } : { power: 2.5 }, close: shut,
    });
    fx.shape(sconce, {
      name: 'fixture', size: k, color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
      p: { brim, gleam: -0.39 + focus }, close: body,
    });
    const rayWidth = k * (flat ? 0.11 : 0.078);
    const count = Math.max(2, Math.round(rays * k));
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.045 + 0.91 * (i + 0.35 + fx.rand.next() * 0.3) / count);
      const dx = Math.cos(a), dy = Math.sin(a);
      const length = radius * (0.59 + 0.27 * fx.rand.next());
      fx.ribbon({
        name: 'rays', at: delay + 0.016 * fx.rand.next(), loop: false, dur: 0.25 + 0.1 * fx.rand.next(),
        path: (s, u) => {
          const r = k * (bulb + (length - bulb) * (0.56 * ease.outCubic(u) + 0.44 * s));
          return [dx * r, dy * r];
        },
        width: keys([0, 0], [0.22, rayWidth], [0.54, rayWidth * 0.75], [1, 0]),
        taper: s => Math.sin(Math.PI * s), color: flat ? 'accent' : ['core', 'accent'], glow: flat ? 0 : 0.9, close: shut,
      });
    }
    fx.light({ name: 'bulb', at: delay, color: 'primary', radius: reach * k, intensity: u => fx.intensity * breathe(u) });
    fx.sound('hit', { at: delay, pitch: 1.85, volume: 0.18 });
  },
});
