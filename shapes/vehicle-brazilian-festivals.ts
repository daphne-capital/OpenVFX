// Shapes of vehicle.brazilian-festivals: a tall parade float in side view, and the band of shade that slides over the
// asphalt under its skirt.
import { defineShape } from '../core/define.ts';

/**
 * A tall parade float seen from the side, standing on the bottom edge of its quad: two wheels, a painted skirt with a
 * scalloped hem that hangs over them, a deck, stacked tiers and a fan of rays on top. c0, c1 and c2 paint the panels,
 * tiers and trim, so a game's colours reach all of it. The quad is 2 high; x runs over `ASPECT` times that, so the
 * float keeps its proportions at any quad size.
 *
 * `hem` is where the skirt ends (y in -1..1, the ground at -1), `scallop` how deep its curved hem bulges, `sway` how far
 * the hem ripples as the float rolls, `turn` the whole turns the wheels and the ripple make every layer period (an
 * integer, so a loop joins up), `open` how much of the float is built (it is drawn from the ground up to that height).
 */
export const parade = defineShape({
  name: 'parade-float',
  about: 'A side view of a tall parade float: wheels under a painted scalloped skirt, a deck, stacked tiers and a fan of rays.',
  params: { open: 1, hem: -0.84, scallop: 1, sway: 1, turn: 2, panels: 8, tiers: 3 },
  glsl: `vec4 lay(vec4 base, vec3 c, float a) {
  float na = a + base.a * (1.0 - a);
  return vec4((c * a + base.rgb * base.a * (1.0 - a)) / max(na, 0.0001), na);
}
vec4 shape(vec2 uv) {
  float A = ASPECT;
  // A margin of 8% below the ground and at the sides keeps the quad's edge off the wheels and the hem.
  vec2 q = uv * vec2(A, 1.0) * 1.08 - vec2(0.0, 0.08);
  float bw = 0.92 * A;
  float deck = -0.2;
  float top = 0.6;
  float tau = 6.2831853;
  vec4 acc = vec4(0.0);

  // The fan of rays behind the tiers: a half disc, alternate rays in two colours, a rim in the second.
  vec2 fr = q - vec2(0.0, top - 0.02);
  float dFan = max(length(fr) - 0.36, -fr.y - 0.02);
  float ray = step(0.5, fract(atan(fr.y, fr.x) * 7.0 / 3.14159265));
  vec3 fanRgb = mix(c2, c0, ray);
  fanRgb = mix(fanRgb, c1, 1.0 - smoothstep(-0.05, -0.04, dFan));
  acc = lay(acc, inked(fanRgb, dFan), fillw(dFan, 0.3));

  // Wheels: a dark tyre, a lit rim and turning spokes. The skirt is drawn over them.
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -1.0 : 1.0;
    vec2 wr = q - vec2(side * 0.5 * bw, -0.81);
    float dW = length(wr) - 0.18;
    float ang = atan(wr.y, wr.x) + tau * U * p_turn;
    float spoke = 1.0 - step(0.045 / max(length(wr), 0.01), abs(sin(ang * 3.0)));
    vec3 wRgb = c1 * 0.45;
    wRgb = mix(wRgb, c0, 1.0 - smoothstep(-0.06, -0.05, dW));
    wRgb = mix(wRgb, c2, spoke * (1.0 - step(0.0, length(wr) - 0.1)));
    wRgb = mix(wRgb, c1, 1.0 - step(0.035, length(wr)));
    acc = lay(acc, inked(wRgb, dW), fillw(dW, 0.3));
  }

  // Tiers, from the deck up, each narrower than the one under it.
  float tierH = (top - deck - 0.07) / max(p_tiers, 1.0);
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float on = step(fk + 0.5, p_tiers);
    float y0 = deck + 0.07 + fk * tierH;
    float yc = y0 + tierH * 0.5;
    float wk = bw * (0.9 - 0.46 * (fk + 0.5) / max(p_tiers, 1.0));
    float dT = max(abs(q.y - yc) - tierH * 0.5, abs(q.x) - wk);
    vec3 tRgb = mod(fk, 2.0) < 0.5 ? c1 : c0;
    tRgb = mix(tRgb, c2, step(y0 + tierH * 0.78, q.y));
    float cell = 0.3 * bw;
    vec2 dotP = vec2((fract(q.x / cell + 0.5) - 0.5) * cell, q.y - (yc - tierH * 0.1));
    float dDot = length(dotP) - tierH * 0.16;
    tRgb = mix(tRgb, c2, (1.0 - step(0.0, dDot)) * step(q.y, y0 + tierH * 0.74));
    acc = lay(acc, inked(tRgb, dT), fillw(dT, 0.3) * on);
  }

  // The skirt: panels in turn, a curved hem that ripples as the float rolls, a trim along the hem.
  float px = (q.x / bw * 0.5 + 0.5) * p_panels;
  float pi = floor(px);
  float t = abs(fract(px) - 0.5) * 2.0;
  float bulge = sqrt(max(1.0 - t * t, 0.0));
  float wave = sin(tau * (px / p_panels * 1.5 - p_turn * U));
  float hem = max(p_hem - 0.05 * p_scallop * bulge + 0.03 * p_sway * wave, -0.985);
  float flare = 0.93 + 0.07 * clamp((deck - q.y) / 0.7, 0.0, 1.0);
  float dSk = max(max(q.y - deck, (hem - q.y) * 0.8), abs(q.x) - bw * flare);
  float m = mod(pi, 4.0);
  vec3 sRgb = m < 0.5 ? c0 : (m < 1.5 ? c1 : (m < 2.5 ? c0 : c2));
  float trim = 1.0 - step(0.075, q.y - hem);
  sRgb = mix(sRgb, m > 2.5 ? c0 : c2, trim);
  sRgb *= 0.78 + 0.22 * smoothstep(hem, deck, q.y);
  acc = lay(acc, inked(sRgb, dSk), fillw(dSk, 0.3));

  // The deck lip over the skirt's top.
  float dLip = max(abs(q.y - (deck + 0.035)) - 0.04, abs(q.x) - bw * 1.04);
  acc = lay(acc, inked(c2, dLip), fillw(dLip, 0.3));

  // Built from the ground up: everything above the cut is not there yet.
  float cut = mix(-1.0, 1.05, p_open);
  acc.a *= fillw(q.y - cut, 0.3);
  return acc;
}`,
});

