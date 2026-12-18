import { defineEffect, ease, keys } from '../../core/index.ts';
import { algaeFold, floodLine } from '../../shapes/water-algae-sheet-peel.ts';

function phase(u: number, start: number, end: number): number {
  return ease.smooth(Math.min(1, Math.max(0, (u - start) / (end - start))));
}

export default defineEffect({
  id: 'water.algae-sheet-peel',
  title: 'Algae sheet peeling in rising water',
  category: 'water',
  use: 'Place at the waterline as a flood lifts a mat of algae from the shallows.',
  find: {
    en: ['algae sheet peeling rising water', 'algal mat lifting off', 'pond scum curling up', 'biofilm peeling in a flood'],
    zh: ['水位上涨藻膜剥离', '藻毯浮起', '池塘浮藻卷起', '水下生物膜脱落'],
  },
  events: ['water.splash'],
  kind: 'peel', objects: [], elemental: true,
  timing: 'once', duration: 2.4, extent: 2.45, extentMax: 3.15,
  params: {
    radius: { default: 2.1, min: 1.45, max: 2.65, about: 'Half span of the flooded patch in units.' },
    rise: { default: 0.83, min: 0.54, max: 0.98, about: 'Water rise as a fraction of the patch radius.' },
    curl: { default: 0.95, min: 0.5, max: 1.35, about: 'Length of the lip folding back over the sheet.' },
    release: { default: 0.64, min: 0.49, max: 0.76, about: 'Fraction of the play when the last corner comes free.' },
    chop: { default: 1, min: 0.25, max: 1.65, about: 'Ripple height and flutter along the wet edge.' },
    grain: { default: 1, min: 0.4, max: 1.65, about: 'Raggedness of the algal fringe.' },
    bubbles: { default: 20, min: 7, max: 36, about: 'Number of gas bubbles freed under the mat.' },
  },
  variants: {
    duckweed: { about: 'A thin green mat slips loose in quiet pond water.',
      colors: ['#85bf42', '#185c67', '#d9ee65'], params: { chop: 0.34, grain: 1.4, rise: 0.58, bubbles: 9 }, speed: 0.82 },
    redTide: { about: 'A rusty bloom rolls under itself in a sudden surge.',
      colors: ['#e96436', '#522453', '#ffcb73'], params: { curl: 1.32, chop: 1.53, release: 0.49 }, speed: 1.24 },
    springFlood: { about: 'A broad teal raft breaks away late over frothy water.',
      colors: ['#26bfaf', '#184998', '#beffdb'], params: { rise: 0.96, bubbles: 35, release: 0.74, curl: 0.54, radius: 2.5 } },
  },
  build(fx) {
    const { radius, rise, curl, release, chop, grain, bubbles } = fx.p as Record<
      'radius' | 'rise' | 'curl' | 'release' | 'chop' | 'grain' | 'bubbles', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const calm = fx.reduced ? 0.48 : 1;
    const height = rise * (fx.reduced ? 0.74 : 1);
    const start = fx.rand.next() * 6.28;
    const time = (u: number) => start + 6 * calm * u;
    const level = (u: number) => -0.39 + height * phase(u, 0.02, release + 0.1);
    const lift = (u: number) => height * phase(u, 0.09, release) * (1 - 0.75 * phase(u, release, 0.94));
    const free = (u: number) => phase(u, release - 0.05, 0.93);
    const body = (u: number) => r * phase(u, 0, 0.11) * (1 - phase(u, 0.75, 0.98));
    const motion = calm * chop;

    fx.shape(floodLine, {
      name: 'water', size: body, dur: fx.duration, color: 'primary', color2: 'secondary', color3: 'core',
      p: { level, chop: motion, phase: time },
    });
    fx.shape(algaeFold, {
      name: 'algae', size: body, dur: fx.duration, color: 'accent', color2: 'core', color3: 'secondary',
      pos: u => [-0.08*body(u)*free(u), body(u)*height*0.75*free(u)],
      p: { lift, front: u => 0.73 - 0.71*phase(u, 0.1, release), curl, grain, phase: time, sway: motion },
    });

    // Air pockets vent successively from right to left as the peel front passes them.
    for (let i = 0; i < 4; i++) {
      const x = 0.48 - 0.32*i + 0.07*(fx.rand.next()-0.5);
      const at = (0.16 + i*(release-0.19)/3) * fx.duration;
      const life = Math.min(0.58, 0.93*fx.duration - at - 0.1);
      fx.sprites({
        name: 'bubbles', sprite: 'ring', at, count: bubbles*fx.intensity/4, emit: 0.1,
        from: { shape: 'line', from: [(x-0.14)*r, -0.34*r], to: [(x+0.14)*r, -0.28*r] },
        life: [0.6*life, life], gravity: -3.6*r*calm, drag: 0.6, speed: [0.02*r,0.15*r],
        size: [0.021*r,0.052*r], sizeOver: keys([0,0.16],[0.2,0.82],[0.69,1],[1,0]),
        color: ['primary','core','accent'], glow: 0.18,
      });
    }
    fx.sound('rise', { at: 0.1, volume: 0.26, pitch: 0.79 });
    fx.sound('pop', { at: fx.duration*release, volume: 0.3, pitch: 0.85 });
  },
});
