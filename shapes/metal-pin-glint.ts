import { defineShape } from '../core/define.ts';

// The cap and the point share a local frame: x in head radii, y in half lengths.
export const metalPin = defineShape({
  name: 'metal-pin',
  about: 'A pointed pin with cylindrical facets, a rolled lip and a domed contact face.',
  params: { gauge: 0.31, gleam: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float w = p_gauge * clamp((y + 0.93) / 0.38, 0.0, 1.0);
  float stem = max(abs(x) - w, max(-0.93 - y, y - 0.59));
  float side = x / max(w, 0.001);
  float bevel = 1.0 - smoothstep(0.52, 1.0, abs(side));
  float stripe = 1.0 - smoothstep(0.08, 0.44, abs(side + 0.32));
  vec3 steel = mix(c1, c0, 0.12 + 0.78 * bevel);
  steel = mix(steel, c2, max(stripe, 0.67 * smoothstep(0.62, 0.91, side)));
  steel *= 0.68 + 0.32 * smoothstep(0.05, 0.36, 0.56 - y);
  vec2 rim = vec2(x / 0.89, (y - clamp(y, 0.56, 0.69)) / 0.123);
  float edge = (length(rim) - 1.0) * 0.34;
  vec2 face = vec2(x / 0.89, (y - 0.69) / 0.123);
  float r = length(face);
  vec3 lip = mix(c1, c0, smoothstep(-0.08, 0.28, x) + 0.7 * (1.0 - smoothstep(-0.7, -0.35, x)));
  lip = mix(lip, c2, 1.0 - smoothstep(0.03, 0.16, abs(x + 0.52)));
  float sheen = 1.0 - smoothstep(0.0, 0.52, abs(face.x + face.y * 0.48 + 0.26 - 0.42 * p_gleam));
  vec3 top = mix(c0, c2, 0.22 + 0.78 * sheen);
  top = mix(top, c1, 0.7 * smoothstep(0.65, 0.91, r));
  top = mix(top, c2, smoothstep(0.87, 1.0, r));
  vec3 cap = mix(lip, top, 1.0 - smoothstep(0.94, 1.02, r));
  float d = min(edge, stem);
  vec3 metal = mix(steel, cap, fillw(edge, 0.12));
  return vec4(inked(metal, d * 1.65), fillw(d, 0.25));
}`,
});

export const pinRay = defineShape({
  name: 'pin-ray',
  about: 'Four concave rays around a sharp reflective point with a soft fringe in luminous styles.',
  params: { breadth: 0.17, span: 1, aspect: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(p_aspect, 1.0) / max(p_span, 0.001);
  float t = max(q.x, q.y);
  float root = max(0.0, 1.0 - t / 0.93);
  float arm = p_breadth * root * (0.46 + 0.54 * root);
  float d = max(min(q.x, q.y) - max(arm, PIXEL * 0.53 * sqrt(root)), t - 0.93);
  float a = fillw(d, 0.12);
  float haze = EDGE * 0.48 * halo(length(q), 0.53);
  float feather = 1.0 - smoothstep(0.62, 0.94, t);
  vec3 shine = mix(c0, c1, smoothstep(0.08, 0.65, t));
  shine = mix(c2, shine, smoothstep(0.05, 0.29, t));
  return vec4(mix(c1, shine, a), max(a, haze) * feather);
}`,
});
