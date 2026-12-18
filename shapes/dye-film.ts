import { defineShape } from '../core/index.ts';

// Several depths of dye ride the same distorted front. As the water clears,
// the thinner streaks wash out first, leaving broken rafts of pigment.
export const dyeFilm = defineShape({
  name: 'dye-film',
  about: 'A thin spreading stain with folded colour seams and a feathered waterline.',
  params: { phase: 0, curl: 0.6, bands: 3, clear: 0, dilution: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(p_phase, 3.7);
    vec2 flow = vec2(vnoise(q * 3.2 + U * 0.6), vnoise(q.yx * 3.8 - U * 0.5)) - 0.5;
    vec2 folded = uv + flow * p_curl * 0.43 + vec2(0.075, -0.044) * U;
    float vein = vnoise(folded * 7.0 + q + 0.35 * U);
    float r = length(uv) + p_curl * (0.088 * flow.x + 0.045 * (vein - 0.5));
    float d = r - 0.84;
    float run = length(folded) + 0.24 * p_curl * (vein - 0.5);
    float wave = sin(6.283185 * (p_bands * run - 0.48 * U) + p_phase);
    float dense = smoothstep(0.15, 0.83, 0.5 + 0.32 * wave + 1.1 * flow.y);
    float lip = smoothstep(0.71, 0.84, r);
    vec3 dye = mix(c0, c1, 0.04 + 0.89 * dense);
    float seam = smoothstep(0.62, 0.95, wave - flow.x * 0.65);
    dye = mix(dye, c2, max(seam * 0.83, lip * 0.8));
    float load = 0.30 + 0.25 * r + 0.22 * vein + 0.17 * dense + 0.13 * flow.x;
    float edge = max(d, (p_clear - load) * 0.42);
    float body = 1.0 - p_dilution * (1.0 - max(lip, 0.42 * dense));
    vec3 rimmed = mix(inked(dye, d), dye, smoothstep(0.28, 0.74, p_clear));
    return vec4(rimmed, fillw(edge, 0.32) * (EDGE > 0.2 ? body : 1.0));
  }`,
});
