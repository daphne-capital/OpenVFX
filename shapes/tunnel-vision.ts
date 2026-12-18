import { defineShape } from '../core/define.ts';

/** All three passes share the same aperture, including when stopped mid-contraction. */
export const tunnelVision = defineShape({
  name: 'tunnel-vision',
  about: 'A circular field of view surrounded by graduated shadow and tapered radial fibres.',
  params: { radius: 0.32, width: 0.34, onset: 1.5, breath: 0, calm: 0, coat: 0, tint: 0, fibres: 32 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0) / min(1.0, ASPECT);
  float r = length(q);
  vec2 ray = q / max(0.0001, r);
  float t = clamp(T / p_onset, 0.0, 1.0);
  float grip = mix(t * (2.0 - t), 1.0, p_calm);
  float aperture = mix(1.32, p_radius + p_breath, grip);
  float d = r - aperture;
  float w = p_width;
  float x = d / w;
  float fade = smoothstep(0.0, 0.46, t);
  float flatLook = 1.0 - smoothstep(0.05, 0.35, EDGE);
  if (p_coat < 0.5) {
    float depth = smoothstep(0.24, 2.7, x);
    float a = mix(smoothstep(0.04, 1.12, x), fillw(0.44 * w - d, w), 0.5 * flatLook);
    vec3 shade = mix(c0, c1, 0.22 + 0.67 * depth);
    shade *= mix(mix(0.16, 0.035, depth), 1.0, p_tint);
    return vec4(shade, a * fade);
  }
  float drift = PLAY * 11.0;
  float lace = vnoise(ray * 5.0 + vec2(drift, 1.7));
  if (p_coat < 1.5) {
    float haze = halo(abs(d - 0.58 * w), 0.69 * w);
    float a = haze * smoothstep(-0.14, 0.32, x) * (0.54 + 0.46 * lace);
    vec3 veil = mix(c0, c1, smoothstep(0.1, 1.12, x));
    return vec4(veil * mix(0.35, 1.0, p_tint), a * fade);
  }
  // Sample a circle in noise space rather than an angle, so there is no radial seam.
  float grain = vnoise(ray * p_fibres + vec2(3.1, drift));
  float tip = 0.02 + 0.68 * (1.0 - grain) + 0.23 * lace;
  float a = smoothstep(tip, tip + 0.32, x) * (1.0 - smoothstep(0.56, 1.16 + 0.4 * lace, x));
  a *= smoothstep(0.26, 0.87, grain) * (0.32 + 0.52 * lace);
  return vec4(mix(c0, c1, lace) * mix(0.55, 1.0, p_tint), a * fade);
}`,
});
