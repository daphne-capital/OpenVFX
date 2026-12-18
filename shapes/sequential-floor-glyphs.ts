import { defineShape } from '../core/define.ts';

export const waymark = defineShape({
  name: 'sequential-floor-waymark',
  about: 'A split circular setting and five angular inscriptions, revealed from the foot of each stroke.',
  params: { symbol: 0, weight: 0.07, reveal: 1, heat: 0.5 },
  glsl: `float wayLine(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(v - a - ab * clamp(dot(v - a, ab) / dot(ab, ab), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  uv *= 1.28;
  vec2 q = abs(uv);
  float r = length(uv);
  float w = max(p_weight, PIXEL * 0.52);
  float d;
  float inset;
  if (p_symbol < -0.5) {
    float notch = min(q.x, q.y);
    float band = max(abs(r - 0.79) - w * 0.68, 0.125 - notch);
    float rail = max(abs(r - 0.925) - w * 0.28, abs(q.x - q.y) - 0.32);
    float gem = (abs(max(q.x, q.y) - 0.8) + notch - w * 1.72) * 0.707;
    d = min(band, min(rail, gem));
    inset = band;
  } else {
    vec2 v = vec2(q.x, uv.y);
    if (p_symbol < 0.5) {
      // A lozenge on a long stem.
      d = min(wayLine(v, vec2(0.0, 0.54), vec2(0.34, 0.16)), wayLine(v, vec2(0.34, 0.16), vec2(0.0, -0.17)));
      d = min(d, wayLine(v, vec2(0.0, -0.17), vec2(0.0, -0.54)));
    } else if (p_symbol < 1.5) {
      d = wayLine(v, vec2(0.0, -0.54), vec2(0.0, 0.52));
      d = min(d, wayLine(v, vec2(0.0, -0.06), vec2(0.38, 0.32)));
    } else if (p_symbol < 2.5) {
      d = wayLine(uv, vec2(-0.33, -0.42), vec2(0.33, 0.42));
      d = min(d, wayLine(uv, vec2(-0.33, 0.42), vec2(0.33, -0.42)));
      d = min(d, wayLine(v, vec2(0.0, -0.44), vec2(0.33, -0.42)));
    } else if (p_symbol < 3.5) {
      d = min(wayLine(uv, vec2(0.12, 0.54), vec2(-0.35, -0.04)), wayLine(uv, vec2(-0.35, -0.04), vec2(0.35, 0.04)));
      d = min(d, wayLine(uv, vec2(0.35, 0.04), vec2(-0.12, -0.54)));
    } else {
      d = min(wayLine(v, vec2(0.0, 0.5), vec2(0.36, -0.32)), wayLine(v, vec2(0.0, -0.1), vec2(0.36, -0.32)));
    }
    d -= w;
    inset = d + w * 0.62;
  }
  float edge = uv.y + 1.18 - 2.36 * p_reveal;
  d = max(d, edge);
  float hot = 1.0 - smoothstep(0.0, 0.24, abs(edge));
  float coverage = fillw(d, 0.09);
  if (p_symbol < -0.5) {
    vec3 metal = mix(c2, c0, fillw(inset, 0.08));
    float basin = max(r - 0.65, edge);
    if (EDGE < 0.2) {
      return vec4(inked(mix(c1, metal, coverage), min(d, basin) * 2.4), fillw(min(d, basin), 0.08));
    }
    float pool = halo(max(0.0, max(r - 0.32, edge)), 0.54) * (0.64 + 0.28 * p_heat);
    float rim = max(coverage, halo(max(d, 0.0), 0.16) * (0.3 + 0.38 * p_heat));
    return vec4(mix(c1, mix(metal, c2, hot), rim), max(pool, rim));
  }
  vec3 paint = mix(c0, c1, fillw(inset, 0.06));
  if (EDGE < 0.2) return vec4(inked(paint, d * 2.4), coverage);
  float shine = halo(max(d, 0.0), 0.18) * (0.3 + 0.38 * p_heat);
  return vec4(mix(paint, c2, max(hot, p_heat * 0.42)), max(coverage, shine));
}`,
});
