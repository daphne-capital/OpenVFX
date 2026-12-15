// Custom shapes for cosmic.star-wipe-transition: opening pinpoint star seed and hollowing N-pointed star wipe aperture.
import { defineShape } from '../core/define.ts';

/**
 * Opening pinpoint glint that stretches sharply from a single bright dot into a thin N-pointed star seed.
 * Uses c0 (primary star rays), c1 (secondary outer sheen) and c2 (blazing centre point & core glint).
 */
export const starSeed = defineShape({
  name: 'star-seed',
  about: 'A single bright centre point stretching outward into a thin N-pointed star flare.',
  thin: '',
  params: {
    points: 5.0,
    radius: 0.72,
    sharp: 0.24,
    spin: 0.0,
    bloom: 0.85,
  },
  glsl: `float sdStarSeed(vec2 p, float r, float n, float innerRatio) {
  float an = 3.14159265 / max(n, 3.0);
  float a = atan(p.x, p.y);
  float sector = mod(a + an, 2.0 * an) - an;
  vec2 sp = vec2(abs(sin(sector)), cos(sector)) * length(p);
  vec2 vTip = vec2(0.0, r);
  vec2 vVal = vec2(sin(an), cos(an)) * (r * innerRatio);
  vec2 e = vVal - vTip;
  vec2 w = sp - vTip;
  float h = clamp(dot(w, e) / max(dot(e, e), 1e-5), 0.0, 1.0);
  float sgn = (w.x * e.y - w.y * e.x) > 0.0 ? -1.0 : 1.0;
  return length(w - e * h) * sgn;
}

vec4 shape(vec2 uv) {
  float n = clamp(floor(p_points + 0.5), 4.0, 8.0);
  vec2 p = rot2(p_spin) * (uv * 1.18);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float dStar = sdStarSeed(p, max(p_radius, 0.001), n, clamp(p_sharp, 0.14, 0.75));
  float dDot = length(p) - max(p_radius * 0.28, px * 1.1);
  float d = min(dStar, dDot);

  float minCut = EDGE < 0.2 ? max(2.2 * px, 0.03) : 0.8 * px;
  float cut = step(minCut, p_radius);
  float body = fillw(d, max(p_radius * 0.45, 0.05)) * cut;

  float radial = clamp(length(p) / max(p_radius, 0.01), 0.0, 1.0);
  vec3 innerCol = mix(c2, c0, smoothstep(0.12, 0.65, radial));
  vec3 baseCol = mix(innerCol, c1, smoothstep(0.62, 1.0, radial));
  vec3 inkedCol = inked(baseCol, d * max(1.0, 0.14 / max(p_radius, 0.025)));

  float borderFade = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float glow = EDGE * p_bloom * 0.65 * halo(max(d, 0.0), 0.18) * borderFade * cut;
  float alpha = max(body, glow);
  vec3 glowCol = mix(c0, c2, 0.5);
  vec3 col = mix(glowCol, inkedCol, clamp(body / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * Expanding N-pointed star wipe aperture: grows outward from a solid star and hollows open from the centre
 * so the scene shows cleanly through the expanding star window, disappearing cleanly without broken dots in flat themes.
 * Uses c0 (main wipe band), c1 (outer trailing bevel & facet shadow) and c2 (bright inner reveal edge).
 */
export const starWipeAperture = defineShape({
  name: 'star-wipe-aperture',
  about: 'An expanding N-pointed star wipe band that opens a clear star-shaped window onto the scene.',
  thin: '',
  params: {
    points: 5.0,
    outer: 0.78,
    inner: 0.35,
    sharp: 0.48,
    spin: 0.0,
    bloom: 0.75,
  },
  glsl: `float sdStarN(vec2 p, float r, float n, float innerRatio) {
  float an = 3.14159265 / max(n, 3.0);
  float a = atan(p.x, p.y);
  float sector = mod(a + an, 2.0 * an) - an;
  vec2 sp = vec2(abs(sin(sector)), cos(sector)) * length(p);
  vec2 vTip = vec2(0.0, r);
  vec2 vVal = vec2(sin(an), cos(an)) * (r * innerRatio);
  vec2 e = vVal - vTip;
  vec2 w = sp - vTip;
  float h = clamp(dot(w, e) / max(dot(e, e), 1e-5), 0.0, 1.0);
  float sgn = (w.x * e.y - w.y * e.x) > 0.0 ? -1.0 : 1.0;
  return length(w - e * h) * sgn;
}

vec4 shape(vec2 uv) {
  float n = clamp(floor(p_points + 0.5), 4.0, 8.0);
  // Scale inward so tips and soft bloom never clip the quad borders.
  vec2 p = rot2(p_spin) * (uv * 1.18);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float outerR = max(p_outer, 0.001);
  float innerR = clamp(p_inner, 0.0, outerR);
  float bandThick = outerR - innerR;
  float sharpClamped = clamp(p_sharp, 0.22, 0.78);
  // True perpendicular wall width along the angled star edges (narrower than radial bandThick).
  float wallThick = bandThick * sharpClamped * 0.62;

  float dOuter = sdStarN(p, outerR, n, sharpClamped);
  float hasHole = step(0.008, innerR);
  float dInner = sdStarN(p, max(innerR, 0.001), n, sharpClamped);
  float d = mix(dOuter, max(dOuter, -dInner), hasHole);

  // In flat themes, vanish cleanly before the angled star wall thins into dotted ink or broken pixels.
  float minWall = EDGE < 0.2 ? max(2.1 * px, 0.032) : 0.9 * px;
  float cut = step(minWall, wallThick) * step(1.5 * px, outerR);
  float softFade = EDGE >= 0.2 ? smoothstep(0.006, 0.045, wallThick) : 1.0;
  float body = fillw(d, clamp(wallThick * 2.2, 0.05, 0.45)) * cut * softFade;

  // Tri-colour faceted shading across the wipe band: bright c2 inner reveal rim, c0 blade body, c1 outer facet bevel.
  float an = 3.14159265 / n;
  float a = atan(p.x, p.y);
  float facetSide = step(0.0, mod(a + an, 2.0 * an) - an);
  float across = clamp((length(p) - innerR * sharpClamped) / max(bandThick, 0.02), 0.0, 1.0);
  vec3 blade = mix(c0, c1, clamp(0.18 + 0.42 * facetSide + 0.35 * smoothstep(0.45, 1.0, across), 0.0, 1.0));
  float innerRim = hasHole * (1.0 - smoothstep(0.0, max(0.04, wallThick * 0.45), abs(dInner)));
  float tipRim = 1.0 - smoothstep(0.0, max(0.035, wallThick * 0.35), abs(dOuter));
  blade = mix(blade, c2, clamp(innerRim * 0.85 + tipRim * 0.35, 0.0, 1.0));

  float inkScale = max(1.0, 0.14 / max(wallThick, 0.014));
  vec3 inkedCol = inked(blade, d * inkScale);

  float borderFade = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float glow = EDGE * p_bloom * 0.5 * halo(max(d, 0.0), 0.12) * borderFade * cut * softFade;
  float alpha = max(body, glow);
  vec3 glowCol = mix(c0, c2, 0.45);
  vec3 col = mix(glowCol, inkedCol, clamp(body / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
