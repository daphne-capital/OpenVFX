import { defineShape } from '../core/define.ts';

/** Two passes use the same play seed so the lip follows the exposed primer exactly. */
export const enamelScrape = defineShape({
  name: 'enamel-scrape',
  about: 'An enamel swatch with a torn, striated gouge cut across it.',
  params: { pass: 0, cut: 0, breadth: 0.2, tooth: 1, depth: 0.23, edge: 0.025, wipe: 0, bands: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(12.0 * PLAY, 5.0 * PLAY);
  float fibre = vnoise(q * vec2(5.0, 86.0));
  float grit = vnoise(q * vec2(21.0, 36.0));
  float clump = vnoise(q * vec2(7.0, 9.0));
  float grain = (grit - 0.5) * 0.09 + (fibre - 0.5) * 0.048;
  float x = uv.x - 0.18 * uv.y;
  float y = uv.y + 0.055 * x * x - 0.035 * x;
  float side = abs(x) - 0.79 + 0.12 * abs(y) + (fibre - 0.5) * 0.2;
  float body = max(side, abs(y) - 0.49 + x*x * 0.13 + 0.1 * (clump - 0.5)) + grain * 0.53;
  body = max(body, p_wipe - x + 0.18 * (clump - 0.5) + grain);
  float wear = (clump - 0.5) * 0.17 + grain;
  float ridge = y + 0.03 * sin(5.0 * x + PLAY * 6.0) - 0.09 * x;
  float scar = abs(ridge) - p_breadth * (1.0 - 1.35 * x*x) + wear * p_tooth;
  float cut = max(abs(x + 0.025) - 0.636 + (fibre - 0.5) * 0.22, scar);
  float score = max(abs(ridge + p_breadth * 1.28) - 0.018 + grain * 0.35, abs(x - 0.1) - 0.5);
  cut = min(cut, score);
  cut = max(cut, x - p_cut + (fibre - 0.5) * 0.23 + grain);
  if (p_pass < 0.5) {
    float sheen = 0.055 + 0.055 * uv.y + 0.025 * fibre;
    vec3 pigment = mix(c0, c1, sheen);
    float peak = max(0.001, max(pigment.r, max(pigment.g, pigment.b)));
    vec3 paint = pigment * mix(vec3(1.0), pigment / peak, 0.65) * (0.83 + 0.15 * clump + 0.12 * fibre + 0.18 * y);
    // Strands of the two edge colours pull into the body along the brush grain.
    float stripe = y + grain + (fibre - 0.5) * 0.1 + 0.04 * sin(x * 4.0);
    paint = mix(paint, c1, p_bands * smoothstep(0.19, 0.29, -stripe));
    paint = mix(paint, c2, p_bands * smoothstep(0.22, 0.32, stripe));
    float lip = fillw(abs(body + 0.047) - 0.015, 0.04) * smoothstep(-0.2, 0.4, y);
    paint = mix(paint, c2, lip * 0.65);
    return vec4(inked(paint, body * 2.0), fillw(body, 0.16));
  }
  float bevel = max(cut - p_edge, body + 0.012);
  float brushed = 0.7 + 0.42 * fibre + 0.14 * grit;
  vec3 base = mix(c0, c1, 0.22 + 0.24 * clump) * brushed * p_depth;
  float glint = smoothstep(-0.18, 0.08, p_cut - x) * (1.0 - smoothstep(0.08, 0.31, p_cut - x));
  vec3 rim = mix(c1, c2, clamp(0.42 - 1.8 * ridge + 0.28 * grit + glint, 0.0, 1.0));
  vec3 exposed = mix(rim, base, fillw(cut, 0.045));
  return vec4(exposed, fillw(bevel, 0.065));
}`,
});
