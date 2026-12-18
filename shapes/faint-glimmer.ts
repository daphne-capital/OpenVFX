import { defineShape } from '../core/index.ts';

// A concave four-point reflection. The fine rays only unfold near the crest.
export const faintGlimmer = defineShape({
  name: 'faint-glimmer',
  about: 'A pin of light opening into four tapered rays inside a soft bloom.',
  params: { rays: 0.6, bloom: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float r = length(q);
  float reach = 0.22 + 0.60 * p_rays;
  float d = min(r - 0.24, (q.x + q.y * 0.76 + 4.2 * q.x * q.y - reach * 0.76) * 0.66);
  float body = fillw(d, 0.26);
  float pin = fillw(r - 0.113, 0.12);
  float haze = halo(r, 0.96) * p_bloom * smoothstep(0.1, 0.6, EDGE);
  vec3 lit = mix(inked(c0, d), c1, pin);
  return vec4(mix(c2, lit, body), max(body, haze));
}`,
});
