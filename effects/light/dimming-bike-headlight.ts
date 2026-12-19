import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { bikeFront, bikeLens, bikeThrow } from '../../shapes/dimming-bike-headlight.ts';

type Dial = 'radius' | 'reach' | 'spread' | 'drain' | 'rise' | 'flutes' | 'bloom' | 'aim';

export default defineEffect({
  id: 'light.dimming-bike-headlight',
  title: 'Dimming bike headlight',
  category: 'light', kind: 'glow', objects: ['bike', 'reflector'],
  use: 'Place at the centre of a bicycle headlamp when its battery runs down and the light on the road recedes.',
  find: {
    en: ['dimming bike headlight', 'bicycle lamp fading out', 'dying bicycle headlamp', 'bike light losing power', 'single headlight dimming'],
    zh: ['自行车前灯变暗', '单车车灯渐灭', '自行车头灯电量不足', '车前灯光衰减'],
  },
  events: ['charge.release'],
  timing: 'once', duration: 2.4, extent: 2.1, extentMax: 3, center: [0.12, -0.78],
  params: {
    radius: { default: 0.53, min: 0.37, max: 0.69, about: 'Outside radius of the round headlamp.' },
    reach: { default: 2.34, min: 2.09, max: 3.1, about: 'Distance to the bright patch ahead of the wheel.' },
    spread: { default: 1.03, min: 0.56, max: 1.42, about: 'Half-width of the light cast on the road.' },
    drain: { default: 0.78, min: 0.46, max: 0.89, about: 'Fraction of the play before the bulb goes dark.' },
    rise: { default: 0.29, min: 0.17, max: 0.47, about: 'Handlebar rise as a fraction of the bar span on each side.' },
    flutes: { default: 12, min: 6, max: 20, about: 'Number of glass facets around the bulb.' },
    bloom: { default: 1.18, min: 0.67, max: 1.55, about: 'Radius of the glare at full power.' },
    aim: { default: 0.25, min: -0.32, max: 0.43, about: 'Angle of the beam to the right of the wheel in radians.' },
  },
  variants: {
    dynamo: {
      about: 'A warm, wide vintage dynamo lamp dies slowly as the bike coasts to a stop.',
      colors: ['#ffb648', '#95452a', '#ffe384', '#fff8db'], speed: 0.78,
      params: { radius: 0.67, spread: 1.4, rise: 0.46, flutes: 8, aim: -0.23, drain: 0.88 },
    },
    highBeam: {
      about: 'A narrow ice-blue beam reaches well ahead of a low racing handlebar.',
      colors: ['#64caff', '#31496f', '#96ecff', '#f4fcff'],
      params: { spread: 0.59, reach: 3.08, radius: 0.4, rise: 0.18, aim: 0.07, bloom: 1.5 },
    },
    lastCharge: {
      about: 'A short weak patch of light quickly collapses into a small bulb.',
      speed: 1.34, params: { drain: 0.5, reach: 2.1, bloom: 0.72, radius: 0.39, spread: 0.72 },
      parts: { glare: { opacity: 0.35 } },
    },
  },
  build(fx) {
    const { radius, reach, spread, drain, rise, flutes, bloom, aim } = fx.p as Record<Dial, number>;
    const phase = fx.rand.range(-Math.PI, Math.PI);
    const angle = aim + fx.rand.range(-0.035, 0.035);
    const x = Math.sin(angle), y = -Math.cos(angle);
    const gain = Math.sqrt(fx.intensity);
    const power = (u: number) => 1 - ease.smooth(clamp01((u - 0.055) / (drain - 0.055)));
    const body = (u: number) => ease.smooth(clamp01((0.97 - u) / 0.24));
    const length = (u: number) => reach * Math.sqrt(power(u));
    const width = (u: number) => spread * Math.sqrt(power(u));
    const contact = (u: number) => width(u) * ease.smooth(clamp01((-y * length(u) - 1.7) / 0.38));
    const slant = 0.5 * x * reach / spread;
    const flat = fx.look.solid > 0;

    fx.shape(flat ? disc : glow, {
      name: 'pool', pos: u => [x * length(u), y * length(u)],
      size: [u => 1.2 * contact(u), u => 0.28 * contact(u)], color: 'secondary', color2: 'accent',
      alpha: u => flat ? 1 : 0.87 * power(u), glow: 0.62, p: flat ? { radius: 0.88, hole: -0.1 } : { power: 1.3 },
    });
    fx.shape(bikeThrow, {
      name: 'beam', pos: u => [0.5 * x * length(u), 0.5 * y * length(u)], rot: -Math.PI / 2,
      size: [u => 1.16 * -y * length(u) * 0.5, u => 1.16 * width(u) * (1 + Math.abs(slant))],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { charge: power, throat: 0.34 * radius / spread, phase, slant }, glow: flat ? 0 : 0.72,
    });
    fx.shape(bikeFront, {
      name: 'bike', size: u => 1.82 * body(u), color: 'primary', color2: 'secondary', color3: 'accent',
      p: { rise }, glow: 0,
    });
    fx.shape(bikeLens, {
      name: 'reflector', size: u => radius * body(u), color: 'primary', color2: 'secondary', color3: 'accent',
      p: { flutes: Math.round(flutes), phase, charge: power }, glow: 0,
    });
    fx.shape(flat ? disc : glow, {
      name: 'glare', size: u => bloom * Math.sqrt(power(u)) * (flat ? 0.32 : 1),
      color: 'primary', color2: 'accent', alpha: u => flat ? 1 : power(u), glow: 0.9,
      p: flat ? { radius: 0.86, hole: -0.1 } : { power: 1.8 },
    });
    fx.shape(disc, {
      name: 'bulb', size: u => radius * 0.73 * Math.sqrt(power(u)), color: 'accent', color2: 'core',
      alpha: u => flat ? 1 : power(u) ** 0.6, glow: 0.85, p: { radius: 0.72, hole: -0.1, bloom: 0 },
    });
    fx.light({ name: 'bulb', radius: reach, color: 'primary', intensity: u => 1.2 * gain * power(u) });
    fx.sound('hit', { at: drain * fx.duration, volume: 0.08, pitch: 1.55 });
  },
});
