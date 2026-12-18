import { bump, defineEffect, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  solarCellArray,
  solarSunWave,
  solarTipWake,
  solarWingFrame,
} from '../../shapes/light-solar-powered-wing-glide.ts';

type Params =
  | 'rippleSpeed'
  | 'cellGap'
  | 'sheenStrength'
  | 'wingspan'
  | 'cellCount'
  | 'dihedral'
  | 'wakeLength'
  | 'sunSparks';

// Two-second seamless period: a whole number of drawings in every stepped theme (30 at 15 fps, 24 at 12 fps).
const PERIOD = 2;
const RELEASE = 0.5;
// Wing span inside its square quad; leaves generous padding for dihedral, winglets, tip wakes and glow halo.
const SPAN_UV = 0.74;

function make(fx: Fx<Params>, calm: boolean): void {
  const span = fx.p.wingspan;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const waves = Math.max(1, Math.min(4, Math.round(fx.p.rippleSpeed)));
  const cols = Math.max(3, Math.min(10, Math.round(fx.p.cellCount)));
  const quad = (span * k) / SPAN_UV;
  const dihUv = fx.p.dihedral * SPAN_UV;

  // Gentle aerodynamic glide bob that closes seamlessly at u = 0 and u = 1 (still in reduced motion).
  const bob = (u: number): number => (calm ? 0 : 0.028 * Math.sin(u * TAU));
  const leadPulse = (u: number): number => 0.5 + 0.5 * Math.cos(u * waves * TAU);

  // Clean shrink-to-zero close over the release so flat themes leave zero ghosts or dithered checkerboards.
  const closeWing = {
    size: keys([0, 1], [0.1, 1.03], [0.56, 0]),
    ...(flat ? {} : { alpha: keys([0, 1], [0.58, 0]) }),
  };

  // ---- 1. Structural swept dihedral glider wing shell, fuselage root pod and leading-edge spar.
  fx.shape(solarWingFrame, {
    name: 'wingFrame',
    dur: PERIOD,
    size: quad,
    color: 'secondary',
    color2: 'core',
    color3: 'primary',
    glow: 0.3,
    close: closeWing,
    p: {
      span: SPAN_UV,
      dihedral: dihUv,
      bob,
      pulse: leadPulse,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Tiled photovoltaic cells taking turns catching the sun from root to tip with crisp fine dark gaps.
  fx.shape(solarCellArray, {
    name: 'solarCells',
    dur: PERIOD,
    size: quad,
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: 0.55,
    close: closeWing,
    p: {
      span: SPAN_UV,
      dihedral: dihUv,
      bob,
      cols,
      gap: fx.p.cellGap * Math.sqrt(chunk),
      waves,
      sheen: fx.p.sheenStrength,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Soft wave of sunlight gliding from wing root to tips across the photovoltaic skin.
  fx.shape(solarSunWave, {
    name: 'sunWave',
    dur: PERIOD,
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.95,
    close: closeWing,
    p: {
      span: SPAN_UV,
      dihedral: dihUv,
      bob,
      waves,
      sheen: fx.p.sheenStrength,
      cols,
      gap: fx.p.cellGap * Math.sqrt(chunk),
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Delicate aerodynamic wingtip glide wakes & pilot star glints pulsing as each ripple reaches the tips.
  fx.shape(solarTipWake, {
    name: 'tipTrails',
    dur: PERIOD,
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.85,
    close: closeWing,
    p: {
      span: SPAN_UV,
      dihedral: dihUv,
      bob,
      wake: fx.p.wakeLength,
      waves,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Sunlit thermal motes lifting gently off the heated solar wing skin under real buoyant (negative) gravity.
  // Longest life 1.0 s divides the 2 s period cleanly so the stream repeats seamlessly.
  if (fx.p.sunSparks >= 1) {
    fx.sprites({
      name: 'sunSparks',
      sprite: 'mote',
      rate: fx.p.sunSparks * fx.intensity,
      life: [0.45, 1.0],
      from: { shape: 'line', from: [-span * 0.85, 0], to: [span * 0.85, 0] },
      dir: Math.PI * 0.5,
      spread: 1.4,
      speed: [0.18, 0.55],
      drag: 1.6,
      gravity: -3.2,
      size: [0.055 * (pixel ? 0.85 : 1), 0.1 * (pixel ? 0.9 : 1)],
      sizeOver: bump(0.32),
      ...(flat ? {} : { alphaOver: fall(0.35) }),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- 6. Solar sheen light breathing in step with the root-to-tip ripple cadence.
  fx.light({
    name: 'sunWave',
    dur: PERIOD,
    color: 'accent',
    intensity: (u) => (0.65 + 0.55 * leadPulse(u)) * fx.p.sheenStrength,
    radius: span * 2.2,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- 7. Gentle gliding wind hum and soft solar chime cues.
  fx.sound('whoosh', { at: 0.04, pitch: 0.95, volume: 0.3 });
  fx.sound('sparkle', { at: PERIOD / (waves * 2), pitch: 1.15, volume: Math.min(0.65, 0.35 * fx.p.sheenStrength) });
  fx.sound('whoosh', { when: 'stop', pitch: 0.8, volume: 0.35 });
}

export default defineEffect({
  id: 'light.solar-powered-wing-glide',
  title: 'Solar Powered Wing Glide',
  category: 'light',
  kind: 'wave',
  objects: ['wingFrame'],
  use: 'A slender solar-powered wing glides steadily through the light: thin photovoltaic cells take turns catching the sun in a soft root-to-tip wave, separated by crisp fine gaps.',
  find: {
    en: [
      'solar wing',
      'solar glider',
      'photovoltaic cells',
      'wing skin ripple',
      'sunlit wing',
      'solar panel sheen',
      'glider flight',
      'sun wave',
    ],
    zh: ['太阳能机翼', '光伏翼面', '翼面光波', '太阳能滑翔', '光能涟漪', '电池片光泽'],
  },
  events: ['buff.speed', 'ambient.fireflies', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.03,
  extent: 2.15,
  extentMax: 3.15,
  elemental: true,
  params: {
    rippleSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Waves of sunlight sweeping from the wing root to both tips per 2 s loop (rounded to a whole number): 1 is slow, 4 brisk.',
    },
    cellGap: {
      default: 1,
      min: 0.4,
      max: 2.2,
      about: 'Thickness of the fine dark gap lines separating each photovoltaic cell across the wing skin.',
    },
    sheenStrength: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Brightness and breadth of the sweeping sunlight sheen across each cell.',
    },
    wingspan: {
      default: 1.65,
      min: 1.0,
      max: 2.3,
      about: 'Half-wingspan of the slender swept solar glider in effect units.',
    },
    cellCount: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of photovoltaic cell columns tiled along each wing half from root to tip.',
    },
    dihedral: {
      default: 0.22,
      min: 0.0,
      max: 0.45,
      about: 'Upward dihedral sweep of the slender wings from root to tips; 0 is a level straight wing.',
    },
    wakeLength: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Length of the delicate glide wake arcs trailing from both tapered wingtips.',
    },
    sunSparks: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Warm thermal spark motes lifting gently off the sunlit wing skin per second; 0 for none.',
    },
  },
  variants: {
    cobaltNoon: {
      about: 'High-noon deep cobalt photovoltaic cells with dazzling pale-gold sun ripples and a brisk three-wave shimmer.',
      colors: ['#2b6cff', '#0f215c', '#ffe478', '#ffffff'],
      params: { rippleSpeed: 3, sheenStrength: 1.55, cellCount: 8, sunSparks: 18 },
    },
    amberDusk: {
      about: 'Low sunset light sweeping slowly across wide gull-curved wings in warm copper and honey-gold.',
      colors: ['#ff9e3d', '#5c2810', '#ffe38a', '#fff6dc'],
      params: { rippleSpeed: 1, dihedral: 0.4, wingspan: 2.05, sheenStrength: 1.35, cellGap: 1.3 },
    },
    emeraldCanopy: {
      about: 'Emerald bio-solar panels with bold cell seams and long luminous mint glide wakes trailing from the tips.',
      colors: ['#2bd98c', '#0e4d3a', '#c9ff66', '#f2fff8'],
      params: { cellGap: 1.9, cellCount: 5, wakeLength: 1.55, rippleSpeed: 2 },
    },
    compactDrone: {
      about: 'A small, level-winged pocket solar scout with compact cells and a quiet, understated glide.',
      scale: 0.74,
      params: { wingspan: 1.15, dihedral: 0.05, cellCount: 4, sunSparks: 4 },
      volume: 0.6,
    },
    paleTipTrail: {
      about: 'Pale blue-white light trails from each tip of a dim swept wing.',
      colors: ['#587595', '#85afce', '#c9edff', '#f8fdff'],
      params: { wakeLength: 1.8, rippleSpeed: 1, dihedral: 0.16, sunSparks: 0 },
      parts: {
        wingFrame: { colors: ['#587595', '#263959', '#7894af', '#7994ad'] },
        solarCells: { off: true },
        sunWave: { off: true },
      },
    },
    cleanSkin: {
      about: 'Pure photovoltaic wing skin with crisp cell seams and sweeping sun waves alone, without tip wakes or thermal sparks.',
      params: { sunSparks: 0, cellGap: 1.4, sheenStrength: 1.2 },
      parts: { tipTrails: { off: true }, sunSparks: { off: true } },
    },
  },
  source: 'solar-powered-wing-glide/solar-cell-skin-ripple',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
