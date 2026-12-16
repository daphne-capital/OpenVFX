// Shapes for a lecture-hall projector: the cone of light and the lit slide it ends on. Both share one layout in the
// quad (-1..1): the lens sits at the upper left, the beam leaves it tilted down by p_tilt with a half-angle of p_spread
// and ends on the slide's plane, a vertical line at x = 0.3. Both are drawn in the same quad, so they line up.
import { defineShape } from '../core/define.ts';

/**
 * The cone of light from the lens to the slide's plane. In soft themes a see-through gradient with luminous shafts
 * drifting across it: hot along the axis, tinted toward the edges. In flat themes (EDGE under 0.2, which cannot draw
 * see-through paint) solid rays with gaps between them, alternating the first and third colour, so the room still shows
 * between them. `lit` is how much of the throw is cast (1 whole, 0 none): the beam draws in and out of the lens.
 */
export const projectorBeam = defineShape({
  name: 'projector-beam',
  about: 'A cone of projector light from a lens at the upper left to a vertical plane: a see-through gradient with shafts, or solid rays in flat themes.',
  params: { tilt: 0.3, spread: 0.24, shafts: 5, haze: 1, lit: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.76, 0.42);
  float len = 1.06 * p_lit;
  float r = length(q);
  // Angle from the beam's axis: the axis leaves the lens tilted down by p_tilt.
  float rel = atan(q.y, q.x) + p_tilt;
  float d = max(max((abs(rel) - p_spread) * r, q.x - len), -q.x);
  float across = clamp(rel / p_spread * 0.5 + 0.5, 0.0, 1.0);
  float axis = 1.0 - clamp(abs(rel) / p_spread, 0.0, 1.0);
  float along = clamp(q.x / max(len, 0.01), 0.0, 1.0);
  float shafts = max(p_shafts, 1.0);

  if (EDGE < 0.2) {
    // Solid rays: each of the shafts is a band whose width scales with haze, with a gap beside it.
    float cellW = 2.0 * p_spread * r / shafts;
    float band = fract(across * shafts);
    float halfBand = clamp(0.16 + 0.14 * p_haze, 0.14, 0.4);
    float dRay = (abs(band - 0.5) - halfBand) * cellW;
    float dd = max(d, dRay);
    float odd = mod(floor(across * shafts), 2.0);
    vec3 col = inked(mix(c0, c2, odd), dd * max(1.0, 0.12 / max(cellW * halfBand, 1e-4)));
    return vec4(col, fill(dd) * step(0.03, p_lit) * step(0.08, r));
  }

  // Soft: luminous volumetric shafts drifting across the cone (a whole number cross per loop, so it closes).
  float ripple = 0.5 + 0.5 * sin((across * shafts + U * 2.0) * 6.2831853);
  float coneFade = smoothstep(0.0, 0.18, axis);
  float falloff = 1.15 - 0.45 * along;
  float a = fill(d) * (0.62 * p_haze) * (0.5 + 0.5 * coneFade) * falloff * mix(1.0, 0.35 + 0.65 * ripple, 0.72);
  vec3 shaftCol = mix(c2, c0, smoothstep(0.22, 0.72, axis) * (0.45 + 0.55 * ripple));
  vec3 col = mix(shaftCol, c1, 0.32 * axis * axis * (1.0 - 0.6 * along));
  return vec4(col, clamp(a, 0.0, 0.92) * step(0.03, p_lit));
}`,
});

/**
 * The slide on the wall where the beam ends: a lit page with a title bar and either a picture, bullet lines or text
 * beside a block. `slides` slides are shown one after another over the layer's loop; each begins with a click (a flare
 * round the page) and then types its lines in. Page in c0, text in c1, title and picture in c2.
 */
export const projectorSlide = defineShape({
  name: 'projector-slide',
  about: 'A lit slide at the end of a projector beam: a page with a title and lines that type in, changing at each click.',
  params: { tilt: 0.3, spread: 0.24, slides: 3, lines: 5, glow: 1, lit: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float upY = 0.42 + 1.06 * tan(p_spread - p_tilt);
  float loY = 0.42 + 1.06 * tan(-p_tilt - p_spread);
  float sh = max((upY - loY) * 0.46 * p_lit, 0.001);
  float sw = max(min(0.28, 1.25 * sh), 0.001);
  vec2 c = vec2(0.3 + sw, (upY + loY) * 0.5);
  vec2 lp = (uv - c) / vec2(sw, sh);
  vec2 b = abs(uv - c) - vec2(sw, sh);
  float dRect = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);

  float n = max(p_slides, 1.0);
  float idx = floor(U * n);
  float f = fract(U * n);
  float lay = mod(idx + floor(PLAY * 3.0), 3.0);
  float click = exp(-f * 9.0) * p_glow;
  float grow = clamp(0.25 + f * 4.5, 0.0, 1.0);

  // Title bar along the top, typed first.
  float r = (1.0 - lp.y) * 0.5;
  float tLen = mix(0.75, 0.95, step(0.5, lay)) * grow;
  float dTitle = max(abs(r - 0.15) * 2.0 * sh - 0.048 * sh * 2.0, max(-0.86 - lp.x, lp.x - (-0.86 + 1.72 * tLen)) * sw);

  // Body lines: rows below the title, each typed a little after the one above, left to right.
  float lines = max(p_lines, 1.0);
  float rr = clamp((r - 0.3) / 0.66, 0.0, 0.9999);
  float k = floor(rr * lines);
  float v = fract(rr * lines);
  float bodyOn = step(0.3, r) * step(0.5, lay);
  float lineLen = (0.35 + 0.6 * hash21(vec2(k, idx + PLAY * 17.0))) * mix(1.0, 0.5, step(1.5, lay));
  float g2 = clamp(f * 5.0 - k * 0.2, 0.0, 1.0);
  float dRow = max((abs(v - 0.5) - 0.28) * 2.0 * sh * 0.66 / lines, max(-0.86 - lp.x, lp.x - (-0.86 + 1.72 * lineLen * g2)) * sw);
  dRow = mix(1.0, dRow, bodyOn);

  // The picture: a disc on the first layout, a block beside the text on the third.
  vec2 pp = lp * vec2(sw, sh);
  float dDisc = length(pp - vec2(0.0, -0.22 * sh)) - 0.46 * sh * grow;
  vec2 bq = abs(pp - vec2(0.5 * sw, -0.2 * sh)) - vec2(0.36 * sw, 0.5 * sh) * grow;
  float dBlock = max(bq.x, bq.y);
  float dPic = mix(1.0, dDisc, step(lay, 0.5));
  dPic = min(dPic, mix(1.0, dBlock, step(1.5, lay)));

  float inside = step(0.0, -dRect - 0.004);
  float header = fillw((r - 0.25) * 2.0 * sh, 0.03) * inside;
  vec3 basePage = mix(c0, c1, 0.32 * step(0.2, EDGE));
  vec3 pageCol = inked(basePage, dRect);
  pageCol = mix(pageCol, c1, max(header, fillw(dRow, 0.04) * inside));
  pageCol = mix(pageCol, c2, max(fillw(dTitle, 0.04), fillw(dPic, 0.05)) * inside);

  float body = fillw(dRect, 0.03);
  float glowA = EDGE * 0.48 * halo(max(dRect, 0.0), 0.04 + 0.09 * click) * min(p_glow, 1.0) * (0.3 + 0.7 * click);
  vec3 haloCol = mix(c1, c2, 0.45 + 0.3 * clamp(click, 0.0, 1.0));
  vec3 col = mix(haloCol, pageCol, body);
  float cover = max(body, glowA);
  return vec4(col, cover * step(0.03, p_lit));
}`,
});
