// A candle flame: a round bulb at the wick that draws up into a leaning, flickering tip.
import { defineShape } from '../core/define.ts';

/**
 * A teardrop flame standing on its base. Everything is measured in the quad's own units (SIZE), so the flame keeps its
 * width when the quad is stretched upward: a flame that stretches up gets longer, not fatter. The base sits 0.85 of the
 * quad's half-height below its centre and the tip 0.85 above it (a 7.5% margin at each end for the glow), so place the
 * quad at base + half the flame's length and size it at a 1.7th of that length. `lean` is how far the tip is pushed
 * sideways, in units; `cx` is how far the quad's centre is from the flame's own axis (half the largest lean), so the
 * quad can be made narrow; `flick` scales a small quick sway of the tip.
 */
export const flame = defineShape({
  name: 'light-jewish-traditions-flame',
  about: 'A candle flame: a round bulb at its base drawn up into a tip that can lean and flicker. c0 is the tip, c1 the base, c2 the middle.',
  params: { width: 0.16, lean: 0, cx: 0, flick: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float yb = -0.85 * SIZE.y;
  float yt = 0.85 * SIZE.y;
  float r0 = min(p_width, 0.5 * (yt - yb));
  vec2 cb = vec2(0.0, yb + r0);
  float s = clamp((q.y - cb.y) / max(yt - cb.y, 0.001), 0.0, 1.0);
  float sway = (sin(T * 11.0 + PLAY * 40.0) * 0.6 + sin(T * 17.3 + PLAY * 90.0) * 0.4) * 0.07 * p_flick;
  float shear = (p_lean + sway) * s * s;
  float x = q.x + p_cx - shear;
  float w = r0 * pow(1.0 - s, 1.35);
  float dTaper = max(abs(x) - w, max(cb.y - q.y, q.y - yt));
  float dBulb = length(vec2(q.x + p_cx, q.y) - cb) - r0;
  float d = min(dBulb, dTaper) / SIZE.y;
  // The glow dies away before the quad's border, so a small or stretched quad never cuts it into flat sides.
  float room = 1.0 - smoothstep(0.55, 0.98, max(abs(uv.x), abs(uv.y)));
  float a = max(fill(d), EDGE * 0.4 * p_bloom * halo(max(d, 0.0), 0.22) * room);
  float up = smoothstep(0.0, 1.0, clamp((q.y - yb) / max(yt - yb, 0.001), 0.0, 1.0));
  vec3 body = up < 0.5 ? mix(c1, c2, up * 2.0) : mix(c2, c0, up * 2.0 - 1.0);
  return vec4(inked(body, d), a);
}`,
});
