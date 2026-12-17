import { defineShape } from '../core/define.ts';

export const coolingLeaf = defineShape({
  name: 'cooling-leaf',
  about: 'Folded blade with a curved midrib and a front of colour loss travelling in from the tip.',
  params: { breadth: 0.43, arch: 0.14, order: 0, wave: 0, stalk: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.x + 0.92) / 1.84;
  float bow = 4.0 * t * (1.0 - t);
  float y = uv.y - p_arch * bow;
  float w = p_breadth * bow * (1.15 - 0.45 * t);
  float d = max(abs(y) - w, abs(uv.x) - 0.92);
  float fold = smoothstep(-0.02, 0.02, y);
  float rim = smoothstep(0.48, 1.0, abs(y) / max(0.01, w));
  vec3 leaf = mix(c1, c0, 0.12 + 0.7 * fold);
  leaf = mix(leaf, c2, 0.44 * t + 0.31 * rim);
  float rib = stroke(y, 0.063 * (1.0 - 0.78 * t));
  float vein = abs(fract(5.0 * t - 1.4 * abs(y)) - 0.5);
  float veins = (1.0 - rim) * (1.0 - smoothstep(0.0, 0.18, vein));
  leaf = mix(leaf, c2, max(rib, 0.37 * veins));
  float arrival = p_order + 0.28 * (1.0 - t) + 0.1 * abs(y);
  if (p_stalk > 0.5) {
    d = max(abs(y) - max(0.059 - 0.026 * t, 0.59 * PIXEL), abs(uv.x) - 0.92);
    leaf = mix(c1, c0, 0.45);
    arrival = 0.72 * (1.0 - t);
  }
  float cold = smoothstep(arrival - 0.07, arrival + 0.1, p_wave);
  float grey = 0.2126 * leaf.r + 0.7152 * leaf.g + 0.0722 * leaf.b;
  float relief = p_stalk > 0.5 ? 0.62 : 0.42 + 0.53 * fold + 0.35 * rib + 0.11 * rim + 0.17 * veins;
  vec3 shade = mix(leaf, vec3(grey) * relief, cold * (1.0 - p_tint));
  return vec4(inked(shade, d), fillw(d, 0.28));
}`,
});
