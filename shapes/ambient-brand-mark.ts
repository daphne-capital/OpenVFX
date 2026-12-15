// Shapes for a logo reveal: a flat generic emblem (a rounded polygon with a rim, an inlay ring and a centre pip), the
// glossy streaks that show on it behind a sweeping band of light, and the band itself. All three share one silhouette
// (radius, sides, round) and one sweep direction (angle), so the streaks and the band are cut to the emblem's edge.
import { defineShape } from '../core/define.ts';

// Shared GLSL: a rounded regular polygon with a vertex straight up, and the signed distance to it (negative inside).
const SILHOUETTE = `
float brandPoly(vec2 p, float r, float n) {
  float an = 3.14159265 / n;
  float bn = mod(atan(p.x, p.y), 2.0 * an) - an;
  vec2 q = length(p) * vec2(cos(bn), abs(sin(bn)));
  q -= r * vec2(cos(an), sin(an));
  q.y += clamp(-q.y, 0.0, r * sin(an));
  return length(q) * sign(q.x);
}
float brandSil(vec2 p, float R, float n, float rnd) {
  float rr = rnd * R;
  return brandPoly(p, R - rr, n) - rr;
}
`;

/**
 * A matte emblem: a rounded polygon with a lighter rim, an inlay ring turned half a step and a pip in the centre.
 * c0 is the body, c1 the rim, c2 the inlay. radius, round and the inlay are fractions of the quad's half-size.
 */
export const brandPlate = defineShape({
  name: 'brand-plate',
  about: 'A flat generic emblem: rounded polygon body, rim, inlay ring and centre pip. Cut to its silhouette; nothing outside it.',
  params: { radius: 0.8, sides: 6, round: 0.14, rim: 0.11, inlay: 0.56 },
  glsl: `${SILHOUETTE}
vec4 shape(vec2 uv) {
  float R = p_radius;
  float n = max(p_sides, 3.0);
  float d = brandSil(uv, R, n, p_round);
  // A very quiet top-lit gradient keeps the matte body from reading as a flat cut-out in the soft styles.
  vec3 col = mix(c0, c1, 0.14 * EDGE * (0.5 + 0.5 * uv.y / R));
  // The rim: a band of the second colour just inside the edge.
  float rim = fillw(-(d + p_rim * R), 0.3);
  col = mix(col, c1, rim * step(d, 0.0));
  // The inlay ring and the pip, turned half a polygon step so they sit between the corners.
  float an = 3.14159265 / n;
  vec2 q = vec2(uv.x * cos(an) - uv.y * sin(an), uv.x * sin(an) + uv.y * cos(an));
  float dRing = abs(brandPoly(q, R * p_inlay, n) - 0.0) - 0.05 * R;
  float dPip = brandPoly(uv, R * p_inlay * 0.5, n) - 0.0;
  float ink = max(fillw(dRing, 0.25), fillw(dPip, 0.25));
  col = mix(col, c2, ink);
  return vec4(inked(col, d), fillw(d, 0.4));
}`,
});

/**
 * The surface gone glossy: where the band has passed (t below pos along the sweep) fixed streaks of light and a lit
 * edge show, all cut to the emblem. level 1 is fully glossy, 0 is matte again. Soft styles add a faint sheen and fade
 * the streaks; flat styles keep them solid and narrow them away.
 */
export const brandGloss = defineShape({
  name: 'brand-gloss',
  about: 'Glossy streaks and a lit edge on an emblem, revealed behind a sweeping band and dulled back by level.',
  params: { radius: 0.8, sides: 6, round: 0.14, angle: 0.7, pos: -2, level: 1, gloss: 1, rim: 0.11 },
  glsl: `${SILHOUETTE}
vec4 shape(vec2 uv) {
  float R = p_radius;
  float n = max(p_sides, 3.0);
  float d = brandSil(uv, R, n, p_round);
  float inside = fillw(d, 0.4);
  vec2 dir = vec2(cos(p_angle), -sin(p_angle));
  float t = dot(uv, dir);
  float lvl = clamp(p_level, 0.0, 1.0);
  float lit = fillw(-(p_pos - t), 0.12);
  float live = step(0.04, lvl);
  float w = p_gloss * lvl;
  // Three fixed streaks across the surface: a broad one, a thin one and a middling one.
  float s1 = fillw(abs(t + 0.42 * R) - 0.1 * R * w, 0.15);
  float s2 = fillw(abs(t - 0.08 * R) - 0.032 * R * w, 0.15);
  float s3 = fillw(abs(t - 0.36 * R) - 0.055 * R * w, 0.15);
  float streak = max(s1, max(s2, s3)) * lit * live;
  // The lit edge: the part of the rim that faces the light, just inside the silhouette.
  vec2 nrm = normalize(uv + vec2(1e-4));
  float face = smoothstep(-0.1, 0.5, dot(nrm, vec2(-0.55, 0.83)));
  float edge = fillw(abs(d + 0.45 * p_rim * R) - 0.3 * p_rim * R * w, 0.15) * face * lit * live;
  // Soft styles only: a faint broad sheen over the whole glossy area, brightest toward the top.
  float sheen = step(0.2, EDGE) * 0.2 * lvl * lit * (0.35 + 0.65 * (0.5 + 0.5 * dot(uv, vec2(0.0, 1.0)) / R));
  float fade = mix(1.0, 0.6 * lvl, step(0.2, EDGE));
  float a = max(max(streak * fade, edge * fade), sheen);
  vec3 col = mix(c0, c1, 0.5 + 0.5 * step(0.001, edge));
  return vec4(col, a * inside);
}`,
});

/**
 * The thin band of light that slides across the emblem along its sweep direction, with an optional second, thinner line
 * trailing it. c0 is the hot centre, c1 the fringe. width is the band's full width in the quad's units.
 */
export const brandBand = defineShape({
  name: 'brand-band',
  about: 'A thin diagonal band of light, cut to an emblem silhouette, with a trailing hairline (twin).',
  params: { radius: 0.8, sides: 6, round: 0.14, angle: 0.7, pos: -2, width: 0.16, twin: 0.5 },
  glsl: `${SILHOUETTE}
vec4 shape(vec2 uv) {
  float R = p_radius;
  float n = max(p_sides, 3.0);
  float d = brandSil(uv, R, n, p_round);
  vec2 dir = vec2(cos(p_angle), -sin(p_angle));
  float t = dot(uv, dir);
  float hw = 0.5 * p_width;
  float x = abs(t - p_pos);
  float main = fillw(x - hw, 0.12);
  // The trailing hairline, a fraction of the band's width, a gap behind it.
  float hw2 = max(hw * 0.3, 0.012) * p_twin;
  float twin = fillw(abs(t - (p_pos - hw * 2.6 - 0.03)) - hw2, 0.08) * step(0.002, p_twin);
  float cover = max(main, twin);
  vec3 col = mix(c1, c0, 1.0 - smoothstep(0.3 * hw, hw, x));
  col = mix(col, c0, twin * (1.0 - main));
  return vec4(col, cover * fillw(d, 0.4));
}`,
});
