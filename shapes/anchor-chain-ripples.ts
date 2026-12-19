import { defineShape } from '../core/define.ts';

// A moving ridge compresses the mist at its front and leaves a thinner curling lip behind.
export const mooringFog = defineShape({
  name: 'mooring-fog',
  about: 'A scalloped bank of displaced sea mist breaking into curling islands.',
  params: { front: 0.5, bank: 0.12, phase: 1, dissolve: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 5.4 + vec2(p_phase, -0.6 * p_phase);
  float swell = vnoise(q + vec2(0.6 * U, -U));
  float eddy = vnoise(q * 2.4 + vec2(swell * 1.7, 1.4 * U));
  float curl = vnoise(q * 4.7 + vec2(eddy, -swell) * 1.6);
  float cloud = 0.53 * swell + 0.32 * eddy + 0.15 * curl;
  float r = length(uv) - p_front + p_bank * (0.5 - cloud) * 0.94;
  float breakup = p_dissolve * (0.77 + 0.61 * (1.0 - curl));
  float body = p_bank * (0.08 + 0.98 * cloud - breakup);
  float d = abs(r) - body;
  float roll = abs(r + p_bank * (1.08 + 0.36 * eddy)) - p_bank * (cloud - 0.33 - p_dissolve);
  d = min(d, roll);
  float ridge = smoothstep(-0.58, 0.58, r / p_bank + 0.64 * (eddy - 0.5));
  vec3 tint = mix(c0, c1, smoothstep(0.30, 0.84, cloud + 0.16 * ridge));
  tint = mix(tint, c2, 0.83 * ridge + 0.15 * curl);
  float a = fillw(d, 0.24);
  if (EDGE > 0.2) {
    float veil = halo(max(d, 0.0), p_bank * 0.73);
    a = (0.56 * a + 0.44 * veil) * (0.48 + 0.52 * cloud);
  }
  return vec4(inked(tint, d * 4.0), a);
}`,
});

export const mooringLink = defineShape({
  name: 'mooring-link',
  about: 'A hollow oval iron link or its narrow edge, with a polished bevel.',
  params: { edgeOn: 0, gauge: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = uv * 1.24;
  vec2 q = vec2(max(abs(local.x) - mix(0.39, 0.65, p_edgeOn), 0.0), local.y);
  float tube = length(q) - mix(0.39, 0.04, p_edgeOn);
  float d = abs(tube) - p_gauge;
  float bevel = 1.0 - smoothstep(0.0, p_gauge, abs(tube - 0.03));
  vec3 metal = mix(c0, c1, bevel * 0.85);
  metal = mix(metal, c2, bevel * smoothstep(-0.25, 0.42, uv.y - 0.35 * uv.x));
  return vec4(inked(metal, d), fillw(d, 0.33));
}`,
});

export const mooringAnchor = defineShape({
  name: 'mooring-anchor',
  about: 'A ring, stock and curved flukes with a bevel along the shank.',
  params: { gauge: 0.105 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float eye = abs(length(q - vec2(0.0, 0.68)) - 0.173) - p_gauge * 0.76;
  float shank = length(vec2(q.x, q.y - clamp(q.y, -0.68, 0.47))) - p_gauge;
  float stock = length(vec2(max(q.x - 0.44, 0.0), q.y - 0.27)) - p_gauge * 0.76;
  float bow = max(abs(length(q - vec2(0.0, 0.04)) - 0.72) - p_gauge, q.y + 0.23);
  vec2 f = q - vec2(0.67, -0.23);
  float barb = max(abs(f.x - 0.26 * f.y) + 0.61 * f.y - 0.14, -0.19 - f.y);
  float d = min(min(eye, shank), min(stock, min(bow, barb)));
  float face = smoothstep(0.0, 0.095, -d);
  vec3 metal = mix(c0, c1, face);
  metal = mix(metal, c2, face * smoothstep(-0.13, 0.07, uv.y * 0.18 - uv.x));
  return vec4(inked(metal, d * 1.6), fillw(d, 0.24));
}`,
});
