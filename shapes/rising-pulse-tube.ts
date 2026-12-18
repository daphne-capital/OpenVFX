import { defineShape } from '../core/define.ts';

/** A glass cylinder with curved ferrules at the two ends. */
export const tubeSleeve = defineShape({
  name: 'pulse-tube-sleeve',
  about: 'A narrow glass sleeve with reflective end collars and a long bevel.',
  params: { bevel: 0.07, glint: -0.64 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.91;
  float arch = sqrt(max(0.0, 1.0 - x*x));
  float endY = 0.92 - p_bevel;
  float d = max(abs(x) - 1.0, abs(uv.y) - endY - p_bevel * arch);
  float seam = abs(uv.y + p_bevel * arch) - endY + 0.105;
  float face = 1.0 - smoothstep(0.12, 0.94, abs(x + 0.16));
  float spec = fillw(abs(x - p_glint) - 0.055, 0.06);
  vec3 glass = mix(c0, c1, 0.18 + 0.65 * face);
  glass = mix(glass, c2, 0.83 * spec);
  vec3 metal = mix(c0, c2, 0.15 + 0.58 * face + 0.27 * spec);
  metal = mix(metal, c1, stroke(seam - 0.033, 0.022));
  metal = mix(metal, c0, stroke(seam, 0.023));
  vec3 rgb = mix(glass, metal, fillw(-seam, 0.06));
  float lid = max(abs(x) - 0.99, abs(uv.y - endY) - p_bevel * arch);
  rgb = mix(rgb, mix(c0, c1, 0.64 * arch), fillw(lid, 0.08));
  rgb = mix(rgb, c2, stroke(lid, 0.019));
  return vec4(inked(rgb, d * 1.6), fillw(d, 0.23));
}`,
});

/** The discharge is brighter and wider where the pulse passes. */
export const tubeDischarge = defineShape({
  name: 'pulse-tube-discharge',
  about: 'A luminous filament with a crest running up the bore.',
  params: { crest: 0, heat: 0.6, spread: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float dy = uv.y - p_crest + 0.055 * (1.0 - uv.x * uv.x);
  float hot = 1.0 - smoothstep(0.0, p_spread, abs(dy));
  float bore = 0.56 + 0.25 * p_heat + 0.13 * hot;
  float d = max(x - bore, abs(uv.y) - 0.9 + 0.09 * x*x);
  float line = 1.0 - smoothstep(0.0, bore, abs(uv.x + 0.12));
  vec3 rgb = mix(c2, c0, smoothstep(0.0, 0.35, bore - x));
  rgb = mix(rgb, c1, clamp((0.14 + p_heat * 0.79) * line + hot * 0.85, 0.0, 1.0));
  float front = fillw(abs(dy - p_spread * 0.43) - 0.055, 0.09);
  rgb = mix(rgb, c2, 0.82 * front);
  return vec4(rgb, fillw(d, 0.22));
}`,
});
