import { defineShape } from '../core/define.ts';

/** A stretched latex skin, puckered throat and flared lip in one silhouette. */
export const tiedBalloon = defineShape({
  name: 'tied-balloon',
  about: 'Pear-shaped balloon with a pinched knot and curved window reflections.',
  params: { gloss: 0.85, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = (uv.y - 0.07) / 0.81;
  vec2 q = vec2(uv.x / (0.676 + 0.125 * y), y);
  float r = length(q);
  float skin = (r - 1.0) * 0.67;
  float throat = length((uv + vec2(0.0, 0.742)) * vec2(1.0, 1.45)) - 0.086;
  float lip = max(abs(uv.y + 0.843) - 0.072, abs(uv.x) - 0.083 + (uv.y + 0.843) * 0.55);
  float d = min(skin, min(throat, lip));
  float key = dot(q, vec2(-0.43, 0.74)) - 0.52 * r * r;
  float shade = smoothstep(-1.15, 0.55, key);
  if (EDGE < 0.2) shade = 0.24 + 0.55 * step(-0.48, key) + 0.21 * step(0.1, key);
  vec3 body = mix(c0 * 0.53, c0, shade);
  float bounce = smoothstep(0.71, 0.95, r) * (1.0 - smoothstep(0.93, 1.0, r));
  body = mix(body, c1, 0.38 * bounce * smoothstep(0.0, 0.6, -q.y));
  vec2 w = q + vec2(0.05 + p_gleam, -0.03);
  float arc = max(abs(length(w) - 0.64) - 0.096, abs(w.x + 0.37) - 0.188);
  float glint = max(arc, 0.25 - w.y);
  float dotD = length(w - vec2(-0.635, 0.24)) - 0.064;
  float shine = fillw(min(glint, dotD), 0.12);
  body = mix(body, c2, p_gloss * shine);
  return vec4(inked(body, d), fill(d));
}`,
});
