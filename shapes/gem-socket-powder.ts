import { defineShape } from '../core/define.ts';

// Both passes share the same cut corners so the last grains stop at the inner bevel.
export const powderSocket = defineShape({
  name: 'powder-socket',
  about: 'A cut metal gem seat and a separately painted bank of crushed mineral.',
  params: { bed: 0, wall: 0.18, level: -1, slope: 0.45, grit: 32, peak: 0, gleam: -2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float cut = dot(q, vec2(0.707107));
  float side = max(q.x, q.y);
  float face = max(side, cut);
  float rim = face - 0.85;
  float seat = rim + p_wall;
  if (p_bed > 0.5) {
    vec2 sand = uv * p_grit + PLAY * 13.0;
    sand += vec2(vnoise(sand * 0.53), vnoise(sand.yx * 0.67)) * 1.3;
    float fleck = hash21(floor(sand));
    float chip = 1.0 - smoothstep(0.17, 0.48, length(fract(sand) - 0.5));
    fleck = mix(vnoise(sand * 1.65), fleck, chip);
    float ridge = abs(uv.x - p_peak);
    float top = p_level - p_slope * ridge;
    float grain = (fleck - 0.5) * 0.048 + (vnoise(sand * 0.42) - 0.5) * 0.07;
    float depth = top + grain - uv.y;
    float d = max(seat, -depth);
    float band = vnoise(vec2(sand.x * 0.13, (uv.y + 0.4 * ridge) * 23.0));
    float lit = clamp(0.57 + 0.5 * band - 0.32 * uv.x - 0.29 * depth + (fleck - 0.5) * 0.62, 0.0, 1.0);
    vec3 dust = mix(c1, c0, lit);
    dust = mix(dust, c2, 0.54 * smoothstep(0.84, 0.99, fleck) + 0.36 * (1.0 - smoothstep(0.0, 0.12, depth)));
    dust *= 0.64 + 0.36 * smoothstep(0.0, 0.12, -seat);
    return vec4(inked(dust, d * 2.6), fillw(d, 0.18));
  }
  vec2 n = side > cut ? (q.x > q.y ? vec2(sign(uv.x), 0.0) : vec2(0.0, sign(uv.y))) : sign(uv) * 0.707107;
  float key = dot(n, vec2(-0.55, 0.8));
  float bevel = -rim / p_wall;
  vec3 metal = mix(c0, c2, 0.46 + 0.35 * key);
  if (bevel > 0.29) metal = mix(c0, c1, 0.65 - 0.23 * key);
  if (bevel > 0.68) metal = mix(c0, c2, 0.38 - 0.36 * key);
  if (bevel > 0.93) metal = c0 * 0.45;
  if (bevel > 1.0) metal = c0 * (0.16 + 0.17 * smoothstep(0.0, 0.22, -seat) + 0.09 * uv.y);
  float notch = abs(q.x - q.y) + abs(cut - 0.782) * 1.35;
  if (notch < 0.135) metal = c0 * 0.46;
  if (notch < 0.094) metal = mix(c1, c2, step(q.x, q.y));
  float shine = 1.0 - smoothstep(0.0, 0.16, abs(uv.x - 0.36 * uv.y - p_gleam));
  metal = mix(metal, c2, 0.82 * shine * step(0.0, seat));
  return vec4(inked(metal, rim * 1.5), fillw(rim, 0.28));
}`,
});
