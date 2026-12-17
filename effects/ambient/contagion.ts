import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

const UP = Math.PI / 2;

export default defineEffect({
  id: 'ambient.contagion',
  title: 'Puffball burst',
  category: 'ambient',
  kind: 'vapour',
  objects: [],
  use: 'A ripe puffball, spore pod or fungal growth splits open and puffs a drifting cloud of spores. Play it on the pod when the player steps on it or hits it; the cloud is carried off by the game\'s wind.',
  find: {
    en: ['puffball', 'spore cloud', 'spores', 'mushroom burst', 'fungus', 'pollen puff', 'spore pod', 'contagion', 'infection cloud', 'dust puff'],
    zh: ['孢子云', '马勃', '蘑菇爆裂', '孢子', '花粉', '真菌', '传染'],
  },
  events: ['spawn', 'break.wood'],
  timing: 'once',
  duration: 1.8,
  extent: 2.6,
  // At force 2 and the widest cloud the drift carries the cloud about 5 units out, and the lift raises it about as high.
  extentMax: 6.4,
  center: [0, 1],
  source: 'contagion/puffball-burst',
  params: {
    force: { default: 1, min: 0.4, max: 2, about: 'How hard the pod bursts: how far and how fast the cloud is thrown out.' },
    density: { default: 22, min: 4, max: 50, about: 'Soft clouds of spores in the puff.' },
    cloudSize: { default: 1, min: 0.5, max: 2, about: 'Size of each cloud of spores, as a share of the usual.' },
    specks: { default: 34, min: 0, max: 90, about: 'Fine spores carried in the cloud, each a tiny speck; 0 for none.' },
    glints: { default: 10, min: 0, max: 30, about: 'Spores that catch the light for an instant as a small star; 0 for none.' },
    lift: { default: 0.5, min: 0, max: 1.5, about: 'How buoyant the cloud is: 0 hangs low, 1.5 floats up and away.' },
    spread: { default: 1.6, min: 0.5, max: 3.1, about: 'How wide the cloud fans, in radians either side of straight up: small is a jet, large a ball.' },
    husk: { default: 6, min: 0, max: 14, about: 'Torn pieces of the pod\'s skin thrown out; 0 for none.' },
  },
  variants: {
    toxic: {
      about: 'A sickly green poison cloud, thicker and heavier, for a toxic fungus or plague pod.',
      colors: ['#8fd13a', '#4f8a1c', '#e6ff7a'], params: { density: 36, lift: 0.2, specks: 55 }, speed: 0.9,
    },
    pollen: {
      about: 'A bright yellow pollen puff that floats high and sparkles, for flowers and spring meadows.',
      colors: ['#ffd23c', '#ffae2b', '#fff3a8'], params: { lift: 1.2, glints: 24, specks: 60, density: 14 },
    },
    mini: {
      about: 'A small, light puff from a tiny mushroom, with no skin pieces.',
      params: { force: 0.5, density: 8, specks: 16, glints: 4, husk: 0 }, scale: 0.7, volume: 0.6, shake: 0.4,
    },
    plague: {
      about: 'A huge violet blight that bursts hard and spreads wide and low, for a boss pod or a spreading infection.',
      colors: ['#a24dff', '#5b1fa6', '#ff9ad8'], params: { force: 1.7, cloudSize: 1.6, density: 40, lift: 0.1, spread: 2.6 }, pitch: 0.8, shake: 1.5,
    },
    puffOnly: {
      about: 'Only the soft cloud: no specks, stars or skin pieces, for a calm background puff.',
      params: { glints: 0, specks: 0, husk: 0 }, parts: { specks: { off: true }, glints: { off: true }, husk: { off: true } },
    },
    driftingFog: {
      about: 'Short bursts of cool overcast fog that billow low and drift sideways across the ground.',
      colors: ['#bac8d2', '#8294a3', '#dce6ec'],
      params: { force: 0.55, density: 22, cloudSize: 1.4, lift: 0.12, spread: 2.2, specks: 0, glints: 0, husk: 0 },
      parts: { pop: { off: true }, husk: { off: true }, specks: { off: true }, glints: { off: true }, light: { off: true }, cloud: { stretch: [1.3, 0.72], brightness: 0.85 } },
      glow: 0.08, speed: 1.1, wind: 2.8, shake: 0, volume: 0.15,
    },
    wispyMist: {
      about: 'Sparse, stretched ribbons of pale mist drifting gently off a post or lantern.',
      colors: ['#bcd6ea', '#7494b2', '#e4f2fc'],
      params: { force: 0.45, density: 12, cloudSize: 0.9, lift: 0.55, spread: 1.0, specks: 0, glints: 0, husk: 0 },
      parts: { pop: { off: true }, husk: { off: true }, specks: { off: true }, glints: { off: true }, light: { off: true }, cloud: { stretch: [2.0, 0.42], brightness: 0.85 } },
      glow: 0.2, speed: 0.75, wind: 2.8, shake: 0, volume: 0.1,
    },
    twigPollen: {
      about: 'A soft, dusty puff of golden pollen with tiny dry twig flecks drifting gently from bound twigs or heather.',
      colors: ['#e6c35c', '#c89e44', '#f4e4a8'],
      params: { force: 0.52, density: 16, cloudSize: 0.9, lift: 0.55, spread: 1.9, specks: 70, glints: 3, husk: 11 },
      parts: {
        pop: { off: true },
        light: { off: true },
        cloud: { brightness: 0.85, stretch: [1.15, 0.9] },
        husk: { colors: ['#b88852', '#8f6336', '#d4ab78'], size: 1.35, stretch: [1.35, 0.78], brightness: 1.0 },
        specks: { colors: ['#f5d45e', '#e5b842', '#fff0a6'], size: 1.15 },
        glints: { colors: ['#fff0b3'], brightness: 0.65 },
      },
      glow: 0.15, speed: 0.9, wind: 1.2, shake: 0, volume: 0.25,
    },
  },
  build(fx) {
    const n = fx.intensity;
    const k = Math.sqrt(n);
    const F = fx.p.force;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const sz = fx.p.cloudSize;
    const lift = fx.p.lift;
    const hot: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';
    // Brown spores unless a game gives colours: the theme's main colour is its own, so the cloud takes primary, the
    // specks secondary, the glints core (a light) and the skin accent, and a game's list shows in full.
    const cloudPaint: Role = fx.recoloured('cloud') ? 'primary' : 'gold';
    const speckPaint: Role = fx.recoloured('specks') ? 'secondary' : hot;
    const huskPaint: Role = fx.recoloured('husk') ? 'accent' : 'gold';
    const glintPaint: Role = fx.recoloured('glints') ? 'accent' : hot;
    // Unrecoloured, the whole cloud is one spore colour; a game's colours add the second colour of its list.
    const tone = (main: Role, other: Role): Role | readonly Role[] => (fx.recoloured() ? [main, main, other] : main);
    // Pixel art draws marks as solid blocks, so there the puffs are smaller or the cloud becomes one slab.
    const chunky = pix ? 0.65 : 1;

    // ---- the split: a quick pale flash at the crown and a ring of air pushed out of it
    if (soft) {
      fx.shape(glow, {
        name: 'pop', loop: false, dur: 0.18, pos: [0, 0.2], size: 1.1 * sz * Math.sqrt(F), color: cloudPaint, color2: hot, glow: 1,
        alpha: ramp(0.7, 0, ease.out), p: { power: 1.3 },
      });
    }
    if (flat) {
      fx.shape(solidRing, {
        name: 'pop', loop: false, dur: 0.3, pos: [0, 0.2], size: 1.5 * F + 0.5, color: cloudPaint, color2: hot, glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.2, 0, ease.out) },
      });
    } else {
      fx.shape(ring, {
        name: 'pop', loop: false, dur: 0.34, pos: [0, 0.2], size: 1.6 * F + 0.5, color: cloudPaint, color2: hot, glow: 0.6, alpha: fall(0.35, ease.out),
        p: { radius: ramp(0.2, 0.85, ease.outCubic), width: ramp(0.14, 0.03, ease.out) },
      });
    }

    // ---- the cloud: soft puffs thrown up and out, slowing quickly, then floating and growing as they thin
    // out. Big puffs first, a second smaller wave a beat later so the cloud keeps rolling.
    const cloudSize = keys([0, 0.35], [0.25, 1], [0.7, 1.15], [1, flat ? 0 : 0.5]);
    fx.sprites({
      name: 'cloud', loop: false, sprite: 'puff', count: fx.p.density * (pix ? 0.35 : 0.6) * n, emit: 0.14, life: [1.0, 1.7],
      from: { shape: 'disc', r: 0.15, at: [0, 0.2] }, dir: UP, spread: fx.p.spread, speed: [3.2 * F, 7 * F], drag: 2.3,
      gravity: -0.4 * lift, size: [0.55 * sz * chunky, 1.0 * sz * chunky], sizeOver: cloudSize, rot: [0, 6.28], spin: [-0.8, 0.8],
      wobble: { amp: 0.15, freq: 0.9 }, alphaOver: pix ? undefined : fade(0.08, 0.6), color: tone(cloudPaint, 'accent'), glow: 0.5,
    });
    fx.sprites({
      name: 'cloud', loop: false, at: 0.1, sprite: 'puff', count: fx.p.density * (pix ? 0.3 : 0.4) * n, emit: 0.2, life: [0.9, 1.5],
      from: { shape: 'disc', r: 0.4 }, dir: UP, spread: fx.p.spread * 1.1, speed: [1.5 * F, 4.5 * F], drag: 2.0,
      gravity: -0.5 * lift, size: [0.35 * sz * chunky, 0.7 * sz * chunky], sizeOver: cloudSize, rot: [0, 6.28], spin: [-1, 1],
      wobble: { amp: 0.2, freq: 1.2 }, alphaOver: pix ? undefined : fade(0.08, 0.6), color: fx.recoloured() ? 'secondary' : cloudPaint, glow: 0.5,
    });

    // ---- the pod's skin: a few torn pieces that fly off and fall, not drift
    fx.sprites({
      name: 'husk', loop: false, sprite: 'shard', count: fx.p.husk * k, life: [0.5, 0.85], from: { shape: 'disc', r: 0.2 }, dir: UP, spread: 1.3,
      speed: [2.5 * F, 5.5 * F], drag: 1.3, gravity: 6, size: [0.07, 0.13], aspect: [1.2, 2.2], rot: [0, 6.28], spin: [-9, 9],
      sizeOver: keys([0, 1], [0.7, 1], [1, 0]), color: huskPaint, glow: 0.2,
    });

    // ---- the specks: fine spores riding the cloud, drifting a long way. They are so small that only the
    // low light finds them: tiny motes, in the second colour, floating slowly out.
    fx.sprites({
      name: 'specks', loop: false, at: 0.04, sprite: 'mote', count: fx.p.specks * n, emit: 0.3, life: [1.1, 1.75],
      from: { shape: 'disc', r: 0.3 }, dir: UP, spread: fx.p.spread * 1.2, speed: [2 * F, 6 * F], drag: 1.6, gravity: -0.35 * lift,
      size: [0.045, 0.085], sizeOver: pix ? keys([0, 0.6], [0.2, 1], [0.8, 0.9], [1, 0]) : keys([0, 0.5], [0.2, 1], [0.85, 0.8], [1, 0.3]),
      wobble: { amp: 0.25, freq: 1.5 }, alphaOver: pix ? undefined : fade(0.1, 0.4), color: tone(speckPaint, 'accent'), glow: 0.9,
    });
    // Each catches the sun for an instant: a small star that comes on and goes, scattered through the cloud's reach.
    fx.sprites({
      name: 'glints', loop: false, at: 0.25, sprite: 'flare', count: fx.p.glints * k, emit: 0.9, life: [0.2, 0.4],
      from: { shape: 'disc', r: 0.3 }, dir: UP, spread: fx.p.spread * 1.2, speed: [1.8 * F, 5 * F], drag: 1.6, gravity: -0.35 * lift,
      size: [0.1, 0.17], sizeOver: bump(0.5), alphaOver: pix ? undefined : bump(0.5), spin: [-2, 2], color: tone(glintPaint, 'accent'), glow: 1,
    });

    fx.light({ name: 'light', loop: false, dur: 0.5, pos: [0, 0.4], color: 'accent', intensity: keys([0, 0.8], [1, 0]), radius: 2.5 });
    fx.feel({ shake: 0.05 });
    fx.sound('pop', { volume: 0.7 });
    fx.sound('whoosh', { at: 0.05, volume: 0.35, pitch: 1.4 });
  },
});
