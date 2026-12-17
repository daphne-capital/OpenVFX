import { bump, defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { atollBreakers, atollLagoon, atollReef, atollSwells } from '../../shapes/ambient-atoll.ts';

type Params = 'radius' | 'rimWidth' | 'swellHeight' | 'breakSpeed' | 'crests' | 'irregular' | 'foam' | 'coral' | 'caustics' | 'spray' | 'glints';

// The atoll is drawn in one square quad on the ground, centred on the effect's origin. In its own units (uv, -1..1) the
// reef's outer edge is R wide each way, and swells are seen out to REACH beyond it; one uv unit is `S` effect units.
const R = 0.48;
const REACH = 0.4;

/** Both versions share one builder; `calm` is the reduced-motion one: one slow swell, no flying spray. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.radius / R;
  const k = Math.sqrt(fx.intensity);
  // Whole numbers, so every swell and every shimmer line closes exactly at the end of the 6 s period.
  const n = calm ? 1 : Math.round(fx.p.breakSpeed);
  const crests = Math.round(fx.p.crests);
  const rim = 0.08 * fx.p.rimWidth;
  // Flat styles draw thin lines poorly, so crests and surf are thicker there.
  const bold = fx.look.solid > 0 ? fx.look.chunk : 1;
  const coast = { r: R, irr: fx.p.irregular, rim };
  // At the stop everything draws in together and is size 0 by the end, so nothing is left as a flat ghost.
  const goes = { size: keys([0, 1], [0.5, 1], [1, 0]), alpha: keys([0, 1], [0.9, 1], [1, 0]) };

  // ---- The reef and the water. The reef flat is a disc of shallows with the lagoon drawn over its middle, so a ring of
  // pale reef shows round deeper water.
  fx.shape(atollReef, { name: 'reef', space: 'ground', size: S, color: 'core', color2: 'primary', color3: 'secondary', glow: 0, p: { ...coast, coral: fx.p.coral }, close: goes });
  fx.shape(atollLagoon, {
    name: 'lagoon', space: 'ground', size: S, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
    p: { ...coast, caustic: fx.p.caustics }, close: goes,
  });

  // ---- Swells run in from open water, build toward the reef edge, break there and push a thinner crest on across the
  // shallows before they die. The breakers burst wide at the moment a swell lands, each stretch of coast a little apart.
  const swell = { ...coast, reach: REACH, crests, n };
  fx.shape(atollSwells, {
    name: 'swells', space: 'ground', size: S, color: 'core', color2: 'primary', glow: 0.8, p: { ...swell, swell: 0.012 * fx.p.swellHeight * bold }, close: goes,
  });
  fx.shape(atollBreakers, {
    name: 'breakers', space: 'ground', size: S, color: 'core', color2: 'accent', glow: 0.9, p: { ...swell, foam: 0.022 * fx.p.foam * bold, lace: 0.3 }, close: goes,
  });

  // ---- Spray thrown off the breakers, and glints on the lagoon. Every life divides the 6 s period.
  fx.sprites({
    name: 'spray', space: 'ground', sprite: 'mote', rate: fx.p.spray * fx.intensity, life: [0.5, 1], from: { shape: 'ring', r: fx.p.radius },
    speed: calm ? 0 : [0.2, 0.9], drag: 2, size: [0.035 * k, 0.07 * k], sizeOver: fade(0.1, 0.5), alphaOver: fade(0.1, 0.5),
    color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });
  fx.sprites({
    name: 'glints', space: 'ground', sprite: 'flare', rate: fx.p.glints * fx.intensity, life: [0.5, 1], from: { shape: 'disc', r: fx.p.radius * 0.7 }, speed: 0,
    size: [0.09 * k, 0.17 * k], sizeOver: bump(0.4), alphaOver: bump(0.4), spin: calm ? 0 : [-2, 2], color: ['core', 'primary'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('rain', { loop: true, volume: 0.3, pitch: 0.6 });
  fx.sound('sparkle', { when: 'stop', volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.maldives-atolls',
  title: 'Atoll ring of breakers',
  category: 'ambient',
  kind: 'reflect',
  objects: ['reef'],
  use: 'A ring reef seen from above, with swells breaking white along its outer edge and pushing crests across the shallows into a turquoise lagoon; place it at the middle of the island and stop it when the scene ends.',
  find: {
    en: ['atoll', 'coral reef', 'lagoon', 'breaking waves', 'reef from above', 'surf', 'ocean swells', 'tropical island', 'maldives'],
    zh: ['环礁', '珊瑚礁', '潟湖', '海浪', '浪花', '热带海岛'],
  },
  events: ['ambient.dust', 'objective'],
  elemental: true,
  timing: 'sustained',
  duration: 6,
  release: 1.2,
  attack: 0.8,
  extent: 3.8,
  extentMax: 6.8,
  source: 'maldives-atolls/ring-of-breakers',
  params: {
    radius: { default: 1.8, min: 1.2, max: 3.2, about: 'Radius of the reef ring in units; the lagoon, swells and sea around it grow with it.' },
    rimWidth: { default: 1, min: 0.5, max: 2, about: 'Width of the shallow reef flat between the breakers and the lagoon.' },
    swellHeight: { default: 1, min: 0.4, max: 2, about: 'Thickness of the swell crests running in; 2 is heavy bands, 0.4 fine lines.' },
    breakSpeed: { default: 2, min: 1, max: 4, about: 'Swells that land on the reef every 6 seconds. Rounded to a whole number.' },
    crests: { default: 3, min: 2, max: 5, about: 'How many swells are in view across the water at once. Rounded to a whole number.' },
    irregular: { default: 0.5, min: 0, max: 1, about: 'How far the reef edge wanders from a circle; 0 is a perfect ring, 1 a lobed, ragged coast.' },
    foam: { default: 1, min: 0.4, max: 2, about: 'Width of the white surf along the reef edge when a swell breaks.' },
    coral: { default: 1, min: 0, max: 1.5, about: 'Amount of dark coral patches on the reef flat; 0 for none.' },
    caustics: { default: 1, min: 0, max: 1.5, about: 'Strength of the bright shimmer lines on the lagoon floor; 0 for none.' },
    spray: { default: 6, min: 0, max: 24, about: 'Specks of spray thrown off the breakers each second; 0 for none.' },
    glints: { default: 3, min: 0, max: 8, about: 'Sun glints twinkling on the lagoon each second; 0 for none.' },
  },
  variants: {
    storm: {
      about: 'A heavy grey-green sea: four big swells every six seconds, wide white surf and flying spray.',
      colors: ['#5fb0c8', '#2a4f66', '#e8f4ff'], params: { breakSpeed: 4, swellHeight: 1.8, foam: 1.7, spray: 22, glints: 0, crests: 4 },
    },
    calm: {
      about: 'A slack, glittering day: one slow low swell, thin surf and many glints on the lagoon.',
      params: { breakSpeed: 1, swellHeight: 0.5, foam: 0.6, spray: 3, glints: 8, caustics: 1.4 },
    },
    blueHole: {
      about: 'A deep sapphire lagoon with a narrow reef flat and almost no coral, for a dive site.',
      colors: ['#1d6fd1', '#08265c', '#a8ecff'], params: { rimWidth: 0.6, coral: 0, caustics: 1.3, irregular: 0.8 },
    },
    shoal: {
      about: 'A wide, coral-studded reef flat in warm sand and green water with quiet surf, for a shallow lagoon.',
      colors: ['#7de8b0', '#2c9a6a', '#fff0b8'], params: { rimWidth: 1.9, coral: 1.5, swellHeight: 0.6, breakSpeed: 1, foam: 0.7, radius: 2.6 },
    },
    islet: {
      about: 'A small round atoll with a hard-edged ring, only the reef and breakers, no lagoon shimmer, spray or glints.',
      params: { radius: 1.3, irregular: 0, caustics: 0 },
      parts: { spray: { off: true }, glints: { off: true } },
    },
    goldSandWave: {
      about: 'Gold-crested waves and gilded foam breaking across a warm sandy shoal with golden spray.',
      colors: ['#f0b418', '#754d16', '#ffd700'],
      glow: 1.25,
      params: { radius: 2.2, rimWidth: 2, coral: 0, caustics: 0, swellHeight: 1.8, foam: 2, breakSpeed: 3, crests: 3, irregular: 0.7, spray: 20, glints: 4 },
      parts: {
        reef: { colors: ['#c28e46', '#7d5220', '#d9b372'], brightness: 0.68, saturation: 1.15 },
        lagoon: { off: true },
        swells: { colors: ['#ffc81a', '#b87408', '#fff08a'], brightness: 1.2 },
        breakers: { colors: ['#ffd700', '#d98f06', '#fff8b8'], brightness: 1.25 },
      },
    },
    thunderRipples: {
      about: 'Rapid, trembling concentric water ripples shimmering across a dark storm surface with no reef or spray.',
      colors: ['#6bb5e8', '#1d3c5c', '#dff2ff'],
      speed: 2.5,
      glow: 1.2,
      params: { radius: 2.2, rimWidth: 0.5, swellHeight: 0.55, breakSpeed: 4, crests: 5, irregular: 0.04, foam: 0.55, coral: 0, caustics: 0, spray: 0, glints: 0 },
      parts: {
        reef: { off: true },
        lagoon: { off: true },
        spray: { off: true },
        glints: { off: true },
      },
    },
    calmWaveReflection: {
      about: 'A calm ocean expanse with slow, glassy swells, shimmering caustic light reflections and twinkling sun glints with no reef or surf.',
      colors: ['#8ce0ff', '#10446e', '#d8f6ff'],
      intensity: 1.35,
      glow: 1.2,
      params: { radius: 2.1, rimWidth: 0.5, swellHeight: 0.8, breakSpeed: 1, crests: 5, irregular: 0.14, foam: 0.4, coral: 0, caustics: 1.5, spray: 0, glints: 8 },
      parts: {
        reef: { off: true },
        breakers: { off: true },
        spray: { off: true },
        lagoon: { colors: ['#d6f6ff', '#175b8c', '#07223d'], size: 1.75, brightness: 1.1 },
        swells: { colors: ['#88d6fa', '#1e699c', '#e6f8ff'], brightness: 0.95 },
        glints: { colors: ['#f0fbff', '#b0e6ff', '#ffffff'], size: 1.65, brightness: 1.3 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
