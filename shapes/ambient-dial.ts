// Shapes for a seven-segment floor dial: the rolling numerals, the housing round them and a column of rising chevrons.
// All three work in the same quad, so they can be sized, shrunk and placed together. The quad is 2.3 x 1.3 dial
// heights half-size; inside it one unit is one dial height, y up, the numerals sit on x = -0.58 and 0.58 and the
// chevron columns on x = -1.55 and 1.55.
import { defineShape } from '../core/define.ts';

/** The quad's half-size in dial heights: pass it as `size: [W * h, H * h]` so the units inside are right. */
export const DIAL_QUAD = { w: 2.3, h: 1.3 } as const;

/**
 * Two seven-segment numerals that count up by themselves from the layer's own clock: `start` floors plus `speed` floors
 * every second, wrapping after 99. Each floor the old numeral rolls up out of a window and the next rolls in from below
 * (the last `roll` share of the floor); a numeral that has just arrived is lit toward c1 and settles back to c0 at the
 * rate `decay`. Unlit segments show as a faint c2 ghost where the theme can draw see-through paint.
 */
export const dialDigits = defineShape({
  name: 'dial-digits',
  about: 'Two rolling seven-segment numerals counting up floors: c0 lit, c1 a fresh numeral, c2 the unlit ghost.',
  params: { start: 1, speed: 1.5, roll: 0.45, decay: 3, weight: 1, slant: 0.1, bloom: 1 },
  glsl: `float segMask(float d) {
  int n = int(d + 0.5);
  if (n == 0) return 63.0;
  if (n == 1) return 6.0;
  if (n == 2) return 91.0;
  if (n == 3) return 79.0;
  if (n == 4) return 102.0;
  if (n == 5) return 109.0;
  if (n == 6) return 125.0;
  if (n == 7) return 7.0;
  if (n == 8) return 127.0;
  if (n == 9) return 111.0;
  return 0.0;
}
vec4 segEnds(int i) {
  if (i == 0) return vec4(vec2(-0.26, 0.68), vec2(0.26, 0.68));
  if (i == 1) return vec4(vec2(0.34, 0.08), vec2(0.34, 0.6));
  if (i == 2) return vec4(vec2(0.34, -0.6), vec2(0.34, -0.08));
  if (i == 3) return vec4(vec2(-0.26, -0.68), vec2(0.26, -0.68));
  if (i == 4) return vec4(vec2(-0.34, -0.6), vec2(-0.34, -0.08));
  if (i == 5) return vec4(vec2(-0.34, 0.08), vec2(-0.34, 0.6));
  return vec4(vec2(-0.26, 0.0), vec2(0.26, 0.0));
}
// Distance to the lit segments (x) and to every segment (y) of one numeral, in dial heights.
vec2 digitField(vec2 p, float digit) {
  float mask = segMask(digit);
  float r = 0.085 * p_weight;
  float lit = 9.0;
  float every = 9.0;
  for (int i = 0; i < 7; i++) {
    vec4 e = segEnds(i);
    vec2 a = e.xy;
    vec2 ab = e.zw - e.xy;
    float h = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
    float d = length(p - a - ab * h) - r;
    every = min(every, d);
    float on = mod(floor(mask / exp2(float(i))), 2.0);
    if (on > 0.5) lit = min(lit, d);
  }
  return vec2(lit, every);
}
vec4 shape(vec2 uv) {
  vec2 s = uv * vec2(ASPECT, 1.0) * 1.3;
  float v = p_start + T * p_speed;
  float kf = floor(v);
  float fr = v - kf;
  float k = mod(kf, 100.0);
  float k1 = mod(k + 1.0, 100.0);
  float rollShare = clamp(p_roll, 0.05, 1.0);
  float t = clamp((fr - (1.0 - rollShare)) / rollShare, 0.0, 1.0);
  float te = 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t);
  // How lit the numeral is that arrived with this floor: full on arrival, settling at p_decay a second.
  float since = fr / max(p_speed, 0.05);
  float settled = exp(-p_decay * since);
  float onesOld = mod(k, 10.0);
  float onesNew = mod(k1, 10.0);
  float tensOld = floor(k / 10.0);
  float tensNew = floor(k1 / 10.0);
  // No leading zero: a blank cell is the numeral 10, which lights nothing.
  if (tensOld < 0.5) tensOld = 10.0;
  if (tensNew < 0.5) tensNew = 10.0;
  float tensRoll = onesOld > 8.5 ? te : 0.0;
  float pitch = 1.95;
  float fresh = max(t, 0.0);

  float dLit = 9.0;
  float dGhost = 9.0;
  float dWinAll = 9.0;
  float heat = 0.0;
  for (int c = 0; c < 2; c++) {
    float cx = c == 0 ? -0.58 : 0.58;
    float oldDigit = c == 0 ? tensOld : onesOld;
    float newDigit = c == 0 ? tensNew : onesNew;
    float roll = c == 0 ? tensRoll : te;
    // The old numeral is lit only as much as it has settled; the one rolling in grows toward full light.
    float heatOld = c == 0 ? (tensRoll > 0.0 ? settled : 0.35) : settled;
    float heatNew = c == 0 ? (tensRoll > 0.0 ? fresh : 0.35) : fresh;
    vec2 q = vec2(s.x - cx, s.y);
    q.x -= p_slant * q.y;
    float win = max(abs(s.y) - 0.9, abs(s.x - cx) - 0.52);
    vec2 a = digitField(vec2(q.x, q.y - roll * pitch), oldDigit);
    vec2 b = digitField(vec2(q.x, q.y + (1.0 - roll) * pitch), newDigit);
    float da = max(a.x, win);
    float db = max(b.x, win);
    float dc = min(da, db);
    float hc = da < db ? heatOld : heatNew;
    if (dc < dLit) { dLit = dc; heat = hc; }
    dGhost = min(dGhost, max(digitField(q, 8.0).y, win));
    dWinAll = min(dWinAll, win);
  }
  float u1 = 1.0 / 1.3;
  float fl = fillw(dLit * u1, 0.1);
  float ghost = EDGE > 0.2 ? EDGE * 0.14 * fillw(dGhost * u1, 0.1) : 1.0 * fillw((dGhost + 0.062) * u1, 0.05);
  float bloom = EDGE * p_bloom * (0.25 + 0.75 * heat) * 0.5 * halo(max(dLit * u1, 0.0), 0.12);
  float cover = max(fl, max(ghost, bloom));
  vec3 base = mix(c0, c1, 0.08 + 0.72 * heat);
  vec3 lit = EDGE > 0.2 ? base : inked(base, dLit * u1);
  vec3 body = mix(c2, lit, clamp(fl / max(cover, 0.0001), 0.0, 1.0));
  float haloOnly = step(fl, 0.001) * step(0.001, bloom);
  return vec4(mix(body, mix(c0, c1, heat * 0.6), haloOnly), cover);
}`,
});

