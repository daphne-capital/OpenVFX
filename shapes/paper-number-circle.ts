import { defineShape } from '../core/define.ts';

export const cipherPage = defineShape({
  name: 'cipher-page',
  about: 'A ruled sheet with broken pen strokes, a turned corner and uneven cut edges.',
  params: { fold: 0.35, grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.23);
  vec2 edge = abs(q) - vec2(0.93, 1.16);
  float fibre = vnoise(q * vec2(9.0, 65.0) + PLAY * 8.0);
  float cut = q.x + q.y - (2.09 - p_fold);
  float d = max(max(edge.x, edge.y) + (fibre - 0.5) * 0.026 * p_grain, cut * 0.707);
  float grain = (fibre - 0.5) * p_grain;
  float border = max(edge.x, edge.y);
  vec3 sheet = mix(c0, c1, 0.13 + 0.1 * q.y + grain * 0.12);
  sheet *= 0.77 + 0.09 * q.x + 0.075 * grain;
  float ruling = stroke(border + 0.076, 0.019);
  float binding = fillw(-border - 0.056, 0.07);
  sheet = mix(sheet, c2, 0.78 * binding + 0.11 * smoothstep(0.18, 0.95, abs(q.y)));
  float row = (q.y + 1.0) * 14.0;
  float nib = hash21(vec2(floor(q.x * 38.0), floor(row)) + PLAY);
  float line = abs(fract(row) - 0.5) - 0.06 - 0.12 * nib;
  float script = fillw(line / 14.0, 0.012) * step(0.22, nib) * step(0.855, abs(q.y));
  script *= step(-0.76, q.x) * step(q.x, 0.25 + 0.51 * hash21(vec2(floor(row), PLAY)));
  sheet = mix(sheet, c2, ruling * 0.67 + script * 0.5);
  float flap = max(0.93 - p_fold - q.x, 1.16 - p_fold - q.y);
  sheet *= 1.0 - 0.48 * halo(max(flap, 0.0), 0.058);
  sheet = mix(sheet, mix(c1, c2, 0.18), fillw(flap, 0.2));
  return vec4(inked(sheet, d), fillw(d, 0.11));
}`,
});

export const cipherDial = defineShape({
  name: 'cipher-dial',
  about: 'A pair of fine engraved circles, radial notches and a compass star traced around the page centre.',
  params: { count: 10, trace: 1, turn: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 point = uv * 1.14;
  float r = length(point);
  float a = atan(point.x, point.y + 0.00001) / 6.2831853;
  float cell = abs(fract(a * p_count + 0.5) - 0.5);
  float rim = abs(r - 0.91) - 0.008 * p_weight;
  float ticks = max(abs(r - 0.897) - 0.039, cell * 5.7 / p_count - 0.012 * p_weight);
  float dial = min(rim, ticks);
  float inner = abs(r - 0.44) - 0.012 * p_weight;
  float dash = max(abs(r - 0.386) - 0.006 * p_weight, 0.12 - cell);
  vec2 v = abs(rot2(p_turn) * point);
  float needle = min(v.x, v.y) + 0.24 * max(v.x, v.y) - 0.078;
  float star = abs(needle) - 0.013 * p_weight;
  float hub = min(star, r - 0.039 * p_weight);
  float lines = min(min(dial, inner), dash);
  float d = min(lines, hub);
  float sweep = smoothstep(fract(a) - 0.05, fract(a), p_trace);
  float alpha = max(fillw(d, 0.03), EDGE * 0.6 * halo(max(d, 0.0), 0.064));
  vec3 tint = mix(c0, c1, smoothstep(0.3, 0.9, r));
  return vec4(mix(tint, c2, fillw(hub, 0.06)), alpha * sweep);
}`,
});

// Fold the circle into angular cells to light all glyphs in one draw.
export const cipherLights = defineShape({
  name: 'cipher-lights',
  about: 'A halo under each digit, with the same clockwise ignition and release as its glyph.',
  params: { count: 10, spread: 0.4, sweep: 0.6, hold: 0.65, lag: 0.26 },
  glsl: `vec4 shape(vec2 uv) {
  float turn = atan(uv.x, uv.y + 0.00001) / 6.2831853;
  float slot = floor(turn * p_count + 0.5) / p_count;
  float phase = fract(slot);
  float age = (T - phase * p_sweep) / (1.64 + phase * (p_lag - p_sweep));
  float power = smoothstep(0.0, 0.13, age) * (1.0 - smoothstep(p_hold, 0.99, age));
  vec2 center = vec2(sin(slot * 6.2831853), cos(slot * 6.2831853)) * 0.58;
  float d = length(uv - center);
  float radius = p_spread * 0.58;
  vec3 tint = mix(c1, c0, smoothstep(0.0, radius, d));
  if (EDGE < 0.2) {
    float rim = d - radius * 0.64 * power;
    return vec4(inked(tint, rim * 4.0), fillw(rim, 0.09) * step(0.01, power));
  }
  float light = halo(d, radius * 0.75) * (1.0 - smoothstep(radius * 0.72, radius, d));
  return vec4(tint, power * light * (0.92 - 0.3 * age));
}`,
});
