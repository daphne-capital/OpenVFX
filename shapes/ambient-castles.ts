// Shapes for the drawbridge: a plank deck, a hanging chain, a gatehouse wall and the ripples on a moat.
import { defineShape } from '../core/define.ts';

/**
 * A timber deck seen from the side: planks laid end to end with a seam between them, iron straps at both ends.
 * The quad's half-width is the deck's half-length and its half-height the deck's half-thickness, both in units.
 * `planks` is how many boards run along the length.
 */
export const plankDeck = defineShape({
  name: 'plank-deck',
  about: 'A timber deck from the side: c0 boards, c1 the seams and a few darker boards, c2 the iron straps at both ends.',
  params: { planks: 9, seam: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 hs = SIZE * 0.9;
  vec2 q = uv * SIZE;
  float dB = max(abs(q.x) - hs.x, abs(q.y) - hs.y) / hs.y;
  float n = max(p_planks, 1.0);
  float x01 = (q.x / hs.x * 0.5 + 0.5) * n;
  float cell = floor(x01);
  float toSeam = (0.5 - abs(fract(x01) - 0.5)) * (2.0 * hs.x / n);
  float seam = stroke(toSeam / hs.y, p_seam) * step(0.5, n);
  float bandD = min((abs(abs(q.x) / hs.x - 0.88) - 0.06) * hs.x / hs.y, (abs(q.x) / hs.x - 0.07) * hs.x / hs.y);
  float band = fillw(bandD, 0.3);
  float grain = step(0.62, hash21(vec2(cell, 3.0)));
  vec3 col = mix(c0, c1, 0.3 * grain);
  col = mix(col, c2, 0.28 * step(0.8, hash21(vec2(cell, 7.0))));
  col = mix(col, c1, seam);
  col = mix(col, c2, band);
  return vec4(inked(col, dB), fillw(dB, 0.4));
}`,
});

/**
 * A chain seen from the side, alternating links face-on (a ring) and edge-on (a bar). `payout` slides the links along
 * the chain, counted from its left end, so a chain can be paid out from a pulley without its links jumping.
 * The quad's half-width is half the chain's length and its half-height the chain's half-thickness, in units.
 */
export const linkChain = defineShape({
  name: 'link-chain',
  about: 'A chain of iron links: c0 the face-on links, c1 the edge-on ones. payout slides the links along it.',
  params: { link: 0.2, payout: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 hs = SIZE * 0.9;
  vec2 q = uv * SIZE;
  float w = hs.y;
  float pitch = max(p_link, 0.05);
  float s = (q.x + hs.x - p_payout) / pitch;
  float cell = floor(s);
  float local = (fract(s) - 0.5) * pitch;
  float odd = mod(cell, 2.0);
  vec2 e = vec2(local / (pitch * 0.5), q.y / (w * 0.92));
  float dFace = (abs(length(e) - 0.7) - 0.3) * 0.92;
  float dEdge = max(abs(local) - pitch * 0.5, abs(q.y) - w * 0.36) / w;
  float d = mix(dFace, dEdge, odd);
  d = max(d, (abs(q.x) - hs.x) / w);
  vec3 col = mix(c0, c1, odd);
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});

/**
 * The gatehouse the bridge hangs from, seen from the side: a stone wall with courses of masonry, a row of battlements
 * and an arched doorway at its right side, where the bridge is hinged. c0 is the stone, c2 the mortar and c1 the dark
 * of the doorway. The quad is the wall's own size, in units.
 */
export const gatehouse = defineShape({
  name: 'gatehouse',
  about: 'A stone gatehouse wall with battlements and an arched doorway at its right edge: c0 stone, c2 mortar, c1 the dark doorway.',
  params: { merlons: 4, door: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 hs = SIZE * 0.92;
  vec2 q = uv * SIZE;
  float yT = hs.y - 0.42;
  float dWall = max(abs(q.x) - hs.x * 0.98, max(q.y - yT, -hs.y * 0.98 - q.y));
  float cw = 2.0 * hs.x * 0.98 / max(p_merlons, 1.0);
  float lx = mod(q.x + hs.x * 0.98, cw) - cw * 0.5;
  float dMer = max(max(abs(lx) - cw * 0.3, q.y - hs.y * 0.98), yT - 0.06 - q.y);
  dMer = max(dMer, abs(q.x) - hs.x * 0.98);
  float d = min(dWall, dMer) / hs.x;
  float aw = p_door * 0.5;
  vec2 dc = vec2(q.x - (hs.x * 0.98 - aw - 0.1), q.y - (-hs.y * 0.98 + 1.0 + aw));
  float dRect = max(abs(dc.x) - aw, dc.y);
  float dArch = min(dRect, length(dc) - aw);
  dArch = max(dArch, -hs.y * 0.98 - q.y);
  float door = fillw(dArch / hs.x, 0.3);
  float row = floor(q.y / 0.42);
  float by = abs(fract(q.y / 0.42) - 0.5) * 0.42;
  float bx = abs(fract((q.x + 0.5 * mod(row, 2.0) * 0.8) / 0.8) - 0.5) * 0.8;
  float course = stroke((0.21 - by) / hs.x, 0.014);
  float joint = stroke((0.4 - bx) / hs.x, 0.014);
  float lines = max(course, joint) * 0.85;
  float frame = fillw((dArch - 0.12) / hs.x, 0.3) * (1.0 - door) * step(-hs.y * 0.96, q.y);
  float cornice = step(abs(q.y - (yT - 0.16)), 0.16) * step(abs(q.x), hs.x);
  vec3 col = mix(c0, c2, max(lines, max(frame, cornice) * 0.9));
  col = mix(col, c1, door);
  return vec4(inked(col, d), fillw(d, 0.3));
}`,
});

