// Air-cushion ring for mid-air jumps: an expanding pressure ripple tilted in perspective under the feet.
import { defineShape } from '../core/define.ts';

/**
 * A flat ring of disturbed air rippling outward under a jumping character's feet.
 * The front rim (uv.y < 0) carries slightly more weight for perspective depth, gentle pressure gusts
 * modulate thickness round the loop, and an optional inner echo ripple chases the main wave.
 * Dissolves cleanly by shrinking p_width to zero so flat and pixel themes leave no ghost.
 */
export const airRing = defineShape({
  name: 'air-ring-2',
  about: 'An expanding air-pressure ring with soft gust thickness variation, subtle front-edge weight and an inner echo ripple.',
  params: { radius: 0.72, width: 0.14, echo: 0.45, ripples: 3, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float phase = PLAY * 6.2831853 + U * 1.4;
  float gust = 0.84 + 0.16 * sin(ang * p_ripples + phase) * cos(ang * 2.0 - phase * 0.7);
  // Front edge (uv.y < 0) reads slightly thicker and brighter for a tilted mid-air floor feel.
  float front = clamp(0.5 - 0.5 * (uv.y / max(r, 0.05)), 0.0, 1.0);
  float wMain = p_width * gust * (0.86 + 0.28 * front);
  float dMain = abs(r - p_radius) - wMain * 0.5;

  float rEcho = max(0.06, p_radius * 0.62);
  float wEcho = p_width * 0.45 * p_echo * (0.9 + 0.2 * front);
  float dEcho = abs(r - rEcho) - wEcho * 0.5;

  float mainOn = smoothstep(0.002, 0.014, wMain);
  float echoOn = smoothstep(0.004, 0.018, wEcho);
  float sMain = fill(dMain) * mainOn;
  float sEcho = fillw(dEcho, max(wEcho * 2.0, 0.04)) * echoOn * 0.72;
  float solid = max(sMain, sEcho);

  // Soft air glow fades smoothly before the quad edge so it never clips into flat sides.
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
  float glowMain = EDGE * p_bloom * 0.62 * halo(max(dMain, 0.0), wMain * 2.1 + 0.07) * mainOn;
  float glowEcho = EDGE * p_bloom * 0.35 * halo(max(dEcho, 0.0), wEcho * 2.0 + 0.05) * echoOn;
  float cover = clamp(max(solid, max(glowMain, glowEcho) * edgeFade), 0.0, 1.0);

  // Hot crest along the ring centre line, primary body, and secondary outer rim and echo ripple.
  float coreBand = 1.0 - clamp(abs(r - p_radius) / max(wMain * 0.55, 0.001), 0.0, 1.0);
  vec3 rimRgb = mix(c2, c0, smoothstep(0.0, 0.55, coreBand));
  vec3 mainRgb = mix(rimRgb, c1, clamp((coreBand - 0.15) * (0.78 + 0.28 * front), 0.0, 1.0));
  vec3 echoRgb = mix(c2, c0, 0.18 + 0.14 * front);
  // Keep ink outlines only while the ring is wide enough not to turn solid ink in flat themes.
  float inkAmt = smoothstep(0.055, 0.11, wMain);
  vec3 inkedMain = mix(mainRgb, inked(mainRgb, dMain), inkAmt);
  vec3 solidRgb = mix(echoRgb, inkedMain, clamp(sMain / max(solid, 0.0001), 0.0, 1.0));
  vec3 glowRgb = mix(c2, c0, 0.45);
  vec3 rgb = mix(glowRgb, solidRgb, clamp(solid / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
