import { defineShape } from '../core/define.ts';

export const fanGuard = defineShape({
  name: 'flashing-fan-guard',
  about: 'A raised hoop with a recessed stripe and four luminous markers.',
  params: { rim: 0.1, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = abs(r - 0.864) - 0.5 * p_rim;
  float marker = min(abs(uv.x), abs(uv.y)) - 0.085 - 0.075 * p_lit;
  vec3 rgb = mix(c0, c1, smoothstep(0.857, 0.869, r));
  rgb = mix(rgb, c2, fillw(marker, 0.09));
  return vec4(inked(rgb, 3.5 * d), fillw(d, p_rim));
}`,
});

export const fanRotor = defineShape({
  name: 'flashing-fan-rotor',
  about: 'Curved paddles with a folded leading edge and a reflective tip.',
  params: { count: 4, chord: 0.6, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) - 0.98 * r;
  float stepA = 6.2831853 / p_count;
  float t = (fract(a / stepA + 0.5) - 0.5) * stepA;
  float w = p_chord * stepA * (0.28 + 0.23 * smoothstep(0.18, 0.58, r));
  float edge = (abs(t) - w) * r;
  float tip = r - 0.755 + 0.047 * t;
  float d = length(max(vec2(edge, tip) + 0.065, vec2(0.0))) +
    min(max(edge, tip) + 0.065, 0.0) - 0.065;
  vec3 rgb = mix(c1, c0, smoothstep(0.18, 0.62, r));
  rgb = mix(rgb, c2, 0.68 * fillw((t + w) * r - 0.052, 0.06));
  rgb = mix(rgb, c2, (0.34 + 0.66 * p_lit) * fillw(-tip - 0.088, 0.1));
  return vec4(inked(rgb, d * 2.0), fillw(d, 0.22));
}`,
});

export const fanGrip = defineShape({
  name: 'flashing-fan-grip',
  about: 'Rounded hand grip with a thumb switch, ridges and a bright end cap.',
  params: { grip: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.706);
  float d = length(vec2(q.x, max(abs(q.y) - 0.155, 0.0))) - p_grip;
  vec3 rgb = mix(c0, c1, smoothstep(-p_grip, 0.65 * p_grip, q.x));
  float band = min(abs(q.y + 0.151), abs(q.y + 0.098));
  rgb = mix(rgb, c2, fillw(band - 0.012, 0.025));
  rgb = mix(rgb, c2, fillw(length(q - vec2(0.0, 0.025)) - p_grip * 0.55, 0.06));
  return vec4(inked(rgb, d * 2.0), fillw(d, 0.14));
}`,
});

export const fanLamp = defineShape({
  name: 'flashing-fan-lamp',
  about: 'A round lens with a four-point flash and soft spill.',
  params: { lit: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 q = abs(uv);
  float reach = 0.16 + p_lit * 0.7;
  float d = min(r - 0.137, (sqrt(q.x) + sqrt(q.y)) - sqrt(reach));
  vec3 rgb = mix(c0, c1, p_lit * (1.0 - smoothstep(0.18, 0.8, r)));
  float spill = EDGE * p_lit * halo(r, 0.59);
  return vec4(rgb, max(fillw(d, 0.105), spill));
}`,
});
