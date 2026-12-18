import { defineShape } from '../core/define.ts';

/** The three passes share the same moving water coordinates so crests follow the disc's edge. */
export const submergedDisc = defineShape({
  name: 'submerged-disc',
  about: 'A pool of light broken by crossing surface waves, with a shoal of reflected arcs outside it.',
  params: { pass: 0, phase: 0, tide: 0, bend: 1, bands: 4, lip: 0.055, reach: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_tide;
  float s = p_phase;
  float drift = sin(uv.y * 15.0 + 2.0 * uv.x + t + s);
  float crossWave = sin(uv.x * 8.0 - 4.0 * uv.y - t + s);
  float fine = sin(uv.y * 36.0 - uv.x * 4.0 + 2.0 * t + crossWave);
  vec2 q = uv + p_bend * vec2(0.029 * drift + 0.011 * fine, 0.022 * crossWave + 0.012 * drift);
  float r = length(q);
  float d = r - 0.635;
  float wave = 6.2831853 * p_bands * (q.y + 0.057 * crossWave + 0.026 * drift) - t + s;
  float folds = sin(wave + 0.72 * sin(5.0 * q.x + 2.0 * t));
  float slope = 0.5 + 0.5 * sin(q.x * 9.0 + 4.0 * q.y - t + s);
  if (p_pass < 0.5) {
    float depth = smoothstep(0.21, 0.65, r - 0.08 * q.y + 0.043 * folds);
    float trough = smoothstep(0.45, 1.0, -folds) * (0.28 + 0.72 * slope);
    float pale = 0.78 - 0.51 * depth - 0.32 * trough;
    vec3 face = mix(c0, c2, pale);
    face = mix(face, c1, 0.46 * depth + 0.23 * trough);
    float edge = smoothstep(-p_lip * 1.6, -p_lip * 0.4, d);
    face = mix(face, mix(c1, c0, slope), edge);
    float coverage = max(fillw(d, 0.36), EDGE * 0.32 * halo(max(d, 0.0), 0.145));
    return vec4(inked(face, d * 2.4), coverage);
  }
  if (p_pass < 1.5) {
    // The cross-current pinches each wave into broken slivers rather than full stripes.
    float cuts = 0.5 + 0.5 * sin(12.0 * q.x + 8.0 * q.y - t + 1.6 * drift);
    float ridge = (1.07 - folds - 0.31 * slope - 0.2 * cuts) * 0.082;
    float glint = max(ridge, d + 1.6 * p_lip);
    float rim = abs(d + p_lip * 0.74) - p_lip * (0.09 + 0.38 * slope);
    float shine = min(glint, max(rim, 0.025 * (0.32 - slope)));
    return vec4(mix(c1, c0, 0.12 + 0.78 * slope * cuts), fillw(shine, 0.085));
  }
  vec2 wake = mix(uv, q, 0.47);
  float a = atan(wake.y, wake.x + 0.00001);
  float dist = (length(wake) - 0.635) / p_reach;
  float swell = 0.5 + 0.5 * sin(a * 3.0 + s + t + 0.35 * drift);
  float back = 0.5 + 0.5 * sin(a * 5.0 - t + crossWave);
  float inner = abs(dist - 0.37 - 0.085 * sin(t + a * 2.0)) - p_lip * (3.7 * swell - 1.1);
  float outer = abs(dist - 0.81 + 0.085 * cos(t + a * 2.0)) - p_lip * (2.8 * back - 1.0);
  float line = min(inner, outer) * p_reach;
  vec3 tint = mix(c0, c1, smoothstep(0.49, 0.69, dist));
  return vec4(mix(tint, c2, 0.47 * swell * back), fillw(line, 0.09));
}`,
});
