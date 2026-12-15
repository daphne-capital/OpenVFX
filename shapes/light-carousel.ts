// Two shapes for a spinning-room effect seen from above: a ceiling fan (`carouselFan`) and a ring of walls that
// turns round the same centre (`carouselWalls`).
//
// Both turn by `spin` whole turns per layer period, read from U, plus `turn`, an extra offset in turns. They never read
// T or SEED, so a loop is seamless when `spin` is whole. In a looping layer keep `turn` at 1 (it draws exactly like 0)
// and let a `close.p` curve move it: that is how the effect slows the fan and lets the walls slide on after a stop.
import { defineShape } from '../core/define.ts';

export const carouselFan = defineShape({
  name: 'carousel-fan',
  about:
    'A ceiling fan seen from above: blades of c0 swept back from a hub, their leading edge lit in c1, their root and ' +
    'the motion smear in c2. radius is the blade tip as a fraction of the quad half-size.',
  params: {
    /** Blade tip, as a fraction of the quad half-size. */
    radius: 0.82,
    /** Hub radius, as a fraction of the quad half-size. */
    hub: 0.14,
    /** Number of blades. Rounded to a whole number. */
    blades: 4,
    /** Full width of a blade at its root, as a fraction of the quad half-size. */
    width: 0.2,
    /** How far the blades sweep back along their length, in radians. */
    curl: 0.45,
    /** Turns per layer period, read from U. Whole numbers keep a loop seamless. */
    spin: 1,
    /** Extra turn offset, in turns. */
    turn: 0,
    /** Constant per-play angle, in turns. */
    phase: 0,
    /** Motion smear behind each blade, 0 (none) to 2 (nearly a disc). */
    smear: 0,
    /** Direction the fan turns: 1 counter-clockwise, -1 clockwise. Decides which side the smear trails on. */
    dir: 1,
  },
  glsl: `
vec4 carouselOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TWO_PI = 6.2831853;
  float n = max(2.0, floor(p_blades + 0.5));
  float cell = TWO_PI / n;
  float r = length(uv);
  float rr = clamp(r / p_radius, 0.0, 1.0);
  float rot = TWO_PI * (p_spin * U + p_turn + p_phase);
  float a = atan(uv.y, uv.x) - rot - p_curl * rr;
  float rel = mod(a + 0.5 * cell, cell) - 0.5 * cell;
  vec2 q = r * vec2(cos(rel), sin(rel));

  // One blade: a paddle that widens toward its tip, with rounded ends.
  float t = clamp((q.x - p_hub) / max(p_radius - p_hub, 0.01), 0.0, 1.0);
  float hw = p_width * 0.5 * (0.7 + 0.5 * t);
  float rd = hw * 0.55;
  vec2 dd = vec2(abs(q.y) - (hw - rd), max(p_hub * 0.5 - q.x, q.x - p_radius) + rd);
  float dB = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - rd;
  float dH = r - p_hub;

  // The smear trails behind each blade: a soft wedge on glowing styles, a solid thin wedge on flat ones.
  float soft = smoothstep(0.1, 0.5, EDGE);
  float trailing = max(-rel * p_dir, 0.0);
  float reach = p_smear * cell * 0.36;
  float shell = smoothstep(p_hub * 0.8, p_hub * 1.5, r) * (1.0 - smoothstep(p_radius * 0.88, p_radius * 1.0, r));
  float aSoft = 0.32 * pow(clamp(1.0 - trailing / max(reach, 1e-4), 0.0, 1.0), 1.6) * shell * step(0.01, p_smear);
  float dS = max((trailing - reach * 0.5) * r, max(p_hub * 0.8 - r, r - p_radius * 0.97));
  float aFlat = fill(dS) * step(0.02, p_smear) * step(0.0, -rel * p_dir);
  float smearA = mix(aFlat, aSoft, soft);

  float side = clamp(q.y * p_dir / max(hw, 1e-3), -1.0, 1.0);
  vec3 bladeC = mix(c2, c0, smoothstep(0.1, 0.9, t));
  bladeC = mix(bladeC, c1, 0.85 * smoothstep(0.35, 1.0, side));
  vec3 hubC = mix(c0, c2, smoothstep(p_hub * 0.4, p_hub, r));

  vec4 col = vec4(c2, smearA);
  col = carouselOver(vec4(mix(bladeC, c1, 0.35 * EDGE * (1.0 - smoothstep(0.0, 0.05, dB))), max(fill(dB), EDGE * 0.6 * halo(max(dB, 0.0), 0.06))), col);
  col = carouselOver(vec4(hubC, fill(dH)), col);
  return vec4(inked(col.rgb, min(dB, dH)), col.a);
}`,
});

