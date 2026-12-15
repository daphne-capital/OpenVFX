// Shapes for the counting hop: a row of round critters that hop in turn, and the numbered dots that light over them.
// Each draws a whole row in one quad (a quad is a draw item, and a row of eight must stay cheap), so the row's own
// numbers arrive as shape parameters: how long ago each critter took off, how lit each dot is.
import { defineShape } from '../core/define.ts';

/** A 7-segment digit, 1 to 9, round-ended and drawn in the dot's own units (the dot's radius is 1). */
const DIGIT = `
float segBox(vec2 q, vec2 c, vec2 h) {
  vec2 d = max(abs(q - c) - h + 0.07, 0.0);
  return length(d) - 0.07;
}
float digitD(vec2 q, float n) {
  float m = n < 1.5 ? 6.0 : n < 2.5 ? 91.0 : n < 3.5 ? 79.0 : n < 4.5 ? 102.0 : n < 5.5 ? 109.0 : n < 6.5 ? 125.0 : n < 7.5 ? 7.0 : n < 8.5 ? 127.0 : 111.0;
  float d = 9.0;
  d = min(d, mix(9.0, segBox(q, vec2(0.0, 0.5), vec2(0.27, 0.11)), mod(floor(m), 2.0)));
  d = min(d, mix(9.0, segBox(q, vec2(0.3, 0.25), vec2(0.11, 0.2)), mod(floor(m / 2.0), 2.0)));
  d = min(d, mix(9.0, segBox(q, vec2(0.3, -0.25), vec2(0.11, 0.2)), mod(floor(m / 4.0), 2.0)));
  d = min(d, mix(9.0, segBox(q, vec2(0.0, -0.5), vec2(0.27, 0.11)), mod(floor(m / 8.0), 2.0)));
  d = min(d, mix(9.0, segBox(q, vec2(-0.3, -0.25), vec2(0.11, 0.2)), mod(floor(m / 16.0), 2.0)));
  d = min(d, mix(9.0, segBox(q, vec2(-0.3, 0.25), vec2(0.11, 0.2)), mod(floor(m / 32.0), 2.0)));
  d = min(d, mix(9.0, segBox(q, vec2(0.0, 0.0), vec2(0.27, 0.11)), mod(floor(m / 64.0), 2.0)));
  return d;
}
`;

/** One dot of a counting row: a ball shading from c1 in the middle to c0 at the rim, with the digit in c2. */
const DOT = `
vec4 dotAt(vec2 p, vec2 c, float r, float n, vec4 under) {
  vec2 q = (p - c) / max(r, 0.001);
  float rim = (length(q) - 1.0) * r / max(SIZE.x, SIZE.y);
  vec3 col = mix(c1, c0, smoothstep(0.0, 1.0, length(q)));
  col = mix(col, c2, fillw(digitD(q * 1.05, n) * r / max(SIZE.x, SIZE.y), 0.04));
  float a = fillw(rim, 0.1) * step(0.002, r);
  col = inked(col, rim * max(SIZE.x, SIZE.y) * 1.17 / clamp(r / 0.3, 0.15, 1.0));
  vec3 outc = mix(under.rgb, col, a);
  return vec4(outc, max(under.a, a));
}
`;

/**
 * Up to three critters of a row of up to eight: the ones at positions m, m+3, m+6 (the effect draws three of these,
 * one per coat). ph0..ph2 are the seconds since each one took off (negative before it does); the shape works out its
 * crouch, hop, stretch and landing squash from that.
 */
