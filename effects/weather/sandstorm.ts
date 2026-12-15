import { clamp01, defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { sandHaze } from '../../shapes/sandstorm.ts';

type Params = 'density' | 'windSpeed' | 'haze' | 'area' | 'height' | 'curtains' | 'debris' | 'gritLength';

// Three seconds: matches the brief, divides cleanly by every particle life (1.5, 1, 0.75, 0.6, 0.5 s), and is a whole
// number of frames in every stepped theme (45 at 15 fps toon, 36 at 12 fps pixel).
const PERIOD = 3;
// Seconds the storm takes to settle after stop().
const RELEASE = 0.8;
// Particle budget safety cap so the widest storm at intensity 3 stays comfortably inside the library budget.
const MOST = 1100;
// Base horizontal drag on driving grit so streaks maintain a steady terminal speed across the view.
const DRAG = 2.6;

/** Shared builder for full and reduced-motion versions; `calm` removes parallax depth and slows the wind swell. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { density, windSpeed, haze, area, height, curtains, debris, gritLength } = fx.p;
  const half = area / 2;
  const top = height / 2;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;

  // Pixel marks snap up to whole blocks. Leave space between the streaks and shade
  // the jumping grains under a veil of dust, with darker layers in the distance.
  const nearRate = pixel ? 1.8 : calm ? 9 : 18;
  const grainRate = pixel ? 2.5 : calm ? 6 : 14;
  const dustRate = pixel ? 0.45 : calm ? 1.6 : 3.2;
  const debrisRate = pixel ? 0.75 : calm ? 1 : 2.2;
  const shade = (p: Particle, light: number): void => {
    if (!pixel) return;
    p.rgb[0] *= light; p.rgb[1] *= light; p.rgb[2] *= light;
  };

  // Horizontal speeds scale gently with width so sand crosses the whole area cleanly.
  const farSpeed = (calm ? 6 : 9.5) * windSpeed;
  const nearSpeed = (calm ? 9 : 15) * windSpeed;
  const dustSpeed = (calm ? 3.5 : 5.8) * windSpeed;

  // Spawn widths include downwind travel so the storm stays uniform from left edge to right edge at every moment.
  const farTravel = farSpeed * 1.0;
  const nearTravel = nearSpeed * 0.6;
  const grainTravel = nearSpeed * 0.7 * 0.75;
  const dustTravel = dustSpeed * 1.5;

  // Compute total in-air particle count and cap gracefully so max params and intensity 3 stay within budget.
  const hScale = height / 9;
  const estFar = !pixel && !calm ? 10 * (area + farTravel) * hScale * 1.0 : 0;
  const estNear = nearRate * (area + nearTravel) * hScale * 0.6;
  const estGrains = grainRate * (area + grainTravel) * hScale * 0.75;
  const estDust = curtains > 0 ? dustRate * (area + dustTravel) * 1.5 * curtains : 0;
  const estDebris = debris > 0 ? debrisRate * area * 0.5 * debris : 0;
  const inAir = (estFar + estNear + estGrains + estDust + estDebris) * density * fx.intensity;
  const cap = fx.intensity > 1 ? MOST * Math.min(2, fx.intensity) : MOST;
  // A long snapped streak sweeps out a broad, high-contrast bar at each step.
  // Use a sparser foreground as streaks grow, carrying dense storms in the slower haze.
  const drive = density * fx.intensity;
  const pixelDrive = 1.4 * drive / (0.5 + drive) / Math.sqrt(Math.max(1, windSpeed) * Math.max(1, gritLength));
  const k = (pixel ? pixelDrive : drive) * Math.min(1, cap / Math.max(1e-6, inAir));
  const faint = Math.min(1, Math.sqrt(1.6 / Math.max(0.5, k)));

  // Soft edge feather (soft themes) or organic size taper (flat themes, keeping alpha solid so flat-fades stays 0%).
  const side = Math.min(1.5, half * 0.3);
  const vEdge = Math.min(1.2, top * 0.28);
  const clipSand = (maxLenFactor: number) => (p: Particle): void => {
    shade(p, 0.7 + 0.12 * p.r[1]);
    const len = p.size * p.aspect * maxLenFactor;
    const pad = side * (0.65 + 0.7 * p.r[2]);
    const ex = ease.smooth(clamp01((half - (Math.abs(p.x) + len * 0.75)) / pad));
    const ey = ease.smooth(clamp01((top - Math.abs(p.y)) / vEdge));
    const mask = ex * ey;
    if (flat) {
      if (mask < 0.14) {
        p.size = 0;
        p.alpha = 0;
      } else {
        p.size *= 0.35 + 0.65 * mask;
      }
    } else {
      p.alpha *= mask;
    }
  };

  // Shrink cleanly over the first 42% of the release in flat themes; fade gently in soft themes.
  const closeStreaks = flat ? { size: keys([0, 1], [0.42, 0]) } : { alpha: keys([0, 1], [0.4, 0.7], [1, 0]) };
  const closeDust = flat ? { size: keys([0, 1], [0.42, 0]) } : { size: keys([0, 1], [0.5, 0.85], [1, 0.45]), alpha: fall(0, ease.out) };

  // ---- 1. Rolling dusty haze across the view (fx.post fades smoothly in every theme).
  if (haze > 0) {
    fx.post(sandHaze, {
      name: 'haze', color: 'gold', color2: 'secondary', color3: 'accent',
      alpha: (u) => {
        const swell = calm ? 1 : 0.85 + 0.15 * Math.sin(u * TAU);
        return clamp01((soft ? 0.33 : pixel ? 0.28 + 0.14 * drive / (1 + drive) : 0.27) * haze * swell);
      },
      p: { strength: Math.min(1, 0.8 + 0.16 * density), swell: calm ? 0.2 : 0.66 },
      close: { alpha: fall(0, ease.out) },
    });
  }

  // ---- 2. Deep background horizontal grit streaks (omitted in pixel and reduced motion to keep them clean).
  if (!pixel && !calm) {
    fx.sprites({
      name: 'farGrit', sprite: 'streak', rate: 10 * (area + farTravel) * hScale * k, life: 1,
      from: { shape: 'box', w: area + farTravel, h: height * 0.96, at: [-farTravel * 0.5, 0.15] },
      dir: -0.05, spread: 0.05, speed: [farSpeed * 0.85, farSpeed * 1.15],
      drag: DRAG, gravity: [farSpeed * DRAG, -1.2],
      size: [0.045, 0.068], aspect: [8 * gritLength, 13 * gritLength], rot: 'velocity',
      color: ['secondary', 'gold', 'secondary'],
      alpha: flat ? 1 : 0.5 * faint, alphaOver: 1, glow: soft ? 0.28 : 0,
      each: clipSand(0.85), close: closeStreaks,
    });
  }

  // ---- 3. Low rolling curtains of dust sweeping across the floor every 3 s.
  if (curtains > 0) {
    fx.sprites({
      name: 'curtains', sprite: 'puff', rate: dustRate * (area + dustTravel) * k * curtains, life: 1.5,
      from: { shape: 'box', w: area + dustTravel, h: height * 0.28, at: [-dustTravel * 0.5, -top + height * 0.17] },
      dir: 0.03, spread: 0.07, speed: [dustSpeed * 0.8, dustSpeed * 1.2],
      drag: 1.8, gravity: [dustSpeed * 1.75, -0.35],
      size: soft ? [1.05, 1.85] : pixel ? [0.22, 0.36] : [0.34, 0.58],
      sizeOver: keys([0, 0.25], [0.16, 1], [0.8, 0.92], [1, 0]),
      aspect: soft ? [2.2, 3.4] : pixel ? [2.0, 2.8] : [2.1, 3.2], rot: 0,
      color: pixel ? ['secondary', 'secondary', 'gold'] : ['secondary', 'gold', 'secondary'],
      alpha: flat ? 1 : 0.24 * faint, alphaOver: 1, glow: soft ? 0.12 : 0,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.7 },
      each: (p: Particle) => {
        shade(p, 0.6);
        // Group low puffs into rolling curtains passing along +x in waves.
        const wave = calm ? 1 : 0.45 + 0.55 * Math.cos((p.x / Math.max(4.5, area * 0.5) + p.r[0] * 0.35) * TAU);
        p.size *= 0.6 + 0.4 * wave;
        const pad = side * (0.8 + 0.6 * p.r[2]);
        const ex = ease.smooth(clamp01((half - Math.abs(p.x) - p.size * 0.6) / pad));
        const ey = ease.smooth(clamp01((top - Math.abs(p.y)) / (vEdge * 0.7)));
        const mask = ex * ey;
        if (flat) {
          if (mask < 0.16) {
            p.size = 0;
            p.alpha = 0;
          } else {
            p.size *= 0.3 + 0.7 * mask;
          }
        } else {
          p.alpha *= mask * (0.55 + 0.45 * wave);
        }
      },
      close: closeDust,
    });
  }

  // ---- 4. Fast foreground horizontal grit streaks racing along +x.
  fx.sprites({
    name: 'grit', sprite: 'streak', rate: nearRate * (area + nearTravel) * hScale * k, life: 0.6,
    from: { shape: 'box', w: area + nearTravel, h: height * 0.94, at: [-nearTravel * 0.5, 0] },
    dir: -0.05, spread: 0.055, speed: [nearSpeed * 0.85, nearSpeed * 1.15],
    drag: DRAG, gravity: [nearSpeed * DRAG, -1.6],
    size: pixel ? [0.056, 0.078] : [0.052, 0.082],
    aspect: [9 * gritLength, 15.5 * gritLength], rot: 'velocity',
    color: pixel ? ['secondary', 'gold', 'secondary'] : ['gold', 'gold', 'secondary'],
    alpha: flat ? 1 : 0.76 * faint, alphaOver: 1, glow: soft ? 0.35 : 0,
    each: clipSand(0.85),
    close: closeStreaks,
  });

  // ---- 5. Fine airborne swirling sand grains for dry gritty texture.
  fx.sprites({
    name: 'grains', sprite: 'mote', rate: grainRate * (area + grainTravel) * hScale * k, life: 0.75,
    from: { shape: 'box', w: area + grainTravel, h: height * 0.9, at: [-grainTravel * 0.5, 0] },
    dir: -0.04, spread: 0.14, speed: [nearSpeed * 0.58, nearSpeed * 0.86],
    drag: DRAG, gravity: [nearSpeed * 0.7 * DRAG, -1.8],
    size: pixel ? [0.05, 0.075] : [0.05, 0.088],
    sizeOver: keys([0, 0.3], [0.15, 1], [0.8, 0.85], [1, 0]),
    color: ['accent', 'gold', 'secondary'],
    alpha: flat ? 1 : 0.78 * faint, alphaOver: 1, glow: soft ? 0.3 : 0,
    wobble: calm ? undefined : { amp: 0.18, freq: 4.5 },
    each: clipSand(0.25), close: closeStreaks,
  });

  // ---- 6. Bigger tumbling pebbles and scraps skipping along the floor under real gravity.
  if (debris > 0) {
    const hopSpeed = (calm ? 4.5 : 7.8) * windSpeed;
    fx.sprites({
      name: 'debris', sprite: 'shard', rate: debrisRate * area * k * debris, life: [0.35, 0.5],
      from: { shape: 'box', w: area * 0.92, h: 0.35, at: [-area * 0.12, -top + 0.5] },
      dir: 0.36, spread: 0.26, speed: [hopSpeed * 0.75, hopSpeed * 1.2],
      drag: 0.45, gravity: 16,
      size: pixel ? [0.095, 0.14] : [0.105, 0.18],
      sizeOver: keys([0, 0.4], [0.12, 1], [0.8, 0.9], [1, 0]),
      aspect: [1.1, 1.7], rot: [0, TAU], spin: calm ? [-3, 3] : [-11, 11],
      color: ['secondary', 'gold', 'secondary'],
      alpha: flat ? 1 : 0.94, alphaOver: 1, glow: soft ? 0.15 : 0,
      each: (p: Particle) => {
        shade(p, 0.78);
        const ex = ease.smooth(clamp01((half - Math.abs(p.x)) / (side * 0.7)));
        const ey = clamp01((p.y + top + 0.05) / 0.28) * clamp01((top - p.y) / 0.5);
        const mask = ex * ey;
        if (flat) {
          if (mask < 0.15) {
            p.size = 0;
            p.alpha = 0;
          } else {
            p.size *= 0.35 + 0.65 * mask;
          }
        } else {
          p.alpha *= mask;
        }
      },
      close: flat ? { size: keys([0, 1], [0.38, 0]) } : { alpha: fall(0, ease.out) },
    });
  }

  // ---- Timed sounds: howling desert wind, fine scouring grit hiss, and a settling wind sigh on stop().
  fx.sound('whoosh', { loop: true, volume: Math.min(1, 0.42 + 0.3 * density), pitch: 0.62 + 0.24 * windSpeed });
  fx.sound('rain', { loop: true, volume: Math.min(0.55, 0.16 + 0.15 * density), pitch: 1.55 });
  fx.sound('sweep', { when: 'stop', volume: 0.45, pitch: 0.72 });
}

export default defineEffect({
  id: 'weather.sandstorm',
  title: 'Sandstorm',
  category: 'weather',
  use: 'A storm of driven desert sand blowing horizontally along +x over an area or the whole view; play it centred on the scene and stop it when the storm passes.',
  find: {
    en: ['sandstorm', 'dust storm', 'desert wind', 'haboob', 'blowing sand', 'grit', 'desert storm', 'sand wind'],
    zh: ['沙尘暴', '风沙', '沙漠风暴', '扬沙', '沙暴', '尘暴'],
  },
  events: ['weather.storm'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 6.2,
  extentMax: 12.6,
  params: {
    density: { default: 1, min: 0.25, max: 2.5, about: 'How thick the sandstorm blows: 0.25 is light blowing dust, 1 a steady storm, 2.5 a blinding wall of sand.' },
    windSpeed: { default: 1, min: 0.4, max: 2, about: 'How fast grit streaks, dust curtains and debris race along +x; 2 is a howling gale.' },
    haze: { default: 1, min: 0, max: 2, about: 'Thickness of the rolling dusty haze across the view; 0 for none.' },
    area: { default: 12, min: 7, max: 24, about: 'Width of the storm in units; 24 spans a full widescreen view.' },
    height: { default: 9, min: 3, max: 14, about: 'Height of the storm in units, from the floor to its soft upper edge.' },
    curtains: { default: 1, min: 0, max: 2.2, about: 'Strength of the low rolling curtains of dust sweeping near the floor; 0 for none.' },
    debris: { default: 1, min: 0, max: 2.5, about: 'How many tumbling pebbles and wind-blown scraps skip along the floor; 0 for none.' },
    gritLength: { default: 1, min: 0.45, max: 2, about: 'Length of the horizontal grit streaks: 0.45 short specks, 2 long scouring lines.' },
  },
  variants: {
    haboob: {
      about: 'A towering desert wall of sand: dense ochre grit, thick choking haze and massive rolling dust curtains.',
      colors: ['#e8a848', '#8c4e1c', '#ffd98a'],
      params: { density: 2.2, windSpeed: 1.5, haze: 1.7, curtains: 2 },
      volume: 1.25,
    },
    dustDevil: {
      about: 'A brisk, dry desert squall: fast stinging grit and heavy skipping pebbles under a light haze.',
      colors: ['#f0c060', '#a86428', '#ffe7a8'],
      params: { windSpeed: 1.9, debris: 2.4, haze: 0.35, curtains: 0.6 },
    },
    mars: {
      about: 'A rusty alien dust storm: deep iron-red haze and slow, dense copper grit blowing across a low-gravity world.',
      colors: ['#e0643b', '#7a2518', '#ffad7a'],
      gravity: 0.4,
      params: { density: 1.4, windSpeed: 0.7, haze: 1.5, gritLength: 1.4 },
    },
    ash: {
      about: 'Volcanic ash wind: pale grey cinders and embers whipping across a smoky haze with tumbling slag.',
      colors: ['#b8b0a8', '#524b47', '#ff7b3b'],
      params: { density: 1.2, gritLength: 0.6, debris: 1.8, curtains: 1.3 },
    },
    lightDust: {
      about: 'Gentle drifting desert dust: sparse short grit streaks and low wisps with no screen haze or skipping pebbles.',
      params: { density: 0.35, windSpeed: 0.55, haze: 0, debris: 0, gritLength: 0.65 },
      volume: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
