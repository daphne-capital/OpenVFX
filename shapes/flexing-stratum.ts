import { defineShape } from '../core/define.ts';

// Both passes work in the same bent coordinates. A fracture stays embedded
// in the ice as the crest moves under it, rather than sliding with the light.
export const flexingStratum = defineShape({
  name: 'flexing-stratum',
  about: 'A buckled ice shelf with a cut face, a frosted lip and diagonal pressure seams.',
  params: { phase: 0, waves: 4, bend: 0.4, depth: 0.15, span: 0.9, grain: 1, lip: 0, frost: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float theta = x * p_waves - p_phase;
  float lift = p_bend * (sin(theta) + 0.16 * sin(2.0 * theta - 0.7)) * (1.0 - 0.38 * x * x);
  float y = uv.y - lift;
  float h = p_depth * (1.0 - 0.26 * x * x + 0.10 * cos(x * 8.0 + p_grain));
  float v = y / h;
  float endCut = abs(x + 0.028 * v) - p_span + 0.056 * abs(v - 0.32);
  float d = max(abs(y) - h, endCut);
  float block = x * 3.4 + p_grain + 0.15 * sin(x * 13.0 + p_grain);
  float facet = fract(block - v * 0.22);
  float cut = fract(block + v * 0.12 + 0.33);
  float vein = abs(fract(block + 0.21 * v - 0.13 * abs(v - 0.2)) - 0.5);
  float light = 0.5 - 0.5 * cos(theta + 0.55);
  if (p_lip > 0.5) {
    float tooth = abs(fract(x * 7.3 + p_grain + 0.14 * sin(27.0 * x) - 0.045 * v) - 0.5);
    float shard = max(0.0, 1.0 - 5.6 * tooth) * (0.52 + 0.47 * sin(17.0 * x + p_grain));
    float crown = min(0.96 - lift, h * (1.0 + p_lip * shard));
    float edge = max(max(y - crown, endCut), h * (1.0 - p_frost * (1.0 + 0.45 * facet)) - y);
    float gleam = smoothstep(0.48, 0.96, light + 0.14 * cut);
    vec3 snow = mix(c1, c0, 0.38 + 0.62 * gleam + 0.18 * step(1.0, v));
    return vec4(snow, fillw(edge, 0.045));
  }
  float shade = 0.24 + 0.32 * v + 0.24 * light + 0.22 * step(facet, cut);
  vec3 ice = mix(c1, c0, clamp(shade, 0.0, 1.0));
  float plane = step(0.70, facet) * (0.35 + 0.45 * light) + 0.23 * step(0.65, cut);
  ice = mix(ice, c2, clamp(plane, 0.0, 1.0));
  float seam = (1.0 - smoothstep(0.006, 0.024, vein)) * smoothstep(-0.65, 0.45, v);
  ice = mix(ice, c2, seam);
  return vec4(inked(ice, d * 1.8), fillw(d, 0.13));
}`,
});
