import { defineEffect, fall, keys } from '../../core/index.ts';
import { fogBank, fogRings } from '../../shapes/ambient-fogpeel.ts';

const DURATION = 3.6;
/** The cloud's radius inside its quad: the quad is sized so the cloud lands on `radius` units. */
const BODY = 0.88;
/** Share of the play the fog takes to roll in before it can peel. */
const ROLL = 0.06;
/** Share of the play by which the last ring has left the cloud. */
const DONE = 0.97;
/** The least share of the play a ring takes to cross the cloud. */
const CROSS = 0.3;

export default defineEffect({
  id: 'ambient.open-world',
  title: 'Fog peel',
  category: 'ambient',
  kind: 'fog',
  objects: [],
  use: 'Reveal a landscape from a high vantage: a thick cloud over the area pulls back in rings from the spot where the player stands. Place it on the player or on the landmark they have reached.',
  find: {
    en: ['fog peel', 'fog reveal', 'cloud clearing', 'fog of war', 'map reveal', 'mist lifts', 'summit reveal', 'uncover area'],
    zh: ['迷雾散去', '云雾消散', '地图揭示', '战争迷雾', '雾气退去', '登顶'],
  },
  events: ['achievement', 'level.start'],
  timing: 'once',
  duration: DURATION,
  extent: 4.6,
  extentMax: 6.4,
  params: {
    radius: { default: 4, min: 2.5, max: 5.5, about: 'Radius of the fogged area in units: how much of the landscape the cloud hides and the rings uncover.' },
    rings: { default: 4, min: 2, max: 6, about: 'How many rings the cloud pulls back in: 2 is a few wide bands, 6 many narrow steps (a whole number).' },
    density: { default: 0.8, min: 0.3, max: 1, about: 'How thick the fog is: low is a thin mist the scene shows through, 1 a heavy cloud that hides it.' },
    stagger: { default: 0.5, min: 0.1, max: 1, about: 'How far apart in time the rings start: low and they leave together as one wall, high and each waits for the one inside it.' },
    hold: { default: 0.12, min: 0, max: 0.35, about: 'How long the cloud sits unbroken before the first ring moves, as a share of the play: 0 peels at once.' },
    crisp: { default: 0.7, min: 0, max: 1, about: 'How sharp each ring edge is: 0 is a feathered, cloudy edge, 1 a razor-clean circle.' },
    billow: { default: 0.5, min: 0, max: 1, about: 'How ragged the cloud is: 0 a smooth, round bank, 1 a billowing cloud with torn edges.' },
    rimWidth: { default: 0.02, min: 0.008, max: 0.05, about: 'Thickness of the bright line on each ring edge, as a share of the cloud radius.' },
    wisps: { default: 14, min: 4, max: 40, about: 'How many tatters of mist drift off the cloud as the rings pull back.' },
    glints: { default: 10, min: 4, max: 30, about: 'How many bright specks of dew sparkle on the ground the rings have uncovered.' },
  },
  variants: {
    stormfront: { about: 'A heavy dark storm cloud that peels back slowly in a few wide, ragged rings.', colors: ['#59606b', '#2a2f38', '#aab4c2', '#e6eef7'], speed: 0.8, params: { density: 1, rings: 3, billow: 0.9, crisp: 0.4 } },
    sunrise: { about: 'A warm gold morning mist that lifts in many fine, razor-sharp rings.', colors: ['#ffd9a0', '#ff9d5c', '#ffe9c2', '#ffffff'], params: { rings: 6, crisp: 1, density: 0.6, stagger: 0.8 } },
    toxic: { about: 'A sickly green haze that rolls back in soft, feathered, restless rings.', colors: ['#8bd44a', '#3d7a1c', '#d9ff7a', '#f4ffd0'], params: { billow: 1, crisp: 0.15, wisps: 30, density: 0.9 } },
    mini: { about: 'A small, quick puff of cloud over one spot, for a room or a doorway.', scale: 0.5, speed: 1.5, params: { rings: 3, hold: 0 } },
    arcane: { about: 'A violet magic veil: bold glowing rims on every ring and a flurry of lights.', colors: ['#7b4bd8', '#2a1560', '#ff7ad9', '#ffffff'], params: { rimWidth: 0.045, glints: 28, density: 0.7 } },
    mountainWisps: { about: 'Thin, wind-blown alpine cloud wisps that drift apart and clear into open sky.', colors: ['#e8f2fc', '#93b0cc', '#f2f8ff', '#ffffff'], speed: 0.9, stretch: [1.3, 0.68], wind: 4, params: { density: 0.56, rings: 3, billow: 1, crisp: 0, hold: 0.08, stagger: 0.65, wisps: 24 }, parts: { rings: { off: true }, glints: { off: true }, wisps: { size: 1.45, stretch: [1.6, 0.65], colors: ['#c8dcf0', '#83a0bf', '#dae9f7'] } } },
    mistRings: { about: 'A staggered sequence of soft, billowing vapour rings expanding outward in misty waves.', colors: ['#b8d0e3', '#6e8ba6', '#bdd5e8', '#e6f2fa'], speed: 1.25, glow: 1.05, params: { radius: 4.4, rings: 6, stagger: 0.58, hold: 0, crisp: 1, billow: 0.6, rimWidth: 0.05, wisps: 28 }, parts: { fog: { off: true }, glints: { off: true }, wisps: { size: 1.7, colors: ['#9ab7cf', '#607d96', '#cde0ef'] } } },
  },
  source: 'open-world/fog-peel-on-the-spire',
  build(fx) {
    const { radius, density, stagger, hold, crisp, billow, rimWidth, wisps, glints } = fx.p;
    const rings = Math.max(1, Math.min(6, Math.round(fx.p.rings)));
    const start = ROLL + hold;
    const gap = rings > 1 ? Math.min(stagger * 0.14, (DONE - start - CROSS) / (rings - 1)) : 0;
    const trav = DONE - start - (rings - 1) * gap;
    const half = radius / BODY;
    const shared = { fog: BODY, rings, start, gap, trav, billow, crisp };
    const k = Math.sqrt(fx.intensity);

    fx.shape(fogBank, {
      name: 'fog', size: half, color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: keys([0, 0], [ROLL, 1], [0.96, 1], [1, 0]),
      p: { ...shared, density },
    });
    fx.shape(fogRings, {
      name: 'rings', size: half, color: 'accent', color2: 'core', glow: 0.7,
      alpha: keys([0, 0], [ROLL, 1], [0.96, 1], [1, 0]),
      p: { ...shared, width: rimWidth },
    });
    // Tatters of mist torn off as the first rings open, drifting out and up.
    fx.sprites({
      name: 'wisps', sprite: 'puff', count: wisps * fx.intensity, at: start * DURATION, emit: 0.3 * DURATION,
      life: [0.9, 1.4], from: { shape: 'ring', r: 0.42 * radius }, speed: [0.5 * radius / 4, 1.5 * radius / 4], drag: 1.2,
      gravity: -0.9, size: [0.4 * k, 0.9 * k], sizeOver: keys([0, 0.2], [0.35, 1], [1, 0]),
      color: ['primary', 'secondary', 'core'], alpha: 0.7, alphaOver: fall(0.5),
    });
    // Dew on the cleared ground, once the first ring has gone out.
    fx.sprites({
      name: 'glints', sprite: 'mote', count: glints * fx.intensity, at: (start + 0.18) * DURATION, emit: 0.33 * DURATION,
      life: [0.5, 0.9], from: { shape: 'disc', r: 0.4 * radius }, speed: [0, 0.3], drag: 1, gravity: -0.5,
      size: [0.07, 0.13], sizeOver: keys([0, 0], [0.3, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 1,
    });
    fx.signal('cleared', DURATION * (start + trav * 0.7 + (rings - 1) * gap));
    fx.sound('whoosh', { at: start * DURATION, pitch: 0.7, volume: 0.6 });
    fx.sound('sparkle', { at: (start + 0.35) * DURATION, volume: 0.5 });
  },
});
