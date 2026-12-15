// Shapes for the frontier street: a rolling tangle of dry brush and a hitching rail.
import { defineShape } from '../core/define.ts';

/**
 * A dry bush, a ball of tangled twigs. Three nets of strands turn against each other as `roll` grows, so the ball
 * seems to turn in depth as well as in the plane. c0 the twigs, c1 the shaded mass between them, c2 the pale tips
 * where the twigs catch the light. radius is a share of the quad's half-size; leave room round it for the bristles.
 */
export const tumbleBush = defineShape({
  name: 'tumble-bush',
  about:
    'A ball of tangled dry twigs: c0 twigs, c1 the shaded mass between them, c2 pale twig tips. roll turns the tangle ' +
    'in depth (radians); fray ragges the outline; thick sets the twig weight; seed picks the tangle.',
  params: { radius: 0.74, roll: 0, fray: 1, thick: 1, seed: 0.3 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 1e-4);
  // A ragged outline: coarse lumps and a finer bristle, round the ball. The noise walks along the circle through
  // its angle, so it has no seam.
  float ang = atan(uv.y, uv.x);
  vec2 ring = vec2(cos(ang), sin(ang));
  float lump = vnoise(ring * 1.7 + p_seed * 11.0) - 0.5;
  float bristle = vnoise(ring * 5.5 + p_seed * 5.0 + p_roll * 0.3) - 0.5;
  float edgeR = p_radius * (1.0 + p_fray * (0.15 * lump + 0.1 * bristle));
  float dOut = r - edgeR;
  float rel = r / max(edgeR, 0.01);
  // Strands: a twig lies where a noise field crosses its middle value. Four fields turn at different rates, so
  // the lines cross and loop like a tangle of twigs, and the gaps between them stay open.
  vec2 qa = rot2(p_roll * 0.8 + p_seed * 6.0) * uv;
  vec2 qb = rot2(-p_roll * 1.3 + 2.0) * uv;
  vec2 qc = rot2(p_roll * 0.5 + 4.0) * uv;
  vec2 qd = rot2(-p_roll * 0.7 + 1.0) * uv;
  float w = 0.022 * p_thick;
  float da = abs(vnoise(qa * 4.2 + vec2(p_roll * 0.35, p_seed * 9.0)) - 0.5) * 0.42 - w;
  float db = abs(vnoise(qb * 5.6 + vec2(3.7, p_roll * -0.5)) - 0.5) * 0.36 - w * 0.9;
  float dc = abs(vnoise(qc * 3.1 + 8.0) - 0.5) * 0.5 - w * 1.1;
  float dd = abs(vnoise(qd * 7.3 + 2.0) - 0.5) * 0.3 - w * 0.8;
  float inside = fill(dOut);
  float twigA = fillw(da, 0.2) * inside;
  float twigB = fillw(db, 0.2) * inside;
  float twigC = fillw(dc, 0.2) * inside;
  float twigD = fillw(dd, 0.2) * inside;
  float twigs = max(max(twigA, twigB), max(twigC, twigD));
  // The shaded mass: a small dark heart where the twigs are thickest, broken by holes.
  float hole = vnoise(qa * 2.4 + 5.0);
  float mass = inside * step(0.5, hole + 0.55 - rel * 1.1);
  vec3 col = mix(c1, c0, 0.35);
  float a = mass * (EDGE > 0.2 ? 0.55 : 1.0);
  col = mix(col, c0, twigs);
  a = max(a, twigs);
  // Pale tips where the strands catch the light, on the upper right of the ball.
  float lit = smoothstep(0.0, 0.8, dot(dir, vec2(0.7071, 0.7071))) * smoothstep(0.35, 0.95, rel);
  col = mix(col, c2, lit * twigs);
  return vec4(inked(col, dOut), a);
}`,
});

/**
 * A hitching rail: two posts and a rail between them, seen from the side, standing on the bottom edge of a quad
 * that is twice as wide as it is tall. The shape works in round coordinates (the quad's height is 2), so it keeps
 * its proportions. c0 the wood, c1 the lit edge of the posts and the top of the rail.
 */
export const hitchingRail = defineShape({
  name: 'hitching-rail',
  about:
    'Two wooden posts and a rail, standing on the bottom of a quad twice as wide as it is tall: c0 wood, c1 the lit ' +
    'edge. gap is how far each post stands from the middle (a share of the quad height); rail is how high the rail is.',
  params: { gap: 1.2, rail: 0.35, wide: 0.15 },
  glsl: `float railBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float corner = p_wide * 0.45;
  vec2 pa = q - vec2(-p_gap, -0.04);
  vec2 pb = q - vec2(p_gap, -0.04);
  vec2 hb = vec2(p_wide - corner, 0.94 - corner);
  float dA = railBox(pa, hb) - corner;
  float dB = railBox(pb, hb) - corner;
  float dPost = min(dA, dB);
  vec2 rb = vec2(p_gap + p_wide * 0.8, 0.07);
  float dRail = railBox(q - vec2(0.0, p_rail), rb) - 0.02;
  float d = min(dPost, dRail);
  // The lit side of each post (a narrow strip on its left face) and the top of the rail.
  float litPost = step(min(abs(pa.x + p_wide * 0.55), abs(pb.x + p_wide * 0.55)), p_wide * 0.4) * step(dPost, 0.0);
  float litTop = step(railBox(q - vec2(0.0, p_rail + 0.06), vec2(rb.x, 0.03)), 0.0) * step(dRail, 0.0);
  vec3 col = mix(c0, c1, max(litPost, litTop));
  return vec4(inked(col, d), fill(d));
}`,
});
