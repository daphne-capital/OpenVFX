import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { floodField } from '../../shapes/ambient-ancient-egypt.ts';

type Param = 'advance' | 'reach' | 'span' | 'silt' | 'depth' | 'lap' | 'growth' | 'rows' | 'glints' | 'flecks' | 'sprouts';

// The standing flood breathes once every PERIOD seconds: 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon).
const PERIOD = 2;
// Seconds the water takes to draw back and the green to roll out after stop().
const RELEASE = 2.6;
// How much of the release the water takes to leave; the rest the green spends rolling across and coming apart.
const LEAVE = 0.66;
// Where the front sits along the quad, as a share of its half-width, at front 0 and front 1 (from the shape), and the
// far end of the land.
const FROM = -0.96;
const TO = 0.92;
const LAND = 0.80;

/** Silt is dark: a particle painted with a role a game can recolour, darkened and greyed a little. */
const muddy = (p: Particle): void => {
  p.rgb[0] *= 0.55;
  p.rgb[1] *= 0.5;
  p.rgb[2] *= 0.45;
};

/** The flood. `calm` is the reduced-motion version: the front still advances and draws back, without lapping or spray. */
function flood(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const W = fx.p.span;
  const H = 0.46 * W;
  const grow = 1.2 / fx.p.advance;
  const reach = fx.p.reach;
  const lap = calm ? 0 : fx.p.lap;
  const size: [number, number] = [W, H];
  // The water's colour is the main colour (the amber of silt-laden water, darkened to mud in the shape); a game's own
  // colours for the growth show in place of the green.
  const green = fx.recoloured('growth') ? 'accent' : 'good';
  const water = {
    name: 'water', space: 'ground' as const, size, pos: [0, 0] as [number, number], color: 'gold' as const, color2: 'secondary' as const, color3: 'accent' as const, glow: 0.25,
  };
  // Unrecoloured, the water is silt-brown with subtle current streaks; given colours of its own, the second and third
  // tint it strongly, so every colour of a game's list shows.
  const still = { hues: fx.recoloured() ? 1 : 0.22, dark: fx.p.silt, depth: fx.p.depth, lap, rows: fx.p.rows, water: 1, growth: 0 };

  // ---- the flood spreads from the river in a wide front
  fx.shape(floodField, {
    ...water, loop: false, dur: grow,
    p: { ...still, front: (u) => reach * ease.outCubic(u) },
  });
  // ---- and stands, its surface streaking slowly. On stop it draws back, solid, all the way off the plain.
  fx.shape(floodField, {
    ...water, at: grow,
    p: { ...still, front: reach },
    close: { p: { front: (e) => 1 - ease.inOut(clamp01(e / LEAVE)) }, alpha: keys([0, 1], [0.68, 1], [0.76, 0]) },
  });

  // ---- a thin green line opens along the receding edge and rolls across the fertile fields behind it
  const goes = (e: number): number => 1 - ease.inOut(clamp01(e / LEAVE));
  const fieldReach = fx.p.growth * reach;
  fx.shape(floodField, {
    name: 'growth', space: 'ground', size, pos: [0, 0], when: 'stop', dur: RELEASE, color: green, color2: 'core', color3: green, glow: 0.35,
    alpha: keys([0, 1], [0.92, 1], [0.96, 0]),
    p: {
      front: (e) => reach * goes(e), band: fieldReach,
      fade: (e) => ease.smooth(clamp01((e - 0.64) / 0.28)), rows: fx.p.rows, lap, water: 0, growth: 1,
    },
  });

  // ---- spray thrown up along the front as it spreads, and sprouts along the freshly uncovered edge as it leaves
  const wide = 0.44 * H;
  const edgeIn = (t: number): number => W * Math.min(LAND, FROM + (TO - FROM) * reach * ease.outCubic(clamp01(t / grow)));
  if (!calm && fx.p.flecks >= 1) {
    for (let k = 1; k <= 4; k += 1) {
      const t = grow * (0.08 + 0.22 * k);
      const x = edgeIn(t);
      fx.sprites({
        name: 'flecks', loop: false, at: t, sprite: 'mote', count: (fx.p.flecks / 4) * n, emit: 0.22, life: [0.4, 0.8],
        from: { shape: 'line', from: [x, -wide], to: [x, wide] }, dir: 0.35, spread: 1.3, speed: [0.6, 1.8], drag: 2, gravity: 1.6,
        size: [0.08, 0.16], sizeOver: keys([0, 0.5], [0.2, 1], [1, 0]), color: 'gold', glow: 0.35, each: muddy,
      });
    }
  }
  if (fx.p.sprouts >= 1) {
    const leadU = FROM + (TO - FROM) * fieldReach;
    for (let k = 0; k < 4; k += 1) {
      // Spread sprouts across the time window where the water uncovers the fertile band.
      const frac = 0.16 + 0.22 * k;
      const e = LEAVE * (1 - fx.p.growth * (1 - frac));
      const edgeU = FROM + (TO - FROM) * reach * goes(e);
      const x = W * Math.min(LAND, Math.max(-LAND, Math.min(leadU - 0.04, edgeU + 0.08)));
      fx.sprites({
        name: 'sprouts', when: 'stop', at: e * RELEASE, sprite: 'spark', count: (fx.p.sprouts / 4) * n, emit: 0.24, life: [0.35, 0.6],
        from: { shape: 'line', from: [x, -wide], to: [x, wide] }, dir: Math.PI / 2, spread: 0.32, speed: [0.5, 1.2], drag: 2.4, gravity: -0.35,
        size: [0.07, 0.13], aspect: [2.2, 3.6], sizeOver: keys([0, 0.4], [0.25, 1], [0.7, 1], [1, 0]), color: [green, green, 'core'], glow: 0.7,
      });
    }
  }

  // ---- light on the water, and silt drifting with the current while it stands
  const cx = W * (FROM + (TO - FROM) * 0.5 * reach) * 0.85;
  fx.sprites({
    name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.4, 1], at: grow * 0.5,
    from: { shape: 'box', w: W * 0.75 * reach, h: wide, at: [cx, 0] }, speed: 0, size: [0.1, 0.2], sizeOver: keys([0, 0], [0.45, 1], [1, 0]),
    spin: calm ? 0 : [-2, 2], color: ['core', 'core', 'secondary'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });
  fx.sprites({
    name: 'silt', sprite: 'mote', rate: (calm ? 0.4 : 1) * fx.p.flecks * 0.7 * n, life: [1, 2], at: grow,
    from: { shape: 'box', w: W * 0.75 * reach, h: wide, at: [cx, 0] }, dir: 0, spread: 0.9, speed: [0.15, 0.5], drag: 0.25,
    size: [0.07, 0.14], sizeOver: keys([0, 0], [0.25, 1], [0.75, 1], [1, 0]), color: 'gold', glow: 0.25, each: muddy, close: { size: keys([0, 1], [0.35, 0]) },
  });

  fx.sound('whoosh', { volume: 0.5 });
  fx.sound('rise', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.ancient-egypt',
  title: 'River flood and green line',
  category: 'ambient',
  kind: 'liquid',
  objects: [],
  use: 'The yearly river flood: dark water spreads over a dry plain, stands, then draws back as a thin green line of growth rolls across the fields. Start it with the season and stop it when the water should leave.',
  find: {
    en: ['flood', 'river flood', 'nile', 'inundation', 'ancient egypt', 'silt', 'green line', 'crops grow', 'fields', 'high water', 'spring growth'],
    zh: ['洪水', '尼罗河', '泛滥', '淤泥', '绿色田野', '农田', '古埃及', '涨水'],
  },
  events: ['weather.rain'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.01,
  extent: 3.5,
  extentMax: 4.8,
  params: {
    advance: { default: 1, min: 0.65, max: 2, about: 'How fast the water front spreads over the plain: 2 doubles the speed, 0.65 lets it creep.' },
    reach: { default: 1, min: 0.5, max: 1, about: 'How far across the plain the flood reaches, as a share of its width.' },
    span: { default: 3.4, min: 2.4, max: 4.6, about: 'Half-width of the flooded plain, in units.' },
    silt: { default: 0.5, min: 0, max: 1, about: 'How muddy the water is: 0 a pale, clear amber, 1 thick dark brown.' },
    depth: { default: 1, min: 0.2, max: 1.6, about: 'How deep the water looks: the strength of its streaks and its darker deep end.' },
    lap: { default: 1, min: 0, max: 2, about: 'How ragged the front is and how it laps; 0 for a straight, still edge.' },
    growth: { default: 0.8, min: 0.3, max: 1, about: 'How far the green rolls across the fields behind the water, as a share of the dry land.' },
    rows: { default: 7, min: 2, max: 14, about: 'Furrowed rows across the green fields.' },
    glints: { default: 8, min: 0, max: 24, about: 'Glints of light on the water per second; 0 for none.' },
    flecks: { default: 14, min: 0, max: 36, about: 'Silt flecks thrown up at the front and drifting on the water; 0 for none.' },
    sprouts: { default: 16, min: 0, max: 40, about: 'Sprouts that spring up along the edge as the water leaves; 0 for none.' },
  },
  variants: {
    clear: {
      about: 'A clear spring flood: pale, bright water with a gentle edge and plenty of glints.',
      colors: ['#58c8d8', '#2f7fa8', '#d8f6ff', '#ffffff'], params: { silt: 0.05, lap: 0.5, glints: 20, flecks: 4 },
    },
    surge: {
      about: 'A violent surge: fast, thick, ragged water throwing up silt.',
      params: { advance: 2, silt: 0.9, lap: 2, flecks: 34, depth: 1.4 }, shake: 0.3,
    },
    lush: {
      about: 'A rich harvest year: the green rolls across the whole plain in many furrowed rows.',
      colors: { accent: '#4fd05a', core: '#e8ffb0' }, params: { growth: 1, rows: 12, sprouts: 36 },
    },
    drought: {
      about: 'A poor flood: a thin tongue of pale water that barely reaches across the plain and leaves little green.',
      params: { reach: 0.55, silt: 0.2, depth: 0.4, growth: 0.35, sprouts: 6, glints: 2 },
    },
    creek: {
      about: 'A narrow creek flood: a small plain, a slow advance and a quiet edge.',
      scale: 0.7, params: { span: 2.6, advance: 0.7, lap: 0.4, flecks: 6, glints: 5 },
    },
    canyonSurge: {
      about: 'A muddy canyon flash flood: turbulent red-clay water surging through a narrow gorge with silt spray and foam, and no green fields.',
      colors: ['#9e4e24', '#d69760', '#421c0d', '#faead6'],
      speed: 1.05,
      intensity: 1.15,
      stretch: [1.06, 0.76],
      glow: 0.4,
      shake: 0.45,
      params: { advance: 1.15, reach: 1, span: 3.6, silt: 0.85, depth: 1.6, lap: 2, flecks: 26, glints: 20 },
      parts: {
        growth: { off: true },
        sprouts: { off: true },
        flecks: { size: 1.15, colors: ['#e39c62', '#fff0dc'] },
        silt: { size: 0.85, colors: ['#c2723c', '#7a3516'] },
        glints: { size: 1.15, colors: ['#fff2e0', '#d9965b'] },
      },
    },
  },
  build(fx) {
    flood(fx, false);
  },
  reduced(fx) {
    flood(fx, true);
  },
  source: 'ancient-egypt/green-line-advance',
});
