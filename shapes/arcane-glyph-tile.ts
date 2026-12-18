import { defineShape } from '../core/define.ts';

/** A bevelled enamel square. The symbol is cut into the face, so it turns with the tile. */
export const glyphTile = defineShape({
  name: 'arcane-glyph-tile',
  about: 'A clipped square with a raised rim and one of four fork, eye, bolt and hourglass inscriptions.',
  params: { sigil: 0, weight: 0.085, glint: 0 },
  glsl: `float glyphLine(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 plane) {
  // Leave a transparent margin for filtering when the last few pixels turn.
  vec2 uv = plane * 1.45;
  vec2 q = abs(uv);
  float edge = max(max(q.x, q.y) - 0.88, (q.x + q.y - 1.55) * 0.7071);
  vec2 f = vec2(q.x, uv.y);
  float rune = 1.0;
  if (p_sigil < 0.5) {
    rune = min(glyphLine(uv, vec2(0.0,-0.49), vec2(0.0,0.49)),
               glyphLine(f, vec2(0.0,-0.1), vec2(0.4,0.31)));
  } else if (p_sigil < 1.5) {
    rune = min(glyphLine(q, vec2(0.0,0.46), vec2(0.41,0.0)), length(q) - 0.03);
  } else if (p_sigil < 2.5) {
    vec2 z = uv.y < 0.0 ? -uv : uv;
    rune = min(glyphLine(z, vec2(-0.33,0.0), vec2(0.21,0.47)),
               glyphLine(uv, vec2(-0.33,0.0), vec2(0.33,0.0)));
  } else {
    rune = min(glyphLine(q, vec2(0.0), vec2(0.34,0.44)),
               glyphLine(q, vec2(0.0,0.44), vec2(0.34,0.44)));
  }
  float w = max(p_weight, PIXEL * 0.52);
  float rim = fillw(edge + 0.16, 0.12);
  float shine = clamp(0.5 + 0.48 * (uv.y - uv.x) + p_glint, 0.0, 1.0);
  vec3 bevel = mix(0.48 * c1, mix(c0, c2, 0.65), shine);
  vec3 face = mix(0.74 * c0, c0, 0.5 + 0.5 * uv.y);
  vec3 paint = mix(bevel, face, rim);
  paint = mix(paint, 0.18 * c1, fillw(rune - w - 0.055, 0.08));
  paint = mix(paint, c2, fillw(rune - w, 0.09));
  return vec4(inked(paint, edge), fillw(edge, 0.18));
}`,
});
