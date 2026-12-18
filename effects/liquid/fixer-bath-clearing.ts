import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  fixerGlassSheen,
  fixerMilkFilm,
  fixerTrayPlate,
} from '../../shapes/liquid-fixer-bath-clearing.ts';

type Param =
  | 'thinRate'
  | 'edgeStart'
  | 'milkDensity'
  | 'traySize'
  | 'waveDetail'
  | 'sheenStrength'
  | 'bubbles'
  | 'rimWidth';

const DURATION = 1.4;
const DEG = Math.PI / 180;
const UP = Math.PI / 2;

function buildBath(fx: Fx<Param>, calm: boolean): void {
  const { thinRate, milkDensity, traySize, waveDetail, sheenStrength, rimWidth } = fx.p;
  const angle = fx.p.edgeStart * DEG;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hiRole = (part: string): Role => (own(part) ? 'primary' : 'accent');

  const quadW = traySize * 1.15;
  const quadH = traySize * 0.96;
  const clearDur = Math.min(1.16, Math.max(0.52, 0.96 / Math.sqrt(thinRate)));
  const clearAt = 0.04;
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  const perpX = -dirY;
  const perpY = dirX;
  const seedShift = (fx.rand.next() - 0.5) * 0.14;

  const trayDur = 1.24;
  const trayScale = (t: number): number => {
    const u = Math.min(1, Math.max(0, t / trayDur));
    if (u < 0.07) return 0.25 + 0.75 * ease.outCubic(u / 0.07);
    if (u > 0.82) return Math.max(0, 1 - ease.in((u - 0.82) / 0.14));
    return 1;
  };

  // ---- Darkroom glass plate / fixer tray floor that becomes clearer as the milky gelatin drains off
  fx.shape(fixerTrayPlate, {
    name: 'traySheet',
    at: 0,
    dur: trayDur,
    size: [quadW, quadH],
    color: 'secondary',
    color2: 'primary',
    color3: hiRole('traySheet'),
    glow: 0.55,
    alpha: flat ? 1 : keys([0, 0], [0.07, 1], [0.84, 1], [0.98, 0], [1, 0]),
    p: {
      clarity: (u) => ease.inOut(Math.min(1, Math.max(0, (u * trayDur - clearAt) / clearDur))),
      scale: (u) => trayScale(u * trayDur),
      sheen: sheenStrength,
      px,
    },
  });

  // ---- Cloudy milky gelatin film thinning and draining outward from the chosen corner
  fx.shape(fixerMilkFilm, {
    name: 'milkFilm',
    at: clearAt,
    dur: clearDur,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: hiRole('milkFilm'),
    glow: 0.65,
    alpha: flat ? 1 : keys([0, 0], [0.06, 1], [0.92, 1], [1, 0]),
    p: {
      clear: (u) => (u < 0.04 ? 0 : ease.inOut((u - 0.04) / 0.96)),
      scale: (u) => trayScale(clearAt + u * clearDur),
      angle,
      density: milkDensity,
      wave: calm ? waveDetail * 0.35 : waveDetail,
      rim: rimWidth,
      px,
    },
  });

  // ---- Curved liquid meniscus ribbons riding the receding clearing front across the tray
  const ribW = (0.048 + 0.038 * rimWidth) * (flat ? 1.15 : 1);
  const cornerX = dirX * quadW * 0.74;
  const cornerY = dirY * quadH * 0.68;
  const ribCount = calm ? 1 : 2;
  const ribAlpha = flat ? 1 : fade(0.12, 0.25);

  for (let i = 0; i < ribCount; i += 1) {
    const startAt = clearAt + 0.06 + i * 0.07;
    const dur = Math.max(0.28, clearDur * 0.78 - i * 0.06);
    const ribColor: Role | readonly Role[] = own('drainRipples')
      ? (soft ? ['secondary', 'primary'] : 'primary')
      : soft
        ? ['secondary', 'primary', 'accent']
        : i === 0 ? 'accent' : 'primary';
    fx.ribbon({
      name: 'drainRipples',
      at: startAt,
      dur,
      path: (s, u) => {
        const sweep = 0.2 + 1.48 * ease.inOut(u);
        const along = (s - 0.5) * 1.5 * traySize * Math.min(1, 0.35 + u * 1.1);
        const arc = -0.26 * traySize * ((s - 0.5) * 2) ** 2;
        const ripple = calm ? 0 : 0.045 * waveDetail * Math.sin(s * 12 + u * 8 + i * 2.1 + seedShift * 10);
        const reach = sweep * traySize * 0.95 + arc + ripple;
        const pxPos = cornerX - dirX * reach + perpX * along;
        const pyPos = cornerY - dirY * reach + perpY * along;
        const maxX = quadW * 0.74;
        const maxY = quadH * 0.66;
        return [
          Math.max(-maxX, Math.min(maxX, pxPos)),
          Math.max(-maxY, Math.min(maxY, pyPos)),
        ];
      },
      head: ramp(0.15, 1, ease.outCubic),
      tail: keys([0, 0], [0.58, 0], [1, 1]),
      width: keys([0, 0.01], [0.18, ribW * (1 - i * 0.25)], [0.76, ribW * 0.65], [0.96, 0], [1, 0]),
      taper: (s) => 0.25 + 0.75 * Math.sin(s * Math.PI),
      color: ribColor,
      alpha: ribAlpha,
      glow: 0.85,
      segments: 20,
    });
  }

  // ---- Diagonal glassy sheen sweep and wet corner glint revealed as the tray clears
  const sheenAt = Math.min(0.56, clearAt + clearDur * 0.36);
  const sheenDur = Math.max(0.36, 1.16 - sheenAt);
  fx.shape(fixerGlassSheen, {
    name: 'glassGlint',
    at: sheenAt,
    dur: sheenDur,
    size: [quadW, quadH],
    color: hiRole('glassGlint'),
    color2: 'primary',
    color3: 'secondary',
    glow: 0.9,
    alpha: flat ? 1 : fade(0.12, 0.25),
    p: {
      sweep: ramp(0.05, 0.95, ease.inOut),
      scale: (u) => trayScale(sheenAt + u * sheenDur),
      width: keys([0, 0.02], [0.22, 0.16 * sheenStrength], [0.76, 0.14 * sheenStrength], [0.95, 0], [1, 0]),
      glint: keys([0, 0], [0.32, 0.1], [0.54, Math.min(1, 0.82 * sheenStrength)], [0.88, 0], [1, 0]),
      px,
    },
  });

  // ---- Surface bubbles and fine emulsion flecks lifting off the clearing bath
  const bubbleCount = fx.p.bubbles > 0 ? Math.max(2, Math.round(fx.p.bubbles * fx.intensity)) : 0;
  if (bubbleCount > 0) {
    const bubEmit = Math.min(0.58, clearDur * 0.65);
    const bubLifeMax = Math.min(0.56, DURATION - clearAt - bubEmit - 0.12);
    fx.sprites({
      name: 'bubbles',
      sprite: 'mote',
      at: clearAt + 0.04,
      emit: bubEmit,
      count: bubbleCount,
      life: [Math.max(0.24, bubLifeMax * 0.55), Math.max(0.34, bubLifeMax)],
      from: { shape: 'box', w: quadW * 1.2, h: quadH * 1.0, at: [0, 0] },
      dir: UP,
      spread: 0.85,
      speed: [0.35, 0.85],
      gravity: -1.5,
      drag: 1.4,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.8 },
      size: px > 0 ? [0.05, 0.08] : [0.05, 0.09],
      sizeOver: keys([0, 0.25], [0.2, 1], [0.76, 0.75], [1, 0]),
      alphaOver: flat ? undefined : fade(0.14, 0.32),
      color: own('bubbles') ? ['primary', 'secondary'] : [hiRole('bubbles'), 'primary', 'secondary'],
      glow: 0.8,
    });
  }

  fx.light({
    name: 'light',
    color: 'primary',
    pos: [0, 0],
    radius: traySize * 2.4,
    intensity: keys([0, 0.25], [0.25, 0.9], [0.68, 1.35 * Math.min(1.4, 0.6 + 0.4 * sheenStrength)], [1, 0]),
  });

  fx.sound('rain', { at: 0.03, pitch: 1.22, volume: 0.45 });
  fx.sound('sweep', { at: 0.14, pitch: 1.08, volume: 0.55 });
  fx.sound('sparkle', { at: Math.min(1.05, clearAt + clearDur * 0.72), pitch: 1.35, volume: 0.62 });
}

