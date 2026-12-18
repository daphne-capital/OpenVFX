import { defineEffect } from '../../core/index.ts';
import { scopeShade, scopeScale, scopeSight } from '../../shapes/breathing-dark-scope-border.ts';

function sight(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, breath, softness, divisions, weight, gap } = fx.p as Record<'radius' | 'breath' | 'softness' | 'divisions' | 'weight' | 'gap', number>;
  const depth = breath * (calm ? 0.08 : 1) * Math.min(1.15, Math.sqrt(fx.intensity));
  const cycle = (u: number) => {
    // A short intake and a slower return, level at the turn of each breath.
    const phase = 2 * Math.PI * u;
    return Math.cos(phase + 0.42 * (1 - Math.cos(phase)));
  };
  const aperture = (u: number) => radius + depth * cycle(u);
  const tint = fx.recoloured('shadow') ? 1 : 0.105;
  fx.post(scopeShade, {
    name: 'shadow', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    alpha: (u) => 0.95 - 0.035 * cycle(u),
    p: { radius: aperture, softness, tint },
  });
  fx.post(scopeScale, {
    name: 'bezel', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { radius: aperture, weight, divisions: Math.round(divisions) * 3,
      reflection: (u) => 0.76 + (calm ? 0.01 : 0.13) * cycle(u - 0.08) },
  });
  fx.post(scopeSight, {
    name: 'reticle', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { radius: aperture, reference: radius, gap, weight },
  });
  fx.sound('click' as Parameters<typeof fx.sound>[0]);
}

export default defineEffect({
  id: 'screen.breathing-dark-scope-border',
  title: 'Breathing dark scope border',
  category: 'screen',
  use: 'Center on the aim point while looking through a scope and stop when the player lowers the sight.',
  find: {
    en: ['breathing dark scope border', 'pulsing scope vignette', 'telescopic sight overlay', 'aim down sights', 'circular reticle mask'],
    zh: ['呼吸式瞄准镜暗边', '瞄准镜暗角', '开镜遮罩', '圆形十字准星'],
  },
  events: ['ui.select'],
  timing: 'sustained',
  duration: 4,
  release: 0.36,
  extent: 1,
  kind: 'hud',
  objects: [],
  params: {
    radius: { default: 0.71, min: 0.48, max: 0.76, about: 'Mean lens radius relative to the shorter half of the screen.' },
    breath: { default: 0.075, min: 0.015, max: 0.12, about: 'How far the eyepiece draws inward on each breath.' },
    softness: { default: 0.14, min: 0.035, max: 0.26, about: 'Reach of the shadow cast inside the lens.' },
    divisions: { default: 4, min: 2, max: 7, about: 'Number of three-tick groups in each quarter of the bezel.' },
    weight: { default: 0.015, min: 0.009, max: 0.024, about: 'Line weight of the etched scale and sight wires.' },
    gap: { default: 0.13, min: 0.045, max: 0.36, about: 'Fraction of the lens radius left clear at the aim point.' },
  },
  variants: {
    steady: { about: 'A wide, fine sight for holding a steady aim.', speed: 0.7, params: { radius: 0.76, breath: 0.018, weight: 0.01, divisions: 6, gap: 0.06 } },
    winded: { about: 'A tight sight with strong, quick breaths after a sprint.', speed: 1.7, params: { radius: 0.53, breath: 0.115, softness: 0.21, weight: 0.02, divisions: 2 } },
    spotting: { about: 'A clear viewing lens without crosshairs for distant observation.', parts: { reticle: { off: true } }, params: { radius: 0.65, divisions: 7, softness: 0.06 } },
  },
  build(fx) { sight(fx, false); },
  reduced(fx) { sight(fx, true); },
});
