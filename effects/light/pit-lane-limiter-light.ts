import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Paint } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { dashLamp, limiterTicks, wheelRimArc } from '../../shapes/light-pit-lane-limiter-light.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'glowRadius' | 'dimLevel' | 'breathDepth' | 'breathRate' | 'ledCount' | 'wheelSpan' | 'glints' | 'dust';

const DOWN = -Math.PI / 2;
/** Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps, 24 at 12 fps). */
const PERIOD = 2;
/** Seconds the limiter switch click-on flash takes before settling into the steady hold. */
const OPEN = 0.25;
/** Seconds the lamp and rim spill take to click off cleanly after stop(). */
const RELEASE = 0.48;
/** Share of the release at which standing parts finish closing to zero. */
const GONE = 0.74;

/** Smooth switch-off close curve over the release: a crisp dim-out without ghosts. */
function switchOff(e: number): number {
  const x = Math.min(1, e / GONE);
  return 1 - ease.inCubic(x);
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.glowRadius;
  const dim = fx.p.dimLevel;
  const depth = (calm ? 0.2 : 1) * fx.p.breathDepth;
  const rate = Math.round(fx.p.breathRate);
  const leds = Math.round(fx.p.ledCount);
  const wSpan = fx.p.wheelSpan;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;

  const lampY = 0.3 * R;
  const wheelY = -0.52 * R;
  const lampQuad = 0.64 * R;
  const tickQuad = 1.04 * R;
  const wheelQuad = 1.42 * R;
  const ringQuad = 1.24 * R;

  // Whole-cycle breath wave (0 at u=0 and u=1) so the sustained loop wraps seamlessly at any `breathRate`.
  const swell = (u: number): number => 0.5 - 0.5 * Math.cos(u * TAU * rate);
  const glowAt = (u: number): number => dim * (1 - 0.42 * depth + 0.58 * depth * swell(u));

  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const dustSize = pix ? keys([0, 0.55], [0.18, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.76, 0.8], [1, 0.15]);
  const dustAlpha = pix ? undefined : fade(0.12, 0.34);
  const glintPaint: Paint = lightBg ? 'accent' : ['core', 'accent'];
  const dustPaint: Paint = 'secondary';

  // ---- 1. Warm cabin light spill pool casting downward from the lamp over the wheel rim (`lamp`, soft themes only)
  if (soft) {
    fx.shape(glow, {
      name: 'lamp',
      loop: false,
      dur: OPEN,
      pos: [0, -0.06 * R],
      size: [
        (u) => R * (0.78 + 0.74 * ease.outCubic(u)),
        (u) => R * (0.68 + 0.7 * ease.outCubic(u)),
      ],
      color: 'secondary',
      color2: 'primary',
      glow: 0.9,
      alpha: (u) => (u < 1 ? 0.4 * Math.min(dim, 1.25) * ease.out(u) : 0),
      p: { power: 1.6 },
    });
    fx.shape(glow, {
      name: 'lamp',
      at: OPEN,
      pos: [0, -0.06 * R],
      size: [
        (u) => R * (1.46 + 0.16 * depth * swell(u)),
        (u) => R * (1.32 + 0.14 * depth * swell(u)),
      ],
      color: 'secondary',
      color2: 'primary',
      glow: 0.9,
      alpha: (u) => (0.32 + 0.16 * depth * swell(u)) * Math.min(dim, 1.25),
      p: { power: 1.6 },
      close: { size: switchOff, alpha: switchOff },
    });
  }

  // ---- 2. Governor hold pulse ring (`pulseRing`) radiating softly from the dash lamp on each breath
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulseRing',
      at: OPEN,
      pos: [0, lampY],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => {
          const ph = (u * rate) % 1;
          return 0.34 + 0.56 * ease.outCubic(ph);
        },
        width: (u) => {
          const ph = (u * rate) % 1;
          return ph < 0.75 ? 0.075 * chunk * (1 - ph / 0.75) * (0.7 + 0.3 * dim) : 0;
        },
      },
      close: { size: (e) => (switchOff(e) < 0.32 ? 0 : switchOff(e)) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulseRing',
      at: OPEN,
      pos: [0, lampY],
      size: ringQuad,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => {
        const ph = (u * rate) % 1;
        return 0.52 * Math.min(dim, 1.25) * bump(0.2)(ph);
      },
      p: {
        radius: (u) => {
          const ph = (u * rate) % 1;
          return 0.34 + 0.56 * ease.outCubic(ph);
        },
        width: (u) => {
          const ph = (u * rate) % 1;
          return 0.075 * (1 - 0.65 * ph);
        },
        bloom: 0.75,
      },
      close: { size: switchOff, alpha: switchOff },
    });
  }

  // ---- 3. Wide curved racing steering-wheel upper rim illuminated by the warm dash spill (`wheel`)
  const rimWidth = Math.max(0.22 * Math.min(chunk, 1.35), pix ? 0.24 : 0);
  const wheelParams = {
    radius: 1.18,
    width: rimWidth,
    span: 0.62 * wSpan,
    bloom: 0.85,
  };
  fx.shape(wheelRimArc, {
    name: 'wheel',
    loop: false,
    dur: OPEN,
    pos: [0, wheelY],
    size: [
      (u) => wheelQuad * (0.65 + 0.35 * ease.outCubic(u)),
      (u) => wheelQuad * 0.55 * (0.65 + 0.35 * ease.outCubic(u)),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.8,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...wheelParams, spill: (u) => dim * ease.out(u) },
  });
  fx.shape(wheelRimArc, {
    name: 'wheel',
    at: OPEN,
    pos: [0, wheelY],
    size: [wheelQuad, wheelQuad * 0.55],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.8,
    p: {
      ...wheelParams,
      spill: glowAt,
    },
    close: flat
      ? {
          size: (e) => (switchOff(e) < 0.32 ? 0 : switchOff(e)),
          p: { width: (e) => 1 / Math.max(switchOff(e), 0.32) },
        }
      : { size: switchOff, alpha: switchOff },
  });

  // ---- 4. Curved segmented governor LED bar arc crowning the lamp (`ticks`)
  const tickWidth = Math.max(0.13 * Math.min(chunk, 1.38), pix ? 0.15 : 0);
  const tickParams = {
    radius: 0.72,
    width: tickWidth,
    count: leds,
    rate: calm ? 0 : rate,
    bloom: 0.9,
  };
  fx.shape(limiterTicks, {
    name: 'ticks',
    loop: false,
    dur: OPEN,
    pos: [0, lampY],
    size: (u) => tickQuad * (0.45 + 0.55 * ease.outBack(u)),
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: 0.92,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...tickParams, rate: 0 },
  });
  fx.shape(limiterTicks, {
    name: 'ticks',
    at: OPEN,
    pos: [0, lampY],
    size: tickQuad,
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: 0.92,
    p: tickParams,
    close: flat
      ? {
          size: (e) => (switchOff(e) < 0.34 ? 0 : switchOff(e)),
          p: { width: (e) => (switchOff(e) < 0.34 ? 0 : 1) },
        }
      : { size: switchOff, alpha: switchOff },
  });

  // ---- 5. Recessed dashboard Fresnel limiter indicator lamp (`lamp`)
  const lampParams = {
    radius: 0.56,
    bezel: 0.17,
    bloom: 0.95,
  };
  fx.shape(dashLamp, {
    name: 'lamp',
    loop: false,
    dur: OPEN,
    pos: [0, lampY],
    size: (u) => lampQuad * (0.35 + 0.65 * ease.outBack(u)),
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.88,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...lampParams, glowLevel: (u) => dim * (0.5 + 0.75 * ease.out(u)) },
  });
  fx.shape(dashLamp, {
    name: 'lamp',
    at: OPEN,
    pos: [0, lampY],
    size: lampQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.88,
    p: {
      ...lampParams,
      glowLevel: glowAt,
    },
    close: flat
      ? {
          size: (e) => (switchOff(e) < 0.32 ? 0 : switchOff(e)),
        }
      : { size: switchOff, alpha: switchOff },
  });

  // Dashboard cabin lighting paired with `lamp`.
  fx.light({
    name: 'lamp',
    loop: false,
    dur: OPEN,
    pos: [0, lampY],
    color: 'primary',
    intensity: ramp(0.25, 1.15 * dim, ease.out),
    radius: 2.6 * R + 1.0,
  });
  fx.light({
    name: 'lamp',
    at: OPEN,
    pos: [0, lampY],
    color: 'primary',
    intensity: (u) => (0.85 + 0.35 * depth * swell(u)) * dim,
    radius: 2.6 * R + 1.0,
    close: { alpha: switchOff },
  });

  // ---- 6. Cockpit visor & steering-wheel rim specular glints (`glints`)
  if (fx.p.glints > 0) {
    fx.sprites({
      name: 'glints',
      loop: false,
      at: 0.03,
      sprite: 'flare',
      count: Math.max(2, fx.p.glints * 0.45 * k),
      emit: 0.14,
      life: [0.35, 0.58],
      from: { shape: 'ring', r: 0.55 * R, at: [0, lampY] },
      speed: [0.45 * R, 1.05 * R],
      gravity: -0.9,
      drag: 1.8,
      size: [0.09, 0.16],
      sizeOver: bump(0.32),
      alphaOver: pix ? undefined : fade(0.08, 0.32),
      spin: calm ? 0 : [-3, 3],
      color: glintPaint,
      glow: 1,
    });
    // Sustained specular glints lifting gently from the illuminated wheel rim & bezel (max life 1 s divides PERIOD = 2 s).
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: fx.p.glints * n,
      life: [0.55, 1],
      from: { shape: 'box', w: 1.65 * R * Math.min(wSpan, 1.25), h: 0.5 * R, at: [0, -0.1 * R] },
      dir: Math.PI / 2,
      spread: 0.85,
      speed: [0.22 * R, 0.55 * R],
      gravity: -0.85,
      drag: 0.85,
      wobble: calm ? undefined : { amp: 0.1 * R, freq: 1.3 },
      size: [0.09, 0.165],
      sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.75, 0.85], [1, 0]) : bump(0.38),
      alphaOver: pix ? undefined : bump(0.38),
      spin: calm ? 0 : [-2.8, 2.8],
      color: glintPaint,
      glow: 1,
      close: shrinkOut,
    });
    // Crisp release click glint burst on stop().
    fx.sprites({
      name: 'glints',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(3, fx.p.glints * 0.55 * k),
      emit: 0.06,
      life: [0.18, 0.28],
      from: { shape: 'ring', r: 0.5 * R, at: [0, lampY] },
      speed: [0.8 * R, 1.7 * R],
      gravity: -0.8,
      drag: 2.2,
      size: [0.09, 0.155],
      sizeOver: keys([0, 1], [0.65, 0.9], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.2),
      spin: calm ? 0 : [-4, 4],
      color: glintPaint,
      glow: 1,
    });
  }

  // ---- 7. Dim-cabin dust motes (`dust`) drifting downward through the warm dash light spill under gravity
  if (fx.p.dust > 0) {
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      rate: fx.p.dust * n,
      life: [0.6, 1],
      from: { shape: 'box', w: 1.7 * R, h: 0.9 * R, at: [0, 0.1 * R] },
      dir: DOWN,
      spread: 1.1,
      speed: [0.18, 0.5],
      gravity: 1.65,
      drag: 0.85,
      wobble: calm ? undefined : { amp: 0.12 * R, freq: 1.1 },
      size: [0.062, 0.11],
      sizeOver: dustSize,
      alphaOver: dustAlpha,
      color: dustPaint,
      glow: 0.78,
      close: shrinkOut,
    });
  }

  // ---- 8. Brief switch-off afterglow blink on stop() (soft themes only)
  if (soft) {
    fx.shape(glow, {
      name: 'lamp',
      when: 'stop',
      dur: 0.26,
      pos: [0, lampY],
      size: (u) => lampQuad * (0.9 + 0.5 * ease.out(u)),
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: (u) => 0.42 * Math.min(dim, 1.2) * bump(0.25)(u),
      p: { power: 1.5 },
    });
  }

  // ---- Audio & subtle rocker-switch feel
  fx.sound('pop', { volume: 0.6, pitch: 1.25 });
  fx.sound('charge', { loop: true, volume: 0.2, pitch: 0.8 });
  fx.sound('pop', { when: 'stop', volume: 0.48, pitch: 0.9 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
    fx.feel({ when: 'stop', zoom: 0.008 });
  }
}

