import { defineShape } from '../core/define.ts';

/** Narrow crown and broad base, with a band of pigment under the glaze. */
export const gatheredEgg = defineShape({
  name: 'gathered-egg',
  about: 'A glossy speckled eggshell with a moving edge reflection.',
  params: { width: 0.73, gleam: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y / 0.88;
  vec2 q = vec2(uv.x / (0.88 * p_width * (1.0 - 0.19 * y)), y);
  float r = length(q);
  float d = (r - 1.0) * 0.72;
  float lightSide = length(q + vec2(0.31, -0.34));
  float shade = smoothstep(0.55, 1.35, lightSide);
  if (EDGE < 0.2) shade = step(0.92, lightSide);
  vec3 shell = mix(c0, c1, shade);
  vec2 tile = (q + vec2(0.13 * y * y, 0.0)) * 3.1 + vec2(p_phase, 0.3);
  vec2 cell = floor(tile);
  float h = hash21(cell + 1.17);
  vec2 dotPos = fract(tile) - 0.5 + vec2(h - 0.5, hash21(cell) - 0.5) * 0.43;
  float spot = fillw((length(dotPos) - (0.1 + 0.22 * h)) / 3.1, 0.06);
  shell = mix(shell, c1, spot * step(0.4, h) * (1.0 - smoothstep(0.12, 0.69, y)));
  float rim = smoothstep(0.76 - p_gleam * 0.13, 0.99, r);
  shell = mix(shell, c2, rim * (0.34 + p_gleam * 0.64));
  vec2 hi = q - vec2(-0.39, 0.47);
  hi.x -= hi.y * 0.51;
  float shine = fillw(length(hi * vec2(1.8, 0.87)) - 0.18, 0.12);
  shell = mix(shell, c2, shine);
  return vec4(inked(shell, d), fill(d));
}`,
});
