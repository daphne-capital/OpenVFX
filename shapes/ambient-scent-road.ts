// A winding glowing road across the quad, with small foragers running along it.
import { defineShape } from '../core/define.ts';

/**
 * A scent road: a thread that meanders from -len to +len, brightened by foragers running along it (every other one
 * coming back the other way) and drawn with a small dot for each. `count` foragers are out (a fraction brings the last
 * one in smaller), `base` is how bright the thread is before any forager has passed, `wake` how far behind a forager
 * its trail of brightness reaches, as a share of the road. `reveal` draws the road from the left up to that share
 * (above 1 it is all there); `lead` puts one bright dot at the front of it. The positions follow `T + t0`, in seconds,
 * so a second layer that takes over from the first goes on from the same place. `thread` and `dots` switch the two
 * halves of the picture for the layers that draw them apart. c0 is the thread, c1 its hot centre, c2 the glow round
 * it; for the dots c0 is the rim and c1 the middle.
 */
export const scentRoad = defineShape({
  name: 'scent-road',
  about: 'A winding glowing thread with foragers running along it, every other one coming back; the thread brightens behind each.',
  params: {
    len: 2.2, amp: 0.5, phase: 0, base: 0.2, reveal: 1.1, count: 4, pace: 1, t0: 0, wake: 0.25, width: 0.05, dot: 0.09,
    gain: 0.7, thread: 1, dots: 1, lead: 0,
  },
  glsl: `float roadY(float x) { return p_amp * (0.5 * sin(0.9 * x + p_phase) + 0.22 * sin(2.3 * x + 2.0 * p_phase)); }
vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float W = p_len;
  float x = clamp(P.x, -W, W);
  float f = roadY(x);
  float fp = p_amp * (0.45 * cos(0.9 * x + p_phase) + 0.506 * cos(2.3 * x + 2.0 * p_phase));
  float dy = abs(P.y - f) * inversesqrt(1.0 + fp * fp);
  float d = length(vec2(dy, max(abs(P.x) - W, 0.0)));
  float s = (x + W) / (2.0 * W);
  float mask = 1.0 - smoothstep(p_reveal - 0.14, p_reveal, s);

  // Foragers: the brightness each leaves behind it, and the nearest dot.
  float wake = 0.0;
  float dMin = 9.0;
  float dRad = p_dot;
  float lit = step(p_reveal, 1.0) * step(0.001, p_reveal) * step(0.5, p_lead);
  if (lit > 0.5) {
    float xl = -W + 2.0 * W * p_reveal;
    dMin = length(P - vec2(xl, roadY(xl)));
  }
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float a = clamp(p_count - fi, 0.0, 1.0);
    float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float si = fract(dir * (T + p_t0) * p_pace * 0.5 + fi * 0.317 + 0.1);
    float behind = fract(dir * (si - s));
    wake = max(wake, a * (1.0 - smoothstep(0.0, p_wake, behind)));
    float xi = -W + 2.0 * W * si;
    float di = length(P - vec2(xi, roadY(xi))) / max(a, 0.001);
    dMin = min(dMin, a > 0.001 ? di : 9.0);
  }

  float bright = clamp(p_base + p_gain * wake, 0.0, 1.0);
  float w = p_width * (0.7 + 0.7 * bright);
  float dl = d - w;
  float line = fillw(dl / SIZE.y, 0.08) * mask;
  float lineA = line * mix(1.0, 0.4 + 0.6 * bright, EDGE);
  float haloA = EDGE * mask * bright * 0.6 * halo(max(dl, 0.0), p_width * (4.0 + 6.0 * bright));
  float bandA = (1.0 - EDGE) * mask * step(0.3, bright) * fillw((dl - w * (0.4 + 0.9 * bright)) / SIZE.y, 0.08);
  float baseA = max(haloA, bandA) * p_thread;
  lineA *= p_thread;
  float a1 = max(baseA, lineA);
  vec3 rgb1 = mix(c2, mix(c0, c1, bright * bright), clamp(lineA / max(a1, 0.0001), 0.0, 1.0));

  float dd = (dMin - dRad) / SIZE.y;
  float dotA = fillw(dd, 0.06) * p_dots;
  float dotGlow = EDGE * 0.45 * p_dots * halo(max(dMin - dRad, 0.0), dRad * 3.0);
  vec3 dotRgb = inked(mix(c1, c0, clamp(dMin / dRad, 0.0, 1.0)), dd);
  float a = max(max(a1, dotA), dotGlow);
  vec3 rgb = mix(rgb1, dotRgb, clamp(max(dotA, dotGlow * 0.6) / max(a, 0.0001), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
