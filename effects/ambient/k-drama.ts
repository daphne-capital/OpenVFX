import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Params = 'flakes' | 'lit' | 'puffs' | 'cloud' | 'hang' | 'fall' | 'sway' | 'lamp' | 'cone';

const DURATION = 4;
/** Where the streetlight hangs, in front of the speaker and above their head, and how far up the flakes start. */
const LAMP: [number, number] = [1.7, 3.2];

/** Both versions share one builder; `calm` is the reduced-motion one: the flakes hang almost still and do not sway. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const fall = fx.p.fall * (calm ? 0.5 : 1);
  const sway = calm ? 0 : fx.p.sway;
  const cone = fx.p.cone;
  const lamp = fx.p.lamp;
  // A flake falls at the speed where its pull down and its drag cancel, so `fall` is about its speed in units a second.
  const pull = fall * 2.6;
  // The speed they settle at (the pull over the drag), so a flake's life ends about when it reaches the pavement.
  const term = pull / 1.2;
  const lives = (a: number, b: number): [number, number] => [Math.min(a / term, 2.7), Math.min(b / term, 2.7)];
  // Unrecoloured, snow and breath are white and the light is gold. Given colours of their own, each part takes more
  // than one role, so every colour of a game's list shows.
  const own = (part: string): boolean => fx.recoloured(part);

  // ---- The breath: the confession leaves the mouth as a pale cloud that spreads, rises a little, and hangs.
  fx.sprites({
    name: 'breath', sprite: 'puff', count: fx.p.puffs * n, emit: 0.5, life: [1.6 * fx.p.hang, 2.6 * fx.p.hang],
    from: { shape: 'disc', r: 0.12 }, dir: 0.12, spread: 0.7, speed: [0.9, 2.2], drag: 2.2, gravity: -0.12,
    size: [0.3 * fx.p.cloud, 0.5 * fx.p.cloud], sizeOver: keys([0, 0.35], [0.35, 1], [1, 1.25]),
    alphaOver: pix ? undefined : fade(0.12, 0.55), alpha: 0.55, color: own('breath') ? ['core', 'primary', 'secondary', 'accent'] : ['core', 'core', 'core', 'primary'], glow: 0.5,
    wobble: { amp: 0.05, freq: 0.7 }, close: { size: keys([0, 1], [0.4, 0]) },
  });

  // ---- The snow: flakes drift down through the cloud and past the lamp, one by one, to the pavement.
  const fell = { speed: [0, 0.3] as [number, number], gravity: pull, drag: 1.2 };
  fx.sprites({
    name: 'flakes', sprite: 'mote', count: fx.p.flakes * n, emit: 1.2, at: 0.1, life: lives(3.4, 6),
    from: { shape: 'box', w: 5.4, h: 3.2, at: [0.9, 3.0] }, ...fell,
    size: [0.06, 0.12], sizeOver: keys([0, 0.7], [0.1, 1], [0.8, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.08, 0.3),
    wobble: { amp: 0.25 * sway, freq: 0.9 }, color: own('flakes') ? ['core', 'secondary', 'accent', 'accent'] : 'core', glow: 0.7,
  });

  // ---- The lit flakes: the ones that cross the streetlight's cone turn gold, and stay gold to the ground.
  fx.sprites({
    name: 'lit', sprite: 'mote', count: fx.p.lit * n, emit: 1.1, at: 0.25, life: lives(4.4, 5.4),
    from: { shape: 'box', w: 0.9 * cone, h: 0.5, at: [LAMP[0], LAMP[1] + 0.2] }, ...fell,
    size: [0.07, 0.13], sizeOver: keys([0, 0.6], [0.1, 1], [0.8, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.08, 0.3),
    wobble: { amp: 0.18 * sway, freq: 1.1 }, color: own('lit') ? ['gold', 'accent', 'core'] : ['gold', 'gold', 'core'], glow: 1,
  });

  // ---- The streetlight: a pool of gold in the air where the flakes turn. Flat themes have no soft light, so a
  // solid lamp-head shrinks in and out instead.
  const lampLevel = keys([0, 0], [0.15, 1], [0.8, 1], [1, 0]);
  const at = (u: number): number => lampLevel(u * (DURATION / DURATION));
  if (flat) {
    fx.shape(disc, {
      name: 'lamp', pos: LAMP, size: (u) => 0.28 * lamp * at(u), color: 'gold', color2: 'core', glow: 0, p: { radius: 0.9 },
    });
  } else {
    fx.shape(glow, {
      name: 'lamp', pos: [LAMP[0], LAMP[1] - 1.2], size: [0.55 * cone * lamp + 0.3, 1.5 + 0.2 * lamp], color: 'gold', color2: 'core', glow: 1,
      alpha: (u) => 0.28 * at(u) * Math.min(1, lamp), p: { power: 1.6 },
    });
    fx.shape(glow, {
      name: 'lamp', pos: LAMP, size: 0.5 * lamp + 0.25, color: 'gold', color2: 'core', glow: 1, alpha: (u) => 0.7 * at(u), p: { power: 1.8 },
    });
  }
  fx.light({ name: 'light', pos: LAMP, color: 'gold', intensity: (u) => 0.9 * lamp * at(u), radius: 4 });

  // ---- The first flakes settle: a few glints where the lit ones reach the pavement.
  fx.sprites({
    name: 'lit', sprite: 'spark', count: fx.p.lit * 0.3 * n, at: 2.1, emit: 1.2, life: [0.3, 0.5],
    from: { shape: 'line', from: [LAMP[0] - 0.6 * cone, -1.4], to: [LAMP[0] + 0.6 * cone, -1.4] }, dir: Math.PI / 2, spread: 0.8, speed: [0.3, 0.9],
    gravity: 2, drag: 2, size: [0.04, 0.07], sizeOver: bump(0.3), color: ['gold', 'core'], glow: 1,
  });

  fx.sound('sparkle', { volume: 0.35, at: 0.1 });
  fx.sound('rise', { volume: 0.2, at: 0.4 });
}

export default defineEffect({
  id: 'ambient.k-drama',
  title: 'Words in soft flakes',
  category: 'ambient',
  kind: 'motes',
  objects: ['lamp'],
  use: 'A character says the thing they held back on a cold night: their breath hangs as a pale cloud while snow drifts down through a streetlight. Place it at the speaker\'s mouth, facing +x, with the streetlight ahead and above.',
  find: {
    en: ['snow', 'confession', 'breath cloud', 'cold breath', 'first snow', 'streetlight snow', 'romance scene', 'winter night', 'melodrama', 'snowfall'],
    zh: ['初雪', '告白', '呼吸白雾', '雪花', '路灯', '冬夜', '韩剧', '浪漫'],
  },
  events: ['checkpoint', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 3.4,
  center: [1.2, 0.8],
  extentMax: 6.5,
  params: {
    flakes: { default: 46, min: 8, max: 80, about: 'Snowflakes that drift down in all.' },
    lit: { default: 14, min: 0, max: 30, about: 'Extra flakes that fall through the streetlight and glow gold; 0 for none.' },
    puffs: { default: 12, min: 4, max: 24, about: 'Puffs that make up the breath cloud.' },
    cloud: { default: 1, min: 0.6, max: 1.8, about: 'Size of the breath cloud: 0.6 a small huff, 1.8 a great sigh.' },
    hang: { default: 1, min: 0.6, max: 1.6, about: 'How long the cloud hangs in the air: 0.6 is quick to thin, 1.6 lingers.' },
    fall: { default: 1.3, min: 0.5, max: 2.2, about: 'How fast the snow falls, in units a second: 0.5 hangs nearly still, 2.2 is a flurry.' },
    sway: { default: 1, min: 0, max: 2, about: 'How far each flake wanders sideways as it falls; 0 for straight down.' },
    lamp: { default: 1, min: 0.4, max: 2, about: 'Size and brightness of the streetlight and its pool of gold.' },
    cone: { default: 1, min: 0.5, max: 2, about: 'Width of the streetlight\'s cone, and of the band of flakes that turn gold in it.' },
  },
  variants: {
    blizzard: {
      about: 'A hard snowfall: a thick swirl of fast flakes that wander in the wind.',
      params: { flakes: 80, lit: 24, fall: 2, sway: 1.8, cone: 1.5 },
    },
    whisper: {
      about: 'A quiet moment: a small breath, a few slow flakes and a dim lamp.',
      params: { puffs: 6, cloud: 0.8, flakes: 16, lit: 6, fall: 0.6, lamp: 0.7 }, particleSize: 1.5, volume: 0.6,
    },
    blossom: {
      about: 'A spring confession: pink petals drift down in place of snow.',
      colors: ['#ffb3cf', '#ff7aa8', '#fff0f6'], shapes: { mote: 'petal' }, particleSize: 1.6, params: { fall: 0.9, sway: 1.6, flakes: 30 },
    },
    frozen: {
      about: 'A bitter, still cold: a huge, slow cloud under a cold blue lamp, with few flakes.',
      colors: ['#9fd8ff', '#3f7fd9', '#eaf8ff'], params: { cloud: 1.7, hang: 1.5, puffs: 20, flakes: 18, fall: 0.7 },
    },
    dark: {
      about: 'A night with the streetlight out: no lamp and no gold flakes, only the breath and the snow.',
      params: { lit: 0 }, parts: { lamp: { off: true }, light: { off: true } },
    },
    snowfall: {
      about: 'Soft white flakes drift down in a light breeze for a snowy day.',
      params: { flakes: 76, sway: 1.3, fall: 1.2, lit: 0 }, particleSize: 1.5, glow: 0.25, volume: 0,
      parts: {
        flakes: { off: false, colors: ['#ffffff', '#d7ebff', '#f3faff'] },
        breath: { off: true }, lamp: { off: true }, light: { off: true },
      },
    },
    sparklingSnow: {
      about: 'Bright glittering flakes swirl down fast through a dark night, with no breath or lamp.',
      params: { flakes: 80, sway: 1.6, fall: 1.9, lit: 0 }, particleSize: 1.7, glow: 1.1, volume: 0,
      parts: {
        flakes: { off: false, colors: ['#ffffff', '#6fb8ff', '#9ad4ff'], glow: 1.2 },
        breath: { off: true }, lamp: { off: true }, light: { off: true },
      },
    },
    emberAsh: {
      about: 'Dark flecks of ash drift through a pool of orange light.',
      colors: ['#ff690f', '#ff4800', '#ff9a33'], params: { flakes: 58, lit: 20, lamp: 1.8, cone: 1.9, fall: 1, sway: 1.5 },
      particleSize: 2.3, volume: 0,
      parts: {
        breath: { off: true },
        lamp: { off: false, colors: '#ff5b00', saturation: 2, size: 1.55 },
        flakes: { off: false, colors: ['#281c24', '#4f3433', '#25191d'], blend: 'normal' },
        lit: { colors: ['#221315', '#38211a', '#160e13'], blend: 'normal' },
      },
    },
    blueMist: {
      about: 'A single pulse of luminous blue mist swells and fades in the air.',
      params: { cloud: 1.8, hang: 1.3, puffs: 17, lit: 0 }, particleSize: 2.35, volume: 0,
      parts: {
        breath: { off: false, colors: ['#1862f9', '#0c39bd', '#50bcff', '#6edaff'], glow: 0.7 },
        flakes: { off: true }, lamp: { off: true }, light: { off: true },
      },
    },
    amberFlakes: {
      about: 'Slow grey flakes drift gently down through a warm pool of amber light.',
      colors: ['#ffb326', '#d97b00', '#ffe099'],
      params: { flakes: 62, lit: 18, fall: 0.55, sway: 1.1, lamp: 1.7, cone: 1.8 },
      particleSize: 1.8, volume: 0,
      parts: {
        breath: { off: true },
        lamp: { off: false, colors: '#ff9d14', saturation: 1.4, size: 1.45 },
        flakes: { off: false, colors: ['#b8bcc4', '#8e939c', '#6e737c'], blend: 'normal', glow: 0.15 },
        lit: { colors: ['#c8c0b4', '#9a938a', '#78726b'], blend: 'normal', glow: 0.25 },
      },
    },
  },
  source: 'k-drama/words-in-soft-flakes',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
