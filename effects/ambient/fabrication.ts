import { clamp01, defineEffect, ease, fall, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { printNozzle, printPlate, printTower } from '../../shapes/ambient-fabrication.ts';

type Param = 'layerHeight' | 'layers' | 'fan' | 'width' | 'tiers' | 'printTime' | 'heat' | 'nozzleSize' | 'steam';

// One print job per period: the nozzle comes down, lays the tower layer by layer, lifts away, the finished tower
// cools for a moment and draws away, and the next job starts. 4 s is a whole number of drawings at 12 and 15 a second.
const PERIOD = 4;
const RELEASE = 0.5;
// The nozzle comes into place over this long, then prints.
const START = 0.35;
// The finished tower draws away over this long, ending a little before the period does.
const AWAY = 0.32;
const END_GAP = 0.06;
// Each tier of the tower is this much narrower than the one under it.
const STEP = 0.2;
// The empty strip of the tower's quad under the plate line, so the glow under the first layer is not cut off.
const MARGIN = 0.15;
// The nozzle quad's own half-size, and where its tip sits in it (0.667 of the half-size below the middle).
const NOZZLE = 0.3;
const TIP = 0.667;

function fabricate(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const L = Math.round(fx.p.layers);
  const h = fx.p.layerHeight;
  const W0 = fx.p.width;
  const total = L * h;
  const printTime = fx.p.printTime;
  const end = START + printTime;
  const layerT = printTime / L;
  const tierLen = Math.max(1, Math.round(L / Math.max(1, Math.round(fx.p.tiers))));
  const halfOf = (i: number): number => W0 * Math.max(0.3, 1 - STEP * Math.floor(i / tierLen));
  const awayAt = PERIOD - END_GAP - AWAY;
  const gone = (t: number): number => 1 - ease.in(clamp01((t - awayAt) / AWAY));
  const pix = fx.look.theme.pixel > 0;
  const S = NOZZLE * fx.p.nozzleSize;
  const park: Vec2 = [0, total + 0.55 + TIP * S];
  // How fast a laid layer cools, in seconds: the fan blows it cool; without one it stays molten longer.
  const tau = (0.7 * fx.p.heat) / (0.35 + 0.65 * fx.p.fan);
  // Where the tip of the nozzle is at time t: coming in, laying each layer in turn (left to right, then back), lifting
  // a hair between layers, then up and away to its place.
  const lay = (b: number): Vec2 => {
    const i = Math.min(L - 1, Math.floor(b));
    const fr = b - i;
    const half = halfOf(i);
    const x = i % 2 === 0 ? -half + 2 * half * fr : half - 2 * half * fr;
    return [x, (i + 1 + ease.smooth(clamp01((fr - 0.85) / 0.15))) * h + 0.02];
  };
  const tip = (t: number): Vec2 => {
    if (t < START) {
      const a = lay(0);
      const e = ease.smooth(t / START);
      return [lerp(park[0], a[0], e), lerp(park[1] - TIP * S, a[1], e)];
    }
    const b = clamp01((t - START) / printTime) * L;
    const here = lay(b);
    if (t <= end) return here;
    const e = ease.smooth(clamp01((t - end) / 0.4));
    return [lerp(here[0], park[0], e), lerp(here[1], park[1] - TIP * S, e)];
  };
  const nozzle = (t: number): Vec2 => {
    const p = tip(t);
    return [p[0], p[1] + TIP * S];
  };

  const shrinkOut = { size: keys([0, 1], [0.7, 0]) };

  // The build plate the tower stands on.
  fx.shape(printPlate, {
    name: 'plate', dur: PERIOD, pos: [0, -0.07], size: [(W0 + 0.55) * 1.1, 0.078], color: 'secondary', color2: 'core', glow: 0.4, p: { top: 0.35, round: 0.6 }, close: shrinkOut,
  });

  // The tower: every layer is one hot line that dulls to a matte sheen as it cools. It draws away at the end of the job.
  const quadH = (total + 2 * MARGIN) / 2;
  fx.shape(printTower, {
    name: 'tower', dur: PERIOD, pos: [0, quadH - MARGIN], size: [W0 + 0.12, quadH], color: 'primary', color2: 'core', color3: 'accent', glow: 0.7 * fx.p.heat,
    p: {
      clock: (u) => u * PERIOD, start: START, layerT, layers: L, pitch: h, width: W0, step: STEP, tier: tierLen, tau, gone: (u) => gone(u * PERIOD), margin: MARGIN,
    },
    close: { p: { gone: keys([0, 1], [0.7, 0]) }, alpha: keys([0, 1], [0.6, 1], [0.72, 0]) },
  });

  // The nozzle, tracing each layer in turn.
  fx.shape(printNozzle, {
    name: 'nozzle', dur: PERIOD, pos: (u) => nozzle(u * PERIOD), size: S, color: 'accent', color2: 'core', color3: 'secondary', glow: 0.6,
    p: { heat: (u) => clamp01((0.35 + 0.65 * (u * PERIOD > START && u * PERIOD < end ? 1 : 0.4)) * fx.p.heat) }, close: shrinkOut,
  });

  // The cooling fan beside the tower: its blades turn and a stream of cool air crosses the hot layers.
  const fanX = -W0 - 0.55;
  const fanY = Math.max(0.35, 0.45 * total);
  const turns = calm ? 0 : Math.round(2 + 6 * fx.p.fan);
  fx.shape(burst, {
    name: 'fan', dur: PERIOD, pos: [fanX, fanY], size: 0.3, rot: (u) => u * turns * TAU, color: 'secondary', color2: 'core', glow: 0.5,
    p: { radius: 0.9, spikes: 4, sharp: 0.7, inner: 0.22, jitter: 0 }, close: shrinkOut,
  });
  const dustPaint: Role = 'accent';
  if (!calm && fx.p.fan > 0) {
    fx.sprites({
      name: 'fan', sprite: 'spark', rate: 14 * fx.p.fan * n, life: [0.3, 0.5],
      from: { shape: 'box', w: 0.1, h: Math.max(0.3, 0.4 * total), at: [fanX + 0.35, fanY] }, dir: 0, spread: 0.18, speed: [1.6, 2.6], drag: 0.4,
      size: [0.04, 0.06], aspect: [2.4, 4], sizeOver: fall(0.3), alphaOver: pix ? undefined : keys([0, 0], [0.2, 0.9], [1, 0]), color: [dustPaint, 'secondary', 'core'], glow: 0.7,
      close: shrinkOut,
    });
  }

  // Wisps of steam rise off the hot layers as they are laid.
  if (!calm && fx.p.steam > 0) {
    const bursts = 6;
    for (let k = 0; k < bursts; k += 1) {
      const t = START + ((k + 0.7) / bursts) * printTime;
      const top = lay(clamp01((t - START) / printTime) * L);
      fx.sprites({
        name: 'steam', at: t, sprite: 'puff', count: Math.round(3 * fx.p.steam * n), emit: 0.12, life: [0.5, 0.8],
        from: { shape: 'box', w: halfOf(Math.min(L - 1, Math.floor(((t - START) / printTime) * L))) * 1.4, h: 0.05, at: [0, top[1] - 0.02] }, dir: Math.PI / 2, spread: 0.6, speed: [0.25, 0.6],
        gravity: -0.4, drag: 1, size: [0.06, 0.12], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0]), rot: [0, 6.28], color: ['core', 'secondary'],
        alphaOver: pix ? undefined : keys([0, 0], [0.2, 0.5], [1, 0]), glow: 0.3,
      });
    }
  }

  // The warm light of the print, then a chirp when the tower is finished.
  fx.light({ name: 'light', at: START, dur: printTime, pos: [0, 0.5 * total], color: 'primary', intensity: (u) => fx.p.heat * keys([0, 0.2], [0.2, 0.6], [0.9, 0.5], [1, 0.1])(u), radius: 2 + total });
  fx.sound('charge', { loop: true, volume: 0.22 });
  fx.sound('pop', { at: Math.min(end, PERIOD - 0.3), volume: 0.35, pitch: 1.3 });
}

