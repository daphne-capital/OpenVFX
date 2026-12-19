import { defineShape } from '../core/define.ts';

// The three passes share the same profile and glaze line, including the seed of each run.
export const glazeProfile = defineShape({
  name: 'clay-glaze-profile',
  about: 'A turned vase, its advancing coat of glaze and curved window reflections.',
  params: { layer: 0, belly: 0.65, neck: 0.24, phase: 0, front: 1, runs: 5, depth: 0.2, gloss: 0.9, shift: 0, tone: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float foot = p_belly * 0.5;
  float shoulder = smoothstep(0.02, 0.62, y);
  float base = 1.0 - smoothstep(-0.83, -0.08, y);
  float radius = mix(mix(p_belly, foot, base), p_neck, shoulder);
  radius += 0.074 * smoothstep(0.66, 0.79, y);
  float side = abs(x) - radius;
  float wall = max(side, max(y - 0.81, -0.83 - y));
  float lip = (length(vec2(x / (p_neck + 0.116), (y - 0.81) / 0.093)) - 1.0) * 0.095;
  float plinth = (length(vec2(x / (foot + 0.045), (y + 0.83) / 0.073)) - 1.0) * 0.08;
  float pot = min(wall, min(lip, plinth));
  float a = x / radius;
  float bend = 0.07 * min(1.0, a * a);
  float angle = x * 3.141593 * p_runs / p_belly + p_phase;
  float tongue = 0.5 + 0.5 * cos(angle + 0.58 * sin(angle * 0.61));
  float run = smoothstep(0.19, 0.99, tongue) * (0.64 + 0.36 * sin(angle * 0.38 + p_phase));
  float wet = max(p_front - y + bend - p_depth * run * smoothstep(-0.85, -0.54, p_front), -0.764 - y + 0.54 * bend);
  float rim = 1.0 - smoothstep(0.01, 0.13, abs(side));
  float lipLine = length(vec2(x / (p_neck + 0.06), (y - 0.823) / 0.047)) - 1.0;
  if (p_layer < 0.5) {
    float bare = max(pot, p_front - y + bend - 0.2 - p_depth * 0.7);
    float wheel = sin(112.0 * (y - bend) + p_phase);
    vec3 clay = mix(c0, c1, smoothstep(-0.3, 1.0, a) * 0.78);
    clay = mix(clay, c2, 0.38 * rim + 0.12 * (wheel + 1.0));
    return vec4(inked(clay, bare * 1.8), fillw(bare, 0.26));
  }
  float coat = max(pot + 0.022, wet);
  if (p_layer < 1.5) {
    float pool = smoothstep(0.52, 0.88, abs(a));
    float shine = pow(max(0.0, 1.0 - abs(a + 0.46 - p_shift)), 4.0);
    vec3 glass = c0 * p_tone * (0.66 + 0.34 * pool);
    glass = mix(glass, c1, 0.23 * shine + rim * 0.32);
    glass = mix(glass, c2, 0.72 * stroke(wet + 0.028, 0.024));
    glass *= 0.2 + 0.8 * smoothstep(-0.15, 0.0, lipLine);
    return vec4(glass, fillw(coat, 0.18));
  }
  // A window follows the curve of the belly. The return light hugs the opposite edge.
  float u = a + 0.51 - p_shift + 0.29 * (y - 0.14) * (y - 0.14);
  float pane = length(vec2(u / (0.103 * p_gloss), (y - 0.12) / 0.34)) - 1.0;
  float glint = max(0.039 * p_gloss, 0.58 * PIXEL / radius);
  float strip = length(vec2((u + 0.205) / glint, (y - 0.09) / 0.23)) - 1.0;
  float bounce = abs(a - 0.88 + 0.14 * y * y) - 0.044 * p_gloss;
  float arc = max(abs(lipLine) * 0.046 - 0.012 * p_gloss, y - 0.836);
  float marks = min(min(pane, strip) * 0.046, min(arc, max(bounce * radius, abs(y + 0.06) - 0.48)));
  vec3 reflection = mix(c0, c1, smoothstep(-0.3, 0.3, x));
  reflection = mix(reflection, c2, smoothstep(0.02, 0.29, y));
  return vec4(reflection, fillw(max(marks, coat + 0.008), 0.065));
}`,
});
