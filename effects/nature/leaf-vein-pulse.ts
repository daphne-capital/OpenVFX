import { defineEffect, ease, fall } from '../../core/index.ts';

// The blade and every vein share a local coordinate system. The petiole begins
// below the blade (s < 0); x is measured across the blade, not along the stem.
function profile(s: number) {
  return Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.76) * (1.27 - 0.68 * s);
}

function spine(s: number) {
  return 0.12 * Math.sin(Math.PI * s) - 0.07 * Math.sin(2 * Math.PI * s);
}

function clamp(t: number) {
  return Math.min(1, Math.max(0, t));
}

function leafGeometry(radius: number, breadth: number, tilt: number, pairs: number, calm: boolean) {
  const sin = Math.sin(tilt), cos = Math.cos(tilt);
  const count = Math.round(pairs);
  const open = (u: number) => ease.outCubic(clamp(u / (calm ? 0.32 : 0.18))) * ease.out(clamp((0.96 - u) / 0.26));
  const point = (s: number, x: number, u: number): [number, number] => {
    const a = radius * open(u);
    const y = 1.68 * s - 0.7;
    return [a * (cos * x + sin * y), a * (cos * y - sin * x)];
  };
  const blade = (s: number, u: number) => point(s, 0, u);
  const rib = (s: number, u: number) => {
    const t = 1.16 * s - 0.16;
    return point(t, breadth * spine(t), u);
  };
  const branches = [];
  for (let i = 0; i < count; i++) {
    for (const side of [-1, 1]) {
      const root = 0.065 + (i + (side > 0 ? 0.28 : 0)) * 0.74 / count;
      const rise = (1 - root) * 0.34;
      const vein = (s: number, u: number) => {
        const t = root + rise * (0.58 * s + 0.42 * s * s);
        const x = spine(t) * (1 - s) + side * profile(t) * s * 0.96;
        return point(t, x * breadth, u);
      };
      branches.push({ root, vein });
    }
  }
  return { open, point, blade, rib, branches };
}

