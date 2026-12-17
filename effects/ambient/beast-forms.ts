import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { shadowClaw } from '../../shapes/ambient-beast-forms.ts';

type Param = 'rimWidth' | 'delay' | 'shadowLength' | 'moonSize' | 'motes' | 'span' | 'shine';

/** 3.6 s is twelve drawings in the stepped themes (15 and 12 a second). */
const DURATION = 3.6;
/** Half the height of the shadow's quad, and where its centre sits, in units. */
const SHADOW_H = 0.5;
const SHADOW_Y = -0.12;

const phase = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));

export default defineEffect({
  id: 'ambient.beast-forms',
  title: 'Moonlit werebeast omen',
  category: 'ambient',
  kind: 'rim',
  objects: [],
  use: 'A full moon rises over a sleeping figure: a thin silver rim runs along its outline, brightens, and the shadow beside it stretches long and pointed. Play it with the origin at the figure\'s feet, before a transformation.',
  find: {
    en: ['werewolf', 'full moon', 'transformation', 'moonlight rim', 'beast form', 'shadow stretch', 'monster omen', 'rim light', 'lycanthrope'],
    zh: ['狼人', '满月', '变身', '月光', '影子拉长', '兽化'],
  },
  events: ['enemy.alert', 'spawn.enemy'],
  timing: 'once',
  duration: DURATION,
  extent: 3.6,
  // The shadow runs to the left and the moon stands above and to the right, so the square sits left of and above the figure.
  center: [-0.85, 1.4],
  extentMax: 8,
  source: 'beast-forms/silver-rim-trigger',
  params: {
    rimWidth: { default: 1, min: 0.5, max: 2, about: 'Width of the silver rim along the outline, as a share of the usual width.' },
    delay: { default: 0.08, min: 0, max: 0.3, about: 'How long the rim waits after the moon clears the rooftops before it starts to run, as a share of the play; 0 for no wait.' },
    shadowLength: { default: 1, min: 0.6, max: 1.6, about: 'How far the shadow stretches along the ground, as a share of the usual length.' },
    moonSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the moon and its halo, as a share of the usual size.' },
    motes: { default: 14, min: 0, max: 30, about: 'Silver specks that drift up off the outline as it brightens; 0 for none.' },
    span: { default: 3, min: 2, max: 4, about: 'Length of the sleeping figure\'s outline, in units.' },
    shine: { default: 1, min: 0.5, max: 1.5, about: 'How far the rim brightens: its width and how much of it burns the hot core colour.' },
  },
  variants: {
    blood: {
      about: 'A blood moon: a deep red rim and a swollen moon over a shadow that stretches further and sharper.',
      colors: ['#e0262a', '#7a0d16', '#ff7a4a', '#ffd9c8'], params: { moonSize: 1.4, shadowLength: 1.4, shine: 1.3 },
    },
    ghost: {
      about: 'A pale ghost light: a cold, bright rim and a short shadow, with the specks drifting thick.',
      colors: ['#bfe6ff', '#4e7aa8', '#9ad0ff', '#ffffff'], params: { rimWidth: 1.1, moonSize: 1.1, motes: 28, shadowLength: 0.8, shine: 1.5 },
    },
    swamp: {
      about: 'A sick green moon: a broad glowing rim and a short, fat shadow, with no specks.',
      colors: ['#9be84a', '#2d6a1c', '#d8ff7a', '#f4ffd0'], params: { rimWidth: 1.8, shadowLength: 0.7, motes: 0, shine: 1.4 },
    },
    quick: {
      about: 'A fast flash of the omen: the rim runs at once and the shadow snaps out.',
      speed: 1.6, params: { delay: 0, shine: 1.5, motes: 8 },
    },
    fadingLight: {
      about: 'A warm fading light whose glow and rim die out into drifting specks as the shadow beneath stretches long.',
      colors: ['#ffc96b', '#56497a', '#a896d4', '#fff5d6'],
      params: { moonSize: 1.35, shadowLength: 1.55, delay: 0.14, span: 2.6, motes: 18, rimWidth: 0.9, shine: 0.85 },
      parts: {
        moon: { speed: 1.65, offset: [-0.3, -0.4], colors: ['#ffc96b', '#b86f2e', '#ffd98a', '#fff7e0'] },
        rim: { speed: 1.75, colors: ['#ffc96b', '#a8642b', '#ffd98a', '#fff7e0'] },
        motes: { speed: 1.45, colors: ['#ffe099', '#b86f2e', '#ffd27a', '#fff7e0'] },
        shadow: { stretch: [1, 1.35], colors: ['#7d6ea8', '#5e5087', '#b8a8e0', '#e0d6fa'] },
      },
    },
  },
  build(fx: Fx<Param>) {
    const n = fx.intensity;
    const { rimWidth, delay, shadowLength: len, moonSize, span: S, shine } = fx.p;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;
    const half = S / 2;

    /** Where in the play things happen: the moon, the rim's run and brightening, the shadow's stretch, and the retreat. */
    const rimFrom = 0.14 + delay;
    const rimTo = Math.min(0.6, rimFrom + 0.36);
    const bright = (u: number): number => ease.smooth(phase(u, rimFrom + 0.15, 0.74));
    const stretch = (u: number): number => ease.inOut(phase(u, 0.5 + delay * 0.5, 0.8));
    const away = (u: number): number => 1 - ease.in(phase(u, 0.86, 0.98));

    // ---- the moon clears the rooftops: a bright disc and a soft halo that climb a little, then set as the omen passes
    const moonX = half + 0.5;
    const moonY = (u: number): number => 2.3 + 0.5 * ease.outCubic(phase(u, 0, 0.3));
    const moonSizeAt = (u: number): number => moonSize * 0.5 * (0.7 + 0.3 * ease.outCubic(phase(u, 0, 0.3))) * away(u) * ease.outCubic(phase(u, 0, 0.1));
    if (soft) {
      fx.shape(glow, {
        name: 'moon', pos: (u) => [moonX, moonY(u)], size: (u) => 2.4 * moonSizeAt(u), color: 'secondary', color2: 'accent', glow: 1, alpha: (u) => 0.5 * away(u),
        p: { radius: 1, power: 1.8 },
      });
    } else {
      // Flat styles have no soft halo: a solid ring of the third colour stands round the moon instead.
      fx.shape(solidRing, {
        name: 'moon', pos: (u) => [moonX, moonY(u)], size: (u) => 1.5 * moonSizeAt(u), color: 'accent', color2: 'core', glow: 0, alpha: away,
        p: { radius: 0.78, width: 0.12 * chunk },
      });
    }
    fx.shape(disc, {
      name: 'moon', pos: (u) => [moonX, moonY(u)], size: (u) => moonSizeAt(u), color: 'primary', color2: 'core', glow: 0.8, alpha: away, p: { radius: 0.62, hole: 0, bloom: 0.5 },
    });
    fx.light({ name: 'moon', pos: [moonX, 2.6], color: 'primary', radius: 4 + 2 * moonSize, intensity: keys([0, 0], [0.2, 0.7], [0.7, 1], [1, 0]) });

    // ---- the rim: a thin silver line that runs along the top of the sleeping figure, then burns brighter
    /** The figure's outline from the feet to the head: a low hump with a rise for the head near the right end. */
    const outline = (s: number): [number, number] => [
      -half + S * s,
      0.1 + 0.42 * Math.sin(Math.PI * s) ** 0.7 + 0.3 * Math.exp(-(((s - 0.8) / 0.07) ** 2)),
    ];
    const run = ramp(0, 1, ease.outCubic);
    const head = (u: number): number => run(phase(u, rimFrom, rimTo));
    const tail = (u: number): number => ease.in(phase(u, 0.86, 0.97));
    const w = (u: number): number => 0.07 * rimWidth * chunk * (0.6 + 0.9 * shine * bright(u));
    fx.ribbon({
      name: 'rim', path: outline, head, tail, width: (u) => 3 * w(u), color: 'secondary', alpha: soft ? 0.55 : 1, glow: 0.8, segments: 28,
    });
    fx.ribbon({ name: 'rim', path: outline, head, tail, width: (u) => 1.6 * w(u), color: 'primary', alpha: 1, glow: 0.9, segments: 28 });
    fx.ribbon({ name: 'rim', path: outline, head, tail, width: (u) => 0.6 * w(u), color: 'core', alpha: 1, glow: 1, segments: 28 });

    // ---- the shadow beside the figure: a low round shadow that grows, then stretches into a long, pointed claw
    const xl = -half - 2.6 * len;
    const xr = half + 0.4;
    const hq = (xr - xl) / 2;
    const cx = (xr + xl) / 2;
    const toUv = (x: number): number => (x - cx) / hq;
    const tipWorld = (u: number): number => -half * 0.5 - 0.2 - 2.3 * len * stretch(u);
    fx.shape(shadowClaw, {
      name: 'shadow', pos: [cx, SHADOW_Y], size: [hq, SHADOW_H], color: 'secondary', color2: 'accent', glow: 0,
      p: {
        bx: toUv(0.1), ra: (0.35 * S) / 2 / hq, rb: 0.22 / SHADOW_H, wm: 0.17 / SHADOW_H,
        tip: (u) => Math.min(toUv(tipWorld(u)), toUv(0.1) - 0.02), point: 2, curl: 0.6,
        grow: (u) => ease.outCubic(phase(u, 0.1, 0.32)) * away(u),
      },
      alpha: away,
    });

    // ---- silver specks lift off the outline as it brightens
    fx.sprites({
      name: 'motes', sprite: 'mote', at: rimFrom * DURATION + 0.3, count: Math.round(fx.p.motes * n), emit: 1.1, life: [0.7, 1.3],
      from: { shape: 'line', from: [-half, 0.5], to: [half, 0.5] }, dir: Math.PI / 2, spread: 0.7, speed: [0.1, 0.5], gravity: -0.5, drag: 0.4,
      size: [0.03, 0.07], sizeOver: keys([0, 0.4], [0.2, 1], [0.8, 0.9], [1, 0]), color: ['core', 'accent'], glow: 1,
    });

    fx.sound('rise', { volume: 0.5 });
    fx.sound('sparkle', { at: rimFrom * DURATION, volume: 0.6 });
    fx.sound('whoosh', { at: (0.5 + delay * 0.5) * DURATION, volume: 0.6 });
  },
});
