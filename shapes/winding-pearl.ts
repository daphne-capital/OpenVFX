import { defineShape } from '../core/index.ts';

// A pearl of light with a coloured rim, a small hot centre and a four-point diffraction glint.
export const windingPearl = defineShape({
  name: 'winding-pearl',
  about: 'A rimmed point of light with a short star glint as it catches.',
  params: { glint: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rim = r - (EDGE > 0.2 ? 0.4 : 0.55);
  float face = fillw(rim, 0.33);
  float centre = fillw(r - (EDGE > 0.2 ? 0.205 : 0.29), 0.15);
  vec2 q = abs(uv);
  float ray = sqrt(q.x) + sqrt(q.y) - sqrt(0.32 + 0.54 * p_glint);
  float glint = fillw(ray, 0.16);
  vec3 col = mix(inked(c0, rim), c1, centre);
  col = mix(col, c2, glint);
  float haze = EDGE > 0.2 ? 0.65 * halo(max(0.0, rim), 0.52) : 0.0;
  return vec4(mix(c0, col, max(face, glint)), max(max(face, glint), haze));
}`,
});
