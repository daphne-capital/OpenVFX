import { defineShape } from '../core/index.ts';

export const crosswordSquare = defineShape({
  name: 'crossword-square',
  about: 'A ruled answer square with a raised paper face and a small clue number in its upper corner.',
  params: { border: 0.09, clue: 0, wet: 0 },
  glsl: `vec4 shape(vec2 local) {
  vec2 uv = local * 1.22;
  vec2 q = abs(uv) - vec2(0.86);
  float edge = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.095;
  float inset = edge + p_border + max(0.0, -uv.y - 0.63) * 0.32;
  vec3 paper = mix(c0, c2, 0.08 * (1.0 - uv.y) + 0.28 * p_wet);
  vec3 rim = mix(c1, c2, smoothstep(-0.52, 0.42, uv.y - uv.x));
  vec3 rgb = mix(rim, paper, fillw(inset, 0.18));
  if (p_clue > 0.5) {
    vec2 n = (uv - vec2(-0.645, 0.635)) / 1.22;
    float number = max(abs(n.x) - 0.028, abs(n.y) - 0.105);
    if (p_clue > 1.5) {
      float bars = max(abs(n.x) - 0.072, abs(abs(n.y) - 0.092) - 0.021);
      float diagonal = max(abs(n.x - 0.64 * n.y) - 0.03, abs(n.y) - 0.09);
      number = min(bars, diagonal);
    }
    vec3 clue = mix(c2 * 1.4, c1 * 0.5, smoothstep(0.25, 0.6, paper.r * 0.299 + paper.g * 0.587 + paper.b * 0.114));
    rgb = mix(rgb, clue, fillw(number, 0.07));
  }
  return vec4(inked(rgb, edge), fillw(edge, 0.23));
}`,
});

export const crosswordLetter = defineShape({
  name: 'crossword-letter',
  about: 'Three timed nib tracks per capital, with a bead of fresh ink that contracts as it dries.',
  params: { letter: 0, pen: 0, weight: 0.11, pooling: 0.5, slant: 0 },
  glsl: `float nibTrack(vec2 pt, vec2 a, vec2 b, float progress, float width) {
  vec2 line = b - a;
  float t = clamp(dot(pt - a, line) / dot(line, line), 0.0, clamp(progress, 0.0, 1.0));
  float pressure = 0.84 + 0.18 * sin(3.14159 * t) + 0.1 * t;
  float radius = width * pressure * smoothstep(0.0, 0.14, progress);
  float strokeDist = length(pt - a - t * line) - radius;
  float pool = length(pt - a - clamp(progress, 0.0, 1.0) * line) - radius * (1.0 + p_pooling * (1.0 - smoothstep(0.94, 1.42, progress)));
  return progress > 0.0 ? min(strokeDist, pool) : 2.0;
}
vec4 shape(vec2 uv) {
  vec2 pt = vec2(uv.x - (p_slant + 0.067 * (SEED - 0.5)) * uv.y, uv.y);
  vec2 a = vec2(-0.33, 0.51), b = vec2(0.33, 0.51);
  vec2 c = vec2(0.0, 0.51), d = vec2(0.0, -0.51);
  vec2 e = vec2(-0.33, -0.51), f = vec2(0.33, -0.51);
  float stages = 3.0;
  if (p_letter > 0.5 && p_letter < 1.5) {
    b = e; c = a; d = f; e = f; f = vec2(0.33, 0.51);
  } else if (p_letter > 1.5 && p_letter < 2.5) {
    b = e; c = vec2(0.38, 0.51); d = vec2(-0.33, -0.08); e = vec2(-0.07, 0.12); f.x = 0.39;
  } else if (p_letter > 2.5 && p_letter < 3.5) {
    a = vec2(-0.41, -0.51); b = c; d = vec2(0.41, -0.51);
    e = vec2(-0.28, -0.16); f = vec2(0.28, -0.16);
  } else if (p_letter > 3.5) {
    a.x = -0.42; b.x = 0.42; stages = 2.0;
  }
  float t = p_pen * stages;
  float dist = min(nibTrack(pt, a, b, t, p_weight), nibTrack(pt, c, d, t - 1.0, p_weight));
  if (stages > 2.5) dist = min(dist, nibTrack(pt, e, f, t - 2.0, p_weight));
  float grain = vnoise(uv * 23.0 + vec2(SEED * 31.0));
  dist += (grain - 0.5) * p_weight * 0.24;
  float wet = 1.0 - smoothstep(0.84, 1.22, p_pen);
  float paperValue = c2.r * 0.299 + c2.g * 0.587 + c2.b * 0.114;
  float reverse = 1.0 - smoothstep(0.24, 0.54, paperValue);
  vec3 dye = mix(c0, c1, 0.1 * grain + 0.29 * wet + 0.52 * reverse);
  dye *= mix(0.59, 1.65, reverse);
  dye = mix(dye, c2, wet * 0.5 * smoothstep(0.65, 0.96, grain));
  return vec4(inked(dye, dist), fillw(dist, p_weight));
}`,
});
