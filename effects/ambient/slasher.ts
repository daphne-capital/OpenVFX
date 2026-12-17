import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { doorway, paleMask } from '../../shapes/ambient-slasher.ts';

/** One slow breath of the standing mask, in seconds: a whole number of drawings at 12 and 15 a second. */
const PERIOD = 2;
const RELEASE = 0.6;
const TAU = Math.PI * 2;

export default defineEffect({
  id: 'ambient.slasher',
  title: 'Focus pull to the mask',
  category: 'ambient',
  kind: 'deform',
  objects: ['door', 'mask'],
  use: 'A pale mask grows out of a dark doorway behind the action while the soft foreground blurs away, a slow focus pull to the threat; play it behind the talking character and stop it when the scare is over.',
  find: {
    en: ['focus pull', 'rack focus', 'pale mask', 'horror', 'slasher', 'doorway', 'stalker', 'suspense', 'creeping dread', 'masked figure', 'out of focus'],
    zh: ['拉焦', '面具', '恐怖', '门口', '悬疑', '跟踪者', '虚焦'],
  },
  events: ['player.lowhealth', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.2,
  center: [0, 0.1],
  extentMax: 2.3,
  params: {
    pull: { default: 3, min: 1.5, max: 5, about: 'Seconds the focus takes to pull from the soft foreground to the mask.' },
    figure: { default: 1, min: 0.6, max: 1.3, about: 'Size of the mask when it is fully in focus, as a share of the usual size.' },
    blur: { default: 0.5, min: 0.1, max: 1, about: 'How far out of focus the mask starts, in units: it sharpens to nothing over the pull.' },
    grow: { default: 0.4, min: 0.1, max: 0.8, about: 'How much of its size the mask gains during the pull: 0.4 starts at 60% of its final size.' },
    doorWidth: { default: 1.6, min: 1.2, max: 2.4, about: 'Width of the doorway the mask stands in, in units.' },
    doorHeight: { default: 2.6, min: 1.8, max: 3.6, about: 'Height of the doorway, in units.' },
    bokeh: { default: 8, min: 0, max: 20, about: 'Soft out-of-focus lights in the foreground, swelling as the focus leaves them; 0 for none.' },
    bokehSize: { default: 0.4, min: 0.15, max: 0.8, about: 'How big the out-of-focus lights get, in units.' },
    sway: { default: 1, min: 0, max: 2.5, about: 'How much the mask breathes and drifts once it is in focus; 0 holds it still.' },
  },
  variants: {
    bloody: {
      about: 'A blood-red doorway and a bone-white mask: eyes burn and the lights swell red.',
      colors: ['#c4121f', '#5a0a12', '#ff3d3d', '#f3eadf'], params: { blur: 0.8, bokeh: 12 },
    },
    quick: {
      about: 'A fast jump: the focus snaps to a large mask in a second and a half.',
      params: { pull: 1.5, figure: 1.3, grow: 0.7, blur: 0.9 },
    },
    dread: {
      about: 'A long creeping dread: a small mask in a narrow doorway that takes five seconds to come clear.',
      params: { pull: 5, figure: 0.7, grow: 0.2, doorWidth: 1.2, sway: 2 },
    },
    bare: {
      about: 'Only the mask and its doorway: no out-of-focus lights and no glowing eyes.',
      params: { bokeh: 0 }, parts: { eyes: { off: true } },
    },
    foggedPane: {
      about: 'A pale face slowly comes into focus behind a wide, misted blue window.',
      colors: ['#acc8d0', '#89abb3', '#394f5d', '#dcebea'],
      params: { doorWidth: 2.4, doorHeight: 1.8, pull: 3.2, grow: 0.1, blur: 0.65, figure: 1.05, bokeh: 16, bokehSize: 0.8, sway: 0.2 },
      parts: {
        eyes: { off: true }, bokeh: { size: 1.3 }, halo: { size: 1.25 },
        mask: { colors: ['#e0e6e5', '#bccacb', '#d2e2e3', '#eaf2ee'], blend: 'add' },
      },
    },
  },
  source: 'slasher/soft-foreground-pull',
  build(fx) {
    const { pull, figure, blur, grow, bokehSize } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pixel = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const DW = fx.p.doorWidth;
    const DH = fx.p.doorHeight;
    const sway = fx.p.sway;
    // The mask stands in the upper middle of the opening, its half-size in units.
    const MY = DH * 0.12;
    const MW = 0.4 * figure;
    const MH = 0.56 * figure;
    const room = [Math.max(MW * 1.7, 0.5), Math.max(MH * 1.5, 0.7)] as const;
    // Where the eyes sit once it is in focus.
    const eyes = [-1, 1].map((side) => [side * 0.38 * MW * 0.9, MY + 0.16 * MH] as [number, number]);
    const shrink = (e: number): number => 1 - ease.smooth(e);

    if (soft) {
      fx.shape(glow, {
        name: 'halo', loop: false, dur: pull, pos: [0, MY], size: ramp(0.6, 1.2 * figure + 0.3, ease.inOut), color: 'primary', color2: 'core', glow: 1,
        alpha: keys([0, 0], [0.7, 0.1], [1, 0.14]), p: { power: 1.6 },
      });
      fx.shape(glow, {
        name: 'halo', at: pull, pos: [0, MY], size: 1.2 * figure + 0.3, color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => 0.14 + 0.03 * sway * Math.sin(TAU * u), p: { power: 1.6 }, close: { size: shrink, alpha: shrink },
      });
    }
    // ---- the doorway, there from the start.
    fx.shape(doorway, {
      name: 'door', pos: [0, 0], size: [DW / 2 * 1.06, DH / 2 * 1.04], color: 'accent', color2: 'secondary', alpha: 1, glow: 0.3,
      p: { w: 0.94, h: 0.96, frame: 0.09 * Math.sqrt(chunk), dark: soft ? 0.7 : 1 }, close: { size: (e) => 1 - ease.smooth(clamp01(e / 0.6)), p: { frame: (e) => 1 - ease.smooth(clamp01(e / 0.6)) } },
    });

    // ---- the pull: the mask grows out of the dark, sharpening, over `pull` seconds.
    // The face is pale: over a dark backdrop the hot core, over a light one (where every theme turns core deep) the main colour.
    const pale: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
    const face = (scale: (u: number) => number, blurAt: (u: number) => number) => ({
      pos: [0, MY] as [number, number], size: room, color: pale, color2: 'primary' as const, alpha: 1, glow: 0.15,
      p: { width: MW, height: MH, scale, blur: blurAt },
    });
    fx.shape(paleMask, {
      name: 'mask', loop: false, dur: pull, ...face((u) => 1 - grow + grow * ease.inOut(u), (u) => blur * (1 - ease.inOut(u)) ** 1.5),
    });
    fx.shape(paleMask, {
      name: 'mask', at: pull, ...face((u) => 1 + 0.015 * sway * Math.sin(TAU * u), () => 0),
      close: { size: shrink, p: { scale: shrink } },
    });

    // The eyes catch the light as the focus lands: two small points in the holes.
    for (const pos of eyes) {
      if (soft) {
        fx.shape(glow, {
          name: 'eyes', loop: false, dur: pull, pos, size: 0.1 * figure, color: 'accent', color2: 'core', glow: 1, alpha: keys([0, 0], [0.7, 0], [1, 0.9]),
        });
        fx.shape(glow, {
          name: 'eyes', at: pull, pos, size: 0.1 * figure, color: 'accent', color2: 'core', glow: 1, alpha: (u) => 0.9 - 0.2 * sway * (0.5 + 0.5 * Math.sin(TAU * u)),
          close: { size: shrink, alpha: (e) => 1 - ease.smooth(clamp01(e / 0.5)) },
        });
      } else {
        fx.shape(disc, {
          name: 'eyes', loop: false, dur: pull, pos, size: (u) => 0.06 * figure * Math.sqrt(chunk) * clamp01((u - 0.7) / 0.2), color: 'accent', color2: 'core', glow: 0, p: { radius: 0.8, bloom: 0 },
        });
        fx.shape(disc, {
          name: 'eyes', at: pull, pos, size: 0.06 * figure * Math.sqrt(chunk), color: 'accent', color2: 'core', glow: 0, p: { radius: 0.8, bloom: 0 }, close: { size: shrink },
        });
      }
    }

    // ---- the foreground: out-of-focus lights that start as small points and swell into soft discs as the focus
    // leaves them, then keep drifting while the mask stands.
    const field = { shape: 'box', w: DW * 1.5, h: DH * 0.9, at: [0, 0] } as const;
    const orb = [0.5 * bokehSize, bokehSize] as const;
    fx.sprites({
      name: 'bokeh', loop: false, sprite: 'mote', count: fx.p.bokeh * n, emit: 0.6, life: [pull * 0.9, pull], from: field,
      speed: [0.05, 0.2], drag: 0.3, wobble: { amp: 0.15, freq: 0.4 }, size: orb,
      sizeOver: keys([0, 0.12], [0.8, 1], [1, 0.9]), alphaOver: pixel ? undefined : keys([0, 0], [0.25, 0.28], [0.85, 0.38], [1, 0.3]),
      color: ['primary', 'secondary', 'accent'], glow: 0.8,
    });
    fx.sprites({
      name: 'bokeh', at: pull, sprite: 'mote', rate: (fx.p.bokeh * 0.5) * n, life: [1.4, PERIOD], from: field,
      speed: [0.05, 0.2], drag: 0.3, wobble: { amp: 0.15, freq: 0.4 }, size: orb,
      sizeOver: keys([0, 0], [0.3, 0.9], [0.75, 1], [1, 0]), alphaOver: pixel ? undefined : keys([0, 0], [0.3, 0.35], [0.75, 0.35], [1, 0]),
      color: ['primary', 'secondary', 'accent'], glow: 0.8, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.sound('rise', { volume: 0.5 });
  },
});
