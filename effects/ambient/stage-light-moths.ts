import { clamp01, defineEffect, ease, keys, TAU, type Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { footlightShaft, theatreCan, velvetMoth } from '../../shapes/stage-light-moths.ts';

type Controls = 'count' | 'radius' | 'span' | 'beats' | 'lantern' | 'reach' | 'spread' | 'swing' | 'dip';

function theatre(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const lamp = (u: number) => 1 - p.dip * ease.smooth(clamp01((u - 0.27) / 0.1)) * ease.smooth(clamp01((0.98 - u) / 0.18));
  const tilt = (u: number) => p.swing * Math.sin(TAU * u) * (calm ? 0.12 : 1);
  const shut = { size: keys([0, 1], [0.16, 0.9], [0.56, 0]) };
  const width = p.spread + p.swing + 0.13;
  fx.shape(footlightShaft, {
    name: 'beam', size: [width * k, p.reach * k], color: 'primary', color2: 'secondary', color3: 'accent',
    p: { width: p.spread / width, tilt: u => tilt(u) / width, mouth: 0.35 * p.lantern / width, lamp },
    glow: flat ? 0 : 0.65, close: shut,
  });
  if (!flat) {
    fx.shape(glow, {
      name: 'radiance', size: u => 1.43 * k * p.lantern * lamp(u), color: 'primary', color2: 'accent',
      glow: 0.8, alpha: 0.78, p: { power: 2.2 }, close: shut,
    });
  }
  fx.shape(theatreCan, {
    name: 'fixture', size: k * p.lantern, color: 'primary', color2: 'secondary', color3: 'core', p: { lamp },
    close: { size: keys([0, 1], [0.4, 1], [0.89, 0]) },
  });
  fx.shape(glow, {
    name: 'radiance', size: [u => 0.51 * k * p.lantern * lamp(u), u => 0.32 * k * p.lantern * lamp(u)],
    color: 'core', color2: 'primary', glow: 0.68, p: { power: flat ? 4 : 1.65 }, close: shut,
  });
  fx.light({ name: 'radiance', color: 'primary', radius: k * p.reach, intensity: u => 0.85 * lamp(u) });

  const number = Math.max(2, Math.round(p.count * Math.min(k, 1.35) * (calm ? 0.64 : 1)));
  const start = fx.rand.next();
  for (let i = 0; i < number; i++) {
    const phase = TAU * (start + (i + 0.25 * fx.rand.next()) / number);
    const wobble = TAU * fx.rand.next();
    const turns = i % 4 === 2 ? -1 : 1;
    const orbit = p.radius * ((turns < 0 ? 0.58 : 0.87) + 0.15 * fx.rand.next());
    const depth = 0.68 + 0.19 * fx.rand.next();
    const span = k * p.span * (0.88 + 0.23 * fx.rand.next());
    const beats = calm ? 2 : Math.round(p.beats * (0.83 + 0.33 * fx.rand.next()));
    const angle = (u: number) => phase + (calm ? 0.1 * Math.sin(TAU*u+wobble) : TAU*u*turns + 0.16*Math.sin(TAU*3*u+wobble));
    const x = (a: number) => orbit * (Math.cos(a) + 0.105 * Math.cos(4*a+wobble));
    const y = (a: number) => orbit * (depth * Math.sin(a) + 0.115 * Math.sin(3*a+wobble)) - 0.31;
    fx.shape(velvetMoth, {
      name: 'moths', color: i % 3 === 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
      pos(u) {
        const a = angle(u);
        return [k*x(a), k*y(a)];
      },
      rot: u => angle(u) + (turns < 0 ? Math.PI : 0) + 0.32 * Math.sin(5*angle(u)+wobble),
      size: u => span * (1 - 0.18 * Math.sin(angle(u))),
      p: {
        lamp,
        wing: u => 1 - (calm ? 0.08 : 0.28) * (1 + Math.sin(TAU*beats*u+wobble)),
        lit(u) {
          const a = angle(u);
          const h = clamp01(-y(a) / p.reach);
          const edge = (1-h)*0.35*p.lantern + h*p.spread - Math.abs(x(a) - h*tilt(u));
          return lamp(u) * clamp01(h*6) * ease.smooth(clamp01(0.5+edge/p.span));
        },
      },
      close: { size: keys([0, 1], [0.14, 0.96], [0.62 + 0.24*fx.rand.next(), 0]) },
    });
  }
  fx.sound('whoosh', { loop: true, volume: calm ? 0.035 : 0.08, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.stage-light-moths',
  title: 'Moths circling a glowing stage light',
  category: 'ambient',
  use: 'Place the lens above a stage to draw moths banking through a moving pool of light.',
  find: {
    en: ['moths circling glowing stage light', 'moths fluttering in a spotlight', 'insects around a theatre lamp', 'bugs in concert lighting'],
    zh: ['飞蛾环绕舞台灯', '聚光灯下的飞虫', '飞蛾绕着剧场射灯飞舞'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 4, release: 0.6,
  extent: 2.16, extentMax: 2.75,
  kind: 'flock', objects: ['fixture'],
  params: {
    count: { default: 8, min: 3, max: 12, about: 'Number of moths at normal intensity.' },
    radius: { default: 1.4, min: 1.04, max: 1.85, about: 'Width from the lens to the outer flight path.' },
    span: { default: 0.245, min: 0.18, max: 0.33, about: 'Half span of the open wings in units.' },
    beats: { default: 15, min: 6, max: 21, about: 'Typical number of wing beats per lap of the slow group.' },
    lantern: { default: 0.94, min: 0.68, max: 1.18, about: 'Size of the hanging lantern and its lens.' },
    reach: { default: 2.16, min: 1.35, max: 2.75, about: 'Length of the light shaft below the lens.' },
    spread: { default: 1.06, min: 0.55, max: 1.35, about: 'Half width of the fan of light at full reach.' },
    swing: { default: 0.34, min: 0.06, max: 0.68, about: 'Sideways sweep of the beam at full reach.' },
    dip: { default: 0.12, min: 0, max: 1, about: 'Depth of the lighting cue, from 0 for steady light to 1 for blackout.' },
  },
  variants: {
    blackout: {
      about: 'The empty stage goes dark for a beat before the light comes back up for the next cue.',
      params: { dip: 1, swing: 0.06, spread: 1.3 }, parts: { moths: { off: true } },
    },
    followSpot: {
      about: 'A narrow blue follow spot swings past a few large moths on a quiet stage.',
      colors: ['#64cfff', '#5352b8', '#ffbc86'], params: { count: 4, span: 0.32, spread: 0.56, swing: 0.67, reach: 2.48 },
    },
    mothShadow: {
      about: 'Dark moth silhouettes briefly cut across a narrow shaft of warm light.',
      colors: ['#fff1bc', '#ffc873', '#fff8de'], scale: 1.12,
      params: { count: 3, radius: 1.08, span: 0.33, beats: 8, lantern: 0.72, reach: 2.1, spread: 0.64, swing: 0.06, dip: 0 },
      parts: { moths: { colors: ['#090712', '#0e0b18', '#06050d', '#141120'], size: 1.55 } },
    },
    amberSwarm: {
      about: 'A dense cloud of small moths darts around a steady amber floodlight.',
      colors: ['#ffb13b', '#a94838', '#ffdf93'], params: { count: 12, span: 0.2, beats: 19, spread: 1.32, dip: 0 }, speed: 1.25,
    },
  },
  build(fx) { theatre(fx, false); },
  reduced(fx) { theatre(fx, true); },
});
