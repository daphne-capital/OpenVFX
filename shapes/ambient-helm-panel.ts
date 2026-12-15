// A helm panel for the handover: a rounded screen in a frame that can be dark, swept by a bright bar and showing a course line.
// c0 is the frame and screen body, c1 the sweep, c2 the course line. All colour comes from them, never from the file.
import { defineShape } from '../core/define.ts';

/** One control screen. power 0 is dark (a thin dim frame), 1 lit; sweep runs 0..1 across it (outside that, no bar); line is how much of the course is drawn. */
export const helmPanel = defineShape({
  name: 'helm-panel',
  about: 'A control screen: frame c0, lit body, a bright sweep bar of c1 moving across, and a course line of c2 drawn up to `line`. bend and wobble shape the line.',
  params: { power: 1, sweep: -1, line: 0, bend: 0.5, wobble: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float rad = 0.16 * min(SIZE.x, SIZE.y);
  vec2 b = abs(q) - (SIZE * 0.93 - vec2(rad));
  float du = (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - rad) / max(SIZE.y, 0.001);
  float fw = 0.15 + 0.05 * p_power;
  float frame = fillw(abs(du + fw * 0.5) - fw * 0.5, 0.06);
  float inner = fillw(du + fw, 0.3);
  float lit = mix(step(0.3, p_power), p_power, step(0.2, EDGE));
  vec3 col = c0 * 0.62;
  float x = uv.x;
  // The sweep: a bright bar with a fading trail behind it.
  float sx = mix(-1.15, 1.15, clamp(p_sweep, 0.0, 1.0));
  float on = step(0.0, p_sweep) * step(p_sweep, 1.0);
  float dx = sx - x;
  float bar = on * fillw(abs(dx) - 0.1, 0.05);
  float trail = on * step(0.0, dx) * exp(-dx * 3.2) * 0.55;
  col = mix(col, c1, clamp(trail, 0.0, 1.0));
  // The course line: from the lower left, bending up to the right, drawn up to p_line and settling with a wobble.
  float s = clamp((x + 0.7) / 1.4, 0.0, 1.0);
  float yc = -0.35 + p_bend * 0.9 * s * s * (3.0 - 2.0 * s) + p_wobble * sin(x * 14.0 + 2.0) * 0.12;
  float dl = (abs(uv.y - yc) * 0.85) - 0.075;
  float reach = mix(-0.7, 0.7, p_line);
  float drawn = step(x, reach) * step(-0.7, x) * step(0.001, p_line);
  float course = drawn * fillw(dl, 0.05);
  float head = step(0.001, p_line) * step(p_line, 0.999) * fillw(length(vec2(x - reach, uv.y - yc)) - 0.1, 0.1);
  col = mix(col, c2, max(course, head));
  col = mix(col, c1, bar);
  float a = max(frame, inner * lit * 0.9);
  float a2 = mix(a, 1.0, max(max(course, head), bar) * lit * inner);
  return vec4(inked(col, du), a2);
}`,
});
