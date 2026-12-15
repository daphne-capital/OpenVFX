// A dotted route across a chart, for the ferry effect: the wake behind the ferry and the planned route ahead of it.
import { defineShape } from '../core/define.ts';

/**
 * A line of dots along a gentle wave, as a ferry's wake or as the course it has yet to sail. All lengths are fractions
 * of the quad's half-size. The course runs from x = -len to x = len along y = amp * sin(pi * waves * x / len). head is
 * where the ferry is. mode 0 draws the wake: dots between head and head - wake, biggest and c1-bright at the bow and
 * shrinking to nothing at the stern, going from c0 to c2 as they age. mode 1 draws the course ahead of head, small dots
 * in c0. dot is the dot radius, kept under 0.45 spacing so neighbouring dots never clip.
 */
export const dotRoute = defineShape({
  name: 'dot-route',
  about: 'Dots along a wavy course: a wake that shrinks away from the bow, or the course still to come.',
  params: { len: 0.8, amp: 0.15, waves: 1, spacing: 0.1, dot: 0.035, head: -1, wake: 0.6, mode: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float xi = floor(uv.x / p_spacing + 0.5) * p_spacing;
  float yi = p_amp * sin(3.14159265 * p_waves * xi / p_len);
  float dd = length(uv - vec2(xi, yi));
  float age = (p_head - xi) / max(p_wake, 0.001);
  float inside = step(-p_len - 0.001, xi) * step(xi, p_len + 0.001);
  float wakeOn = step(0.0, age) * (1.0 - step(1.0, age));
  float aheadOn = 1.0 - step(0.0, age);
  float on = mix(wakeOn, aheadOn, p_mode) * inside;
  float grow = smoothstep(0.0, 0.05, age);
  float rad = mix(p_dot * (1.0 - age) * mix(1.0, grow, 1.0), p_dot * 0.55, p_mode) * on;
  float d = dd - rad;
  vec3 col = mix(mix(c1, mix(c0, c2, age), smoothstep(0.0, 0.25, age)), c0, p_mode);
  float a = max(fill(d), EDGE * halo(max(d, 0.0), rad * 1.4 + 0.004));
  return vec4(col, a * step(0.0005, rad));
}`,
});
