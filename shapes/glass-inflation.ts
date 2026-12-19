import { defineShape } from '../core/define.ts';

// A clear middle, with most of the light collected at grazing incidence.
export const glassWall = defineShape({
  name: 'inflated-glass-wall',
  about: 'A transparent blown wall with a bright lip and a darker return inside the glass.',
  params: { thickness: 0.052, loss: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  float key = dot(n, vec2(-0.6, 0.8));
  float light = 0.5 + 0.5 * key;
  float w = max(PIXEL * 1.1, p_thickness * (0.85 + 0.55 * key * key + 0.37 * p_flat));
  float depth = 0.91 - r;
  float d = abs(depth - 0.5 * w) - 0.5 * w;
  float edge = fillw(d, w);
  float returnLine = fillw(abs(depth - 1.68 * w) - w * 0.19, w * 0.45);
  returnLine *= smoothstep(0.22, 0.62, -key + n.x * 0.32);
  float rim = max(edge, returnLine);
  float lip = smoothstep(0.18, 0.81, depth / w);
  vec3 body = mix(c1, c0, 0.22 + 0.7 * light);
  vec3 glass = mix(body, c2, (1.0 - lip) * (0.32 + 0.68 * key * key));
  glass = mix(glass, c1, returnLine * 0.68);
  float film = (1.0 - p_flat) * fillw(-depth, w) * pow(clamp(r / 0.91, 0.0, 1.0), 5.0) * (0.14 + 0.3 * key * key);
  float cut = p_loss * 1.16 - abs(key);
  float openEdge = mix(1.0 - smoothstep(0.0, 0.13, cut), 1.0 - step(0.065, cut), p_flat);
  return vec4(mix(inked(glass, d * 5.0), glass, returnLine), max(rim, film) * openEdge);
}`,
});

// Bend a strip of reflected sky around the sphere. Its centreline follows a
// circle, but the ends taper like the projected image of a long skylight.
export const glassReflection = defineShape({
  name: 'inflated-glass-reflection',
  about: 'A foreshortened strip of reflected light with a smaller detached pane.',
  params: { arc: 0.4, breadth: 0.09, distance: 0.62, pane: 1, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / p_arc;
  float y = length(uv) - p_distance;
  float halfWidth = max(0.54 * PIXEL, p_breadth);
  float d = (length(vec2(x, y / halfWidth)) - 1.0) * halfWidth;
  d = max(d, -uv.y);
  float pane = length(uv - vec2(p_arc + 0.075, sqrt(max(0.01, p_distance * p_distance - p_arc * p_arc)) - 0.06)) - 0.66 * halfWidth;
  float a = max(fillw(d, halfWidth), p_pane * fillw(pane, halfWidth));
  float soft = (1.0 - p_flat) * 0.28 * halo(max(0.0, d), halfWidth * 1.8);
  vec3 tint = mix(c0, c1, smoothstep(-0.8, 0.95, x));
  vec3 shine = mix(tint, c2, 1.0 - smoothstep(0.1, 0.92, abs(y / halfWidth)));
  return vec4(shine, max(a, soft));
}`,
});
