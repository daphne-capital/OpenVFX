import { defineShape } from '../core/define.ts';

// All three passes share the winding distance, so reflected light travels along
// the lip of each stationary blind exactly as the filament crosses behind it.
export const slattedSpiral = defineShape({
  name: 'slatted-spiral',
  about: 'A coiled strip of light, its hot filament and the louvers in front of it.',
  params: { pass: 0, phase: 0, turns: 2.2, width: 0.14, count: 8, cover: 0.32, gleam: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float radius = length(uv);
  float theta = atan(uv.y, uv.x + 0.00001) - p_phase;
  float pitch = 0.82 / p_turns;
  float winding = radius / pitch - theta / 6.2831853;
  float across = (fract(winding + 0.5) - 0.5) * pitch;
  float taper = 1.0 - 0.58 * smoothstep(0.56, 0.86, radius);
  float halfBand = max(p_width * 0.5 * taper, 0.63 * PIXEL);
  // Stop at the end of the last winding, not at a circular clipping plane.
  float past = max(0.0, radius - across - 0.82) * (5.15 / pitch);
  float coil = length(vec2(across, past)) - halfBand;
  float d = min(coil, radius - p_width * 0.82);
  if (p_pass < 0.5) {
    float dye = smoothstep(0.18, 0.78, radius);
    vec3 band = mix(c0, c1, dye);
    float edge = smoothstep(0.3, 1.0, abs(across) / max(halfBand, 0.001));
    band = mix(band, c2, edge * 0.52 * smoothstep(0.09, 0.17, radius));
    float aura = EDGE * 0.58 * halo(max(0.0, d), p_width * 0.72);
    return vec4(inked(band, d * 3.4), max(fillw(d, 0.11), aura));
  }
  if (p_pass < 1.5) {
    float hot = abs(across + halfBand * 0.16) - halfBand * 0.32;
    hot = min(max(hot, radius - across - 0.8), radius - p_width * 0.49);
    vec3 wire = mix(c0, c1, smoothstep(0.34, 0.8, radius));
    return vec4(wire, fillw(hot, 0.04));
  }
  vec2 q = uv;
  float stepY = 1.8 / p_count;
  float row = floor(q.y / stepY) + 0.5;
  float h = q.y - row * stepY;
  float blade = max(stepY * 0.5 * p_cover, 0.51 * PIXEL);
  vec2 box = abs(vec2(q.x, h)) - vec2(0.93, blade);
  float bevel = min(0.012, blade * 0.45);
  float slat = length(max(box + bevel, vec2(0.0))) + min(max(box.x, box.y) + bevel, 0.0) - bevel;
  slat = max(slat, abs(q.y) - 0.9);
  float face = h / blade;
  float lip = smoothstep(-0.12, 0.42, face);
  float bounce = halo(max(0.0, d), 0.13);
  vec3 paint = c0 * (0.42 + 0.16 * face);
  paint = mix(paint, c1, 0.26 * lip + p_gleam * bounce * (0.24 + 0.48 * lip));
  paint = mix(paint, c2, lip * bounce * p_gleam * 0.55);
  return vec4(inked(paint, slat * 6.0), fillw(slat, blade));
}`,
});
