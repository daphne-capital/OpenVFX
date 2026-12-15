// A fog bank that pulls back in rings (ambient.open-world): `fogBank` is the cloud, `fogRings` the bright crisp edges
// of the rings. Both read the same parameters and the same ring radii, so the lines sit exactly on the cloud's steps.
//
// Ring k (0 is the innermost) is the edge of one layer of fog that covers everything outside radius peelR(k). Each
// ring starts `gap` of the play after the one inside it and takes `trav` to cross the cloud, so the middle clears
// first and the cloud is thickest at its rim. U is the layer's time, so the layer must run for the whole effect.
import { defineShape } from '../core/define.ts';

/** Parameters both shapes read; give both layers the same values. Distances are shares of the quad's half-size. */
const PEEL = {
  /** Radius of the cloud. */
  fog: 0.88,
  /** Number of rings (rounded, 1 to 6). */
  rings: 4,
  /** Share of the play at which the first ring starts to move. */
  start: 0.12,
  /** Share of the play between one ring starting and the next. */
  gap: 0.04,
  /** Share of the play one ring takes to cross the cloud. */
  trav: 0.6,
  /** How ragged the cloud and its ring edges are, 0 to 1. */
  billow: 0.5,
  /** How sharp the ring edges are, 0 feathered to 1 razor. */
  crisp: 0.7,
};

const COMMON = `
float peelR(float k) {
  float x = clamp((U - p_start - k * p_gap) / p_trav, 0.0, 1.0);
  return p_fog * 1.3 * (x * x * (3.0 - 2.0 * x));
}
// Radius of ring k at this point: the circle, pushed in and out by slow cloud noise that grows with the ring.
float peelEdge(vec2 uv, float k) {
  float w = (fbm(uv * 2.2 + vec2(k * 5.3 + PLAY * 9.0, U * 0.6 + k * 1.7)) - 0.5) * p_billow * 0.45;
  return peelR(k) * (1.0 + w);
}
// 0 while the ring is still a point at the centre, 1 once it has opened a little, so no dot is left at the start.
float peelOn(float k) { return smoothstep(0.0, 0.025, peelR(k) / p_fog); }
`;

export const fogBank = defineShape({
  name: 'ambient-open-world-fog-bank',
  about:
    'A round bank of cloud in layers: each of up to six rings is the edge of one layer that covers everything outside it, ' +
    'so the cloud is thickest at its rim. c0 is the cloud, c1 its deep thick part, c2 the bright tops of its billows and the light just outside each ring. ' +
    'Animate nothing: the rings move by U alone.',
  params: { ...PEEL, density: 0.8 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float len = length(uv);
  float cel = 1.0 - smoothstep(0.1, 0.4, EDGE);
  float sw = mix(0.16, 0.006, p_crisp);
  float n = 0.0;
  float lit = 0.0;
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    float on = step(k + 0.5, p_rings);
    float dd = len - peelEdge(uv, k);
    float cov = mix(smoothstep(-sw, sw, dd), step(0.0, dd), cel);
    cov = mix(1.0, cov, peelOn(k));
    n += on * cov;
    lit = max(lit, on * peelOn(k) * step(0.0, dd) * mix(1.0 - smoothstep(0.0, 0.16, dd), step(dd, 0.045), cel));
  }
  float rings = clamp(floor(p_rings + 0.5), 1.0, 6.0);
  vec2 cuv = uv * 3.2 + vec2(U * 0.15, 0.0) + PLAY * 5.0;
  float cl = fbm(cuv);
  // The cloud's own rim: ragged inward only, so it never reaches past the quad.
  float o = len + fbm(uv * 2.7 + 4.1 + PLAY * 7.0) * 0.3 * p_billow * p_fog;
  float outer = 1.0 - smoothstep(p_fog * 0.84, p_fog, o);
  float lay = 0.55 * p_density;
  float a = outer * (1.0 - pow(1.0 - lay, n));
  a *= clamp(0.85 + (cl - 0.5) * p_billow * 1.2, 0.0, 1.0);
  float thick = clamp(n / rings, 0.0, 1.0);
  float top = smoothstep(0.55, 0.75, cl);
  // Flat styles have no see-through paint: the cloud is solid where it is thick enough, in steps of tone.
  float a2 = mix(a, step(0.25, a) * step(0.5, outer), cel);
  thick = mix(thick, floor(thick * 3.0 + 0.5) / 3.0, cel);
  top = mix(top, step(0.5, top), cel);
  vec3 col = mix(c0, c1, thick * 0.9);
  col = mix(col, c2, max(top * 0.55 * (1.0 - 0.5 * thick), lit * 0.7));
  return vec4(col, a2);
}`,
});

export const fogRings = defineShape({
  name: 'fog-rings',
  about:
    'The crisp bright edges of the rings of a fog bank (fogBank with the same parameters): a thin line of c0 with a hot c1 ' +
    'centre on every ring, and a faint light just inside it in soft styles. Each line goes as its ring leaves the cloud.',
  params: { ...PEEL, width: 0.02 },
  thin: 'width',
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float len = length(uv);
  float cel = 1.0 - smoothstep(0.1, 0.4, EDGE);
  float line = 0.0;
  float hot = 0.0;
  float inner = 0.0;
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    float on = step(k + 0.5, p_rings);
    float e = peelEdge(uv, k);
    float d = len - e;
    float vis = on * peelOn(k) * (1.0 - smoothstep(p_fog * 0.66, p_fog * 0.9, e));
    line = max(line, vis * stroke(d, p_width * 0.5));
    hot = max(hot, vis * stroke(d, p_width * 0.17));
    inner = max(inner, vis * step(d, 0.0) * (1.0 - smoothstep(0.0, 0.22, -d)) * (0.2 + 0.25 * p_crisp));
  }
  inner *= 1.0 - cel;
  vec3 col = mix(c0, c1, hot);
  return vec4(col, max(line, inner * 0.6));
}`,
});
