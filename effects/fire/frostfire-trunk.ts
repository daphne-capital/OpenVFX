import { defineEffect, fade, keys, type Fx } from '../../core/index.ts';
import { lickingFire, rivenTrunk } from '../../shapes/frostfire-trunk.ts';

function climb(fx: Fx, calm: boolean) {
  const { girth, grain, height, spread, curl, climbTime, embers, flicker } = fx.p as Record<'girth' | 'grain' | 'height' | 'spread' | 'curl' | 'climbTime' | 'embers' | 'flicker', number>;
  const strength = Math.sqrt(fx.intensity);
  const motion = calm ? 0.22 : 1;
  const rise = (u: number) => Math.min(1, u * 6, (1-u) * 3.8);
  fx.shape(rivenTrunk, {
    name: 'trunk', dur: 2.28, pos: [0, 1.84], size: [1.48 * girth, 2],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { grain, reveal: keys([0, 0], [0.09, 1], [0.8, 1], [1, 0]) },
  });

  // Ignition sites trace both sides of the bole, then separate at the crotch.
  const sites = [
    [-0.58, 0.12, 0.88], [0.46, 0.15, 1.08], [-0.08, 0.19, 1.18],
    [-0.38, 0.68, 0.94], [0.41, 0.89, 1.12], [0.03, 1.12, 0.86],
    [-0.53, 1.51, 1.09], [0.49, 1.82, 1.02], [-0.09, 2.04, 1.14],
    [0.34, 2.39, 0.93], [-0.39, 2.69, 1.01], [0.52, 2.98, 0.94],
  ] as const;
  for (const [i, [x, y, weight]] of sites.entries()) {
    const side = x < 0 ? -1 : 1;
    const at = 0.08 + climbTime * (0.58 * i / (sites.length-1) + 0.42 * y / 3);
    const dur = Math.min(1.98 - at, 0.84 + 0.22 * weight);
    const phase = i * 2.4;
    const flick = (u: number) => phase + u * dur * flicker * motion;
    const length = (u: number) => height * weight * rise(u) * (1 + 0.15 * motion * Math.sin(flick(u)));
    const foot = x * girth;
    fx.shape(lickingFire, {
      name: i % 3 === 2 ? 'heartFire' : 'flames', at, dur,
      pos: u => [foot, y + 0.82 * length(u)],
      size: [u => spread * weight * strength * rise(u), length],
      color: 'secondary', color2: i % 3 === 2 ? 'accent' : 'primary', color3: 'core', glow: 0.36,
      p: { phase: flick, curl: curl * (calm ? 0.45 : 1), fork: side },
    });
    if (i === 1 || i === 6 || i === 10) {
      fx.sprites({
        name: 'embers', at: at + 0.14, emit: 0.33, sprite: 'spark', count: embers * fx.intensity,
        from: { shape: 'box', at: [foot, y + 0.62 * height], w: spread, h: 0.24 },
        life: [0.31, 0.56], speed: [0.22 * motion, 1.42 * motion], gravity: -4.3 * motion,
        size: [0.048, 0.082], aspect: [1.3, 2.1], sizeOver: fade(0.12, 0.54),
        color: ['core', 'accent', 'primary'], glow: 0.72,
      });
    }
  }
  fx.sound('whoosh');
  fx.sound('sparkle', { at: 0.12 + climbTime * 0.72 });
}

export default defineEffect({
  id: 'fire.frostfire-trunk', title: 'Cold fire climbing a tree trunk', category: 'fire',
  use: 'Place at the roots of a cursed tree as frostfire runs up its bark and forks into the limbs.',
  find: {
    en: ['cold blue fire climbing trunk', 'blue flames crawling up tree bark', 'frostfire tree', 'ghost fire in branches', 'burning tree trunk'],
    zh: ['蓝色冷焰沿树干向上蔓延', '幽火爬上树皮', '冰焰燃树', '树枝起火'],
  },
  events: ['spell.cast'], elemental: true, timing: 'once', duration: 2.4,
  kind: 'flame', objects: ['trunk'], center: [0, 2.15], extent: 2.48, extentMax: 2.95,
  params: {
    girth: { default: 1, min: 0.74, max: 1.34, about: 'Width of the tree and distance between the two climbing fronts.' },
    grain: { default: 1, min: 0.5, max: 1.7, about: 'Density of furrows running along the bark.' },
    height: { default: 0.59, min: 0.39, max: 0.8, about: 'Half height of each tongue of fire.' },
    spread: { default: 0.39, min: 0.27, max: 0.57, about: 'How widely the flame skirts flare away from the trunk.' },
    curl: { default: 0.22, min: 0.05, max: 0.32, about: 'Sideways bend of each pointed flame tip.' },
    climbTime: { default: 1.08, min: 0.68, max: 1.32, about: 'Seconds for ignition to reach the upper fork.' },
    embers: { default: 5, min: 2, max: 10, about: 'Number of drifting sparks per ignition burst.' },
    flicker: { default: 13, min: 6, max: 19, about: 'Rate at which the tongues twist and stretch.' },
  },
  variants: {
    glacier: { about: 'Pale cyan spires creep slowly up a narrow frozen sapling.', colors: ['#28bfff', '#204bda', '#82efff', '#efffff'], params: { girth: 0.78, climbTime: 1.32, flicker: 7, height: 0.73, spread: 0.29 } },
    wildfire: { about: 'A broad rush of orange flame engulfs an old tree in a shower of sparks.', colors: ['#ff9a22', '#c23711', '#ffeb56'], params: { girth: 1.28, spread: 0.56, climbTime: 0.69, embers: 10 } },
    haunt: { about: 'Low violet ghost flames coil around the wood without shedding sparks.', colors: ['#b764ff', '#5518bb', '#ea9eff'], parts: { embers: { off: true } }, params: { height: 0.42, curl: 0.32, grain: 0.58 }, speed: 0.8 },
  },
  build(fx) { climb(fx, false); },
  reduced(fx) { climb(fx, true); },
});
