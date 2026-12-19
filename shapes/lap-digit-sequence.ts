import { defineShape } from '../core/define.ts';

// Mitred ends leave a narrow seam where the horizontal and vertical LEDs meet.
export const lapNumeral = defineShape({
  name: 'lap-numeral',
  about: 'Slanted lap numeral with a rising charge and a highlight travelling up the lit segments.',
  params: { digit: 2, weight: 0.115, lean: 0.12, charge: 1, flare: 0, glint: 0, idle: 0.3 },
  glsl: `float bar(vec2 q, float halfSpan, float w) {
  vec2 a = abs(q);
  return max(a.y - w, (a.x + a.y - halfSpan) * 0.7071);
}
vec4 shape(vec2 uv) {
  vec2 q = 1.22 * vec2(uv.x - uv.y * p_lean, uv.y);
  float w = max(p_weight, min(0.17, PIXEL * 0.72));
  float h = 0.69;
  float r = 0.345;
  float d;
  if (p_digit < 1.5) {
    d = bar(q.yx - vec2(0.0, 0.045), h + w, w);
    vec2 hook = q - vec2(-0.095, 0.565);
    d = min(d, bar(vec2(dot(hook, vec2(0.78, 0.626)), dot(hook, vec2(-0.626, 0.78))), 0.235, w * 0.94));
    d = min(d, bar(q - vec2(0.04, -h), 0.34, w));
  } else {
    d = bar(q, r - 0.012, w);
    bool four = p_digit > 3.5 && p_digit < 4.5;
    if (!four) d = min(d, bar(vec2(q.x, abs(q.y) - h), r - 0.012, w));
    float upper = p_digit < 3.5 ? r : -r;
    float lower = p_digit < 2.5 ? -r : r;
    d = min(d, bar(q.yx - vec2(r, upper), r - 0.012, w));
    d = min(d, bar(q.yx - vec2(-r, lower), r - 0.012, w));
    if (four) d = min(d, bar(q.yx - vec2(r, r), r - 0.012, w));
  }
  float beam = 1.0 - smoothstep(0.0, 0.32, abs(q.y - q.x * 0.38 - p_glint));
  float face = 1.0 - smoothstep(-w * 0.62, 0.0, d);
  vec3 activeColor = mix(c1, c0, 0.48 + 0.5 * face);
  activeColor = mix(activeColor, c2, clamp(0.23 * face + p_flare * (0.28 + 0.55 * beam), 0.0, 1.0));
  vec3 lamp = mix(c1 * p_idle, activeColor, p_charge);
  float pool = EDGE * (0.25 * p_charge + 0.46 * p_flare) * halo(max(d, 0.0), 0.17);
  return vec4(inked(lamp, d * 1.8), max(fillw(d, 0.22), pool));
}`,
});

export const lapBanner = defineShape({
  name: 'lap-banner',
  about: 'Trackside LAP lettering between two banks of finish-line checks.',
  params: { span: 1.8, height: 0.22 },
  glsl: `float slab(vec2 p, vec2 b) {
  vec2 a = abs(p) - b;
  return max(a.x, a.y);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.1 * p_span / p_height, 1.4);
  q.x -= q.y * 0.17;
  float x = abs(q.x);
  if (x > 2.55) {
    vec2 cell = vec2((x - 2.7) / 0.55, (q.y + 0.55) / 0.55);
    float parity = mod(floor(cell.x) + floor(cell.y), 2.0);
    float band = max(abs(q.y) - 0.55, max(2.7 - x, x - p_span / p_height + 0.28));
    return vec4(mix(c0, c1, parity), fillw(band, 0.15));
  }
  float l = min(slab(q - vec2(-1.95, 0.0), vec2(0.18, 0.76)), slab(q - vec2(-1.56, -0.59), vec2(0.57, 0.17)));
  float a = max(abs(abs(q.x) + 0.30 * q.y - 0.36) - 0.18, abs(q.y) - 0.76);
  a = min(a, slab(q - vec2(0.0, -0.15), vec2(0.4, 0.15)));
  vec2 p = q - vec2(1.53, 0.23);
  float bowl = max(slab(p, vec2(0.61, 0.53)), -slab(p, vec2(0.26, 0.19)));
  float stem = slab(q - vec2(1.1, 0.0), vec2(0.18, 0.76));
  float d = min(min(l, a), min(stem, bowl));
  return vec4(inked(mix(c2, c1, 0.24), d * 0.65), fillw(d - 0.02, 0.2));
}`,
});