/**
 * Shade on the asphalt under a float, for a layer lying on the ground: a footprint ellipse with a band of deeper shade
 * sliding across it, its two edges curved like a skirt's hem, a thin bright line along them. It makes `turns` passes
 * every layer period (an integer, so a loop joins up) and the band is wholly outside the footprint at the wrap. Soft
 * themes draw a soft shadow and band; flat ones, with no see-through paint, draw only diagonal hatching in the band.
 */
export const shadeBand = defineShape({
  name: 'shade-band',
  about: 'A footprint of shade with a curved band of deeper shade sliding across it; hatched where paint cannot be see-through.',
  params: { width: 0.5, turns: 2, curve: 0.5, hatch: 6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 e = uv / vec2(0.92, 0.7);
  float dE = (length(e) - 1.0) * 0.6;
  float reach = 0.92 + p_width * 0.5;
  float c = mix(-reach, reach, fract(U * p_turns));
  float xb = uv.x - c - p_curve * (uv.y * uv.y - 0.15);
  float dB = abs(xb) - p_width * 0.5;
  float inE = fill(dE);
  if (EDGE < 0.2) {
    float hatch = step(0.5, fract((uv.x - uv.y * 1.2) * p_hatch));
    float body = inE * fill(dB) * hatch;
    float edge = inE * stroke(abs(xb) - p_width * 0.5, 0.022);
    vec3 rgb = mix(c1 * 0.7, c2, edge);
    return vec4(rgb, max(body, edge));
  }
  float band = fill(dB);
  float line = stroke(dB, 0.012) * 0.7;
  vec3 rgb = mix(mix(c0, c1 * 0.6, band), c2, line);
  return vec4(rgb, inE * max(0.4 + 0.4 * band, line));
}`,
});
