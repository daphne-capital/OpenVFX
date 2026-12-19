import { defineShape } from '../core/define.ts';

/** Fold the dial into hour sectors, then subtract the seat of each number without rotating its type. */
export const minuteNumbers = defineShape({
  name: 'minute-numbers',
  about: 'Upright segmented numerals with a bright stroke travelling up each glyph.',
  params: { height: 0.1, weight: 0.14, beat: 0, sweep: 0, spread: 0.71 },
  glsl: `float minuteBar(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float minuteDigit(vec2 q, int n) {
  if (n == 1) {
    float stem = minuteBar(q, vec2(0.05, -0.86), vec2(0.05, 0.86));
    float flag = minuteBar(q, vec2(0.05, 0.86), vec2(-0.29, 0.58));
    return min(min(stem, flag), minuteBar(q, vec2(-0.28, -0.86), vec2(0.34, -0.86)));
  }
  float d = 5.0;
  if (n != 4) d = min(d, minuteBar(q, vec2(-0.44, 0.86), vec2(0.44, 0.86)));
  if (n != 0 && n != 7) d = min(d, minuteBar(q, vec2(-0.44, 0.0), vec2(0.44, 0.0)));
  if (n != 4 && n != 7) d = min(d, minuteBar(q, vec2(-0.44, -0.86), vec2(0.44, -0.86)));
  if (n != 2 && n != 3 && n != 7) d = min(d, minuteBar(q, vec2(-0.44, 0.0), vec2(-0.44, 0.86)));
  if (n != 5 && n != 6) d = min(d, minuteBar(q, vec2(0.44, 0.0), vec2(0.44, 0.86)));
  if (n == 0 || n == 2 || n == 6 || n == 8) d = min(d, minuteBar(q, vec2(-0.44, 0.0), vec2(-0.44, -0.86)));
  if (n != 2) d = min(d, minuteBar(q, vec2(0.44, 0.0), vec2(0.44, -0.86)));
  return d;
}
vec4 shape(vec2 uv) {
  float stepAngle = 0.523598776;
  float seat = floor(atan(uv.x, uv.y + 0.00001) / stepAngle + 0.5);
  int hour = int(seat);
  if (hour <= 0) hour += 12;
  float a = seat * stepAngle;
  vec2 q = (uv - p_spread * vec2(sin(a), cos(a))) / p_height;
  int digit = hour;
  if (hour >= 10) {
    q *= 1.09;
    bool tens = q.x < -0.09;
    digit = tens ? 1 : hour - 10;
    q.x = (q.x + (tens ? 0.58 : -0.52)) * 1.16;
  }
  float d = minuteDigit(q, digit) * p_height - max(p_weight * p_height, PIXEL * 0.52);
  float light = p_beat * (1.0 - smoothstep(0.0, 0.76, abs(q.y - p_sweep)));
  vec3 paint = mix(mix(c0, c1, p_beat), c2, light);
  float outline = PIXEL > 0.0 ? 0.0 : min(p_height * 0.065, 0.007) * (1.0 - EDGE);
  float cover = fillw(d - outline, 0.047);
  float aura = EDGE * p_beat * 0.39 * halo(max(0.0, d), p_height * 0.32);
  return vec4(inked(paint, (d - outline) * 4.0), max(cover, aura));
}`,
});

export const minuteTrack = defineShape({
  name: 'minute-track',
  about: 'A narrow watch rim with inset graduations and two polished edges.',
  params: { divisions: 60, weight: 0.022, polish: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, uv.y + 0.00001);
  float rim = abs(r - 0.952) - max(p_weight * 0.5, PIXEL * 0.53);
  float t = a * p_divisions / 6.283185307;
  float side = abs(t - floor(t + 0.5)) * 5.65 / p_divisions;
  float major = 1.0 - step(0.5, mod(floor(t + 0.5) + p_divisions, p_divisions / 12.0));
  float index = max(side - (0.007 + 0.012 * major), abs(r - 0.9) - (0.014 + 0.019 * major));
  float shine = pow(abs(cos(a - p_polish)), 8.0);
  vec3 band = mix(c0, c1, shine);
  return vec4(mix(band, mix(c1, c2, major), step(index, rim)), fillw(min(index, rim), 0.05));
}`,
});
