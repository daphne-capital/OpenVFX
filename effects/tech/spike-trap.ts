import { defineEffect, ease, fall } from '../../core/index.ts';
import { trapLance, trapPlate } from '../../shapes/spike-trap.ts';

function slide(t: number) {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'tech.spike-trap',
  title: 'Spike trap',
  category: 'tech',
  use: 'Play at the centre of a pressure tile when a step triggers a row of metal spikes that snap up, lock and retract.',
  find: {
    en: ['spike trap', 'floor spikes', 'pressure plate trap', 'retractable spikes', 'dungeon spike pit', 'spring loaded spears', 'mechanical floor hazard'],
    zh: ['地刺陷阱', '机关地刺', '尖刺陷阱', '伸缩尖刺', '踩踏机关', '地板弹出尖刺'],
  },
  events: ['footstep', 'land'],
  timing: 'once',
  duration: 1.4,
  extent: 1.68,
  extentMax: 2.2,
  center: [0, 0.82],
  kind: 'wave',
  objects: ['plate'],
  params: {
    count: { default: 5, min: 3, max: 8, about: 'Number of spikes and matching sockets across the plate.' },
    span: { default: 1.55, min: 1.1, max: 2.05, about: 'Half the width of the pressure tile.' },
    reach: { default: 1.91, min: 1.1, max: 2.5, about: 'Height of the locked spikes above the tile.' },
    width: { default: 0.83, min: 0.54, max: 0.98, about: 'Fraction of the socket pitch occupied by a blade blank.' },
    point: { default: 0.66, min: 0.38, max: 0.86, about: 'Share of each spike ground into a taper above the collar.' },
    stagger: { default: 0.14, min: 0.02, max: 0.32, about: 'Seconds between the central trigger and the outer spikes.' },
    sparks: { default: 5, min: 2, max: 10, about: 'Metal sparks thrown by each locking pin.' },
  },
  variants: {
    portcullis: { about: 'Three heavy iron spears slam up together across a narrow door.',
      colors: ['#afc8dc', '#36475f', '#ffa83e', '#fff9dc'], params: { count: 3, span: 1.22, reach: 2.42, point: 0.43, stagger: 0.025, width: 0.98 } },
    needleBed: { about: 'A wide strip of fine poisoned needles ripples up from a pit.',
      colors: ['#94fa69', '#23544c', '#f4e441', '#eaffda'], params: { count: 8, width: 0.61, span: 2, stagger: 0.31, point: 0.84 } },
    treadle: { about: 'Short brass teeth spring out of a fast resetting step.',
      colors: ['#ffbf52', '#783423', '#f55828', '#fff4ca'], speed: 1.33, params: { reach: 1.13, count: 4, sparks: 8, stagger: 0.06 } },
  },
  build(fx) {
    const { count, span, reach, width, point, stagger, sparks } = fx.p as Record<
      'count' | 'span' | 'reach' | 'width' | 'point' | 'stagger' | 'sparks', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const pitch = 1.68 * span * k / n;
    const plateSize = (u: number) => slide(u / 0.09) * (1 - slide((u - 0.78) / 0.18));
    const press = (u: number) => 0.075 * k * slide((u - 0.08) / 0.05) * (1 - slide((u - 0.16) / 0.065));
    fx.shape(trapPlate, {
      name: 'plate', size: [u => span * k * plateSize(u), u => 0.21 * k * plateSize(u)],
      pos: u => [0, -0.09 * k - press(u)], color: 'secondary', color2: 'accent', color3: 'primary',
      p: { slots: n, armed: u => slide(u / 0.14) * (1 - slide((u - 0.61) / 0.16)) },
    });

    for (let i = 0; i < n; i++) {
      const index = i - (n - 1) / 2;
      const outer = Math.abs(index) / ((n - 1) / 2);
      const x = index * pitch;
      const h = reach * k * fx.rand.range(0.96, 1.04);
      const start = 0.19 + stagger * outer;
      const release = 0.77 + (1 - outer) * 0.12;
      const stroke = (u: number) => {
        const t = u * fx.duration;
        const rise = ease.outCubic(Math.min(1, Math.max(0, (t - start) / 0.15)));
        const catchBack = 0.055 * (1 - slide((t - start - 0.12) / 0.075));
        return rise * (1 + catchBack) * (1 - slide((t - release) / 0.21));
      };
      fx.shape(trapLance, {
        name: 'spikes', pos: u => [x, h * stroke(u) / 2 - press(u)],
        size: [u => pitch * width * 0.61 * slide(stroke(u) / 0.08), u => h * stroke(u) * 0.675],
        color: 'primary', color2: 'secondary', color3: 'core',
        p: { point, travel: stroke, facet: fx.rand.range(0.08, 0.36), glint: u => 1.23 - (u * fx.duration - start - 0.11) * 3.5 },
      });
    }
    // Each pair of sockets shares a locking pin in the gap between them.
    for (let i = 0; i < n; i += 2) {
      const index = i - (n - 1) / 2;
      const pin = i + 1 < n ? index + 0.5 : index - width * 0.32;
      const side = pin === 0 ? fx.rand.sign() : Math.sign(pin);
      const lock = 0.275 + stagger * Math.abs(pin) / ((n - 1) / 2);
      fx.sprites({
        name: 'sparks', at: lock, sprite: 'spark', from: { shape: 'point', at: [pin * pitch, 0.07 * k] },
        count: sparks * fx.intensity, emit: 0.044, life: [0.18, 0.34], dir: Math.PI / 2 - side * 0.36, spread: 0.78,
        speed: [2.5 * k, 4.6 * k], gravity: 11 * k, drag: 3.8, size: [0.052, 0.081], aspect: [1.6, 3.1],
        sizeOver: fall(0.32), color: ['core', 'accent', 'primary'], glow: 0.75,
      });
    }
    fx.sound('hit', { at: 0.14, pitch: 1.66, volume: 0.35 });
    fx.sound('hit', { at: 0.31 + stagger / 2, pitch: 0.74, volume: 0.78 });
    fx.sound('hit', { at: 1.04, pitch: 1.19, volume: 0.43 });
    fx.feel({ at: 0.31 + stagger / 2, shake: 0.14 });
    fx.signal('locked', 0.34 + stagger);
  },
});
