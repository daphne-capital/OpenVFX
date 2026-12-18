import { defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { lampBeam, smokerSpire } from '../../shapes/shadow-abyss.ts';

const UP = Math.PI / 2;
/** One breath of the vent. 2 s is a whole number of drawings in toon (15 a second) and pixel (12 a second). */
const PERIOD = 2;
/** Seconds the plume takes to thin out and the chimney to settle after stop(). */
const RELEASE = 0.9;
/** The longest a puff of smoke lives: one period, so the stream closes on itself. */
const LIFE = PERIOD;
/** Half-width of the beam's quad and how far the lamp stands to the left of the chimney, in units. */
const SPAN = 2.8;

export default defineEffect({
  id: 'shadow.abyss',
  title: 'Black smoker',
  category: 'shadow',
  kind: 'vapour',
  objects: ['spire'],
  use: 'A deep-sea hydrothermal vent for an underwater or abyss scene: play it at the foot of the chimney on the sea floor, and stop it to let the plume thin away.',
  find: {
    en: ['black smoker', 'hydrothermal vent', 'deep sea vent', 'abyss', 'undersea chimney', 'smoke plume', 'underwater lamp beam', 'seafloor vent', 'ocean floor'],
    zh: ['黑烟囱', '深海热泉', '海底热液喷口', '深渊', '海底烟柱', '深海'],
  },
  events: ['weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: 3.5,
  // The chimney stands on the origin; the plume climbs above it.
  center: [0, 2.9],
  // Tallest chimney and tallest plume together, with the plume at its widest.
  extentMax: 6.4,
  params: {
    ventHeight: { default: 2, min: 1.2, max: 3, about: 'Height of the chimney above the sea floor, in units; the plume starts at its lip.' },
    plumeRise: { default: 3.5, min: 2, max: 5, about: 'How far the plume climbs above the chimney, in units.' },
    plumeOpacity: { default: 0.85, min: 0.25, max: 1, about: 'How thick and dark the plume is: 0.25 a thin haze, 1 solid black smoke.' },
    plumeWidth: { default: 1, min: 0.6, max: 1.7, about: 'How wide the plume spreads and how big its puffs are, as a share of the usual.' },
    flow: { default: 1, min: 0.4, max: 2.2, about: 'How fast the superheated water pours out: puffs per second, as a share of the usual.' },
    beamAngle: { default: 26, min: 6, max: 58, about: 'Angle of the lamp\'s beam above level, in degrees: low it skims the chimney, high it climbs through the plume.' },
    beamStrength: { default: 1, min: 0.35, max: 1.6, about: 'How bright the beam is where it crosses the cloud.' },
    jets: { default: 14, min: 0, max: 30, about: 'Sparks of hot water leaping out of the vent each second; 0 for none.' },
    flecks: { default: 12, min: 0, max: 30, about: 'Specks of drifting sea snow in the light each second; 0 for none.' },
    roughness: { default: 1, min: 0.2, max: 2, about: 'How ragged the chimney\'s rock is: 0.2 smooth, 2 jagged and crusted.' },
  },
  variants: {
    sulphur: {
      about: 'A sulphur vent: yellow smoke from a pale crusted chimney under a warm lamp.',
      colors: ['#ffd24a', '#c9962a', '#fff2a0', '#fff8d0'], params: { plumeOpacity: 0.7, roughness: 1.6, flow: 1.3 },
    },
    smoldering: {
      about: 'A glowing vent on a lava seam: a short, dense plume with a swarm of hot sparks.',
      colors: ['#ff6a2a', '#7a1a10', '#ffb347', '#fff0c0'], params: { ventHeight: 1.4, plumeRise: 2.4, jets: 30, plumeOpacity: 1 },
    },
    wisp: {
      about: 'A dying vent: a thin, slow haze rising from a tall spire, with no jets.',
      params: { plumeOpacity: 0.3, flow: 0.5, jets: 0, plumeWidth: 0.7, ventHeight: 2.8 }, parts: { flecks: { speed: 0.5 } },
    },
    geyser: {
      about: 'A raging vent: a wide, tall, thick column under a steep beam.',
      params: { plumeRise: 5, plumeWidth: 1.5, flow: 2, beamAngle: 50, plumeOpacity: 1 },
    },
    tidalShadow: {
      about: 'A dark blue underwater shadow sways among drifting specks of sea snow.',
      colors: ['#76bac5', '#061628', '#104458', '#b2e7ed'], speed: 0.52, scale: 1.35, glow: 0,
      params: { ventHeight: 1.8, plumeRise: 2, plumeWidth: 1.7, plumeOpacity: 0.48, flow: 0.75, jets: 0, flecks: 12 },
      parts: { plume: { size: 1.25 }, spire: { off: true }, vent: { off: true }, beam: { off: true }, lamp: { off: true } },
    },
    seaDrift: {
      about: 'A low plume of charcoal smoke rises and curls downwind over the sea.',
      colors: ['#597889', '#121b29', '#425568', '#a2c1ca'], speed: 0.62, wind: 1.65, gravity: 0.35, glow: 0,
      params: { ventHeight: 1.2, plumeRise: 2, plumeWidth: 1.55, plumeOpacity: 0.92, flow: 1.25, jets: 0, flecks: 0 },
      parts: { spire: { off: true }, vent: { off: true }, beam: { off: true }, lamp: { off: true } },
    },
    dark: {
      about: 'Lamp off: the beam and the sea snow are gone and only the black plume is left.',
      parts: { beam: { off: true }, flecks: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const { ventHeight: vent, plumeRise: rise, plumeWidth: wide } = fx.p;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const top = vent + rise;
    // The plume's black is the theme's own `dark`; a game that recolours the plume gets its colours instead.
    const smoke: readonly Role[] = fx.recoloured('plume') ? ['secondary', 'accent', 'secondary'] : soft ? ['dark', 'secondary', 'dark'] : ['dark'];
    const fumeSize = (flat ? 1.15 : 1) * wide;

    // ---- the chimney: layered rock with a hot lip, standing on the sea floor
    const spireH = vent * 0.5 + 0.15;
    fx.shape(smokerSpire, {
      name: 'spire', pos: [0, spireH - 0.15], size: [2, spireH],
      color: 'secondary', color2: 'accent', color3: 'core',
      p: {
        top: (vent * 0.5) / spireH, grow: 1, base: 0.55 + 0.08 * vent, tip: 0.2 + 0.05 * vent,
        mound: 0.55, rough: fx.p.roughness, bands: 5, heat: 1,
      },
      close: { size: keys([0, 1], [0.8, 1], [1, 0]), p: { grow: keys([0, 1], [0.12, 0.95], [0.8, 0]) } },
    });

    // ---- the vent's mouth: where the water comes out
    const hot = pulse(1);
    if (soft) {
      fx.shape(glow, {
        name: 'vent', pos: [0, vent + 0.1], size: [0.9, 0.6], color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => 0.3 + 0.2 * hot(u), p: { power: 1.5 },
      });
    } else {
      fx.shape(disc, {
        name: 'vent', pos: [0, vent + 0.05], size: [0.34 * chunk, 0.18 * chunk], color: 'core', color2: 'accent', glow: 0,
        close: { size: keys([0, 1], [0.5, 0]) },
      });
    }

    // The lamp's beam. In soft themes it lights the cloud, so it is drawn over the plume; flat themes have no see-through
    // light, so there it is a solid wedge laid behind the smoke.
    const lamp = (): void => {
      const mid = top / 2 + 0.1;
      const hh = top / 2 + 0.6;
      fx.shape(lampBeam, {
        name: 'beam', pos: [0, mid], size: [SPAN, hh], color: 'primary', color2: 'core', glow: 1,
        alpha: (u) => 0.85 + 0.15 * Math.sin(u * 6.2832),
        p: {
          lx: -SPAN * 0.95, ly: vent - 0.2 - mid, ang: (fx.p.beamAngle * Math.PI) / 180, half: soft ? 0.17 : 0.12, reach: 2 * SPAN + 1,
          vy: vent - mid, rise: rise, col: 0.5 * wide + 0.2, flare: 0.32 * wide, amb: soft ? 0.22 : 1, strength: fx.p.beamStrength * (soft ? 0.65 : 1),
          fade: soft ? 0.75 : 0.3, cut: soft ? 0.28 : 0.45,
        },
        close: { size: keys([0, 1], [0.6, 1], [1, 0]), p: { strength: keys([0, 1], [0.55, 0]) } },
      });
    };

    if (flat) lamp();

    // ---- the plume: black smoke that rises on its own heat, spreads and cools
    // A puff leaves the lip on a launch and a buoyant (negative) gravity, which a game's `gravity` scales; it reaches
    // `plumeRise` at the end of an average life.
    const meanLife = 0.8 * LIFE;
    const launch = (0.5 * rise) / meanLife;
    const buoy = rise / (meanLife * meanLife);
    fx.sprites({
      name: 'plume', sprite: 'puff', rate: 18 * fx.p.flow * n, life: [0.6 * LIFE, LIFE],
      from: { shape: 'disc', r: 0.18 * wide, at: [0, vent + 0.1] }, dir: UP, spread: 0.3 * Math.sqrt(wide), speed: [0.75 * launch, 1.1 * launch],
      gravity: -buoy, drag: 0.1,
      size: [0.4 * fumeSize, 0.65 * fumeSize], sizeOver: keys([0, 0.5], [0.35, 1], [1, 2]), aspect: [1, 1.2],
      rot: [0, 6.28], spin: [-0.4, 0.4], alpha: fx.p.plumeOpacity, alphaOver: pix ? undefined : fade(0.12, 0.45), wobble: { amp: 0.12 * wide, freq: 0.9 },
      color: smoke, glow: soft ? 0.18 : 0, close: { size: keys([0, 1], [0.4, 0]) },
    });

    if (!flat) lamp();

    // ---- jets of superheated water, hot enough to glow
    fx.sprites({
      name: 'jets', sprite: 'mote', rate: fx.p.jets * n, life: [0.3, 0.6],
      from: { shape: 'disc', r: 0.14, at: [0, vent + 0.1] }, dir: UP, spread: 0.45, speed: [1.6, 3], gravity: -1.2, drag: 0.8,
      size: [0.05, 0.09], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['core', 'accent', 'accent'], glow: 1,
      close: { size: keys([0, 1], [0.4, 0]) },
    });

    // ---- sea snow drifting through the light
    fx.sprites({
      name: 'flecks', sprite: 'mote', rate: fx.p.flecks * n, life: [1, LIFE],
      from: { shape: 'box', w: 2 * SPAN, h: top * 0.9, at: [0, top * 0.5 + 0.2] }, dir: -UP, spread: 1.5, speed: [0.05, 0.25], gravity: 0.12, drag: 0.5,
      size: [0.035, 0.065], sizeOver: keys([0, 0.2], [0.2, 1], [0.8, 1], [1, 0]), color: ['primary', 'accent', 'primary'], glow: 1,
      wobble: { amp: 0.06, freq: 0.7 }, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({ name: 'lamp', pos: [-SPAN * 0.9, vent], color: 'primary', intensity: (u) => fx.p.beamStrength * (0.75 + 0.1 * Math.sin(u * 6.2832)), radius: 4 });
    fx.sound('rain', { loop: true, volume: 0.35 });
  },
});