export const carouselWalls = defineShape({
  name: 'carousel-walls',
  about:
    'A room seen from above as a ring of straight walls that turns about its centre: c0 outer face, c2 inner face, ' +
    'c1 lit windows on the inside. Tilt squashes it, dx and dy slide it. radius is the corner distance as a ' +
    'fraction of the quad half-size.',
  params: {
    /** Distance of the wall corners from the centre, as a fraction of the quad half-size. */
    radius: 0.8,
    /** Number of walls. Rounded to a whole number. */
    walls: 4,
    /** Thickness of a wall, as a fraction of the quad half-size. */
    thick: 0.06,
    /** Share of each wall left open at its ends, 0..0.6. */
    gap: 0.12,
    /** Vertical squash: 1 is straight top-down, lower tips the room away from the viewer. */
    squash: 1,
    /** Turns per layer period, read from U. Whole numbers keep a loop seamless. */
    spin: 1,
    /** Extra turn offset, in turns. */
    turn: 0,
    /** Constant per-play angle, in turns. */
    phase: 0,
    /** Slide of the whole room along x and y, as fractions of the quad half-size. */
    dx: 0,
    dy: 0,
    /** Lit windows on each wall. Rounded; 0 for none. */
    marks: 2,
  },
  glsl: `
vec4 carouselOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float carouselBox(vec2 dd) {
  return length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
}
vec4 shape(vec2 uv) {
  const float TWO_PI = 6.2831853;
  float n = max(3.0, floor(p_walls + 0.5));
  float cell = TWO_PI / n;
  vec2 w = vec2(uv.x - p_dx, (uv.y - p_dy) / max(p_squash, 0.2));
  float r = length(w);
  float a = atan(w.y, w.x) - TWO_PI * (p_spin * U + p_turn + p_phase);
  float rel = mod(a + 0.5 * cell, cell) - 0.5 * cell;
  vec2 q = r * vec2(cos(rel), sin(rel));

  float apothem = p_radius * cos(0.5 * cell);
  float hl = apothem * tan(0.5 * cell) * (1.0 - clamp(p_gap, 0.0, 0.6));
  float th = p_thick * 0.5;
  float dW = carouselBox(vec2(abs(q.x - apothem) - th, abs(q.y) - hl));

  // Lit windows on the inside face, evenly along each wall.
  float m = floor(p_marks + 0.5);
  float slot = 2.0 * hl / max(m, 1.0);
  float idx = clamp(floor((q.y + hl) / slot), 0.0, max(m, 1.0) - 1.0);
  float cy = -hl + (idx + 0.5) * slot;
  float depth = th * 1.5;
  float dM = carouselBox(vec2(abs(q.x - (apothem - th - depth)) - depth, abs(q.y - cy) - slot * 0.3));
  dM = mix(1.0, dM, step(0.5, m));

  vec3 faceC = mix(c2, c0, smoothstep(-0.004, 0.004, q.x - apothem));
  // On glowing styles the thin walls get a halo, so they read as lit lines and not as faint hairlines.
  float aW = max(fill(dW), EDGE * 0.7 * halo(max(dW, 0.0), th * 2.2 + 0.015));
  float aM = max(fill(dM), EDGE * 0.8 * halo(max(dM, 0.0), 0.03));
  vec4 col = vec4(faceC, aW);
  col = carouselOver(vec4(c1, aM), col);
  // The ink outline is a fixed share of the quad: keep it a sliver of a thin wall, not the whole wall.
  float inkD = min(dW, dM) * max(1.0, 0.06 / max(th, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});
