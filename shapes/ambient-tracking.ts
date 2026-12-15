// An old tape losing its tracking: slanted stripes that tear the picture, and the frame that snaps on when it locks.
// Drawn by ambient.eighties. The warp and the stripes read the same bands, so the torn picture and the static agree.
import { defineShape } from '../core/define.ts';

// Which band a pixel is in, how far up it, and whether it is torn: `bands` rows that roll upward at `scroll` a
// second, a share `d` of them torn, each torn for `height` of its depth.
const BAND = `
  float yy = (uv.y * 0.5 + 0.5) * p_bands + T * p_scroll;
  float bi = floor(yy);
  float f = fract(yy);
  float h = hash21(vec2(bi, floor(PLAY * 97.0)));
  float torn = step(h, p_d) * step(f, p_height);
  float depth = f / max(p_height, 0.01);`;

/** How far the tape has slipped. d is 0 locked, 1 lost. Strengths are shares of the screen's height. */
export const trackingTear = defineShape({
  name: 'tracking-tear',
  about: 'Tears the picture sideways in slanted bands, more of them the further d is from 0.',
  params: { d: 1, bands: 18, height: 0.45, slant: 0.7, tear: 0.06, scroll: 1, rate: 2 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {${BAND}
  float jitter = hash21(vec2(bi, floor(T * p_rate) + 11.0)) - 0.5;
  float shove = (jitter * 2.0 + (depth - 0.5) * p_slant * 2.0) * p_tear * (0.4 + 0.6 * p_d);
  return vec2(shove * torn, 0.0);
}`,
});

/** The coloured static in the torn bands: speckle in c0, c1 and c2, slanted as the tear is, with a bright edge. */
export const trackingStripes = defineShape({
  name: 'tracking-stripes',
  about: 'Slanted bands of coloured static where the picture is torn: c0, c1 and c2 speckle and a line along each tear.',
  params: { d: 1, bands: 18, height: 0.45, slant: 0.7, scroll: 1, grain: 0.6, cell: 50, rate: 2, lines: 1 },
  glsl: `vec4 shape(vec2 uv) {${BAND}
  float x = uv.x * ASPECT * p_cell + depth * p_slant * 6.0;
  float n = hash21(vec2(floor(x), bi * 17.0 + floor(T * p_rate)));
  float speck = step(1.0 - p_grain, n);
  float pick = hash21(vec2(floor(x) + 5.0, bi * 3.0 + floor(T * p_rate)));
  vec3 col = pick < 0.4 ? c0 : (pick < 0.7 ? c1 : c2);
  // A line along the foot of each torn band, and the speckle above it.
  float line = step(f, 0.1 * p_height);
  return vec4(line > 0.0 ? c0 : col, torn * max(speck, line * p_lines));
}`,
});

/** Four corner brackets and a dot: the frame a camera puts round a face it has focused on. */
export const focusFrame = defineShape({
  name: 'ambient-eighties-focus-frame',
  about: 'Four corner brackets round a face, and a centre dot. c0 the brackets, c1 the dot.',
  params: { half: 0.78, arm: 0.3, thick: 0.08, dot: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_half);
  float edge = abs(max(q.x, q.y)) - p_thick * 0.5;
  float d = max(edge, -min(q.x, q.y) - p_arm);
  float dotD = length(uv) - p_dot;
  float inkD = d * max(1.0, 0.12 / max(p_thick, 1e-4));
  float a = max(fill(d), fill(dotD));
  vec3 col = dotD < d ? inked(c1, dotD) : inked(c0, inkD);
  return vec4(col, a);
}`,
});

/** A bright line that sweeps the screen once, as the picture locks. pos and width are in screen heights (-1..1). */
export const scanSweep = defineShape({
  name: 'scan-sweep',
  about: 'A thin bright line across the whole screen at height pos, c0 with a c1 edge. Animate pos for a sweep.',
  params: { pos: 0, width: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  float d = abs(uv.y - p_pos) - p_width;
  return vec4(mix(c0, c1, smoothstep(0.0, p_width, abs(uv.y - p_pos))), fill(d));
}`,
});
