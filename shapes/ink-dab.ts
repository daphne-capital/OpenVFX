import { defineShape } from '../core/index.ts';

// The meniscus and its reflection use the same irregular contour. The lobes stay put
// as the contact patch widens, like ink held between the tips of a round brush.
export const inkDab = defineShape({
  name: 'ink-dab',
  about: 'A pressure mark with a scalloped wet edge and broken reflections on its raised lip.',
  params: { grain: 1, pressure: 0, gloss: 1, shine: 0, tint: 0, skew: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_skew);
    float r = length(q);
    vec2 n = q / max(r, 0.001);
    vec2 seed = vec2(PLAY * 7.2, PLAY * 4.3);
    float brush = (vnoise(n * 3.6 + seed) - 0.5) * 0.17
                + (vnoise(n * 10.0 + seed) - 0.5) * 0.085
                + (vnoise(n * 26.0 + seed) - 0.5) * 0.037;
    float edge = 0.744 + p_grain * brush + 0.046 * n.x * n.y + 0.034 * n.x;
    float d = r - edge;
    float depth = -d;
    float key = dot(n, vec2(-0.50, 0.866));
    float lightSide = smoothstep(-0.35, 0.94, key);
    float rim = 1.0 - smoothstep(0.01, 0.145, depth);
    float ripple = 0.025 * p_pressure * sin(12.0 * r + 2.5 * n.x);
    float line = depth - 0.077 - ripple;
    if (p_shine > 0.5) {
      float breaks = vnoise(6.5 * n + seed + 1.9);
      float band = abs(line) - p_gloss * (0.011 + 0.046 * lightSide) * (0.25 + breaks);
      float gap = max(0.36 - key, 0.29 - breaks);
      float spec = fillw(max(band, gap), 0.12);
      vec2 spot = q - vec2(-0.22 + p_pressure * 0.12, 0.355 + ripple);
      spot.y -= 0.55 * spot.x - 1.65 * spot.x * spot.x;
      float fleck = length(spot * vec2(0.39, 1.0)) - 0.061 * min(p_gloss, 1.5);
      float pin = length(q - vec2(-0.43 + 0.1 * p_pressure, 0.208)) - 0.032 * p_gloss;
      float reflected = max(spec, fillw(min(fleck, pin), 0.09));
      float bounce = fillw(max(abs(line + 0.028) - 0.014 * p_gloss, key + 0.78), 0.06);
      vec3 glint = mix(c0, c1, 0.64 * lightSide);
      return vec4(mix(c2, glint, reflected), max(reflected, bounce) * fillw(d, 0.08));
    }
    float lower = 1.0 - smoothstep(-0.36, 0.02, q.y + 0.21 * q.x + ripple);
    vec3 pigment = mix(c0, c1, 0.12 + 0.63 * lower + 0.18 * rim);
    float grey = (pigment.r + pigment.g + pigment.b) / 3.0;
    vec3 soot = mix(pigment, vec3(grey), 0.7);
    float slope = smoothstep(0.14, 0.62, q.y + 0.16 * q.x + ripple);
    vec3 black = soot * (0.048 + 0.2 * slope + 0.11 * rim);
    vec3 base = mix(black, pigment * (0.74 + 0.26 * slope), p_tint);
    float roll = fillw(abs(line) - 0.065, 0.25);
    vec3 lip = mix(c2 * 0.45, c2, p_tint);
    vec3 rgb = mix(base, lip, roll * (0.36 + 0.31 * lightSide));
    float bead = fillw(length(q - vec2(-0.24, 0.32)) - 0.17, 0.25);
    rgb = mix(rgb, c2, bead * p_gloss * 0.8);
    return vec4(inked(rgb, d), fillw(d, 0.21));
  }`,
});
