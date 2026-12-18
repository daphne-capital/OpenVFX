import { defineShape } from '../core/define.ts';

/** The wave's footprint is projected by the layer, so its two lips remain concentric on an incline. */
export const powderLip = defineShape({
  name: 'slope-powder-lip',
  about: 'A broken curl of powder with a lit inner fold and heavier scallops on the downhill side.',
  params: { width: 0.17, phase: 0, erosion: 0, grade: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(0.04, r);
  vec2 offset = vec2(p_phase, -p_phase * 0.63);
  float roll = vnoise(n * 5.8 + offset + vec2(0.5 * U, -U));
  float fluff = vnoise(uv * 14.0 + offset + n * (1.7 * U));
  float grit = vnoise(uv * 31.0 - offset);
  float fold = r - 0.72 - 0.095 * (roll - 0.5) - 0.045 * (fluff - 0.5);
  float mass = 0.42 + 0.6 * roll + 0.35 * fluff - 0.31 * p_grade * n.x;
  float w = min(0.19, p_width * (mass - p_erosion) + 0.036 * (grit - 0.5));
  float d = abs(fold) - w;
  float rim = smoothstep(0.002, 0.099, fold + 0.09 * (fluff - 0.5) - 0.032 * n.y);
  vec3 paint = mix(c0, mix(c1, c2, smoothstep(0.01, 0.12, fold)), rim);
  return vec4(inked(paint, d * 2.5), fillw(d, 0.19));
}`,
});
