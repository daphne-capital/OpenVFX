import { defineEffect, ease, fall } from '../../core/index.ts';
import { heavedConcrete } from '../../shapes/root-heaved-slab.ts';

const duration = 1.8;
const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function heave(fx: Builder, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const weight = (u: number) => k * smooth(0.42 + u * 8) * (1 - smooth((u - 0.73) / 0.23));
  const retract = (u: number) => smooth((u - 0.78) / 0.16);
  const press = (u: number) => smooth((u - 0.09) / p.rise!);
  const lift = (u: number) => (calm ? 0.65 : 1) * press(u);
  const angle = (u: number) => p.tilt! * lift(u);
  const base = (u: number) => -0.48 + lift(u) * 0.22 + p.span! * Math.sin(angle(u));
  const cx = (u: number) => p.span! * (Math.cos(angle(u)) - 1);
  const roll = (u: number) => (calm ? 0.08 : 1) * p.tumble! * smooth((u - 0.18) / 0.69);

  // A woody knee just under the leading edge. Quieter forks descend from
  // points on the moving cambium instead of sliding over it as it bends.
  function root(s: number, u: number): [number, number] {
    const apex = 0.64;
    const x = -1.49 + 3.01 * s - 0.28 * lift(u) * s;
    const contact = base(u) + (x - cx(u) + 0.12) * Math.tan(angle(u));
    const curve = s < apex ? smooth(s / apex) : 1 - smooth((s - apex) / (1 - apex));
    const y = -0.88 + (contact + 0.86) * curve + 0.048 * Math.sin(18*s);
    return [x,y];
  }
  const grow = (u: number) => 0.21 + 0.79 * ease.outCubic(Math.min(1, u / (p.rise! + 0.18)));
  for (const [at, dx, dy] of [[0.25,-0.69,-0.45], [0.42,0.14,-0.97], [0.57,0.43,-1.02], [0.76,0.77,-0.72], [0.85,-0.05,-0.63]] as const) {
    fx.ribbon({
      name: 'rootlets', dur: duration, color: ['secondary','accent'], glow: 0,
      head: u => smooth((grow(u) - at) * 5) * (1 - retract(u)), width: u => weight(u) * p.girth! * 0.49,
      taper: s => (1 - s) * (1 + 0.11 * Math.sin(s * 17)),
      path(s, u) {
        const [x, y] = root(at, u);
        const w = weight(u);
        return [w * (x + dx * s + 0.075 * Math.sin(s * 8)), w * (y + dy * s * p.fork! - 0.12 * Math.sin(s * 4))];
      },
    });
  }
  for (const [offset, width, color] of [[0,1,'secondary'], [0.07,0.76,'accent'], [0.21,0.11,'core'], [-0.14,0.09,'secondary']] as const) {
    const taper = (s: number) => (1 - s ** 2.5) * (0.92 + 0.07 * Math.sin(22*s) + 0.04 * Math.cos(47*s));
    fx.ribbon({
      name: 'root', dur: duration, head: grow, tail: retract, color, glow: 0,
      width: u => weight(u) * p.girth! * width, taper,
      path(s, u) {
        const [x,y] = root(s, u);
        const bark = p.girth! * taper(s) * offset;
        return [weight(u) * (x - bark * 0.5), weight(u) * (y + bark * (1 + 0.22 * Math.sin(s * 28)))];
      },
    });
  }
  // Keep the pivot under the left edge during the pry; rotate around the
  // centre of the freed slab for a throw, not around the point of leverage.
  const mid = (p.depth! + 0.29) / 2;
  const box = (u: number) => 2.1 + 0.32 * Math.abs(Math.sin(roll(u)));
  const free = (u: number) => smooth(Math.abs(roll(u)) / 0.65);
  fx.shape(heavedConcrete, {
    name: 'slab', dur: duration, size: u => box(u) * weight(u),
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: {
      box, span: p.span!, depth: p.depth!, turn: u => angle(u) + roll(u),
      x: u => cx(u) + mid * (Math.sin(angle(u) + roll(u)) - Math.sin(angle(u))),
      y: u => base(u) + mid * (Math.cos(angle(u)) - Math.cos(angle(u) + roll(u))) - free(u) * lift(u) * 0.39,
      split: u => smooth((u - 0.1) / (0.7 * p.rise!)),
    },
  });
  for (const side of [-1,1]) {
    fx.sprites({
      name: 'chips', sprite: 'shard', count: p.chips! * fx.intensity, at: duration * (0.09 + 0.38 * p.rise!),
      emit: 0.13, life: [0.38,0.63],
      dir: Math.PI / 2 - side * 0.97, spread: 0.62, speed: [2.6*k, (calm ? 2.8 : 4.1)*k],
      gravity: 9*k, size: [0.058*k,0.115*k], aspect: [1,1.65], sizeOver: fall(0.58),
      color: ['core','primary','secondary'], glow: 0,
    });
  }
  fx.sound('hit', { at: duration * (0.09 + 0.38 * p.rise!), pitch: 0.64 });
  fx.feel({ at: duration * (0.09 + 0.38 * p.rise!), shake: 0.19 });
}

