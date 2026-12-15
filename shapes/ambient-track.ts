// Track shapes: the wheel a tank's track runs over.
import { defineShape } from '../core/define.ts';

/**
 * A road wheel or drive sprocket seen from the side: a disc with a hub, a hole for each tooth and, when
 * teeth is over 1 and tooth over 0, teeth round its edge. `turn` is how far it has turned, counted in teeth, so a
 * track that moves one link pitch for each tooth keeps the teeth between its links. radius is a share of the quad's
 * half-size; the teeth reach radius x (1 + tooth).
 */
export const trackWheel = defineShape({
  name: 'track-wheel',
  about: 'A wheel seen from the side with a hub, a hole for each tooth and optional teeth; turn counts how many teeth it has turned.',
  params: { radius: 0.7, teeth: 10, tooth: 0.11, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float cell = 6.2831853 / max(p_teeth, 1.0);
  float b = atan(uv.y, uv.x) - p_turn * cell;
  float g = abs(fract(b / cell + 0.5) - 0.5) * 2.0;
  float edge = p_radius * (1.0 + p_tooth * (1.0 - smoothstep(0.3, 0.8, g)));
  float d = (r - edge) * 0.7;
  // One hole between each pair of teeth, so a whole number of teeth turned leaves the wheel looking the same.
  float cellH = cell;
  float ang = floor(b / cellH + 0.5) * cellH;
  vec2 hc = 0.55 * p_radius * vec2(cos(ang + p_turn * cell), sin(ang + p_turn * cell));
  float dHole = (length(uv - hc) - 0.19 * p_radius) * 0.7;
  float dHub = (r - 0.26 * p_radius) * 0.7;
  vec3 col = c0;
  col = mix(col, c2, smoothstep(-0.02, 0.0, r - 0.86 * p_radius) * 0.8);
  col = mix(col, c0 * 0.3, fill(dHole));
  col = mix(col, c1, fill(dHub));
  return vec4(inked(col, d), fill(d));
}`,
});
