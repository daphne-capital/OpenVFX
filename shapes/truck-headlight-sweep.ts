import { defineShape } from '../core/define.ts';

export const truckLights = defineShape({
  name: 'truck-headlight-sweep',
  about: 'A turning grille, paired shafts and elliptical tyre-track reflections on a fixed yard surface.',
  params: { layer: 0, turn: 0, span: 0.18, reach: 1.08, spread: 0.18, lens: 0.047, ruts: 6, texture: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float flatPaint = 1.0 - step(0.201, EDGE);
  float track = p_span * (1.0 - 0.45 * p_turn * p_turn);
  vec2 q = vec2(uv.x - 0.11 * p_turn, 0.57 - uv.y);
  q.y -= q.x * p_turn * 0.25;
  vec2 lamp = vec2(abs(q.x) - track, q.y);
  if (p_layer < 0.5) {
    float side = abs(q.x + 0.28 * q.y * p_turn);
    vec2 hood = vec2(side, abs(q.y + 0.118));
    vec2 box = hood - vec2(track + 0.06 - 0.14 * max(-q.y, 0.0), 0.158);
    float d = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.019;
    float grille = max(abs(q.x) - track * 0.56, abs(q.y) - 0.041);
    float ribs = step(0.62, fract((q.y + 0.012) * 33.0));
    float glass = max(side - track + 0.18 * (-q.y - 0.145), abs(q.y + 0.18) - 0.049);
    float split = step(0.011, side);
    float marker = max(abs(mod(side + 0.36 * track, 0.72 * track) - 0.36 * track) - 0.019, abs(q.y + 0.262) - 0.011);
    vec3 paint = mix(c1, c0, 0.24 + 0.34 * step(-0.124, q.y));
    paint = mix(paint, c1 * 0.3 + c0 * 0.14 * step(0.0, q.x + 0.085), fillw(glass, 0.06) * split);
    paint = mix(paint, mix(c1 * 0.26, c0, ribs), fillw(grille, 0.04));
    paint = mix(paint, c2, max(fillw(marker, 0.02), stroke(q.y - 0.046, 0.014)));
    return vec4(inked(paint, d * 3.0), fillw(d, 0.12));
  }
  if (p_layer > 2.5) {
    vec2 lens = lamp / p_lens;
    float r = length(lens * vec2(0.78, 1.14));
    float star = max(0.0, 1.0 - abs(lens.x) / 3.4 - abs(lens.y) * 6.0);
    float d = (r - 1.0) * p_lens;
    float a = max(fillw(d, p_lens), max(star, 0.72 * EDGE * halo(max(d, 0.0), 1.9 * p_lens)));
    return vec4(mix(c2, c0, smoothstep(0.64, 1.34, r)), a);
  }
  float run = p_reach * (1.0 - 0.62 * p_turn * p_turn);
  float t = q.y / run;
  float s = clamp(t, 0.0, 1.0);
  float shift = p_turn * run * s * 0.88;
  float x = abs(abs(q.x - shift) - track * (1.0 + 0.12 * s));
  if (p_layer < 1.5) {
    float width = mix(p_lens * 0.6, p_spread, s);
    float d = max(x - width, max(-q.y, q.y - run));
    float axis = 1.0 - smoothstep(0.12, 1.0, x / width);
    float a = fillw(d, width) * mix((0.23 + 0.55 * axis) * (1.0 - 0.48 * s), 1.0, flatPaint);
    vec3 shaft = mix(c1, c0, mix(axis, step(0.46, axis), flatPaint));
    return vec4(mix(shaft, c2, (1.0 - s) * axis * 0.7), a);
  }
  float dy = q.y - run;
  float radial = length(vec2(x, dy * 1.22)) / p_spread;
  float row = uv.y * p_ruts * 2.8 + p_texture;
  float grit = hash21(vec2(floor(uv.x * 13.0 + 0.4 * floor(row)), floor(row)));
  float glint = (1.0 - smoothstep(0.07, 0.21, abs(fract(row) - 0.5))) * step(0.28, grit);
  float d = (radial - 0.89 - 0.24 * glint - 0.12 * grit) * p_spread;
  float a = fillw(d, p_spread) * mix(1.0 - smoothstep(0.14, 1.24, radial), 1.0, flatPaint);
  vec3 pool = mix(c2, c0, smoothstep(0.16, 0.92, radial));
  return vec4(mix(pool, c1, glint * (0.48 + 0.39 * grit)), a);
}`,
});