export default defineEffect({
  id: 'light.pit-lane-limiter-light',
  title: 'Pit Lane Limiter Light',
  source: 'pit-lane-limiter-light/amber-limiter-dash-glow',
  category: 'light',
  kind: 'glow',
  objects: ['lamp', 'wheel'],
  use: 'A racing cockpit pit-lane speed limiter is active: place on the dashboard or HUD while the recessed lamp, governor LED arc and steering-wheel spill hold until stopped.',
  find: {
    en: [
      'pit lane limiter light',
      'limiter light',
      'dashboard lamp',
      'amber dash glow',
      'speed limiter',
      'cockpit indicator',
      'pit limiter',
      'steering wheel glow',
      'warning light',
      'telltale lamp',
    ],
    zh: ['维修区限速灯', '限速指示灯', '仪表盘灯光', '琥珀警示灯', '驾驶舱指示灯', '方向盘光晕'],
  },
  events: ['debuff.slow', 'ui.target', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.15,
  center: [0, 0.08],
  extentMax: 3.6,
  elemental: true,
  params: {
    glowRadius: {
      default: 1.3,
      min: 0.75,
      max: 2.05,
      about: 'Reach of the dashboard limiter lamp, steering-wheel spill arc and cabin glow, in units.',
    },
    dimLevel: {
      default: 0.78,
      min: 0.35,
      max: 1.25,
      about: 'Brightness of the illuminated lamp lens and wheel rim spill: 0.35 for a dim night cabin, 1.25 full daylight.',
    },
    breathDepth: {
      default: 0.35,
      min: 0.05,
      max: 0.75,
      about: 'How deeply the limiter spill and governor pulse swell and recede while holding speed.',
    },
    breathRate: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Governor swell cycles per 2 s loop; rounded to a whole number so the loop wraps cleanly.',
    },
    ledCount: {
      default: 7,
      min: 4,
      max: 11,
      about: 'Number of segmented governor LED bars crowning the limiter lamp; rounded to a whole number.',
    },
    wheelSpan: {
      default: 1,
      min: 0.45,
      max: 1.65,
      about: 'Arc span of the illuminated steering-wheel rim catching the dash spill below the lamp.',
    },
    glints: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Cockpit visor and wheel-rim specular glints per second; 0 for none.',
    },
    dust: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Cabin dust motes drifting downward through the warm dash light cone per second; 0 for none.',
    },
  },
  variants: {
    pitAmber: {
      about: 'Classic warm amber pit-lane speed limiter lamp glowing steadily over a dark cabin wheel rim.',
      colors: ['#ffaa2b', '#8f4710', '#ffe07a'],
      params: { glowRadius: 1.45, dimLevel: 1.0, ledCount: 7, breathRate: 1 },
    },
    nightDimmer: {
      about: 'A hushed deep-amber night-stint indicator with dimmed lens glow, narrow wheel spill and no glints.',
      colors: ['#d97b24', '#59290d', '#ffd080'],
      params: { dimLevel: 0.48, wheelSpan: 0.7, glints: 0, breathDepth: 0.2 },
      parts: { glints: { off: true } },
      speed: 0.75,
    },
    revAlert: {
      about: 'An urgent crimson-red speed-limit warning pulsing rapidly across eleven bright governor LEDs.',
      colors: ['#ff3344', '#7a1220', '#ffd24c'],
      params: { breathRate: 3, breathDepth: 0.65, ledCount: 11, dimLevel: 1.2, glints: 22 },
      shake: 1.4,
    },
    telemetryBlue: {
      about: 'A cool cyan-blue endurance cockpit pit-confirm beacon with wide steering-wheel rim illumination.',
      colors: ['#38d9ff', '#1b4785', '#b8f4ff'],
      params: { wheelSpan: 1.35, glowRadius: 1.48, ledCount: 9, dust: 18 },
    },
    compactDash: {
      about: 'A small, steady four-LED instrument telltale suited to a compact gauge cluster with light dust.',
      params: { glowRadius: 0.85, ledCount: 4, wheelSpan: 0.65, glints: 5, dust: 6 },
      volume: 0.65,
    },
    dimmerSteps: {
      about: 'Nine dimmer indicators light up in steps from the center of the dial toward both ends.',
      colors: ['#154357', '#102332', '#63ffdc'],
      glow: 0.65,
      params: { glowRadius: 1.65, dimLevel: 0.45, breathDepth: 0.6, ledCount: 9, glints: 0, dust: 0 },
      parts: { wheel: { off: true }, pulseRing: { off: true }, lamp: { size: 0.75 } },
      speed: 0.8,
    },
    phoneLed: {
      about: 'A small green phone notification LED slowly brightens and dims every four seconds.',
      colors: ['#08b839', '#023917', '#8effa6'],
      speed: 0.5,
      glow: 1.15,
      volume: 0,
      shake: 0,
      params: { glowRadius: 0.75, dimLevel: 1, breathDepth: 0.75, breathRate: 1, glints: 0, dust: 0 },
      parts: { wheel: { off: true }, ticks: { off: true }, pulseRing: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
