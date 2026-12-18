import { defineShape } from '../core/define.ts';

/** Both sides of a snip share the same curled midrib and branching veins. */
export const snippedHerb = defineShape({
  name: 'snipped-herb',
  about: 'One half of a serrated herb leaf with a drying edge that eats into the blade.',
  params: { side: 1, tilt: 0.32, breadth: 0.45, bend: 0.1, loss: 0, natural: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x - p_bend * (y + 0.24) * (y + 0.24);
  float h = (y + 0.66) / 1.56;
  float profile = max(0.0, 4.0 * h * (1.0 - h));
  float rib = y - abs(x) * (0.62 + 0.53 * h) + 0.055 * x;
  float ridge = abs(fract(rib * 3.6 + 0.5) - 0.5);
  float span = p_breadth * pow(profile, 0.78) * (1.2 - 0.54 * h) * (1.0 - 0.17 * ridge);
  float leaf = max(abs(x) - span, max(-0.66 - y, y - 0.9));
  float stem = max(abs(x) - 0.044, abs(y + 0.69) - 0.245);
  float edge = min(leaf, stem);
  float cut = p_side * (y + 0.09 - p_tilt * uv.x);
  float grain = vnoise(uv * 7.0 + PLAY * 8.0) - 0.5;
  float front = cut - p_loss * (1.13 + 0.68 * grain);
  float d = max(edge, -front);
  vec3 shade = mix(c1, c0 * 0.44, p_natural * 0.78);
  vec3 fresh = mix(c2, c0, p_natural * 0.25);
  vec3 face = mix(shade, c0, 0.13 + 0.6 * smoothstep(-0.015, 0.015, x) + 0.16 * h);
  float veins = max(fillw(abs(x) - 0.031, 0.04), fillw(ridge / 3.6 - 0.021, 0.04) * smoothstep(0.0, 0.11, -edge));
  float openCut = smoothstep(-0.11, 0.0, p_loss);
  float lip = fillw(front - 0.085, 0.08) * openCut;
  face = mix(face, fresh, max(lip, veins * 0.92));
  return vec4(inked(face, mix(edge, d, openCut) * 1.38), fillw(d, 0.32));
}`,
});