/**
 * A soft slab of shadow lying on the water, for the bridge's shadow: a rounded bar, c0 in the middle. Seen
 * from above in the ground plane; the quad's half-width is the slab's half-length and its half-height its half-depth.
 */
export const waterShadow = defineShape({
  name: 'water-shadow',
  about: 'A rounded slab of shadow on the water: c0 solid, with a lighter edge in soft styles.',
  params: { round: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 hs = SIZE;
  vec2 q = uv * hs;
  float r = min(hs.y, hs.x) * p_round;
  vec2 b = abs(q) - hs + r;
  float d = (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - r) / max(hs.y, 0.2);
  return vec4(c0, fillw(d, 0.6));
}`,
});

/**
 * Ripples spreading over the moat from two points, the bridge's hinge at the left and where its far end comes down at
 * the right (`span` units either side of the quad's centre). The hinge sends a ring at each of up to eight jerks of
 * the chain (`first`, `step` seconds apart), and both points send a heavy one when the bridge lands (`land`). Each ring
 * spreads to about `spread` units over `life` seconds, trailed by `rings` fainter ones, and thins away as it goes.
 * Times are seconds since the layer began.
 */
export const moatRipples = defineShape({
  name: 'moat-ripples',
  about: 'Rings spreading over water from a hinge point and a landing point: c0 the leading ring, c1 the trailing ones, c2 the first splash.',
  params: { span: 1.5, spread: 1.4, first: 0.3, step: 0.2, jerks: 5, land: 1.4, life: 0.9, rings: 2 },
  glsl: `vec3 wave(float dist, float age, float amp) {
  if (age < 0.0 || age > p_life) return vec3(0.0);
  float a = age / p_life;
  float r = p_spread * (0.3 + 0.7 * amp) * (1.0 - pow(1.0 - a, 3.0));
  float gap = 0.1 + 0.07 * p_spread;
  float n = clamp(p_rings, 1.0, 4.0);
  float m = clamp(floor((r - dist) / gap + 0.5), 0.0, n - 1.0);
  float w = (0.03 + 0.04 * amp) * (1.0 - a) * (1.0 - 0.25 * m);
  float d = abs(dist - (r - m * gap)) - w;
  float cover = fillw(d, 0.15) * step(0.012, w) * mix(1.0, 1.0 - a * a, EDGE);
  return vec3(cover, m / n, amp);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float da = length(q + vec2(p_span, 0.0));
  float db = length(q - vec2(p_span, 0.0));
  vec3 best = vec3(0.0);
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    float on = step(fk + 0.5, p_jerks);
    float amp = 0.3 + 0.3 * fk / max(p_jerks - 1.0, 1.0);
    vec3 w = wave(da, T - p_first - fk * p_step, amp) * on;
    best = w.x > best.x ? w : best;
  }
  vec3 la = wave(da, T - p_land, 1.0);
  vec3 lb = wave(db, T - p_land - 0.05, 1.0);
  best = la.x > best.x ? la : best;
  best = lb.x > best.x ? lb : best;
  float lead = step(0.99, best.z);
  vec3 col = mix(c0, c1, best.y);
  col = mix(col, c2, lead * (1.0 - best.y) * 0.6);
  return vec4(col, best.x);
}`,
});
