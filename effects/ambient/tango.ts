import { defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { tangoCouples, tangoTrails } from '../../shapes/ambient-tango.ts';

/** One lap of the line's spacing steps. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// Share of the quad's half-size the floor's rim sits at; the lane is inside it.
const RIM = 0.88;

export default defineEffect({
  id: 'ambient.tango',
  title: 'Tango floor',
  category: 'ambient',
  use: 'A milonga or ballroom scene: couples circle the dance floor in a slow line, each leaving a fading arc of light. Play it on the floor, from above or in the ground plane, and stop it when the music does.',
  find: {
    en: ['tango', 'dance floor', 'couples dancing', 'ballroom', 'milonga', 'dancers circling', 'slow dance', 'line of dancers', 'waltz'],
    zh: ['探戈', '舞池', '双人舞', '舞厅', '情侣共舞', '圆圈舞', '慢舞'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.1,
  // At floorRadius 3 the floor's quad is 3.6 units half-wide, and the dust drifts a little past it.
  extentMax: 3.8,
  params: {
    floorRadius: { default: 1.8, min: 0.8, max: 3, about: 'Radius of the dance floor, in units.' },
    couples: { default: 6, min: 3, max: 8, about: 'Couples in the line. Rounded to a whole number.' },
    lineSpeed: {
      default: 1, min: 1, max: 4,
      about: 'How many couple spacings the line moves every three seconds: 1 is a slow stroll, 4 a brisk turn. Rounded to a whole number so the loop has no seam.',
    },
    coupleGap: { default: 0.2, min: 0.1, max: 0.36, about: 'Distance between the two partners, as a share of the floor radius.' },
    trail: { default: 0.7, min: 0.2, max: 0.95, about: 'Length of the arc each couple leaves, as a share of the space between couples: 0.95 almost reaches the next pair.' },
    dotSize: { default: 1, min: 0.6, max: 2, about: 'Size of each dancer; 2 is twice as big.' },
    lane: { default: 0.7, min: 0.45, max: 0.8, about: 'How far from the middle the couples circle, as a share of the floor radius: low circles a small ring, high hugs the rim.' },
    rim: { default: 1, min: 0.5, max: 2, about: 'Width of the ring that marks the edge of the floor, as a share of the usual width.' },
    dust: { default: 8, min: 0, max: 24, about: 'Motes of light drifting up from the floor each second; 0 for none.' },
  },
  variants: {
    milonga: {
      about: 'A warm, smoky milonga: amber light, a slow line of many couples and long fading arcs.',
      colors: ['#ff9a3c', '#c2261f', '#ffd9a0'], params: { couples: 8, trail: 0.9, lineSpeed: 1, dust: 14 },
    },
    waltz: {
      about: 'A quick, bright waltz: few couples spinning fast on a wide lane with short arcs.',
      colors: ['#7fd4ff', '#a98bff', '#ffffff'], params: { couples: 4, lineSpeed: 3, trail: 0.4, lane: 0.78, dotSize: 1.3 },
    },
    intimate: {
      about: 'A small, close floor: three couples held tight on a narrow lane, with long arcs and no dust.',
      params: { floorRadius: 1.3, couples: 3, coupleGap: 0.14, lane: 0.6, dotSize: 1.8, rim: 1, trail: 0.85, dust: 0 },
    },
    bare: {
      about: 'Only the couples and their arcs: the floor ring and the dust are switched off, for a floor drawn by the game.',
      parts: { floor: { off: true }, dust: { off: true } }, params: { trail: 0.85 },
    },
    ghosts: {
      about: 'A pale haunted ballroom: a wide, thin-rimmed floor, long arcs and drifting motes.',
      colors: ['#b8f0e0', '#6a8cff', '#f0fbff'], params: { floorRadius: 2.6, trail: 0.95, rim: 0.6, dust: 20, lineSpeed: 1, dotSize: 0.8 },
    },
  },
  build(fx) {
    const R = fx.p.floorRadius;
    const n = fx.intensity;
    const couples = Math.round(fx.p.couples);
    const steps = Math.round(fx.p.lineSpeed);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    // Hard-edged themes draw marks bigger: the dancers and the rim follow so they do not break up.
    const chunk = Math.sqrt(fx.look.chunk);
    // The quad is a little wider than the floor so the rim's glow is not cut off; the shape's own numbers are shares of it.
    const Q = R * 1.25;
    const lane = fx.p.lane * RIM;
    const gap = fx.p.coupleGap * RIM;
    // The floor draws in at the end, solid, and is gone once under a third of its size.
    const closeIn = (e: number): number => {
      const k = e < 0.1 ? 1 + 0.04 * ease.out(e / 0.1) : 1.04 * (1 - ease.in(Math.min(1, (e - 0.1) / 0.8)));
      return flat && k < 0.3 ? 0 : k;
    };
    const shut = { close: { size: closeIn } };
    const breathe = pulse(1);
    const dance = {
      count: couples, steps, lane, gap,
    };

    // The rim of the floor, and in soft themes a faint pool of light inside it.
    if (soft) {
      fx.shape(glow, {
        name: 'floor', space: 'ground', size: Q * 1.05, color: 'secondary', color2: 'primary', glow: 1,
        alpha: (u) => 0.1 + 0.05 * breathe(u), p: { power: 1.6 }, ...shut,
      });
    }
    if (flat) {
      fx.shape(solidRing, {
        name: 'floor', space: 'ground', size: Q, color: 'secondary', color2: 'accent', glow: 0,
        p: { radius: RIM, width: 0.05 * fx.p.rim * chunk }, ...shut,
      });
    } else {
      fx.shape(ring, {
        name: 'floor', space: 'ground', size: Q, color: 'secondary', color2: 'accent', glow: 0.7, alpha: 0.7,
        p: { radius: RIM, width: 0.035 * fx.p.rim, bloom: 0.6 }, ...shut,
      });
    }

    // The arc each couple leaves, then the couples on top of it. Both turn together, a whole spacing of the line
    // times lineSpeed every period.
    fx.shape(tangoTrails, {
      name: 'trails', space: 'ground', size: Q, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.8,
      p: { ...dance, trail: fx.p.trail, bloom: 1 }, ...shut,
    });
    fx.shape(tangoCouples, {
      name: 'couples', space: 'ground', size: Q, color: 'primary', color2: 'accent', color3: 'core', glow: 1,
      p: { ...dance, dot: fx.p.dotSize * (pix ? 1.3 : flat ? chunk : 1.1), bloom: 1 }, ...shut,
    });

    // Motes of light drifting up off the floor. Their lives divide the period so the loop closes; they rise on a
    // buoyant (negative) gravity that a game's gravity scales.
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * n, life: [0.75, 1.5],
      from: { shape: 'disc', r: 0.8 * R, at: [0, -0.1 * R] }, dir: Math.PI / 2, spread: 0.5, speed: [0.2, 0.5], gravity: -0.35, drag: 0.3,
      size: [0.05, 0.1], sizeOver: flat ? keys([0, 0.6], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.6], [0.2, 1], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.15, 0.5), color: ['core', 'primary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });
    fx.light({ name: 'light', pos: [0, 0], color: 'primary', intensity: (u) => 0.45 + 0.15 * breathe(u), radius: 2 * R + 1 });

    fx.sound('sweep', { volume: 0.4 });
    fx.sound('pop', { when: 'stop', volume: 0.4 });
  },
});
