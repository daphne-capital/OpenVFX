import { defineShape } from '../core/define.ts';

/** A defocused point source: light collects just inside the aperture edge. */
export const beatAperture = defineShape({
  name: 'beat-aperture',
  about: 'A soft lens disc with a luminous lip and a faint colour fringe opposite the light.',
  params: { blur: 0.15, light: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.72;
  float side = clamp(0.5 + dot(uv, vec2(-0.48, 0.43)), 0.0, 1.0);
  float blur = p_blur;
  float lip = halo(abs(d + 0.075), 0.045 + 0.54 * blur);
  float fringe = smoothstep(0.30, 0.75, r) * (1.0 - side);
  vec3 body = mix(c0, c1, 0.48 * fringe);
  vec3 tint = mix(body, c2, lip * side * (0.22 + 0.26 * p_light));
  if (EDGE <= 0.2) {
    float band = fill(abs(d + 0.09) - 0.48 * blur);
    return vec4(inked(mix(body, c2, band * side * 0.54), d), fill(d));
  }
  float coverage = mix(fill(d), 1.0 - smoothstep(-blur, blur, d), 0.84);
  float glass = 0.57 + 0.31 * lip + 0.12 * side;
  return vec4(inked(tint, d), coverage * glass);
}`,
});
