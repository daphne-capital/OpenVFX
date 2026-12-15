// The blades of a camera lens: a ring of thin overlapping leaves round a many-sided hole.
import { defineShape } from '../core/define.ts';

/**
 * The leaves of a lens diaphragm. `radius` is the outside of the ring of blades and `hole` the corner-to-corner radius
 * of the many-sided opening in the middle, both as fractions of the quad's half-size; `blades` is how many leaves, so
 * how many sides the opening has. `rot` turns the ring, and `twist` bends the seams between the leaves into spirals
 * (0 leaves them straight out from the corners of the opening). c0 is the leaves, c1 their lighter shade, c2 the
 * bright rim of the opening. With `hole` 0 the leaves meet in a closed disc.
 */
export const aperture = defineShape({
  name: 'tech-aperture',
  about: 'A ring of overlapping lens blades round a many-sided hole. c0 the blades, c1 a lighter shade of some, c2 the rim of the hole.',
  params: { radius: 0.85, hole: 0.4, blades: 8, rot: 0, twist: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float n = max(floor(p_blades + 0.5), 3.0);
  float sec = 6.2831853 / n;
  float a = atan(uv.y, uv.x) - p_rot;
  float hole = max(p_hole, 0.0);
  float ang = mod(a + sec * 0.5, sec) - sec * 0.5;
  float dHole = r * cos(ang) - hole * cos(sec * 0.5);
  float dOut = r - p_radius;
  float d = max(-dHole, dOut);
  float sp = a - p_twist * max(0.0, r - hole);
  float t = sp + sec * 0.5;
  float cell = floor(t / sec);
  float sa = t - cell * sec - sec * 0.5;
  float dSeam = (sec * 0.5 - abs(sa)) * max(r, 0.08);
  float shade = hash21(vec2(mod(cell, n), n)) * 0.55;
  vec3 rgb = mix(c0, c1, shade);
  float seam = stroke(dSeam, 0.007 + PIXEL * 0.5);
  rgb = mix(rgb, rgb * 0.5, seam);
  float rim = stroke(dHole, 0.022 + PIXEL * 0.5);
  rgb = mix(rgb, c2, rim * step(1e-3, hole));
  return vec4(inked(rgb, d), fill(d));
}`,
});
