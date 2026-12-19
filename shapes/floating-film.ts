import { defineShape } from '../core/define.ts';

/** A transparent skin with a curved window reflection and a band of light in its lower lip. */
export const floatingFilm = defineShape({
  name: 'floating-film',
  about: 'A bubble whose reflected window and rim spread out as it leaves the focal plane.',
  params: { rim: 0.07, blur: 0.3, tilt: 0, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The surrounding margin lets the defocused rim fade before the edge of the quad.
  vec2 q = rot2(p_tilt) * uv * 1.24;
  float r = length(q);
  vec2 n = q / max(r, 0.001);
  float low = smoothstep(0.26, 1.0, dot(n, vec2(0.42, -0.907)));
  float side = dot(n, vec2(-0.63, 0.777));
  float width = min(0.215, p_rim * (1.0 + 0.78 * low + 0.52 * p_blur));
  float d = abs(r - (0.83 - 0.5 * width)) - 0.5 * width;
  float edge = stroke(r - (0.83 - 0.5 * width), width);
  vec3 skin = mix(c0, c1, smoothstep(-0.55, 0.65, n.x + 0.52 * n.y));
  skin = mix(skin, c2, low * (1.0 - smoothstep(0.63, 0.82, r)) * 0.85);
  float arc = length(vec2((r - 0.554) * 0.94, max(0.927 - side, 0.0) * 0.94)) - 0.086 * p_shine;
  float dotD = length(q - vec2(-0.56, 0.038)) - 0.081 * p_shine;
  float glint = fillw(min(arc, dotD), 0.13);
  float caustic = fillw(abs(r - 0.59) - 0.051 * low + 0.18 * (1.0 - low), 0.14);
  float a = edge;
  if (EDGE > 0.2) {
    float soft = halo(max(d, 0.0), 0.038 + 0.16 * p_blur);
    float veil = fill(r - 0.82) * (0.055 + 0.21 * r * r + 0.14 * low * r);
    a = max(veil, mix(edge, soft * 0.53, p_blur * 0.88));
    glint *= 1.0 - p_blur * 0.55;
  }
  vec3 col = inked(skin, d * 2.8);
  col = mix(col, c1, caustic);
  col = mix(col, c2, glint);
  return vec4(col, max(a, max(glint, caustic)));
}`,
});
