import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { blizzardHaze } from '../../shapes/blizzard.ts';

type Params = 'density' | 'wind' | 'gust' | 'haze' | 'eddies' | 'area' | 'height' | 'flakeSize';

// Three seconds: matches the 3 s blizzard gust cycle and is a whole number of drawings at both 12 fps and 15 fps.
const PERIOD = 3;
const RELEASE = 0.9;
const DRAG = 3.2;
const BASE_AREA = 10;
const BASE_TOP = 3.5;
// Keeps even a full-screen 24-unit blizzard at max density comfortably within the particle budget.
const MOST = 960;
// In stepped pixel themes, bright blocks jumping to fresh spots at 12 fps flicker unless dimmed slightly (as weather.rain does).
const STEPPED_DIM = 0.66;

/** Smooth periodic gust envelope over one 3 s cycle: 0 at both ends (seamless loop), peaking as the curtain rolls across. */
const gustWave = (u: number): number => {
  const s = Math.sin(Math.PI * clamp01((u - 0.08) / 0.76));
  return u > 0.08 && u < 0.84 ? s * s : 0;
};

/** Build both the full howling storm and the calm reduced-motion version from one place. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { density, wind, gust, haze, eddies, area, height, flakeSize } = fx.p;
  const half = area / 2;
  const top = Math.max(height / 2, area * (9 / 32));
  const paceX = half / (BASE_AREA / 2);
  const paceY = top / BASE_TOP;
  const flat = fx.look.solid > 0;
  const coarse = fx.look.theme.pixel > 0;
  const stepped = coarse && fx.look.theme.fps > 0;
  const soft = fx.look.edge > 0.2;
  // Over a light backdrop, soft themes paint core/primary as dark ink; temper soft opacity slightly so dense streaks never strobe.
  const lightSoft = soft && fx.look.backdrop === 'light' ? 0.72 : 1;

  // Almost sideways along +x, pitched slightly downward; stronger wind drives streaks flatter and faster.
  const windNorm = wind * (calm ? 0.55 : 1);
  const slant = Math.atan2(-0.32, windNorm);
  const cosD = Math.cos(slant);
  const sinD = Math.sin(slant);
  const speedBase = (7.2 + 3.2 * windNorm) * (0.55 + 0.45 * paceX);
  const farSpeed = speedBase * (calm ? 0.85 : 0.7);
  const nearSpeed = speedBase * (calm ? 0.85 : 1.08);

  // Real physical gravity maintains terminal slant velocity; Styling.gravity = 0 removes the pull so flakes glide & slow.
  const farGrav: readonly [number, number] = [cosD * farSpeed * DRAG, sinD * farSpeed * DRAG];
  const nearGrav: readonly [number, number] = [cosD * nearSpeed * DRAG, sinD * nearSpeed * DRAG];
  const gustSpeed = speedBase * (calm ? 0.75 : 1.18);
  const gustGrav: readonly [number, number] = [cosD * gustSpeed * DRAG, sinD * gustSpeed * DRAG];

  // Budget scaling so huge areas / max density / intensity 3 stay smooth and inside particle limits.
  // Reduced motion already halves particle density in the core; do not thin a second time here.
  const areaScale = (area / BASE_AREA) * (0.5 + 0.5 * paceY);
  const rawFar = 84 * areaScale;
  const rawNear = 110 * areaScale;
  const rawFlakes = 50 * areaScale;
  const rawGust = gust > 0 ? (calm ? 36 : 112) * Math.min(1.6, 0.55 + 0.45 * gust) * (0.6 + 0.4 * areaScale) : 0;
  const rawEddy = eddies > 0 ? 40 * eddies * (0.5 + 0.5 * paceX) : 0;
  const totalWanted = (rawFar + rawNear + rawFlakes + rawGust + rawEddy) * density * fx.intensity;
  const cap = MOST * Math.max(1, fx.intensity * 0.65);
  const k = density * fx.intensity * Math.min(1, cap / Math.max(1e-6, totalWanted));
  // Soften dense/thick storms slightly so overlapping bright streaks never strobe past WCAG flash limits.
  const faint = Math.min(1, Math.sqrt(1.5 / (Math.max(0.5, k) * Math.max(1, flakeSize))));

  // Soft clipping to the declared storm box [-half, +half] x [-top, +top].
  // Uses the storm's slant direction (never p.rot) so swapping themed sprites to any mark or Picture clips identically.
  // On flat themes (toon/pixel), clip by shrinking size cleanly instead of lowering alpha so there are zero ghosts or checkers.
  const edgeX = Math.min(1.4, half * 0.32);
  const edgeY = Math.min(1.05, top * 0.3);
  const absCos = Math.abs(cosD);
  const absSin = Math.abs(sinD);
  const clip = (p: Particle): void => {
    if (stepped) {
      p.rgb[0] *= STEPPED_DIM; p.rgb[1] *= STEPPED_DIM; p.rgb[2] *= STEPPED_DIM;
    }
    const reach = p.size * Math.min(10, p.aspect) * 0.75;
    const fxIn = ease.smooth(clamp01((half - Math.abs(p.x) - reach * absCos * 0.45) / edgeX));
    const fyIn = ease.smooth(clamp01((top - Math.abs(p.y) - reach * absSin * 0.45) / edgeY));
    const m = fxIn * fyIn;
    if (flat) {
      if (m < 0.08) {
        p.size = 0;
        p.alpha = 0;
      } else {
        p.size *= 0.35 + 0.65 * m;
      }
    } else {
      p.alpha *= m;
    }
  };

  // On stop: gusts calm first, then snow thins smoothly to zero before the 0.9 s release ends.
  const snowClose = flat
    ? { size: keys([0, 1], [0.42, 0.65], [0.74, 0]) }
    : { alpha: keys([0, 1], [0.55, 0.28], [0.9, 0]) };
  const gustClose = flat
    ? { size: keys([0, 1], [0.32, 0]) }
    : { alpha: keys([0, 1], [0.42, 0]) };

  const wide = (1 + 0.22 * fx.look.edge) * flakeSize * (calm ? 1.15 : 1);
  const P = (flakeSize / Math.sqrt(fx.look.chunk)) * (0.78 + 0.22 * Math.min(1.5, paceX));
  // Spawn slightly upwind of the left and top edges so streaks enter already at full storm speed.
  const spawnX = -half - 0.55;
  const spawnTopOffset = Math.min(top * 0.72, Math.abs(sinD / Math.max(0.25, cosD)) * half * 0.45);
  const entryLine = { shape: 'line' as const, from: [spawnX, -top * 0.9 + spawnTopOffset] as const, to: [spawnX, top + spawnTopOffset * 0.5] as const };
  const stormBox = { shape: 'box' as const, w: area * 1.1, h: top * 2.1, at: [-half * 0.3, top * 0.14] as const };

  // ---- 1. Screen-wide breathing haze: thickens smoothly as each gust rolls across the view.
  if (haze > 0) {
    const hScale = Math.min(1.8, haze);
    fx.post(blizzardHaze, {
      name: 'haze', color: 'core', color2: 'secondary', color3: 'accent',
      alpha: calm
        ? () => Math.min(0.22, 0.12 * hScale)
        : (u) => Math.min(0.28, (0.06 + 0.15 * gustWave(u) * Math.min(1.4, 0.45 + 0.55 * gust)) * hScale * lightSoft),
      p: {
        gust: calm ? 0.3 : (u) => gustWave(u) * Math.min(1.5, 0.4 + 0.6 * gust),
        sweep: calm ? 0 : (u) => -1.55 + 3.1 * clamp01((u - 0.06) / 0.8),
        tilt: clamp01(0.42 / Math.max(0.5, windNorm)),
        calm: calm ? 1 : 0,
      },
      close: { alpha: keys([0, 1], [0.8, 0]) },
    });
  }

  // ---- 2. Far driving snow layer: dense background snow streaks tinted with secondary for cold atmospheric depth.
  fx.sprites({
    name: 'farSnow', sprite: 'streak', rate: rawFar * k, life: 1.0, from: stormBox,
    dir: slant, spread: 0.14, speed: [farSpeed * 0.85, farSpeed * 1.12], drag: DRAG, gravity: farGrav,
    size: [0.042 * wide, 0.064 * wide], aspect: [4.8 * (0.72 + 0.2 * windNorm), 8.2 * (0.72 + 0.2 * windNorm)],
    rot: 'velocity', color: ['secondary', 'secondary', 'primary'],
    alpha: flat ? 1 : 0.58 * faint * lightSoft,
    alphaOver: flat ? keys([0, 1], [0.85, 1], [1, 0]) : keys([0, 0], [0.1, 1], [0.86, 1], [1, 0]),
    glow: soft ? 0.48 : 0, each: clip, close: snowClose,
  });

  // ---- 3. Near driving snow streaks and fluttering flakes: fast sideways streaks across the foreground.
  fx.sprites({
    name: 'streaks', sprite: 'streak', rate: rawNear * k, life: 0.75, from: stormBox,
    dir: slant, spread: 0.1, speed: [nearSpeed * 0.88, nearSpeed * 1.16], drag: DRAG, gravity: nearGrav,
    size: [0.052 * wide, 0.082 * wide], aspect: [6 * (0.72 + 0.22 * windNorm), 10.2 * (0.72 + 0.22 * windNorm)],
    rot: 'velocity', color: ['core', 'primary', 'secondary'],
    alpha: flat ? 1 : 0.72 * faint * lightSoft,
    alphaOver: flat ? keys([0, 1], [0.85, 1], [1, 0]) : keys([0, 0], [0.08, 1], [0.86, 1], [1, 0]),
    glow: soft ? 0.6 : 0, each: clip, close: snowClose,
  });
  fx.sprites({
    name: 'streaks', sprite: 'mote', rate: rawFlakes * k, life: 1.0, from: stormBox,
    dir: slant, spread: 0.22, speed: [nearSpeed * 0.65, nearSpeed * 0.95], drag: DRAG, gravity: nearGrav,
    wobble: calm ? undefined : { amp: 0.22, freq: 3.4 },
    size: [0.056 * wide, 0.098 * wide], rot: 0, color: ['core', 'accent', 'primary'],
    alpha: flat ? 1 : 0.74 * faint * lightSoft,
    alphaOver: flat ? keys([0, 1], [0.86, 1], [1, 0]) : keys([0, 0], [0.1, 1], [0.84, 1], [1, 0]),
    glow: soft ? 0.58 : 0, each: clip, close: snowClose,
  });

  // ---- 4. Rolling whiteout gust curtain: every 3 s a thick pale wall of snow surges from -x across the view,
  // cutting visibility and thinning back out cleanly before the period boundary (zero loop seam).
  if (gust > 0) {
    const gScale = Math.min(1.8, 0.55 + 0.45 * gust);
    if (calm) {
      // Reduced motion: a gentle, steady drift of pale snow clouds instead of a sudden surging curtain.
      fx.sprites({
        name: 'gust', sprite: 'puff', rate: rawGust * 0.65 * k, life: 1.5, from: stormBox,
        dir: slant, spread: 0.16, speed: [gustSpeed * 0.72, gustSpeed * 0.95], drag: DRAG, gravity: gustGrav,
        size: flat ? [0.2 * P, 0.34 * P] : [0.62 * P, 0.96 * P], aspect: [2.0, 3.0], rot: 'velocity',
        sizeOver: flat ? keys([0, 0.35], [0.2, 1], [0.78, 0.9], [1, 0]) : keys([0, 0.5], [0.3, 1.15], [1, 0.8]),
        color: ['core', 'secondary', 'primary'],
        alpha: flat ? 1 : 0.22 * Math.min(1.5, gust) * lightSoft,
        alphaOver: flat ? keys([0, 1], [0.86, 1], [1, 0]) : keys([0, 0], [0.2, 1], [0.75, 0.8], [1, 0]),
        glow: soft ? 0.4 : 0, each: clip, close: gustClose,
      });
    } else {
      // Wind-sheared pale snow-curtain sheets rolling across the view (0.22 s .. 2.38 s, gone well before 3.0 s).
      fx.sprites({
        name: 'gust', at: 0.22, dur: PERIOD, sprite: 'puff', count: Math.round(52 * gScale * (0.6 + 0.4 * areaScale) * k / Math.max(0.25, density)),
        emit: 1.05, life: [0.85, 1.12], from: entryLine,
        dir: slant, spread: 0.14, speed: [gustSpeed * 0.9, gustSpeed * 1.15], drag: DRAG, gravity: gustGrav,
        wobble: { amp: 0.22, freq: 2.0 },
        size: stepped ? [0.11 * P, 0.19 * P] : flat ? [0.16 * P, 0.28 * P] : [0.82 * P, 1.38 * P],
        aspect: flat ? [2.6, 4.0] : [2.4, 3.6],
        sizeOver: flat ? keys([0, 0.3], [0.16, 1], [0.76, 1.05], [1, 0]) : keys([0, 0.55], [0.25, 1.18], [0.8, 1.3], [1, 0.9]),
        rot: 'velocity', color: ['core', 'core', 'secondary'],
        alpha: flat ? 1 : Math.min(0.24, 0.16 * gScale) * faint * lightSoft,
        alphaOver: flat ? keys([0, 1], [0.86, 1], [1, 0]) : keys([0, 0], [0.18, 1], [0.72, 0.85], [1, 0]),
        glow: soft ? 0.32 : 0, each: clip, close: gustClose,
      });
      // Hyper-dense gust streak surge riding inside the rolling curtain.
      fx.sprites({
        name: 'gust', at: 0.25, dur: PERIOD, sprite: 'streak', count: Math.round(92 * gScale * (0.6 + 0.4 * areaScale) * k / Math.max(0.25, density)),
        emit: 1.0, life: [0.75, 1.0], from: entryLine,
        dir: slant, spread: 0.08, speed: [gustSpeed * 0.95, gustSpeed * 1.2], drag: DRAG, gravity: gustGrav,
        size: [0.056 * wide, 0.088 * wide], aspect: [7 * (0.75 + 0.22 * windNorm), 11.5 * (0.75 + 0.22 * windNorm)],
        rot: 'velocity', color: ['core', 'accent', 'secondary'],
        alpha: flat ? 1 : 0.64 * faint * lightSoft,
        alphaOver: flat ? keys([0, 1], [0.86, 1], [1, 0]) : keys([0, 0], [0.1, 1], [0.82, 0.9], [1, 0]),
        glow: soft ? 0.55 : 0, each: clip, close: gustClose,
      });
    }
  }

  // ---- 5. Floor snow eddies: small tumbling swirls of powder curling low along the ground.
  if (eddies > 0) {
    const floorBox = { shape: 'box' as const, w: area * 0.88, h: 0.5, at: [-half * 0.12, -top + 0.46] as const };
    const eddySpeed = (3.0 + 1.8 * windNorm) * (0.6 + 0.4 * paceX);
    const eddyGrav: readonly [number, number] = [eddySpeed * DRAG * 0.42, -0.45];
    fx.sprites({
      name: 'eddies', sprite: 'puff', rate: rawEddy * 0.68 * k, life: [0.75, 1.0], from: floorBox,
      dir: 0.18, spread: 0.45, speed: [eddySpeed * 0.72, eddySpeed * 1.15], drag: DRAG * 0.6, gravity: eddyGrav,
      wobble: calm ? undefined : { amp: 0.3, freq: 3.8 },
      size: coarse ? [0.12 * P, 0.2 * P] : [0.22 * P, 0.38 * P], aspect: flat ? [1.5, 2.2] : [1.2, 1.7],
      sizeOver: flat ? keys([0, 0.3], [0.22, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.35], [0.25, 1.18], [1, 0.6]),
      rot: [0, TAU], spin: calm ? 0 : [-4.5, 4.5],
      color: ['core', 'secondary', 'accent'],
      alpha: flat ? 1 : 0.56 * faint * lightSoft,
      alphaOver: flat ? keys([0, 1], [0.84, 1], [1, 0]) : keys([0, 0], [0.16, 1], [0.7, 0.75], [1, 0]),
      glow: soft ? 0.42 : 0, each: clip, close: snowClose,
    });
    fx.sprites({
      name: 'eddies', sprite: 'mote', rate: rawEddy * 0.6 * k, life: [0.55, 0.75], from: floorBox,
      dir: 0.26, spread: 0.58, speed: [eddySpeed * 0.85, eddySpeed * 1.3], drag: DRAG * 0.5, gravity: [eddyGrav[0], -1.2],
      wobble: calm ? undefined : { amp: 0.22, freq: 4.4 },
      size: [0.052 * wide, 0.086 * wide], rot: 0,
      sizeOver: flat ? keys([0, 0.4], [0.2, 1], [0.8, 0.7], [1, 0]) : keys([0, 0.4], [0.18, 1], [1, 0.2]),
      color: ['core', 'accent', 'secondary'],
      alpha: flat ? 1 : 0.82 * faint * lightSoft,
      alphaOver: flat ? keys([0, 1], [0.84, 1], [1, 0]) : keys([0, 0], [0.12, 1], [0.75, 0.8], [1, 0]),
      glow: soft ? 0.6 : 0, each: clip, close: snowClose,
    });
  }

  // Howling storm wind + hissing snow crystals; gusts calm on stop.
  fx.sound('whoosh', { loop: true, volume: Math.min(1, 0.45 + 0.16 * wind), pitch: 0.62 });
  fx.sound('rain', { loop: true, volume: Math.min(0.65, 0.22 + 0.12 * density), pitch: 1.48 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 0.48 });
}

export default defineEffect({
  id: 'weather.blizzard',
  title: 'Blizzard',
  category: 'weather',
  kind: 'motes',
  objects: [],
  use: 'A howling sideways snowstorm with rolling whiteout gusts, breathing mist and swirling floor eddies. Place at the centre of the scene and stop it when the storm clears.',
  find: {
    en: ['blizzard', 'snowstorm', 'whiteout', 'winter storm', 'driving snow', 'arctic wind', 'gale snow', 'ice storm'],
    zh: ['暴风雪', '风雪', '白化天气', '雪暴', '寒风大雪', '极端雪天'],
  },
  events: ['weather.snow', 'weather.storm'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  extent: 5.5,
  extentMax: 12.8,
  elemental: true,
  source: 'snow/whiteout-curtain',
  params: {
    density: { default: 1, min: 0.5, max: 2.5, about: 'Overall heaviness of the snowfall: 0.5 is a light squall, 1 a fierce blizzard, 2.5 a blinding storm.' },
    wind: { default: 1.6, min: 0.6, max: 3, about: 'Sideways gale strength along +x: 0.6 is steep wind-blown snow, 3 drives streaks nearly horizontal.' },
    gust: { default: 1, min: 0, max: 2.2, about: 'Strength of the rolling whiteout curtain that surges across the view every 3 s; 0 for none.' },
    haze: { default: 1, min: 0, max: 2.2, about: 'Thickness of the breathing screen-wide snow mist that cuts visibility during gusts; 0 for none.' },
    eddies: { default: 1, min: 0, max: 2.5, about: 'Amount of swirling snow eddying low along the floor; 0 for none.' },
    area: { default: 10, min: 6, max: 24, about: 'Width of the storm in units; 24 spans a full 16:9 game view.' },
    height: { default: 7, min: 4, max: 13.5, about: 'Height of the storm from sky to floor in units; wider areas keep at least a 9:16 proportion.' },
    flakeSize: { default: 1, min: 0.7, max: 1.8, about: 'Size and thickness of the driving snow streaks, flakes and gust billows.' },
  },
  variants: {
    whiteout: {
      about: 'A blinding polar whiteout: surging curtains of snow and thick pale haze that swallow the scene.',
      colors: ['#eef8ff', '#a8cce8', '#ffffff'],
      params: { density: 2.2, wind: 2.4, gust: 2.0, haze: 1.9, flakeSize: 1.25 },
    },
    squall: {
      about: 'A brisk mountain snow squall: sharp slanted snow streaks and lively floor eddies with no rolling curtain or screen haze.',
      params: { density: 1.15, wind: 1.0, gust: 0, haze: 0, eddies: 1.6, flakeSize: 1.28 },
    },
    frostbite: {
      about: 'An arcane glacial tempest: piercing icy cyan-blue snow shards driving hard with glowing frost mist.',
      colors: ['#6ee7ff', '#2b6cff', '#d9faff'],
      shapes: { spark: 'diamond', mote: 'diamond' },
      params: { density: 1.5, wind: 2.6, gust: 1.4, flakeSize: 1.15 },
    },
    ashstorm: {
      about: 'A volcanic ash blizzard: ember-lit grey cinder streaks and smoky gusts sweeping over a scorched wasteland.',
      colors: ['#c8b8ad', '#6b5e58', '#ff8235'],
      params: { density: 1.4, wind: 1.9, gust: 1.5, haze: 1.2, eddies: 1.8 },
      speed: 0.85,
    },
    fullScreen: {
      about: 'A full-viewport blizzard spanning a 24 by 13.5 unit screen, centred on the camera.',
      params: { area: 24, height: 13.5, density: 1.3, gust: 1.3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
