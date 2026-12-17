import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';

const UP = Math.PI / 2;
/** One full round of exhaust. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 2;
// Seconds the ending takes after stop(): the last puffs shrink away as they rise.
const RELEASE = 0.9;

export default defineEffect({
  id: 'tech.railways',
  title: 'Boiler breath',
  category: 'tech',
  kind: 'vapour',
  objects: [],
  source: 'railways/breath-of-the-boiler',
  use: 'A steam locomotive, boiler or steam vent stands idling. Play it at the foot of the chimney and stop it when the engine is shut down; the plume rises along +y and bends with the game\'s wind.',
  find: {
    en: ['steam locomotive', 'boiler breath', 'steam plume', 'chimney steam', 'train smoke', 'exhaust puff', 'steam engine idle', 'safety valve', 'steam vent'],
    zh: ['蒸汽机车', '锅炉蒸汽', '烟囱蒸汽', '排气', '安全阀', '蒸汽喷发'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 3,
  center: [0, 2.4],
  // At stackHeight 5 with the widest, most swollen puffs and the tallest wisps the plume climbs to about 6.5 units.
  extentMax: 6.2,
  elemental: true,
  params: {
    plumeDensity: { default: 10, min: 4, max: 20, about: 'How many puffs each exhaust beat sends up: few is a thin column, many is thick and white.' },
    stackHeight: { default: 3, min: 1.5, max: 5, about: 'How high the column climbs before it thins away, in units.' },
    exhaustRate: { default: 3, min: 1, max: 6, about: 'Exhaust beats in each two seconds. Rounded to a whole number so the loop joins up.' },
    plumeWidth: { default: 1, min: 0.5, max: 1.6, about: 'How wide each puff starts: 0.5 a pencil-thin jet, 1.6 a fat cloud.' },
    billow: { default: 2.2, min: 1.3, max: 3.2, about: 'How much each puff swells as it rises: low keeps a tight column, high fans it into a cloud.' },
    wisps: { default: 6, min: 0, max: 14, about: 'How many pale thinned-out wisps hang at the top of each beat; 0 for none.' },
    valve: { default: 4, min: 0, max: 8, about: 'How many times the safety valve ticks out a thin spurt of steam in each two seconds; 0 for none.' },
    lean: { default: 0, min: -1, max: 1, about: 'How far the column leans sideways: negative left, positive right, 0 straight up.' },
  },
  variants: {
    coal: {
      about: 'A coal-fired engine: dense, dirty grey smoke, thicker and slower, with a hot glow at the foot.',
      colors: { primary: '#5b5e66', secondary: '#2d2f35', accent: '#8a8d95', core: '#aeb1b8' },
      params: { plumeDensity: 16, billow: 3, plumeWidth: 1.3 }, parts: { valve: { off: true } },
    },
    idle: {
      about: 'An engine ticking over: one lazy beat at a time, a low column and a single tick of the valve.',
      params: { exhaustRate: 1, stackHeight: 2, plumeDensity: 7, valve: 2, wisps: 3 },
    },
    express: {
      about: 'A hard-working express: fast beats climbing high, with a leaning column and many ticking valves.',
      params: { exhaustRate: 6, stackHeight: 4.5, plumeDensity: 12, lean: 0.6, valve: 8 }, speed: 1.2,
    },
    toy: {
      about: 'A toy train: tiny, bright puffs in pastel colours, with no wisps.',
      scale: 0.7, colors: ['#ff2d8a', '#1f8fff', '#ffa600'], params: { plumeDensity: 6, exhaustRate: 4, billow: 1.6 }, parts: { wisps: { off: true } },
    },
    lowSteam: {
      about: 'A low, broad veil of grey steam rising slowly from a warm floor or bed of grain.',
      colors: { primary: '#84888e', secondary: '#a4a8ae', accent: '#c0c4ca', core: '#686c72' },
      stretch: [1.9, 0.65], speed: 0.6, intensity: 0.75, glow: 0.1,
      params: { stackHeight: 1.9, plumeWidth: 1.6, plumeDensity: 5, exhaustRate: 3, billow: 2.9, wisps: 14, valve: 0, lean: 0.12 },
      parts: { chuff: { off: true }, valve: { off: true }, light: { off: true }, wisps: { size: 1.15, offset: [0, -0.15] } },
    },
    breathCloud: {
      about: 'Soft, pale clouds of breath puffing into cold air and rising gently as they fade.',
      colors: { primary: '#92acc2', secondary: '#b2c7d9', accent: '#d2e2ee', core: '#7490aa' },
      scale: 0.95, speed: 0.75, intensity: 0.9, glow: 0.15,
      params: { exhaustRate: 2, stackHeight: 3, plumeDensity: 9, plumeWidth: 1.35, billow: 2.7, wisps: 10, valve: 0, lean: 0.35 },
      parts: { chuff: { off: true }, valve: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    const n = Math.max(1, Math.round(fx.p.exhaustRate));
    const ticks = Math.round(fx.p.valve);
    const H = fx.p.stackHeight;
    const W = fx.p.plumeWidth;
    const soft = fx.look.edge > 0.2;
    // Flat themes enlarge marks; the puffs are big already, so keep part of that off them.
    const P = W / Math.sqrt(fx.look.chunk);
    // The column's lean: a tilt of the whole rise from straight up.
    const tilt = UP - fx.p.lean * 0.6;
    // Puffs rise by drag (a quick start slowing as they thin) and a little real lift; speed so the column tops out near H.
    const S = (H - 0.7) / 0.67;
    // How a puff ends: it shrinks as it rises, so flat themes see no ghost and the release empties the sky.
    const ending = { size: keys([0, 1], [0.7, 0]) };

    // The beat itself: a small hot flash at the chimney mouth, with a soft glow under it where the theme has light.
    // One layer that repeats every beat, so the number of beats costs nothing.
    const beat = PERIOD / n;
    const flash = Math.min(0.9, 0.1 / beat);
    fx.shape(burst, {
      name: 'chuff', dur: beat, size: keys([0, 0.2 * W], [flash, 0.4 * W], [Math.min(1, flash * 1.15), 0], [1, 0]), rot: UP, pos: [0, 0.1],
      color: 'core', color2: 'accent', alpha: 1, glow: 0.8, close: ending,
      p: { spikes: 5, sharp: 2, inner: ramp(0.35, 0.15), jitter: 0.4 },
    });
    if (soft) {
      const gl = Math.min(0.95, 0.3 / beat);
      fx.shape(glow, {
        name: 'chuff', dur: beat, size: keys([0, 0.7 * W], [gl, 1.2 * W], [Math.min(1, gl * 1.1), 0], [1, 0]), pos: [0, 0.2], color: 'accent', color2: 'secondary',
        alpha: keys([0, 0.7], [gl, 0]), glow: 1, p: { power: 1.6 }, close: { alpha: keys([0, 1], [0.3, 0]) },
      });
    }

    for (let i = 0; i < n; i++) {
      // The thick white column: puffs that rise fast, swell and thin.
      fx.sprites({
        name: 'plume', sprite: 'puff', at: (i * PERIOD) / n, dur: PERIOD, count: fx.p.plumeDensity * fx.intensity, emit: 0.14, life: [1.1, 1.6],
        from: { shape: 'disc', r: 0.1 * W }, dir: tilt, spread: 0.3, speed: [0.8 * S, 1.25 * S], drag: 1.15, gravity: -0.8,
        size: [0.28 * P, 0.46 * P], sizeOver: ramp(0.5, fx.p.billow, ease.outCubic), rot: [0, 6.28], spin: [-0.4, 0.4],
        color: ['core', 'secondary', 'core', 'primary'], alphaOver: keys([0, 0.95], [0.4, 0.8], [1, 0]), glow: 0.35, close: ending,
      });
    }

    // The thinned-out top of the column: larger, paler wisps that arrive as the thick puffs are fading. A stream whose
    // longest life divides the period, so the loop joins up.
    if (fx.p.wisps >= 1) {
      fx.sprites({
        name: 'wisps', sprite: 'puff', rate: (fx.p.wisps * n * fx.intensity) / PERIOD, life: [0.8, 1],
        from: { shape: 'box', w: 0.5 * W, h: 0.4, at: [0, 0.6 * H] }, dir: tilt, spread: 0.7, speed: [0.15 * S, 0.4 * S], drag: 1,
        gravity: -0.4, size: [0.4 * P, 0.65 * P], sizeOver: ramp(0.7, 1.5), rot: [0, 6.28], spin: [-0.3, 0.3], color: ['secondary', 'secondary', 'accent'],
        alpha: 0.55, alphaOver: bump(0.3), glow: 0.2, close: ending,
      });
    }

    // The safety valve: thin quick spurts to the side of the stack, ticking away.
    if (ticks >= 1) {
      fx.sprites({
        name: 'valve', sprite: 'mote', rate: (ticks * 4 * fx.intensity) / PERIOD, life: [0.25, 0.5],
        from: { shape: 'point', at: [0.7 * W, -0.3] }, dir: UP - 0.5, spread: 0.3, speed: [1.5, 3], drag: 2.5, gravity: -1,
        size: [0.07, 0.12], sizeOver: ramp(0.6, 1.4), color: ['core', 'accent', 'secondary'], alphaOver: fall(0.4), glow: 0.6, close: ending,
      });
    }

    fx.light({ name: 'light', color: 'accent', radius: 3 * W, intensity: keys([0, 0.9], [0.1, 0.5], [0.5, 0.2], [1, 0.9]), close: { alpha: fall(0) } });
    for (let i = 0; i < n; i++) fx.sound('whoosh', { at: (i * PERIOD) / n, volume: 0.35 });
  },
});
