// Haste shapes: forward-rippling ankle chevrons and a sleek spinning ankle wind draft for the floor.
import { defineShape } from '../core/define.ts';

/**
 * Small forward-pointing chevrons (`>`) that ripple along +x at ankle height.
 * Each chevron glides forward with ease-out and vanishes by thinning its stroke width to zero,
 * so flat and pixel themes never show alpha-faded smudges or dithering artifacts.
 */
export const hasteChevrons = defineShape({
  name: 'haste-chevrons',
  about: 'Forward-pointing chevrons rippling along +x at ankle height for speed buffs.',
  params: { pulses: 4, count: 3, thick: 0.145, wing: 0.46, calm: 0, bloom: 1 },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float ph = fract(U * p_pulses);
  float edgeFade = 1.0 - smoothstep(0.80, 0.96, max(abs(uv.x), abs(uv.y)));
  float solidA = 0.0;
  float glowA = 0.0;
  float bestD = 10.0;
  float bestHalfW = 0.05;
  float bestLead = 0.0;

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float on = step(fi, p_count - 0.5);
    float lead = 1.0 - fi * 0.42;

    // Animated rippling mode
    float ti = fract(ph - fi * 0.16);
    float inWin = step(ti, 0.82);
    float life = clamp(ti / 0.82, 0.0, 1.0);
    float eOut = 1.0 - (1.0 - life) * (1.0 - life);
    float cxAnim = mix(-0.56, 0.56, eOut);
    float growAnim = smoothstep(0.0, 0.14, life);
    float thinAnim = 1.0 - smoothstep(0.56, 0.96, life);
    float wAnim = p_thick * growAnim * thinAnim * inWin;

    // Calm reduced-motion mode
    float cxCalm = -0.36 + fi * 0.36;
    float wave = 0.72 + 0.28 * sin(U * 6.2831853 - fi * 1.0);
    float wCalm = p_thick * wave;

    float isCalm = step(0.5, p_calm);
    float cx = mix(cxAnim, cxCalm, isCalm);
    float grow = mix(growAnim, wave, isCalm);
    float thin = mix(thinAnim * inWin, 1.0, isCalm);
    float w = mix(wAnim, wCalm, isCalm) * on;

    float vis = step(0.002, w);
    float arm = 0.23 * (0.78 + 0.22 * grow);
    float wing = p_wing * (0.82 + 0.18 * grow);
    vec2 q = vec2(uv.x - cx, abs(uv.y));
    float dLine = sdSeg(q, vec2(arm, 0.0), vec2(-arm, wing));
    float halfW = max(w * 0.5, 1e-4);
    float d = dLine - halfW;

    // In pixel themes, drop sub-pixel slivers cleanly instead of breaking into stray dots.
    float pxOk = PIXEL > 0.0 ? step(0.45 * PIXEL, halfW) : 1.0;
    float a = fillw(d, max(w, 0.08)) * pxOk * vis;
    float g = EDGE * p_bloom * 0.7 * halo(max(d, 0.0), w * 1.8 + 0.04) * grow * thin * edgeFade * vis;

    float dEff = mix(10.0, d, vis);
    if (dEff < bestD) {
      bestD = dEff;
      bestHalfW = halfW;
      bestLead = lead;
    }
    solidA = max(solidA, a);
    glowA = max(glowA, g);
  }

  float cover = clamp(max(solidA, glowA), 0.0, 1.0);
  if (cover <= 0.001) return vec4(c0, 0.0);

  // Hot centre ridge inside each chevron, shading to primary and accent on trailing chevrons.
  float hot = 1.0 - smoothstep(-bestHalfW, 0.0, bestD);
  vec3 base = mix(c2, c0, clamp(bestLead, 0.0, 1.0));
  vec3 fillCol = mix(base, c1, clamp(hot * (0.35 + 0.28 * EDGE), 0.0, 1.0));
  // Scale distance for ink so thin chevrons get a crisp border rather than turning all ink in toon.
  float inkD = bestD * max(1.0, 0.14 / max(bestHalfW, 1e-4));
  vec3 solidRgb = inked(fillCol, inkD);
  vec3 rgb = mix(base, solidRgb, clamp(solidA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Sleek sweeping wind wisps spinning around the character's feet on the floor.
 * Use with space: 'ground'. Loops seamlessly when `spin` is an integer.
 */
export const hasteDraft = defineShape({
  name: 'haste-draft',
  about: 'Thin sweeping wind wisps spinning around the character feet on the floor.',
  params: { radius: 0.72, width: 0.06, spin: 2, arcs: 2, phase: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float rot = 6.2831853 * (p_spin * U + p_phase);
  float nArcs = max(1.0, floor(p_arcs + 0.5));
  float sector = 6.2831853 / nArcs;

  // Tapered open wind wisps with generous air gaps so it reads as rushing air, not a closed ring.
  float w1 = fract((ang - rot) / sector);
  float t1 = smoothstep(0.18, 0.66, w1) * (1.0 - smoothstep(0.76, 0.90, w1));
  float hw1 = p_width * 0.5 * t1;
  // Slightly spirals outward toward the trailing tail for a swirling gust feel.
  float r1 = p_radius * (0.94 + 0.12 * (1.0 - w1));
  float d1 = abs(r - r1) - hw1 + (1.0 - smoothstep(0.0, 0.16, t1)) * 0.22;

  float pxOk = PIXEL > 0.0 ? step(0.42 * PIXEL, hw1) : 1.0;
  float solidA = fillw(d1, max(p_width, 0.07)) * pxOk;
  float edgeFade = 1.0 - smoothstep(0.82, 0.97, r);
  float glowA = EDGE * p_bloom * 0.45 * halo(max(d1, 0.0), p_width * 1.7 + 0.03) * edgeFade;
  float cover = clamp(max(solidA, glowA), 0.0, 1.0);
  if (cover <= 0.001) return vec4(c0, 0.0);

  vec3 base = mix(c2, c0, smoothstep(0.42, 0.78, w1));
  vec3 hotCol = mix(base, c1, smoothstep(0.64, 0.86, w1) * 0.6);
  float inkD = d1 * max(1.0, 0.15 / max(hw1, 1e-4));
  vec3 solidRgb = inked(hotCol, inkD);
  vec3 rgb = mix(base, solidRgb, clamp(solidA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
