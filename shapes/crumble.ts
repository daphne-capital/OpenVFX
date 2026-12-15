// Fracture cracks for breaking stone: jagged radial fissures with short side forks and a subtle fractured stone
// silhouette that shoot outward across a stone block, pillar or statue before it breaks apart.
import { defineShape } from '../core/define.ts';

/**
 * Jagged fracture cracks shooting out from an off-centre fault point across a breaking stone block.
 * `reach` 0..1 extends the cracks outward; `width` controls fissure thickness in uv units (take to 0 to end
 * cleanly on flat themes without alpha ghosts); `rays` is the number of main crack arms (3..6); `split` 0..1
 * widens and brightens the inner seam right as the stone gives way; `plate` 0..1 draws a fractured stone
 * silhouette behind the fissures so the cracking block reads even against an empty background.
 * c0 is the bright fracture seam, c1 the cracked stone rim, c2 the deep shadow fissure/facet.
 */
export const stoneCracks = defineShape({
  name: 'stone-cracks',
  about: 'Jagged branching fracture cracks shooting across a stone block before it breaks apart.',
  params: {
    reach: 1,
    width: 0.068,
    rays: 6,
    split: 0,
    plate: 0.72,
    bloom: 0.65,
  },
  glsl: `float crackSeg(vec2 p, vec2 a, vec2 b, out float along) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  along = h;
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float s0 = 5.0 + fract(SEED) * 73.0;
  vec2 orig = vec2(hash21(vec2(s0, 1.3)) - 0.5, hash21(vec2(s0, 2.7)) - 0.5) * 0.14;
  float reach = clamp(p_reach, 0.0, 1.0);
  float baseW = max(p_width, 0.0);
  float rayCount = clamp(floor(p_rays + 0.5), 3.0, 6.0);

  // Track signed distance to the outer fissure (dOuter) and the bright inner seam (dCore).
  float dOuter = 1e3;
  float dCore = 1e3;
  float dGlow = 1e3;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float live = fi < rayCount ? 1.0 : 0.0;
    float h0 = hash21(vec2(s0 + 11.0, fi * 5.0 + 1.0));
    float h1 = hash21(vec2(s0 + 23.0, fi * 5.0 + 2.0));
    float h2 = hash21(vec2(s0 + 37.0, fi * 5.0 + 3.0));
    float h3 = hash21(vec2(s0 + 51.0, fi * 5.0 + 4.0));

    float ang = (fi + 0.42 * (h0 - 0.5)) * (6.2831853 / rayCount) + fract(SEED) * 6.2831853;
    vec2 dir = vec2(cos(ang), sin(ang));
    vec2 perp = vec2(-dir.y, dir.x);
    float maxLen = (0.64 + 0.20 * h1) * reach;

    // Three kinked segments per main crack ray so it reads as sharp fractured stone.
    float k1 = (h1 - 0.5) * 0.26;
    float k2 = (h2 - 0.5) * 0.30;
    float k3 = (h3 - 0.5) * 0.22;
    vec2 p0 = orig;
    vec2 p1 = orig + dir * (maxLen * 0.36) + perp * (k1 * maxLen);
    vec2 p2 = orig + dir * (maxLen * 0.72) + perp * (k2 * maxLen);
    vec2 p3 = orig + dir * maxLen + perp * (k3 * maxLen);

    float t1, t2, t3;
    float s1 = crackSeg(uv, p0, p1, t1);
    float s2 = crackSeg(uv, p1, p2, t2);
    float s3 = crackSeg(uv, p2, p3, t3);

    // Taper smoothly from epicenter (1.1) toward a sharp fracture tip (0.18).
    float w1 = baseW * mix(1.12, 0.82, t1);
    float w2 = baseW * mix(0.82, 0.48, t2);
    float w3 = baseW * mix(0.48, 0.18, t3);

    float mOut = min(s1 - w1, min(s2 - w2, s3 - w3));
    float cw = 0.45 + 0.30 * p_split;
    float mIn = min(s1 - w1 * cw, min(s2 - w2 * cw, s3 - w3 * cw));

    // One angular side fork branching off mid-crack once the crack has extended past it.
    float forkReach = smoothstep(0.25, 0.80, reach);
    float fSide = h3 < 0.5 ? -1.0 : 1.0;
    float fAng = ang + fSide * (0.62 + 0.36 * h0);
    vec2 fDir = vec2(cos(fAng), sin(fAng));
    vec2 fEnd = p1 + fDir * (0.30 + 0.18 * h2) * forkReach;
    float tf;
    float sf = crackSeg(uv, p1, fEnd, tf);
    float wf = baseW * mix(0.60, 0.16, tf) * step(0.02, forkReach);
    float fOut = sf - wf;
    float fIn = sf - wf * cw;

    float off = (1.0 - live) * 9.0;
    dOuter = min(dOuter, min(mOut, fOut) + off);
    dCore = min(dCore, min(mIn, fIn) + off);
    dGlow = min(dGlow, min(s1, min(s2, s3)) + off);
  }

  // Central angular fracture chip where the cracks meet.
  float chipR = baseW * (1.45 + 0.9 * p_split) * smoothstep(0.0, 0.25, reach);
  vec2 q = uv - orig;
  float chipD = (abs(q.x) + abs(q.y)) * 0.76 - chipR;
  dOuter = min(dOuter, chipD);
  dCore = min(dCore, chipD + chipR * (0.42 - 0.24 * p_split));

  // Fractured octagonal stone-block silhouette behind the cracks, staying solid (>= 0.8) on pixel themes
  // so it never dithers into a checkerboard, and shrinking to zero as baseW closes.
  vec2 bp = abs(uv * vec2(1.06, 0.94));
  float corner = (bp.x + bp.y) * 0.72;
  float blockScale = smoothstep(0.0, 0.3, reach) * smoothstep(0.0, 0.02, baseW);
  float blockD = max(max(bp.x, bp.y), corner * 0.92) - (0.56 + 0.08 * p_split) * blockScale;
  float plateVis = p_plate * step(0.004, baseW) * (1.0 - smoothstep(0.82, 0.95, length(uv)));
  float plateGain = PIXEL > 0.0 ? 1.0 : mix(0.66, 0.42, EDGE);
  float plateA = fill(blockD) * plateVis * plateGain;

  // Keep everything strictly inside the quad so no border ever clips.
  float bound = 1.0 - smoothstep(0.84, 0.96, length(uv));
  float vis = step(0.002, baseW) * step(0.01, reach) * bound;

  // Crisp edge softness scaled to crack size so thin fissures stay sharp in neon and solid in toon/pixel.
  float outerA = fillw(dOuter, max(baseW * 2.1, 0.08)) * vis;
  float coreA = fillw(dCore, max(baseW * 1.35, 0.06)) * vis;
  float rimA = fillw(dOuter + baseW * 0.22, max(baseW * 1.7, 0.07)) * vis;

  // Soft fracture glow only in soft-light themes.
  float glowA = EDGE * p_bloom * (0.48 + 0.45 * p_split) * halo(max(dGlow - baseW * 0.45, 0.0), 0.14) * vis;

  // Paint: shadowed fractured stone plate (c2/c1), deep fissure border (c2), bright edge (c1), hot split seam (c0).
  vec3 plateRgb = inked(mix(c2, c1, clamp(0.28 + 0.28 * (uv.y + 0.5), 0.0, 1.0)), blockD);
  vec3 fissure = mix(c2, c1, clamp(rimA, 0.0, 1.0));
  vec3 seam = mix(fissure, c0, clamp(coreA * (0.68 + 0.32 * p_split), 0.0, 1.0));

  float fgA = max(outerA, glowA);
  vec3 fgRgb = mix(c1, seam, clamp(outerA / max(fgA, 1e-4), 0.0, 1.0));
  float a = fgA + plateA * (1.0 - fgA);
  vec3 rgb = (fgRgb * fgA + plateRgb * plateA * (1.0 - fgA)) / max(a, 1e-4);
  return vec4(rgb, a);
}`,
});
