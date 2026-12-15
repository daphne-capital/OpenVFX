// The moon jellyfish's two shapes (ambient.plankton): the bell, which squeezes and relaxes, and the fringe of trailing
// tentacles hung under it. Both work in effect units (uv times the layer's half-size) so a part's size changes the
// animal and not its line widths.
import { defineShape } from '../core/define.ts';

/**
 * The bell: a dome with a scalloped margin, four gonad rings in it, shading from c0 (the clear top) to c1 (the
 * rim and the margin), the gonad rings in c2. The margin sits a third of the way up the quad's height from its centre
 * line, so the dome rises above it and the fringe hangs from it. `squeeze` 0 is relaxed and wide, 1 is contracted: the
 * margin narrows and the dome grows taller. `depth` is how tall the dome stands (1 is a half ellipse about two thirds as
 * tall as it is wide, 1.3 a deep helmet). Soft themes draw the bell see-through with a brighter rim; flat themes
 * draw it solid with the ink outline.
 */
export const jellyBell = defineShape({
  name: 'jelly-bell',
  about: 'A jellyfish bell: c0 clear top, c1 rim and margin, c2 gonad rings. Animate squeeze from 0 (relaxed) to 1 (contracted).',
  params: { squeeze: 0, depth: 1, frill: 8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.34);
  float a = 0.78 * (1.0 - 0.3 * p_squeeze);
  float b = 0.5 * p_depth * (1.0 + 0.4 * p_squeeze);
  float ell = (length(vec2(q.x / a, q.y / b)) - 1.0) * min(a, b);
  // Eight (or so) lappets round the margin, hanging a hair below it.
  float lap = 0.05 * (0.5 + 0.5 * cos(q.x / a * 3.14159265 * p_frill));
  float d = max(ell, -(q.y + lap));
  float flat1 = 1.0 - smoothstep(0.1, 0.4, EDGE);
  float rimBand = smoothstep(-0.16, 0.0, d);
  float height = clamp(q.y / b, 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.75, height));
  col = mix(col, c1, rimBand * 0.65);
  // Gonads: two rings seen edge-on, either side of the middle.
  float r = 0.16 * a;
  vec2 g = vec2(abs(q.x) - 0.24 * a, q.y - 0.4 * b);
  float dg = abs(length(g) - r) - max(0.022, 0.6 * PIXEL);
  float gon = fillw(dg, 0.08) * step(ell, -0.04);
  col = mix(col, c2, gon);
  float body = mix(0.58 + 0.34 * rimBand, 1.0, flat1);
  float alpha = fill(d) * max(body, gon);
  col = inked(col, d);
  return vec4(col, alpha);
}`,
});

/**
 * The fringe: tendrils hanging from the top of the quad, `count` of them (up to 8) spread over half-width `spread`,
 * waving with `sway` and travelling `wave` cycles down, plus one thicker, shorter oral arm in the middle. `hang` is the
 * share of the quad's height they have grown. c0 the tendril near the bell fading to c1 at the tip; c2 the oral arm.
 * `width` is the half-width of a tendril in units at the bell.
 */
export const jellyFringe = defineShape({
  name: 'jelly-fringe',
  about: 'Trailing tendrils from the top of the quad with a thicker oral arm: c0 near the bell to c1 at the tip, c2 the arm. Animate wave to ripple them down.',
  params: { sway: 0.3, wave: 0, count: 7, hang: 1, width: 0.045, spread: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float down = SIZE.y - 0.25 - w.y;
  float L = max((2.0 * SIZE.y - 0.4) * p_hang, 1e-3);
  float t = clamp(down / L, 0.0, 1.0);
  float minW = 0.75 * PIXEL * SIZE.y;
  float ripple = min(down, 1.6) / 1.6;
  float dmin = 10.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float x0 = ((fi + 0.5) / max(p_count, 1.0) * 2.0 - 1.0) * p_spread;
    float xc = x0 * (1.0 - 0.15 * t) + p_sway * ripple * sin(down * 2.4 - p_wave * 6.2831853 + fi * 1.7);
    float wd = max(p_width * (1.0 - 0.85 * t), minW);
    float di = abs(w.x - xc) - wd;
    dmin = min(dmin, di + 10.0 * step(p_count, fi + 0.5));
  }
  float dt = max(max(dmin, down - L), -down);
  // The oral arm: thicker, a little over half as long, frilled by a slower wave.
  float La = 0.55 * L;
  float xa = 0.5 * p_sway * ripple * sin(down * 3.1 - p_wave * 6.2831853 + 0.6);
  float wa = max(p_width * 3.2 * (1.0 - 0.55 * clamp(down / La, 0.0, 1.0)), minW);
  float da = max(max(abs(w.x - xa) - wa, down - La), -down);
  float tendril = fillw(dt, 0.08);
  float arm = fillw(da, 0.12);
  vec3 col = mix(c0, c1, smoothstep(0.0, 1.0, t));
  col = mix(col, c2, arm);
  return vec4(col, max(tendril * (1.0 - 0.45 * t * smoothstep(0.1, 0.4, EDGE)), arm));
}`,
});
