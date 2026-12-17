import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { settlingMoth } from '../../shapes/nature-moth-landing.ts';

type Params = 'count' | 'span' | 'height' | 'radius' | 'turns' | 'beats' | 'spread' | 'shadow' | 'spots' | 'sparks';
const duration = 2.4;
const contact = 0.61;

function draw(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count);
  const span = p.span / Math.sqrt(n);
  const phase = fx.rand.next() * TAU;
  const face = fx.rand.next() < 0.5 ? 1 : -1;
  const fly = (u: number) => clamp01(u / contact);
  const height = (u: number) => 1 - ease.inOut(fly(u));
  const rest = (u: number) => ease.inOut(clamp01((u - contact + 0.025) / 0.15));
  const size = keys([0, 0], [0.08, 1], [0.8, 1], [0.96, 0]);
  const moths = Array.from({ length: n }, (_, i) => {
    const theta = i * TAU / n;
    const x = (i - (n - 1) / 2) * span * 1.42;
    const y = n > 1 ? 0.14 * Math.cos(theta) : 0;
    const angle = (u: number) => theta + face * TAU * p.turns * (calm ? 0.15 : 1) * (fly(u)-1);
    const drift = (u: number) => (calm ? 0.15 : 1) * p.radius * (1 - fly(u)**3);
    const ground = (u: number): [number, number] => [
      x * ease.inOut(fly(u)) + drift(u) * Math.cos(angle(u)),
      y * ease.inOut(fly(u)) + 0.36 * drift(u) * Math.sin(angle(u)),
    ];
    const beat = (u: number) => Math.sin(phase + theta + TAU * p.beats * fly(u));
    const wings = {
      spread: (u: number) => (0.81 + (calm ? 0.035 : 0.19) * beat(u)) * (1 - rest(u)) + p.spread * rest(u),
      fold: (u: number) => 0.08 + 0.62 * rest(u),
      spot: p.spots,
    };
    return { x, y, ground, beat, wings, angle };
  });
  for (const { ground, wings } of moths) {
    const width = (u: number) => span * p.shadow * size(u) * (1 - 0.38 * height(u));
    fx.shape(settlingMoth, {
      name: 'shadow', space: 'ground', color: fx.recoloured('shadow', true) ? 'primary' : 'dark',
      pos: u => [ground(u)[0], ground(u)[1] - 0.37 * span * size(u)],
      size: [width, u => width(u) * 0.63],
      p: { ...wings, shade: 1, ash: fx.recoloured('shadow', true) ? 0 : 1 },
      alpha: fx.look.solid ? 1 : u => 0.92 - 0.2 * height(u), glow: 0,
    });
  }
  for (const { ground, beat, wings, angle, x, y } of moths) {
    fx.shape(settlingMoth, {
      name: 'moths', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      pos: u => {
        const [gx, gy] = ground(u);
        return [gx, gy + height(u) * (calm ? 0.26 : p.height + beat(u) * 0.075)];
      },
      rot: u => (calm ? 0.05 : 0.28) * Math.sin(angle(u)) * (1 - fly(u)) + face * 0.09,
      size: u => size(u) * span,
      p: { ...wings, ash: fx.recoloured('moths') ? 0 : 1 },
    });
    fx.sprites({
      name: 'sparks', at: duration * contact, count: p.sparks * fx.intensity / n, emit: 0.075,
      sprite: 'spark', life: [0.38, 0.58], from: { shape: 'box', w: 0.82 * span, h: 0.06, at: [x, y - 0.18 * span] },
      speed: calm ? [0.25, 0.7] : [1.8, 2.95], dir: Math.PI * 0.5, spread: 2.85, gravity: 4.5,
      size: fx.look.solid ? [0.035, 0.059] : [0.064, 0.105], aspect: [1.6, 2.6],
      sizeOver: keys([0, 0.4], [0.15, 1], [0.45, 0.9], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.65,
    });
  }
  fx.sound('whoosh', { volume: 0.17, pitch: 1.75, at: 0.28 });
  fx.sound('pop', { volume: 0.19, pitch: 1.7, at: duration * contact });
  fx.signal('land', duration * contact);
}

export default defineEffect({
  id: 'nature.moth-landing',
  title: 'Grey moth landing shadow',
  category: 'nature',
  kind: 'shadow',
  objects: ['moths'],
  use: 'Play at the perch as a grey moth flutters down onto its shadow and folds its wings.',
  find: {
    en: ['grey moth landing shadow', 'gray moth', 'moth alighting', 'fluttering insect', 'moth shadow', 'wingbeats'],
    zh: ['灰蛾落地', '飞蛾投影', '飞蛾停落', '扑翅'],
  },
  events: ['land'],
  timing: 'once',
  duration, extent: 2.05, extentMax: 3.3, center: [0, 0.54],
  params: {
    count: { default: 1, min: 1, max: 3, about: 'Number of moths sharing the perch, rounded to a whole number.' },
    span: { default: 1.3, min: 0.9, max: 1.65, about: 'Half span of a single moth before it folds its wings.' },
    height: { default: 1.33, min: 0.76, max: 1.75, about: 'Height above the perch on entry.' },
    radius: { default: 0.67, min: 0.18, max: 1.38, about: 'Radius of the approach around the perch.' },
    turns: { default: 0.78, min: 0.28, max: 1.95, about: 'Orbits completed before touchdown.' },
    beats: { default: 4.2, min: 2, max: 6, about: 'Wingbeats during the approach.' },
    spread: { default: 0.74, min: 0.45, max: 1, about: 'Fraction of the wingspan held open at rest.' },
    shadow: { default: 1.08, min: 0.85, max: 1.32, about: 'Size of the cast silhouette relative to the moth.' },
    spots: { default: 1, min: 0.45, max: 1.5, about: 'Diameter of the paired eyespots relative to normal.' },
    sparks: { default: 6, min: 2, max: 42, about: 'Number of tiny sparks kicked up by the landing.' },
  },
  variants: {
    circlingSparks: {
      about: 'Three copper moths circle the perch and send out a spray of gold sparks as they land.',
      colors: ['#dc854c', '#713544', '#ffd976'], params: { count: 3, radius: 1.31, turns: 1.5, sparks: 39 },
      parts: { sparks: { colors: ['#ff8118', '#ffc336', '#ffab25'] } },
    },
    moonlit: {
      about: 'A large pale blue moth glides slowly in and rests with its wings wide open.',
      colors: ['#afd9ff', '#34507d', '#fffad6'], speed: 0.76, params: { spread: 1, span: 1.61, beats: 2, turns: 0.4 },
    },
    twin: {
      about: 'Two pink moths flutter down in a hurry and tuck their wings tight.',
      colors: ['#ec7097', '#713972', '#ffd3da'], speed: 1.32, params: { count: 2, spread: 0.48, radius: 1.05, beats: 5.6 },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
