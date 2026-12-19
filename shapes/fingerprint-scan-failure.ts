import { defineShape } from '../core/define.ts';

// Ridges follow a bent hairpin. Below the loop the two sides sweep together,
// with small breaks at different heights rather than a set of concentric ovals.
export const fingerRidges = defineShape({
  name: 'finger-ridges',
  about: 'Broken papillary ridges with a band of smeared ink left by the reader.',
  params: { count: 6, blur: 0.5, curl: 0.15, line: 0.8, pressure: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float down = smoothstep(-0.12, 0.77, -q.y);
  q.x -= p_curl * (down * 1.8 - 0.48) + 0.043 * sin(6.0 * q.y + PLAY * 3.0);
  float smear = p_blur * (1.0 - smoothstep(0.02, 0.5, abs(uv.y + 0.13 - 0.3 * uv.x)));
  q.x += 0.029 * smear * sin(uv.y * 9.0 + PLAY * 4.0);
  q.y = (q.y - 0.14) * 0.95 + q.x * 0.12;
  float arch = length(vec2(q.x, max(q.y, 0.0)));
  float pitch = 0.64 / p_count;
  float lane = floor(arch / pitch);
  float ridge = abs(arch - (lane + 0.5) * pitch);
  float envelope = length(uv * vec2(1.0, 0.78)) - 0.65;
  float endCap = -uv.y - 0.79 + 0.08 * sin(2.6 * lane + 1.2 * sign(q.x));
  float gap = min(length(q - vec2(-2.5 * pitch, -0.24)), length(q - vec2(1.5 * pitch, -0.46)));
  gap = min(gap, length(q - vec2(0.0, 3.5 * pitch)));
  float w = max(0.49 * PIXEL, pitch * (0.25 + 0.112 * smear)) * p_pressure;
  float edge = max(max(envelope, endCap), max(0.51 * pitch - gap, arch - 0.64));
  float d = max(ridge - w, edge);
  float cover = fillw(d, 0.06);
  float haze = halo(max(d, 0.0), pitch * (0.19 + 0.39 * smear));
  float a = mix(cover, haze, min(0.94, EDGE * (0.16 + smear)));
  float read = smoothstep(p_line - 0.08, p_line + 0.08, uv.y);
  vec3 rgb = mix(c1, c0, 0.08 + (0.6 + 0.32 * EDGE) * read);
  rgb = mix(rgb, c2, 0.68 * (1.0 - smoothstep(0.0, 0.2, abs(uv.y - p_line))));
  return vec4(mix(rgb, c1, 0.43 * smear), a);
}`,
});

export const readerCorners = defineShape({
  name: 'reader-corners',
  about: 'Four bent registration marks and a pair of graduation ticks.',
  params: { arm: 0.29, weight: 0.033, alert: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 d = abs(uv) - vec2(0.75, 0.85);
  vec2 bar = vec2(clamp(d.x, -p_arm, 0.0), clamp(d.y, -p_arm, 0.0));
  float corner = min(length(d - vec2(bar.x, 0.0)), length(d - vec2(0.0, bar.y))) - p_weight;
  float tick = length(vec2(d.x - clamp(d.x, -0.062, 0.0), abs(uv.y) - 0.11)) - p_weight * 0.63;
  vec3 color = mix(mix(c0, c1, smoothstep(-0.04, 0.06, uv.y)), c2, p_alert);
  return vec4(color, fillw(min(corner, tick), 0.08));
}`,
});

export const readerBeam = defineShape({
  name: 'reader-beam',
  about: 'Horizontal scanning slit with wide luminous shoulders and flared endpoints.',
  params: { weight: 0.03, line: 0, span: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(vec2(uv.x, uv.y - p_line));
  float weight = p_weight * p_span;
  float end = length(q - vec2(0.78 * p_span, 0.0)) - 1.85 * weight;
  float band = max(q.x - 0.78 * p_span, q.y - weight);
  float d = min(end, band);
  float flare = halo(max(d, 0.0), max(0.001, 3.8 * weight));
  vec3 rgb = mix(c0, c1, smoothstep(0.50, 0.77, q.x));
  return vec4(mix(c2, rgb, fillw(d, 0.07)), max(fillw(d, 0.07), 0.58 * EDGE * flare));
}`,
});

export const rejectSeal = defineShape({
  name: 'reject-seal',
  about: 'A round error stamp with a cut-out margin and two crossed strokes.',
  params: { weight: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float r = length(q);
  float crossD = length(q - vec2(clamp(0.5 * (q.x + q.y), 0.0, 0.33))) - p_weight;
  float rim = abs(r - 0.75) - 0.072;
  vec3 rgb = mix(c0, c1, fillw(crossD, 0.18));
  rgb = mix(rgb, c2, fillw(rim, 0.1));
  return vec4(inked(rgb, r - 0.85), fillw(r - 0.85, 0.3));
}`,
});
