import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { barbedHook, wetCap } from '../../shapes/mushroom-hoist.ts';

type Key = 'rise' | 'pull' | 'breadth' | 'spots' | 'gauge' | 'drops' | 'bead' | 'swing';
const duration = 2.1;

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function hoist(calm: boolean) {
  return function build(fx: Fx<Key>) {
    const { rise, pull, breadth, spots, gauge, drops, bead, swing } = fx.p as Record<Key, number>;
    const k = Math.sqrt(fx.intensity) * (1 + 0.48 * fx.look.edge);
    const phase = fx.rand.angle();
    const height = rise * (calm ? 0.48 : 1);
    const size = (u: number) => (0.64 + 0.36 * smooth(u / 0.095)) * smooth((0.97 - u) / 0.19);
    const progress = (u: number) => smooth((u - 0.15) / pull);
    const lean = (u: number) => (calm ? 0.12 : 1) * swing * Math.sin(11 * u + phase) * (0.2 + 0.8 * progress(u));
    const y = (u: number) => height * progress(u) + (calm ? 0 : 0.09 * Math.sin(14 * u) * smooth(u / 0.2));
    const hookY = (u: number) => y(u) + (0.895 + (calm ? 0 : 0.45) * (1 - smooth(u / 0.145))) * size(u);
    const lineX = (u: number) => lean(u) + 0.26 * size(u);
    const top = height + 1.95;
    const retract = 0.97;
    fx.ribbon({
      name: 'line', dur: duration * retract, segments: 8, taper: () => 1,
      path: (s, u) => {
        const t = u * retract;
        return [lineX(t) * (1 - s), (hookY(t) + 0.49 * size(t)) * (1 - s) + top * s];
      },
      width: u => 0.065 * gauge * size(u * retract), color: ['core', 'accent', 'secondary'],
    });
    fx.shape(wetCap, {
      name: 'mushroom', dur: duration, pos: u => [lean(u), y(u)], size: u => 1.24 * size(u),
      color: 'primary', color2: 'secondary', color3: 'accent', p: { breadth, spots },
    });
    fx.shape(barbedHook, {
      name: 'hook', dur: duration, pos: u => [lean(u), hookY(u)], size: u => 0.67 * size(u),
      color: 'accent', color2: 'secondary', color3: 'core', p: { gauge },
    });

    // A meniscus stretches from the lip or foot, then lets go at that exact position.
    const n = Math.round(drops);
    for (let i = 0; i < n; i++) {
      const release = 0.21 + 0.525 * i / (n - 1);
      const foot = i % 3 === 2;
      const side = i % 2 ? 1 : -1;
      const x = foot ? 0.01 : side * breadth * (0.72 + 0.11 * Math.sin(phase + i * 4));
      const root = foot ? -0.86 : -0.065 - 0.045 * x;
      const length = bead * (2.2 + 0.65 * Math.sin(phase + 2 * i));
      const neck = 0.085;
      fx.ribbon({
        name: 'drips', at: duration * (release - neck), dur: duration * neck, segments: 8,
        path: (s, u) => {
          const t = release - neck * (1 - u);
          return [lean(t) + x, y(t) + root - length * s * u];
        },
        width: u => 1.2 * bead * smooth(u / 0.48), taper: s => 0.6 + s * s,
        color: ['secondary', 'accent', 'core'],
      });
      fx.sprites({
        name: 'drips', at: release * duration, from: { shape: 'point', at: [lean(release) + x, y(release) + root - length] },
        sprite: 'drop', count: Math.max(1, Math.round(fx.intensity)), life: [0.355, 0.465],
        speed: [0.01, 0.16], gravity: calm ? 4 : 9.8, size: [bead * k, bead * 1.3 * k],
        aspect: [1.12, 1.55], rot: -Math.PI / 2, sizeOver: u => smooth((1 - u) / 0.38),
        color: ['core', 'accent', 'primary'], glow: 0.28,
      });
    }
    fx.feel({ at: duration * 0.15, shake: 0.045 });
    fx.sound('hit', { at: duration * 0.15, volume: 0.23, pitch: 1.4 });
  };
}

export default defineEffect({
  id: 'nature.mushroom-hoist',
  title: 'Hook lifts dripping mushroom',
  category: 'nature',
  use: 'Play at the cap rim when a fishing hook pulls a wet mushroom up by its crown.',
  find: {
    en: ['hook lifts dripping mushroom', 'fish up wet toadstool', 'mushroom on a fishing line', 'hoist dripping fungus'],
    zh: ['鱼钩提起滴水的蘑菇', '钓起湿蘑菇', '挂在钩子上的菌菇', '蘑菇滴水'],
  },
  events: ['pickup.item'],
  timing: 'once', duration, elemental: true,
  center: [0, 0.95], extent: 2.65, extentMax: 3.25,
  kind: 'drops', objects: ['line', 'hook', 'mushroom'],
  params: {
    rise: { default: 1.55, min: 0.85, max: 2.2, about: 'How far the hook lifts its catch in units.' },
    pull: { default: 0.48, min: 0.3, max: 0.61, about: 'Fraction of the play spent winding in the line.' },
    breadth: { default: 1, min: 0.78, max: 1.16, about: 'Span of the mushroom cap relative to the stalk.' },
    spots: { default: 1, min: 0.55, max: 1.45, about: 'Size of the pale spots across the crown.' },
    gauge: { default: 1, min: 0.75, max: 1.3, about: 'Thickness of the hook and line.' },
    drops: { default: 10, min: 5, max: 15, about: 'Number of drops that break free during the lift.' },
    bead: { default: 0.086, min: 0.062, max: 0.125, about: 'Radius of a bead of water before it falls.' },
    swing: { default: 0.19, min: 0.04, max: 0.42, about: 'Sideways travel of the dangling catch in units.' },
  },
  variants: {
    flyAgaric: { about: 'A fat scarlet cap with large cream spots for a rare catch.', colors: ['#f94b32', '#8f2142', '#fcc451', '#fff3ce'], params: { breadth: 1.15, spots: 1.38, swing: 0.32 } },
    slime: { about: 'A heavy, slow haul trailing fat beads of green slime.', colors: ['#91ef49', '#216557', '#dbff56', '#eaffbd'], params: { pull: 0.6, bead: 0.123, gauge: 1.25, drops: 14 }, speed: 0.85 },
    quickCatch: { about: 'A small narrow cap snatched high with just a few droplets.', params: { pull: 0.31, rise: 2.15, drops: 5, breadth: 0.79, spots: 0.6 }, speed: 1.35, scale: 0.8 },
  },
  build: hoist(false), reduced: hoist(true),
});
