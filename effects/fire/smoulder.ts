import { defineEffect, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { emberAsh, emberGlow } from '../../shapes/smoulder.ts';

type Params = 'area' | 'smoke' | 'sparks' | 'coals' | 'heat' | 'breath' | 'smokeRise' | 'curl';

const UP = Math.PI / 2;
/** 3 seconds: whole frames in toon (45 at 15 fps) and pixel (36 at 12 fps), and divides cleanly by 1.5 s and 1.0 s lives. */
const PERIOD = 3;
/** Release duration after stop(): embers visibly dim down to dark charred coals, then clear cleanly. */
const RELEASE = 0.85;
/** Outer radius of the bed inside its quad, leaving room for ragged coal edges and soft bloom. */
const BED_RADIUS = 0.78;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.area;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const coals = fx.p.coals;
  const heat = fx.p.heat;
  const breath = calm ? fx.p.breath * 0.45 : fx.p.breath;
  const rise = fx.p.smokeRise;
  const curl = calm ? 0 : fx.p.curl;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const quad = R / BED_RADIUS;
  // On light backgrounds some themes turn core into deep ink; fall back to accent if core is darker than primary.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'accent';

  // Close curves: glowing embers dim to dark over 0..0.54 first, then the cooled charred bed clears cleanly.
  const dimHeat = keys([0, 1], [0.52, 0], [1, 0]);
  const emberCloseSize = keys([0, 1], [0.54, 1], [0.64, 0], [1, 0]);
  const ashCloseRadius = keys([0, 1], [0.52, 1], [0.78, 0], [1, 0]);
  const ashCloseSize = keys([0, 1], [0.76, 1], [0.86, 0], [1, 0]);
  const shrinkParticle = { size: keys([0, 1], [0.42, 0]) };

  // Keep both the hot spots and the softer light responsive across the full range.
  const depth = 2 * breath / (1 + breath);
  const bedParams = { radius: BED_RADIUS, coals, heat, breath, breeze: calm ? 0 : 1 };

  // ---- Low warm floor glow behind the ember bed (glowing themes only)
  if (soft) {
    const breathe = pulse(1);
    fx.shape(glow, {
      name: 'glow', space: 'ground', size: R * 1.48,
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => (0.2 + 0.12 * depth * breathe(u)) * Math.min(1.2, heat),
      p: { power: 1.8 },
      close: { alpha: keys([0, 1], [0.55, 0], [1, 0]), size: keys([0, 1], [0.62, 0], [1, 0]) },
    });
  }

  // ---- Charred floor bed of coals and smouldering crevices (dims to dark ash on stop)
  fx.shape(emberAsh, {
    name: 'char', space: 'ground', size: quad,
    color: 'secondary', color2: fx.recoloured('char') ? 'accent' : 'dark', color3: 'primary', glow: 0.12,
    p: { ...bedParams, shade: fx.recoloured('char') ? 0.36 : 1 },
    close: { size: ashCloseSize, p: { heat: dimHeat, radius: ashCloseRadius } },
  });

  // ---- Breathing incandescent ember pockets and hot cracks over the charred bed
  fx.shape(emberGlow, {
    name: 'embers', space: 'ground', size: quad,
    color: 'primary', color2: 'accent', color3: hot, glow: 0.85,
    p: bedParams,
    close: { size: emberCloseSize, p: { heat: dimHeat } },
  });

  // ---- Thin curling wisps of smoke rising from three discrete spots on the ember bed
  // Slender sinuous ribbons carry the graceful curling wisp silhouette; rising puffs respond to gravity/wind.
  // Max puff life 1.5 s divides PERIOD (3 s) cleanly.
  const smokeRate = fx.p.smoke * n;
  const puffScale = 1 / Math.sqrt(chunk);
  // Flat themes keep alpha 1 and leave by shrinking/thinning, avoiding toon ghosts and pixel checkerboards.
  const smokeAlpha = flat ? 1 : 0.56;
  const smokeAlphaOver = pix ? undefined : flat ? fade(0.05, 0.12) : fade(0.18, 0.48);
  const smokeSizeOver = flat
    ? keys([0, 0.3], [0.22, 1], [0.68, 0.65], [0.92, 0.22], [1, 0])
    : keys([0, 0.35], [0.3, 1], [0.85, 1.35], [1, 1.0]);

  // Three deterministic vent spots across the coal bed (derived from fx.rand once per play).
  const spots: readonly [number, number, number][] = [
    [(fx.rand.next() - 0.5) * 0.45 * R, (fx.rand.next() - 0.5) * 0.2 * R + 0.04, fx.rand.next() * TAU],
    [(fx.rand.next() * 0.36 + 0.2) * R, (fx.rand.next() - 0.5) * 0.2 * R + 0.02, fx.rand.next() * TAU],
    [-(fx.rand.next() * 0.36 + 0.2) * R, (fx.rand.next() - 0.5) * 0.2 * R + 0.02, fx.rand.next() * TAU],
  ];
  const smokeAmt = Math.min(1.6, fx.p.smoke / 7) * Math.min(1.5, k);
  // Thin width to 0 first (zero flat-theme ghosts), then drop alpha so ribbons report 0% at end of release.
  const wispClose = { size: keys([0, 1], [0.55, 0], [1, 0]), alpha: keys([0, 1], [0.56, 1], [0.68, 0], [1, 0]) };
  for (let idx = 0; idx < spots.length; idx += 1) {
    const spot = spots[idx];
    if (spot) {
      const [sx, sy, ph] = spot;
      // Slender curling wisp ribbon (only when smoke > 0). Loops seamlessly over PERIOD via integer cycle on u.
      if (fx.p.smoke > 0) {
        const h = (1.1 + 0.26 * (idx === 0 ? 1 : 0.6)) * rise * (0.75 + 0.25 * Math.min(1.4, smokeAmt));
        const sway = (0.14 + 0.06 * idx) * curl;
        const wBase = (flat ? 0.085 : 0.12) * (0.65 + 0.35 * Math.min(1.5, smokeAmt));
        fx.ribbon({
          name: 'smoke',
          segments: 10,
          path: (s, u) => {
            const wave = Math.sin(u * TAU - s * 4.2 + ph) * sway * s;
            const drift = Math.sin(u * TAU * 2 - s * 6.5 + ph * 1.7) * sway * 0.32 * s * s;
            return [sx + wave + drift, sy + s * h];
          },
          width: (u) => wBase * (0.82 + 0.18 * Math.sin(u * TAU + ph)),
          taper: (s) => Math.sin(s * Math.PI) * (1 - 0.35 * s),
          color: fx.recoloured('smoke') ? ['secondary', 'accent', 'primary'] : ['secondary', 'secondary', 'dark'],
          alpha: flat ? 1 : 0.46,
          glow: soft ? 0.3 : 0,
          close: wispClose,
        });
      }
      fx.sprites({
        name: 'smoke', sprite: 'puff', rate: smokeRate / 3, life: [1.05, 1.5],
        from: { shape: 'disc', r: 0.1 * R, at: [sx, sy] }, dir: UP, spread: 0.2,
        speed: [0.5 * rise, 0.8 * rise], gravity: -0.78 * rise, drag: 0.65,
        size: [0.11 * puffScale * (soft ? 1.3 : 1), 0.19 * puffScale * (soft ? 1.3 : 1)], sizeOver: smokeSizeOver,
        rot: [0, TAU], spin: calm ? 0 : [-0.85, 0.85],
        wobble: curl > 0 ? { amp: 0.2 * curl, freq: 1.35 } : undefined,
        color: fx.recoloured('smoke') ? ['secondary', 'accent', 'primary'] : ['secondary', 'secondary', 'dark'], alpha: smokeAlpha, alphaOver: smokeAlphaOver,
        glow: soft ? 0.26 : 0.04, close: shrinkParticle,
      });
    }
  }

  // ---- Occasional ember pops sending a bright spark arcing upward (no flames at all)
  // Max life 1.0 s divides PERIOD (3 s) cleanly. Real downward gravity arcs each popped spark naturally.
  const sparkRate = fx.p.sparks * n;
  const sparkSizeOver = pix
    ? keys([0, 0.6], [0.16, 1], [0.74, 0.8], [1, 0])
    : keys([0, 0.45], [0.15, 1], [0.75, 0.7], [1, 0]);
  const sparkAlphaOver = pix ? undefined : fade(0.05, 0.35);

  fx.sprites({
    name: 'sparks', sprite: 'spark', rate: sparkRate, life: [0.55, 1.0],
    from: { shape: 'disc', r: R * 0.72, at: [0, 0.04] }, dir: UP, spread: 0.65,
    speed: [1.7 * rise, 2.75 * rise], gravity: 2.6, drag: 1.05,
    size: [0.06, 0.1], aspect: [1.8, 3.0], rot: 'velocity',
    sizeOver: sparkSizeOver, alphaOver: sparkAlphaOver,
    color: [hot, 'accent', 'primary'], glow: 1, close: shrinkParticle,
  });
  // Crisp pinpoint ember pop flash right on the coal bed where a coal crackles.
  // Max life 0.375 s divides PERIOD (3 s / 0.375 s = 8) cleanly.
  fx.sprites({
    name: 'sparks', sprite: 'flare', rate: sparkRate * 0.65, life: [0.22, 0.375],
    from: { shape: 'disc', r: R * 0.68, at: [0, 0.03] }, dir: UP, spread: 0.8,
    speed: [0.15, 0.45], gravity: -0.35, drag: 2.5,
    size: [0.11 * (soft ? 1.35 : 1), 0.18 * (soft ? 1.35 : 1)],
    sizeOver: pix ? keys([0, 0.6], [0.25, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.2], [0.25, 1], [1, 0]),
    alphaOver: pix ? undefined : fade(0.08, 0.4), rot: [0, 1.5], spin: calm ? 0 : [-2, 2],
    color: [hot, 'accent'], glow: 1, close: shrinkParticle,
  });

  // ---- Dying curl of smoke on stop as the coals dim to dark
  if (fx.p.smoke > 0) {
    fx.sprites({
      name: 'smoke', when: 'stop', sprite: 'puff', count: Math.max(2, Math.round(fx.p.smoke * 0.45 * k)), emit: 0.18,
      life: [0.35, 0.52], from: { shape: 'disc', r: R * 0.55, at: [0, 0.05] }, dir: UP, spread: 0.35,
      speed: [0.55 * rise, 0.95 * rise], gravity: -0.75 * rise, drag: 0.55,
      size: [0.14 * puffScale * (soft ? 1.2 : 1), 0.22 * puffScale * (soft ? 1.2 : 1)],
      sizeOver: keys([0, 0.5], [0.25, 1], [0.75, 0.5], [1, 0]),
      rot: [0, TAU], wobble: curl > 0 ? { amp: 0.16 * curl, freq: 1.4 } : undefined,
      color: fx.recoloured('smoke') ? ['secondary', 'primary', 'accent'] : ['secondary', 'dark', 'dark'], alpha: smokeAlpha, alphaOver: flat ? undefined : fade(0.1, 0.45),
      glow: soft ? 0.18 : 0.04,
    });
  }

  // ---- Warm slowly breathing low firelight over the ember bed
  fx.light({
    name: 'light', pos: [0, 0.25], color: 'primary',
    intensity: (u) => (0.55 + 0.25 * depth * Math.cos(u * TAU)) * Math.min(1.2, heat),
    radius: R * 2.8,
    close: { alpha: keys([0, 1], [0.55, 0], [1, 0]) },
  });

  // ---- Subtle crackling ember sounds and gentle dying hiss on stop
  fx.feel({ shake: 0.015 });
  fx.sound('pop', { at: 0.25, volume: 0.32, pitch: 1.35 });
  fx.sound('sparkle', { at: 1.55, volume: 0.22, pitch: 0.75 });
  fx.sound('whoosh', { when: 'stop', volume: 0.38, pitch: 0.6 });
}

