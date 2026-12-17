import { defineShape } from '../core/index.ts';

/** A round light source with four short diffraction rays in the same silhouette. */
export const azurePin = defineShape({
  name: 'azure-pin',
  about: 'A pin of light with a hot center and four fine rays.',
  params: { ray: 0.74 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float r = length(q);
  float arm = max(q.x, q.y);
  float across = min(q.x, q.y);
  float spoke = max(across - 0.115 * (1.0 - arm / p_ray), arm - p_ray);
  float d = min(r - 0.39, spoke);
  vec3 body = mix(c1, c0, smoothstep(0.04, 0.34, r));
  vec3 rgb = mix(body, c2, smoothstep(0.33, 0.55, r));
  return vec4(inked(rgb, d), fillw(d, 0.32));
}`,
});

/** A short, pointed smear along the chord just travelled by the light. */
export const azureWake = defineShape({
  name: 'azure-wake',
  about: 'A tapered brush of light with a narrow trailing tip.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp(1.0 + uv.x / 0.78, 0.0, 1.0);
  float d = max(abs(uv.y) - 0.57 * t * t, abs(uv.x + 0.39) - 0.39);
  return vec4(mix(c0, c1, t), fillw(d, 0.36));
}`,
});
