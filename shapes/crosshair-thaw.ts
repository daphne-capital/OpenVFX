import { defineShape } from '../core/define.ts';

// Both passes cut against exactly the same glass. The outside is chipped along
// crystal planes; only the small ripples on the inside move with the water.
const cut = `
vec2 iceDistances(vec2 v) {
  vec2 q = abs(rot2(p_turn) * v);
  float plane = max(q.x, dot(q, vec2(0.5, 0.8660254)));
  float chip = vnoise(v * 9.0 + p_turn) + 0.45 * vnoise(v * 27.0 - p_turn);
  float outside = plane - 0.775 + 0.098 * (chip - 0.62);
  float wet = length(v) - p_open + 0.024 * (vnoise(v * 14.0 + p_turn) - 0.5);
  return vec2(outside, wet);
}`;

export const frozenPane = defineShape({
  name: 'crosshair-frozen-pane',
  about: 'A chipped plate of ice with triangular facets and fern-like frost around an expanding hole.',
  params: { open: 0.35, turn: 0, grain: 4, shade: 1 },
  glsl: `${cut}
vec4 shape(vec2 uv) {
  vec2 edge = iceDistances(uv);
  vec2 p = rot2(p_turn) * uv * p_grain;
  vec2 grid = vec2(p.x - 0.57735 * p.y, 1.1547 * p.y);
  vec2 cell = floor(grid);
  vec2 f = fract(grid);
  float split = step(1.0, f.x + f.y);
  float facet = hash21(cell + vec2(7.3, 3.1) * split + p_turn);
  float sheet = vnoise(uv * 4.0 + p_turn);
  float d = max(edge.x, -edge.y);
  float depth = clamp(0.06 + 0.56 * facet + 0.26 * sheet - 0.19 * uv.y, 0.0, 1.0);
  vec3 glass = mix(c0, c1, depth * p_shade);
  // Fold each crystal into a sixty-degree sector, then grow paired barbs
  // along its spine. The two axes of the triangular lattice stay aligned.
  vec2 a = abs(vec2(f.x + f.y * 0.5, 0.8660254 * f.y) - vec2(0.75, 0.433));
  vec2 b = vec2(dot(a, vec2(0.5, 0.8660254)), abs(dot(a, vec2(-0.8660254, 0.5))));
  vec2 ray = a.y < b.y ? a : b;
  float barb = abs(fract((ray.x - 0.57735 * ray.y) * 12.0) - 0.5) / 12.0;
  float branch = max(barb - 0.015, ray.y - 0.42 * (0.35 - ray.x));
  float fern = max(min(ray.y - 0.022, branch), ray.x - 0.36);
  float frost = fillw(fern / p_grain, 0.024) * smoothstep(0.18, 0.62, sheet);
  float seam = abs(f.x + f.y - 1.0) * 0.866 / p_grain;
  float reflection = stroke(seam, 0.007) * smoothstep(0.5, 0.95, facet);
  float bevel = smoothstep(-0.055, -0.016, edge.x) * (0.6 + 0.32 * uv.y);
  glass = mix(glass, c2, max(bevel, max(frost, reflection)));
  return vec4(inked(glass, d * 2.8), fillw(d, 0.12));
}`,
});

export const thawLip = defineShape({
  name: 'crosshair-thaw-lip',
  about: 'Wet inner bevel with pendant beads and glints along the cut.',
  params: { open: 0.35, turn: 0, lip: 0.04, strength: 1 },
  glsl: `${cut}
vec4 shape(vec2 uv) {
  vec2 edge = iceDistances(uv);
  vec2 n = uv / max(length(uv), 0.001);
  float bead = vnoise(n * 7.0 + p_turn);
  float drops = pow(0.5 + 0.5 * sin(n.x * 24.0 + 5.0 * bead + p_turn), 4.0)
    * max(n.y, 0.0) * smoothstep(0.18, 0.72, bead);
  float w = p_lip * p_strength;
  float line = edge.y + w * drops;
  float d = max(edge.x, abs(line) - w * (0.55 + 0.5 * drops));
  float glint = smoothstep(0.35, 0.96, abs(dot(n, vec2(-0.6, 0.8))));
  vec3 water = mix(c1, c0, smoothstep(-w, w + 0.001, line));
  water = mix(water, c2, max(glint, 1.0 - smoothstep(0.0, 0.25 * w + 0.001, abs(line))));
  return vec4(water, fillw(d, 0.065));
}`,
});

export const sightPosts = defineShape({
  name: 'crosshair-thaw-sight',
  about: 'Four stepped sight posts with a floating pip and a contrasting keyline.',
  params: { gap: 0.25, weight: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv);
  vec2 axis = vec2(max(p.x, p.y), min(p.x, p.y));
  float w = max(p_weight, 0.64 * PIXEL);
  float post = max(axis.y - w * (0.55 + 0.45 * step(0.55, axis.x)), max(p_gap - axis.x, axis.x - 0.87));
  float pip = length(p) - w * 1.1;
  float d = min(post, pip);
  vec3 paint = mix(c0, c1, step(0.55, axis.x));
  float key = max(0.042, PIXEL * 0.8);
  return vec4(mix(c2, paint, fillw(d, 0.05)), fillw(d - key, 0.08));
}`,
});
