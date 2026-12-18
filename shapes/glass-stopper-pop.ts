import { defineShape } from '../core/define.ts';

// The mouth sits at y = 0.78. Keep the meniscus separate from the outer
// reflection so the liquid can rock without moving the glass.
export const popFlask = defineShape({
  name: 'pop-flask',
  about: 'Round potion flask with rolled lip, thick foot and a rocking fill line.',
  params: { slosh: 0, level: -0.19, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  vec2 q = uv - vec2(0.0, -0.23);
  float bowl = max(length(q) - 0.72, -uv.y - 0.88);
  float neck = max(x - 0.216, abs(uv.y - 0.5) - 0.29);
  vec2 corner = vec2(x - 0.272, abs(uv.y - 0.73) - 0.049);
  float collar = length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) - 0.053;
  float wall = min(bowl, min(neck, collar));
  float edge = fillw(-wall - 0.074, 0.12);
  float inside = fillw(bowl + 0.078, 0.16);
  float level = uv.y - p_level - p_slosh * sin(5.0 * uv.x) - 0.074 * x * x;
  float wet = inside * fillw(level, 0.15);
  float line = inside * stroke(level + 0.028, 0.052);
  float foot = fillw(uv.y + 0.76, 0.15);
  float reflection = fillw(abs(length(q + vec2(0.018, 0.0)) - 0.58) - 0.046, 0.12)
    * smoothstep(0.26, 0.35, -uv.x) * smoothstep(-0.23, -0.14, uv.y);
  float strip = fillw(abs(uv.x + 0.127) - 0.034, 0.08) * smoothstep(0.31, 0.39, uv.y);
  float lip = fillw(collar, 0.1);
  float mouth = fillw(length(vec2(uv.x, (uv.y - 0.757) * 3.45)) - 0.243, 0.074);
  vec3 glass = mix(c1, c0, 0.35 + 0.38 * (0.7 - uv.x));
  vec3 fluid = mix(c1, c0, smoothstep(-0.83, p_level, uv.y + 0.09 * uv.x));
  vec3 col = mix(glass, fluid, wet);
  col = mix(col, c0, max(foot, edge));
  col = mix(col, mix(c0, c2, 0.58), lip);
  col = mix(col, c1 * 0.46, mouth);
  col = mix(col, c2, max(max(reflection, strip * (1.0 - lip)), max(line, edge * smoothstep(0.2, 0.55, -uv.x))));
  float clear = mix(0.18, 0.0, p_flat);
  float coverage = max(max(max(edge, lip), max(foot, wet)), max(reflection, strip));
  return vec4(inked(col, wall * 1.6), fillw(wall, 0.22) * max(clear, coverage));
}`,
});

export const cutStopper = defineShape({
  name: 'cut-stopper',
  about: 'Cut crystal grip and short tapered ground-glass plug with a moving bevel highlight.',
  params: { glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float stem = max(x - (0.34 + 0.095 * uv.y), abs(uv.y + 0.46) - 0.407);
  float h = uv.y - 0.36;
  float gem = max(max(x - 0.763, abs(h) - 0.51), (x + 0.93 * abs(h) - 0.966) * 0.72);
  float d = min(gem, stem);
  float side = fillw(0.42 - x + h * 0.28, 0.09);
  float bevel = fillw(0.29 - abs(h), 0.1);
  float facet = fillw(h + 0.31 - x * 0.62, 0.1);
  vec3 crystal = mix(c0, c1, facet * 0.76);
  crystal = mix(crystal, uv.x < 0.0 ? c2 : c1, side * 0.78);
  crystal = mix(crystal, h > 0.0 ? c2 : c1, bevel * 0.73);
  float beam = fillw(abs(uv.x - 0.38 * h - p_glint) - 0.072, 0.12);
  crystal = mix(crystal, c2, beam);
  vec3 plug = mix(c1, c0, smoothstep(-0.16, 0.17, -uv.x));
  plug = mix(plug, c2, stroke(uv.x + 0.15, 0.085));
  plug = mix(plug, c0, stroke(uv.y + 0.72, 0.095));
  vec3 col = mix(plug, crystal, fillw(gem, 0.15));
  return vec4(inked(col, d), fillw(d, 0.32));
}`,
});
