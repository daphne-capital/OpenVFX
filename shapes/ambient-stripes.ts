// Parallel bands of a planted field that slide in one after another, shift colour, and slide out the far side.
import { defineShape } from '../core/define.ts';

/**
 * Rows of colour across the quad (inset a little, so the edge of the quad never cuts a row), `stripes` of them from bottom to top. Every row slides in from its own side (even
 * rows from the left, odd rows from the right) one after another as `reveal` goes 0 to 1, and slides out the far side
 * as `leave` goes 0 to 1, so both 0 and 1 end with nothing drawn. `fill` is how much of each row is planted (the rest
 * is the gap between rows). `shift` 0..1 turns each row from c0 (deep) through c1 to c2 (pale); each row turns at a
 * slightly different rate, fixed by PLAY. `parity` picks the rows drawn: 0 the even ones, 1 the odd ones, -1 all, so
 * two layers of the same shape can colour alternate rows differently.
 */
export const stripes = defineShape({
  name: 'ambient-stripes',
  about: 'Rows of colour that slide in one by one, shift from deep to pale across the row set, and slide out the far side.',
  params: { stripes: 7, fill: 0.8, reveal: 1, leave: 0, shift: 0, parity: -1, order: 0.6 },
  thin: 'fill',
  glsl: `vec4 shape(vec2 uv0) {
  vec2 uv = uv0 * 1.12;
  float n = max(p_stripes, 1.0);
  float v = clamp((uv.y * 0.5 + 0.5) * n, 0.0, n - 0.001);
  float row = floor(v);
  float fy = fract(v);
  float odd = mod(row, 2.0);
  float alive = p_parity < -0.5 ? 1.0 : step(abs(odd - p_parity), 0.5);
  float dir = 1.0 - 2.0 * odd;
  float st = p_order * row / max(n - 1.0, 1.0);
  float span = max(1.0 - p_order, 0.05);
  float inn = clamp((p_reveal - st) / span, 0.0, 1.0);
  float gone = clamp((p_leave - st) / span, 0.0, 1.0);
  float head = mix(-1.05, 1.0, 1.0 - pow(1.0 - inn, 3.0));
  float tail = mix(-1.0, 1.15, gone * gone * gone);
  float x = uv.x * dir;
  float dy = (abs(fy - 0.5) - p_fill * 0.5) * 2.0 / n;
  float d = max(dy, max(x - head, tail - x));
  d = mix(1e3, d, alive);
  float h = hash21(vec2(row, floor(PLAY * 97.0)));
  float s = clamp(p_shift * (0.6 + 0.4 * h), 0.0, 1.0);
  vec3 col = mix(mix(c0, c1, smoothstep(0.0, 0.55, s)), c2, smoothstep(0.5, 1.0, s));
  return vec4(inked(col, d), fillw(d / 1.12, 0.3));
}`,
});
