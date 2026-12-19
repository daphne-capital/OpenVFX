import { defineShape } from '../core/define.ts';

export const paperRound = defineShape({
  name: 'paper-round',
  about: 'A punched circle with a turning paper lip, or a dry ink impression with an open centre.',
  params: { face: 1, curl: 0.32, opening: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float depth = 0.15 + 0.85 * abs(p_face);
  vec2 q = vec2(uv.x, uv.y / depth) * (0.88 / 0.7);
  float r = length(q);
  float dry = 0.0;
  if (p_grain > 0.0) {
    dry = vnoise(q * 8.0 + 12.0 * SEED) * 0.55 + vnoise(q * 22.0 + 7.0 * SEED) * 0.45;
    dry = (dry - 0.5) * p_grain;
  }
  float edge = r - 0.88 + 0.23 * dry;
  float hole = p_opening - r + 0.17 * dry;
  float d = (p_opening <= 0.0 ? edge : max(edge, hole)) * depth;
  float reverse = 1.0 - smoothstep(-0.14, 0.14, p_face);
  vec3 paper = mix(c0, c1, reverse);
  // A curved chord peels back along one edge, exposing the other side of the paper.
  float chord = q.y + 0.26 * q.x + 0.28 * q.x * q.x - (0.95 - p_curl);
  float lip = fillw(-chord, 0.22);
  vec3 underside = mix(c1, c0, reverse);
  vec3 tint = mix(paper, mix(underside, c2, 0.35), lip);
  tint = mix(tint, c2, 0.68 * stroke(chord, 0.042) * (1.0 - p_grain));
  tint *= 0.84 + 0.16 * depth - 0.36 * dry;
  return vec4(inked(tint, d), fillw(d, depth));
}`,
});
