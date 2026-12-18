import { defineShape } from '../core/index.ts';

export const crystalPetals = defineShape({
  name: 'crystal-petals',
  about: 'A rosette of cut stones with beveled shoulders, mirrored facets and a raised central jewel.',
  params: { petals: 6, breadth: 0.88, turn: 0, gleam: 0, heart: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    float sector = 6.2831853 / p_petals;
    float theta = atan(uv.y, uv.x + 0.000001) - p_turn;
    float index = floor(theta / sector + 0.5);
    float local = theta - index * sector;
    float r = length(uv);
    float x = r * cos(local);
    float y = r * sin(local);
    float span = tan(sector * 0.5) * p_breadth;
    float side = abs(y) / span;
    // The sides meet at a narrow root, two corners and a pointed outer crown.
    float edge = max(max(side - x, side - (0.31 + x * 0.18)), side - (0.9 - x) * 1.65);
    float d = edge * span * 0.77;
    float tint = 0.5 + 0.5 * cos(2.0943951 * index);
    vec3 base = mix(c1, c0, tint);
    vec3 face = mix(base, c2, y > 0.0 ? 0.13 : 0.55);
    if (side > 0.66 * (0.9 - x)) face = y > 0.0 ? c1 : c0;
    if (side < (x - 0.34) * 0.54) face = mix(base, c2, y > 0.0 ? 0.74 : 0.26);
    if (side > (x - 0.17) * 0.85 && x < 0.54) face = mix(c1, base, 0.34);
    float flash = 1.0 - smoothstep(0.0, 0.105, abs(x + y * 0.55 - p_gleam));
    face = mix(face, c2, 0.83 * flash);
    face = mix(face, c2, stroke(y, 0.014) * smoothstep(0.3, 0.72, x));
    float jewel = x - p_heart;
    if (jewel < 0.0) {
      face = mix(c0, c1, 0.5 + 0.45 * sin(index * sector));
      if (x < p_heart * 0.64) face = c2;
    }
    float silhouette = min(jewel, d);
    return vec4(inked(face, silhouette), fillw(silhouette, 0.13));
  }`,
});
