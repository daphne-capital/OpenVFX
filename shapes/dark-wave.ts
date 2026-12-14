// Dark-wave shapes: a curved, streaking darkened shadow wake on the floor and a bold curling wave crest of shadow.
import { defineShape } from '../core/define.ts';

/**
 * The darkened shadow wake left along the floor behind the rolling wave: forward-bowing curved front, wispy
 * trailing shadow fingers, longitudinal dark streaks, and clean tendril recession (zero alpha ghosts in flat themes).
 * c0 is the darkened shadow floor (secondary), c1 is the cursed leading crescent (bad), c2 is the shadow-streak veins (accent).
 */
export const shadowWake = defineShape({
  name: 'shadow-wake',
  about: 'A rolling darkened floor shadow swath along +x with a curved front and wispy shadow tail that recedes cleanly; c0 shadow body, c1 leading crescent, c2 streaks.',
  params: { front: 0.5, recede: 0, halfW: 0.62, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float headX = mix(-0.78, 0.76, clamp(p_front, 0.0, 1.0));
  float tailX = mix(-0.80, 0.72, clamp(p_recede * 0.94, 0.0, 1.0));
  if (headX <= tailX + 0.02 || p_recede >= 0.99) return vec4(c0, 0.0);

  float shrink = 1.0 - 0.82 * p_recede * p_recede;
  float yn = uv.y / max(p_halfW * shrink, 0.05);
  float yn2 = min(yn * yn, 2.5);

  // Curved forward-bowing wave front and organically ragged trailing shadow fingers.
  float finger = sin(uv.y * 10.5 + SEED * 6.283) * 0.07 + (fbm(vec2(uv.x * 2.2 + SEED * 5.1, uv.y * 5.2)) - 0.5) * 0.16;
  float frontEdge = headX - 0.16 * yn2 + finger * 0.25;
  float backEdge = tailX + 0.14 * yn2 + finger * (0.45 + 0.55 * p_recede);

  float span = max(frontEdge - backEdge, 0.001);
  float sx = clamp((uv.x - backEdge) / span, 0.0, 1.0);
  // Broadest just behind the rolling front, tapering organically into trailing shadow wisps (no bottle-neck).
  float taper = pow(max(sx, 0.001), 0.46) * (0.88 + 0.12 * sin(sx * 3.1415926));
  float wEdge = p_halfW * shrink * (0.18 + 0.82 * taper) + finger * 0.34 * shrink;

  // Smooth intersection of front arc, receding tail, and wavy lateral shadow borders.
  float dX = max(uv.x - frontEdge, backEdge - uv.x);
  float dY = abs(uv.y) - max(wEdge, 0.0);
  float d = max(dX, dY);
  // Smooth corner rounding where lateral edges meet the curved front and tail.
  float corner = length(max(vec2(dX, dY), vec2(0.0)));
  d = min(d, 0.0) + corner - 0.05 * shrink;

  // Late organic breakup as the floor lightens back to normal near p_recede -> 1.
  float dissolve = smoothstep(0.55, 1.0, p_recede) * (0.18 + 0.22 * vnoise(vec2(uv.x * 4.5, uv.y * 6.5) + SEED * 7.1));
  d += dissolve;

  float edgeMask = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float bodyFill = fill(d) * edgeMask;
  float rimGlow = EDGE * p_bloom * 0.38 * halo(max(d, 0.0), 0.12) * edgeMask;
  float cover = max(bodyFill, rimGlow);

  // Longitudinal shadow-flow streaks along +x plus an inner accent rim cleanly inside the toon ink outline.
  float streak = fbm(vec2(uv.x * 2.2 - U * 2.4 + SEED * 4.3, uv.y * 6.8 + SEED * 2.1));
  float veinLine = smoothstep(0.46, 0.72, streak) * 0.82;
  float outerRim = smoothstep(-0.24, -0.04, d) * 0.78;
  float leadArc = smoothstep(-0.24, -0.02, uv.x - frontEdge) * (1.0 - p_recede * 0.75);

  vec3 darkFloor = c0 * (0.24 + 0.24 * streak);
  vec3 withStreaks = mix(darkFloor, c2 * 0.9, clamp(max(veinLine * 0.78, outerRim * 0.75), 0.0, 1.0));
  vec3 finalFill = mix(withStreaks, c1, clamp(leadArc * 0.92, 0.0, 1.0));
  vec3 filledCol = inked(finalFill, d);
  vec3 glowCol = mix(c2, c1, clamp(leadArc, 0.0, 1.0));
  vec3 rgb = mix(glowCol, filledCol, clamp(bodyFill / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A bold, low, forward-leaning curling crest of dark smoke and shadow rolling along +x.
 * c0 is the rolling dark shadow body (secondary), c1 is the glowing cursed curling lip (bad), c2 is the spectral curl veins (accent).
 */
export const darkWaveFront = defineShape({
  name: 'dark-wave-front',
  about: 'A forward-leaning curling crest of dark smoke and shadow; c0 rolling shadow body, c1 leading bad-role crest lip, c2 curling accent highlights.',
  params: { scale: 1, curl: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = p_scale;
  if (sc <= 0.015) return vec4(c0, 0.0);
  vec2 q = uv / sc;

  // Shear the upper crest boldly forward along +x for an unmistakable breaking/curling wave hook.
  float lift = smoothstep(-0.45, 0.60, q.y);
  vec2 w = vec2(q.x - 0.34 * p_curl * lift, q.y);

  // Rolling lower billow + rear shadow slope + hooked forward curling crest tip.
  float billow = length(vec2((w.x + 0.12) * 1.02, (w.y + 0.08) * 1.18)) - 0.56;
  float rearSlope = length(vec2((q.x + 0.42) * 0.78, (q.y + 0.28) * 1.55)) - 0.46;
  vec2 lipPos = q - vec2(0.28 + 0.16 * p_curl, 0.30);
  float lip = length(vec2(lipPos.x * 1.05, lipPos.y * 1.55)) - 0.36;
  float dRaw = min(min(billow, rearSlope), lip);

  // Deep concave hollow carved underneath the curling forward lip so the overhang silhouette pops cleanly.
  float hollow = length(q - vec2(0.50 + 0.10 * p_curl, -0.18)) - 0.38;
  dRaw = max(dRaw, -hollow);

  // Animated rolling shadow smoke edge.
  float turb = (fbm(q * 3.2 - vec2(U * 4.2, U * 1.3) + vec2(SEED * 6.1, SEED * 2.3)) - 0.5) * 0.16;
  float d = (dRaw + turb) * sc;

  float edgeMask = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float bodyFill = fill(d) * edgeMask;
  float haloA = EDGE * p_bloom * 0.55 * halo(max(d, 0.0), 0.16) * edgeMask;
  float cover = max(bodyFill, haloA);

  // Deep shadowed core (darkened c0), vivid bad-role curling crest lip (c1), and bold curling accent streaks (c2).
  float leadLip = smoothstep(0.02, 0.44, q.x) * smoothstep(-0.28, 0.0, d / max(sc, 0.05));
  float topCurl = smoothstep(-0.04, 0.48, q.y) * smoothstep(-0.32, 0.36, q.x);
  float swirl = fbm(q * 3.8 - vec2(U * 4.6, -U * 2.0) + SEED * 3.7);

  vec3 bodyCol = c0 * (0.28 + 0.42 * swirl);
  bodyCol = mix(bodyCol, c2, clamp(topCurl * 0.84 + smoothstep(0.56, 0.78, swirl) * 0.55, 0.0, 1.0));
  bodyCol = mix(bodyCol, c1, clamp(leadLip * 0.96, 0.0, 1.0));
  vec3 filledCol = inked(bodyCol, d);
  vec3 glowCol = mix(c2, c1, clamp(smoothstep(-0.1, 0.35, q.x), 0.0, 1.0));
  vec3 rgb = mix(glowCol, filledCol, clamp(bodyFill / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
