import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  ferriteBandWarp,
  ferriteMonitorFrame,
  ferriteRollBar,
} from '../../shapes/tech-signal-jammer-bands.ts';

type Param =
  | 'bandHeight'
  | 'sweepSpeed'
  | 'bandTint'
  | 'frameSize'
  | 'pictureShift'
  | 'grainScale'
  | 'traceWidth'
  | 'snowRate';

const OPEN = 0.20;

/**
 * Signal jammer bands (ferrite roll band sweep): a horizontal band of tinted static noise rolls slowly down a
 * stylised CRT monitor frame, pushing the signal display above it sideways, then wraps back to the top after a
 * brief settled beat. `calm` removes the scene warp, reduces shake, and softens the sideways shift.
 */
function buildJammerBands(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  const frameR = fx.p.frameSize * k;
  const bandH = fx.p.bandHeight;
  const cycles = Math.max(1, Math.round(fx.p.sweepSpeed));
  const tint = fx.p.bandTint;
  const shift = fx.p.pictureShift * (calm ? 0.45 : 1);
  const grain = fx.p.grainScale;
  const traceW = fx.p.traceWidth;
  const snowRate = fx.p.snowRate * (calm ? 0.45 : 1) * n;

  const effCycles = calm ? 1 : cycles;
  // Screen aperture vertical span inside the monitor quad (sc = 0.74, aperture half-height = 0.52, center +0.07).
  const quadW = frameR * 1.24;
  const quadH = frameR * 1.04;
  const screenCenterY = 0.07 * 0.74 * quadH;
  const screenHalfW = 0.73 * 0.74 * quadW;
  const screenHalfH = 0.51 * 0.74 * quadH;
  const bandHalfUnits = (0.11 * bandH) * screenHalfH * 2;

  // Seamless rolling position & active envelope over layer time u (0..1, +0.28 phase matching shader):
  // 0..0.78 rolls down top->bottom; 0.78..1.00 wraps and settles cleanly before next pass.
  const rollEnv = (u: number): { y: number; active: number; ph: number } => {
    const ph = (u * effCycles + 0.28) % 1;
    const t = Math.min(1, ph / 0.78);
    const active = ph < 0.06
      ? ph / 0.06
      : ph < 0.74
        ? 1
        : ph < 0.84
          ? 1 - (ph - 0.74) / 0.10
          : 0;
    const y = screenCenterY + (1 - 2 * t) * (screenHalfH * 0.88);
    return { y, active, ph };
  };

  // Clean release close curves: shrink via p.open while solid in flat themes, then drop size & alpha to 0 for no-pop-at-end.
  const frameClose = {
    size: keys([0, 1], [0.54, 1], [0.68, 0], [1, 0]),
    alpha: soft ? keys([0, 1], [0.36, 0.85], [0.60, 0], [1, 0]) : keys([0, 1], [0.54, 1], [0.60, 0], [1, 0]),
    p: { open: keys([0, 1], [0.20, 1], [0.54, 0], [1, 0]) },
  };
  const barClose = {
    size: keys([0, 1], [0.40, 1], [0.52, 0], [1, 0]),
    alpha: soft ? keys([0, 1], [0.38, 0], [1, 0]) : keys([0, 1], [0.40, 1], [0.46, 0], [1, 0]),
    p: { open: keys([0, 1], [0.38, 0], [1, 0]) },
  };

  // 1. Optional scene-image horizontal push warp above the rolling jammer band (shares 'monitorFrame' part name).
  if (!calm) {
    fx.post(ferriteBandWarp, {
      name: 'monitorFrame',
      anchored: true,
      fallback: 'none',
      alpha: 1,
      close: { alpha: keys([0, 1], [0.42, 0], [1, 0]) },
      p: {
        width: screenHalfW * 1.15,
        height: screenHalfH * 1.15,
        bandH: 0.20 * bandH,
        strength: 0.075 * shift,
        cycles: effCycles,
      },
    });
  }

  // 2. Stylised CRT monitor frame + broadcast calibration picture shifting sideways above the rolling band.
  const frameParams = {
    open: 1,
    bandH: 0.22 * bandH,
    cycles: effCycles,
    tint,
    shift,
    grain,
  };
  if (flat) {
    fx.shape(ferriteMonitorFrame, {
      name: 'monitorFrame',
      loop: false,
      dur: OPEN,
      size: [quadW, quadH],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      close: frameClose,
      p: { ...frameParams, open: ramp(0.24, 1, ease.outCubic) },
    });
  }
  fx.shape(ferriteMonitorFrame, {
    name: 'monitorFrame',
    at: flat ? OPEN : 0,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.56 : 0,
    close: frameClose,
    p: frameParams,
  });

  // 3. Luminous rolling tinted interference bar sweeping cleanly down inside the monitor aperture.
  const barW = screenHalfW * 1.38;
  const barH = Math.max(0.14 * k, bandHalfUnits * 1.55);
  fx.shape(ferriteRollBar, {
    name: 'rollBand',
    at: flat ? OPEN : 0,
    pos: (u) => [0, rollEnv(u).y],
    size: [barW, barH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat ? 1 : 0.92,
    glow: soft ? 0.78 : 0,
    close: barClose,
    p: {
      open: (u) => {
        const a = rollEnv(u).active;
        return flat && a < 0.2 ? 0 : a;
      },
      tint,
      grain,
      cycles: effCycles,
    },
  });

  // 4. Two horizontal carrier scanline ribbons framing the top and bottom edges of the rolling jammer band.
  if (traceW >= 0.05) {
    const baseW = (flat ? 0.058 : 0.048) * traceW * k;
    for (const edgeSign of [-1, 1] as const) {
      const tracePath = (s: number, u: number): Vec2 => {
        const { y, ph } = rollEnv(u);
        const x = (s * 2 - 1) * screenHalfW * 1.06;
        const jitter = (calm ? 0.012 : 0.028) * shift * Math.sin((s * 4.0 + ph * 3.0 * edgeSign) * TAU) * frameR;
        return [x, y + edgeSign * bandHalfUnits * 0.78 + jitter];
      };

      fx.ribbon({
        name: 'carrierTrace',
        at: flat ? OPEN : 0,
        path: tracePath,
        head: 1,
        tail: 0,
        width: (u) => {
          const a = rollEnv(u).active;
          if (flat && a < 0.16) return 0;
          return baseW * a;
        },
        taper: (s) => Math.sin(s * Math.PI) ** 0.4,
        color: edgeSign < 0 ? ['core', 'accent', 'primary'] : ['primary', 'accent', 'secondary'],
        alpha: flat ? 1 : 0.9,
        glow: soft ? 0.88 : 0,
        segments: 16,
        close: {
          size: keys([0, 1], [0.38, 0], [1, 0]),
          alpha: soft ? keys([0, 1], [0.38, 0], [1, 0]) : keys([0, 1], [0.38, 1], [0.44, 0], [1, 0]),
        },
      });
    }
  }

  // 5. Static snow grains drifting downward across the screen + horizontal RF ticks ejected from the bezel edges.
  // Max life 0.5 s cleanly divides the 2 s period for seamless looping.
  if (snowRate >= 1) {
    const dropChunk = 1 / Math.sqrt(fx.look.chunk);

    // Downward-drifting tinted static snow inside the monitor aperture (gravity: 2.8 respects gravity: 0).
    fx.sprites({
      name: 'staticSnow',
      sprite: 'mote',
      rate: snowRate * 0.55,
      life: [0.22, 0.5],
      from: { shape: 'box', w: screenHalfW * 1.75, h: screenHalfH * 1.55, at: [0, screenCenterY] },
      dir: -Math.PI / 2,
      spread: 0.65,
      speed: [0.25, 0.85],
      drag: 1.6,
      gravity: 2.8,
      size: [0.05 * k * dropChunk, 0.088 * k * dropChunk],
      sizeOver: flat ? keys([0, 0.55], [0.2, 1], [0.74, 0.55], [0.86, 0], [1, 0]) : bump(0.3),
      alphaOver: flat ? fade(0, 0) : fade(0.1, 0.42),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.82 : 0,
      close: { size: keys([0, 1], [0.36, 0], [1, 0]) },
    });

    // Horizontal RF interference sparks flicking sideways off the jammed monitor sides.
    fx.sprites({
      name: 'staticSnow',
      sprite: 'spark',
      rate: snowRate * 0.45,
      life: [0.20, 0.5],
      from: { shape: 'box', w: screenHalfW * 2.0, h: screenHalfH * 1.4, at: [0, screenCenterY] },
      dir: 0,
      spread: 0.4,
      speed: [0.8 * shift, 2.0 * shift],
      drag: 4.2,
      gravity: 1.4,
      size: [0.05 * k * dropChunk, 0.082 * k * dropChunk],
      aspect: pixel ? [1.3, 1.8] : [2.0, 3.4],
      rot: 'velocity',
      sizeOver: flat ? keys([0, 0.5], [0.18, 1], [0.74, 0.5], [0.86, 0], [1, 0]) : bump(0.25),
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.45),
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.88 : 0,
      close: { size: keys([0, 1], [0.36, 0], [1, 0]) },
    });
  }

  // Soft monitor screen glow pulsing gently with the rolling jammer pass.
  fx.light({
    name: 'monitorFrame',
    pos: [0, screenCenterY],
    color: 'accent',
    intensity: (u) => 0.45 + 0.75 * rollEnv(u).active * (0.65 + 0.35 * tint),
    radius: frameR * 2.5,
    close: { alpha: keys([0, 1], [0.5, 0], [1, 0]) },
  });

  if (!calm) {
    fx.feel({ shake: 0.04 });
  }

  fx.sound('charge', { loop: true, pitch: 0.68 + 0.12 * effCycles, volume: 0.34 });
  fx.sound('pop', { when: 'stop', at: 0.04, pitch: 1.05, volume: 0.45 });
}

