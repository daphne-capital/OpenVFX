import { defineShape } from '../core/define.ts';

// The end cap, narrow side wall and pressed crumbs stay in the pellet's local frame.
export const feedPellet = defineShape({
  name: 'feed-pellet',
  about: 'A short porous pellet with a pressed oval face and a darker cut edge.',
  params: { cut: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.5 * p_cut) * 1.38);
  float edge = length(vec2(q.x, max(q.y, 0.0) + min(q.y + 1.38 * p_cut, 0.0))) - 0.78;
  float face = length(q) - 0.77;
  float holes = min(length(q - vec2(-0.32, 0.04)) - 0.13,
                    min(length(q - vec2(0.15, -0.28)) - 0.09, length(q - vec2(0.25, 0.20)) - 0.15));
  vec3 meal = mix(c0, c2, 0.25 + 0.27 * q.y - 0.15 * q.x);
  meal = mix(meal, c1, 0.74 * fillw(holes, 0.12));
  vec3 side = mix(c1, c0, 0.3 * (1.0 - abs(q.x)));
  return vec4(inked(mix(side, meal, fillw(face, 0.26)), edge), fillw(edge, 0.34));
}`,
});
