import { defineShape } from '../core/define.ts';

/** A foreshortened log: two elliptical cuts joined along the bark, with the near cut facing the viewer. */
export const splitLog = defineShape({
  name: 'split-log',
  about: 'A charred billet with a ringed cut face and seams of glowing resin under the bark.',
  params: { side: 1, heat: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y);
  float x = clamp(q.x, -0.75, 0.75);
  float y = q.y + 0.035 * sin(17.0 * x + 3.0 * q.y) + 0.022 * sin(36.0 * x);
  float d = length(vec2((q.x - x) * 4.1, y)) - 0.83;
  vec2 cut = vec2((q.x - 0.75) * 4.1, q.y);
  float r = length(cut);
  float grain = y * 4.5 + 0.28 * sin(x * 8.0 + y * 4.0) + 0.1 * sin(x * 21.0);
  float flake = floor(grain);
  float bark = 0.18 + 0.24 * hash21(vec2(flake, floor(2.4 * x + flake * 0.7)));
  vec3 wood = mix(c0, c1, 0.18 + 0.2 * y) * (bark + 0.12 * y);
  float split = abs(fract(grain) - 0.5);
  float hot = smoothstep(0.05, 0.75, sin(7.0 * x + 2.1 * flake + p_side) + 0.25 * y);
  wood = mix(wood, mix(c1, c2, p_heat), hot * fillw(split - 0.075, 0.08));
  wood = mix(wood, c1, 0.7 * smoothstep(0.52, 0.81, y));
  float rings = length(cut + vec2(0.08, -0.04)) + 0.025 * sin(cut.y * 13.0);
  vec3 face = mix(c0, c1, 0.5) * (0.63 + 0.15 * cos(24.0 * rings));
  float notch = abs(cut.y - 0.45 * cut.x + 0.04 * sin(13.0 * cut.x));
  face *= 1.0 - 0.8 * fillw(notch - 0.05, 0.08) * smoothstep(0.1, 0.3, cut.x);
  wood = mix(wood, face, fillw(r - 0.67, 0.19));
  return vec4(inked(wood, d), fillw(d, 0.32));
}`,
});

/** The foot stays on the wood while the tip bends away from the updraft. */
export const resinFlame = defineShape({
  name: 'resin-flame',
  about: 'A curling flame with a scalloped edge and a smaller hot heart.',
  params: { phase: 0, height: 1, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 6.2831853 * U + p_phase;
  float h = (uv.y + 0.9) / max(0.001, p_height * (1.54 + 0.15 * sin(5.0 * t) + 0.09 * sin(9.0 * t)));
  float wave = sin(8.0 * h - 4.0 * t) + 0.48 * sin(14.0 * h - 7.0 * t);
  float x = uv.x - h * (p_lean + 0.23 * wave);
  float w = 0.8 * (1.0 - h) * (0.91 + 0.12 * sin(13.0 * h - 6.0 * t));
  float d = max(abs(x) - w, 0.16 * x * x - h);
  float heart = abs(x + 0.09 * sin(10.0 * h - 5.0 * t)) + 0.82 * h;
  vec3 col = mix(c0, c1, fillw(heart - 0.54, 0.43));
  col = mix(col, c2, fillw(heart - 0.27, 0.24));
  return vec4(inked(col, d), fill(d));
}`,
});
