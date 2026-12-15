// Shapes for a build cursor over a grid: a see-through tower, the lines of the grid round it and the square that
// lights under it. Every size is in uv (the quad is -1..1), so a layer that shrinks closes the whole picture with it.
import { defineShape } from '../core/define.ts';

/**
 * A small stone tower seen from the front: a plinth, a shaft that narrows toward the top, a parapet and three
 * merlons, with a window slit. `shimmer` cuts faint scan bands that drift up it, like a projection.
 */
export const ghostTower = defineShape({
  name: 'ghost-tower',
  about: 'A tower silhouette with a window slit and drifting scan bands: c0 the stone, c1 the parapet and merlons, c2 the window.',
  params: { shimmer: 0.5, bands: 9 },
  glsl: `vec4 shape(vec2 uv) {
  float hw = 0.36 + 0.1 * clamp((0.45 - uv.y) / 1.25, 0.0, 1.0);
  float dBody = max(abs(uv.x) - hw, abs(uv.y + 0.175) - 0.625);
  vec2 pl = abs(uv - vec2(0.0, -0.85)) - vec2(0.58, 0.05);
  float dPlinth = max(pl.x, pl.y);
  vec2 pa = abs(uv - vec2(0.0, 0.535)) - vec2(0.52, 0.085);
  float dParapet = max(pa.x, pa.y);
  vec2 mb = abs(uv - vec2(0.0, 0.72)) - vec2(0.52, 0.1);
  float dGap = (abs(fract((uv.x + 0.52) / 0.347) - 0.5) - 0.29) * 0.347;
  float dMerlon = max(max(mb.x, mb.y), dGap);
  float d = min(min(dBody, dPlinth), min(dParapet, dMerlon));
  vec2 wn = abs(uv - vec2(0.0, 0.05)) - vec2(0.06, 0.17);
  float inWindow = 1.0 - step(0.0, max(wn.x, wn.y));
  float top = step(0.45, uv.y);
  vec3 rgb = mix(c0, c1, top);
  rgb = mix(rgb, c2, inWindow);
  float scan = 0.5 + 0.5 * sin(uv.y * p_bands * 3.14159 - T * 2.4);
  float band = mix(1.0, 0.62 + 0.38 * smoothstep(0.2, 0.8, scan), p_shimmer);
  float halo = EDGE * 0.3 * halo(max(d, 0.0), 0.12);
  return vec4(inked(rgb, d), max(fill(d) * band, halo));
}`,
});

/**
 * The grid round a cell: lines at every cell edge, the cell whose centre is the middle of the quad. They get thinner
 * toward `reach` cells out and are gone half a cell past it, so no line meets the quad's edge. `cell` is the cell's
 * width in uv, and the quad should be `reach + 1` cells across from the middle: cell = 1 / (reach + 1).
 */
export const gridPatch = defineShape({
  name: 'grid-patch',
  about: 'Square grid lines round a cell, fading away with distance: c0 the lines near the middle, c1 the lines farther out.',
  params: { cell: 0.33, reach: 2, width: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 f = fract(uv / p_cell + 0.5);
  vec2 g = min(f, 1.0 - f) * p_cell;
  float r = max(abs(uv.x), abs(uv.y)) / p_cell;
  float life = clamp((p_reach + 0.5 - r) / 0.9, 0.0, 1.0);
  float w = p_width * life;
  float d = min(g.x, g.y) - w * 0.5;
  float a = fill(d) * smoothstep(0.0, 0.12, life);
  return vec4(mix(c0, c1, clamp(r / max(p_reach, 0.5), 0.0, 1.0)), a);
}`,
});

/**
 * The square a cursor stands in lit up: a frame with bright corners and, in soft styles, a faint fill. `half` is the
 * frame's half-width in uv.
 */
export const cellFrame = defineShape({
  name: 'cell-frame',
  about: 'A square outline with corner dots, filled faintly in soft styles: c0 the frame, c1 the corners and fill.',
  params: { half: 0.8, width: 0.06, dot: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_half);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float frame = abs(sd) - p_width * 0.5;
  float corner = length(abs(uv) - vec2(p_half)) - p_dot;
  float d = min(frame, corner);
  float inner = EDGE * 0.16 * fill(sd);
  float glowing = EDGE * 0.35 * halo(max(d, 0.0), 0.1);
  float onCorner = 1.0 - smoothstep(0.0, p_dot, corner + p_dot);
  vec3 rgb = mix(c0, c1, max(onCorner, 0.0));
  return vec4(rgb, max(max(fill(d), inner), glowing));
}`,
});
