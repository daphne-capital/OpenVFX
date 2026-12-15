// A spinning saw disc seen from the side, for a robot's grinding weapon.
import { defineShape } from '../core/define.ts';

/**
 * A toothed disc turned by `angle` (radians): a body of c0 with a bright rim of c1, a hub of c2 and cut-out holes
 * round it. `teeth` slanted teeth stand on the rim, `depth` (0..1) how deep they cut. `blur` (0..1) smears the
 * spin into a ring as it gets fast: the teeth fill in and the holes close up. `radius` is a share of the quad's
 * half-size.
 */
export const sawDisc = defineShape({
  name: 'saw-disc',
  about: 'A toothed steel disc with a bright rim, a hub and cut-out holes, turned by angle; blur smears a fast spin.',
  params: { radius: 0.8, teeth: 10, depth: 0.22, holes: 5, angle: 0, blur: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x) + p_angle;
  // Slanted teeth: a ramp round the rim that drops sharply at each tooth.
  float saw = fract(a / 6.2831853 * p_teeth);
  float rim = p_radius * (1.0 - p_depth * mix(saw, 0.5, p_blur));
  float d = r - rim;
  // Holes: fold the angle into one sector of the disc, so every hole is the same one.
  float sector = 6.2831853 / max(p_holes, 1.0);
  float fa = mod(a + 0.5 * sector, sector) - 0.5 * sector;
  vec2 q = vec2(cos(fa), sin(fa)) * r - vec2(0.58 * p_radius, 0.0);
  float hole = length(q) - 0.13 * p_radius;
  float dh = max(d, -hole * (1.0 - p_blur));
  float hub = r - 0.2 * p_radius;
  vec3 rgb = mix(c0, c1, smoothstep(-0.1 * p_radius, 0.0, d));
  rgb = mix(rgb, c2, 1.0 - smoothstep(-0.02, 0.02, hub));
  // A thin ring on the body gives the face some depth.
  rgb = mix(rgb, c1, 0.45 * (1.0 - smoothstep(0.0, 0.02, abs(r - 0.36 * p_radius))) * (1.0 - p_blur));
  return vec4(inked(rgb, dh), fill(dh));
}`,
});