export default defineEffect({
  id: 'fire.smoulder',
  title: 'Smouldering embers',
  category: 'fire',
  use: 'The glowing remains of a fire on the floor, with slowly breathing coals, thin curling smoke and occasional popping sparks but no flames. Place at floor level and stop when the fire dies out.',
  find: {
    en: ['smoulder', 'smoldering', 'embers', 'coals', 'charcoal', 'dying fire', 'campfire remains', 'ash bed', 'glowing coals'],
    zh: ['余烬', '阴燃', '炭火', '炭床', '火星', '熄灭的火'],
  },
  events: ['fire.burn'],
  timing: 'loop',
  duration: PERIOD,
  attack: 0,
  release: RELEASE,
  extent: 2.35,
  center: [0, 0.5],
  // At max area (2.2) the ground bed quad reaches 2.82 units; at max smokeRise (1.6) with fire lift wisps reach ~3.4.
  extentMax: 3.7,
  elemental: true,
  params: {
    area: { default: 1.15, min: 0.55, max: 2.2, about: 'Radius of the smouldering ember bed on the floor, in units.' },
    smoke: { default: 7, min: 0, max: 20, about: 'Thin smoke wisps rising and curling from the coals per second; 0 for none.' },
    sparks: { default: 4, min: 0, max: 14, about: 'Popping ember sparks leaping up from the bed per second; 0 for none.' },
    coals: { default: 3.2, min: 2, max: 5.5, about: 'Density of the charred coal chunks across the bed: 2 gives big logs, 5.5 fine ash gravel.' },
    heat: { default: 1, min: 0.45, max: 1.6, about: 'How brightly and widely the embers glow between the dark charred coals.' },
    breath: { default: 1, min: 0, max: 2, about: 'How deeply each ember brightens and dims on its slow breathing cycle; 0 holds steady.' },
    smokeRise: { default: 1, min: 0.5, max: 1.6, about: 'How high the curling smoke wisps and popping sparks climb above the bed.' },
    curl: { default: 1, min: 0, max: 2.2, about: 'How strongly the rising smoke wisps sway and curl as they rise; 0 rises straight.' },
  },
  variants: {
    campfire: {
      about: 'A dying campfire: a wide bed of large glowing log-coals with steady curling smoke and crackling sparks.',
      colors: ['#ff8c1a', '#c92a0a', '#ffe066'],
      params: { area: 1.75, coals: 2.4, smoke: 11, sparks: 7, heat: 1.25 },
    },
    dying: {
      about: 'Almost out: a small, dim patch of dark ash with faint red coals, thin smoke and no popping sparks.',
      colors: ['#d9381e', '#6e1107', '#ff9e44'],
      params: { area: 0.75, heat: 0.55, smoke: 3, sparks: 0, breath: 0.6 },
      parts: { glow: { off: true } },
    },
    magma: {
      about: 'Blazing volcanic crust: fiercely glowing molten cracks with intense heat, brisk sparks and no smoke.',
      colors: ['#ff6a00', '#b81000', '#fff078'],
      speed: 1.25,
      params: { area: 1.5, heat: 1.55, breath: 1.6, sparks: 12, smoke: 0 },
    },
    arcane: {
      about: 'Smouldering arcane ash: eerie violet and cyan runic cinders breathing slowly with tall curling mist.',
      colors: ['#b84dff', '#5418c9', '#4df0ff'],
      params: { coals: 4.5, smoke: 12, smokeRise: 1.45, curl: 1.8, sparks: 5 },
    },
    toxic: {
      about: 'Smoking acid coals: sickly green and venomous purple residue venting thick curling fumes.',
      colors: ['#8ce824', '#5c1fa6', '#e6ff5c'],
      params: { smoke: 18, smokeRise: 1.35, curl: 2, sparks: 2, heat: 0.9 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
