import { defineShape } from '../core/define.ts';

// All three impressions use the same fracture coordinates. When a plate moves,
// its letters and the sliver of snowflake on it travel the same distance.
export const frostGlyphPlate = defineShape({
  name: 'frost-glyph-plate',
  about: 'A six-armed ice seal cut into irregular plates by branching fissures.',
  params: { layer: 0, runes: 12, weight: 1, reach: 0, open: 0, drift: 0, thaw: 0, grow: 1, faults: 5 },
  glsl: `float frostLine(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec2 frostFold(vec2 q, float n) {
  float stepAngle = 6.2831853 / n;
  float a = mod(atan(q.y, q.x + 0.000001) + 0.5 * stepAngle, stepAngle) - 0.5 * stepAngle;
  return length(q) * vec2(cos(a), sin(a));
}
vec4 shape(vec2 uv) {
  float stepAngle = 6.2831853 / p_faults;
  float angle = atan(uv.y, uv.x + 0.000001) - 0.29;
  float lane = floor(angle / stepAngle + 0.5);
  float axis = lane * stepAngle + 0.29;
  vec2 dir = vec2(cos(axis), sin(axis));
  vec2 f = vec2(dot(uv, dir), dot(uv, vec2(-dir.y, dir.x)));
  float seed = hash21(floor(dir * 9.0 + 0.5) + PLAY);
  float side = seed < 0.5 ? -1.0 : 1.0;
  float x = max(f.x, 0.0);
  float bend = (abs(fract(x * (4.2 + 1.6 * seed)) - 0.5) - 0.25) * 0.21;
  float offset = side * (bend + 0.054 * sin(12.0 * x + seed * 9.0)) * smoothstep(0.0, 0.23, x);
  float seam = f.y - offset;
  float sector = axis + sign(seam) * 0.5 * stepAngle;
  vec2 outward = vec2(cos(sector), sin(sector));
  float piece = hash21(floor(outward * 9.0 + 0.5) + PLAY);
  float moveBy = p_drift * (0.65 + piece * 0.35);
  vec2 q = uv - outward * moveBy;
  float r = length(q);
  float w = p_weight * 1.25 * max(0.0, 1.0 - p_thaw * p_thaw);
  float front = p_reach * (0.88 + 0.24 * seed);
  float split = smoothstep(0.0, 0.13, front - x);
  float gap = split * (0.018 + p_open * (0.035 + 0.04 * seed) + moveBy * sin(0.5 * stepAngle));
  vec2 fork = vec2(x - (0.28 + seed * 0.17), side * seam);
  float branch = min(frostLine(fork, vec2(0.0), vec2(0.11, 0.145)),
                     frostLine(fork, vec2(0.11, 0.145), vec2(0.215, 0.12)));
  float cut = min(abs(seam) - gap, branch - 0.5 * gap);
  float erase = p_thaw * (1.54 - 0.55 * piece) - r + 0.07 * p_thaw * sin(23.0 * dot(q, dir));
  float d = 1.0;
  vec3 col = c0;
  if (p_layer < 0.5) {
    // Double rim, with individual chisel marks and alternating fork and lozenge runes.
    vec2 g = frostFold(q, p_runes);
    float index = floor(atan(q.y, q.x + 0.000001) * p_runes / 6.2831853 + 0.5);
    vec2 t = vec2(g.x, abs(g.y));
    float stem = frostLine(t, vec2(0.606, 0.0), vec2(0.74, 0.0));
    float barb = frostLine(t, vec2(0.66, 0.0), vec2(0.721, 0.064));
    float jewel = frostLine(vec2(abs(t.x - 0.673), t.y), vec2(0.067, 0.0), vec2(0.0, 0.055));
    float letter = mix(min(stem, barb), jewel, mod(index, 2.0)) - 0.017 * w;
    float outer = abs(r - 0.795) - 0.024 * w;
    float inner = abs(r - 0.55) - 0.014 * w;
    float notch = frostLine(t, vec2(0.82, 0.0), vec2(0.86, 0.0)) - 0.022 * w;
    d = min(min(outer, inner), min(letter, notch));
    col = letter < min(outer, inner) ? c1 : mix(c0, c2, smoothstep(0.79, 0.82, r));
  } else if (p_layer < 1.5) {
    vec2 arm = frostFold(q, 6.0);
    arm.y = abs(arm.y);
    float stem = frostLine(arm, vec2(0.115, 0.0), vec2(0.478, 0.0)) - 0.032 * w;
    float trellis = frostLine(arm, vec2(0.217, 0.0), vec2(0.337, 0.125)) - 0.023 * w;
    float tip = frostLine(arm, vec2(0.344, 0.0), vec2(0.427, 0.082)) - 0.019 * w;
    float hub = abs(arm.x - 0.115) - 0.023 * w;
    d = min(min(stem, hub), min(trellis, tip));
    col = mix(c0, c1, smoothstep(0.215, 0.47, arm.x));
    if (abs(arm.y) < 0.009 * w && arm.x > 0.13) col = c2;
  } else {
    float lips = smoothstep(0.55, 1.0, p_open);
    float edge = min(abs(abs(seam) - gap * lips), branch + 0.009);
    d = max(edge - mix(0.027, 0.015, lips) * w, max(x - front, r - 0.84));
    col = mix(c0, c1, smoothstep(0.0, 0.35, front - x));
    col = mix(col, c2, 0.45 * lips);
  }
  if (p_layer < 1.5) d = max(d, min(-cut, front - x));
  d = max(d, max(erase, r - p_grow));
  return vec4(col, fillw(d, 0.06));
}`,
});
