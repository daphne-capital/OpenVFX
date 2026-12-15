// Shapes for area lightning storms: scorched ground impact marks and an ambient crackling static field.
import { defineShape } from '../core/define.ts';

/**
 * A scorched ground mark left where a lightning bolt lands: a charred jagged crater with glowing radial cracks
 * that cool from c1 (hot) -> c0 (primary) -> darkened c2 (secondary) and shrink cleanly away.
 */
export const scorchMark = defineShape({
  name: 'scorch-mark',
  about: 'A jagged charred ground mark with glowing cracks that cool and shrink away cleanly.',
  params: { size: 1, heat: 1, cracks: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float s = clamp(p_size, 0.0, 1.0);
  if (s <= 0.03) return vec4(0.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float seedRow = floor(fract(SEED) * 89.0);

  // Irregular jagged charred crater silhouette (stays inside 0.84 so halos never touch the quad border).
  float seg = (ang / 6.2831853 + 0.5) * 12.0;
  float i0 = floor(seg);
  float f = seg - i0;
  float n0 = hash21(vec2(mod(i0, 12.0), seedRow));
  float n1 = hash21(vec2(mod(i0 + 1.0, 12.0), seedRow));
  float jag = mix(n0, n1, f);
  float rad = (0.6 + 0.2 * jag) * s;
  float dChar = r - rad;

  // Radial glowing cracks splitting out from the strike pit.
  float nCracks = max(3.0, floor(p_cracks + 0.5));
  float aShift = ang + SEED * 6.2831853 + 0.28 * sin(r * 10.0 + seedRow);
  float sector = abs(fract(aShift * nCracks / 6.2831853) - 0.5) * 2.0;
  float crackDist = sector * max(r, 0.08) * (3.14159 / nCracks);
  float crackW = (0.06 + 0.04 * (1.0 - r / max(rad, 0.05))) * s;
  float dCrack = max(crackDist - crackW, r - rad * 0.94);

  // Hot glowing pit at the centre where the bolt struck.
  float dCore = r - 0.34 * s;
  float heat = clamp(p_heat, 0.0, 1.5);

  float charFill = fill(dChar);
  float crackFill = fillw(dCrack, 0.14) * charFill;
  float coreFill = fill(dCore) * charFill;

  vec3 charred = mix(c2, INK, 0.52);
  vec3 ember = mix(c2, c0, clamp(heat * 0.9 + 0.2, 0.0, 1.0));
  vec3 crackHot = mix(ember, c1, clamp(heat * 0.72, 0.0, 0.85));
  vec3 hot = mix(c0, c1, clamp(0.45 + heat * 0.55, 0.0, 1.0));
  vec3 col = mix(charred, crackHot, max(crackFill, coreFill * 0.85) * clamp(heat * 1.15 + 0.15, 0.0, 1.0));
  col = mix(col, hot, coreFill * clamp(0.45 + heat * 0.65, 0.0, 1.0));
  col = inked(col, dChar);

  // Soft themes spill a fading warm glow around the hot crater, tapered to zero before the quad border.
  float edgeFade = 1.0 - smoothstep(0.82, 0.96, r);
  float glowA = EDGE * clamp(heat * 0.62, 0.0, 0.9) * s * halo(max(dCore, 0.0), 0.38 * s) * edgeFade;
  float alpha = max(charFill * mix(1.0, 0.78 + 0.22 * clamp(heat, 0.0, 1.0), EDGE), glowA);
  vec3 glowRgb = mix(c0, c1, clamp(heat * 0.55, 0.0, 0.65));
  vec3 rgb = mix(glowRgb, col, clamp(charFill / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * An ambient crackling ground field: crisp jagged static arcs flickering intermittently across a circular ground
 * zone between lightning strikes. Periodic in U (0..1) and seeded with PLAY so loop boundaries have zero seam.
 */
export const crackleField = defineShape({
  name: 'crackle-field',
  about: 'Faint intermittent jagged electric arcs flickering across a circular ground area, seamless across loops.',
  params: { strength: 1, radius: 0.84 },
  glsl: `float segD(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float str = clamp(p_strength, 0.0, 2.0);
  if (str <= 0.01) return vec4(0.0);
  float r = length(uv);
  float lim = clamp(p_radius, 0.3, 0.9);
  float play = floor(fract(PLAY) * 83.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Five short jagged 3-segment static filaments jumping periodically over U (16 steps/loop -> seamless at U=0/1).
  float dArc = 9.0;
  float arcLit = 0.0;
  float arcHalfW = max(mix(0.019, 0.013, EDGE), 0.85 * PIXEL);
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float tick = mod(floor(U * 16.0 + fk * 3.0), 16.0);
    float phase = fract(U * 16.0 + fk * 3.0);
    float on = step(0.36, hash21(vec2(tick + fk * 19.0, play + 1.0)));
    float env = on * sin(phase * 3.14159265);
    if (env > 0.08) {
      float a0 = hash21(vec2(tick + fk * 7.0, play + 5.0)) * 6.2831853;
      float rad0 = (0.12 + 0.66 * sqrt(hash21(vec2(tick + fk * 11.0, play + 9.0)))) * lim;
      vec2 p0 = vec2(cos(a0), sin(a0)) * rad0;
      float dirA = hash21(vec2(tick + fk * 13.0, play + 17.0)) * 6.2831853;
      vec2 dvec = vec2(cos(dirA), sin(dirA));
      vec2 perp = vec2(-dvec.y, dvec.x);
      float alen = (0.18 + 0.16 * hash21(vec2(tick + fk * 17.0, play + 23.0))) * lim;
      float k1 = (hash21(vec2(tick, play + fk + 31.0)) - 0.5) * 0.14;
      float k2 = (hash21(vec2(tick + 5.0, play + fk + 43.0)) - 0.5) * 0.14;
      vec2 p1 = p0 + dvec * (alen * 0.34) + perp * k1;
      vec2 p2 = p0 + dvec * (alen * 0.68) + perp * k2;
      vec2 p3 = p0 + dvec * alen;
      float d = min(min(segD(uv, p0, p1), segD(uv, p1, p2)), segD(uv, p2, p3)) - arcHalfW;
      if (d < dArc) {
        dArc = d;
        arcLit = env;
      }
    }
  }

  // Subtle charged perimeter ring: soft glow in neon, crisp segmented static ticks in toon and pixel.
  float ringW = max(0.02, 0.85 * PIXEL);
  float dRing = abs(r - lim * 0.94) - ringW * 0.5;
  float ang = atan(uv.y, uv.x);
  float dash = smoothstep(0.15, 0.35, sin(ang * 10.0 + U * 6.2831853));
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, r);

  // In flat themes keep arcs solid (no alpha dither into checkerboards) while active.
  float flatEnv = step(0.28, arcLit);
  float arcSolid = fillw(dArc, 0.06) * mix(flatEnv, arcLit, EDGE) * step(0.02, str);
  float arcGlow = EDGE * halo(max(dArc, 0.0), 0.06) * arcLit * 0.85 * edgeFade;
  float ringSoft = EDGE * halo(max(dRing, 0.0), 0.09) * 0.24 * (0.65 + 0.35 * dash) * edgeFade;
  float ringFlat = (1.0 - EDGE) * fillw(dRing, 0.08) * step(0.6, dash) * step(0.45 * px, ringW) * 0.82;

  float gain = min(1.0, mix(0.95, 0.65, EDGE) * str);
  float solid = max(arcSolid, ringFlat * min(1.0, str));
  float alpha = clamp(max(solid * gain, max(arcGlow, ringSoft) * gain), 0.0, 0.95);
  vec3 col = mix(c0, c1, clamp(max(arcSolid * 0.9, arcGlow * 0.75), 0.0, 1.0));
  vec3 rgb = mix(c2, col, clamp(max(arcSolid, arcGlow) / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
