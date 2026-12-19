import { defineShape } from '../core/define.ts';

// Distance to a scalloped crown over a broad, nearly level shelf of vapour.
export const steppingCloud = defineShape({
  name: 'stepping-cloud',
  about: 'A sunlit cumulus with a shaded belly and wind-combed tufts.',
  params: { lean: 0, crest: 1, fringe: 0.14 },
  glsl: `float bank(vec2 q) {
  float shelf = length(vec2(max(abs(q.x) - 0.68, 0.0), q.y + 0.14)) - 0.149;
  float crown = length(q - vec2(p_lean, 0.05)) - 0.37 * p_crest;
  float left = length(q - vec2(-0.36 + p_lean * 0.32, -0.025)) - 0.255;
  float right = length(q - vec2(0.35 + p_lean * 0.35, 0.006)) - 0.226;
  float tuft = length(q - vec2(0.57, -0.082)) - 0.145;
  float skirt = length(q - vec2(-0.49 - p_lean * 0.25, -0.144)) - 0.188;
  float belly = length(q - vec2(0.19 + p_lean, -0.085)) - 0.255;
  return min(min(skirt, belly), min(min(shelf, tuft), min(crown, min(left, right))));
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * 0.58);
  float d = bank(q);
  float softness = 0.012 + 0.065 * EDGE;
  float shade = bank(q + vec2(0.062, -0.12));
  float rim = bank(q + vec2(-0.045, p_fringe));
  vec3 paint = mix(c0, c1, smoothstep(-softness, softness, shade));
  paint = mix(paint, c2, smoothstep(-softness, softness, rim));
  return vec4(inked(paint, d * 1.5), fillw(d, 0.34));
}`,
});