export const critterRow = defineShape({
  name: 'critter-row',
  about: 'Round critters standing in a row on a floor line, hopping in turn: c0 body, c1 belly, c2 eyes and smile.',
  params: { n: 5, m: 0, gap: 1.25, q: 0.7, hop: 1.1, air: 0.55, ground: -1, ph0: -9, ph1: -9, ph2: -9 },
  glsl: `${DIGIT}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float scale = max(SIZE.x, SIZE.y);
  float best = 9.0;
  vec3 bestCol = c0;
  for (int j = 0; j < 3; j++) {
    float idx = p_m + 3.0 * float(j);
    float t = j == 0 ? p_ph0 : (j == 1 ? p_ph1 : p_ph2);
    float on = step(idx + 0.5, p_n);
    float x = (idx - (p_n - 1.0) * 0.5) * p_gap;
    float sq = 0.03 * sin(6.2831853 * 2.0 * U + idx * 1.3);
    float a = (t + 0.18) / 0.18;
    if (a > 0.0 && a < 1.0) sq -= 0.22 * sin(3.14159265 * a);
    float w = t / p_air;
    float lift = 0.0;
    if (w > 0.0 && w < 1.0) { sq += 0.2 * sin(3.14159265 * w); lift = p_hop * 4.0 * w * (1.0 - w); }
    float tau = t - p_air;
    float joy = 0.0;
    if (tau > 0.0) { sq -= 0.32 * exp(-9.0 * tau) * cos(16.0 * tau); joy = clamp(1.0 - tau / 0.5, 0.0, 1.0); }
    vec2 hs = vec2(p_q * (1.0 - 0.8 * sq), p_q * (1.0 + sq));
    vec2 centre = vec2(x, p_ground + 0.86 * hs.y + lift);
    vec2 q = (p - centre) / hs;
    float body = length(q - vec2(0.0, -0.02)) - 0.72;
    float ears = length(vec2(abs(q.x) - 0.44, q.y - 0.6)) - 0.2;
    float feet = length(vec2(abs(q.x) - 0.3, q.y + 0.74) * vec2(1.0, 1.7)) - 0.2;
    float dq = min(body, min(ears, feet));
    float du = dq * min(hs.x, hs.y) / scale;
    vec3 col = c0;
    float belly = length((q - vec2(0.0, -0.3)) * vec2(1.0, 1.15)) - 0.4;
    col = mix(col, c1, fillw(belly * p_q / scale, 0.12) * step(dq, 0.0));
    float blinkAt = fract(U * 2.0 + idx * 0.31);
    float blink = blinkAt < 0.05 ? sin(blinkAt / 0.05 * 3.14159265) * 0.9 : 0.0;
    vec2 e = vec2(abs(q.x) - 0.27, q.y - 0.16);
    float eye = length(e * vec2(1.0, 1.0 / max(0.12, 1.0 - blink))) - 0.11;
    col = mix(col, c2, fillw(eye * p_q / scale, 0.05));
    float glint = length(e - vec2(0.035, 0.04)) - 0.03;
    col = mix(col, c1, fillw(glint * p_q / scale, 0.03) * (1.0 - blink));
    float ring = abs(length(q - vec2(0.0, 0.02)) - 0.2) - 0.03 * (1.0 + joy);
    float mouth = max(ring, q.y - 0.02);
    float open = max(length(q - vec2(0.0, 0.02)) - 0.2, q.y - 0.02);
    float m = min(mouth, mix(1.0, open, joy));
    col = mix(col, c2, fillw(m * p_q / scale, 0.05));
    float d = mix(9.0, du, on);
    if (d < best) { best = d; bestCol = col; }
  }
  return vec4(inked(bestCol, best * scale * 1.17), fillw(best, 0.12));
}`,
});

/** The row's numbered dots: dot k is lit by lit<k> (0 unlit, 1 full size, a little over 1 while it pops). */
export const tallyDots = defineShape({
  name: 'tally-dots',
  about: 'A row of up to eight round dots, each with its number in it: c0 rim, c1 middle, c2 digit.',
  params: { n: 5, gap: 1.25, r: 0.4, lit0: 0, lit1: 0, lit2: 0, lit3: 0, lit4: 0, lit5: 0, lit6: 0, lit7: 0 },
  glsl: `${DIGIT}${DOT}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  vec4 acc = vec4(0.0);
  for (int j = 0; j < 8; j++) {
    float idx = float(j);
    float lit = j == 0 ? p_lit0 : j == 1 ? p_lit1 : j == 2 ? p_lit2 : j == 3 ? p_lit3 : j == 4 ? p_lit4 : j == 5 ? p_lit5 : j == 6 ? p_lit6 : p_lit7;
    float x = (idx - (p_n - 1.0) * 0.5) * p_gap;
    acc = dotAt(p, vec2(x, 0.0), p_r * lit * step(idx + 0.5, p_n), idx + 1.0, acc);
  }
  return acc;
}`,
});

/** One big dot with a digit: the total over the row. */
export const tallyTotal = defineShape({
  name: 'tally-total',
  about: 'One round dot with a digit in it, for the total: c0 rim, c1 middle, c2 digit.',
  params: { digit: 5, r: 0.5 },
  glsl: `${DIGIT}${DOT}
vec4 shape(vec2 uv) {
  return dotAt(uv * SIZE, vec2(0.0), p_r, p_digit, vec4(0.0));
}`,
});
