// Shapes for a cup of coffee seen from above: the cup on its saucer, the dark crema skin, and the pale stripes milk
// draws across it. They share one quad, so the circles they draw line up: radii are fractions of the quad's half size.
import { defineShape } from '../core/define.ts';

/**
 * A cup on a saucer, seen from above, with a handle on the right. c0 is the china, c1 the bright rim and the inside
 * wall's highlight, c2 the painted band round the saucer's edge. The opening is drawn dark: put the crema shape over it.
 */
export const coffeeCup = defineShape({
  name: 'coffee-cup',
  about: 'A cup and saucer from above, with a handle to the right and a dark opening that a drink fills.',
  params: { sr: 0.94, cr: 0.68, ir: 0.606 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dSaucer = r - p_sr;
  float dBody = r - p_cr;
  vec2 hq = uv - vec2(p_cr + 0.12, 0.0);
  vec2 hb = abs(hq) - vec2(0.17, 0.12);
  float dHandle = length(max(hb, 0.0)) + min(max(hb.x, hb.y), 0.0) - 0.05;
  vec2 hh = abs(hq - vec2(0.02, 0.0)) - vec2(0.06, 0.03);
  float dHole = length(max(hh, 0.0)) + min(max(hh.x, hh.y), 0.0) - 0.03;
  dHandle = max(dHandle, -dHole);
  float dCup = min(dBody, dHandle);
  float d = min(dSaucer, dCup);
  vec3 col = mix(c0 * 0.82, c2 * 0.9, smoothstep(p_cr + 0.12, p_cr + 0.14, r));
  // Groove ring on the saucer, just outside the cup.
  col = mix(col, c0 * 0.62, step(abs(r - (p_cr + 0.1)), 0.012) * step(0.0, dBody));
  col = mix(col, c0, step(dCup, 0.0));
  // The cup's wall inside the rim is in shade, with a bright lip.
  float wall = step(r, p_cr - 0.03);
  col = mix(col, c0 * 0.55, wall * step(p_ir, r));
  col = mix(col, c1, step(abs(r - (p_cr - 0.015)), 0.014));
  col = mix(col, c0 * 0.35, step(r, p_ir));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * The surface of an espresso: a dark skin of crema, golden where it is thickest at the rim, flecked with tiny bubbles.
 * c0 is the dark coffee, c2 the golden rim. `thick` is the width of the golden band as a share of the radius.
 */
export const crema = defineShape({
  name: 'crema',
  about: 'The surface of a coffee: dark in the middle, a golden crema band at the rim, with fine flecks.',
  params: { r: 0.606, thick: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float rr = length(uv);
  float d = rr - p_r;
  float rim = smoothstep(p_r * (1.0 - p_thick), p_r, rr);
  float fleck = fbm(uv * 7.0 + PLAY * 9.0);
  float hardE = step(EDGE, 0.2);
  rim = mix(rim, step(0.5, rim), hardE);
  vec3 col = mix(c0 * 0.4, c0 * 0.65, smoothstep(0.0, p_r, rr));
  col = mix(col, c2, rim * 0.9);
  col = mix(col, c2, mix(0.18 * fleck * (1.0 - rim), step(0.72, fleck) * 0.5 * (1.0 - rim), hardE));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * Pale stripes of milk that spread out from where it is poured, like the rays of a tiger: each stripe is a sector
 * round the pour point, bent by `swirl` and wobbled by `warp` so the whole surface marbles. `prog` is how far the
 * milk has spread (0 to 1) and `wid` how much of each sector it fills. c1 is the milk, c2 the edge where it meets
 * the coffee.
 */
export const milkStripes = defineShape({
  name: 'milk-stripes',
  about: 'Pale stripes spreading from a pour point over a disc, bent and marbled by noise.',
  params: { r: 0.606, px: -0.2, py: 0.1, n: 7, swirl: 1.2, warp: 0.55, wid: 0.5, prog: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_px, p_py);
  float r0 = length(q);
  float d = length(uv) - p_r;
  float hard = step(EDGE, 0.2);
  float th = atan(q.y, q.x) / 6.2831853;
  float wob = (fbm(uv * 2.0 + PLAY * 7.0) - 0.5) * p_warp * 0.9;
  float s = (th + p_swirl * 0.1 * r0 / p_r + wob) * p_n;
  float f = abs(fract(s) - 0.5) * 2.0;
  float grow = smoothstep(0.0, 0.3, p_prog);
  float wide = p_wid * grow;
  float aa = max(fwidth(f), 0.002) + EDGE * 0.1;
  float stripe = mix(1.0 - smoothstep(wide - aa, wide, f), step(f, wide), hard);
  float front = p_prog * p_r * 2.4;
  float reach = mix(1.0 - smoothstep(front - 0.1, front, r0), step(r0, front), hard);
  float cov = stripe * reach * fill(d + 0.01);
  vec3 col = mix(c1, c2, smoothstep(0.8, 1.0, f / max(wide, 0.01)) * 0.5 * (1.0 - hard));
  return vec4(col, cov);
}`,
});
