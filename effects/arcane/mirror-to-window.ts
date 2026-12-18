import { defineEffect, keys } from '../../core/index.ts';
import { farWindow, mirrorSilver, windowBezel } from '../../shapes/mirror-to-window.ts';

export default defineEffect({
  id: 'arcane.mirror-to-window',
  title: 'Mirror dissolving to window',
  category: 'arcane',
  use: 'Centre on a looking glass when a spell eats through the reflection to reveal a sunlit valley behind a divided window.',
  find: {
    en: ['mirror dissolving to window', 'mirror turns into a window', 'silvering burns away', 'reflection fades into a landscape', 'enchanted looking glass reveal'],
    zh: ['镜子溶解变成窗户', '镜面消融', '魔镜显现窗外风景', '倒影消散', '镜中世界开启'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: 2.8,
  extent: 2.2,
  kind: 'sweep',
  objects: ['frame', 'window'],
  params: {
    breadth: { default: 0.54, min: 0.43, max: 0.69, about: 'Half-width of the glass relative to its surround.' },
    rim: { default: 0.112, min: 0.085, max: 0.15, about: 'Depth of the carved arch and projecting sill.' },
    gleam: { default: 0.075, min: 0.04, max: 0.14, about: 'Width of the paired highlights crossing the reflection.' },
    grain: { default: 9, min: 3, max: 19, about: 'Number of silver pits per unit of the moving edge.' },
    dissolve: { default: 0.48, min: 0.31, max: 0.59, about: 'Fraction of the play spent clearing the mirror.' },
    sun: { default: 0.125, min: 0.065, max: 0.158, about: 'Radius of the sun above the distant ridge.' },
    bar: { default: 0.026, min: 0.016, max: 0.05, about: 'Half-thickness of the dividers behind the silver.' },
    count: { default: 26, min: 10, max: 48, about: 'Number of glinting flakes that lift off the glass.' },
  },
  variants: {
    dusk: { about: 'A broad sunset window opens slowly behind fine copper dust.', colors: ['#f39862', '#372653', '#d05d40', '#fff5b9'], speed: 0.8, params: { breadth: 0.68, sun: 0.155, dissolve: 0.58, grain: 17, count: 42 } },
    ice: { about: 'A narrow silver arch clears quickly in coarse blue chips.', colors: ['#62d9ed', '#164677', '#9dcfe4', '#f0ffff'], speed: 1.32, params: { breadth: 0.44, rim: 0.145, grain: 3, dissolve: 0.32, gleam: 0.115 } },
    secretPassage: { about: 'The reflection peels back to expose the actual scene inside a violet doorway.', colors: ['#c793fa', '#382463', '#bd88d8'], parts: { window: { off: true } }, params: { count: 14, rim: 0.135, gleam: 0.05 } },
  },
  build(fx) {
    const { breadth, rim, gleam, grain, dissolve, sun, bar, count } = fx.p as Record<'breadth' | 'rim' | 'gleam' | 'grain' | 'dissolve' | 'sun' | 'bar' | 'count', number>;
    const salt = fx.rand.range(0.03, 0.97);
    const scale = 2.18 * Math.sqrt(fx.intensity);
    const show = keys([0, 0], [0.055, 0.81], [0.11, 1], [0.8, 1], [0.865, 0.87], [0.95, 0.08], [0.97, 0]);
    const size = (u: number) => scale * show(u);
    const phase = (u: number) => Math.min(1, Math.max(0, (u - 0.155) / dissolve));
    const dur = fx.duration;
    fx.shape(farWindow, {
      name: 'window', dur, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { breadth, sun, bar, salt, drift: u => 0.065 * (phase(u) - 1) },
    });
    fx.shape(mirrorSilver, {
      name: 'silver', dur, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { breadth, grain, gleam, phase, salt, track: u => -0.47 + salt * 0.13 + u * 0.77 },
    });
    fx.shape(windowBezel, {
      name: 'frame', dur, size, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { breadth, rim, glint: u => 2.7 * phase(u) + 3 * salt },
    });
    // Successive rings shed flakes as the clearing reaches them.
    for (let i = 0; i < 5; i++) {
      const radius = 0.12 + i * 0.18;
      fx.sprites({
        name: 'flecks', sprite: 'shard', at: dur * (0.155 + dissolve * (radius + 0.32) / 2.32),
        emit: 0.08 * dur * dissolve, count: Math.ceil(count * fx.intensity / 5), life: [0.21, 0.43],
        from: { shape: 'ring', r: radius * breadth * scale, at: [-0.11 * breadth * scale, 0.068 * scale] },
        speed: [0.36, 1.12], drag: 2.1, gravity: -1.3, size: [0.033, 0.068], aspect: [1.1, 1.8],
        sizeOver: keys([0, 0.22], [0.18, 1], [0.6, 0.74], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0.46,
      });
    }
    fx.sound('sweep', { at: dur * (0.155 + dissolve * 0.16), volume: 0.38, pitch: 1.16 });
  },
});
