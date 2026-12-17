import { defineShape } from '../core/define.ts';

// The origin is the point where the snout breaks the surface. Keep the wave
// pinned there so the last tip of the tail follows the head into the same hole.
export const divingSnake = defineShape({
  name: 'diving-snake',
  about: 'A tapered swimming snake with saddle markings, a wet dorsal stripe and a forked tongue.',
  params: { nose: -1, bend: 0.34, waves: 4, phase: 0, girth: 0.15, bands: 9, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(2.06, 1.68) + vec2(-1.48, 0.65);
  float x = min(q.x, p_nose);
  float back = p_nose - x;
  float a = p_waves * x + p_phase + 0.3 * PLAY;
  float fadeIn = smoothstep(0.0, 0.8, -x);
  float neck = 0.18 + 0.82 * smoothstep(0.05, 0.7, back);
  float line = -0.36 * x + p_bend * sin(a) * fadeIn * neck;
  float slope = -0.36 + p_bend * cos(a) * fadeIn * neck * p_waves;
  vec2 z = vec2(q.x - p_nose, q.y - line);
  vec2 h = vec2(z.x - 0.36 * z.y, z.y + 0.36 * z.x) / (1.32 * p_girth);
  float crossY = (q.y - line) * inversesqrt(1.0 + slope * slope);
  float r = p_girth * smoothstep(0.0, 1.38, 2.48 - back) * (0.72 + 0.28 * smoothstep(0.17, 0.68, back));
  float body = max(abs(crossY) - r, max(q.x - p_nose, back - 2.48));
  float head = (length(vec2((h.x + 0.14) * 0.66, h.y * (0.79 + 0.14 * h.x))) - 1.0) * p_girth;
  head = max(head, -h.x * p_girth - 1.7 * p_girth);
  float d = min(body, head);
  float side = crossY / max(0.01, r);
  float saddle = abs(fract(back * p_bands / 2.48 + 0.21 * abs(side)) - 0.5);
  float mask = smoothstep(0.15, 0.22, saddle) * smoothstep(0.2, 0.38, back);
  vec3 col = mix(c0, c1, 0.75 * mask + 0.24 * (1.0 - smoothstep(-0.9, 0.32, side)));
  float stripe = abs(side - 0.4) - 0.115;
  float wet = smoothstep(-0.55, 0.26, sin(12.0 * q.x - 3.0 * p_phase));
  col = mix(col, c2, fillw(stripe * r, 0.022) * wet * smoothstep(0.16, 0.29, back));
  vec2 eye = vec2(h.x - 0.23, abs(h.y) - 0.68);
  col = mix(col, c2, fillw((length(eye) - 0.34) * p_girth, 0.04));
  col = mix(col, c1 * 0.19, fillw((length(eye * vec2(1.7, 1.0)) - 0.24) * p_girth, 0.03));
  col = mix(col, c2, fillw((length((h - vec2(-0.24, 0.25)) * vec2(0.49, 1.0)) - 0.13) * p_girth, 0.018));
  float fork = max(abs(abs(h.y) - 0.49 * max(0.0, h.x - 1.95)) - 0.113, max(1.12 - h.x, h.x - 2.76)) * p_girth;
  col = mix(col, c2, step(fork, d));
  d = min(d, fork);
  // Break the silhouette into staggered little rods aligned with the spine.
  vec2 grid = vec2((p_nose - q.x) * 6.8, crossY * 14.0);
  grid.x += hash21(vec2(floor(grid.y), PLAY));
  float fleck = hash21(floor(grid) + PLAY);
  vec2 bar = fract(grid) - 0.5;
  float cut = max(abs(bar.x) - 0.32 - 0.14 * fleck, abs(bar.y + bar.x * (fleck - 0.5)) - 0.36);
  // The central filings pack together; isolated rods fan out at the edges.
  float fringe = smoothstep(-0.09, 0.055, d);
  float spread = (0.055 + 0.095 * fleck) * smoothstep(0.0, 0.45, 2.48 - back);
  float gaps = cut - 0.15 * (1.0 - fringe);
  d = max(d - spread * p_grain, gaps * 0.18 - (1.0 - p_grain) * 0.35);
  col = mix(col, mix(c1, c2, 0.12 + 0.85 * fleck), p_grain * 0.89);
  d = max(d, q.x - 0.045 + 0.2 * q.y);
  return vec4(inked(col, d * 1.45), fillw(d * 0.62, 0.065));
}`,
});
