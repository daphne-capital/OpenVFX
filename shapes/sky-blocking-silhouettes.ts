import { defineShape } from '../core/index.ts';

// The horizon breaks into thin banks of cloud at the sides of the opening.
export const skyBreak = defineShape({
  name: 'silhouette-sky-break',
  about: 'A round break in a bank of clouds with a low sun behind the haze.',
  params: { sun: 0.39, drift: 0, exposure: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.22);
  float edge = length(q) - 0.76;
  float band = floor((q.y + 0.9) * 11.0);
  float h = hash21(vec2(band, PLAY));
  float stripe = abs(fract((q.y + 0.9) * 11.0) - 0.5);
  float shelf = max(stripe * 0.09 - 0.032 * h, length(q - vec2(0.12 * sin(band * 4.0 + p_drift), 0.0)) - 0.77);
  float d = min(edge, shelf);
  vec2 sun = uv - vec2(0.09, 0.045);
  float radius = length(sun);
  float cloud = smoothstep(0.08, 0.52, abs(q.x + 0.32 * sin(band * 2.5 + p_drift)));
  float wisp = fillw(stripe * 0.09 - 0.028 * h, 0.035) * cloud;
  vec3 tint = mix(c1, c0, clamp(0.65 - q.y * 0.85 - wisp * 0.52, 0.0, 1.0));
  tint = mix(tint, c2, 0.25 * halo(max(radius - p_sun, 0.0), 0.24));
  tint = mix(tint, c2, fillw(radius - p_sun, 0.08) * (1.0 - 0.66 * wisp));
  return vec4(inked(tint * p_exposure, d * 3.0), fillw(d, 0.08));
}`,
});

// Head-on foreshortening: the wrist lifts before the long primaries on each beat.
export const shadowFlight = defineShape({
  name: 'silhouette-shadow-flight',
  about: 'A banking silhouette with jointed wings and a notched tail.',
  params: { beat: 0, tone: 0.03, rim: 0 },
  glsl: `float flightBird(vec2 pt, float phase) {
  float x = abs(pt.x);
  float beat = sin(phase - 0.9 * x);
  float wrist = x * (1.0 - x);
  float arch = 0.95 * wrist + x * (0.51 * beat - 0.08);
  float feather = 0.032 * sin(x * 42.0) * smoothstep(0.48, 0.84, x);
  float breadth = (0.14 + 0.23 * wrist + feather) * (1.0 - pow(min(x, 1.0), 2.4));
  float wing = max(abs(pt.y - arch + breadth * 0.35) - breadth, x - 0.99);
  float body = length(vec2(pt.x * 1.6, pt.y + 0.048)) - 0.205;
  float tail = max(abs(pt.y + 0.245) - 0.102, x - 0.11 + 0.47 * (pt.y + 0.26));
  tail = max(tail, -pt.y - 0.28 - x * 0.48);
  return min(wing, min(body, tail));
}
vec4 shape(vec2 uv) {
  float d = flightBird(uv * 1.22, p_beat) / 1.22;
  float edge = p_rim > 0.0 ? smoothstep(-p_rim, -0.3 * p_rim, d) : 0.0;
  vec3 body = inked(c0 * p_tone, d);
  return vec4(mix(body, c0, edge), fillw(d, 0.17));
}`,
});
