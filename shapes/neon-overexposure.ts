import { defineShape } from '../core/define.ts';

// A defocused strip light blooms well beyond its bright filament. The lens
// spreads the hottest point along a second, nearly horizontal axis.
export const neonSpill = defineShape({
  name: 'neon-overexposure-spill',
  about: 'Saturated light leaking from a clipped strip highlight with a fine horizontal flare.',
  params: { lane: 0, angle: 0, center: 0, spread: 0.5, burn: 1, streak: 1, travel: 0, heat: 1, focus: 2 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x - p_lane - p_travel;
    float y = uv.y - p_center;
    float along = x + y * p_angle;
    float w = p_spread * (1.0 + 0.22 * y);
    float d = length(vec2(along / w, y * 0.85));
    float veil = exp(-0.92 * d * d);
    float spill = exp(-3.8 * d * d);
    float tube = length(vec2(along / (w * 0.17), y * p_focus));
    float filament = exp(-tube * tube);
    float flare = exp(-abs(y + 0.035 * x) * 73.0 - abs(x) * 3.2 / p_streak);
    float light = (filament + 0.60 * spill + 0.85 * flare) * p_heat;
    vec3 colorBand = mix(c0, c1, 0.68 * smoothstep(0.28, 1.05, d));
    float floorValue = min(colorBand.r, min(colorBand.g, colorBand.b));
    vec3 dye = max(colorBand - floorValue * 0.64, vec3(0.0));
    vec3 neon = min(dye * (1.08 + p_burn * (0.14 + 0.62 * filament)), vec3(1.0));
    float peak = max(neon.r, max(neon.g, neon.b));
    vec3 clipped = min(neon + 0.72 * c2 + 0.56 * peak, vec3(1.0));
    vec3 hot = mix(neon, clipped, smoothstep(0.62, 1.45, light * p_burn));
    float coverage = min(1.0, 0.41 * veil + 0.25 * spill + 0.74 * light);
    return vec4(hot, coverage);
  }`,
});