export default defineEffect({
  id: 'liquid.fixer-bath-clearing',
  title: 'Fixer Bath Clearing',
  category: 'liquid',
  kind: 'creep',
  objects: ['traySheet'],
  use: 'Play over a darkroom tray, alchemy plate or cleansed tile: a cloudy milky gelatin film drains outward from one corner with a shimmering meniscus to reveal a clean glassy sheet.',
  find: {
    en: ['fixer bath', 'darkroom clearing', 'gelatin film', 'milky liquid', 'emulsion clear', 'glassy sheen', 'cleanse liquid', 'wash clear'],
    zh: ['定影液', '暗房显影', '乳白褪去', '液膜变清', '玻璃反光', '净化液体'],
  },
  events: ['debuff.clear', 'water.splash', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.0,
  // At traySize 2.2, tray quad reaches 2.53 + bubbles rising to ~2.95.
  extentMax: 3.3,
  elemental: true,
  params: {
    thinRate: {
      default: 1, min: 0.45, max: 1.9,
      about: 'How fast the milky gelatin film thins and drains outward across the tray: 0.45 clears slowly, 1.9 snaps clear quickly.',
    },
    edgeStart: {
      default: 45, min: -135, max: 135,
      about: 'Corner direction in degrees from which the cloudiness begins draining: 45 starts at the upper right, -135 at the lower left.',
    },
    milkDensity: {
      default: 1, min: 0.35, max: 1.8,
      about: 'Thickness and billowing contrast of the cloudy gelatin emulsion before it clears.',
    },
    traySize: {
      default: 1.45, min: 0.85, max: 2.2,
      about: 'Half-size of the darkroom fixer tray glass sheet, in units.',
    },
    waveDetail: {
      default: 1, min: 0.2, max: 2.2,
      about: 'How organic and scalloped the receding gelatin clearing front is: 0.2 is a smooth curve, 2.2 deep swirling tendrils.',
    },
    sheenStrength: {
      default: 1, min: 0.25, max: 1.8,
      about: 'Brightness and width of the glassy specular sweep and corner glint revealed as the tray clears.',
    },
    bubbles: {
      default: 20, min: 0, max: 44,
      about: 'Surface bubbles and emulsion flecks lifting off the clearing boundary: 0 for none.',
    },
    rimWidth: {
      default: 1, min: 0.4, max: 2,
      about: 'Thickness of the opalescent meniscus ridge and liquid ribbons tracing the clearing edge.',
    },
  },
  variants: {
    safelightRuby: {
      about: 'A classic crimson darkroom bath under a warm ruby safelight, clearing slowly from the lower left with rich dense milk.',
      colors: ['#ff5e6c', '#7a1224', '#ffd6b0'],
      speed: 0.82,
      params: { edgeStart: -135, milkDensity: 1.5, thinRate: 0.75, waveDetail: 1.5 },
    },
    rapidFix: {
      about: 'A fresh rapid-fixer bath at nearly twice the speed: brisk clear from the right edge with lively surface bubbles.',
      speed: 1.7,
      params: { edgeStart: 0, thinRate: 1.75, bubbles: 36, waveDetail: 0.7 },
    },
    opalPlate: {
      about: 'An iridescent pearl-and-violet wet plate with deep billowing tendrils, wide meniscus ribbons and strong glassy sheen.',
      colors: ['#c4b5ff', '#4b3b8c', '#7df9ff'],
      params: { waveDetail: 2.0, rimWidth: 1.8, sheenStrength: 1.6, edgeStart: 135 },
    },
    amberBath: {
      about: 'A warm honey-gold vintage chemical bath on a broad tray with smooth clearing curves and no surface bubbles.',
      colors: ['#ffca6b', '#8f4b10', '#fff2c2'],
      params: { traySize: 1.9, waveDetail: 0.35, bubbles: 0, milkDensity: 1.3 },
    },
    muddyWater: {
      about: 'A dense brown cloud of silt slowly clears from the top down, revealing blue-green water.',
      colors: ['#a37b50', '#725032', '#dab782'],
      speed: 0.27,
      glow: 0.08,
      params: { edgeStart: 90, thinRate: 0.62, milkDensity: 1.35, waveDetail: 1.15, sheenStrength: 0.3, rimWidth: 0.5, bubbles: 0 },
      parts: {
        traySheet: { colors: ['#8fdcd5', '#368e9c', '#b5dfdb'] },
        drainRipples: { off: true },
        glassGlint: { off: true },
        light: { off: true },
      },
    },
    brownToBlue: {
      about: 'A rippling wave sweeps brown silt aside to reveal clear blue water.',
      colors: ['#b3743e', '#754221', '#e4b881'],
      speed: 0.48,
      glow: 0.12,
      params: { edgeStart: 120, thinRate: 0.81, milkDensity: 1.6, waveDetail: 1.2, sheenStrength: 0.55, rimWidth: 0.6, bubbles: 8 },
      parts: {
        traySheet: { colors: ['#51baff', '#1475ed', '#a7ebff'] },
        bubbles: { colors: ['#c1efff', '#68bcff'] },
        drainRipples: { off: true },
        glassGlint: { colors: ['#a7e5ff', '#4cbaff', '#176cda'] },
        light: { off: true },
      },
    },
    stillGlass: {
      about: 'A minimalist crystal-clear rinse draining down from the top with thin emulsion and no trailing drain ribbons.',
      colors: ['#7ce8ff', '#1b5f7a', '#e3fbff'],
      params: { edgeStart: 90, milkDensity: 0.5, sheenStrength: 1.5 },
      parts: { drainRipples: { off: true } },
    },
  },
  source: 'fixer-bath-clearing/gelatin-milk-thinning-at-the-corner',
  build(fx) {
    buildBath(fx, false);
  },
  reduced(fx) {
    buildBath(fx, true);
  },
});
