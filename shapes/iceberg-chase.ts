import { defineShape } from '../core/define.ts';

// Both passes use the same broken skyline so the travelling light hugs the ice.
export const iceberg = defineShape({
  name: 'iceberg-chase',
  about: 'A floating ice cliff with a notched cornice, split faces and a moving band of reflected light.',
  params: { lean: 0, shoulder: 0.5, front: 0, breadth: 0.55, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float h = y + 0.36;
  float ridge = x - p_lean;
  float cap = min(0.79 + 0.23 * ridge, 0.86 - 0.58 * ridge);
  cap = min(cap, min(0.74 + 3.8 * (ridge + 0.31), 0.72 - 3.1 * (ridge - 0.21)));
  float spur = min(p_shoulder + 0.23 * (x - 0.5), p_shoulder - 2.7 * (x - 0.61));
  float top = max(cap, min(spur, p_shoulder + 1.85 * (x - 0.36)));
  top = max(top, min(0.23 + 3.1 * (x + 0.76), 0.23 - 0.64 * (x + 0.76)));
  float wall = max(-x - 0.91 + 0.25*h, x - 0.93 + 0.19*h);
  float d = max(max(wall, (y - top) * 0.66), -h);
  float seam = ridge + 0.18 - 0.21 * (0.84 - y);
  float face = step(0.0, seam) * 0.67 + 0.2 * step(0.46 - 0.21*h, x);
  face += 0.29 * step(x, -0.59 + 0.22*h);
  float lip = 0.1 + 0.17 * max(0.0, 1.0 - abs(seam + 0.12) * 4.1);
  float snow = smoothstep(-0.02, 0.02, y - top + lip);
  float vein = max(abs(seam + 0.09 - 0.09*h) - 0.017, abs(h - 0.69) - 0.37);
  vein = min(vein, max(abs(x - 0.34 + 0.18*h) - 0.024, abs(h - 0.32) - 0.24));
  float edge = max(fillw(vein, 0.08), snow);
  float band = x - p_front + 0.27 * (y - 0.35);
  float beam = 1.0 - smoothstep(0.0, p_breadth, abs(band));
  float wake = 1.0 - smoothstep(0.0, p_breadth * 1.9, abs(band + 0.4*p_breadth));
  float litFace = 1.0 - smoothstep(-0.16, 0.02, seam);
  vec3 ice = mix(c2, c1, clamp(0.72 - face * 0.66 + 0.22*y, 0.0, 1.0));
  ice = mix(ice, c0, max(0.55 * litFace, max(0.94 * edge, 0.72 * fillw(h - 0.065, 0.08))));
  float a = fill(d);
  if (p_lit > 0.5) {
    float hot = max(beam, edge * wake);
    ice = mix(c0, c1, hot);
    ice = mix(ice, c2, max(beam * beam, edge * beam));
    a *= EDGE > 0.2 ? max(hot, 0.55*wake) : step(0.34, hot);
  }
  return vec4(inked(ice, d), a);
}`,
});

export const iceEcho = defineShape({
  name: 'iceberg-chase-echo',
  about: 'Broken horizontal reflections narrow into the water beneath a floating cliff.',
  params: { phase: 0, light: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.32;
  float row = clamp(floor((q.y + 1.0) * 2.5), 0.0, 4.0);
  float ripple = sin(4.4 * row + p_phase + U * 3.0);
  float dx = 0.19 * ripple;
  float w = 0.21 + 0.13 * row + 0.08 * cos(p_phase + 2.2 * row);
  float d = max(abs(q.x - dx) - w, abs(q.y + 0.8 - row * 0.4 + 0.055*ripple) - (0.048 + 0.015 * row));
  d = max(d, 0.09 - abs(q.x + 0.39 * cos(row * 8.0 + p_phase)));
  vec3 water = mix(c0, c1, 0.19 * row);
  return vec4(mix(water, c2, p_light), fillw(d, 0.15));
}`,
});

export const iceStar = defineShape({
  name: 'iceberg-chase-star',
  about: 'A needle of light with a diamond centre and a soft corona.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = min(q.x + q.y * 7.0 - 0.94, q.y + q.x * 5.0 - 0.88);
  d = min(d, q.x + q.y - 0.38);
  float flare = fillw(d, 0.22);
  float haze = EDGE > 0.2 ? halo(length(uv), 0.61) : 0.0;
  return vec4(mix(c0, c1, flare), max(flare, haze * 0.76));
}`,
});
