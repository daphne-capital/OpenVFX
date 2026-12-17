import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { arenaLampSweep, mirrorFilmSheet, rinkIceBase } from '../../shapes/ice-ice-rink-mirror-sheen.ts';

type Params =
  | 'filmSpread'
  | 'waterWarmth'
  | 'edgeSharpness'
  | 'rinkRadius'
  | 'lampBars'
  | 'spreadSpeed'
  | 'sheenStrength'
  | 'steamCount';

const DURATION = 2.0;
const UP = Math.PI / 2;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const maxSpread = fx.p.filmSpread;
  const warmth = fx.p.waterWarmth;
  const sharpness = fx.p.edgeSharpness;
  const R = fx.p.rinkRadius;
  const lampBars = Math.round(fx.p.lampBars);
  const spreadSpeed = fx.p.spreadSpeed;
  const sheenStr = fx.p.sheenStrength;
  const steamCount = fx.p.steamCount;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Stadium rink dimensions: classic ~1.52:1 oval silhouette.
  const rinkHalfW = R / 0.74;
  const rinkHalfH = (R * 0.66) / 0.7;

  // Timeline:
  // 0 .. 0.14            : bare frosted ice rink emerges
  // 0.08 .. spreadEnd    : warm water sheet runs out from centre toward the boards, catching lamp glow
  // spreadEnd .. holdEnd : wet edge sharpens into a clean mirror line; diagonal overhead sheen glides across
  // holdEnd .. vanishAt  : contracts cleanly to 0 before the last frame (zero pop in 12 fps pixel)
  const vanishAt = DURATION - 0.14;
  const holdEnd = vanishAt - 0.22;
  const spreadStart = 0.08;
  const spreadDur = Math.min(1.18, Math.max(0.42, 0.98 / spreadSpeed));
  const spreadEnd = Math.min(holdEnd - 0.2, spreadStart + spreadDur);

  const bodyScale = (u: number): number => {
    const t = u * DURATION;
    if (t < 0.14) return ease.outCubic(t / 0.14);
    if (t <= holdEnd) return 1;
    if (t >= vanishAt) return 0;
    return 1 - ease.in((t - holdEnd) / Math.max(0.06, vanishAt - holdEnd));
  };

  // Unbroken warm water film spread curve: eases out smoothly from centre ice toward the boards.
  const spreadCurve = (u: number): number => {
    const t = u * DURATION;
    if (t <= spreadStart) return 0;
    const p = clamp01((t - spreadStart) / Math.max(0.1, spreadEnd - spreadStart));
    return maxSpread * (calm ? ease.smooth(p) : ease.outCubic(p));
  };

  // ---- 1. Bare frosted ice rink base (`rinkBase`): matte frosted ice with classic arena markings & board rail.
  fx.shape(rinkIceBase, {
    name: 'rinkBase',
    space: 'ground',
    dur: DURATION,
    size: [
      (u) => (bodyScale(u) <= 0.01 ? 0 : rinkHalfW),
      (u) => (bodyScale(u) <= 0.01 ? 0 : rinkHalfH),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.24 : 0.08,
    p: { scale: bodyScale },
  });

  // ---- 2. Spreading warm water mirror film (`waterFilm`): glossy skin revealing overhead lamp reflections.
  fx.shape(mirrorFilmSheet, {
    name: 'waterFilm',
    space: 'ground',
    dur: DURATION,
    size: [
      (u) => (bodyScale(u) <= 0.01 ? 0 : rinkHalfW),
      (u) => (bodyScale(u) <= 0.01 ? 0 : rinkHalfH),
    ],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.65 : 0.18,
    p: {
      spread: spreadCurve,
      warmth,
      sharpness,
      lamps: lampBars,
      scale: bodyScale,
    },
  });

  // ---- 3. Diagonal overhead lamp specular sweep (`lampSheen`): glides across the freshly flooded mirror sheet.
  if (sheenStr > 0.01 && !calm) {
    const sweepStart = spreadStart + spreadDur * 0.35;
    const sweepEnd = Math.min(holdEnd, spreadEnd + 0.44);
    fx.shape(arenaLampSweep, {
      name: 'lampSheen',
      space: 'ground',
      dur: DURATION,
      size: [
        (u) => (bodyScale(u) <= 0.01 ? 0 : rinkHalfW),
        (u) => (bodyScale(u) <= 0.01 ? 0 : rinkHalfH),
      ],
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      glow: soft ? 0.8 : 0.22,
      p: {
        sweep: (u) => {
          const t = u * DURATION;
          const p = clamp01((t - sweepStart) / Math.max(0.15, sweepEnd - sweepStart));
          return -1.1 + 2.2 * ease.inOut(p);
        },
        spread: spreadCurve,
        strength: (u) => {
          const t = u * DURATION;
          if (t < sweepStart || t >= vanishAt) return 0;
          const fadeIn = clamp01((t - sweepStart) / 0.12);
          const fadeOut = clamp01((sweepEnd - t) / 0.18);
          return sheenStr * fadeIn * fadeOut;
        },
        scale: bodyScale,
      },
    });
  }

  // ---- 4. Advancing wet meniscus sheen arcs (`wetRimArcs`): twin bright arcs tracing the sharpening wet front.
  const rimWidth = (flat ? 0.082 : 0.072) * (0.72 + 0.28 * Math.min(sharpness, 1.5));
  const rimDur = Math.max(0.35, holdEnd - spreadStart + 0.12);
  for (let side = 0; side < 2; side += 1) {
    const sign = side === 0 ? 1 : -1;
    fx.ribbon({
      name: 'wetRimArcs',
      space: 'ground',
      at: spreadStart,
      dur: rimDur,
      path: (s, u) => {
        const t = spreadStart + u * rimDur;
        const sp = spreadCurve(t / DURATION);
        const sc = bodyScale(t / DURATION);
        const rx = rinkHalfW * 0.65 * sp * sc;
        const ry = rinkHalfH * 0.61 * sp * sc;
        const a = (side === 0 ? 0 : Math.PI) + (s - 0.5) * 1.45 + (calm ? 0 : u * 0.45 * sign);
        return [Math.cos(a) * rx, Math.sin(a) * ry];
      },
      head: (u) => ease.outCubic(clamp01(u / 0.22)),
      tail: (u) => ease.in(clamp01((u - 0.68) / 0.32)),
      width: keys([0, 0], [0.14, rimWidth], [0.74, rimWidth * 0.85], [0.92, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI) ** 0.7,
      color: ['accent', 'core', 'primary'],
      alpha: keys([0, 1], [0.8, 1], [0.94, 0], [1, 0]),
      glow: soft ? 0.82 : 0.22,
      segments: 14,
    });
  }

  // ---- 5. Buoyant warm resurfacing steam (`warmSteam`): delicate vapour motes lifting off the warm wet film.
  // Driven by real negative (buoyant) gravity in view space so `gravity: 0`, `wind`, and `floor` reach them.
  if (steamCount > 0) {
    const steamSizeOver = pix
      ? keys([0, 0.35], [0.18, 1], [0.74, 0.78], [1, 0])
      : keys([0, 0.3], [0.18, 1], [0.78, 0.65], [1, 0]);
    const steamAlphaOver = pix ? undefined : fade(0.12, 0.38);

    fx.sprites({
      name: 'warmSteam',
      at: spreadStart + 0.04,
      sprite: 'mote',
      count: Math.max(4, Math.round(steamCount * k * (calm ? 0.5 : 1))),
      emit: Math.max(0.3, spreadEnd - spreadStart),
      life: [0.36, 0.62],
      from: { shape: 'disc', r: R * 0.78 * maxSpread },
      dir: UP,
      spread: 0.55,
      speed: [0.18, 0.48],
      gravity: -1.55,
      drag: 1.9,
      wobble: { amp: 0.07, freq: 1.1 },
      size: [0.048, 0.088],
      sizeOver: steamSizeOver,
      alphaOver: steamAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.82 : 0.24,
    });
  }

  // ---- 6. Reflected arena lamp light (`light`): brightens smoothly as the wet mirror film widens across the rink.
  fx.light({
    name: 'light',
    dur: DURATION,
    color: 'primary',
    intensity: (u) => bodyScale(u) * (0.35 + 0.65 * (spreadCurve(u) / Math.max(maxSpread, 0.1))) * Math.min(1.5, 0.5 + 0.5 * warmth),
    radius: R * 2.4 + 1,
  });

  // ---- Audio & camera feel: smooth water flood sweep + crystalline mirror-lock chime
  fx.sound('whoosh', { at: spreadStart, volume: 0.34, pitch: 0.68 });
  fx.sound('sparkle', { at: spreadEnd, volume: 0.44, pitch: 1.24 });
  fx.feel({ at: spreadEnd, shake: 0.025, zoom: 0.015 });
}

export default defineEffect({
  id: 'ice.ice-rink-mirror-sheen',
  title: 'Ice Rink Mirror Sheen',
  category: 'ice',
  kind: 'creep',
  objects: ['rinkBase'],
  source: 'ice-rink-mirror-sheen/mirror-rink-warm-film-spread',
  use: 'A thin sheet of warm water spreads outward across bare frosted ice into an unbroken glossy mirror that reflects the overhead lamps and sharpens at its wet rim; play on an ice floor, frost field or arena centre.',
  find: {
    en: [
      'ice rink',
      'mirror sheen',
      'wet ice',
      'glaze sheet',
      'flooded ice',
      'zamboni',
      'ice reflection',
      'frost mirror',
    ],
    zh: ['冰场镜面', '冰面水膜', '浇冰光泽', '冰面反光', '镜面薄冰', '寒冰微光'],
  },
  events: ['water.splash', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  // At max rinkRadius 2.4, the stadium quad reaches 2.4 / 0.74 = 3.24 horizontally and buoyant steam stays inside +/-3.2 vertically.
  extentMax: 3.45,
  elemental: true,
  params: {
    filmSpread: {
      default: 0.92,
      min: 0.45,
      max: 1.0,
      about: 'How far the unbroken warm water film spreads from centre ice toward the perimeter boards (as a share of the rink).',
    },
    waterWarmth: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Strength of the warm overhead lamp reflection and wet gloss across the mirror surface.',
    },
    edgeSharpness: {
      default: 1,
      min: 0.3,
      max: 2.0,
      about: 'Crispness and meniscus glow of the advancing wet edge line as the sheet settles.',
    },
    rinkRadius: {
      default: 1.65,
      min: 1.0,
      max: 2.4,
      about: 'Half-length of the rounded oval ice rink sheet in units.',
    },
    lampBars: {
      default: 3,
      min: 2,
      max: 5,
      about: 'Number of overhead hall lamp bars mirrored across the wet glaze; rounded to a whole number.',
    },
    spreadSpeed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'How quickly the warm water film runs out across the bare ice before holding as a clean mirror.',
    },
    sheenStrength: {
      default: 1,
      min: 0,
      max: 1.6,
      about: 'Brightness of the diagonal specular lamp sheen gliding across the mirror film; 0 for none.',
    },
    steamCount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Buoyant warm resurfacing vapour motes lifting off the wet ice sheet; 0 for none.',
    },
  },
  variants: {
    yellowGlaze: {
      about: 'A glossy yellow glaze spreads into an oval as a pale highlight slides across its surface.',
      colors: ['#ffe000', '#c27600', '#fff49b'],
      intensity: 1.35,
      glow: 0.3,
      params: {
        filmSpread: 0.45, rinkRadius: 2.35, waterWarmth: 0.32, edgeSharpness: 1.35,
        lampBars: 2, spreadSpeed: 0.85, sheenStrength: 1.4, steamCount: 0,
      },
      parts: { rinkBase: { off: true }, light: { off: true } },
    },
    fadingWetSheen: {
      about: 'A silver glint sweeps across a wet patch and fades with the curved highlights at its edges.',
      colors: ['#498399', '#314955', '#a2d7e3'],
      speed: 0.85,
      glow: 0.85,
      params: { edgeSharpness: 1.4, spreadSpeed: 0.85, sheenStrength: 0.95, steamCount: 0 },
      parts: { rinkBase: { off: true }, waterFilm: { off: true }, light: { off: true } },
    },
    arenaFlood: {
      about: 'A freshly flooded indoor hockey rink: glacier-cyan glaze reflecting four warm gold lamp bars with rising resurfacing steam.',
      colors: ['#32d0ff', '#1b355e', '#ffe082'],
      params: { lampBars: 4, waterWarmth: 1.45, steamCount: 28 },
    },
    midnightPond: {
      about: 'A quiet outdoor pond glazing over under moonlight: deep indigo ice, soft wet edge and slow gentle reflections.',
      colors: ['#5c9aff', '#161e42', '#d4ebff'],
      speed: 0.75,
      params: { edgeSharpness: 0.45, lampBars: 2, sheenStrength: 0.7, steamCount: 10 },
    },
    sunsetSkating: {
      about: 'A golden-hour twilight rink: warm amber-rose overhead reflections melting across violet ice with a strong specular sweep.',
      colors: ['#ff8c52', '#38224f', '#ffe89c'],
      params: { waterWarmth: 1.7, sheenStrength: 1.45, lampBars: 3 },
    },
    flashFreeze: {
      about: 'A rapid crisp freeze snap: razor-sharp wet edge racing across a compact ice sheet with no rising steam.',
      colors: ['#4be8ff', '#1c4066', '#e6fcff'],
      speed: 1.35,
      params: { spreadSpeed: 1.7, edgeSharpness: 1.9, rinkRadius: 1.35 },
      parts: { warmSteam: { off: true } },
    },
    emeraldGlaze: {
      about: 'An expansive aurora ice hall: wide jade-and-indigo mirror sheet with five bright lamp bars and bold surface sheen.',
      colors: ['#36e6a8', '#222b5c', '#c8ff8c'],
      params: { rinkRadius: 2.15, lampBars: 5, sheenStrength: 1.5, filmSpread: 1.0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
