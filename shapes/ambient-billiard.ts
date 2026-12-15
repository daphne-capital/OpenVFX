// A billiard ball seen from above, lit from the upper left. Drawn by ambient.bar-games.
import { defineShape } from '../core/define.ts';

/**
 * A ball that rolls. `phase` is how far it has turned, in radians, about the axis across its direction of travel
 * (turn the quad to point its local +x along the roll). c0 is the ball's colour, c1 the mark inside its number
 * disc, c2 the white of the disc, the highlight and, on a striped ball, the body between the bands.
 */
export const billiardBall = defineShape({
  name: 'billiard-ball',
  about: 'A shaded billiard ball with a number disc and, for a striped ball, a band; roll it with phase. c0 body, c1 mark, c2 white.',
  params: { phase: 0, stripe: 0, spot: 0.5, bloom: 1 },
  // No width to thin: a fading ball shrinks in the flat themes.
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float R = 0.7;
  float r = length(uv);
  float d = r - R;
  vec2 n = uv / R;
  float z = sqrt(max(0.0, 1.0 - dot(n, n)));
  // The point of the ball's own surface that is facing us, turned back by the roll.
  float cs = cos(p_phase);
  float sn = sin(p_phase);
  vec3 o = vec3(n.x * cs - z * sn, n.y, n.x * sn + z * cs);
  float band = abs(o.x * 0.55 + o.y * 0.8 + o.z * 0.25);
  bool striped = p_stripe > 0.0;
  vec3 col = striped ? c2 : c0;
  if (striped && band < p_stripe) col = c0;
  // The number disc, with a small mark in it.
  vec3 sc = o - vec3(-0.35, 0.3, 0.9);
  float sd = length(sc);
  if (p_spot > 0.0) {
    if (sd < p_spot) col = c2;
    if (sd < p_spot * 0.42) col = c1;
  }
  // Light from the upper left: three flat steps where the theme is flat, smooth where it is soft.
  vec3 nrm = vec3(n, z);
  float lam = clamp(dot(nrm, normalize(vec3(-0.45, 0.55, 0.7))), 0.0, 1.0);
  if (EDGE < 0.2) lam = floor(lam * 3.0 + 0.5) / 3.0;
  col *= 0.5 + 0.6 * lam;
  float h = dot(nrm, normalize(vec3(-0.45, 0.55, 1.7)));
  col = mix(col, c2, smoothstep(0.93, EDGE < 0.2 ? 0.94 : 0.985, h) * 0.9);
  float a = max(fill(d), EDGE * 0.3 * p_bloom * halo(max(d, 0.0), 0.15));
  return vec4(inked(col, d), a);
}`,
});
