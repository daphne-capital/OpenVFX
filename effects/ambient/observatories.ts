import { bump, clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { lightWedge, observatoryDome } from '../../shapes/ambient-dome.ts';

/** Seconds of the whole play: the seam, the opening, the spill, the first star and the close. */
const DURATION = 3.4;
// Share of the play where each step starts.
const SEAM_AT = 0.06;
const OPEN_AT = 0.2;
const SPILL_AT = 0.24;
const STAR_AT = 0.74;
const SHUT_AT = 0.84;
const FADE_AT = 0.9;

export default defineEffect({
  id: 'ambient.observatories',
  title: 'Dusk observatory',
  category: 'ambient',
  use: 'An observatory wakes at dusk: a violet seam opens a slit in its dome, warm light spills onto the grass in a narrowing wedge, and the first star appears. Play it at the dome\'s foot.',
  find: {
    en: ['observatory', 'telescope dome', 'dome slit', 'dusk', 'first star', 'stargazing', 'night begins', 'light spill', 'astronomy'],
    zh: ['天文台', '望远镜圆顶', '黄昏', '第一颗星', '观星', '夜幕降临'],
  },
  events: ['level.start'],
  source: 'observatories/slit-opens-at-dusk',
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  center: [0, 0.6],
  // The widest dome with the longest wedge: the wedge reaches out from the dome's front, so it sets the reach.
  extentMax: 4.4,
  params: {
    slitWidth: { default: 0.28, min: 0.1, max: 0.6, about: 'Full width of the slit when it is open, in units.' },
    openSpeed: { default: 1, min: 0.6, max: 1.8, about: 'How fast the slit opens: higher opens it in a snap, lower slides it open slowly.' },
    lightSpill: { default: 2.4, min: 0.8, max: 4, about: 'How far the warm light reaches across the ground, in units.' },
    spillAngle: { default: 0.32, min: 0.12, max: 0.6, about: 'Half-angle of the spilled wedge in radians: low a narrow beam, high a wide fan.' },
    domeSize: { default: 1, min: 0.6, max: 1.4, about: 'Radius of the dome in units.' },
    seam: { default: 1, min: 0.3, max: 1.6, about: 'Brightness and thickness of the seam of light along the slit\'s edges.' },
    motes: { default: 10, min: 0, max: 24, about: 'Specks of dust floating up in the light; 0 for none.' },
    star: { default: 1, min: 0.5, max: 2, about: 'Size of the first star.' },
  },
  variants: {
    midnight: {
      about: 'A cold night: pale blue light through a deep indigo dome, a long narrow beam and a big bright star.',
      colors: ['#6f5bff', '#14123d', '#bfe6ff', '#ffffff'],
      params: { spillAngle: 0.16, lightSpill: 3.4, star: 1.7, seam: 1.4 },
    },
    sunrise: {
      about: 'A dawn opening: orange light through a rose seam, a short wide fan of light and a fainter star.',
      colors: ['#ff6f8a', '#4b1d38', '#ffb347', '#fff1c9'],
      params: { spillAngle: 0.5, lightSpill: 1.6, star: 0.6, motes: 18 },
    },
    wide: {
      about: 'A wide-open slit: a broad shaft of light, a wide fan on the ground and a rush of dust.',
      params: { slitWidth: 0.58, spillAngle: 0.55, lightSpill: 3.2, motes: 22 },
    },
    mini: {
      about: 'A little garden observatory: a small dome, a thin slit and a short beam.',
      scale: 0.6, params: { slitWidth: 0.14, lightSpill: 1.4, motes: 5 },
    },
    slow: {
      about: 'Slow motion: the seam draws out, the slit creeps open and the light lingers on the grass.',
      speed: 0.6, params: { openSpeed: 0.7, seam: 1.3 },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const n = fx.intensity;
    const R = fx.p.domeSize * k;
    const drum = 0.35 * R;
    const W = (fx.p.slitWidth * k) / 2;
    const L = fx.p.lightSpill * k;
    // The wedge spills to one side, picked by the seed.
    const side = fx.rand.sign();
    const soft = fx.look.edge > 0.2;
    // The quad that holds the dome, its middle above the ground, in units; the ground is the dome's own foot.
    const Q = 1.3 * R;
    const cy = 0.68 * R;
    const topY = drum + R;
    // The warm light: gold unless the game gave the play colours of its own, then core, so a recolour reaches it.
    const warm: Role = fx.recoloured('slit') ? 'core' : 'gold';

    const life = (u: number): number => ease.out(clamp01(u / 0.08)) * (1 - ease.smooth(clamp01((u - FADE_AT) / (1 - FADE_AT - 0.01))));
    const seamAt = keys([0, 0], [SEAM_AT, 0], [0.2, 1], [0.38, 0.6], [SHUT_AT - 0.05, 0.5], [SHUT_AT + 0.03, 0]);
    const openDur = 0.3 / fx.p.openSpeed;
    const widthAt = (u: number): number =>
      W * ease.outCubic(clamp01((u - OPEN_AT) / openDur)) * (1 - ease.smooth(clamp01((u - SHUT_AT) / 0.08)));

    // The layers close themselves before the last frame, so nothing is held on the final drawing.
    const gone = (u: number): number => clamp01((0.985 - u) / 0.065);

    const dome = (mode: number): Record<string, (u: number) => number> => ({
      g: () => -cy / Q,
      r: (u) => (R * life(u)) / Q,
      drum: (u) => (drum * life(u)) / Q,
      w: (u) => (widthAt(u) * life(u)) / Q,
      sw: () => 0.014,
      seam: (u) => fx.p.seam * seamAt(u),
      mode: () => mode,
      bloom: () => 1,
    });

    fx.shape(observatoryDome, {
      name: 'dome', size: Q, pos: [0, cy], alpha: gone, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.2, p: dome(0),
    });
    fx.shape(observatoryDome, {
      name: 'slit', size: Q, pos: [0, cy], alpha: gone, color: warm, color2: 'core', color3: 'primary', glow: 0.9, p: dome(1),
    });

    // ---- the light spilling onto the grass: it grows out of the slit, then narrows and shortens until it is gone

    const apex = 0.3 * R;
    const lenAt = (u: number): number =>
      L * ease.outCubic(clamp01((u - SPILL_AT) / 0.2)) * (1 - ease.in(clamp01((u - 0.6) / 0.27)));
    const angAt = (u: number): number => fx.p.spillAngle * (1 - 0.7 * ease.smooth(clamp01((u - 0.4) / 0.5)));
    // The quad is as long as the wedge can be and as tall as its widest fan, and its left edge sits 0.1 units behind the point.
    fx.shape(lightWedge, {
      name: 'spill', space: 'ground', size: [(L + 0.2) / 2, Math.max(0.7 * L, 0.5)], pos: [side * (apex - 0.1 + (L + 0.2) / 2), 0.02],
      rot: side < 0 ? Math.PI : 0, alpha: (u) => (u < 0.9 ? 1 : 0), color: warm, color2: 'core', glow: 0.8,
      p: { len: lenAt, ang: angAt, apex: () => 0.1 },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'spill', at: SPILL_AT * DURATION, dur: 0.55 * DURATION, pos: [0, topY * 0.55], size: [0.4 * R + W, 0.45 * R], color: warm, color2: 'core', glow: 1,
        alpha: keys([0, 0], [0.25, 0.3], [0.7, 0.2], [1, 0]), p: { power: 1.6 },
      });
    }

    // ---- dust floating up out of the slit

    fx.sprites({
      name: 'motes', sprite: 'mote', count: fx.p.motes * n, at: 0.3 * DURATION, emit: 0.35 * DURATION, life: [0.5, 0.9],
      from: { shape: 'box', w: Math.max(W, 0.05) * 1.6, h: 0.5 * R, at: [0, topY - 0.45 * R] }, dir: Math.PI / 2, spread: 0.7, speed: [0.3, 0.8], gravity: -0.25, drag: 0.5,
      size: [0.04, 0.08], sizeOver: keys([0, 0.4], [0.2, 1], [0.75, 0.9], [1, 0]), color: ['core', warm], glow: 0.9,
    });

    // ---- the first star, over the dome, as the slit shuts

    const starAt = STAR_AT * DURATION;
    const starLen = 0.24 * DURATION;
    const starPos: [number, number] = [-side * 0.6 * R, topY + 0.75 * R];
    const sz = 0.5 * fx.p.star * Math.sqrt(R);
    if (soft) {
      fx.shape(glow, {
        name: 'star', at: starAt, dur: starLen, pos: starPos, size: (u) => sz * 1.8 * bump(0.4)(u), color: 'accent', color2: 'core', glow: 1,
        alpha: 0.6, p: { power: 1.5 },
      });
    }
    fx.shape(burst, {
      name: 'star', at: starAt, dur: starLen, pos: starPos, size: (u) => sz * bump(0.35)(u), rot: (u) => 0.5 * u, color: 'core', color2: 'accent', glow: 1,
      p: { spikes: 4, sharp: 1.8, inner: 0.22, jitter: 0, radius: 0.95 },
    });

    fx.light({
      name: 'light', at: SPILL_AT * DURATION, dur: 0.6 * DURATION, pos: [side * 0.4, 0.4], color: warm, intensity: keys([0, 0], [0.2, 1], [0.7, 0.8], [1, 0]),
      radius: 3 + 2 * R,
    });

    fx.sound('sweep', { at: OPEN_AT * DURATION, volume: 0.4 });
    fx.sound('sparkle', { at: starAt, volume: 0.5 });
  },
});
