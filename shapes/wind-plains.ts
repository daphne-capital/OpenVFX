// Shapes for the plains wind: a field of grass blades that a gust flattens, and the sheen that rides the gust.
import { defineShape } from '../core/define.ts';

/** Room under the roots inside the quad, so stems standing on its bottom edge are not cut off by it. */
export const BASE = 0.2;

/**
 * The wave both shapes share: bands of wind, `gap` units apart, that cross the field once per `gusts` of the layer's
 * period. `wave(x, phase)` returns the lean of a blade rooted at x (0 upright, 1 flat, a little under 0 as it springs
 * past upright) and how deep in the recovery shadow it stands. A band's front hits the blades quickly, holds them
 * flat for `band` units and lets them spring back with a small overshoot; before the next front they lean a little.
 */
const WAVE = `
vec2 wave(float x, float phase) {
  float g = p_gap;
  float d = fract(phase - x / g) * g;
  float lean;
  if (d < p_band) {
    lean = 0.3 + 0.7 * smoothstep(0.0, 0.35, d);
  } else {
    float e = (d - p_band) / 1.5;
    lean = exp(-2.2 * e) * cos(2.6 * e);
  }
  lean += 0.3 * smoothstep(g - 1.4, g, d);
  float dark = smoothstep(p_band, p_band + 0.4, d) * (1.0 - smoothstep(p_band + 1.4, p_band + 3.2, d));
  return vec2(lean * p_flat, dark);
}`;

/**
 * Rows of grass blades seen from the side, drawn two rows at a time (`row` is the first of them, 0 the furthest and 3
 * the nearest). Upright blades are `c0` shaded darker toward their roots, their tips `c2`; blades a gust holds flat
 * turn the pale `c1`. The quad is wide and low: its half-width and half-height are the field's, and the nearest row
 * stands on its bottom edge.
 */
export const grassField = defineShape({
  name: 'grass-field',
  about: 'Rows of grass blades in side view. A gust crosses them as a pale band of flattened stems with a darker row springing upright behind it.',
  params: {
    gap: 8, band: 1.4, gusts: 1, len: 1.2, density: 4, row: 0, sway: 0.4, flat: 1, wid: 0.045, spread: 0.9, pale: 1, dim: 1, half: 1.5,
  },
  glsl: `${WAVE}
vec4 shape(vec2 uv) {
  // Work in the units of the quad at full size, so a quad that shrinks (an ending) takes its blades with it.
  vec2 S = SIZE * p_half / SIZE.y;
  float X = uv.x * S.x;
  float Y = (uv.y + 1.0) * S.y - ${BASE};
  float phase = p_gusts * U;
  vec3 rgb = vec3(0.0);
  float a = 0.0;
  for (int k = 0; k < 2; k++) {
    float rowf = p_row + float(k);
    float sc = 0.72 + 0.28 * rowf / 3.0;
    float y = Y - p_spread * (3.0 - rowf) / 3.0;
    float rowOn = step(-0.02, y);
    float lb = p_len * sc;
    float dx = (1.0 / p_density) * (1.12 - 0.1 * rowf / 3.0);
    float shift = rowf * 0.37;
    // Where the blade that covers this point is rooted: its lean moves it sideways as height grows.
    float xr = X;
    for (int i = 0; i < 3; i++) {
      float l = wave(xr, phase).x;
      float top = max(lb * (1.0 - 0.7 * pow(abs(l), 1.5)), lb * 0.25);
      xr = X - lb * l * pow(clamp(y / top, 0.0, 1.2), 1.7);
    }
    float cell = floor(xr / dx + shift);
    for (int j = -2; j <= 2; j++) {
      float c = cell + float(j);
      float h = hash21(vec2(c, rowf + 3.0));
      float h2 = hash21(vec2(c * 1.7 + 11.0, rowf));
      float root = (c - shift + 0.15 + 0.7 * h) * dx;
      vec2 w = wave(root + (h - 0.5) * 0.45, phase);
      float lean = w.x + p_sway * 0.1 * sin(6.2831853 * (2.0 * U + root * 0.6 + rowf * 0.25 + h));
      // Blades thin out to nothing at the field's two ends, so no stem is cut off by the quad's edge.
      float lh0 = lb * (0.78 + 0.3 * h2);
      float lh = lh0 * smoothstep(S.x, S.x - 1.6, abs(root)) * smoothstep(S.x, S.x - 1.6, abs(root + lh0 * w.x));
      float top = lh * max(1.0 - 0.7 * pow(abs(lean), 1.5), 0.25);
      float t = clamp(y / top, 0.0, 1.0);
      float off = lh * lean * pow(t, 1.7);
      float slope = lh * lean * 1.7 * pow(t, 0.7) / top;
      float dist = abs(X - root - off) / sqrt(1.0 + slope * slope);
      float wd = p_wid * (0.7 + 0.5 * h2) * (1.0 - 0.8 * t);
      float cov = stroke(dist / S.y, wd / S.y) * smoothstep(-0.02, 0.03, y) * step(y, top) * rowOn;
      float pale = smoothstep(0.35, 0.9, lean) * p_pale;
      vec3 body = c0 * (0.5 + 0.5 * t) * (1.0 - 0.28 * w.y) * p_dim;
      vec3 col = mix(body, c1 * (0.8 + 0.25 * t), pale);
      col = mix(col, c2, smoothstep(0.35, 0.95, t) * mix(0.85, 0.45, pale));
      float na = a + cov * (1.0 - a);
      rgb = na > 0.0001 ? (rgb * a * (1.0 - cov) + col * cov) / na : rgb;
      a = na;
    }
  }
  return vec4(rgb, a);
}`,
});

/**
 * A soft pale light riding each gust: strongest where the stems lie flat, fading up the blades and into the recovery
 * behind. `c0` is the light, `c1` a deeper edge. Soft themes only: it is see-through paint.
 */
export const gustSheen = defineShape({
  name: 'gust-sheen',
  about: 'The glint that runs along the top of a gust band over a field of grass, one band every `gap` units.',
  params: { gap: 8, band: 1.4, gusts: 1, flat: 1, rise: 0.5, half: 1.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE * p_half / SIZE.y;
  float X = uv.x * S.x;
  float d = fract(p_gusts * U - X / p_gap) * p_gap;
  float g = p_gap;
  float len = p_band * p_flat;
  // Bright at the front, easing off behind it, fading before the next band; the glint also tapers up the blades.
  float along = smoothstep(0.0, 0.4, d) * exp(-d / (len * 0.6 + 0.2)) * (1.0 - smoothstep(g - 1.0, g, d));
  float y = (uv.y + 1.0) * S.y - ${BASE};
  float up = smoothstep(0.0, 0.3, y) * (1.0 - smoothstep(0.0, p_rise + 0.6, y));
  float a = along * up;
  return vec4(mix(c1, c0, a), a * 0.55);
}`,
});
