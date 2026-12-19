import { bump, defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

/** One standing period: 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 3;
// Seconds the ending takes after stop().
const RELEASE = 0.9;
// Seconds the two lines take to draw themselves back from the wings; the standing trail starts there.
const GROW = 1;
// The longest a crystal lives. A stream repeats every longest life, so it divides the period.
const LIFE = PERIOD;

export default defineEffect({
  id: 'ambient.flight',
  title: 'Contrail',
  category: 'ambient',
  kind: 'trail',
  objects: [],
  use: 'A jet or any high flier leaves a white ice line behind its wingtips that spreads into a wide sheet. Play it at the wings and stop it when the plane is gone.',
  find: {
    en: ['contrail', 'vapor trail', 'jet trail', 'ice line', 'condensation trail', 'airplane trail', 'wingtip vortex', 'aircraft', 'high altitude'],
    zh: ['飞机拉烟', '尾迹云', '凝结尾迹', '喷气机', '航迹云', '机翼白线'],
  },
  events: ['buff.speed'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  // The trail runs back along -x from the wings, so the square that holds it all sits behind and a little below them.
  extent: 5.2,
  center: [-4.3, -0.9],
  // At the longest trail with the strongest shear the lines sink 3.9 units and the sheet is 2.8 wide, 12 units back.
  extentMax: 11.5,
  params: {
    trail: { default: 8, min: 4, max: 12, about: 'How far back the trail reaches from the wings, in units.' },
    density: { default: 16, min: 4, max: 40, about: 'Ice crystals shed per second along each wingtip: few is a thin line, many a dense milky one.' },
    drift: { default: 1, min: 0.3, max: 2.5, about: 'How fast the shear pulls the trail down and apart: low holds it level, high sinks it quickly.' },
    spread: { default: 1, min: 0.5, max: 2, about: 'How wide the trail grows into a sheet far behind the plane.' },
    spacing: { default: 1.2, min: 0, max: 2.4, about: 'Distance between the two wingtip lines, in units; 0 puts them together as one line.' },
    lineWidth: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the two white lines, as a share of the usual width.' },
    sheet: { default: 8, min: 0, max: 24, about: 'Puffs per second that fill the widening sheet; 0 for none, leaving the bare lines and crystals.' },
    glints: { default: 3, min: 0, max: 10, about: 'Sparkles per second where sunlight catches the crystals; 0 for none.' },
    waver: { default: 1, min: 0, max: 2.5, about: 'How much the lines ripple in the turbulent air; 0 holds them straight.' },
  },
  variants: {
    sunset: {
      about: 'A dusk trail: warm orange and rose light on the ice, with a wide, slowly sinking sheet.',
      colors: ['#ffb45e', '#ff6e7f', '#ffe7a3', '#fff4dc'], params: { spread: 1.5, drift: 0.6, glints: 6 },
    },
    thin: {
      about: 'A fine, cold line: a single narrow trail high up, with no sheet and no sparkle.',
      params: { spacing: 0, lineWidth: 0.55, density: 6, sheet: 0, glints: 0 }, parts: { sheet: { off: true } },
    },
    storm: {
      about: 'A rough, turbulent trail: dark grey ice torn by shear and sinking fast.',
      colors: ['#aab6c4', '#5d6b7c', '#dfe7ef', '#f2f6fa'], params: { waver: 2.3, drift: 2, density: 30, sheet: 18, glints: 0 },
    },
    heavy: {
      about: 'A heavy bomber: a long, broad, milky trail behind widely spaced wings.',
      params: { trail: 12, spacing: 2.2, lineWidth: 1.7, density: 28, sheet: 16 }, scale: 0.85,
    },
    ember: {
      about: 'A hot exhaust streak: a fiery trail with sparks and no sunlit haze.',
      colors: ['#ff8a2a', '#ff3d1f', '#ffd36b', '#fff2c4'], params: { drift: 0.4, spread: 0.6, glints: 9, lineWidth: 1.4 }, parts: { sunlight: { off: true } },
    },
    probe: {
      about: 'A single faint line of pale blue ice specks streaming behind a lone probe, with bright glints and no sheet.',
      colors: ['#9fd8ff', '#5aa8e8', '#e6f6ff', '#ffffff'], params: { spacing: 0, lineWidth: 0.5, density: 30, sheet: 0, glints: 9, drift: 0.3, waver: 0.4 }, parts: { sheet: { off: true } },
    },
    hydrofoil: {
      about: 'Twin streaks of pale aqua vapor hug a hydrofoil and glint in the spray.',
      colors: ['#56dce9', '#20899f', '#e0fffa', '#ffffff'], speed: 1.6,
      params: { trail: 6.5, spacing: 0.46, lineWidth: 0.74, drift: 0.3, spread: 0.5, waver: 0.65, density: 24, sheet: 7, glints: 9 },
      parts: { sheet: { size: 0.46 }, crystals: { size: 0.65 }, glints: { size: 1.65 }, sunlight: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const T = fx.p.trail;
    const g = 0.35 * fx.p.drift;
    // Crystals fly back at the speed that takes the longest-lived one to the end of the trail.
    const v = T / LIFE;
    const sp = fx.p.spacing;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // The highlight: over a dark background the hot near-white core; over a light one every theme turns core deep, ink
    // on paper, so there the main colour is the highlight.
    const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
    // A game's wind and lift (and an element's) push every particle, so the lines drift the same way: they stay with
    // the crystals that make the sheet. Clamped, so a gale does not carry a line out of its frame.
    const wind = fx.look.wind;
    const lift = fx.look.lift;
    const lean = (t: number, k: number): number => Math.max(-4, Math.min(4, 0.5 * k * t * t));

    // The air a particle meets `t` seconds after leaving the wing: where the trail is by then.
    const place = (t: number, side: number, wave: number): Vec2 => [
      -v * t + lean(t, wind),
      side * sp * 0.5 - 0.5 * g * fx.look.gravity * t * t + lean(t, lift) + wave * fx.p.waver * 0.045 * Math.min(1, t),
    ];

    // The two white lines. Each draws itself back from the wing, then stands; the far end thins away to nothing.
    const pinch = (s: number): number => ease.smooth(Math.min(1, s / 0.14));
    const taper = (s: number): number => (0.45 + 1.7 * (1 - s) * fx.p.spread) * pinch(s) * (1 - 0.35 * (1 - pinch(s)));
    const line = (side: number): void => {
      const w = 0.24 * fx.p.lineWidth * Math.sqrt(chunk);
      const path = (phase: (u: number) => number) => (s: number, u: number): Vec2 => {
        const t = 3 * (1 - s);
        return place(t, side, Math.sin(2 * Math.PI * (0.55 * t - phase(u)) + side));
      };
      fx.ribbon({
        name: 'line', loop: false, dur: GROW, path: path((u) => (GROW * u) / PERIOD), head: 1, tail: ramp(0.97, 0, ease.outCubic), width: w, taper,
        color: ['secondary', 'primary', hot], alpha: soft ? 0.85 : 1, glow: 0.8, segments: 36,
      });
      fx.ribbon({
        name: 'line', at: GROW, path: path((u) => u + GROW / PERIOD), head: 1, tail: 0, width: w, taper,
        color: ['secondary', 'primary', hot], alpha: soft ? 0.85 : 1, glow: 0.8, segments: 36, close: { size: keys([0, 1], [0.8, 0]), alpha: keys([0, 1], [0.7, 1], [0.85, 0]) },
      });
    };

    // The sheet's milky body, between the lines and widening with distance (a flat theme has no see-through paint, so there it is a narrower solid band).
    if (fx.p.sheet > 0) {
      const body = (s: number): number => (0.25 + 1.5 * (1 - s) * fx.p.spread) * pinch(s);
      const mid = (phase: (u: number) => number) => (s: number, u: number): Vec2 => {
        const t = 3 * (1 - s);
        return place(t, 0, Math.sin(2 * Math.PI * (0.55 * t - phase(u)) + 0.5));
      };
      const paint: readonly Role[] = ['secondary', 'accent', hot];
      fx.ribbon({
        name: 'sheet', loop: false, dur: GROW, path: mid((u) => (GROW * u) / PERIOD), head: 1, tail: ramp(0.97, 0, ease.outCubic), width: soft ? 1.5 : 0.8, taper: body,
        color: paint, alpha: soft ? 0.4 : 1, glow: 1, segments: 36,
      });
      fx.ribbon({
        name: 'sheet', at: GROW, path: mid((u) => u + GROW / PERIOD), head: 1, tail: 0, width: soft ? 1.5 : 0.8, taper: body,
        color: paint, alpha: soft ? 0.4 : 1, glow: 1, segments: 36, close: { size: keys([0, 1], [0.8, 0]), alpha: keys([0, 1], [0.7, 1], [0.85, 0]) },
      });
    }

    line(1);
    line(-1);

    // Sunlight on the cloud of ice, behind the lines (soft themes only: flat ones have no light to carry it).
    if (soft) {
      fx.shape(glow, {
        name: 'sunlight', at: 0.3, pos: [-T * 0.5, -0.5 * g * 2.2 * fx.look.gravity], size: [T * 0.58, 0.9 + 1.2 * fx.p.spread],
        color: 'secondary', color2: 'primary', glow: 1, alpha: (u) => 0.2 + 0.1 * pulse(1)(u), p: { power: 1.7 },
        close: { alpha: keys([0, 1], [1, 0]) },
      });
    }

    // Crystals shed at each wingtip: bright flecks that stream back, sink and spread as the air shears them.
    const crystalSize = pix ? keys([0, 0.45], [0.1, 1], [0.7, 1.1], [1, 0]) : keys([0, 0.4], [0.1, 1], [0.75, 1.15], [1, 0.5]);
    const shrinkOut = { size: keys([0, 1], [0.4, 0]) };
    for (const side of [1, -1]) {
      fx.sprites({
        name: 'crystals', sprite: 'mote', rate: fx.p.density * 0.5 * n, life: [LIFE * 0.5, LIFE], from: { shape: 'point', at: [0, side * sp * 0.5] },
        dir: Math.PI, spread: 0.14 * fx.p.spread, speed: [0.9 * v, 1.05 * v], gravity: g, drag: 0, size: [0.09, 0.16],
        sizeOver: crystalSize, alphaOver: pix ? undefined : fade(0.06, 0.4), color: [hot, 'primary'], glow: 1, wobble: { amp: 0.05 * fx.p.waver, freq: 0.9 },
        close: shrinkOut,
      });
    }

    // The sheet: broad pale puffs that open up as the trail ages and the shear pulls it wide.
    if (fx.p.sheet > 0) {
      fx.sprites({
        name: 'sheet', sprite: soft ? 'puff' : 'mote', rate: fx.p.sheet * n * (soft ? 1 : 2), life: [LIFE * 0.7, LIFE], from: { shape: 'line', from: [0, -sp * 0.5], to: [0, sp * 0.5] },
        dir: Math.PI, spread: 0.2 * fx.p.spread, speed: [0.85 * v, 1.0 * v], gravity: g, drag: 0, size: soft ? [0.25, 0.4] : [0.12, 0.22],
        sizeOver: keys([0, 0.15], [0.3, 0.5], [0.85, 0.8 + 1.1 * fx.p.spread], [1, pix ? 0 : 0.6 + 1.1 * fx.p.spread]),
        rot: [0, 6.28], spin: [-0.3, 0.3], alpha: soft ? 0.34 : 0.5, alphaOver: pix ? undefined : fade(0.25, 0.45),
        color: ['accent', hot], glow: 0.35, close: shrinkOut,
      });
    }

    // Sparkles where the low sun catches a crystal: they swell and die in a moment.
    if (fx.p.glints > 0) {
      fx.sprites({
        name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.3, 0.5],
        from: { shape: 'line', from: [-0.15 * T, 0], to: [-0.8 * T, -0.5 * g * 5 * fx.look.gravity] }, dir: Math.PI, spread: 0.3, speed: [0.3 * v, 0.5 * v], gravity: g,
        size: [0.14, 0.24], sizeOver: bump(0.5), rot: [0, 1.5], spin: [-2, 2], color: ['accent', hot], glow: 1, close: shrinkOut,
      });
    }

    fx.light({
      name: 'light', at: 0.2, pos: [-2.5, 0], color: 'primary', intensity: (u) => 0.3 + 0.1 * pulse(1)(u), radius: 5 + 0.3 * T,
      close: { alpha: keys([0, 1], [1, 0]) },
    });

    fx.sound('whoosh', { loop: true, volume: 0.4 });
  },
});
