import { defineShape } from '../core/define.ts';

// Moving the sample coordinates bends the edges and the internal folds together.
export const smokeCurtain = defineShape({
  name: 'thinning-smoke-curtain',
  about: 'A bank of smoke with curled folds that separate into islands as the air clears.',
  params: { erosion: 0, folds: 5, shear: 0, roughness: 1, grey: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_folds, 2.1) + vec2(p_phase, 5.0 * SEED);
  q.x -= p_shear * (1.0 + 0.45 * uv.y);
  vec2 curl = vec2(vnoise(q * 0.79 + vec2(0.0, U)), vnoise(q * 0.94 + vec2(8.0, -U))) - 0.5;
  q += curl * (1.1 + 0.65 * p_roughness);
  float roll = vnoise(q);
  float fold = vnoise(q * 2.14 + 2.7 * curl);
  float grain = vnoise(q * 4.31 + vec2(U, 2.0));
  float detail = 1.0 - smoothstep(0.40, 0.87, p_erosion);
  float body = (roll - 0.5) * 0.74 + (fold - 0.5) * (0.24 + detail * 0.12) + (grain - 0.5) * 0.17 * detail;
  float crest = vnoise(vec2(q.x * 0.95, p_phase + 0.55 * U)) - 0.5;
  vec2 box = abs(uv) - vec2(0.59, 0.34 + crest * 0.45);
  float border = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.22;
  float edge = border - body * p_roughness * 0.46;
  float tear = p_erosion * (1.0 - 0.25 * abs(uv.x)) - 0.50 - body * p_roughness;
  float d = max(max(edge + p_erosion * 0.12, tear), max(abs(uv.x), abs(uv.y)) - 0.94);
  float lit = clamp(0.48 + body * 1.05 + 0.19 * uv.y + 0.28 * curl.y, 0.0, 1.0);
  if (EDGE < 0.2) lit = floor(lit * 4.0 + 0.5) * 0.25;
  vec3 dye = mix(mix(c1, c0, smoothstep(0.1, 0.57, lit)), c2, smoothstep(0.52, 0.94, lit));
  float lightness = 0.5 * (min(dye.r, min(dye.g, dye.b)) + max(dye.r, max(dye.g, dye.b)));
  float ash = lightness * (0.53 + lit * 0.72);
  vec3 pigment = mix(dye, vec3(ash), p_grey);
  float coverage = fillw(d, 0.46);
  if (EDGE > 0.2) {
    float feather = 0.10 + 0.10 * p_erosion;
    float haze = 1.0 - smoothstep(-0.22, feather, d);
    coverage = mix(coverage, haze, 0.78) * (0.57 + 0.42 * roll) * haze;
    coverage *= 1.0 - smoothstep(0.90, 0.995, max(abs(uv.x), abs(uv.y)));
  }
  return vec4(inked(pigment, 2.7 * d), coverage);
}`,
});