export default defineEffect({
  id: 'nature.leaf-vein-pulse',
  title: 'Glowing leaf vein pulse',
  category: 'nature',
  use: 'Center on a plant or healing target to send a pulse of light from the stalk through the branching veins of a leaf.',
  find: {
    en: ['glowing leaf vein pulse', 'light flowing through leaf veins', 'luminous leaf', 'pulsing plant veins', 'bioluminescent foliage', 'sap surge', 'nature healing'],
    zh: ['发光叶脉脉冲', '叶脉流光', '叶片发光', '植物脉动', '树叶能量流动', '自然治愈'],
  },
  events: ['pickup.health'],
  timing: 'once', duration: 1.6, elemental: true,
  extent: 2, extentMax: 2.65,
  kind: 'glow', objects: ['blade', 'stalk', 'veins'],
  params: {
    length: { default: 1.85, min: 1.3, max: 2.35, about: 'Half the distance from the foot of the stalk to the tip.' },
    breadth: { default: 0.52, min: 0.36, max: 0.67, about: 'Width of the blade relative to its length.' },
    tilt: { default: 0.6, min: -0.85, max: 0.95, about: 'Angle of the leaf clockwise from upright, in radians.' },
    pairs: { default: 5, min: 3, max: 7, about: 'Number of staggered pairs of veins branching from the midrib.' },
    thickness: { default: 0.032, min: 0.019, max: 0.05, about: 'Weight of the vein network relative to the leaf length.' },
    travel: { default: 0.48, min: 0.32, max: 0.59, about: 'Fraction of the play the light takes to travel from stalk to tip.' },
    wake: { default: 0.29, min: 0.15, max: 0.39, about: 'Length of the luminous wake behind each advancing crest.' },
    pollen: { default: 12, min: 0, max: 24, about: 'Number of glinting pollen grains released by the pulse, 0 for none.' },
  },
  variants: {
    spring: { about: 'A young green leaf with a quick flash of sap for a small heal.', colors: ['#70e88d', '#126948', '#c4fd6e', '#feffe0'], scale: 0.75, speed: 1.25, params: { pairs: 3, breadth: 0.42, travel: 0.35 } },
    autumn: { about: 'A broad copper leaf with heavy honey-coloured veins for a harvest bonus.', colors: ['#ffa439', '#8c322a', '#ffe35e', '#fff6b7'], params: { breadth: 0.65, tilt: -0.68, thickness: 0.043, pollen: 21 } },
    moonlit: { about: 'A narrow upright silver blue leaf with a slow, lingering pulse for a nocturnal bloom.', colors: ['#7bc9ff', '#26357f', '#b6a1ff', '#ecffff'], speed: 0.78, params: { tilt: 0.08, pairs: 6, travel: 0.58, wake: 0.31, breadth: 0.38, pollen: 0 } },
  },
  build(fx) {
    const { length, breadth, tilt, pairs, thickness, travel, wake, pollen } = fx.p;
    const radius = length * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const weight = radius * thickness * (flat ? 1.45 : 1.12);
    const { open, point, blade, rib, branches } = leafGeometry(radius, breadth, tilt, pairs, false);

    fx.ribbon({ dur: 1.52, segments: 28, name: 'blade', path: blade, taper: profile, width: u => 2 * radius * breadth * open(u),
      color: ['secondary', 'secondary', 'primary'], glow: 0.05, alpha: flat ? 1 : 0.74 });
    for (const side of [-1, 1]) {
      fx.ribbon({ dur: 1.52, segments: 28, name: 'blade', path: (s, u) => point(s, side * breadth * profile(s), u),
        width: u => weight * 0.67 * open(u), taper: s => 0.35 + 0.65 * profile(s),
        color: side === 1 ? ['primary', 'accent', 'primary'] : ['secondary', 'primary'], glow: 0.35 });
    }
    fx.ribbon({ dur: 1.52, segments: 8, name: 'stalk', path: rib, width: u => weight * 1.6 * open(u), taper: s => 1.15 - 0.98 * s,
      color: ['accent', 'primary', 'accent'], glow: 0.18 });

    // A packet is reparameterised along each path, so the halo and hot centre
    // meet even as the packet crosses a junction or runs out of blade.
    const pulse = (path: (s: number, u: number) => [number, number], start: number, span: number, scale: number) => {
      const trail = wake / scale;
      const position = (s: number, u: number) => clamp((u - start) / span - trail * (1 - s));
      const crest = (s: number, u: number) => path(position(s, u), u);
      const envelope = (u: number) => open(u) * clamp((u - start) / 0.045) * clamp((start + span * (1 + trail) - u) / 0.065);
      fx.ribbon({ dur: 1.52, segments: 8, name: 'radiance', path: crest, width: u => weight * (flat ? 2.8 : 4.3) * scale * envelope(u),
        taper: s => Math.sin(Math.PI * s), color: ['primary', 'accent', 'primary'], alpha: flat ? 1 : 0.42, glow: 0.86 });
      fx.ribbon({ dur: 1.52, segments: 8, name: 'pulse', path: crest, width: u => weight * 1.65 * scale * envelope(u),
        taper: s => Math.pow(Math.sin(Math.PI * s), 0.6), color: ['accent', 'core', 'core'], glow: 0.88 });
    };
    for (const { root, vein } of branches) {
      fx.ribbon({ dur: 1.52, segments: 8, name: 'veins', path: vein, width: u => weight * open(u), taper: s => 1.12 - 0.72 * s,
        color: ['accent', 'accent', 'primary'], glow: 0.28 });
      pulse(vein, 0.09 + travel * (root + 0.16) / 1.16, travel * (0.44 - 0.22 * root), 0.63);
    }
    pulse(rib, 0.09, travel, 1);
    fx.sprites({ name: 'pollen', sprite: 'mote', count: pollen * fx.intensity, at: 0.36, emit: 0.46,
      life: [0.29, 0.57], from: { shape: 'disc', r: radius * 0.42 }, speed: [0.38, 1.15], gravity: -0.7,
      size: [0.04, 0.083], sizeOver: fall(0.22), color: ['core', 'accent', 'primary'], glow: 0.76 });
    fx.sound('heal');
  },
  reduced(fx) {
    const { length, breadth, tilt, pairs, thickness, travel, wake } = fx.p;
    const radius = length * Math.sqrt(fx.intensity);
    const { open, point, blade, rib, branches } = leafGeometry(radius, breadth, tilt, pairs, true);
    const weight = radius * thickness;
    const breathe = (u: number) => open(u) * Math.sin(Math.PI * clamp((u - 0.08) / (travel + wake)));
    fx.ribbon({ dur: 1.52, segments: 28, name: 'blade', path: blade, taper: profile, width: u => 2 * radius * breadth * open(u),
      color: ['secondary', 'secondary', 'primary'], glow: 0.05 });
    for (const side of [-1, 1]) {
      fx.ribbon({ dur: 1.52, segments: 28, name: 'blade', path: (s, u) => point(s, side * breadth * profile(s), u),
        width: u => weight * open(u), taper: s => 0.35 + 0.65 * profile(s), color: ['primary', 'accent', 'primary'], glow: 0.22 });
    }
    fx.ribbon({ dur: 1.52, segments: 8, name: 'stalk', path: rib, width: u => weight * 1.65 * open(u), taper: s => 1.1 - 0.92 * s,
      color: ['accent', 'primary', 'accent'], glow: 0.2 });
    for (const { vein } of branches) {
      fx.ribbon({ dur: 1.52, segments: 8, name: 'veins', path: vein, width: u => weight * open(u), taper: s => 1.15 - 0.75 * s,
        color: ['accent', 'primary'], glow: 0.3 });
      fx.ribbon({ dur: 1.52, segments: 8, name: 'pulse', path: vein, width: u => weight * 1.35 * breathe(u), taper: s => 1 - 0.7 * s,
        color: ['core', 'accent'], glow: 0.5 });
    }
    fx.ribbon({ dur: 1.52, segments: 8, name: 'radiance', path: rib, width: u => weight * 2.2 * breathe(u), taper: s => 1 - 0.6 * s,
      color: ['accent', 'core', 'accent'], glow: 0.55 });
    fx.sound('heal');
  },
});
