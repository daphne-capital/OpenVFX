import { defineShape } from '../core/define.ts';

/** Sheared noise gathers along curved pressure fronts. The grain travels with the air. */
export const stormFronts = defineShape({
  name: 'grain-storm-fronts',
  about: 'Broken spiral cloud banks, stippled along their leading edges around an open eye.',
  params: { eye: 0.13, twist: 5, grain: 56, phase: 0, drift: 1, roughness: 0.55, cohesion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 6.2831853 * U;
  vec2 drift = vec2(cos(t), sin(t)) * p_drift;
  vec2 v = uv - 0.045 * drift;
  float r = length(v);
  float turn = p_phase + p_twist * r - t * step(0.5, p_drift) + dot(v, drift) * 0.54;
  vec2 q = rot2(turn) * v;
  vec2 seed = vec2(4.3, 2.7) * PLAY;
  float roll = vnoise(4.5 * q + seed + 0.38 * drift) - 0.5;
  vec2 air = rot2(roll * p_roughness) * q;
  float cloud = fbm(air * 6.0 + seed - 0.43 * drift);
  vec2 unit = air / max(0.001, r);
  float arm = unit.y * (3.0 - 4.0 * unit.y * unit.y);
  float grit = hash21(floor((q + 0.025 * drift) * p_grain) + seed);
  float bank = 0.38 * arm + 0.92 * (cloud - 0.5) + p_roughness * (0.63 * roll + 0.52 * (grit - 0.5));
  float outer = min(0.69 + 0.31 * bank, 0.9 - 0.035 * roll);
  float inner = p_eye + 0.042 * roll + 0.035 * bank;
  float d = max(max(r - outer, inner - r), -0.12 - bank * 0.39 - (0.48 - r) * 0.29);
  float erosion = 1.0 - p_cohesion;
  d += erosion * erosion * (0.32 + 0.35 * (1.0 - cloud));
  float crest = bank + 0.24 * (grit - 0.5) + 0.2 * (0.5 - r);
  vec3 body = mix(c0, c1, smoothstep(-0.19, 0.23, crest));
  body = mix(body, c2, smoothstep(0.27, 0.51, crest));
  float edge = fillw(d, 0.42);
  float haze = EDGE * 0.35 * halo(max(d, 0.0), 0.12);
  float margin = 1.0 - smoothstep(0.82, 0.985, length(uv));
  return vec4(inked(body, d * 3.0), max(edge, haze) * margin);
}`,
});
