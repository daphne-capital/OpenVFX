import { defineShape } from '../core/define.ts';

// The far edge is a wavefront, not the straight cut of a spotlight. Water breaks up
// the light along the rays; the same ripples stay in place for both exposures.
export const strobeFan = defineShape({
  name: 'strobe-fan',
  about: 'A fan of refracted camera light scattering in water, with a scalloped falloff.',
  params: { phase: 0, spread: 0.56, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
    uv = vec2((uv.x + 1.0) * 0.5, uv.y * 0.75);
    float x = max(0.0, uv.x);
    float slope = uv.y / (x + 0.075);
    float ray = slope / p_spread;
    float phase = p_phase + U * 0.32;
    float folds = sin(ray * 12.0 + phase) + 0.54 * sin(ray * 27.0 - phase);
    float rib = smoothstep(0.25, 1.42, folds);
    float r = length(uv);
    float end = 0.83 + 0.095 * folds + 0.023 * sin(x * 23.0 + phase + 5.0 * ray);
    float side = abs(uv.y) - (x + 0.075) * p_spread;
    float d = max(max(-uv.x, side), r - end);
    float depth = clamp(r / max(0.1, end), 0.0, 1.0);
    float edge = smoothstep(0.55, 1.0, abs(ray));
    float light = (1.0 - depth) * (1.0 - 0.65 * edge) * (0.64 + 0.36 * rib);
    vec3 water = mix(c1, c0, smoothstep(0.06, 0.56, light));
    water = mix(water, c2, rib * (1.0 - depth * 0.68));
    if (EDGE <= 0.2) {
      float strips = max(0.0, depth - 0.2) * (1.0 - rib);
      float cut = max(d, strips - (0.19 + 0.17 * p_strength));
      return vec4(water, fillw(cut, 0.35));
    }
    return vec4(water, fill(d) * light * p_strength);
  }`,
});
