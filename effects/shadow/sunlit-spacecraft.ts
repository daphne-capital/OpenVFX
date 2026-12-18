import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { shuttleCast, sunStar, sunwash } from '../../shapes/sunlit-spacecraft.ts';

function pass(calm: boolean) {
  return function build(fx: Fx) {
    const { size, wings, altitude, travel, bank, crossing, rays, sunlight, softness } = fx.p as Record<
      'size' | 'wings' | 'altitude' | 'travel' | 'bank' | 'crossing' | 'rays' | 'sunlight' | 'softness', number>;
    const dur = fx.duration;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const tilt = 0.16 + (fx.rand.next() - 0.5) * 0.2;
    const flat = fx.look.solid > 0;
    const open = (u: number) => ease.inOut(clamp01(u / 0.15)) * ease.inOut(clamp01((0.97 - u) / 0.22));
    const fly = (u: number) => ease.inOut(clamp01((u - 0.055) / 0.17)) * ease.inOut(clamp01((0.93 - u) / 0.19));
    const along = (u: number) => (ease.inOut(clamp01(0.5 + (u - 0.49) / crossing)) - 0.5) * (calm ? 0.19 : 1);
    const turn = (u: number) => tilt + bank * along(u);
    const height = (u: number) => altitude * (1.05 - 0.64 * along(u) ** 2);
    // A single path and a parallel light vector keep the cast tied to the hull.
    function place(u: number, offset: number): [number, number] {
      const x = travel * along(u);
      const h = height(u) * offset;
      const scale = k * (flat ? open(u) : 1);
      return [scale * (x + h * 0.48), scale * (tilt * x - h)];
    }
    const radius = (u: number) => k * size * (flat ? fly(u) : 1);
    const lighting = (u: number) => k * (flat ? open(u) : 1);
    const light = flat ? 1 : open;
    const visibility = flat ? 1 : fly;
    const count = Math.round(rays);
    fx.shape(sunwash, {
      name: 'sunlight', dur, space: 'ground', size: [u => 2.35 * lighting(u), u => 1.83 * lighting(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', alpha: light,
      p: { rays: count, drift: u => 0.08 * Math.sin(phase) + 0.12 * along(u), falloff: 0.48 },
    });
    fx.shape(shuttleCast, {
      name: 'shadow', dur, space: 'ground', pos: u => place(u, 0.5), rot: turn,
      size: [u => radius(u) * 1.08, u => radius(u) * 0.95], alpha: visibility,
      color: 'secondary', color2: 'primary', glow: 0,
      p: { shade: 1, span: wings, softness: u => softness * height(u) },
    });
    fx.shape(shuttleCast, {
      name: 'spacecraft', dur, pos: u => place(u, -0.5), size: radius, rot: turn,
      color: 'primary', color2: 'secondary', color3: 'core', alpha: visibility,
      p: { span: wings, gleam: u => 2.3 * along(u) },
    });
    fx.shape(sunStar, {
      name: 'sun', dur, pos: u => [-1.39 * lighting(u), 1.38 * lighting(u)], size: u => lighting(u) * sunlight,
      rot: u => phase + 0.38 * along(u), color: 'core', color2: 'accent', glow: 0.58, alpha: light,
      p: { rays: count, flare: u => 1 - 0.8 * Math.abs(along(u)) },
    });
    fx.sound('whoosh', { at: dur * 0.32, pitch: 0.63, volume: 0.22 });
  };
}

export default defineEffect({
  id: 'shadow.sunlit-spacecraft', title: 'Spacecraft shadow in bright sunlight', category: 'shadow',
  use: 'Place on a landing site as a shuttle flies over and its winged shadow crosses the sunlit ground.',
  find: {
    en: ['bright sunlight casts spacecraft shadow', 'spaceship flyover shadow', 'shuttle silhouette on sunlit ground', 'sun casting a starship shadow'],
    zh: ['强烈阳光下的飞船投影', '航天飞机飞过地面', '宇宙飞船的影子', '阳光投下飞船阴影'],
  },
  kind: 'shadow', objects: ['spacecraft'], events: ['checkpoint'], timing: 'once', duration: 2.4,
  extent: 2.35, extentMax: 2.7,
  params: {
    size: { default: 0.91, min: 0.68, max: 1.08, about: 'Half length of the shuttle and its projection.' },
    wings: { default: 0.92, min: 0.69, max: 1.12, about: 'Span of the swept wings relative to the hull.' },
    altitude: { default: 1.16, min: 0.76, max: 1.5, about: 'Vertical separation between ship and shadow.' },
    travel: { default: 1.98, min: 1, max: 2.45, about: 'Horizontal distance flown across the landing site.' },
    bank: { default: 0.39, min: -0.55, max: 0.72, about: 'Change of heading in radians during the pass.' },
    crossing: { default: 0.88, min: 0.52, max: 1, about: 'Fraction of the play spent crossing the ground.' },
    rays: { default: 7, min: 4, max: 11, about: 'Number of solar points and density of the shafts.' },
    sunlight: { default: 0.69, min: 0.45, max: 0.91, about: 'Radius of the sun and its rays.' },
    softness: { default: 0.046, min: 0.012, max: 0.12, about: 'Spread of the penumbra per unit of flight height.' },
  },
  variants: {
    lowPass: { about: 'A large, low shuttle races just above a sharp shadow.', speed: 1.45, params: { altitude: 0.76, size: 1.06, softness: 0.014, bank: -0.42 } },
    highNoon: { about: 'A small high flyer casts a soft shadow in intense golden sun.', colors: ['#ffd579', '#694666', '#fff6b5'], params: { size: 0.72, altitude: 1.46, sunlight: 0.9, rays: 10, softness: 0.09 } },
    eclipse: { about: 'Only the silhouette crosses the cold light of a distant sun.', objects: false, colors: ['#81c4ee', '#473676', '#d8fbff'], params: { bank: 0.7, wings: 1.1, rays: 4, sunlight: 0.5 } },
  },
  build: pass(false), reduced: pass(true),
});
