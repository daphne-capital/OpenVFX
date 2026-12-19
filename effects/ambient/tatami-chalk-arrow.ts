import { defineEffect, keys } from '../../core/index.ts';
import { chalkDrag, tatamiWeave } from '../../shapes/ambient-tatami-chalk-arrow.ts';

const duration = 2.1;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export default defineEffect({
  id: 'ambient.tatami-chalk-arrow',
  title: 'Tatami chalk arrow',
  category: 'ambient',
  use: 'Mark a practice direction at the centre of a tatami mat, pointing along the next step.',
  find: {
    en: ['drawing chalk arrow on tatami', 'hand drawn direction arrow', 'chalk mark on woven mat', 'dojo footwork cue', 'sketch floor arrow'],
    zh: ['在榻榻米上画粉笔箭头', '手绘方向箭头', '草席上的粉笔印', '道场步法指引'],
  },
  events: ['checkpoint', 'level.start'],
  timing: 'once', duration, extent: 2.15, extentMax: 2.65,
  kind: 'trace', objects: ['tatami'],
  params: {
    radius: { default: 2, min: 1.5, max: 2.5, about: 'Half-length of the mat and scale of its chalk mark.' },
    reeds: { default: 40, min: 18, max: 56, about: 'Number of rush bundles across the mat.' },
    hem: { default: 0.16, min: 0.1, max: 0.25, about: 'Width of both cloth borders relative to the mat half-height.' },
    width: { default: 0.052, min: 0.035, max: 0.077, about: 'Chalk nib radius relative to the mat half-length.' },
    head: { default: 0.46, min: 0.32, max: 0.6, about: 'Distance the arrowhead reaches back along the shaft.' },
    spread: { default: 0.29, min: 0.2, max: 0.35, about: 'Distance from each wing to the centre line.' },
    grain: { default: 0.71, min: 0.22, max: 1, about: 'How roughly the chalk skips across individual fibres.' },
    strokeTime: { default: 0.95, min: 0.6, max: 1.25, about: 'Seconds to draw the shaft and both sides of the point.' },
    dustCount: { default: 36, min: 14, max: 72, about: 'Number of chalk crumbs flicked away along the strokes.' },
  },
  variants: {
    dojo: { about: 'A thick chalk mark on a straw practice mat with deep green binding.',
      colors: ['#e1cd83', '#846d36', '#285d4c', '#fffef0'], params: { reeds: 48, hem: 0.21, width: 0.062 } },
    sprint: { about: 'A narrow, long point drawn quickly for a dash instruction.',
      params: { head: 0.59, spread: 0.21, strokeTime: 0.61, width: 0.038, dustCount: 17 }, scale: 0.8 },
    broad: { about: 'A bold open arrow in heavy crumbly chalk for a wide sidestep.',
      params: { width: 0.075, head: 0.36, spread: 0.35, reeds: 22, grain: 1, dustCount: 64 } },
  },
  build(fx) {
    const { radius, reeds, hem, width, head, spread, grain, strokeTime, dustCount } = fx.p as Record<
      'radius' | 'reeds' | 'hem' | 'width' | 'head' | 'spread' | 'grain' | 'strokeTime' | 'dustCount', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, 6.28);
    const tip = fx.rand.range(0.65, 0.72);
    const lean = fx.rand.range(-0.041, 0.041);
    const calm = fx.reduced === true;
    const draw = calm ? 0.18 : strokeTime;
    const start = 0.16;
    fx.shape(tatamiWeave, {
      name: 'tatami', space: 'ground', dur: duration, size: [r, r * 0.73],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { reeds, hem, phase, reveal: keys([0, 0], [0.115, 1], [0.79, 1], [0.95, 0], [1, 0]) },
      alpha: keys([0, 0], [0.09, 1], [0.87, 1], [0.96, 0], [1, 0]),
    });

    // Each stroke has its own local paper coordinates, from the blunt heel to the travelling nib.
    const strokes: [number, number, number, number, number, number][] = [
      [-0.72, -lean, tip, lean, 0, 0.54],
      [tip - head, spread + lean, tip, lean, 0.58, 0.2],
      [tip, lean, tip - head * 1.03, lean - spread, 0.78, 0.22],
    ];
    for (const [x0, y0, x1, y1, offset, span] of strokes) {
      const angle = Math.atan2(y1 - y0, x1 - x0);
      const half = Math.hypot(x1 - x0, y1 - y0) / 2;
      const box = half + width * 2.1;
      const at = start + offset * draw;
      const dur = duration - at;
      const tooth = fx.rand.range(0, 6.28);
      const progress = (u: number) => clamp(u * dur / (draw * span));
      for (const under of [true, false]) {
        fx.shape(chalkDrag, {
          name: under ? 'smudge' : 'chalk', space: 'ground', at, dur, rot: angle,
          pos: [r * (x0 + x1) / 2, r * (y0 + y1) / 2], size: [r * box, r * width * 2.6],
          color: under ? 'accent' : 'core', color2: under ? 'secondary' : 'primary', glow: 0,
          p: { reach: half / box, ratio: width * 2.6 / box, radius: width * (under ? 1.42 : 1) / box,
            lift: under || fx.recoloured('chalk') ? 0 : 0.94, phase: tooth, progress, grain: under ? grain * 1.2 : grain },
          alpha: keys([0, 1], [(1.54 - at) / dur, 1], [(1.79 - at) / dur, 0], [1, 0]),
        });
      }
      // Small bursts along each leg keep the loose grains behind the writing edge.
      const steps = Math.ceil(span * 12);
      for (let i = 0; i < steps; i++) {
        const s = (i + 0.5) / steps;
        fx.sprites({
          name: 'powder', space: 'ground', at: at + draw * span * s,
          from: { shape: 'disc', at: [r * (x0 + s * (x1 - x0)), r * (y0 + s * (y1 - y0))], r: width * r },
          count: dustCount * span * fx.intensity / steps, sprite: 'mote', life: [0.16, 0.35],
          speed: calm ? 0 : [r * 0.4, r * 1.1], drag: 5, size: [r * 0.012, r * 0.033],
          sizeOver: u => 1 - u * u, color: ['core', 'accent'], glow: 0,
        });
      }
    }
    fx.sound('sweep', { at: start, volume: 0.24, pitch: 1.25 });
    fx.sound('sweep', { at: start + 0.58 * draw, volume: 0.16, pitch: 1.6 });
  },
});
