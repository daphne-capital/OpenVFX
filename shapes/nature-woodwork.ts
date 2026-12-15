// Shapes for nature.woodwork: a spinning circular saw blade, seen flat on.
import { defineShape } from '../core/define.ts';

/**
 * A saw blade: a toothed disc with an arbor hole, a ring of light on its face and two cut-out slots, so its turning
 * reads. c0 is the steel body, c1 the tooth rim, c2 the ring on the face and round the hole. radius, depth and hole
 * are shares of the quad's half-size; turn is the angle in whole turns.
 */
export const sawBlade = defineShape({
  name: 'saw-blade',
  about: 'A circular saw blade: c0 the tooth rim, c1 the body, c2 the ring on its face. turn is the angle in turns, teeth the tooth count.',
  params: { radius: 0.74, teeth: 20, depth: 0.1, hole: 0.12, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float len = length(uv);
  float a = atan(uv.y, uv.x) / 6.2831853 - p_turn;
  float n = max(floor(p_teeth + 0.5), 6.0);
  float t = fract(a * n);
  // A saw tooth: the edge climbs slowly and drops at once.
  float edge = p_radius - p_depth * 0.35 + p_depth * (1.0 - t) * smoothstep(0.0, 0.08, t);
  float d = len - edge;
  // Two slots through the body.
  float s2 = abs(fract(a * 2.0) - 0.5);
  float slot = max(abs(len - p_radius * 0.6) - p_radius * 0.1, s2 * 3.1416 * len - p_radius * 0.16);
  float dh = len - p_hole;
  float cover = fill(d) * fill(-dh) * (1.0 - fillw(slot, 0.3));
  float rim = step(p_radius * 0.88, len);
  float ringFace = stroke(len - p_radius * 0.78, 0.014 + 0.5 * PIXEL);
  float ringHole = stroke(dh - 0.025, 0.02 + 0.5 * PIXEL);
  vec3 rgb = mix(c0, c1, rim);
  rgb = mix(rgb, c2, max(ringFace, ringHole));
  return vec4(inked(rgb, d), cover);
}`,
});
