import { defineShape } from '../core/define.ts';

// Measure depth from the curved seam so the entire hem touches the cord.
export const pennant = defineShape({
  name: 'bunting-pennant',
  about: 'A folded triangular flag with a turned hem and a narrow woven chevron.',
  params: { slope: 0, bend: 0, drop: 1, breadth: 0.85, flutter: 0, pulse: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float v = (uv.x * (p_slope + p_bend * uv.x) - uv.y) / p_drop;
  float x = (uv.x - v * p_flutter) / p_breadth;
  float side = abs(x) + v - 1.0;
  float d = max(side * 0.72, -v);
  float fold = smoothstep(-0.06, 0.06, x - 0.14 * sin(v * 4.0));
  vec3 cloth = mix(c0, c1, 0.17 + 0.34 * fold);
  float stripe = 1.0 - smoothstep(0.034, 0.05, abs(v + 0.52 * abs(x) - 0.55));
  float hem = 1.0 - smoothstep(0.09, 0.11, v);
  cloth = mix(cloth, c2, max(0.66 * stripe, 0.56 * hem));
  float lit = 1.0 - smoothstep(0.0, 0.92, length(vec2(x * 0.68, v)));
  cloth = mix(cloth, c2, p_pulse * (0.18 + 0.78 * lit));
  return vec4(inked(cloth, d), fillw(d, 0.32));
}`,
});

export const buntingCord = defineShape({
  name: 'bunting-cord',
  about: 'A sagging cord picking up a travelling highlight from the bulbs.',
  params: { sag: 0.85, span: 5.6, phase: 0, waves: 1.6, gauge: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.56 * p_span, 0.5 * p_sag + 0.25);
  float x = clamp(q.x * 2.0 / p_span, -1.0, 1.0);
  float dx = max(abs(q.x) - 0.5 * p_span, 0.0);
  float d = length(vec2(dx, q.y - p_sag * (x * x - 0.5))) - 0.5 * p_gauge;
  float gleam = 0.5 + 0.5 * cos(6.2831853 * (p_phase - 0.5 * (x + 1.0) * p_waves));
  vec3 thread = mix(c0, c1, gleam * gleam);
  return vec4(mix(thread, c2, 0.35 * gleam), fillw(d, p_gauge));
}`,
});

export const buntingBulbs = defineShape({
  name: 'bunting-bulbs',
  about: 'A row of glass lights with four sharp rays and overlapping pools of light.',
  params: { sag: 0.85, span: 5.6, count: 7, phase: 0, waves: 1.6, radius: 0.62, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.5 * p_span * (1.0 - 1.0 / p_count) + p_radius, 0.5 * p_sag + p_radius);
  float cell = floor((q.x / p_span + 0.5) * p_count);
  vec4 result = vec4(0.0);
  // Check the adjacent sockets too, so a ray can cross the gap without being clipped.
  for (int j = -1; j <= 1; j++) {
    float i = clamp(cell + float(j), 0.0, p_count - 1.0);
    float s = (i + 0.5) / p_count;
    float x = 2.0 * s - 1.0;
    vec2 socket = vec2(0.5 * p_span * x, p_sag * (x * x - 0.5));
    float crest = 0.5 + 0.5 * cos(6.2831853 * (p_phase - s * p_waves));
    float pulse = mix(crest * crest, 0.38 + 0.25 * crest, p_calm);
    float reach = max(0.0001, p_radius * (0.72 + 0.28 * pulse));
    vec2 a = abs(q - socket) / reach;
    float r = length(a);
    float lens = r - 0.2 * (0.72 + 0.46 * pulse);
    float ray = sqrt(a.x) + sqrt(a.y);
    float star = ray * ray - (0.2 + 0.72 * pulse);
    float d = min(lens, star * 0.46);
    float haze = EDGE * pulse * halo(r, 0.68) * (1.0 - smoothstep(0.72, 0.98, r));
    float body = fillw(d, 0.18);
    vec3 lensColor = mix(c0, c1, smoothstep(0.28, 0.9, pulse));
    vec3 glass = mix(c1, lensColor, smoothstep(-0.08, 0.04, lens));
    glass = mix(glass, c2, smoothstep(-0.062, -0.035, d));
    float opacity = max(body, haze);
    if (opacity > result.a) result = vec4(mix(c0, glass, body), opacity);
  }
  return result;
}`,
});
