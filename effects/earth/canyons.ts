import { bump, defineEffect, ease, keys, pulse } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { canyonWall, ledgeFlares, sunBand } from '../../shapes/earth-canyons.ts';

/** One sweep of the light. 3 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 3;
const RELEASE = 0.6;
const clamp = (x: number): number => Math.min(1, Math.max(0, x));

export default defineEffect({
  id: 'earth.canyons',
  title: 'Canyon sun stripe',
  category: 'earth',
  kind: 'sweep',
  objects: ['wall', 'ledges'],
  use: 'Early light slides down a canyon wall as one warm stripe, flaring each ledge it crosses. Play it behind a character in a canyon, mesa or badlands scene, and stop it when the scene ends.',
  find: {
    en: ['canyon light', 'sun stripe', 'light on rock wall', 'sunrise canyon', 'mesa', 'badlands', 'rock strata', 'desert wall'],
    zh: ['峡谷光线', '日出峡谷', '岩壁', '光带', '荒漠峡谷'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 2.2,
  center: [0, 1.8],
  // The widest wall at its tallest, and the stripe's halo with it.
  extentMax: 3.1,
  params: {
    bandWidth: { default: 0.3, min: 0.12, max: 0.6, about: 'How wide the stripe of light is, in units from its middle to each edge, when it is at its widest.' },
    sweepSpeed: { default: 1.3, min: 1, max: 2.5, about: 'How fast the stripe slides down: 1 takes the whole three seconds, 2.5 about 1.2 s and then rests until the next pass.' },
    haze: { default: 0.7, min: 0, max: 1.5, about: 'How much dusty haze hangs in the light and drifts in the air; 0 for none.' },
    ledges: { default: 5, min: 3, max: 8, about: 'How many ledges cross the wall. Rounded to a whole number.' },
    tilt: { default: 0.18, min: -0.4, max: 0.4, about: 'How steeply the stripe slants: 0 level, positive rising to the right, negative to the left.' },
    flare: { default: 1, min: 0, max: 2, about: 'How brightly each ledge flares as the stripe crosses it; 0 for no flare.' },
    roughness: { default: 0.6, min: 0, max: 1, about: 'How ragged the ledges and the rim are: 0 straight and level, 1 broken and uneven.' },
    wallWidth: { default: 1, min: 0.7, max: 1.6, about: 'How wide the wall is, as a share of the usual 2.8 units.' },
    height: { default: 3.6, min: 2.6, max: 4.4, about: 'How tall the wall is, in units.' },
  },
  variants: {
    dawn: {
      about: 'Cold blue shadows and a rose-gold stripe, for the first light before sunrise.',
      colors: ['#ffb36b', '#4d6cff', '#7b5cd6', '#fff0cf'], params: { bandWidth: 0.4, haze: 1.2 }, speed: 0.8,
    },
    noon: {
      about: 'A thin white stripe across pale rock, quick and hard, for the hottest part of the day.',
      colors: ['#fff6c8', '#d9b184', '#f0d9b0', '#ffffff'], params: { bandWidth: 0.16, sweepSpeed: 2, haze: 0.2, flare: 1.6 },
    },
    slot: {
      about: 'A tall, narrow slot canyon with many close ledges and a long slow stripe.',
      params: { wallWidth: 0.7, height: 4.4, ledges: 8, sweepSpeed: 1, roughness: 0.9 },
    },
    still: {
      about: 'Smooth rock and a steady stripe with no flare or haze, for a calm background.',
      params: { flare: 0, haze: 0, roughness: 0.1 }, parts: { glow: { off: true } }, volume: 0.5,
    },
    headlights: {
      about: 'A bright warm-white headlight beam sweeping across a dark rugged rock face at night, flaring rough ledges and dusty air.',
      colors: ['#ffe6a3', '#242c3b', '#141a24', '#ffffff'],
      params: { bandWidth: 0.52, sweepSpeed: 1.85, haze: 1.2, ledges: 6, tilt: 0.34, flare: 1.0, roughness: 0.9, wallWidth: 1.45, height: 3.0 },
      parts: {
        wall: { colors: ['#384457', '#242c3b', '#141a24'] },
        stripe: { blend: 'add', colors: ['#d6ae60', '#fff4cc'] },
      },
      glow: 1.3, speed: 1.15,
    },
    seaweedShade: {
      about: 'A broad dark kelp-green shadow gliding slowly across a wet sunlit coastal rock face, with no flare or haze.',
      colors: ['#6b8c60', '#9ca68f', '#788773', '#23452c'],
      params: { bandWidth: 0.58, sweepSpeed: 1, haze: 0, ledges: 5, tilt: -0.28, flare: 0, roughness: 0.95, wallWidth: 1.5, height: 2.9 },
      parts: { stripe: { blend: 'multiply' }, ledges: { off: true }, haze: { off: true }, glow: { off: true } },
      glow: 0, speed: 0.65, volume: 0.35,
    },
    scanRibbon: {
      about: 'A razor-thin luminous light ribbon sweeping smoothly down a flat neutral wall, with no ledges or dust.',
      colors: ['#aef6ff', '#6c737d', '#5c636d', '#ffffff'],
      params: { bandWidth: 0.12, sweepSpeed: 1, haze: 0, ledges: 3, tilt: 0, flare: 0, roughness: 0, wallWidth: 1.35, height: 3.5 },
      parts: {
        wall: { colors: ['#6c737d', '#636a74', '#747b86'] },
        stripe: { blend: 'add', colors: ['#8ef2ff', '#ffffff'] },
        ledges: { off: true },
        haze: { off: true },
      },
      glow: 1.1, speed: 1.15,
    },
    darkEarthBand: {
      about: 'A broad dark-loam earth band shifting steadily across dry furrowed brown soil, with no flare or glow.',
      colors: ['#3b2414', '#9e7b56', '#7d5d3b', '#1c0f08'],
      params: { bandWidth: 0.52, sweepSpeed: 1, haze: 0, ledges: 7, tilt: 0.04, flare: 0, roughness: 0.45, wallWidth: 1.6, height: 2.7 },
      parts: {
        wall: { colors: ['#a6845e', '#876745', '#b89872'] },
        stripe: { blend: 'multiply', colors: ['#3d2718', '#1f1209'] },
        ledges: { off: true },
        haze: { off: true },
        glow: { off: true },
      },
      glow: 0, speed: 0.75, volume: 0.4,
    },
    racingStripes: {
      about: 'Bright parallel light stripes racing rapidly along a dark smooth lined wall as passing light flares each row.',
      colors: ['#ffe899', '#1e2433', '#141824', '#ffffff'],
      params: { bandWidth: 0.18, sweepSpeed: 1, haze: 0, ledges: 8, tilt: 0.05, flare: 1.5, roughness: 0, wallWidth: 1.55, height: 3.2 },
      parts: {
        wall: { colors: ['#1e2433', '#141824', '#293145'] },
        stripe: { blend: 'add', colors: ['#ffd873', '#fff7d6'] },
        ledges: { blend: 'add', colors: ['#9ef2ff', '#ffffff'] },
        haze: { off: true },
      },
      glow: 1.3, speed: 2.3,
    },
    wovenSunset: {
      about: 'A honey stripe shifts across level bands of rust and ochre like sunlight on a striped rug.',
      colors: ['#e49144', '#a13d26', '#e5a348', '#ffcf82'],
      params: { wallWidth: 1.55, height: 2.7, ledges: 8, roughness: 0, tilt: 0, bandWidth: 0.32, sweepSpeed: 1, haze: 0, flare: 0 },
      parts: {
        wall: { colors: ['#a23b24', '#e5a348', '#732732'] },
        stripe: { colors: ['#c4562d', '#f6b659'] },
        ledges: { off: true },
        glow: { off: true },
      },
      glow: 0, speed: 0.7,
    },
    rockLightSpots: {
      about: 'Golden pinpoints of light drift over a dark, craggy rock face.',
      colors: ['#edac54', '#453d39', '#796554', '#fffad7'],
      params: { roughness: 1, ledges: 6, wallWidth: 0.95, height: 2.8, haze: 0.65, flare: 0, sweepSpeed: 1 },
      parts: {
        wall: { colors: ['#211b1b', '#473c35', '#73604e'] },
        stripe: { off: true }, ledges: { off: true }, glow: { off: true },
        haze: { size: 2, blend: 'add' },
      },
      speed: 0.85, glow: 1.15, density: 1.6,
    },
    crimsonBreath: {
      about: 'A deep crimson stripe swells and fades as it slides slowly down broken slate.',
      colors: ['#7a0018', '#30212c', '#543342', '#bb0928'],
      params: { bandWidth: 0.55, sweepSpeed: 1, tilt: -0.16, roughness: 0.9, ledges: 5, flare: 0.3, haze: 0 },
      parts: {
        wall: { colors: ['#281e29', '#48313b', '#71505a'] },
        ledges: { colors: ['#8c0926', '#ff3651'] },
      },
      glow: 0.75, speed: 0.55,
    },
  },
  build(fx) {
    const N = Math.round(fx.p.ledges);
    const H = fx.p.height;
    const hh = H / 2;
    const hw = 1.4 * fx.p.wallWidth;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const speed = fx.p.sweepSpeed;
    const frac = 1 / speed;
    const tilt = fx.p.tilt;
    const bw = fx.p.bandWidth;
    const breathe = pulse(1);

    const quad = { pos: [0, hh] as [number, number], size: [hw + 0.1, hh + 0.2] as [number, number] };
    const wall = { hw, hh, n: N, rough: fx.p.roughness, sx: hw + 0.1, sy: hh + 0.2, cy: hh };
    const rim = (e: number): number => 1 - ease.in(Math.min(1, e / 0.85));

    // Where the stripe is, and how wide, over one period: it slides from above the rim to below the foot, grows into
    // being, narrows as it goes and shrinks to nothing as it drops out of sight; then it rests until the next pass.
    const progress = (u: number): number => clamp(u / frac);
    const stripeY = (u: number): number => {
      const s = progress(u);
      const eased = 0.85 * s + 0.15 * ease.smooth(s);
      return (H + 0.4) + (-0.5 - (H + 0.4)) * eased;
    };
    const stripeW = (u: number): number => {
      const s = progress(u);
      if (u >= frac) return 0;
      const grow = clamp(s / 0.1);
      const narrow = 1 - 0.75 * ease.in(clamp((s - 0.3) / 0.7));
      const drop = 1 - ease.in(clamp((s - 0.82) / 0.18));
      return bw * ease.outCubic(grow) * narrow * drop;
    };

    // The rock: strata between ledges, standing all the time.
    fx.shape(canyonWall, {
      name: 'wall', ...quad, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: wall, close: { size: rim },
    });

    // The stripe of sun, lying on the rock.
    fx.shape(sunBand, {
      name: 'stripe', ...quad, color: 'primary', color2: 'core', glow: 0.5, alpha: soft ? 0.92 : 1,
      p: { ...wall, y: stripeY, w: stripeW, tilt }, close: { size: rim },
    });

    // Each ledge flares bright as the stripe passes over it.
    fx.shape(ledgeFlares, {
      name: 'ledges', ...quad, color: 'primary', color2: 'core', glow: 0.9,
      p: { ...wall, y: stripeY, w: stripeW, tilt, strength: fx.p.flare }, close: { size: rim },
    });

    // Haze: light scattered about the stripe (soft styles), and dust drifting through the light.
    if (soft && fx.p.haze > 0) {
      fx.shape(glow, {
        name: 'haze', size: [hw + 0.1, 0.7], color: 'primary', color2: 'core', glow: 1,
        pos: (u) => [0, Math.min(H - 0.3, Math.max(0.3, stripeY(u)))],
        alpha: (u) => 0.28 * Math.min(1, fx.p.haze) * Math.min(1, stripeW(u) / 0.1) * (stripeY(u) > H || stripeY(u) < 0 ? 0.3 : 1), p: { power: 1.5 }, close: { size: rim },
      });
    }
    fx.sprites({
      name: 'haze', sprite: 'mote', rate: fx.p.haze * 7 * fx.intensity, life: [1, 1.5],
      from: { shape: 'box', w: 2 * hw * 0.9, h: H * 0.85, at: [0, hh] }, dir: Math.PI / 2, spread: 3, speed: [0.05, 0.25], drag: 0.5, gravity: -0.05,
      size: [0.03, 0.07], sizeOver: flat ? keys([0, 1], [0.7, 0.8], [1, 0]) : bump(0.4), color: ['core', 'primary'], glow: 0.7,
      alphaOver: flat ? undefined : keys([0, 0], [0.2, 0.7], [1, 0]), close: { size: keys([0, 1], [0.35, 0]) },
    });

    fx.light({
      name: 'glow', pos: [0, hh], color: 'primary', radius: hw + 2,
      intensity: (u) => 0.25 + 0.35 * clamp(stripeW(u) / bw) + 0.05 * breathe(u),
    });
    fx.sound('sweep', { volume: 0.25, pitch: 0.8 });
  },
});
