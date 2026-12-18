import { defineShape } from '../core/define.ts';

// Both passes use the same board ends and gaps so that the light breaks at each joint.
const deck = `
vec3 board(vec2 uv) {
  float y = (uv.y / 1.76 + 0.5) * p_boards;
  float row = floor(y);
  float seed = hash21(vec2(row, PLAY * 17.0));
  float end = 0.93 - 0.08 * seed;
  float dy = (abs(fract(y) - 0.5) - 0.5) * 1.76 / p_boards;
  float d = max(abs(uv.x) - end, max(abs(uv.y) - 0.88, dy)) + 0.008;
  return vec3(d, fract(y) - 0.5, seed);
}`;

export const timberDeck = defineShape({
  name: 'wood-caustics-deck',
  about: 'Staggered timber slats with tapered grain around dark oval knots and a bevel along each lip.',
  params: { boards: 5, grain: 6 },
  glsl: `${deck}
vec4 shape(vec2 uv) {
  vec3 b = board(uv);
  float x = uv.x + 0.61 - 1.22 * b.z;
  float y = b.y - 0.14 * sin(23.0 * b.z);
  float knot = length(vec2(x * 2.4, y));
  float bend = y + 0.09 * sin(uv.x * 4.0 + 22.0 * b.z) + 0.04 * sin(8.0 * x + y * 3.0);
  float line = bend + 0.16 * sin(5.0 * y) * exp(-abs(x) * 6.0);
  float eye = 1.0 - smoothstep(0.14, 0.30, knot);
  float grain = mix(sin(6.283185 * p_grain * line + 1.8 * sin(line * 11.0 + 4.0 * x)),
                    cos(knot * 62.0), eye);
  float fibre = smoothstep(0.15, 0.98, grain) * (0.7 + 0.3 * cos(x * 4.0 + b.z * 43.0));
  float tint = 0.42 + 0.17 * b.z + 0.13 * b.y - 0.23 * fibre;
  tint *= 0.48 + 0.52 * smoothstep(0.025, 0.10, knot);
  float varnish = smoothstep(0.63, 0.92, fibre) + smoothstep(0.30, 0.42, b.y);
  vec3 wood = mix(c0, c1, 0.1 + 0.77 * min(1.0, varnish)) * tint;
  wood = mix(wood, c2, 0.28 * smoothstep(0.39, 0.48, b.y));
  return vec4(inked(wood, b.x * 3.4), fillw(b.x, 0.055));
}`,
});

export const tideLace = defineShape({
  name: 'wood-caustics-lace',
  about: 'Bent ripples focus into a network of fine light ridges with hot spots at the junctions.',
  params: { boards: 5, cells: 3, travel: 0.5, bend: 0.2, strand: 0.055, phase: 0, glints: 0 },
  glsl: `${deck}
vec4 shape(vec2 uv) {
  vec3 b = board(uv);
  vec2 q = uv * vec2(1.0, 0.76) * p_cells;
  float t = U * 6.2831853 + p_phase;
  vec2 drift = vec2(cos(t), 0.62 * sin(t)) * p_travel;
  q += drift + vec2(2.0, 4.0) * PLAY;
  q += p_bend * vec2(sin(3.7 * q.y + drift.x) + 0.45 * cos(5.6 * q.x - q.y),
                     cos(3.4 * q.x - drift.y) + 0.47 * sin(5.2 * q.y + q.x));
  vec2 cell = floor(q);
  vec2 f = fract(q);
  vec3 best = vec3(9.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 off = vec2(float(i), float(j));
      vec2 id = cell + off;
      vec2 a = vec2(hash21(id), hash21(id + vec2(8.4, 3.6))) * 6.2831853;
      vec2 site = off + 0.5 + 0.27 * sin(a + drift * 1.9);
      float d = length(site - f);
      best.z = min(best.z, max(best.y, d));
      best.y = min(best.y, max(best.x, d));
      best.x = min(best.x, d);
    }
  }
  float ridge = best.y - best.x;
  float focus = 1.0 - smoothstep(0.035, 0.29, best.z - best.x);
  float wave = 0.5 + 0.5 * sin(2.2 * q.x + 3.2 * q.y + 2.0 * drift.y);
  float w = p_strand * (0.87 + 0.59 * wave + 0.42 * focus);
  float clipBoard = fillw(b.x + 0.007, 0.04);
  float edge = 1.0 - smoothstep(0.66, 1.12, length(uv * vec2(0.89, 1.06)));
  float dist = ridge / (1.7 * p_cells);
  float width = max(PIXEL * 0.46, w / (1.7 * p_cells)) * edge;
  if (p_glints > 0.5) {
    float hot = (best.z - best.x) / (1.7 * p_cells);
    float rad = width * (1.7 + wave);
    float spot = fillw(hot - rad, 0.04);
    return vec4(mix(c0, c1, 0.43 * focus) * 1.25, max(spot, EDGE * 0.65 * halo(hot, rad * 3.0 + 0.001)) * clipBoard);
  }
  float thread = fillw(dist - width, 0.035);
  float haze = EDGE * 0.46 * halo(dist, width * 4.2 + 0.001);
  vec3 col = mix(c0, c1, smoothstep(0.18, 0.72, wave)) * 1.16;
  col = mix(col, c2, 0.62 * focus);
  return vec4(col, max(thread, haze) * clipBoard);
}`,
});
