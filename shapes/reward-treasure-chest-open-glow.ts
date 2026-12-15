// Shapes for reward.treasure-chest-open-glow: a glowing oak lid seam that widens into a treasure dome, and shivering
// iron hinge pins spaced along the lid line.
import { defineShape } from '../core/define.ts';

/**
 * The glowing gap between chest base and oak lid: begins as a narrow horizontal slit of warm light and swells into an
 * arched treasure dome as the lid flies open. c0 is the main gold light, c1 the rich rim edge, c2 the hot inner seam.
 */
export const chestSeam = defineShape({
  name: 'reward-treasure-chest-open-glow-chest-seam',
  about: 'A horizontal chest lid seam that widens into an arched bloom of treasure light.',
  params: {
    halfW: 0.68,
    gap: 0.07,
    dome: 0.22,
    bloom: 0.9,
  },
  glsl: `vec4 shape(vec2 uv) {
  float hw = max(p_halfW, 0.05);
  float cx = clamp(uv.x, -hw, hw);
  float xn = clamp(abs(uv.x) / hw, 0.0, 1.0);
  // Lid opens upward: an arched dome rises above the seam while the lower lip stays flatter.
  float arch = p_dome * (1.0 - xn * xn);
  float midY = 0.35 * arch;
  float halfH = max(p_gap, 0.008) + 0.5 * arch;
  vec2 q = vec2(uv.x - cx, (uv.y - midY) / max(halfH, 0.01));
  float dNorm = length(vec2(uv.x - cx, uv.y - clamp(uv.y, midY - halfH, midY + halfH)));
  // Smooth capsule-arch SDF in uv units.
  float dx = abs(uv.x) - hw;
  float dy = abs(uv.y - midY) - halfH;
  float d = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);
  float bodyA = fill(d);

  // Soft outer glow fading completely before the quad edge so it never clips.
  float edgeFade = (1.0 - smoothstep(0.8, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.8, 0.96, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.68 * halo(max(d, 0.0), 0.2 + p_gap * 1.4) * edgeFade;
  float cover = max(bodyA, glowA);

  // Inner hot core along the centreline of the lid crack, shading out to c0 and c1 at the lip.
  float coreBand = 1.0 - smoothstep(0.0, max(halfH * 0.72, 0.025), abs(uv.y - midY));
  float rimMix = smoothstep(0.35, 1.0, max(xn, abs(uv.y - midY) / max(halfH, 0.02)));
  vec3 fillRgb = mix(mix(c0, c2, coreBand * 0.7), c1, rimMix * 0.55);
  float inkD = d * max(1.0, 0.055 / max(halfH, 0.001));
  vec3 solidRgb = inked(fillRgb, inkD);
  vec3 glowRgb = mix(c1, c0, clamp(1.0 - max(d, 0.0) * 3.0, 0.0, 1.0));
  vec3 rgb = mix(glowRgb, solidRgb, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Evenly spaced iron hinge brackets and glinting pins along the chest lid line. `count` sets how many hinges sit
 * across the seam (1..5), `pin` scales their size, and `flare` brightens the pin glint as the lid breaks open.
 */
export const chestHinges = defineShape({
  name: 'chest-hinges',
  about: 'Riveted iron hinge straps and glinting pins spaced evenly across a chest lid seam.',
  params: {
    count: 3,
    span: 0.62,
    pin: 0.085,
    flare: 0.6,
    bloom: 0.8,
  },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(1.0, floor(p_count + 0.5));
  float stepX = n > 1.5 ? (2.0 * p_span) / (n - 1.0) : 1.0;
  float idx = n > 1.5 ? clamp(floor((uv.x + p_span) / stepX + 0.5), 0.0, n - 1.0) : 0.0;
  float hx = n > 1.5 ? -p_span + idx * stepX : 0.0;
  vec2 q = uv - vec2(hx, 0.0);

  // Iron hinge strap (rounded upright bar) and bright diamond rivet pin at its centre.
  float strapW = p_pin * 0.65;
  float strapH = p_pin * 1.45;
  vec2 bs = abs(q) - vec2(strapW, strapH);
  float dStrap = length(max(bs, 0.0)) + min(max(bs.x, bs.y), 0.0) - p_pin * 0.14;
  float dPin = (abs(q.x) + abs(q.y)) * 0.85 - p_pin * (0.58 + 0.25 * p_flare);

  // Cross-star gleam on each hinge pin when the lid shivers and pops.
  float starLen = p_pin * (1.2 + 1.4 * p_flare);
  float starThk = p_pin * 0.18;
  float dCross = min(
    max(abs(q.x) - starLen, abs(q.y) - starThk),
    max(abs(q.y) - starLen, abs(q.x) - starThk)
  );

  float strapA = fill(dStrap / max(p_pin * 1.5, 0.01));
  float pinA = fill(dPin / max(p_pin * 1.2, 0.01));
  float crossA = step(0.05, p_flare) * fill(dCross / max(p_pin * 1.3, 0.01)) * clamp(p_flare, 0.0, 1.0);
  float solidA = max(max(strapA, pinA), crossA);

  float edgeFade = (1.0 - smoothstep(0.8, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.8, 0.96, abs(uv.y)));
  float glowA = EDGE * p_bloom * 0.58 * p_flare * halo(max(dPin, 0.0), p_pin * 2.2 + 0.04) * edgeFade;
  float cover = max(solidA, glowA);

  vec3 strapRgb = inked(c1, dStrap * max(1.0, 0.05 / max(strapW, 0.001)));
  vec3 pinRgb = mix(c0, c2, 0.55 * clamp(p_flare, 0.0, 1.0));
  vec3 solidRgb = mix(strapRgb, pinRgb, clamp(max(pinA, crossA), 0.0, 1.0));
  vec3 rgb = mix(c0, solidRgb, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
