import { defineShape } from '../core/define.ts';

// Three plates share the same irregular silhouette. The gap between the two
// strongest planes is zero along their common edge, so the seams meet cleanly.
export const bolideCrust = defineShape({
  name: 'bolide-crust',
  about: 'A chipped stone with a molten rim and three plates opening along hot seams.',
  params: { heat: 0.4, chip: 0, box: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * p_box + vec2(0.04, -0.02);
    float a = dot(q, vec2(0.94, 0.34));
    float b = dot(q, vec2(-0.24, 0.97));
    float c = dot(q, vec2(0.63, -0.78));
    float d = max(max(abs(a + 0.05) - 0.72, abs(b - 0.03) - 0.65), abs(c) - 0.73);
    d = max(d, abs(dot(q, vec2(0.54, 0.84))) - 0.69);
    d = max(d, -q.x - 0.62 - 0.08 * p_chip);
    d += 0.036 * (vnoise(q * 9.0 + p_chip) - 0.5);
    vec2 p = q - vec2(0.08 * p_chip, 0.12);
    float x = dot(p, vec2(0.98, 0.2));
    float y = dot(p, vec2(-0.68, 0.74));
    float z = dot(p, vec2(-0.38, -0.92));
    float top = max(max(x, y), z);
    float mid = max(min(x, y), min(max(x, y), z));
    float seam = top - mid + 0.06 * (vnoise(p * 8.0) - 0.5);
    float band = max(0.05 + 0.13 * p_heat, PIXEL * 0.75);
    float molten = max(fillw(seam - band, 0.1), fillw(-d - band, 0.1));
    float facet = 0.17 + 0.46 * step(top, y) + 0.2 * step(top, x);
    facet += 0.22 * step(0.42, top) + 0.09 * vnoise(q * 6.0);
    vec3 crust = mix(c0, c1, facet * 0.36) * (0.57 + 0.35 * facet);
    vec3 hot = mix(c1, c2, 0.35 + 0.65 * p_heat);
    float body = fill(d);
    float aura = (p_box - 1.0) * 0.44 * halo(max(d, 0.0), 1.35);
    vec3 rock = inked(mix(crust, hot, molten), d);
    return vec4(mix(c1, rock, body), max(body, aura));
  }`,
});
