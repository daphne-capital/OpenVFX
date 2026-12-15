// A microbe colony seen from above on a plate: `colonyBody` is the round, ragged-edged mat with zones that drift
// outward as it feeds, and `colonySpokes` the spokes that fan out from its edge. Give both the same radius, spoke
// count and phase so the spokes start where the mat ends.
//
// Both read U only (never T or SEED), so a looping layer closes exactly: the zones and the pulses along the spokes
// travel by `clock` = U + t0 whole periods. `t0` lets an opening copy hand over to the loop.
import { defineShape } from '../core/define.ts';

const COMMON = `
float colonyAngle(vec2 uv) { return atan(uv.y, uv.x); }
`;

export const colonyBody = defineShape({
  name: 'colony-body',
  about:
    'The mat of a colony: a pale c0 disc with c1 zones that drift outward `drift` times per layer period, a lighter c2 growing ' +
    'edge and an edge that is not quite round. radius is a share of the quad half-size.',
  params: {
    /** Radius of the mat as a share of the quad half-size. */
    radius: 0.5,
    /** Zones from the centre to the edge. */
    rings: 3,
    /** How ragged the edge is, 0 a clean circle to 1 very uneven. */
    rag: 0.5,
    /** Clock offset in layer periods, for an opening copy that hands over to the loop. */
    t0: 0,
    /** Constant per-play turn of the ragged edge, in turns. */
    phase: 0,
    /** Brightness of the growing edge band, 0..1. */
    rim: 0.7,
    /** Zones that pass each point per period; whole numbers keep a loop seamless, negative draws in. */
    drift: 1,
  },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = colonyAngle(uv);
  float ph = p_phase * 6.2831853;
  // An edge made of a few whole waves round the circle, so it closes at the seam.
  float wob = 0.55 * sin(5.0 * a + ph * 3.0) + 0.3 * sin(9.0 * a + ph * 7.0 + 1.0) + 0.15 * sin(14.0 * a + ph * 5.0 + 2.0);
  float edgeR = p_radius * (1.0 + 0.09 * p_rag * wob);
  float d = r - edgeR;
  float clock = U + p_t0;
  float x = r / max(p_radius, 0.01);
  // Zones: bands that travel outward one zone per period.
  float zone = 0.5 + 0.5 * sin(6.2831853 * (x * p_rings - p_drift * clock));
  zone = smoothstep(0.25, 0.75, zone);
  vec3 col = mix(c0, c1, 0.7 * zone * smoothstep(0.08, 0.35, x));
  // A pale growing edge, brightest where the zones reach it.
  float band = smoothstep(0.78, 1.0, x) * p_rim;
  col = mix(col, c2, band * (0.5 + 0.4 * zone));
  // Texture, soft themes only.
  col *= 1.0 + EDGE * 0.16 * (vnoise(uv * 14.0 + 3.1) - 0.5);
  return vec4(inked(col, d), fill(d));
}`,
});

export const colonySpokes = defineShape({
  name: 'colony-spokes',
  about:
    'Spokes fanning out from a colony edge: tapering c1 rays with a bright c2 tip and pulses of c0 running outward once per ' +
    'layer period. radius is where they start and reach how far they run past it, both as shares of the quad half-size.',
  params: {
    /** Where the spokes start, as a share of the quad half-size. */
    radius: 0.5,
    /** How far they run past it, as a share of the quad half-size, when grown is 1. */
    reach: 0.4,
    /** How much of the reach is grown, 0..1. */
    grown: 1,
    /** Number of spokes; rounded to a whole number. */
    spokes: 12,
    /** Half-width at the root, in quad half-size units. */
    width: 0.03,
    /** Clock offset in layer periods. */
    t0: 0,
    /** Constant per-play turn, in turns. */
    phase: 0,
    /** How much each spoke wanders sideways, 0..1. */
    wander: 0.5,
  },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float n = max(3.0, floor(p_spokes + 0.5));
  float turn = colonyAngle(uv) / 6.2831853 + p_phase;
  float gs = turn * n;
  float sc = floor(gs);
  float g = gs - sc - 0.5;
  float sIdx = mod(sc, n);
  float h = hash21(vec2(sIdx * 1.3 + 0.1, 4.0));
  float clock = U + p_t0;
  // Each spoke runs its own length, a little under or over the rest.
  float len = max(p_reach * p_grown * (0.72 + 0.28 * h), 0.0001);
  float t = (r - p_radius * 0.9) / (len + p_radius * 0.1);
  float arc = 6.2831853 * max(r, 0.05) / n;
  float w = p_width * (1.0 - 0.75 * clamp(t, 0.0, 1.0));
  float lat = g * arc - p_wander * w * 2.2 * sin(6.0 * t + h * 20.0);
  float dSide = abs(lat) - w;
  float dEnd = max(p_radius * 0.9 - r, r - (p_radius * 0.9 + len + p_radius * 0.1));
  float d = max(dSide, dEnd);
  // Pulses of growth running out along the spoke, once per period each.
  float pulse = pow(0.5 + 0.5 * sin(6.2831853 * (1.4 * t - clock + h)), 3.0);
  float tip = smoothstep(0.75, 1.0, t);
  vec3 col = mix(c1, c0, 0.65 * pulse);
  col = mix(col, c2, tip);
  return vec4(col, fillw(d, 0.04));
}`,
});
