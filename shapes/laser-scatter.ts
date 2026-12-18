import { defineShape } from '../core/index.ts';

// The same patch of surface stays under the spot as its illumination changes.
export const laserScatter = defineShape({
  name: 'laser-scatter',
  about: 'Fine laser speckle in the light spilling off a focused spot.',
  params: { grain: 12, power: 1, spread: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 cell = uv * p_grain + PLAY * 19.0;
  float fleck = hash21(floor(cell));
  vec2 offset = vec2(hash21(floor(cell) + 5.0), hash21(floor(cell) - 7.0));
  float bead = length(fract(cell) - 0.5 - 0.48 * (offset - 0.5));
  float inner = p_spread;
  float range = max(0.01, 0.97 - inner);
  float falloff = 1.0 - smoothstep(inner * 0.68, 0.97, r);
  float grain = fillw((bead - 0.37 * fleck) / p_grain, 0.4 / p_grain);
  float energy = falloff * p_power;
  vec3 tint = mix(c0, c1, smoothstep(inner, 0.95, r));
  if (EDGE <= 0.2) {
    float d = r - inner - range * (0.07 * p_power + grain * fleck * 0.7 * energy);
    return vec4(inked(tint, d), fill(d));
  }
  float bloom = halo(max(r - inner * 0.7, 0.0), range * 0.65);
  return vec4(tint, min(1.0, energy * (0.65 * bloom + 0.42 * grain + 0.06)));
}`,
});
