import { defineShape } from '../core/define.ts';

/** A common optical boundary keeps the film, polished lip and reflections registered. */
export const glareStrip = defineShape({
  name: 'glare-strip',
  about: 'A graduated windscreen filter with a shallow bow and paired slant reflections.',
  params: { depth: 0.3, bow: 0.1, feather: 0.3, start: 0.3, rim: 0.012, phase: 0, drift: 0.08, layer: 0, tone: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float on = smoothstep(0.0, p_start, T);
  float x = uv.x;
  float y = 1.0 - uv.y;
  float h = 2.0 * p_depth * (1.0 + p_bow * x * x);
  float z = y / h;
  float d = y - h;
  float film = fillw(d, 0.03) * (1.0 - smoothstep(1.0 - p_feather, 1.0, z));
  if (p_layer < 0.5) {
    vec3 tint = mix(c1, c0, smoothstep(0.05, 0.84, z));
    tint = mix(tint, c2, 0.48 * smoothstep(0.44, 1.0, z));
    float light = mix(0.13, 0.56, smoothstep(0.12, 0.94, z)) * (1.0 - 0.24 * x * x);
    return vec4(tint * mix(light, 1.0, p_tone), on * film * (1.0 - 0.26 * z));
  }
  if (p_layer < 1.5) {
    float seam = d + h * p_feather * 0.22;
    float edge = stroke(seam + 0.5 * p_rim, p_rim);
    float glint = halo(abs(x - p_phase), 0.36);
    float bevel = halo(abs(seam + 1.3 * p_rim), 2.6 * p_rim);
    return vec4(mix(c0, c1, glint), on * max(edge, bevel * 0.42) * (0.64 + 0.36 * glint));
  }
  float slide = p_drift * sin(6.2831853 * U);
  float ray = (x - p_phase - slide) * ASPECT + 0.54 * (y - 0.5 * h);
  float broad = halo(abs(ray), 0.15);
  float fine = halo(abs(ray - 0.18), 0.027);
  float sheen = (broad + 0.75 * fine) * smoothstep(0.0, 0.5, z);
  return vec4(mix(c0, c1, fine), on * film * sheen);
}`,
});
