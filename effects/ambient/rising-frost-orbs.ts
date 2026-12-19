import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { frostGlass, iceBloom } from '../../shapes/rising-frost-orbs.ts';

type Controls = 'count' | 'radius' | 'spread' | 'rise' | 'sway' | 'frost' | 'linger' | 'flecks';

function build(fx: Fx<Controls>) {
  const { count, radius, spread, rise, sway, frost, linger, flecks } = fx.p as Record<Controls, number>;
  const calm = fx.reduced;
  const flat = fx.look.solid > 0;
  const n = Math.round(count);
  const scale = Math.pow(fx.intensity, 0.25);
  const side = fx.rand.next() < 0.5 ? -1 : 1;
  const travel = calm ? 0.28 : 1;

  // Loose crystals are free to blow away; the etched flake and its glass share one track.
  fx.sprites({
    name: 'flecks', sprite: 'flare', count: Math.round(flecks * fx.intensity),
    at: 0.13, emit: 1.65, life: [0.68, 1.24],
    from: { shape: 'box', w: 2.05 * spread, h: 1.24, at: [0, 1.04] },
    speed: [0.04, 0.27 * travel], drag: 0.65, gravity: -rise * 0.94 * travel,
    size: [radius * 0.13, radius * 0.31], sizeOver: keys([0, 0], [0.32, 1], [0.79, 0.55], [1, 0]),
    color: ['secondary', 'core', 'accent'], alphaOver: fade(0.2, 0.48), glow: 0.58,
  });

  // Paint the even (distant) lanes first so their rims never cut into a foreground crystal.
  const lanes = Array.from({ length: n }, (_, i) => i).sort((a, b) => (a % 2) - (b % 2));
  for (const i of lanes) {
    const lane = i / (n - 1) * 2 - 1;
    const near = i % 2 === 1;
    const phase = fx.rand.angle();
    const start = (near ? 0.24 : 0) + fx.rand.range(0, 0.48) + (i % 3) * 0.19;
    const dur = (fx.duration - start - 0.08) * fx.rand.range(0.79, 1);
    const base = (near ? 0.04 : 0.27 + 0.95 * radius) + fx.rand.range(-0.2, 0.33) + 0.12 * Math.cos(i * 1.7);
    const height = rise * fx.rand.range(0.72, 1.07);
    const r = radius * scale * (near ? 1 : 0.67) * fx.rand.range(0.84, 1.07);
    const pos = (u: number): Vec2 => [
      side * lane * spread + sway * travel * Math.sin(phase + u * 4.6),
      base + height * ((calm ? 0.27 : 0) + travel * (0.46 * u + 0.54 * ease.smooth(u))),
    ];
    const open = (u: number) => ease.outCubic(clamp01(u / 0.23));
    const dim = (u: number) => 1 - ease.smooth(clamp01((u - linger) / (1 - linger)));
    const size = (u: number) => r / 0.82 * open(u) * (flat ? Math.sqrt(dim(u)) : 0.75 + 0.25 * dim(u));
    const alpha = (u: number) => flat ? 1 : open(u) * dim(u);
    const track = { pos, size, alpha, at: start, dur };
    fx.shape(frostGlass, {
      ...track, name: 'orbs', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ice: u => frost * (0.54 + 0.65 * u), grain: fx.rand.range(0, 14) }, glow: 0.09,
    });
    fx.shape(iceBloom, {
      ...track, name: 'rime', color: 'core', color2: 'core', glow: 0.28,
      p: { reach: u => 0.13 + 0.47 * frost * ease.out(clamp01(u * 1.8)), turn: u => phase + travel * u * 0.52 },
    });
  }
  fx.sound('sparkle', { at: 0.13, volume: 0.2, pitch: 0.84 });
}

export default defineEffect({
  id: 'ambient.rising-frost-orbs', title: 'Rising frosted orbs', category: 'ambient',
  use: 'Place at the base of a thawing enchantment to release frosted orbs that float upward and fade away.',
  find: {
    en: ['floating frosted orbs rising fading', 'rising ice bubbles', 'fading frozen spheres', 'snowflake orbs drifting upward'],
    zh: ['漂浮上升逐渐消失的霜球', '冰晶气泡', '上浮的雪花光球'],
  },
  events: ['teleport.out'], timing: 'once', duration: 3.2, elemental: true,
  kind: 'bubbles', objects: [], center: [0, 1.62], extent: 2.36, extentMax: 3.45,
  params: {
    count: { default: 6, min: 3, max: 7, about: 'Number of orbs in the rising group.' },
    radius: { default: 0.49, min: 0.32, max: 0.69, about: 'Radius of a foreground orb in units.' },
    spread: { default: 1.58, min: 0.95, max: 2.12, about: 'Half the width of the group before it sways.' },
    rise: { default: 2.85, min: 1.65, max: 3.82, about: 'Distance an orb rises before disappearing.' },
    sway: { default: 0.17, min: 0.02, max: 0.41, about: 'Sideways excursion of each floating orb.' },
    frost: { default: 0.77, min: 0.22, max: 1, about: 'Amount of cloudy ice and reach of the crystal branches.' },
    linger: { default: 0.49, min: 0.26, max: 0.68, about: 'Fraction of the flight before each orb starts to fade.' },
    flecks: { default: 28, min: 0, max: 64, about: 'Loose ice glints between the orbs, 0 for none.' },
  },
  variants: {
    glacier: { about: 'Three large ice globes drift slowly from a melting glacier.', speed: 0.72, colors: ['#85dcff', '#28558b', '#cefbff'], params: { count: 3, radius: 0.68, frost: 1, spread: 1.23, linger: 0.66 } },
    flurry: { about: 'A brisk shower of little pearls carries a cloud of ice dust.', speed: 1.32, params: { count: 7, radius: 0.33, flecks: 61, rise: 3.6, sway: 0.35 } },
    moonrise: { about: 'A narrow column of violet bubbles fades into the night without loose glitter.', colors: ['#b7a1ff', '#413680', '#87e4fd'], params: { spread: 0.98, rise: 3.75, frost: 0.41, flecks: 0, count: 5 } },
  },
  build, reduced: build,
});
