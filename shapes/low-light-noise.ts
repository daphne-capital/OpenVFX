import { defineShape } from '../core/define.ts';

/** Low exposure with a weak, fixed column bias from the sensor readout. */
export const lowExposure = defineShape({
  name: 'low-light-exposure',
  about: 'A deep tint with faint fixed differences between neighbouring sensor columns.',
  params: { pitch: 150, offset: 0, tint: 0.085 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 site = floor(uv * vec2(ASPECT, 1.0) * p_pitch);
  float column = hash21(vec2(site.x, p_offset));
  float bias = mix(hash21(site + p_offset), column, 0.08);
  float channel = hash21(site + vec2(49.0, p_offset));
  vec3 dye = mix(mix(c0, c1, step(0.34, channel)), c2, step(0.67, channel));
  return vec4(dye * p_tint, 0.85 + 0.15 * bias);
}`,
});

/** A fresh sample at every readout, with a few high-response sites that stay put. */
export const sensorGrain = defineShape({
  name: 'low-light-sensor-grain',
  about: 'Fine fluctuating grain with a persistent scattering of sensitive pixels.',
  params: { pitch: 150, offset: 0, clock: 0, density: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 site = floor(uv * vec2(ASPECT, 1.0) * p_pitch);
  float fixedGain = hash21(site + p_offset);
  float frame = floor(p_clock);
  vec2 shift = mod(vec2(37.0, 71.0) * frame, 173.0);
  float sampleValue = hash21(site + shift + vec2(p_offset, 31.0));
  float grain = max(0.0, 1.0 - (1.0 - sampleValue) / p_density);
  float hot = smoothstep(0.985, 1.0, fixedGain);
  vec3 tint = mix(c0, c1, fixedGain);
  float response = mix(0.14, 1.0, smoothstep(0.08, 0.36, fixedGain));
  return vec4(response * mix(tint, c2, 0.36 + 0.48 * hot), max(grain * grain, hot));
}`,
});

export const chromaGrain = defineShape({
  name: 'low-light-chroma-grain',
  about: 'Small patches of opposing colour from the slower colour channels.',
  params: { pitch: 64, offset: 0, clock: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 cell = uv * vec2(ASPECT, 1.0) * p_pitch;
  vec2 stepOffset = mod(vec2(23.0, 53.0) * floor(p_clock), 157.0);
  float n = vnoise(cell + stepOffset + p_offset);
  float strength = abs(n * 2.0 - 1.0);
  vec3 hue = mix(c0, c1, step(0.5, n));
  return vec4(mix(hue, c2, 0.24), strength * strength);
}`,
});
