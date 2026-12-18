import { defineShape } from '../core/define.ts';

export const stellarLance = defineShape({
  name: 'stellar-lance',
  about: 'A hot double-ended ray with a broad, white-hot foot at the fracture.',
  params: { waist: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x) / 0.86;
  float w = 0.83 * p_waist * pow(max(0.0, 1.0 - x), 2.2);
  float d = max(abs(uv.y) - w, x - 0.94);
  vec3 beam = mix(c1, c0, smoothstep(0.15, 0.88, x + abs(uv.y) * 0.65));
  return vec4(beam, max(fillw(d, 0.22), 0.6 * EDGE * halo(max(d, 0.0), 0.12)));
}`,
});

/** Inverse-map the two faces back to the same unbroken photosphere. */
export const stellarCrust = defineShape({
  name: 'stellar-crust',
  about: 'A granular star pulled apart on a glowing, sawtooth fault.',
  params: { gap: 0, fault: 0, phase: 0, heat: 0, grain: 5, remnant: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float rem = max(0.001, p_remnant);
  vec2 q = uv / (0.55 * rem);
  float t = q.y * 1.65 + p_phase;
  float seam = 0.32 * (abs(fract(t) - 0.5) - 0.25)
             + 0.12 * (abs(fract(t * 2.7) - 0.5) - 0.25) - 0.15 * q.y;
  float side = q.x - seam;
  float gap = p_gap / rem;
  q.x -= sign(side) * gap;
  float r = length(q);
  float depth = sqrt(max(0.0, 1.0 - r * r));
  vec2 st = q * p_grain / (0.68 + 0.32 * depth) + vec2(p_phase * 13.0, T * 0.32);
  float cells = vnoise(st + 0.54 * vnoise(st * 2.3));
  float plasma = cells * 0.68 + 0.32 * vnoise(st * 3.8 + vec2(T * 0.6, 0.0));
  float limb = r - 1.0 + 0.105 * (plasma - 0.5);
  float crack = abs(side) - gap;
  float d = 0.55 * max(limb, mix(-1.0, -crack, smoothstep(0.0, 0.02, p_gap)));
  float light = plasma + 0.24 * depth - 0.14 * q.x + 0.11 * q.y;
  vec3 rgb = mix(c1, c0, smoothstep(0.36, 0.68, light));
  rgb = mix(rgb, c2, smoothstep(0.69, 0.91, light));
  float edge = 1.0 - smoothstep(0.01, 0.115, abs(limb));
  float cut = (1.0 - smoothstep(0.04, 0.17 + 0.09 * p_heat, abs(crack)))
            * (1.0 - smoothstep(p_fault, p_fault + 0.08, abs(q.y)));
  rgb = mix(rgb, c2, max(edge * 0.86, cut));
  float aura = EDGE * 0.55 * halo(max(d, 0.0), 0.12 + 0.08 * plasma);
  return vec4(inked(rgb, d * 2.8), max(fillw(d, 0.24), aura));
}`,
});
