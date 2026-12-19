import { defineEffect, ease, TAU, type Fx } from '../../core/index.ts';
import { barrelOrgan, dancingShade, organPool } from '../../shapes/street-organ-dance.ts';

type Controls = 'count' | 'radius' | 'depth' | 'height' | 'kick' | 'reach' | 'steps' | 'organSize';

function dance(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { count, radius, depth, height, kick, reach, steps, organSize } = fx.p as Record<Controls, number>;
    const scale = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const start = fx.rand.range(0, TAU);
    const phase = fx.rand.range(0, TAU);
    const measure = (u: number) => phase + (calm ? 0 : TAU * u * Math.round(steps));
    const lane = radius * scale;
    const light = lane + 1.18 * scale;
    const lightDepth = lane * depth + 1.18 * scale;
    const dim = { alpha: (t: number) => 1 - ease.smooth(Math.min(1, t / 0.86)) };
    const softStop = calm && fx.look.solid === 0;
    const close = softStop ? dim : { size: (t: number) => 1 - ease.smooth(Math.min(1, Math.max(0, (t - 0.21) / 0.65))) };
    const bow = softStop ? dim : { size: (t: number) => 1 - ease.smooth(Math.min(1, t / 0.37)) };
    fx.shape(organPool, {
      name: 'lamplight', size: [light, lightDepth], space: 'ground', close, glow: 0,
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { lane: lane / light, aspect: lightDepth / (depth * light), power: calm ? 0.6 : 1,
        pulse: u => Math.cos(measure(u) * 2), offset: start },
    });
    fx.shape(organPool, {
      name: 'cobbles', size: [light, lightDepth], space: 'ground', close, glow: 0,
      color: 'secondary', color2: 'primary', color3: 'accent', p: { border: 1, offset: start },
    });
    fx.shape(barrelOrgan, {
      name: 'organ', size: organSize * scale, close, glow: 0,
      color: 'secondary', color2: 'accent', color3: 'primary',
      p: { turn: measure, swell: u => Math.sin(measure(u) * 2) },
    });
    // Opposite feet lead on neighbouring figures. The beat and the orbit both close in one bar.
    for (let i = 0; i < n; i++) {
      const offset = start + TAU * i / n;
      const time = (i % 2) * Math.PI + fx.rand.range(-0.28, 0.28);
      const angle = (u: number) => offset + (calm ? 0 : TAU * u);
      const beat = (u: number) => time + (calm ? 0.72 : measure(u));
      const h = height * scale * fx.rand.range(0.95, 1.04);
      fx.shape(dancingShade, {
        name: i % 2 ? 'skirts' : 'hats', space: 'ground', glow: 0, size: h, close: bow,
        pos: u => [lane * Math.cos(angle(u)), lane * depth * Math.sin(angle(u))],
        color: 'secondary', color2: 'primary', color3: 'accent',
        p: { beat, skirt: i % 2, lift: kick * (calm ? 0.45 : 1), reach, facing: i % 2 ? 1 : -1,
          lean: u => 0.12 * Math.sin(beat(u) + 0.65) },
      });
    }
    fx.sound('sparkle', { loop: true, volume: 0.14, pitch: 0.72 });
    fx.sound('coin', { when: 'stop', volume: 0.16, pitch: 0.78 });
  };
}

export default defineEffect({
  id: 'shadow.street-organ-dance', category: 'shadow', title: 'Dancing shadows around a street organ',
  use: 'Place at the centre of a lamplit square while a street organ plays to send skipping shadows around its wheels.',
  find: {
    en: ['dancing shadows circle street organ', 'shadow dancers in a ring', 'silhouettes skipping around a barrel organ', 'round dance in lamplight'],
    zh: ['影子围着街头风琴跳舞', '手摇风琴旁的剪影', '灯下环舞的人影', '围成一圈跳舞的影子'],
  },
  kind: 'shadow', objects: ['organ', 'cobbles'], events: ['debuff.charm'],
  timing: 'loop', duration: 4, attack: 0.42, release: 0.56, extent: 2.94, extentMax: 3.44,
  params: {
    count: { default: 6, min: 3, max: 8, about: 'Number of dancers in the circle.' },
    radius: { default: 1.75, min: 1.45, max: 2.25, about: 'Distance of the dancers from the organ in units.' },
    depth: { default: 0.78, min: 0.68, max: 1, about: 'Depth of the oval relative to its width.' },
    height: { default: 0.68, min: 0.48, max: 0.8, about: 'Scale of each shadow from its waist to the edge of its pose.' },
    kick: { default: 0.38, min: 0.12, max: 0.52, about: 'How far a dancer kicks the free foot up and out.' },
    reach: { default: 0.88, min: 0.45, max: 1.1, about: 'Height of the raised arms on alternating beats.' },
    steps: { default: 5, min: 2, max: 8, about: 'Pairs of steps and crank turns per circuit.' },
    organSize: { default: 0.78, min: 0.5, max: 0.93, about: 'Size of the wheeled street organ at the centre.' },
  },
  variants: {
    twilight: { about: 'Three slow dancers take long steps under violet lamps.', speed: 0.68,
      colors: ['#9589e7', '#30265d', '#ffb969'], params: { count: 3, steps: 3, height: 0.78, radius: 1.55 } },
    carnival: { about: 'A wide ring of nimble dancers kicks high in a brisk fairground reel.', speed: 1.25,
      colors: ['#e9754d', '#612537', '#ffdd79'], params: { count: 8, steps: 7, kick: 0.51, radius: 2.2, depth: 0.93 } },
    moonlit: { about: 'Four small shadows turn in a blue pool of light around an unseen musician.',
      colors: ['#629cc5', '#162a47', '#a5eee2'], parts: { organ: { off: true } },
      params: { count: 4, height: 0.56, radius: 1.48, kick: 0.18, depth: 1 } },
  },
  build: dance(false), reduced: dance(true),
});
