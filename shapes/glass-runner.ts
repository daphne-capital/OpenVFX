import { defineShape } from '../core/define.ts';

// Work in cell coordinates to keep the fine highlights sharp even on a pane-sized quad.
export const dewPane = defineShape({
  name: 'dew-pane',
  about: 'Scattered beads held against the glass by surface tension.',
  params: { count: 12, radius: 0.1, phase: 0, shrink: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = (uv + 1.0) * 3.0;
  vec2 cell = floor(grid);
  float rank = mod((cell.x + 6.0 * cell.y) * 13.0 + floor(PLAY * 36.0), 36.0);
  vec2 key = cell + vec2(p_phase, PLAY) * 8.0;
  vec2 shift = vec2(hash21(key), hash21(key + 2.71)) - 0.5;
  vec2 p = fract(grid) - 0.5 - shift * 0.56;
  float r = p_radius * (0.55 + 0.49 * hash21(key + 4.2)) * p_shrink;
  float d = length(p) - r;
  float rim = smoothstep(0.37 * r, max(0.001, r), length(p));
  vec3 tint = mix(c0, c1, rim * 0.64);
  float spot = length(p - vec2(-0.26, 0.33) * r) - 0.33 * r;
  vec3 bead = mix(tint, c2, fillw(spot / 3.0, 0.012));
  float mask = step(rank + 0.5, p_count) * step(0.001, r);
  return vec4(bead, mask * fillw(d / 3.0, 0.03));
}`,
});

/** A bead pressed against a pane, with a pinched heel and a reflected window. */
export const glassRunner = defineShape({
  name: 'glass-runner',
  about: 'A convex drop with a narrow heel, a curved caustic and two reflected lights.',
  params: { pull: 0.45, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x *= 1.0 + p_pull * smoothstep(0.0, 0.88, -uv.y) * 1.6;
  q.y /= 0.88 + p_pull * 0.16;
  float d = length(q) - 0.87;
  float pool = smoothstep(-0.7, 0.5, q.y - 0.36 * q.x);
  vec3 paint = mix(c0, c1, 0.13 + 0.78 * pool);
  float lip = smoothstep(0.53, 0.76, length(q + vec2(-0.08, 0.12)));
  paint = mix(paint, c1, lip) * (1.0 - 0.35 * lip);
  paint = mix(paint, c2, 0.28 * smoothstep(0.1, 0.77, -q.y));
  float arc = abs(length(q + vec2(0.12, 0.02)) - 0.63) - 0.095;
  float gleam = fillw(arc, 0.15) * smoothstep(0.04, 0.55, q.x - q.y);
  vec2 sky = rot2(-0.48) * (q - vec2(-0.29, 0.34));
  float pane = length(sky * vec2(0.72, 1.16)) - 0.19;
  float pin = length(q - vec2(0.09, 0.51)) - 0.077;
  float light = max(gleam, fillw(min(pane, pin), 0.19));
  paint = mix(paint, c2, min(1.0, light * p_shine));
  return vec4(inked(paint, d), fillw(d, 0.45));
}`,
});
