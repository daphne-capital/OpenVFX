// Scalloped compressed-air puff ring for buff.double-jump-air-puff.
import { defineShape } from '../core/define.ts';

/**
 * A hollow, billowing ring of compressed air with rounded puff lobes around its outer edge, a crisp bright inner
 * pressure rim (c1), a compressed-air body (c0), and a soft outer vanishing haze (c2) that stays strictly outside the
 * hollow centre. On flat/pixel themes (EDGE < 0.2) it draws as a bold cel-shaded scalloped band that disappears
 * cleanly as one piece before breaking into thin wireframes or single-pixel crumbs.
 */
export const airPuffRing = defineShape({
  name: 'air-puff-ring',
  about: 'A hollow billowing ring of compressed air with scalloped puff lobes and an outer vanishing haze.',
  params: { radius: 0.6, width: 0.16, lobes: 8, billow: 0.08, haze: 0.3, bloom: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + SEED * 6.2831853;
  float lobes = max(floor(p_lobes + 0.5), 3.0);
  // Rounded cloud-like air billows on the outer edge, tighter pressure rim on the inside.
  float w1 = 0.5 + 0.5 * sin(ang * lobes);
  float w2 = 0.5 + 0.5 * cos(ang * lobes * 2.0 + 0.7);
  float puff = pow(max(w1, 0.0001), 0.75) * 0.76 + w2 * 0.24;
  float halfW = p_width * 0.5;
  // Scale billow with width so the ring never thins to disconnected slivers at its end.
  float billow = p_billow * clamp(p_width / 0.07, 0.0, 1.0);
  float rIn = max(0.03, p_radius - halfW * (0.82 + 0.24 * (1.0 - puff)));
  float rOut = p_radius + halfW * (0.86 + 0.42 * puff) + billow * puff;
  float midR = 0.5 * (rIn + rOut);
  float bandHalf = max(0.0005, 0.5 * (rOut - rIn));
  float d = abs(r - midR) - bandHalf;
  float inkD = d * max(1.0, 0.14 / max(bandHalf, 0.0001));
  float across = clamp((r - rIn) / max(rOut - rIn, 0.001), 0.0, 1.0);

  if (EDGE < 0.2) {
    // Match solidRing's pixel cutoff using the smaller screen-space step so squashed side-view rings and pixel-art
    // rings stay bold and continuous, then vanish cleanly as one piece when thinned below ~1.5 pixels.
    float stepUv = min(length(dFdx(uv)), length(dFdy(uv)));
    float minHalf = 0.72 * max(stepUv, PIXEL);
    float vis = step(minHalf, halfW) * step(minHalf * 0.85, bandHalf);
    vec3 col = c0;
    col = mix(col, c1, step(across, 0.34));
    col = mix(col, c2, step(0.66, across));
    float cov = stroke(r - midR, max(bandHalf, 0.75 * PIXEL)) * vis;
    return vec4(inked(col, inkD), cov);
  }

  float body = fill(d);
  // Keep the centre strictly hollow: outer haze trails only beyond the ring, glow hugs only the band itself.
  float outMask = smoothstep(rIn, midR, r);
  float hollowMask = smoothstep(max(0.0, rIn - p_width * 0.55 - 0.04), rIn, r);
  float outerHaze = p_haze * outMask * halo(max(d, 0.0), p_width * 1.45 + 0.06);
  float bandGlow = EDGE * 0.38 * p_bloom * hollowMask * halo(max(d, 0.0), p_width * 0.78 + 0.025);
  float a = clamp(max(body, max(outerHaze, bandGlow)), 0.0, 1.0);
  vec3 bodyCol = mix(c1, c0, smoothstep(0.0, 0.44, across));
  bodyCol = mix(bodyCol, c2, smoothstep(0.56, 1.0, across));
  vec3 col = mix(c2, bodyCol, clamp(body + 0.34 * (1.0 - across), 0.0, 1.0));
  return vec4(inked(col, inkD), a);
}`,
});
