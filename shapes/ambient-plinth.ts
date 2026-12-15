// A turntable top for a product shot: a faint face, a bright rim and a ring of tick marks that turns, so the eye
// reads the rotation. Widths are fractions of the quad's half-size. `turn` whole turns over the layer's life.
import { defineShape } from '../core/define.ts';

export const plinth = defineShape({
  name: 'plinth',
  about: 'A turntable top: c0 the rim, c1 the faint face and a ring of tick marks that turns `turn` whole turns over the layer.',
  params: { radius: 0.9, ticks: 24, turn: 1, rim: 1, face: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x) - 6.2831853 * p_turn * U;
  float soft = step(0.2, EDGE);
  float w = max(0.012 * p_rim, 0.75 * PIXEL);
  float rimD = abs(r - p_radius) - w;
  float cellPos = ang / 6.2831853 * p_ticks;
  float cell = fract(cellPos);
  float even = mod(floor(cellPos), 2.0);
  float tw = max(0.016, 0.75 * PIXEL);
  float arc = abs(cell - 0.5) * 6.2831853 / p_ticks * r;
  float tickD = max(arc - tw, max(r - p_radius * 0.9, p_radius * mix(0.7, 0.78, even) - r));
  float aRim = stroke(rimD, w);
  float aTick = fill(tickD);
  float aFace = soft * p_face * 0.3 * smoothstep(0.0, 0.6, 1.0 - r / p_radius) * step(r, p_radius);
  float a = max(max(aRim, aTick), aFace);
  vec3 col = aRim >= max(aTick, aFace) ? c0 : c1;
  return vec4(col, a);
}`,
});
