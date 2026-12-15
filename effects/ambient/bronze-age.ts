import { bump, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cavityRim, mouldPattern, sandBed } from '../../shapes/ambient-sand-mould.ts';

type Params = 'taper' | 'grainSize' | 'liftSpeed' | 'depth' | 'width' | 'height' | 'grit' | 'grains' | 'dust';

const DURATION = 2.7;
// The pattern sits in its cavity, waits a beat, then lifts; the whole scene shrinks away over the last tenth.
const LIFT_AT = 0.35;

/** Both versions share one builder; `calm` is the reduced-motion one: the pattern lifts the same, nothing flies. */
function make(fx: Fx<Params>, calm: boolean): void {
  const D = fx.p.depth;
  const pw = fx.p.width;
  const taper = fx.p.taper;
  const liftT = 1.2 / fx.p.liftSpeed;
  const lifted = fx.p.height;
  // The lift: slow to start, quickest as it breaks free, and easing out at the top.
  const L = (u: number): number => lifted * ease.smooth(Math.min(1, Math.max(0, (u * DURATION - LIFT_AT) / liftT)));
  const free = Math.min(1, Math.max(0.05, D / lifted));
  const hollow = { pw, depth: D, taper };

  // The bed: two units of sand each side of the cavity, in a quad just taller than the slab.
  const bed = { hw: 2, hh: 0.55, cy: -0.4 };
  // The whole scene grows in and shrinks away, so a flat style never shows a ghost.
  const shown = keys([0, 0], [0.07, 1], [0.88, 1], [0.98, 0]);
  const bedSize: [typeof shown, typeof shown] = [(u) => bed.hw * shown(u), (u) => bed.hh * shown(u)];

  fx.shape(sandBed, {
    name: 'sand', size: bedSize, pos: [0, bed.cy], color: 'primary', color2: 'secondary', color3: 'accent',
    p: { ...bed, ...hollow, slab: 1.7, slabH: 0.75, grit: fx.p.grit },
  });

  // The pattern: its own tall quad that rides up out of the sand; it is as wide as its cap and as tall as its stem.
  const patCy = (0.78 - D - 0.1) / 2;
  const patHh = (0.78 + D + 0.1) / 2;
  fx.shape(mouldPattern, {
    name: 'pattern', size: [(u) => (Math.max(0.5, pw + 0.2)) * shown(u), (u) => patHh * shown(u)],
    pos: (u) => [0, patCy + L(u)], color: 'accent', color2: 'secondary', color3: 'core',
    rot: calm ? undefined : (u) => 0.025 * Math.sin(u * DURATION * 7) * Math.min(1, L(u) / 0.15) * (1 - Math.min(1, L(u) / lifted)),
    p: { hw: Math.max(0.5, pw + 0.2), hh: patHh, cy: patCy, ...hollow, grain: 1, tilt: 0 },
  });

  // The rim the hollow keeps: it comes up crisply as the pattern clears the bottom of the cavity.
  fx.shape(cavityRim, {
    name: 'rim', size: bedSize, pos: [0, bed.cy], color: 'core', color2: 'primary',
    p: { ...bed, ...hollow, line: 1, reveal: (u) => Math.min(1, Math.max(0, (L(u) / D - 0.7) / 0.6)) },
  });

  if (!calm) {
    // Loose grains rolling off the walls and tumbling into the cavity once the pattern starts to clear.
    const from = LIFT_AT + liftT * free * 0.5;
    fx.sprites({
      name: 'grains', sprite: 'mote', at: from, count: fx.p.grains * fx.intensity, emit: Math.max(0.3, liftT * 0.5),
      life: [0.35, 0.6], from: { shape: 'line', from: [-pw * 0.9, 0.02], to: [pw * 0.9, 0.02] }, dir: -Math.PI / 2, spread: 1.4,
      speed: [0.05, 0.4], gravity: 3, drag: 0.4, size: [0.03 * fx.p.grainSize, 0.06 * fx.p.grainSize], sizeOver: fall(0.3),
      color: ['primary', 'secondary', 'accent', 'core'],
    });
    // A little dry dust lifts with the pattern as it breaks the sand's hold.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: LIFT_AT, count: fx.p.dust * fx.intensity, emit: Math.max(0.2, liftT * 0.4), life: [0.5, 0.9],
      from: { shape: 'line', from: [-pw, 0.03], to: [pw, 0.03] }, dir: Math.PI / 2, spread: 0.9, speed: [0.1, 0.5], gravity: -0.3,
      drag: 1.2, size: [0.07, 0.15], sizeOver: bump(0.35), alphaOver: bump(0.3), color: ['primary', 'core'],
    });
  }

  fx.sound('whoosh', { at: LIFT_AT, volume: 0.25, pitch: 0.5 });
  fx.sound('pop', { at: LIFT_AT + liftT * free, volume: 0.3, pitch: 0.6 });
}

