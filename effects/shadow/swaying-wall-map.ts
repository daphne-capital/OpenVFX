import { defineEffect, keys } from '../../core/index.ts';
import { wallAtlas } from '../../shapes/swaying-wall-map.ts';

export default defineEffect({
  id: 'shadow.swaying-wall-map',
  title: 'Swaying wall map shadow',
  category: 'shadow',
  use: 'Centre on a wall where a draught swings a hanging atlas and its cast shadow across a pool of light.',
  find: {
    en: ['wall map swaying shadow', 'hanging map casts a shadow', 'swinging classroom atlas', 'moving scroll shadow'],
    zh: ['墙上地图摇曳的影子', '挂图投影', '教室地图晃动', '卷轴摆动阴影'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 4, release: 0.65,
  extent: 2.3, extentMax: 2.9,
  kind: 'shadow', objects: ['wall', 'caster'],
  params: {
    radius: { default: 2.3, min: 1.5, max: 2.9, about: 'Half-size of the light cast on the wall.' },
    width: { default: 1, min: 0.72, max: 1.12, about: 'Width of the hanging sheet or chair relative to its height.' },
    swing: { default: 0.14, min: 0.03, max: 0.205, about: 'Peak pendulum angle in radians.' },
    throw: { default: 0.22, min: 0.09, max: 0.29, about: 'Distance from the caster to its projected silhouette.' },
    softness: { default: 0.052, min: 0.018, max: 0.094, about: 'Width of the diffuse edge around the shadow.' },
    depth: { default: 0.86, min: 0.46, max: 1, about: 'Darkness inside the cast shadow.' },
    cycles: { default: 1, min: 1, max: 3, about: 'Number of complete swings in four seconds.' },
    profile: { default: 0, min: 0, max: 1, about: 'Choose the silhouette: 0 for a roller map, 1 for a rocking chair.' },
  },
  variants: {
    chair: { about: 'A slatted rocking chair casts a swaying shadow across the wall in lamplight.',
      params: { profile: 1, swing: 0.18, width: 0.94, softness: 0.035 }, parts: { caster: { off: true } },
      colors: ['#e7a466', '#765576', '#ffe5ac'] },
    parchment: { about: 'A narrow parchment chart moves gently close to the wall in the afternoon sun.',
      params: { width: 0.77, swing: 0.055, throw: 0.12, softness: 0.022 }, speed: 0.72,
      colors: ['#d5ac72', '#4d6556', '#ffe9ad'] },
    gust: { about: 'A sudden draught sends a broad chart swinging over a long diffuse shadow.',
      params: { width: 1.09, cycles: 2, swing: 0.2, throw: 0.28, softness: 0.085 },
      colors: ['#6581bc', '#28335a', '#d3efff'] },
  },
  build(fx) {
    const { radius, width, swing, throw: offset, softness, depth, cycles, profile } = fx.p as Record<
      'radius' | 'width' | 'swing' | 'throw' | 'softness' | 'depth' | 'cycles' | 'profile', number>;
    const phase = fx.rand.angle();
    const size = radius * Math.sqrt(fx.intensity);
    const close = { size: keys([0, 1], [0.18, 0.96], [0.55, 0.5], [0.83, 0]) };
    for (const [pass, name] of ['wall', 'penumbra', 'shadow', 'caster'].entries()) {
      fx.shape(wallAtlas, {
        name, size, close, color: 'primary', color2: 'secondary', color3: 'accent',
        p: { pass, breadth: width, swing: swing * (fx.reduced ? 0.12 : 1), offset, softness, depth,
          cycles: fx.reduced ? 1 : Math.round(cycles), chair: Math.round(profile), phase },
      });
    }
    fx.sound('sweep', { volume: 0.075, pitch: 0.68 });
  },
});
