import { defineShape } from '../core/define.ts';

// Both the film and the water use the same uneven drying front. Keep the noise fixed
// on the pane so the contour exposes detail rather than dragging it outward.
const surface = `
float paneDistance(vec2 pt) {
  vec2 q = abs(pt) - vec2(0.84, p_height - 0.09);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.09;
}
float wetDistance(vec2 pt) {
  vec2 st = pt + vec2(p_salt, -p_salt);
  float d = length(pt * vec2(1.0, p_oval));
  float irregularity = vnoise(st * 4.5) + 0.38 * vnoise(st * 14.0) - 0.69;
  return d + p_rough * irregularity * smoothstep(0.0, 0.3, d) - p_front;
}`;

const surfaceParams = { height: 0.72, salt: 1, front: 0, oval: 1, rough: 0.16 };

export const windowMist = defineShape({
  name: 'center-defog-film',
  about: 'Cool cloudy film with a ragged translucent margin around a dry centre.',
  params: { ...surfaceParams, softness: 0.12 },
  glsl: `${surface}
vec4 shape(vec2 uv) {
  float pane = paneDistance(uv);
  float wet = wetDistance(uv);
  vec2 st = uv + vec2(p_salt);
  float clouds = 0.68 * vnoise(st * 3.2) + 0.32 * vnoise(st * 10.5);
  float sheen = uv.x - 0.42 * uv.y + 0.28;
  float beam = 1.0 - smoothstep(0.06, 0.31, abs(sheen));
  float mass = clamp(0.38 + 0.28 * uv.y + 0.6 * (clouds - 0.4), 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, p_softness, wet);
  float light = 0.15 + 0.27 * beam + 0.26 * mass + 0.21 * edge;
  if (EDGE < 0.2) {
    mass = floor(mass * 4.0) / 4.0;
    light = floor(light * 5.0) / 5.0;
  }
  vec3 tint = mix(mix(c2, c1, mass), c0, light);
  float a = fillw(pane, 0.12) * fillw(-wet, 0.35);
  if (EDGE > 0.2) a *= (0.55 + 0.31 * clouds) * (1.0 - 0.85 * edge);
  return vec4(inked(tint, 3.5 * pane), a);
}`,
});

export const clingingBeads = defineShape({
  name: 'center-defog-beads',
  about: 'Stationary water lenses taper to a pinprick as the pane warms underneath them.',
  params: { ...surfaceParams, cells: 6, radius: 0.21, lag: 0.08 },
  glsl: `${surface}
vec4 shape(vec2 uv) {
  vec2 grid = uv * p_cells + p_salt;
  vec2 id = floor(grid);
  float n = hash21(id + vec2(3.6, 8.1));
  vec2 offset = 0.22 + 0.56 * vec2(hash21(id), hash21(id + vec2(7.0, 3.0)));
  vec2 center = (id + offset - p_salt) / p_cells;
  float reach = wetDistance(center) + p_lag * (0.4 + n);
  float rad = p_radius * (0.38 + 0.62 * n) * smoothstep(-0.06, 0.13, reach);
  rad = min(rad, min(min(offset.x, 1.0 - offset.x), min(offset.y, 1.0 - offset.y)) * 0.82);
  vec2 q = fract(grid) - offset;
  q.y *= 0.97 - 0.14 * n;
  q.x *= 1.0 + 0.65 * q.y;
  float d = (length(q) - rad) / p_cells;
  vec2 local = q / max(rad, 0.001);
  float crescent = smoothstep(0.08, 0.82, -local.y + 0.25 * local.x);
  float glint = 1.0 - smoothstep(0.12, 0.42, length(local - vec2(-0.32, 0.4)));
  float rim = smoothstep(0.63, 1.0, length(local));
  vec3 tint = mix(mix(c1, c2, 0.34 + 0.54 * rim), c0, max(glint, 0.9 * crescent));
  float a = fillw(d, 0.04) * step(0.012, rad) * fillw(paneDistance(uv) + 0.012, 0.06);
  return vec4(inked(tint, 14.0 * d), a);
}`,
});
