import { defineEffect, type Fx } from '../../core/index.ts';
import { umbrellaShade } from '../../shapes/rotating-umbrella.ts';

type Knob = 'radius' | 'span' | 'depth' | 'panels' | 'scallop' | 'tufts' | 'shade' | 'gust';

function build(fx: Fx<Knob>) {
  const { radius, span, depth, panels, scallop, tufts, shade, gust } = fx.p as Record<Knob, number>;
  const phase = fx.rand.range(0, Math.PI * 2);
  const turf = fx.rand.range(1, 24);
  const angle = (u: number) => {
    const t = u * Math.PI * 2;
    return phase + (fx.reduced ? 0.045 * Math.sin(t) : t + gust * Math.sin(t));
  };
  const size = radius * Math.sqrt(fx.intensity);
  const close = { size: (u: number) => Math.max(0, 1 - 1.3 * u * u) ** 3 };
  const profile = { angle, span, depth, panels: Math.round(panels), scallop, tufts, shade, turf };
  for (const [pass, name] of ['grass', 'canopy', 'ribs'].entries()) {
    const lawn = fx.recoloured(name) ? 'primary' : 'good';
    fx.shape(umbrellaShade, {
      name, size, dur: fx.duration, space: 'ground', close, glow: 0,
      color: pass === 0 ? lawn : pass === 1 ? 'secondary' : 'accent',
      color2: pass === 0 ? 'secondary' : lawn, color3: pass === 2 ? 'secondary' : 'accent',
      p: { ...profile, pass },
    });
  }
  fx.sound('whoosh', { loop: true, volume: 0.07, pitch: 0.56 });
}

export default defineEffect({
  id: 'shadow.rotating-umbrella', title: 'Rotating umbrella shadow on grass', category: 'shadow',
  use: 'Centre on a lawn under a turning parasol, hiding the grass when the scene already supplies it.',
  find: {
    en: ['rotating umbrella shadows on grass', 'spinning umbrella shadow on grass', 'scalloped parasol shade', 'turning canopy shadow on a lawn'],
    zh: ['草地上旋转的伞影', '旋转的遮阳伞投影', '草坪上的花边伞影'],
  },
  events: [], timing: 'loop', duration: 6, release: 0.55,
  extent: 2.4, extentMax: 3.2, kind: 'shadow', objects: ['grass'],
  params: {
    radius: { default: 2.4, min: 1.5, max: 3.2, about: 'Half width of the lawn patch and its shadow in world units.' },
    span: { default: 0.72, min: 0.49, max: 0.81, about: 'Reach of a rib tip as a share of the lawn radius.' },
    depth: { default: 0.79, min: 0.56, max: 0.94, about: 'Foreshortening of the canopy in the direction of the sun.' },
    panels: { default: 8, min: 6, max: 12, about: 'Number of fabric panels meeting at the hub.' },
    scallop: { default: 0.18, min: 0.08, max: 0.28, about: 'Depth of each curved cutaway between neighbouring tips.' },
    tufts: { default: 10, min: 6, max: 16, about: 'Grass clumps per radius of the receiving surface.' },
    shade: { default: 0.71, min: 0.42, max: 0.86, about: 'Fraction of sunlight blocked by the cloth.' },
    gust: { default: 0.54, min: 0.03, max: 0.93, about: 'Variation in turning speed as a breeze catches the hem.' },
  },
  variants: {
    spinning: { about: 'A brisk spin casts six deep scallops over spring grass.', speed: 1.75,
      colors: ['#92ca54', '#245842', '#efeb81'], params: { panels: 6, scallop: 0.24, gust: 0.13, depth: 0.9 } },
    evening: { about: 'Low sun stretches the pole shadow across a warm, close-cropped lawn.', speed: 0.6,
      colors: ['#b7ac45', '#502d52', '#ffe692'], params: { depth: 0.56, span: 0.79, tufts: 16, shade: 0.81 } },
    lace: { about: 'A small twelve-panel parasol leaves a delicate rim of shade in a pale meadow.',
      colors: ['#77be94', '#345478', '#f2ffad'], params: { span: 0.55, panels: 12, scallop: 0.12, shade: 0.49, tufts: 7 } },
  },
  build, reduced: build,
});
