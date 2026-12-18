import { defineShape } from '../core/define.ts';

// A clipped pool of light. Shallow ripples in its contour follow the furrows.
export const meadowSpill = defineShape({
  name: 'meadow-lantern-spill',
  about: 'A pale centre falling away in streaks along the ground.',
  params: { ripple: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float furrow = vnoise(vec2(uv.x * 4.0 + PLAY, uv.y * 21.0));
  float r = length(uv) + (furrow - 0.5) * p_ripple;
  vec3 tint = mix(c1, c0, smoothstep(0.12, 0.82, r));
  tint = mix(c2, tint, smoothstep(0.0, 0.49, r));
  if (EDGE < 0.2) {
    float d = r - 0.83;
    vec3 band = mix(c0, c1, fillw(r - 0.58, 0.08));
    band = mix(band, c2, fillw(r - 0.28, 0.08));
    return vec4(inked(band, d * 3.0), fill(d));
  }
  return vec4(tint, (1.0 - smoothstep(0.04, 0.98, r)) * (0.76 + 0.24 * furrow));
}`,
});

// The roots stay where they are as the pool widens. Only the lit length changes.
export const meadowTufts = defineShape({
  name: 'meadow-lantern-tufts',
  about: 'Curved stems with pale tips appearing in the path of the lamplight.',
  params: { front: 1, count: 19, row: 0, sway: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 field = uv / vec2(0.91, 0.74);
  float cell = (field.x * 0.5 + 0.5) * p_count;
  float id = floor(cell);
  float seed = hash21(vec2(id + p_row, PLAY * 9.0));
  float side = abs((id + 0.5) * 2.0 / p_count - 1.0);
  float lit = smoothstep(side, side + 0.16, p_front * 1.09);
  float base = -0.64 + 0.29 * seed + 0.25 * side * side;
  float h = (0.66 + 0.67 * hash21(vec2(id + PLAY, p_row))) * lit;
  float y = (field.y - base) / max(0.001, h);
  float x = fract(cell) - 0.5 - (seed - 0.5) * 0.14 - p_sway * y * y;
  float stem = abs(x - (seed - 0.5) * 0.33 * y) - 0.155 * (1.0 - y);
  float pair = abs(abs(x) - 0.47 * y) - 0.144 * (1.0 - y);
  float d = min(stem, max(pair, y - 0.68 + 0.15 * seed));
  d = max(d, max(-y, y - 1.0));
  vec3 col = mix(c0, c1, smoothstep(0.0, 0.26, y));
  col = mix(col, c2, smoothstep(0.74, 0.98, y));
  return vec4(col, fillw(d, 0.11) * step(0.015, h));
}`,
});

export const meadowRays = defineShape({
  name: 'meadow-lantern-rays',
  about: 'Separated shafts of light escaping between the ribs of the lantern.',
  params: { reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float ray = abs(fract(a * 1.90986 + 0.5) - 0.5);
  float end = p_reach * (0.75 + 0.10 * cos(6.0 * a));
  float d = max(max(0.39 - r, r - end), ray - 0.51 * (1.0 - r));
  return vec4(mix(c1, c0, smoothstep(0.36, 0.57, r)), fillw(d, 0.07));
}`,
});

export const meadowLantern = defineShape({
  name: 'meadow-lantern-frame',
  about: 'An arched carrying handle, flared hood and foot around a glowing glass chamber.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float handle = max(abs(length(vec2(x, y - 0.44)) - 0.41) - 0.046, 0.42 - y);
  float hood = max(x - 0.67 + 1.89 * (y - 0.29), abs(y - 0.4) - 0.11);
  float foot = max(x - 0.63 + 0.58 * (y + 0.79), abs(y + 0.70) - 0.10);
  float glass = max(x - (0.52 + 0.08 * y), abs(y + 0.15) - 0.47);
  float lip = max(x - 0.69, abs(y - 0.29) - 0.046);
  float metal = min(min(hood, foot), min(handle, lip));
  float d = min(glass, metal);
  float pane = max(glass + 0.085, -metal + 0.02);
  float flame = length(vec2(x * 2.25, (y + 0.24) * 1.6)) / p_heat;
  vec3 gas = mix(c2, c1, smoothstep(0.15, 1.0, flame));
  vec3 rim = mix(c0, c1, 0.48 * fillw(abs(y + 0.65) - 0.03, 0.06));
  vec3 col = mix(rim, gas, fillw(pane, 0.1));
  return vec4(inked(col, d * 1.65), fillw(d, 0.13));
}`,
});