/**
 * The housing: a rounded bezel in c0 with four small rivets in c1 and, where the theme can draw see-through paint, a
 * faint c2 pane and a soft glow round the edge. Fixed at 2.05 x 1.1 dial heights half-size.
 */
export const dialFrame = defineShape({
  name: 'dial-frame',
  about: 'The housing of a floor dial: a rounded bezel (c0), rivets (c1) and a faint pane (c2). Same quad as dial-digits.',
  params: { width: 0.07, round: 0.32, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 s = uv * vec2(ASPECT, 1.0) * 1.3;
  vec2 hb = vec2(2.05, 1.08);
  vec2 q = abs(s) - hb + p_round;
  float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float u1 = 1.0 / 1.3;
  float band = abs(box + p_width * 0.5) - p_width * 0.5;
  vec2 rv = abs(s) - (hb - vec2(0.2, 0.2));
  float rivet = length(rv) - 0.08;
  float rim = fill(band * u1);
  float rivets = fill(rivet * u1);
  float pane = EDGE * 0.1 * fill(box * u1 + 0.02);
  float bloom = EDGE * p_bloom * 0.4 * halo(max(band * u1, 0.0), 0.09);
  float cover = max(max(rim, rivets), max(pane, bloom));
  vec3 rimRgb = inked(c0, band * u1);
  vec3 col = mix(c2, rimRgb, clamp(rim / max(cover, 0.0001), 0.0, 1.0));
  col = mix(col, inked(c1, rivet * u1), step(0.001, rivets) * step(rim, rivets));
  return vec4(col, cover);
}`,
});

/**
 * Two columns of up chevrons beside the numerals, one on each side, lit one after the other from the bottom up: the
 * lit one is c1 fading to c0 as the wave moves on. In soft themes the others stay as faint ghosts; in flat themes only
 * the lit ones are drawn. `count` chevrons (0 to 5), `rate` waves a second.
 */
export const dialChevrons = defineShape({
  name: 'dial-chevrons',
  about: 'Columns of up chevrons flanking a floor dial, lit in turn from the bottom up: c0 body, c1 the lit one, c2 the ghost.',
  params: { count: 3, rate: 0.75, weight: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 s = uv * vec2(ASPECT, 1.0) * 1.3;
  float u1 = 1.0 / 1.3;
  float n = max(p_count, 1.0);
  vec2 q = vec2(abs(s.x) - 1.52, s.y);
  float best = 9.0;
  float heat = 0.0;
  for (int i = 0; i < 5; i++) {
    if (float(i) < p_count - 0.5) {
      float cy = (float(i) - (n - 1.0) * 0.5) * 0.38;
      float line = cy + 0.16 - 0.55 * abs(q.x);
      float d = max(abs(q.y - line) * 0.876 - 0.09 * p_weight, abs(q.x) - 0.4);
      float phase = fract(T * p_rate - float(i) / n);
      float hot = pow(1.0 - phase, 3.0);
      if (d < best) { best = d; heat = hot; }
    }
  }
  float shown = EDGE > 0.2 ? mix(0.14, 1.0, heat) : step(0.3, heat);
  float body = fillw(best * u1, 0.1) * shown;
  float bloom = EDGE * p_bloom * heat * 0.5 * halo(max(best * u1, 0.0), 0.1);
  float cover = max(body, bloom);
  vec3 col = inked(mix(c0, c1, heat), best * u1);
  return vec4(mix(mix(c0, c1, heat * 0.6), col, step(0.001, body)), cover);
}`,
});
