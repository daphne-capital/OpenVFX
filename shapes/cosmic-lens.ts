// Gravitational lensing of one distant galaxy by a dense one in front of it. The picture is built the way the real
// light is bent: every point of the quad is traced back through a point-mass lens to the place it came from, and is lit
// if the distant galaxy (an ellipse) is there. A far source gives one faint image, a near one two arcs, a source
// exactly behind the lens a complete ring. Nothing is faked: the arcs, the ring and the break up all follow from the
// source's position.
import { defineShape } from '../core/define.ts';

export const lensedGalaxy = defineShape({
  name: 'lensed-galaxy',
  about:
    'The lensed images of a distant elliptical galaxy. c0 the body of the light, c1 its hot centre, c2 its outer fringe. ' +
    '`radius` is the Einstein ring as a fraction of the quad half-size; sx and sy place the source in units of that radius ' +
    '(0, 0 is exactly behind the lens, which makes a full ring); `size` is the source half-width in the same units.',
  params: {
    /** Einstein radius, as a fraction of the quad half-size. */
    radius: 0.42,
    /** Position of the source behind the lens, in Einstein radii. */
    sx: 0,
    sy: 0,
    /** Half-width of the source galaxy, in Einstein radii. Drives the thickness of the ring. */
    size: 0.2,
    /** How stretched the source galaxy is along its long axis, 1 round. */
    stretch: 1.6,
    /** Turn of the source's long axis, in radians. */
    turn: 0,
    /** How hot the light is, 0..1: pushes the bright colour outward from the centre of each image. */
    heat: 0.5,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float E = max(p_radius, 0.05);
  vec2 th = uv / E;                              // the image-plane position, in Einstein radii
  float r2 = max(dot(th, th), 0.0009);
  vec2 beta = th - th / r2;                      // where that light started: the lens equation of a point mass
  vec2 d = beta - vec2(p_sx, p_sy);
  float cs = cos(p_turn), sn = sin(p_turn);
  vec2 q = vec2(cs * d.x + sn * d.y, -sn * d.x + cs * d.y);
  q.x /= max(p_stretch, 1.0);                    // the source is longer along its own axis
  float S = max(p_size, 0.004);
  float ds = length(q) - S;                      // distance to the edge of the source, in the source plane
  // Back in the image plane an arc is stretched along its length and squeezed across it: its edge is only half as far
  // from the middle line as the source plane says, once the image sits at the ring.
  float dist = ds * E * 0.75;
  float body = fillw(dist, 0.3);
  float t = clamp((ds + S) / (2.0 * S) * mix(1.15, 0.55, clamp(p_heat, 0.0, 1.0)), 0.0, 1.0);
  vec3 col = mix(mix(c1, c0, smoothstep(0.0, 0.4, t)), c2, smoothstep(0.45, 0.8, t));
  float glowRim = EDGE * 0.45 * halo(max(dist, 0.0), 0.07 + 0.1 * p_heat);
  return vec4(inked(col, dist * 2.5), max(body, glowRim));
}`,
});
