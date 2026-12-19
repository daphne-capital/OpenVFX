import { defineShape } from '../core/define.ts';

/** A jittered sheet of cut paper. Each cell owns a fixed contact point on the glass. */
export const lensConfetti = defineShape({
  name: 'lens-confetti',
  about: 'Bent, square-cut confetti that flattens against the lens and fades piece by piece.',
  params: { seed: 0, rows: 6, density: 0.6, size: 1, width: 0.5, curl: 0.2, hold: 0.3, flutter: 1, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 sheet = uv * vec2(ASPECT, 1.0) * (0.5 * p_rows) + vec2(p_seed, p_seed * 0.47);
  vec2 cell = floor(sheet);
  float pick = hash21(cell + 3.71);
  float tilt = hash21(cell + 9.3);
  float delay = hash21(cell + 14.2);
  float cut = hash21(cell + 0.65);
  float arrival = smoothstep(0.14 * delay, 0.14 * delay + 0.1, U);
  float clear = 1.0 - smoothstep(p_hold + 0.15 * cut, 0.73 + 0.24 * hash21(cell + 21.6), U);
  float mask = step(pick, p_density) * arrival * mix(clear, smoothstep(0.0, 0.26, clear), p_flat);
  float reach = min(0.305, p_size * (0.115 + 0.105 * cut));
  vec2 offset = vec2(hash21(cell + 0.13), hash21(cell + 30.5)) - 0.5;
  vec2 point = fract(sheet) - 0.5 - offset * (0.94 - 2.35 * reach);
  float landing = (1.0 - arrival) * p_flutter;
  float angle = 6.283185 * tilt + landing * (delay - 0.5) * 1.65;
  float len = reach * (1.0 - 0.62 * landing) * mix(1.0, clear, p_flat);
  vec2 q = rot2(angle) * point / max(0.0001, len);
  float bend = p_curl * (2.0 * delay - 1.0);
  q.y -= bend * (q.x * q.x - 0.37);
  float w = p_width * (0.72 + 0.36 * tilt) * (1.0 - 0.48 * landing);
  float d = max(abs(q.x + q.y * (cut - 0.5) * 0.35) - 1.0, abs(q.y) - w);
  float crease = q.x - 0.28 * q.y - (0.12 + 0.55 * delay);
  vec3 face = mix(c0, c1, 0.34 * step(0.0, crease));
  face = mix(face, c2, 0.45 * (1.0 - smoothstep(0.0, 0.16, abs(crease))));
  float unit = 2.0 * len / p_rows;
  return vec4(inked(face, d * 0.48), mask * fillw(d * unit, unit * 0.46));
}`,
});
