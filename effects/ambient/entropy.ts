import { bump, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { ambientPear } from '../../shapes/ambient-pear.ts';
import { glow } from '../../shapes/basic.ts';

/** One period of the standing look. 2 s is a whole number of drawings at 12 and at 15 frames a second. */
const PERIOD = 2;
/** Seconds the bruise takes to spread and the skin to loosen, before the standing look begins. */
const ATTACK = 1;
/** Seconds the ending takes after stop(): the fruit slumps and is gone. */
const RELEASE = 0.8;

/** The fruit's own size over the release as a share of its standing size: it slumps a little, then collapses. */
const slump = (e: number): number => (e < 0.15 ? 1 + 0.04 * ease.out(e / 0.15) : Math.max(0, 1.04 * (1 - ease.in(Math.min(1, (e - 0.15) / 0.65)))));

export default defineEffect({
  id: 'ambient.entropy',
  title: 'Pear going soft',
  category: 'ambient',
  use: 'A piece of fruit slowly spoiling: a brown bruise spreads from a soft spot, the skin loosens into wrinkles and sweet juice drifts off. Play it on the fruit and stop it when the fruit is gone.',
  find: {
    en: ['rotting fruit', 'pear', 'bruise', 'spoiling', 'decay', 'overripe', 'going bad', 'wrinkled skin', 'rotten food', 'fruit ageing'],
    zh: ['水果腐烂', '梨子', '瘀伤', '变质', '腐败', '熟透', '皱皮'],
  },
  events: ['debuff.curse'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.4,
  center: [0, -0.3],
  extentMax: 6,
  params: {
    bruiseSpread: { default: 0.55, min: 0.15, max: 1, about: 'How far the brown bruise has spread over the fruit: a small soft spot to nearly the whole skin.' },
    skinWrinkle: { default: 0.6, min: 0.1, max: 1, about: 'How loose and creased the skin is, and how much its outline puckers.' },
    sugarDrift: { default: 6, min: 0, max: 18, about: 'How many specks of sweet juice drift up off the fruit each second; 0 for none.' },
    paste: { default: 3, min: 0, max: 10, about: 'How many drops of dark paste drip each second from the soft spot; 0 for none.' },
    slumping: { default: 0.4, min: 0, max: 1, about: 'How far the fruit has sagged: 0 keeps it upright and firm, 1 slumps it low and wide.' },
    size: { default: 1, min: 0.6, max: 1.8, about: 'Size of the fruit, as a share of the usual: 1 is a pear about two units tall.' },
    creases: { default: 7, min: 3, max: 12, about: 'How many creases cross the skin.' },
    spot: { default: 0.35, min: -0.6, max: 0.7, about: 'Where the soft spot sits across the fruit: negative on the left, positive on the right.' },
  },
  variants: {
    rotten: {
      about: 'A rotten fruit: green-grey mould under a black-brown paste, heavily wrinkled and dripping.',
      colors: { primary: '#7a8a52', secondary: '#2a1d14', accent: '#b8c97a', core: '#e0e8b0' },
      params: { bruiseSpread: 1, skinWrinkle: 1, paste: 9, slumping: 0.9, sugarDrift: 12 },
    },
    fresh: {
      about: 'A fresh, firm fruit with just a small soft spot starting: a yellow-green pear that is barely wrinkled.',
      colors: { primary: '#c8d84a', secondary: '#9a6a2a', accent: '#f4f0a0', core: '#fffbd0' },
      params: { bruiseSpread: 0.2, skinWrinkle: 0.15, slumping: 0, paste: 0, sugarDrift: 3 },
    },
    mini: {
      about: 'A small plum-sized fruit, deep purple and quick to go soft, with a tight cloud of sugar.',
      colors: ['#7a3aa8', '#3a1a55', '#e0a0ff'],
      scale: 0.7, params: { size: 0.8, creases: 10, sugarDrift: 12 },
    },
    parched: {
      about: 'A dried-out fruit: shrivelled, hard to the touch, with no drips and a dusty, sugar-white skin.',
      colors: { primary: '#b08a5a', secondary: '#4a3220', accent: '#f0e0c0', core: '#fff8e8' },
      params: { skinWrinkle: 1, creases: 12, paste: 0, slumping: 0.7 },
      parts: { drips: { off: true } },
    },
    giant: {
      about: 'A huge fruit for a fairy-tale orchard: wide, with a broad bruise and thick drips.',
      params: { size: 1.7, bruiseSpread: 0.8, paste: 6 }, scale: 1.1,
    },
  },
  build(fx) {
    const n = fx.intensity;
    const S = 1.6 * fx.p.size;
    const B = fx.p.bruiseSpread;
    const W = fx.p.skinWrinkle;
    const sag = fx.p.slumping;
    const folds = Math.round(fx.p.creases);
    const spot = fx.p.spot;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = Math.sqrt(fx.look.chunk);
    const own = { folds, spot };

    // The soft spot in effect units, where juice leaves the skin.
    const where: Vec2 = [spot * 0.8 * S, -0.38 * S - 0.12 * sag * S];

    // ---- the warm light of the sill, behind the fruit, in soft styles only (flat styles draw no soft light).
    if (soft) {
      fx.shape(glow, {
        name: 'sun', at: ATTACK, pos: [0.1 * S, 0.1 * S], size: 1.4 * S, color: 'core', color2: 'primary', glow: 1,
        alpha: (u) => 0.2 + 0.05 * Math.sin(u * Math.PI * 2), p: { power: 1.8 },
      });
    }

    // ---- the fruit: the bruise spreads out and the skin loosens while it comes up, then it stands
    fx.shape(ambientPear, {
      name: 'fruit', loop: false, dur: ATTACK, size: (u) => S * (0.7 + 0.3 * ease.outCubic(u)), color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.1,
      p: { ...own, spread: ramp(0.05, B, ease.smooth), wrinkle: ramp(0.04, W, ease.smooth), sag: ramp(0, sag, ease.smooth) },
    });
    fx.shape(ambientPear, {
      name: 'fruit', at: ATTACK, size: S, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.1,
      alpha: (u) => (u < 1 ? 1 : 0), p: { ...own, spread: B, wrinkle: W, sag },
      close: { size: slump },
    });

    // ---- loose skin: a few curls of peel lifting off the bruise as the skin shrinks, more of them the looser it is
    const curls = Math.max(1, Math.round(W * 4));
    for (let i = 0; i < curls; i++) {
      const f = curls === 1 ? 0.5 : i / (curls - 1);
      const a0 = lerp(0.4, 2.4, f) + fx.rand.range(-0.2, 0.2);
      const r0 = (0.3 + 0.25 * fx.rand.next()) * S;
      const c: Vec2 = [where[0] + (f - 0.5) * 0.5 * S, where[1] + 0.12 * S];
      const len = (0.3 + 0.2 * W) * S;
      const turn = fx.rand.sign();
      const path = (s: number, u: number): Vec2 => {
        const a = a0 + turn * s * 2.4 * (0.6 + 0.4 * u);
        const r = r0 * 0.6 + len * s * (0.7 + 0.5 * u);
        return [c[0] + Math.cos(a) * r * 0.55, c[1] + Math.sin(a) * r * 0.5 + 0.12 * s * S];
      };
      const flick = 0.08 * i;
      fx.ribbon({
        name: 'peel', at: ATTACK * (0.55 + 0.1 * i), dur: PERIOD - ATTACK * 0.6, loop: false, path,
        head: keys([0, 0], [0.3, 1], [1, 1]), tail: keys([0, 0], [0.85, 0], [1, 0.5]), width: keys([0, 0.2 * chunk * (1 + flick)], [0.8, 0.2 * chunk], [1, 0.2 * chunk]),
        taper: (s) => 1 - 0.8 * s, color: ['accent', 'primary'], glow: 0, segments: 10,
      });
    }

    // ---- sugar drifting off the fruit: pale specks that lift away
    if (fx.p.sugarDrift >= 1) {
      fx.sprites({
        name: 'sugar', sprite: 'mote', at: ATTACK, rate: fx.p.sugarDrift * n, life: [1, PERIOD], from: { shape: 'disc', r: 0.5 * S, at: [0, 0.05 * S] },
        dir: Math.PI / 2, spread: 1.2, speed: [0.2, 0.7], gravity: -0.5, drag: 0.4, wobble: { amp: 0.12, freq: 1.2 },
        size: [0.05 * chunk, 0.1 * chunk], sizeOver: pix ? keys([0, 0.3], [0.2, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.8, 0.8], [1, 0.2]),
        alphaOver: pix || flat ? undefined : fade(0.15, 0.4), color: ['core', 'accent', 'primary'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    // ---- paste: dark drops forming at the soft spot and falling
    if (fx.p.paste >= 1) {
      fx.sprites({
        name: 'drips', sprite: 'mote', at: ATTACK, rate: fx.p.paste * n, life: [0.6, 1], from: { shape: 'disc', r: 0.1 * S, at: where },
        dir: -Math.PI / 2, spread: 0.3, speed: [0.1, 0.4], gravity: 5, drag: 0.2,
        size: [0.07 * chunk, 0.12 * chunk], aspect: [1.4, 2], sizeOver: keys([0, 0.4], [0.2, 1], [0.85, 1], [1, 0]),
        color: ['secondary', 'secondary', 'accent'], glow: 0, close: { size: keys([0, 1], [0.3, 0]) },
      });
    }

    // ---- the opening puff of sweet vapour as the bruise starts
    fx.sprites({
      name: 'sugar', loop: false, sprite: 'mote', at: ATTACK * 0.4, count: 6 + fx.p.sugarDrift * 1.2 * n, emit: ATTACK * 0.5, life: [0.6, 1],
      from: { shape: 'disc', r: 0.5 * S }, dir: Math.PI / 2, spread: 1.4, speed: [0.5, 1.4], drag: 1.2, gravity: -0.4,
      size: [0.05 * chunk, 0.1 * chunk], sizeOver: bump(0.25), color: ['core', 'accent'], glow: 1,
    });

    // ---- the ending: the last of the paste lets go
    fx.sprites({
      name: 'drips', when: 'stop', sprite: 'mote', count: 8 + fx.p.paste * 2 * n, emit: 0.15, life: [0.3, 0.5],
      from: { shape: 'disc', r: 0.15 * S, at: where }, dir: -Math.PI / 2, spread: 1.4, speed: [1, 3], gravity: 6, drag: 0.8,
      size: [0.08 * chunk, 0.13 * chunk], sizeOver: keys([0, 1], [0.6, 0.9], [1, 0]), color: ['secondary', 'accent'], glow: 0,
    });

    fx.light({ name: 'light', at: ATTACK, color: 'primary', radius: 2.5 * S, intensity: (u) => 0.35 + 0.1 * Math.sin(u * Math.PI * 2) });
    fx.sound('rise', { volume: 0.3 });
    fx.sound('pop', { when: 'stop', volume: 0.5 });
  },
});
