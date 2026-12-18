import { defineShape } from '../core/index.ts';

export const groundBand = defineShape({
  name: 'ground-band',
  about: 'A ground stroke with optional repeating, tapered runs of reflected colour.',
  params: { radius: 0.76, width: 0.08, runs: 0, coverage: 0.4, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float radius = length(uv);
  float distanceToLine = abs(radius - p_radius);
  float w = max(p_width, 1.08 * PIXEL);
  float centre = 1.0;
  if (p_runs > 0.5) {
    float angle = atan(uv.y, uv.x + 0.00001);
    float cycle = fract((angle - p_phase) * p_runs / 6.2831853 + 0.5);
    float t = abs(2.0 * cycle - 1.0) / p_coverage;
    centre = max(0.0, 1.0 - t*t);
    w *= sqrt(centre);
  }
  float d = distanceToLine - 0.5 * w;
  float coverage = fillw(d, max(w, 0.01)) * smoothstep(0.0, 0.08, centre);
  float crest = 1.0 - smoothstep(0.0, 0.5 * max(w, 0.001), distanceToLine);
  vec3 colour = mix(c0, c1, 0.48 * crest * centre);
  return vec4(colour, coverage);
}`,
});