export default defineEffect({
  id: 'earth.root-heaved-slab',
  title: 'Tree root lifting concrete slab',
  category: 'earth',
  use: 'Place at a sidewalk joint where a growing tree root buckles the concrete and scatters chips.',
  find: {
    en: ['tree root lifting concrete slab', 'roots breaking pavement', 'buckled sidewalk', 'root heave', 'cracked paving stone'],
    zh: ['树根顶起水泥板', '树根撑裂路面', '人行道隆起', '混凝土板开裂'],
  },
  events: ['hit.heavy'], timing: 'once', duration,
  extent: 2.1, extentMax: 2.45, kind: 'debris', objects: ['slab'],
  params: {
    span: { default: 1.22, min: 0.89, max: 1.38, about: 'Half the paving slab length.' },
    depth: { default: 0.32, min: 0.19, max: 0.48, about: 'Thickness of the front concrete edge.' },
    tilt: { default: 0.49, min: 0.24, max: 0.59, about: 'Angle in radians pried up by the root.' },
    rise: { default: 0.34, min: 0.21, max: 0.52, about: 'Fraction of the play spent lifting the slab.' },
    girth: { default: 0.42, min: 0.26, max: 0.56, about: 'Thickness of the main root at the base.' },
    fork: { default: 1, min: 0.6, max: 1.36, about: 'Length of the dangling root forks.' },
    chips: { default: 9, min: 4, max: 17, about: 'Number of loose chips at each side.' },
    tumble: { default: 0, min: 0, max: 6.28, about: 'Extra radians of end-over-end spin; 0 keeps the slab on the root.' },
  },
  variants: {
    tumblingSlab: {
      about: 'A loose block of grey concrete tumbles end over end without the tree root.',
      parts: { root: { off: true }, rootlets: { off: true } },
      colors: ['#a8a6a0','#50515a','#d7cdbc','#e7e3d9'], params: { tumble: 6.28, span: 1.04, tilt: 0.28, depth: 0.43 },
    },
    oldOak: {
      about: 'A thick oak root slowly levers a weathered sidewalk panel off its bed.',
      colors: ['#b2aaa2','#503831','#b17745','#f7dfb9'], params: { girth: 0.56, rise: 0.52, fork: 1.24, chips: 5 },
    },
    quickSprout: {
      about: 'A thin green shoot snaps up a small pale paving tile in a shower of grit.',
      colors: ['#c1d3c9','#254946','#75cb55','#fff4cd'], speed: 1.35, scale: 0.81,
      params: { girth: 0.27, span: 0.9, depth: 0.2, rise: 0.22, chips: 15 },
    },
  },
  build(fx) { heave(fx, false); },
  reduced(fx) { heave(fx, true); },
});
