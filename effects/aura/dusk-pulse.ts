import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { duskMoon, duskStar, duskVeil } from '../../shapes/dusk-pulse.ts';

type Params = 'radius' | 'height' | 'depth' | 'width' | 'sway' | 'stars' | 'starSize' | 'moonSize' | 'crest';

// Stretch the inhalation without changing the period or the velocity at the seam.
function breathe(u: number, crest: number): number {
  const phase = u < crest ? u / crest : (1 - u) / (1 - crest);
  return 0.5 - 0.5 * Math.cos(Math.PI * phase);
}

function layers(calm: boolean) {
  return function build(fx: Fx<Params>): void {
    const { radius, height, depth, width, sway, stars, starSize, moonSize, crest } = fx.p as Record<Params, number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, TAU);
    const motion = calm ? 0.13 : 1;
    const pulse = (u: number) => 0.5 + motion * (breathe(u, crest) - 0.5);
    const span = (u: number) => radius * k * (1 + depth * (pulse(u) - 0.5));
    const rise = (u: number) => height * span(u);
    const close = { size: keys([0, 1], [0.17, 0.96], [0.57, 0.32], [0.81, 0]) };
    const flat = fx.look.solid > 0;

    fx.shape(duskVeil, {
      name: 'veil', pos: [0, 1], size: [span, rise], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { phase, width, sway: sway * motion, pulse }, glow: 0.5,
      alpha: flat ? 1 : u => 0.65 + 0.34 * pulse(u), close,
    });
    // Leave the middle clear for the wearer. The moon sits between the two tips.
    fx.shape(duskMoon, {
      name: 'crescent', pos: u => [0, 1 + 0.64 * rise(u)], rot: u => 0.27 + motion * 0.12 * Math.sin(TAU*u),
      size: u => moonSize * k * (0.85 + 0.22 * pulse(u)), color: 'accent', color2: 'core', glow: 0.48,
      p: { bite: u => 0.33 + 0.12 * pulse(u) }, close: { size: keys([0, 1], [0.36, 0.46], [0.57, 0]) },
    });
    // Glints follow the circumference, which grows with the radius, not the area.
    const count = Math.max(3, Math.round(stars * k * (calm ? 0.6 : 1)));
    for (let i = 0; i < count; i++) {
      const a = TAU * (0.31 + 0.88 * (i + fx.rand.range(0.15, 0.85)) / count);
      const orbit = (i % 3 === 0 ? 0.47 - width * 0.22 : 0.85) + fx.rand.range(-0.035, 0.035);
      const offset = fx.rand.range(0, TAU);
      const size = starSize * k * (flat ? 1.18 : 1) * fx.rand.range(0.81, 1.32);
      const twinkle = (u: number) => 0.76 + motion * 0.24 * Math.sin(TAU * u + offset);
      fx.shape(duskStar, {
        name: 'stars', pos: u => {
          const angle = a + 0.06 * motion * Math.sin(TAU * u + offset);
          return [Math.cos(angle) * orbit * span(u), 1 + Math.sin(angle) * orbit * rise(u)];
        }, size: u => size * twinkle(u), color: i % 2 ? 'primary' : 'accent', color2: 'core', glow: 0.72,
        close: { size: keys([0, 1], [0.19, 0.58], [0.42, 0]) },
      });
    }
    fx.sound('sparkle', { volume: 0.22, pitch: 0.76 });
    fx.sound('portal', { loop: true, volume: 0.12, pitch: 0.78 });
  };
}

export default defineEffect({
  id: 'aura.dusk-pulse', title: 'Slow pulsing dusk aura', category: 'aura', kind: 'glow', objects: [],
  use: 'Anchor at a character’s feet for a twilight blessing that breathes under a crescent moon until stopped.',
  find: {
    en: ['slow pulsing dusk aura', 'twilight blessing', 'breathing moon halo', 'evening star aura', 'crescent glow around character'],
    zh: ['缓慢脉动的暮色光环', '黄昏祝福', '新月星光', '角色周身呼吸光晕', '夜幕灵气'],
  },
  events: ['buff.luck', 'debuff.curse'], timing: 'sustained', duration: 4, attack: 0.36, release: 0.8,
  center: [0, 1], extent: 1.95, extentMax: 2.95, elemental: true,
  params: {
    radius: { default: 1.48, min: 1.1, max: 1.95, about: 'Half-width of the veil and its surrounding glow in units.' },
    height: { default: 1.1, min: 0.85, max: 1.28, about: 'Height of the halo relative to its width.' },
    depth: { default: 0.24, min: 0.08, max: 0.36, about: 'How far the halo expands during each breath.' },
    width: { default: 0.17, min: 0.105, max: 0.24, about: 'Thickness of the twilight band at the feet.' },
    sway: { default: 0.044, min: 0.012, max: 0.075, about: 'Depth of the travelling scallops in the veil.' },
    stars: { default: 9, min: 5, max: 13, about: 'Number of glints scattered around the two folds.' },
    starSize: { default: 0.14, min: 0.085, max: 0.19, about: 'Half-length of the star points in units.' },
    moonSize: { default: 0.27, min: 0.18, max: 0.39, about: 'Half-size of the crescent at the crown.' },
    crest: { default: 0.43, min: 0.28, max: 0.7, about: 'Fraction of a breath spent swelling before the light recedes.' },
  },
  variants: {
    afterglow: { about: 'A broad peach and violet veil for the last light of sunset.', colors: ['#ec7397', '#633988', '#ffbf78'], params: { width: 0.235, height: 0.88, stars: 6 } },
    midnight: { about: 'A slender indigo mantle with a large silver moon for a night blessing.', colors: ['#7581e8', '#492b91', '#b5edff'], params: { moonSize: 0.38, height: 1.23, width: 0.115 }, speed: 0.76 },
    starfall: { about: 'A lively trail of large golden stars around a rippling violet halo.', colors: ['#c285ff', '#663bae', '#ffdf83'], params: { stars: 13, starSize: 0.18, sway: 0.072, depth: 0.33 }, parts: { crescent: { off: true } } },
  },
  build: layers(false), reduced: layers(true),
});
