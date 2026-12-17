import { defineEffect, ease, fall, keys, TAU, type Fx } from '../../core/index.ts';
import { floatingPetal, petalWake } from '../../shapes/nature-petal-ripple.ts';

type Param = 'count' | 'petalSize' | 'radius' | 'spread' | 'turn' | 'width' | 'roughness' | 'speed';

function draw(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const start = fx.rand.angle();
  const flat = fx.look.solid > 0;
  const turn = p.turn * (calm ? 0.15 : 1);
  const scale = k * p.radius;

  for (let i = 0; i < 2; i++) {
    const reach = scale * (i ? 0.78 : 1);
    const crest = keys([0, 0.25], [0.15, 1], [0.62, 0.93], [0.94, 0], [1, 0]);
    fx.shape(petalWake, {
      name: i ? 'echo' : 'ripple', space: 'ground',
      at: i * 0.46, dur: (i ? 2 : 2.1) / p.speed,
      size: u => reach * (calm ? 0.83 + 0.17 * u : 0.19 + 0.81 * ease.out(u)),
      alpha: flat ? 1 : crest, glow: 0.1,
      color: 'secondary', color2: i ? 'accent' : 'primary', color3: 'core',
      p: { angle: start + i, width: u => p.width * crest(u) },
    });
  }

  const n = Math.round(p.count);
  for (let i = 0; i < n; i++) {
    const a = start + (i - 0.5) * TAU / Math.max(1, n - 1) + fx.rand.range(-0.13, 0.13);
    const orbit = i ? p.spread * fx.rand.range(0.9 - p.roughness * 0.52, 1.19) * (n > 10 && i % 2 ? 0.68 : 1) : 0.055;
    const roll = fx.rand.range(-0.7, 0.7);
    const curl = fx.rand.range(-0.24, 0.24);
    const size = k * p.petalSize * (i ? fx.rand.range(0.48, 0.82) : 1.25 - 0.55 * p.roughness);
    const at = i ? fx.rand.range(0.05, 0.41) : 0;
    const life = keys([0, 0.11], [0.1, 1], [0.68, 1], [0.96, 0], [1, 0]);
    fx.shape(floatingPetal, {
      name: 'petals', space: 'ground', at, dur: 2.9 - at - (i ? fx.rand.range(0, 0.4) : 0),
      pos: u => {
        const angle = a + turn * ease.out(u);
        const r = k * orbit * (calm ? 1 : 0.55 + 0.45 * ease.outCubic(u));
        return [r * Math.cos(angle), r * Math.sin(angle)];
      },
      size: u => size * life(u),
      rot: u => a + roll + turn * (1.2 * ease.out(u) + 0.12 * Math.sin(u * TAU)),
      color: i % 3 === 1 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
      p: { curl, rough: p.roughness }, glow: 0,
      alpha: flat ? 1 : fall(0.76),
    });
  }
  fx.sound('pop', { pitch: 1.32, volume: 0.18 });
}

export default defineEffect({
  id: 'nature.petal-ripple',
  title: 'Floating flower petals',
  category: 'nature',
  use: 'Place at the point where petals touch a pond and drift apart on widening ripples.',
  find: {
    en: ['floating flower petal water ring', 'petals on a pond', 'cherry blossom ripple', 'drifting petals'],
    zh: ['水面漂浮花瓣', '落花涟漪', '樱花水波'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 3,
  extent: 2.15,
  extentMax: 2.85,
  kind: 'rings',
  objects: [],
  params: {
    count: { default: 6, min: 1, max: 12, about: 'Number of floating petals.' },
    petalSize: { default: 0.49, min: 0.13, max: 0.61, about: 'Half length of a petal in world units.' },
    radius: { default: 2.2, min: 1.5, max: 2.9, about: 'Reach of the leading ripple.' },
    spread: { default: 0.91, min: 0.43, max: 1.34, about: 'Distance the loose petals drift from the centre.' },
    turn: { default: 0.58, min: -1.2, max: 1.5, about: 'Angle in radians swept by the current.' },
    width: { default: 0.084, min: 0.04, max: 0.12, about: 'Thickness of the wave crests relative to the ripple.' },
    roughness: { default: 0, min: 0, max: 1, about: 'Edge irregularity from a smooth petal to a torn flake.' },
    speed: { default: 1, min: 0.83, max: 1.6, about: 'How fast the ripples spread and dissipate.' },
  },
  variants: {
    ash: {
      about: 'Tiny ragged flakes of grey ash drift over dark water after a fire.',
      params: { roughness: 1, count: 12, petalSize: 0.25, width: 0.053, spread: 1.25, turn: -0.32 },
      colors: ['#475766', '#142230', '#78889b', '#afbac2'],
      parts: { petals: { colors: ['#b0aeb0', '#5b5961', '#d6d3ce', '#e4ded4'] } },
    },
    sakura: {
      about: 'Pink blossom petals float on turquoise rings in a spring garden.',
      colors: ['#51c6cc', '#217289', '#84efed', '#efffff'],
      parts: { petals: { colors: ['#ffb6cc', '#ce3772', '#fb759e', '#fff0f3'] } },
      params: { count: 9, turn: 1.1, spread: 1.14 },
    },
    solitary: {
      about: 'One large golden petal settles on a still pool.',
      colors: ['#4da9df', '#3b4a9a', '#ffae36', '#ffefad'],
      params: { count: 1, petalSize: 0.59, speed: 0.85 },
      parts: { echo: { off: true } },
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
