import { defineShape } from '../core/define.ts';

export const skidWheel = defineShape({
  name: 'skid-wheel',
  about: 'A cutout five-spoke wheel with a bevel on the rim, a hub cap and notches in the tread.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) - p_turn;
  float rib = abs(sin(2.5 * a + r * 0.38)) * r * 0.4 - (0.09 - 0.06 * r);
  float notch = smoothstep(0.66, 0.8, cos(24.0 * a + r * 6.0));
  float tyre = max(0.64 - r, r - 0.94 + 0.036 * notch);
  float d = min(tyre, min(r - 0.245, max(r - 0.68, rib)));
  float gleam = clamp(0.5 + 0.55 * uv.y - 0.22 * uv.x, 0.0, 1.0);
  vec3 rubber = c0 * (0.23 + 0.28 * gleam);
  vec3 steel = mix(c1, c2, gleam * 0.7);
  vec3 col = mix(steel, rubber, smoothstep(0.73, 0.76, r));
  col = mix(col, c0, stroke(abs(r - 0.215), 0.055));
  col = mix(col, c1, fillw(r - 0.124, 0.1));
  col = mix(col, c2, stroke(abs(r - 0.684), 0.038));
  col = mix(col, c1, stroke(abs(r - 0.88), 0.024) * gleam);
  return vec4(inked(col, d * 2.0), fillw(d, 0.19));
}`,
});

export const skidFlash = defineShape({
  name: 'skid-flash',
  about: 'A short incandescence with a sharp horizontal reflection at the contact patch.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float d = pow(abs(uv.x), 0.56) + pow(abs(uv.y), 0.56) - 0.91;
  float a = max(fillw(d, 0.2), EDGE * halo(length(uv), 0.88));
  return vec4(mix(c0, c1, smoothstep(0.05, 0.47, length(uv))), a);
}`,
});

export const skidPaving = defineShape({
  name: 'skid-paving',
  about: 'Staggered rows of worn paving stones catching the light along their upper edges.',
  params: { blocks: 7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2((uv.x + 1.0) * 0.5 * p_blocks, uv.y + 1.0);
  float row = floor(q.y);
  q.x += row * 0.46;
  float h = hash21(floor(q) + PLAY);
  vec2 cell = fract(q) - 0.5;
  cell.y += (h - 0.5) * (0.09 + cell.x * 0.19);
  vec2 edge = abs(cell) - vec2(0.28 + 0.035 * h, 0.19 + 0.07 * h);
  float d = length(max(edge, 0.0)) + min(max(edge.x, edge.y), 0.0) - 0.175;
  d = max(d, max(abs(uv.x) - 0.94, abs(uv.y) - 0.88));
  vec3 body = mix(c0, c1, 0.12 + h * 0.22) * (0.34 + 0.24 * row);
  vec3 lip = mix(c1, c2, h * 0.48);
  return vec4(inked(mix(body, lip, smoothstep(0.18, 0.35, cell.y)), d), fillw(d, 0.16));
}`,
});
