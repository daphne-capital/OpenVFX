// Shapes for a text caret: the insertion bar itself and the baseline it stands on.
// Both are solid at every moment (the blink is the layer's alpha, which flat themes turn into thinning), and they
// read U never: nothing here animates by itself.
import { defineShape } from '../core/define.ts';

/**
 * A thin upright bar with softly rounded ends and a lighter heart. width and height are half-sizes as fractions of
 * the quad's half-size; width is also what a flat theme thins as the bar fades.
 */
export const caretBar = defineShape({
  name: 'tech-terminals-caret-bar',
  about:
    'An upright bar with rounded ends: c0 the body, c1 the lighter heart along its middle. width and height are half-sizes ' +
    'as fractions of the quad half-size. slant leans the top to the right (0 upright). heart is how much of the width the ' +
    'light heart takes (0 none).',
  params: { width: 0.1, height: 0.8, slant: 0, heart: 0.6, bloom: 1 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - p_slant * uv.y, uv.y);
  float r = min(p_width, p_height) * 0.4;
  vec2 e = abs(q) - vec2(p_width - r, p_height - r);
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r;
  // The heart: lighter the deeper inside the bar, never wider than the bar.
  float deep = clamp(-d / max(p_width * max(p_heart, 0.05), 1e-4), 0.0, 1.0);
  vec3 col = mix(c0, c1, p_heart * deep);
  float a = max(fill(d), EDGE * 0.45 * p_bloom * halo(max(d, 0.0), p_width * 1.6 + 0.02));
  float inkD = d * max(1.0, 0.3 / max(p_width, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * The baseline a caret stands on: a line thickest in the middle and tapering to both ends, with small tick marks
 * hanging under it, one to a character cell. Every size is in units (it reads the quad's own size), so the line keeps
 * its real thickness however long it is.
 */
export const caretRule = defineShape({
  name: 'caret-rule',
  about:
    'A horizontal line tapering to both ends (c0) with tick marks hanging under it at a steady spacing (c1). length is its ' +
    'half-length, width its half-thickness, gap the tick spacing and tick the tick length, all in units.',
  params: { length: 1.4, width: 0.035, gap: 0.35, tick: 0.2 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float k = 1.0 / SIZE.y;
  float x = clamp(abs(q.x) / max(p_length, 1e-3), 0.0, 1.0);
  float w = p_width * (1.0 - x * x);
  float dLine = max(abs(q.y) - w, abs(q.x) - p_length);
  float gap = max(p_gap, 0.05);
  float cell = abs(fract(q.x / gap + 0.5) - 0.5) * gap;
  float tw = max(p_width * 0.8, 0.02);
  float th = p_tick * (1.0 - 0.5 * x);
  float dTick = max(max(cell - tw, abs(q.y + w + th * 0.5) - th * 0.5), abs(q.x) - (p_length - tw));
  float aLine = fill(dLine * k);
  float aTick = fill(dTick * k);
  vec3 col = aTick > aLine ? c1 : c0;
  return vec4(col, max(aLine, aTick));
}`,
});
