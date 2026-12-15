// A faint standing figure that forms out of glitter: for beam-in and arrival effects.
import { defineShape } from '../core/define.ts';

/**
 * A standing figure (head, shoulders, arms, legs) built from glitter. `reveal` fills it from the feet up, `solid` is
 * the share of its glitter cells that are present (a flat theme thins it by `solid` as it fades), and the cells
 * flicker so it shimmers rather than sits. The figure stands in the lower middle of the quad, feet near its bottom.
 */
export const glitterFigure = defineShape({
  name: 'glitter-figure',
  about: 'A standing figure made of glitter cells; reveal 0..1 forms it from the feet up, solid is how much of it is there.',
  params: { reveal: 1, solid: 0.8, grain: 14, bloom: 1 },
  thin: 'solid',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * 1.0, uv.y);
  float head = length(q - vec2(0.0, 0.62)) - 0.17;
  vec2 t = abs(q - vec2(0.0, 0.18)) - vec2(0.15, 0.24);
  float torso = length(max(t, 0.0)) + min(max(t.x, t.y), 0.0) - 0.09;
  vec2 l = abs(vec2(abs(q.x) - 0.085, q.y + 0.52)) - vec2(0.03, 0.3);
  float legs = length(max(l, 0.0)) + min(max(l.x, l.y), 0.0) - 0.045;
  vec2 a = abs(vec2(abs(q.x) - 0.29, q.y - 0.12)) - vec2(0.02, 0.22);
  float arms = length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.04;
  float d = min(min(head, torso), min(legs, arms));
  float row = (q.y + 0.95) / 1.75;
  float shown = clamp((p_reveal * 1.15 - row) / 0.15, 0.0, 1.0);
  vec2 cell = floor((q + 1.0) * 0.5 * p_grain);
  float n = hash21(cell + vec2(mod(floor(T * 9.0), 13.0) * 0.37, SEED * 5.0));
  float keep = step(n, p_solid);
  float body = fill(d) * keep * shown;
  float aura = EDGE * 0.4 * p_bloom * halo(max(d, 0.0), 0.2) * shown * p_solid;
  float a2 = max(body, aura);
  vec3 col = mix(c1, c0, 0.45 + 0.55 * smoothstep(-0.9, 0.5, q.y));
  return vec4(inked(col, d), a2);
}`,
});