export default defineEffect({
  id: 'tech.signal-jammer-bands',
  title: 'Signal jammer bands',
  category: 'tech',
  kind: 'sweep',
  objects: ['monitorFrame'],
  use: 'A horizontal band of tinted interference noise rolls slowly down a stylised CRT monitor frame, pushing the signal display above it sideways before wrapping back to the top after a brief settled pause.',
  find: {
    en: ['signal jammer', 'rolling band', 'interference', 'crt static', 'monitor noise', 'scan sweep', 'ferrite roll', 'screen jam', 'broadcast glitch'],
    zh: ['信号干扰带', '滚动噪波', '监视器干扰', '屏幕扫频', '静电条纹', '电子干扰'],
  },
  events: ['debuff.blind', 'debuff.silence', 'debuff.confuse'],
  timing: 'loop',
  duration: 2,
  release: 0.5,
  attack: 0.2,
  extent: 2.05,
  // At frameSize 1.88 the monitor housing and horizontal RF ticks stay inside 3.05 units.
  extentMax: 3.1,
  elemental: true,
  needs: ['scene-image'],
  source: 'signal-jammer-bands/ferrite-roll-band-sweep',
  params: {
    bandHeight: { default: 1.0, min: 0.4, max: 1.85, about: 'Vertical thickness of the rolling tinted noise band sweeping down the monitor.' },
    sweepSpeed: { default: 1, min: 1, max: 4, about: 'How many downward jammer band passes roll across the monitor every 2 s loop; rounded to a whole number.' },
    bandTint: { default: 1.0, min: 0.3, max: 1.8, about: 'Strength and saturation of the interference tint and static streaks across the rolling band.' },
    frameSize: { default: 1.50, min: 0.78, max: 1.88, about: 'Half-size of the stylised CRT monitor frame and screen aperture in units.' },
    pictureShift: { default: 1.0, min: 0.3, max: 1.85, about: 'How far sideways the displayed picture above the rolling band is pushed during each pass.' },
    grainScale: { default: 1.0, min: 0.45, max: 1.85, about: 'Coarseness of the static snow and horizontal noise streaks inside the rolling band.' },
    traceWidth: { default: 1.0, min: 0, max: 1.85, about: 'Thickness of the glowing horizontal carrier ribbons framing the rolling band; 0 for none.' },
    snowRate: { default: 18, min: 0, max: 36, about: 'Static snow grains and horizontal RF interference sparks emitted per second; 0 for none.' },
  },
  variants: {
    amberFerrite: {
      about: 'A warm vintage amber-phosphor monitor with a thick slow rolling noise band, strong picture push and coarse static snow.',
      colors: ['#ffaa33', '#3b2416', '#ffe680', '#fff8de'],
      params: { bandHeight: 1.35, sweepSpeed: 1, bandTint: 1.45, pictureShift: 1.45, grainScale: 1.4 },
    },
    vhsStatic: {
      about: 'Cool cyan and magenta VHS tracking interference rolling twice per loop with bright carrier traces and brisk snow.',
      colors: ['#38e8ff', '#2b1b59', '#ff5cc8', '#ffffff'],
      params: { sweepSpeed: 2, bandHeight: 1.15, traceWidth: 1.5, snowRate: 28 },
    },
    radarJam: {
      about: 'An urgent crimson-amber jamming barrage sweeping four times per loop with heavy picture shift and dense sparks.',
      colors: ['#ff3b4a', '#521520', '#ffbe4d', '#ffffff'],
      params: { sweepSpeed: 4, bandHeight: 1.55, bandTint: 1.6, pictureShift: 1.7, snowRate: 34 },
      speed: 1.2,
    },
    dopplerScan: {
      about: 'A red Doppler scan band edged in electric blue sweeps down the display.',
      colors: ['#133b76', '#050e22', '#123576', '#3885ff'],
      params: { bandHeight: 1.4, bandTint: 1.15, pictureShift: 0.3, grainScale: 0.5, traceWidth: 1.85, snowRate: 0 },
      parts: {
        rollBand: { colors: ['#fc1506', '#ff1804', '#ff0800', '#ff3010'], size: 0.9 },
        carrierTrace: { colors: ['#006aff', '#004fff', '#005bff', '#209aff'], size: 1.8 },
      },
      glow: 0.6,
    },
    quietMonitor: {
      about: 'A calm green-phosphor standby monitor with a thin gentle sweep, mild shift and no carrier ribbons or static snow.',
      colors: ['#5ce68a', '#163d28', '#c4ffd6'],
      params: { bandHeight: 0.55, sweepSpeed: 1, pictureShift: 0.45, traceWidth: 0, snowRate: 0 },
      parts: { carrierTrace: { off: true }, staticSnow: { off: true } },
      speed: 0.8,
    },
  },
  build(fx) {
    buildJammerBands(fx, false);
  },
  reduced(fx) {
    buildJammerBands(fx, true);
  },
});
