import { defineShape } from '../core/index.ts';

export const timberCrate = defineShape({
  name: 'timber-crate',
  about: 'A shallow three-quarter packing crate with rebated boards, crossed battens and nail heads.',
  params: { brace: 0.1, grain: 0.5, stain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // The lid and right return share a single receding edge.
  uv *= 1.28;
  vec2 f = uv + vec2(0.095, 0.075);
  vec2 depth = (f - vec2(0.72, 0.69)) / vec2(0.19, 0.15);
  float bevel = abs(dot(uv, vec2(0.15, -0.19))) - (0.72 * 0.15 + 0.69 * 0.19);
  float d = max(max(abs(uv.x) - 0.815, abs(uv.y) - 0.765), bevel / 0.242);
  float edge = max(abs(f.x) - 0.72, abs(f.y) - 0.69);
  float rx = f.x + p_grain * 7.0 + SEED * 4.0;
  float ripple = sin(rx * 5.0 + f.y * 2.0) + 0.42 * sin(rx * 13.0);
  float fibre = sin(48.0 * f.y + 1.4 * ripple);
  float seam = abs(abs(f.y) - 0.17);
  vec3 wood = mix(c0, c1, 0.12 + p_stain * 0.32);
  vec3 shade = mix(c0, c1, 0.36 + p_stain * 0.46) * 0.44;
  vec3 rim = mix(c0, c2, 0.18 + p_stain * 0.60);
  vec3 col = wood * (0.72 + 0.11 * sign(f.y) + 0.07 * fibre);
  col = mix(col, shade * 0.54, fillw(seam - 0.022, 0.05));
  float crossbar = abs(abs(f.x) - abs(f.y)) * 0.707 - p_brace;
  float frame = -edge - 0.145;
  float trim = min(frame, crossbar);
  col = mix(col, shade * 0.48, fillw(trim - 0.036, 0.09));
  col = mix(col, rim * (0.89 + 0.08 * sign(f.x * f.y) + 0.035 * fibre), fillw(trim, 0.1));
  col = mix(col, wood * 1.12, fillw(frame, 0.12));
  float nail = length(abs(f) - vec2(0.633, 0.606));
  col = mix(col, shade * 0.38, fillw(nail - 0.042, 0.05));
  vec3 turn = mix(shade, rim * 1.13, step(depth.x, depth.y));
  turn *= 1.0 - 0.48 * fillw(seam - 0.018, 0.06) * step(depth.y, depth.x);
  col = mix(col, turn, fillw(-edge, 0.13));
  col = mix(col, shade * 0.62, fillw(abs(edge) - 0.018, 0.05));
  return vec4(inked(col, d), fillw(d, 0.22));
}`,
});

export const crateRattle = defineShape({
  name: 'crate-rattle',
  about: 'Two pairs of tapered vibration ticks over the corners of a rocking box.',
  params: { bend: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float h = q.y + 0.25 * (q.x - 0.6);
  float x = q.x - h * (0.32 + p_bend);
  float a = max(abs(x - 0.33) - 0.104 + h * 0.035, abs(h) - 0.54);
  float b = max(abs(x - 0.69) - 0.087 + h * 0.026, abs(h + 0.12) - 0.36);
  return vec4(mix(c0, c1, smoothstep(-0.5, 0.5, h)), fillw(min(a, b), 0.12));
}`,
});
