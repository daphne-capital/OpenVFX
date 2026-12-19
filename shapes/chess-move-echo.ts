import { defineShape } from '../core/define.ts';

// Signed profile of a turned pawn. The echo follows the actual outside edge,
// including the undercuts, rather than drawing a smaller solid pawn.
export const echoPawn = defineShape({
  name: 'chess-echo-pawn',
  about: 'A round-headed pawn with a flared stem, turned collar and double plinth, solid or hollow.',
  params: { hollow: 0, rim: 0.085, gleam: -0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  vec2 head = uv - vec2(0.0, 0.562);
  float ball = length(head) - 0.304;
  float collar = length(vec2(max(x - 0.27, 0.0), y - 0.225)) - 0.081;
  float t = clamp((0.19 - y) / 0.70, 0.0, 1.0);
  float r = 0.168 + 0.235 * t * t * t + 0.042 * (1.0 - t);
  float body = max(x - r, abs(y + 0.146) - 0.37);
  float foot = length(vec2(max(x - 0.37, 0.0), y + 0.537)) - 0.113;
  float base = length(max(vec2(x - 0.48, abs(y + 0.743) - 0.038), 0.0)) - 0.076;
  float d = min(min(ball, collar), min(body, min(foot, base)));
  float stripe = min(abs(y - 0.241), abs(y + 0.51));
  float shine = 1.0 - smoothstep(0.028, 0.103, length(head - vec2(p_gleam, 0.108)));
  float axis = uv.x / max(0.14, r);
  float shade = smoothstep(-0.13, 0.78, axis) * 0.8;
  if (ball < 0.0) shade = smoothstep(0.05, 0.38, length(head - vec2(-0.084, 0.10)));
  float gloss = max(shine, (1.0 - smoothstep(0.009, 0.045, stripe)) * 0.86);
  gloss = max(gloss, 0.5 * (1.0 - smoothstep(0.05, 0.25, abs(axis + 0.52))) * step(-0.414,y) * step(y,0.141));
  vec3 paint = mix(mix(c0,c1,shade), c2, gloss);
  if (p_hollow > 0.5) {
    float band = max(p_rim, PIXEL * 1.25);
    d = abs(d + 0.15 * band) - 0.5 * band;
    paint = mix(c0, c1, 0.36 * smoothstep(0.0, 0.72, y));
  }
  return vec4(inked(paint, d * (1.5 + 0.4*p_hollow)), fillw(d, 0.21));
}`,
});

export const echoBoard = defineShape({
  name: 'chess-echo-board',
  about: 'A beveled three-by-three patch of squares, seen at a shallow angle.',
  params: { seam: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * 1.8 - uv.y * 0.23, (uv.y - 0.05) * 1.78);
  vec2 edge = abs(q) - 1.5;
  float d = max(edge.x,edge.y);
  float lip = max(abs(q.x - 0.014) - 1.5, abs(q.y + 0.093) - 1.5);
  vec2 cell = floor(q + 1.5);
  vec2 within = abs(fract(q + 1.5) - 0.5);
  float tile = 1.0 - smoothstep(0.49 - p_seam, 0.5, max(within.x,within.y));
  float value = mod(cell.x + cell.y, 2.0);
  vec3 paint = mix(c1, mix(c0,c2,value), 0.62 * tile);
  paint = mix(c1, paint, 1.0 - smoothstep(-0.02,0.0,d));
  return vec4(inked(paint, min(d,lip)), fillw(min(d,lip),0.28));
}`,
});