export default defineEffect({
  id: 'ambient.bronze-age',
  title: 'Pattern drawn from sand',
  category: 'ambient',
  source: 'bronze-age/pattern-drawn-clean',
  use: 'A casting scene: a wooden pattern is lifted slowly out of damp sand and leaves a crisp hollow behind it while loose grains tumble in. Place it on the workshop floor where the mould is made.',
  find: {
    en: ['sand mould', 'casting', 'foundry', 'bronze age', 'pattern', 'mold', 'forge', 'craft', 'lift out'],
    zh: ['砂型', '铸造', '青铜时代', '模具', '铸造坊', '拔模'],
  },
  events: ['spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2,
  center: [0, 0.78],
  params: {
    taper: { default: 0.12, min: 0, max: 0.4, about: 'How far the cavity walls lean in toward its floor for each unit of depth; 0 for straight upright walls.' },
    grainSize: { default: 1, min: 0.5, max: 2, about: 'Size of the loose sand grains that tumble into the cavity.' },
    liftSpeed: { default: 1, min: 0.6, max: 1.8, about: 'How fast the pattern lifts out: 0.6 is slow and careful, 1.8 a quick pull.' },
    depth: { default: 0.55, min: 0.3, max: 0.7, about: 'How deep the cavity is cut into the sand.' },
    width: { default: 0.75, min: 0.5, max: 1.1, about: 'Half the width of the pattern and its hollow at the sand surface.' },
    height: { default: 1.2, min: 0.8, max: 1.7, about: 'How high the pattern is lifted clear above the sand.' },
    grit: { default: 0.5, min: 0, max: 1, about: 'How many darker grains speckle the sand; 0 for plain sand.' },
    grains: { default: 14, min: 0, max: 30, about: 'How many loose grains tumble into the cavity; 0 for none.' },
    dust: { default: 5, min: 0, max: 10, about: 'Puffs of dry dust that rise as the pattern pulls free; 0 for none.' },
  },
  variants: {
    river: {
      about: 'Pale river sand with a steep, slow pull and a cool tone, for a fine clean mould.',
      colors: { primary: '#d8c79a', secondary: '#5d513a', accent: '#8a5a2b', core: '#fff6dc' },
      params: { taper: 0.05, liftSpeed: 0.7, grit: 0.3 },
    },
    rushed: {
      about: 'A quick, rough pull that sheds a lot of loose sand and dust, for a hurried workshop.',
      params: { liftSpeed: 1.7, taper: 0.3, grains: 28, dust: 9, grit: 0.9 },
    },
    deep: {
      about: 'A deep, wide mould with straight walls and a high lift, for a big casting.',
      params: { depth: 0.7, width: 1, taper: 0.02, height: 1.6, grains: 20 },
    },
    clean: {
      about: 'A spotless, still pull with no dust or loose grains and no speckle, for a quiet close-up.',
      params: { grit: 0, grains: 0, dust: 0, liftSpeed: 0.8 },
      parts: { dust: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
