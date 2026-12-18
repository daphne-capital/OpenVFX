import { defineShape } from '../core/define.ts';

// All passes share a bowed midrib, so the veins stay on the blade as it rolls.
export const spinningLeaf = defineShape({
  name: 'spinning-leaf',
  about: 'A tapered leaf with a bent stem, toothed margin and branching veins.',
  params: { breadth: 0.45, bow: 0.1, face: 1, pass: 0, ribs: 4 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.x + 0.54) / 1.43;
  float s = clamp(t, 0.0, 1.0);
  float y = uv.y - p_bow * (1.0 - 4.0 * (t - 0.5) * (t - 0.5));
  float flank = abs(y);
  float arch = max(0.0, 4.0 * s * (1.0 - s));
  float teeth = abs(fract(s * 9.0 + 0.12 * sign(y)) - 0.5);
  float span = p_breadth * pow(arch, 0.76) * (1.26 - 0.64 * s) * (0.94 + 0.13 * teeth);
  float blade = max(flank - span, max(-t, t - 1.0));
  float rib = max(flank - mix(0.047, 0.009, s), max(-0.905 - uv.x, uv.x - 0.82));
  float edge = min(blade, rib);
  if (p_pass < 0.5) {
    return vec4(c0, fillw(edge, 0.35));
  }
  if (p_pass < 1.5) {
    float fold = smoothstep(-0.024, 0.024, y * p_face);
    vec3 pigment = mix(c1, c0, 0.10 + 0.86 * fold);
    float edgeLight = smoothstep(0.44, 1.0, flank / max(0.01, span));
    pigment = mix(pigment, c2, 0.56 * edgeLight + 0.34 * s * s);
    return vec4(inked(pigment, edge), fillw(edge, 0.3));
  }
  float v = flank / max(p_breadth, 0.01);
  float branch = (s - 0.23 * v - 0.10 * v * v) * (p_ribs + 1.0) + 0.09 * sign(y);
  float line = abs(fract(branch + 0.5) - 0.5) * 1.43 / (p_ribs + 1.0);
  float veins = max(line - 0.031 * (1.0 - 0.79 * v), max(0.52 - branch, branch - p_ribs - 0.5));
  float detail = min(rib, max(veins, flank - span * 0.83));
  return vec4(mix(c0, c1, smoothstep(0.04, 0.8, v)), fillw(detail, 0.05));
}`,
});
