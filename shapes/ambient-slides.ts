// Shapes for slide and presentation effects: a blank slide card and a bullet line. Both read the quad's own aspect
// (ASPECT), so they can be drawn in any width and height, and keep their line widths round.
import { defineShape } from '../core/define.ts';

/**
 * A blank slide: a rounded rectangle outline. inset keeps it that far (in half-heights) inside the quad so its glow is
 * not cut off. width and corner are in half-heights too. fill lights the inside along the edge in c1 (soft styles only).
 * A line thinner than about a pixel is gone, so a flat style thins it away instead of fading it.
 */
export const slideCard = defineShape({
  name: 'slide-card',
  about: 'A rounded rectangle line: c0 outer half, c1 inner half. inset, width and corner are in half-heights of the quad; fill lights the inside edge (soft styles).',
  params: { inset: 0.12, width: 0.05, corner: 0.12, fill: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  vec2 h = vec2(ASPECT - p_inset, 1.0 - p_inset) - vec2(p_corner);
  vec2 e = abs(q) - h;
  float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - p_corner;
  float w = max(p_width * 0.5, 0.75 * PIXEL);
  float d = abs(sd) - w;
  float line = max(fill(d), EDGE * 0.55 * p_bloom * halo(max(d, 0.0), p_width * 1.5 + 0.02));
  float lit = EDGE * p_fill * (1.0 - smoothstep(0.0, 0.35, -sd)) * step(sd, 0.0);
  float a = max(line, lit) * mix(step(0.75 * px, w), 1.0, step(0.2, EDGE));
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  return vec4(inked(mix(c0, c1, clamp(0.5 - sd / max(p_width, 0.001), 0.0, 1.0)), inkD), a);
}`,
});

/**
 * One line of a list: a round bullet dot at the left and a capsule bar for the text. thick is the bar's half-thickness
 * and dot the dot's radius, both as shares of the quad's half-height; a dot of 0 leaves the bar alone, from the left edge
 * (a heading). c0 is the bar, c1 the dot, c2 a lighter band along the top of the bar.
 */
export const slideBar = defineShape({
  name: 'slide-bar',
  about: 'A bullet dot and a capsule bar: c0 bar, c1 dot, c2 light band on the bar. thick and dot are shares of the quad half-height; 0 dot leaves a bare bar.',
  params: { thick: 0.55, dot: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float r = max(p_thick, 0.8 * PIXEL);
  float hasDot = step(0.01, p_dot);
  float dr = max(p_dot, 1.1 * PIXEL * hasDot);
  float xa = -ASPECT + 0.3 + hasDot * (2.0 * dr + 0.35 * dr + 0.2) + r;
  float xb = ASPECT - 0.3 - r;
  float dBar = length(q - vec2(clamp(q.x, xa, max(xa, xb)), 0.0)) - r;
  float dDot = length(q - vec2(-ASPECT + 0.3 + dr, 0.0)) - dr;
  float d = mix(dBar, min(dBar, dDot), hasDot);
  float inDot = hasDot * step(dDot, dBar);
  vec3 bar = mix(c0, c2, 0.55 * smoothstep(0.0, r * 0.9, q.y));
  return vec4(inked(mix(bar, c1, inDot), d), fill(d));
}`,
});