export default defineEffect({
  id: 'ambient.fabrication',
  title: 'Fabrication and 3D printing',
  category: 'ambient',
  use: 'Something is being made: a 3D printer nozzle traces a stepped tower layer by layer, each layer cooling from molten to matte while a fan blows over it. Play it where the print stands and stop it when the job is done.',
  find: {
    en: ['3d printing', 'printer', 'fabrication', 'additive manufacturing', 'build layers', 'crafting', 'maker', 'nozzle', 'workshop', 'forge progress'],
    zh: ['3D打印', '打印机', '制造', '逐层堆叠', '工坊', '制作进度'],
  },
  events: ['charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 1.9,
  center: [-0.2, 1.25],
  extentMax: 3.4,
  source: 'fabrication/stepped-tower-print',
  params: {
    layerHeight: { default: 0.12, min: 0.06, max: 0.16, about: 'Height of each printed layer, in units: fine and many, or coarse and chunky.' },
    layers: { default: 14, min: 8, max: 20, about: 'How many layers the tower is made of. Rounded to a whole number.' },
    fan: { default: 1, min: 0, max: 1.5, about: 'How hard the cooling fan blows: faster cooling, faster blades, more air; 0 for no fan and no air, so layers stay molten longer.' },
    width: { default: 0.9, min: 0.6, max: 1.4, about: 'Half the width of the tower\'s widest tier, in units.' },
    tiers: { default: 3, min: 1, max: 5, about: 'How many steps the tower has, each narrower than the last; 1 for a straight column. Rounded to a whole number.' },
    printTime: { default: 2.4, min: 1.6, max: 2.9, about: 'Seconds the nozzle spends laying the whole tower; what is left of the job it spends cooling.' },
    heat: { default: 1, min: 0.4, max: 1.6, about: 'How hot and bright the molten plastic is, and how long a layer takes to cool.' },
    nozzleSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the nozzle, as a share of the usual.' },
    steam: { default: 1, min: 0, max: 2, about: 'Wisps of steam rising off the fresh layers; 0 for none.' },
  },
  variants: {
    resin: {
      about: 'Violet resin: fine thin layers, a tall slim tower and a long, glowing cure.',
      colors: ['#9b5cff', '#4a2a99', '#ff7ad9', '#f3e8ff'], params: { layerHeight: 0.07, layers: 20, width: 0.7, tiers: 2, heat: 1.5, fan: 0.4 },
    },
    chunky: {
      about: 'A fast, chunky draft: thick coarse layers and a wide stepped base under a strong fan.',
      params: { layerHeight: 0.16, layers: 9, width: 1.3, tiers: 4, fan: 1.5, printTime: 1.7, steam: 0.3 },
    },
    forge: {
      about: 'A molten metal pour: orange-hot layers that stay glowing, with heavy steam and no fan.',
      colors: ['#ff8a1f', '#6b2a10', '#ffd23f', '#fff4cf'], params: { fan: 0, heat: 1.6, steam: 2, nozzleSize: 1.3 }, parts: { fan: { opacity: 0.4 } },
    },
    frost: {
      about: 'A cold-set print: pale blue layers that cool at once, with the fan flat out and no steam.',
      colors: ['#7fe0ff', '#2a6aa8', '#c8f4ff', '#ffffff'], params: { fan: 1.5, heat: 0.5, steam: 0, tiers: 5 },
    },
    column: {
      about: 'A plain straight column laid in one smooth pass, with a small nozzle and no fan.',
      params: { tiers: 1, layers: 12, width: 0.6, nozzleSize: 0.7, fan: 0.3 }, parts: { fan: { off: true } },
    },
  },
  build(fx) {
    fabricate(fx, false);
  },
  reduced(fx) {
    fabricate(fx, true);
  },
});
