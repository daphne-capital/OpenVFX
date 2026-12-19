import { defineShape } from '../core/define.ts';

/** All passes use the same cloth coordinates so a wet fibre stays on its fold. */
export const hemDye = defineShape({
  name: 'hem-dye',
  about: 'A folded cloth edge, with a running stitch and dye wicking along the warp.',
  params: { band: 0, phase: 1, pleats: 4, drape: 0.1, reach: 0.4, fray: 0.2, stitches: 18, soak: 0.5, opening: 1 },
  glsl: `vec4 shape(vec2 coord) {
  vec2 uv = coord * 1.1 / max(0.001, p_opening);
  if (p_opening < 0.005 || abs(uv.x) > 1.0 || abs(uv.y) > 1.0) return vec4(c0, 0.0);
  float x = uv.x / (0.83 - 0.105 * uv.y);
  float a = (x + 1.0) * 3.14159 * p_pleats + p_phase + 0.33 * sin(5.0 * x + uv.y);
  float ridge = cos(a) * 0.7 + sin(2.0 * a + 0.85) * 0.3;
  float scallop = 0.51 * ridge * min(1.0, 4.0 / p_pleats);
  float hem = -0.73 + p_drape * (scallop + 0.47 * sin(3.9 * x + p_phase));
  float y = uv.y - hem;
  float side = abs(x) - 1.0 + 0.012 * sin(a + uv.y * 3.0);
  float top = uv.y - 0.73 - 0.027 * ridge;
  float edge = max(side, max(top, -y));
  float shade = 0.79 + 0.2 * ridge;
  float thread = x * 58.0 + 0.32 * sin(a);
  float weave = cos(thread * 3.14159) * cos(y * 155.0);
  float grain = vnoise(vec2(thread, 4.0 * y + p_phase));
  float yarn = shade * (0.965 + 0.045 * weave + 0.09 * (grain - 0.5));
  if (p_band < 0.5) {
    vec3 cloth = mix(c0, c1, 0.18 - 0.15 * ridge);
    cloth = mix(cloth, c2, 0.08 + 0.07 * ridge);
    return vec4(inked(cloth * yarn, edge * 1.7), fillw(edge, 0.24));
  }
  if (p_band > 3.5) {
    float binding = max(edge, y - 0.18);
    float turn = smoothstep(0.14, 0.18, y);
    vec3 fabric = mix(c0, c1, 0.24 + 0.13 * ridge - 0.1 * turn);
    return vec4(inked(fabric * yarn * (1.0 - 0.3 * turn), edge * 1.7), fillw(binding, 0.12));
  }
  if (p_band > 2.5) {
    float stitch = abs(fract((x + 1.0) * p_stitches * 0.5 + 0.5) - 0.5);
    float dash = max(abs(y - 0.135) - max(0.017, PIXEL * 0.55), (stitch - 0.33) * 2.0 / p_stitches);
    float welt = abs(y - 0.044) - 0.019;
    float line = max(side + 0.02, min(welt, dash - 0.009));
    vec3 seam = mix(c2 * 0.55, c1, fillw(dash, 0.04));
    return vec4(mix(c0, seam, step(0.08, y)) * shade, fillw(line, 0.045));
  }
  // Broad wet lobes feed finer strands. The fibres do not scroll as the front advances.
  float tide = vnoise(vec2(x * 6.5 + p_phase, p_phase));
  float tuft = vnoise(vec2(thread * 0.34, p_phase));
  float wick = (tide - 0.48) * 1.65 + (tuft - 0.5) * 0.85 + (grain - 0.45) * 0.67;
  float front = p_reach * (1.0 + p_fray * wick - 0.54 * (hem + 0.73));
  float height = y / max(front, 0.001);
  if (p_band < 1.5) {
    float d = max(edge, y - front);
    vec3 dye = mix(c0, c1, smoothstep(0.51, 0.96, height));
    return vec4(inked(dye * yarn, edge * 1.7), fillw(d, 0.38));
  }
  float depth = front * p_soak * (0.92 + 0.18 * tuft);
  float pool = max(edge, y - depth);
  vec3 pigment = mix(c0, c1, smoothstep(0.22, 1.04, y / max(depth, 0.001)));
  return vec4(inked(pigment * yarn, edge * 1.7), fillw(pool, 0.26));
}`,
});
