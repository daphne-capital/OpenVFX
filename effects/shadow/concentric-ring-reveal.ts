import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { concentricRevealRings, revealIris } from '../../shapes/concentric-ring-reveal.ts';

type Params =
  | 'ringCount'
  | 'maxRadius'
  | 'thickness'
  | 'darkness'
  | 'stagger'
  | 'edgeDetail'
  | 'spin'
  | 'motes';

const DURATION = 1.6;

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);

  const count = Math.max(2, Math.min(7, Math.round(fx.p.ringCount)));
  const R = fx.p.maxRadius;
  const thick = fx.p.thickness;
  const dark = fx.p.darkness;
  const stag = fx.p.stagger;
  const detail = fx.p.edgeDetail;
  const spin = calm ? 0 : fx.p.spin;
  const phase = fx.rand.next();

  // Quad half-size gives room for outermost ring (rEnd ~ 0.84) plus half-width and soft rim halo without clipping.
  const ringQuad = R / 0.84;
  // Crisp separated band width in uv units, slightly bolstered in flat/chunky styles so bands read cleanly at 96 px.
  const baseWidthUV = Math.min(0.115, 0.062 * thick * (flat ? Math.min(1.38, 1.08 + 0.2 * chunk) : 1));

  // Glow adapts to darkness: near-zero additive glow for dark reveal bands (so they darken clearly on dark & light),
  // high luminous glow when darkness drops to 0 (e.g. glowingSnow).
  const lum = (1 - dark) ** 1.6;
  const ringGlow = flat ? 0 : 0.02 + 0.88 * lum;
  const veilGlow = flat ? 0 : 0.02 + 0.78 * lum;

  // Darkens veil mist proportionally to `darkness` while preserving 100% of whatever colour a theme or game painted.
  const veilShade = (p: Particle): void => {
    const depth = flat ? 0.52 : 0.68;
    const shade = 1 - depth * dark * (0.65 + 0.35 * p.u);
    p.rgb[0] *= shade;
    p.rgb[1] *= shade;
    p.rgb[2] *= shade;
  };

  // ---- 1. Central unveiling eclipse iris (`core`): parts open at origin as the first concentric ring launches.
  const coreDur = 0.52;
  const coreQuad = R * 0.44;
  fx.shape(revealIris, {
    name: 'core',
    space: 'ground',
    at: 0,
    dur: coreDur,
    size: coreQuad,
    color: 'core',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.78], [0.15, 0.9], [0.74, 0.75], [1, 0]),
    glow: flat ? 0 : 0.14 + 0.68 * (1 - dark),
    p: {
      radius: ramp(0.24, 0.84, ease.outCubic),
      hole: keys([0, -0.1], [0.12, 0.08], [0.92, 0.84], [1, 0.86]),
      darkness: dark,
      detail,
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Staggered expanding concentric dark/luminous reveal rings (`rings`).
  const ringsDur = 1.42;
  fx.shape(concentricRevealRings, {
    name: 'rings',
    space: 'ground',
    at: 0.02,
    dur: ringsDur,
    size: ringQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : 0.96,
    glow: ringGlow,
    p: {
      count,
      width: baseWidthUV,
      darkness: dark,
      stagger: stag,
      detail,
      spin,
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Sweeping reveal crescent arcs (`arcs`) gliding along inner and outer ring wave fronts.
  // Keep alpha near 1 and taper width cleanly to 0 at both ends so flat themes never leave grey streaks.
  const arcConfigs = [
    {
      at: 0.06,
      dur: 0.86,
      rFrom: R * 0.18,
      rTo: R * 0.88,
      dir: 1,
      off: 0.08,
      span: 0.25,
      wMul: 1.0,
      colors: ['core', 'primary', 'accent'] as const,
    },
    {
      at: 0.24,
      dur: 0.96,
      rFrom: R * 0.14,
      rTo: R * 0.76,
      dir: -1,
      off: 0.58,
      span: 0.23,
      wMul: 0.85,
      colors: ['accent', 'secondary', 'core'] as const,
    },
  ];
  const arcBaseW = 0.072 * thick * (flat ? Math.max(1.12, chunk * 0.82) : 1);
  for (const ac of arcConfigs) {
    const turnDir = spin < 0 ? -ac.dir : ac.dir;
    const turnAmt = calm ? 0 : (0.28 + 0.34 * Math.abs(spin)) * turnDir;
    fx.ribbon({
      name: 'arcs',
      space: 'ground',
      at: ac.at,
      dur: ac.dur,
      path: (s, u) => {
        const e = 1 - (1 - u) ** 1.65;
        const rad = ac.rFrom + (ac.rTo - ac.rFrom) * e;
        const ang = (phase + ac.off + turnAmt * u + (s - 0.5) * ac.span) * TAU;
        return [Math.cos(ang) * rad, Math.sin(ang) * rad];
      },
      width: (u) => arcBaseW * ac.wMul * bump(0.28)(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.6,
      color: ac.colors,
      alpha: flat ? 1 : 0.92,
      glow: soft ? 0.42 + 0.48 * (1 - dark) : 0.12,
      segments: 20,
    });
  }

  // ---- 4. Shadow veil puffs / glowing frost mist (`veil`) peeling off the expanding rings.
  const veilCount = Math.max(7, Math.round((9 + count * 2.2) * k));
  fx.sprites({
    name: 'veil',
    at: 0.06,
    emit: 0.42,
    sprite: 'puff',
    count: veilCount,
    life: [0.44, 0.80],
    from: { shape: 'ring', r: R * 0.52 },
    speed: [0.55, 1.35],
    drag: 2.1,
    gravity: -0.95,
    size: [0.15 * (0.8 + 0.2 * thick), 0.26 * (0.8 + 0.2 * thick)],
    sizeOver: bump(0.28),
    alphaOver: flat ? 1 : fade(0.16, 0.52),
    spin: calm ? 0 : [-1.4, 1.4],
    color: ['secondary', 'accent'],
    alpha: flat ? 1 : 0.88,
    glow: veilGlow,
    each: veilShade,
  });

  // ---- 5. Drifting reveal glints & settling snow/ash crystals (`motes`).
  if (fx.p.motes > 0) {
    const flareCount = Math.max(4, Math.round(fx.p.motes * 0.75 * fx.intensity));
    const dustCount = Math.max(3, Math.round(fx.p.motes * 0.55 * fx.intensity));

    // Crisp edge flares / glowing snow crystals drifting downward under real gravity.
    fx.sprites({
      name: 'motes',
      at: 0.08,
      emit: 0.50,
      sprite: 'flare',
      count: flareCount,
      life: [0.42, 0.80],
      from: { shape: 'ring', r: R * 0.48 },
      speed: [0.55, 1.35],
      drag: 1.9,
      gravity: 1.65,
      wobble: calm ? undefined : { amp: 0.07, freq: 2.2 },
      spin: calm ? 0 : [-2.4, 2.4],
      size: pix ? [0.07, 0.11] : [0.078, 0.14],
      sizeOver: bump(0.3),
      alphaOver: flat ? 1 : fade(0.12, 0.42),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.92 : 0.18,
    });

    // Outer buoyant motes lifting softly off the widest concentric rings.
    fx.sprites({
      name: 'motes',
      at: 0.18,
      emit: 0.46,
      sprite: 'mote',
      count: dustCount,
      life: [0.36, 0.70],
      from: { shape: 'ring', r: R * 0.76 },
      speed: [0.32, 0.92],
      drag: 2.3,
      gravity: -1.35,
      size: pix ? [0.058, 0.092] : [0.062, 0.108],
      sizeOver: bump(0.26),
      alphaOver: flat ? 1 : fade(0.12, 0.46),
      color: ['accent', 'secondary', 'core'],
      glow: soft ? 0.85 : 0.15,
    });
  }

  // ---- 6. Unveiling point light (`light`), sound and subtle feel.
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.32,
    color: 'primary',
    radius: R * 1.65,
    intensity: (u) => (0.72 + 0.42 * (1 - dark)) * bump(0.22)(u),
  });

  fx.sound('whoosh', { at: 0, volume: 0.55, pitch: 0.72 + 0.28 * (1 - dark) });
  fx.sound('sweep', { at: 0.14, volume: 0.46, pitch: 0.84 + 0.3 * (1 - dark) });
  fx.sound('sparkle', { at: 0.34, volume: 0.32, pitch: 1.05 });
  if (!calm) {
    fx.feel({ shake: 0.05, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'shadow.concentric-ring-reveal',
  title: 'Concentric dark ring reveal',
  category: 'shadow',
  kind: 'rings',
  objects: [],
  use: 'Staggered concentric dark rings expand outward from an opening eclipse iris to reveal an area or summon, peeling shadow veil puffs and bright edge glints as they clear; place at the reveal centre.',
  find: {
    en: [
      'concentric dark ring reveal',
      'dark ring reveal',
      'shadow ring reveal',
      'concentric shadow rings',
      'eclipse reveal',
      'darkness unveil',
      'dark ripple reveal',
      'concentric reveal waves',
      'void ring reveal',
    ],
    zh: ['同心暗环揭示', '暗影同心圆环', '黑暗波纹揭幕', '同心圆揭示', '日蚀展开', '暗环扩散'],
  },
  events: ['spawn', 'level.start', 'teleport.in'],
  timing: 'once',
  duration: DURATION,
  extent: 2.45,
  extentMax: 3.75,
  elemental: true,
  params: {
    ringCount: {
      default: 4,
      min: 2,
      max: 7,
      about: 'Number of staggered concentric rings expanding outward during the reveal; rounded to a whole number.',
    },
    maxRadius: {
      default: 2.0,
      min: 1.3,
      max: 3.0,
      about: 'Outer radius in units that the concentric rings sweep to before clearing.',
    },
    thickness: {
      default: 1.0,
      min: 0.5,
      max: 1.75,
      about: 'Band thickness of the concentric rings and sweeping reveal arcs.',
    },
    darkness: {
      default: 0.8,
      min: 0.0,
      max: 1.0,
      about: 'Depth of shadow inside each ring band and veil mist; 0 turns the bands bright and luminous.',
    },
    stagger: {
      default: 1.0,
      min: 0.35,
      max: 1.65,
      about: 'Time and radial spacing between consecutive expanding concentric rings.',
    },
    edgeDetail: {
      default: 0.8,
      min: 0.0,
      max: 1.8,
      about: 'Smoky wisp or crystalline ripple detail along each ring edge; 0 draws smooth geometric rings.',
    },
    spin: {
      default: 0.6,
      min: -1.5,
      max: 1.5,
      about: 'Swirl speed of the ring texture and sweeping crescent arcs; negative reverses, 0 holds still.',
    },
    motes: {
      default: 16,
      min: 0,
      max: 32,
      about: 'Edge glints and drifting sparks or snow crystals peeling off the rings; 0 for none.',
    },
  },
  variants: {
    glowingSnow: {
      about: 'Luminous icy-white and pale-blue concentric snow rings radiating glowing frost mist and drifting snow crystals.',
      colors: ['#f0fbff', '#3eb6ff', '#ffffff'],
      glow: 1.2,
      params: {
        ringCount: 5,
        maxRadius: 2.35,
        thickness: 0.92,
        darkness: 0.0,
        stagger: 1.25,
        edgeDetail: 1.45,
        spin: 0.45,
        motes: 30,
      },
      parts: {
        veil: { brightness: 1.25 },
        motes: { size: 1.25, density: 1.25 },
      },
    },
    eclipseVeil: {
      about: 'Heavy ink-dark concentric eclipse bands parting slowly with a stark violet-silver reveal rim.',
      colors: ['#9e7dff', '#2c1752', '#dcd0ff'],
      speed: 0.78,
      params: {
        ringCount: 5,
        maxRadius: 2.45,
        thickness: 1.5,
        darkness: 1.0,
        stagger: 1.3,
        edgeDetail: 1.15,
        spin: -0.5,
        motes: 14,
      },
    },
    crimsonPulse: {
      about: 'Fast dark-crimson concentric waves expanding in tight formation with sharp ember sparks.',
      colors: ['#ff3b5c', '#631126', '#ffb44a'],
      speed: 1.26,
      params: {
        ringCount: 6,
        maxRadius: 2.15,
        thickness: 0.85,
        darkness: 0.88,
        stagger: 0.62,
        edgeDetail: 1.3,
        spin: 1.35,
        motes: 26,
      },
    },
    cleanSweep: {
      about: 'Crisp smooth geometric dark rings expanding cleanly with no mist veil or drifting motes.',
      colors: ['#5ce6d3', '#1d3c47', '#c4fff5'],
      params: {
        ringCount: 3,
        maxRadius: 1.85,
        thickness: 0.9,
        darkness: 0.72,
        stagger: 0.85,
        edgeDetail: 0.0,
        spin: 0.0,
        motes: 0,
      },
      parts: { veil: { off: true } },
      volume: 0.65,
    },
    solarHalo: {
      about: 'Warm golden concentric reveal rings opening swiftly with radiant amber crests and rising sparks.',
      colors: ['#ffc447', '#cc6618', '#fff5ba'],
      glow: 1.2,
      params: {
        ringCount: 4,
        maxRadius: 2.35,
        thickness: 1.1,
        darkness: 0.15,
        stagger: 0.95,
        edgeDetail: 0.7,
        spin: 0.9,
        motes: 22,
      },
    },
    moltenVortex: {
      about: 'Swirling dark planetary storm vortex parting from its eye to reveal incandescent concentric molten bands and embers.',
      colors: ['#ff4d00', '#5c0e02', '#ffae1a'],
      speed: 0.85,
      glow: 1.3,
      params: {
        ringCount: 6,
        maxRadius: 2.4,
        thickness: 1.42,
        darkness: 0.26,
        stagger: 1.15,
        edgeDetail: 1.4,
        spin: 1.5,
        motes: 26,
      },
      parts: {
        core: { size: 1.15, brightness: 1.2 },
        rings: { brightness: 1.3, saturation: 1.25 },
        arcs: { colors: ['#ff9d2e', '#6e1908', '#ffe169'], size: 1.3, brightness: 1.35 },
        veil: { colors: ['#3b1d18', '#140908', '#a83610'], brightness: 0.65, size: 1.35, density: 1.35 },
      },
    },
    rustGelRing: {
      about: 'Slow iron-oxide rust rings diffusing smoothly outward through a pale translucent gel medium without sparks or swirl.',
      colors: ['#c84b18', '#5e1f09', '#e89658'],
      speed: 0.62,
      glow: 0.28,
      params: {
        ringCount: 3,
        maxRadius: 2.1,
        thickness: 0.95,
        darkness: 0.48,
        stagger: 0.95,
        edgeDetail: 0.12,
        spin: 0.0,
        motes: 0,
      },
      parts: {
        core: { size: 0.9 },
        arcs: { off: true },
        veil: { off: true },
        light: { colors: '#b8d8cc', size: 1.25, brightness: 1.3 },
      },
      volume: 0.45,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
