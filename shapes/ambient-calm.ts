// A circle that fills with colour from the bottom, like a cup being filled, for the breathing ring of the calm effect.
import { defineShape } from '../core/define.ts';

export const breathFill = defineShape({
  name: 'breath-fill',
  about:
    'A disc filled with colour up to a level, with a slow wave on the surface: c0 deep down, c1 at the surface. radius is a ' +
    'fraction of the quad half-size; level 0 is empty, 1 full; wave is the height of the swell as a fraction of the quad; ' +
    'turns is how many swells pass in one layer period (rounded, so a loop closes); tint is how solid the fill is.',
  params: { radius: 0.7, level: 0, wave: 0.03, turns: 12, tint: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - p_radius;
  float swell = p_wave * sin(uv.x * 7.0 / max(p_radius, 0.05) + 6.2831853 * floor(p_turns + 0.5) * U);
  float surf = mix(-p_radius, p_radius, clamp(p_level, 0.0, 1.0)) + swell;
  float db = uv.y - surf;
  float edge = max(d, db);
  float depth = clamp((surf - uv.y) / max(p_radius * 1.2, 1e-3), 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.45, depth));
  float a = fill(edge) * mix(0.9, 0.45, EDGE) * p_tint * step(0.001, p_level);
  return vec4(inked(col, edge), a);
}`,
});
