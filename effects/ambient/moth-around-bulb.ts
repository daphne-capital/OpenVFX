import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { flutterMoth, lampRays, pendantBulb } from '../../shapes/ambient-moth-around-bulb.ts';

type Param = 'radius' | 'mothSize' | 'bulbSize' | 'beats' | 'rays' | 'reach' | 'shade' | 'count';

function draw(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const start = fx.rand.range(0, TAU);
  const brightness = Math.sqrt(fx.intensity);
  const close = { size: keys([0, 1], [.2, .92], [.76, 0]) };
  const light = p.bulbSize * (1.52 + .14 * brightness);
  fx.shape(lampRays, {
    name: 'rays', size: light, color: 'primary', color2: 'accent', glow: .4,
    p: {
      count: Math.round(p.rays),
      reach: u => p.reach * (1 + (calm ? 0 : .12) * Math.cos(2 * TAU * u)),
    },
    close: { size: keys([0, 1], [.48, 0]) },
  });
  fx.shape(pendantBulb, {
    name: 'bulb', size: p.bulbSize, color: 'core', color2: 'primary', color3: 'secondary',
    p: { shade: p.shade }, close,
  });

  const count = Math.max(1, Math.round(p.count * fx.intensity));
  for (let i = 0; i < count; i++) {
    const offset = start + TAU * i / count;
    const phase = fx.rand.range(0, TAU);
    const angle = (u: number) => offset + (calm ? .04 * Math.sin(TAU * u) :
      TAU * u + .15 * Math.sin(phase + 3 * TAU * u));
    function position(u: number): Vec2 {
      const a = angle(u);
      const r = p.radius * (1 + .093 * Math.sin(3 * a + phase) + .042 * Math.cos(5 * a));
      return [r * Math.cos(a), .84 * r * Math.sin(a)];
    }
    fx.shape(flutterMoth, {
      name: 'moths', pos: position, rot: u => angle(u) - .22 * Math.cos(3 * angle(u) + phase),
      size: p.mothSize, color: 'accent', color2: 'secondary', color3: 'core',
      p: { spread: u => calm ? .92 : .76 + .24 * Math.cos(TAU * Math.round(p.beats) * u + phase) },
      close: { size: keys([0, 1], [.54, 0]) },
    });
  }
  fx.sound('charge', { loop: true, pitch: 1.25, volume: .09 });
}

export default defineEffect({
  id: 'ambient.moth-around-bulb',
  title: 'Moth circling a bright bulb',
  category: 'ambient',
  use: 'Place at the centre of a hanging light for a fluttering visitor on a summer night.',
  find: {
    en: ['insect circling bright bulb', 'moth attracted to light', 'bug flying around lamp'],
    zh: ['飞蛾绕灯', '飞虫围着灯泡飞', '扑灯的蛾子'],
  },
  kind: 'orbit',
  objects: ['bulb'],
  events: ['ambient.fireflies'],
  timing: 'loop',
  duration: 3,
  release: .56,
  extent: 2.15,
  extentMax: 2.9,
  params: {
    count: { default: 1, min: 1, max: 4, about: 'Number of insects sharing the lamp, rounded to the nearest integer.' },
    radius: { default: 1.43, min: 1.15, max: 1.9, about: 'Mean horizontal distance from the light in units.' },
    mothSize: { default: .5, min: .34, max: .66, about: 'Half the span of the open wings in units.' },
    bulbSize: { default: 1.12, min: .81, max: 1.31, about: 'Size of the lamp and its surrounding light in units.' },
    beats: { default: 13, min: 5, max: 17, about: 'Wingbeats per lap, rounded to a whole number.' },
    rays: { default: 10, min: 6, max: 16, about: 'Number of rays around the filament, rounded to a whole number.' },
    reach: { default: 1, min: .45, max: 1.45, about: 'Length multiplier for the rays of light.' },
    shade: { default: 0, min: 0, max: 1, about: 'Size of the pleated lampshade, with 0 for a bare bulb.' },
  },
  variants: {
    brightShade: {
      about: 'A winged insect circles a warm pleated shade in a window.',
      colors: ['#ffba50', '#702f5e', '#ff8274', '#fff9cd'],
      params: { shade: 1, bulbSize: 1.29, radius: 1.62, rays: 8 },
    },
    porchLight: {
      about: 'Three small moths chase a cool outdoor light.',
      colors: ['#59bfff', '#5955bb', '#89ffe1', '#effcff'],
      params: { count: 3, mothSize: .37, rays: 14, bulbSize: .85 },
    },
    lunaMoth: {
      about: 'A broad green moth takes slow beats around a quiet lamp.',
      colors: ['#fee591', '#257577', '#aafcaf', '#fffce2'],
      speed: .72, params: { mothSize: .66, beats: 6, reach: .49, rays: 6 },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
