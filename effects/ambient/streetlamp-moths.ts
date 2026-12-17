import { defineEffect, ease, keys, TAU, type Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { streetLantern, lampMoth } from '../../shapes/streetlamp-moths.ts';

type Param = 'count' | 'radius' | 'height' | 'wings' | 'flutter' | 'flicker' | 'lantern' | 'halo';

const dips = keys([0, 0], [0.11, 0], [0.14, 0.91], [0.17, 0.19], [0.2, 0.62],
  [0.24, 0], [0.48, 0], [0.52, 1], [0.58, 0.1], [0.71, 0], [0.78, 0.51], [0.8, 0], [1, 0]);

function night(fx: Fx<Param>, calm: boolean) {
  const { p, rand } = fx;
  const close = { size: (u: number) => 1 - ease.smooth(Math.min(1, u * 1.85)) };
  const power = (u: number) => 1 - p.flicker * (calm ? 0.1 : 1) * dips(u);
  const count = Math.min(14, Math.ceil(p.count * Math.sqrt(fx.intensity) * (calm ? 0.6 : 1)));
  fx.sound('whoosh', { loop: true, volume: calm ? 0.04 : 0.1, pitch: 1.75 });
  const phase = rand.angle();
  if (fx.look.solid > 0) {
    fx.shape(ring, {
      name: 'halo', size: p.halo, color: 'accent', color2: 'accent', close,
      p: { radius: u => 0.35 + power(u) * 0.31, width: u => 0.062 * power(u) + 0.014 },
    });
  } else {
    fx.shape(glow, {
      name: 'halo', size: u => p.halo * (0.6 + 0.4 * power(u)), color: 'primary', color2: 'accent',
      alpha: u => power(u) * 0.84, glow: 0.78, close, p: { power: 1.5 },
    });
  }
  fx.shape(streetLantern, {
    name: 'lamp', size: p.lantern, color: 'secondary', color2: 'primary', color3: 'core',
    close, p: { power },
  });
  for (let i = 0; i < count; i++) {
    const start = phase + (i + rand.range(-0.28, 0.28)) * TAU / count;
    const turns = (calm ? 1 : 2 + rand.int(3)) * (i % 4 === 0 ? -1 : 1);
    const beat = calm ? 4 : rand.int(7) + 14;
    const twitch = rand.angle();
    const orbit = rand.range(0.68, 1);
    const size = p.wings * rand.range(0.73, 1.16);
    const tilt = rand.range(-0.33, 0.33);
    const flutter = p.flutter * (calm ? 0.2 : 1);
    const angle = (u: number) => start + TAU * turns * u + flutter * Math.sin(twitch + u * TAU * 5);
    fx.shape(lampMoth, {
      name: 'moths', color: 'accent', color2: i % 3 === 0 ? 'primary' : 'core', color3: 'secondary',
      close: { size: u => 1 - ease.smooth(Math.min(1, u * 2.8)) },
      pos(u) {
        const a = angle(u);
        const x = orbit * p.radius * Math.cos(a) + flutter * Math.cos(twitch + u * TAU * 7);
        return [x, orbit * p.height * Math.sin(a) + tilt * x + flutter * Math.sin(twitch + u * TAU * 8)];
      },
      size: u => size * (1 + Math.sin(angle(u)) * 0.16),
      rot: u => angle(u) + (turns < 0 ? Math.PI : 0) + tilt,
      p: { spread: u => 0.8 + 0.2 * Math.sin(twitch + beat * TAU * u) },
    });
  }
}

export default defineEffect({
  id: 'ambient.streetlamp-moths',
  title: 'Moths circling a flickering streetlamp',
  category: 'ambient',
  kind: 'orbit',
  objects: ['lamp'],
  use: 'Place the origin at the light of a streetlamp on a night path to draw a restless swarm of moths.',
  find: {
    en: ['insects circling flickering streetlamp', 'lamp moths', 'bugs around light', 'flying insects', 'night lantern swarm'],
    zh: ['飞蛾绕路灯', '灯下飞虫', '闪烁的街灯', '飞蛾扑火'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: 4,
  release: 0.46,
  extent: 1.65,
  extentMax: 2.12,
  params: {
    count: { default: 10, min: 4, max: 14, about: 'Number of moths at normal intensity.' },
    radius: { default: 1.21, min: 0.85, max: 1.57, about: 'Width from the lamp to the outer flight path.' },
    height: { default: 0.82, min: 0.46, max: 1.15, about: 'Vertical reach of the circling insects.' },
    wings: { default: 0.175, min: 0.1, max: 0.23, about: 'Half the wingspan of a typical moth.' },
    flutter: { default: 0.115, min: 0.02, max: 0.19, about: 'How far the moths dart off course.' },
    flicker: { default: 0.85, min: 0, max: 1, about: 'Depth of each flicker, with 0 for a steady lamp.' },
    lantern: { default: 1.29, min: 0.93, max: 1.54, about: 'Size of the lantern and post together.' },
    halo: { default: 1.35, min: 1, max: 1.59, about: 'Reach of the light around the lantern.' },
  },
  variants: {
    failingLight: {
      about: 'Small insects weave around a sputtering blue light in a narrow alley.',
      params: { radius: 0.94, count: 14, flicker: 1, wings: 0.103, flutter: 0.17 },
      colors: ['#76b4ff', '#3a448c', '#adfaff'],
    },
    glowingLamp: {
      about: 'Large moths circle the steady amber glow of a garden lamp.',
      params: { flicker: 0, halo: 1.55, count: 7, wings: 0.18, flutter: 0.05 },
      colors: ['#ffb045', '#743552', '#ffe485'], speed: 0.72,
    },
    dusk: {
      about: 'A few stragglers skim low in wide orbits around a small lamp at dusk.',
      params: { radius: 1.45, height: 0.49, count: 5, lantern: 1.02, halo: 1.08 },
    },
  },
  build(fx) { night(fx, false); },
  reduced(fx) { night(fx, true); },
});
