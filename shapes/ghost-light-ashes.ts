import { defineShape } from '../core/define.ts';

export const ashDrift = defineShape({
  name: 'ghost-ash-drift',
  about: 'A low uneven drift of powder with flaked edges and light leaking between the cinders.',
  params: { grain: 0, heat: 0, erosion: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(p_grain, 0.0);
    float rough = vnoise(q * vec2(10.0, 4.0));
    float grit = vnoise(q * vec2(32.0, 11.0));
    float chip = vnoise(q * vec2(55.0, 22.0));
    float ridge = 0.27 * (rough - 0.5) + 0.18 * (grit - 0.5);
    float h = 0.60 - 0.23 * abs(uv.x);
    float d = length(vec2(uv.x * 1.14, (uv.y - ridge) / h)) - 0.87;
    d += (chip - 0.5) * 0.28 + p_erosion * (0.48 + grit + 0.5 * rough);
    float slope = smoothstep(-0.54, 0.52, uv.y + ridge);
    float clumps = vnoise(q * vec2(16.0, 6.0));
    float dust = smoothstep(0.38, 0.69, 0.5 * clumps + 0.26 * grit + 0.24 * chip);
    vec3 soot = mix(c0, c1, 0.15 + 0.35 * dust + 0.2 * slope);
    soot *= (0.26 + 0.47 * dust + 0.18 * slope);
    float vein = abs(uv.y - 0.06 - ridge * 1.5);
    float fire = p_heat * (1.0 - smoothstep(0.0, 0.71, abs(uv.x))) * (1.0 - smoothstep(0.02, 0.32, vein));
    vec3 rgb = mix(soot, c2, min(1.0, fire * (0.5 + 1.6 * chip) + 0.26 * dust * slope));
    return vec4(inked(rgb, d), fillw(d, 0.24));
  }`,
});

export const spiritPearl = defineShape({
  name: 'ghost-spirit-pearl',
  about: 'A weightless flame curled around a luminous seed, tapering into a bent tip.',
  params: { bend: 0, veil: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 point = uv * 1.52;
    float t = smoothstep(-0.44, 0.82, point.y);
    float x = point.x - p_bend * t * sin(5.3 * t - 1.2);
    float d = length(vec2(x * (1.0 + 2.0 * t * t), (point.y + 0.2) * (1.0 - 0.39 * t))) - 0.60;
    float seed = length(vec2(x * 1.1, (point.y + 0.26) * 0.84));
    float shell = smoothstep(0.22, 0.58, seed + 0.14 * x);
    vec3 rgb = mix(c1, c0, shell);
    rgb = mix(rgb, c2, smoothstep(0.34, 0.57, seed - 0.11 * x + t * 0.2));
    float a = fill(d);
    if (EDGE > 0.2) a = max(a, p_veil * halo(max(d, 0.0), 0.35));
    return vec4(inked(rgb, d), a);
  }`,
});
