import { defineEffect, ease, keys } from '../../core/index.ts';
import { brokenCairn, cairnSpirit } from '../../shapes/stone-ghost.ts';

export default defineEffect({
  id: 'arcane.stone-ghost',
  title: 'Ghost rising from crumbling stone',
  category: 'arcane',
  use: 'Play at the heart of a stone seal when it breaks apart and frees a trapped ghost.',
  find: {
    en: ['ghost rising from crumbling stone', 'spirit escapes broken rock', 'haunted stone shatters', 'soul released from a cairn'],
    zh: ['幽灵从崩裂的石头中升起', '碎石释放灵魂', '石封破碎', '亡灵飘出岩石'],
  },
  events: ['break.stone', 'spell.cast'],
  elemental: true, timing: 'once', duration: 2.25,
  center: [0, 1], extent: 2.08, extentMax: 2.76,
  kind: 'glow', objects: ['stone'],
  params: {
    radius: { default: 1.13, min: 0.82, max: 1.45, about: 'Size of the stone before it cracks apart.' },
    split: { default: 0.32, min: 0.17, max: 0.48, about: 'Seconds for the faults to light up before they open.' },
    chips: { default: 21, min: 8, max: 38, about: 'Number of rock fragments thrown off the opening seal.' },
    kick: { default: 2.7, min: 1.5, max: 3.8, about: 'Launch speed of the fastest stone fragments.' },
    shroud: { default: 1.02, min: 0.74, max: 1.23, about: 'Span of the floating shroud and its outstretched arms.' },
    height: { default: 2.32, min: 1.8, max: 2.94, about: 'Distance the ghost rises before it vanishes.' },
    sway: { default: 0.24, min: 0.05, max: 0.48, about: 'Sideways drift of the spirit and the curl in its hem.' },
    motes: { default: 18, min: 6, max: 34, about: 'Glowing flecks pulled from the rubble in the ghost’s wake.' },
  },
  variants: {
    banshee: { about: 'A broad screaming spirit bursts out fast in a spray of hot splinters.',
      colors: ['#ff7e66', '#693254', '#ffce80'], speed: 1.25, params: { split: 0.18, shroud: 1.22, chips: 36, kick: 3.8, sway: 0.42 } },
    moonlit: { about: 'A pale blue soul climbs slowly and almost straight up from a heavy stone.',
      colors: ['#94ddff', '#494796', '#daffef'], speed: 0.8, params: { radius: 1.43, height: 2.91, sway: 0.06, split: 0.46, motes: 32 } },
    imp: { about: 'A tiny green haunt weaves low above a pebble with only a few loose chips.',
      colors: ['#92ffa7', '#35536d', '#f3fa89'], params: { radius: 0.84, shroud: 0.75, height: 1.85, chips: 9, sway: 0.48, motes: 7 } },
  },
  build(fx) {
    const { radius, split, chips, kick, shroud, height, sway, motes } = fx.p as Record<
      'radius' | 'split' | 'chips' | 'kick' | 'shroud' | 'height' | 'sway' | 'motes', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const r = radius * k;
    const phase = fx.rand.range(0, 6.283);
    const turn = fx.rand.range(-0.37, 0.37);
    const climb = height * k * (calm ? 0.71 : 1);
    const drift = sway * k * (calm ? 0.23 : 1);
    const reach = shroud * k;
    const open = keys([0, 0], [0.13, 0.59], [0.31, 1], [0.67, 1], [0.82, 0.86], [0.96, 0], [1, 0]);
    const x = (u: number) => drift * Math.sin(phase + 7.2*u) * Math.sin(Math.PI*u);
    const y = (u: number) => climb * (u + 0.5*u*(1-u));
    const duration = 2.21 - split;

    // Strands unspool from the split, then pull free of the rock and catch the hem.
    for (const side of [-1, 1]) {
      fx.ribbon({ name: 'wisps', at: split, dur: duration, segments: 24,
        path: (s, u) => [x(u*s) + side * reach * (0.22 + 0.12*Math.sin(6*s + phase + u*5)) * open(u), y(u*s)],
        width: u => 0.16*reach*open(u), taper: s => 0.18 + 0.82*s, head: 1,
        tail: keys([0, 0], [0.38, 0], [0.7, 0.45], [0.9, 1]), color: ['secondary', 'accent', 'primary'], glow: 0.56 });
    }
    fx.sprites({ name: 'motes', at: split, emit: 0.67, sprite: 'mote', count: motes * fx.intensity,
      from: { shape: 'disc', r: r*0.43 }, dir: Math.PI/2, spread: 1.55, speed: [0.45, 1.65],
      gravity: calm ? -0.45 : -1.85, drag: 0.95, life: [0.55, 0.99],
      size: [0.037*k, 0.078*k], sizeOver: keys([0, 0.3], [0.22, 1], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.82 });
    fx.shape(cairnSpirit, { name: 'ghost', at: split, dur: duration,
      size: u => reach*open(u), pos: u => [x(u), y(u)], rot: u => -0.42*x(u),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.21,
      p: { wave: u => phase + (calm ? 1.6 : 8.8)*u, reach: u => 0.03 + 0.26*ease.smooth(u), curl: 0.045 + drift*0.26 } });

    const stoneLife = split + 0.91;
    const breakAt = split / stoneLife;
    const shrink = keys([0, 1], [breakAt + 0.39, 1], [0.95, 0]);
    fx.shape(brokenCairn, { name: 'stone', dur: stoneLife,
      size: [u => r*shrink(u), u => r*0.74*shrink(u)],
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      p: { turn, heat: keys([0, 0], [breakAt, 1], [breakAt+0.13, 0.94], [0.83, 0]),
        split: u => ease.outCubic(Math.max(0, (u-breakAt)/(1-breakAt))),
        wear: keys([0, 0], [breakAt, 0], [0.68, 0.44], [1, 1]) } });
    for (const side of [-1, 1]) {
      fx.sprites({ name: 'rubble', at: split + 0.035, emit: 0.35, sprite: 'shard', count: chips * fx.intensity * 0.5,
        from: { shape: 'disc', at: [side*r*0.41, r*0.12], r: r*0.26 }, dir: side > 0 ? 0.69 : Math.PI-0.69,
        spread: 1.17, speed: [0.36*kick, kick*(calm ? 0.57 : 1)], gravity: 6.7, drag: 1.95, spin: [-6, 6],
        life: [0.39, 0.69], size: [0.058*r, 0.143*r], aspect: [1, 1.54], sizeOver: keys([0, 0.44], [0.15, 1], [0.55, 0.86], [1, 0]),
        color: ['accent', 'primary', 'secondary'], glow: 0.13 });
    }
    fx.feel({ at: split, shake: 0.13 });
    fx.sound('hit', { at: split, pitch: 0.64, volume: 0.68 });
  },
});
