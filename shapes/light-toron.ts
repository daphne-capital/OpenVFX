// Shapes for light.sahel-architecture: a lit mud wall, a row of projecting beam ends on it, the shadows the beams
// cast across it and the glints on their ends. All four share one layout so they line up: `count` beam ends along a
// row at height `row`, spread over `span` of the wall's width, each `stub` long. The quad is the wall, drawn in
// half-height units (the wall is `ASPECT` wide and 2 high), so every distance below is in those units.
import { defineShape } from '../core/define.ts';

const COMMON = `
const float MARGIN = 0.32;
vec2 plan(vec2 uv) { return uv * vec2(ASPECT, 1.0); }
// Centre of beam end i of n, along the row.
vec2 stubAt(int i, float n) {
  float t = n > 1.0 ? (float(i) / (n - 1.0) - 0.5) * 2.0 : 0.0;
  return vec2(t * p_span * (ASPECT - MARGIN), p_row);
}
// Signed distance to the wall's rounded outline.
float wallD(vec2 q) {
  vec2 b = vec2(ASPECT - 0.04, 0.96) - 0.22;
  vec2 a = abs(q) - b;
  return length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.22;
}
`;

/** The layout every shape of the set shares. */
const layout = { count: 6, span: 0.8, row: 0.5, stub: 0.2 };

/** The sunlit wall: a rounded panel, bright where the low sun reaches it and dim far from it. */
export const toronWall = defineShape({
  name: 'toron-wall',
  about: 'The wall the beams stand out of: a rounded panel lit from the upper left. c0 is the sunlit mud, c1 the dim mud, c2 the hottest patch by the sun.',
  params: { ...layout, light: 1, tone: 0.5 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = plan(uv);
  float d = wallD(q);
  // The sun stands off the upper left corner: the wall is brightest there and dims with distance from it.
  float dd = length((q - vec2(-ASPECT, 1.1)) / vec2(ASPECT * 1.6, 1.8));
  float g = 1.1 - 0.9 * dd;
  float flat_ = step(EDGE, 0.2);
  float grain = 0.86 + 0.28 * vnoise(q * 6.0 + vec2(PLAY * 17.0, 3.0));
  float lit = g * p_light * mix(grain, 1.0, flat_);
  float inside = fill(d);
  // Flat styles: a solid two-tone wall. Soft styles: light that fades out toward the shadow side.
  vec3 mud = mix(c1, INK, p_tone * flat_);
  vec3 sun = mix(c0, INK, 0.12 * flat_);
  vec3 col = mix(mud, sun, mix(clamp(lit, 0.0, 1.0), step(0.36, lit), flat_));
  // The hottest patch, nearest the sun, takes the third colour.
  col = mix(col, c2, mix(smoothstep(0.6, 1.0, lit) * 0.7, step(0.6, lit), flat_));
  col = inked(col, d);
  float a = inside * mix(clamp(lit * 0.9, 0.0, 0.85), 1.0, flat_);
  return vec4(col, a);
}`,
});

/** The shadows the beams cast on the wall: tapering bands that run down and away from the sun. */
export const toronShadows = defineShape({
  name: 'toron-shadows',
  about: 'One shadow band per beam end, running down and away from the sun, kept on the wall. Colour c0 darkened toward ink by dim.',
  params: { ...layout, len: 1, angle: 0.5, dim: 0.6 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = plan(uv);
  vec2 dir = vec2(cos(p_angle), -sin(p_angle));
  float soft = smoothstep(0.1, 0.5, EDGE);
  float cover = 0.0;
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, p_count);
    vec2 a = stubAt(i, p_count) + dir * p_stub * 0.8;
    vec2 pa = q - a;
    float L = max(p_len, 0.02);
    float t = clamp(dot(pa, dir) / L, 0.0, 1.0);
    float dist = length(pa - dir * L * t);
    // Soft light spreads the shadow's edge as it travels; a flat style tapers it to a point instead.
    float w = p_stub * 0.5 * mix(1.0 - 0.6 * t, 1.0 + 0.9 * t, soft);
    float c = fillw(dist - w, 0.3) * mix(1.0, 1.0 - 0.8 * t * t, soft);
    cover = max(cover, c * on);
  }
  float onWall = fill(wallD(q) + 0.01);
  return vec4(mix(c0, INK, p_dim), cover * onWall * mix(1.0, 0.92, soft));
}`,
});

/** The beam ends themselves: short rounded logs, hot at the end facing the sun, with a halo in soft styles. */
export const toronBeams = defineShape({
  name: 'toron-beams',
  about: 'A row of projecting beam ends lit by the low sun. c0 is the log, c1 the hot sunward end, c2 the shaded end.',
  params: { ...layout, bloom: 1, bright: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = plan(uv);
  float cover = 0.0;
  float halos = 0.0;
  float best = 1e3;
  vec2 bestP = vec2(0.0);
  vec2 half_ = vec2(p_stub * 1.15, p_stub * 0.55);
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, p_count);
    vec2 p = q - stubAt(i, p_count);
    vec2 a = abs(p) - (half_ - 0.05);
    float d = length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.05 + (1.0 - on) * 1e3;
    halos += halo(max(d, 0.0), p_stub * 1.8) * on;
    if (d < best) { best = d; bestP = p; }
  }
  float inside = fillw(best, 0.2);
  float t = clamp(bestP.x / half_.x * 0.5 + 0.5, 0.0, 1.0);
  float top = clamp(0.5 - bestP.y / half_.y * 0.5, 0.0, 1.0);
  // Hot at the sunward end and along the top, deepening toward the shaded end.
  vec3 col = mix(c1, c0, smoothstep(0.15, 0.95, t + 0.3 * (1.0 - top)));
  col = mix(col, c2, smoothstep(0.55, 1.0, t) * 0.65);
  // The sun sinking: the whole log dims toward its shaded colour.
  col = mix(c2, col, clamp(0.35 + 0.65 * p_bright, 0.0, 1.0));
  col = inked(col, best);
  float bloom = EDGE * 0.4 * p_bloom * clamp(halos, 0.0, 1.0);
  float a = max(inside, bloom);
  return vec4(mix(c0, col, clamp(inside / max(a, 0.0001), 0.0, 1.0)), a);
}`,
});

/** Four-pointed glints that wake and sleep on the sunward end of each beam. Whole twinkles per layer period. */
export const toronGlints = defineShape({
  name: 'toron-glints',
  about: 'A small four-point star on the sunward end of each beam end, each twinkling at its own time. c0 is the star, c1 its core.',
  params: { ...layout, size: 1, beat: 3 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = plan(uv);
  float cover = 0.0;
  float core = 0.0;
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, p_count);
    vec2 p = q - stubAt(i, p_count) - vec2(-p_stub * 0.95, p_stub * 0.25);
    float ph = hash21(vec2(float(i), 3.7));
    float tw = 0.5 + 0.5 * sin(6.2831853 * (U * floor(p_beat + 0.5) + ph));
    tw = tw * tw * tw;
    float r = p_stub * (0.3 + 1.7 * tw) * p_size;
    // |x|^(1/2) + |y|^(1/2) = r^(1/2) is a four-pointed star.
    float d = pow(sqrt(abs(p.x)) + sqrt(abs(p.y)), 2.0) - r;
    cover = max(cover, fillw(d * 1.2, 0.2) * step(0.04, tw) * on);
    core = max(core, fillw((d + r * 0.55) * 1.6, 0.2) * step(0.04, tw) * on);
  }
  return vec4(mix(c0, c1, core), cover);
}`,
});
