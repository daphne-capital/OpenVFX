// Ground heel-seep and rising ankle-sheath shapes for buff.power-gather-stance-aura.
import { defineShape } from '../core/define.ts';

/**
 * Pressed rear-heel sandal imprint on packed earth with a thin ring of warm light seeping out
 * from between the sole and the ground, framed by subtle broken packed-earth pressure arcs.
 * c0: primary seeping light ring, c1: hot sandal-ground seam core, c2: secondary packed-earth rim & arcs.
 */
export const sandalSeep = defineShape({
  name: 'buff-sandal-seep',
  about: 'Pressed sandal-heel sole seam with broken packed-earth pressure arcs and a thin seeping ring of warm light.',
  thin: 'ringW',
  params: {
    ringR: 0.66,
    ringW: 0.075,
    heelR: 0.34,
    depth: 1.0,
    warmth: 1.0,
    reveal: 1.0,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float rev = clamp(p_reveal, 0.0, 1.0);
  if (rev < 0.03) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float soft = smoothstep(0.15, 0.35, EDGE);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Rounded sandal-heel sole outline (wider across the heel, slightly tapered toward the arch).
  float archTaper = 1.0 + 0.14 * clamp(uv.x / max(p_heelR, 0.05), -1.0, 1.0);
  vec2 hp = vec2(uv.x * 0.82, uv.y * 1.18 * archTaper);
  float soleR = p_heelR * rev;
  float dSole = length(hp) - soleR;

  // Thin glowing light seam seeping directly out from between the sandal heel and the packed earth.
  float seamHalf = (0.032 + 0.022 * p_warmth) * rev;
  float dSeam = abs(dSole) - seamHalf;

  // Recessed packed-earth footprint inside the sandal sole (c2) with a warm inner seep rim.
  float dPad = dSole + seamHalf * 0.45;

  // Thin outer ring of warm light spreading across the packed earth.
  float outerR = p_ringR * rev;
  float ripple = 0.014 * p_depth * sin(ang * 4.0 + SEED * 6.2831853) + 0.008 * cos(ang * 7.0 - SEED * 3.1415926);
  float rwHalf = p_ringW * 0.5 * rev;
  float dRing = abs(r - (outerR + ripple)) - rwHalf;

  // Broken packed-earth pressure arcs hugging outside the sandal sole.
  float arcR = mix(soleR * 1.18, outerR * 0.82, clamp(0.35 + 0.28 * p_depth, 0.0, 0.9));
  float arcHalf = (0.02 + 0.015 * p_depth) * rev;
  float arcWave = sin(ang * 3.0 + SEED * 6.2831853);
  float arcGap = smoothstep(0.16, 0.48, abs(arcWave));
  float dArc = abs(r - arcR) - arcHalf * arcGap;

  // Clean visibility gate on flat themes: once a band thins under ~1 pixel, drop it cleanly (no dotted ink crumbs).
  float ringKeep = mix(step(0.95 * px, rwHalf), 1.0, soft);
  float seamKeep = mix(step(0.95 * px, seamHalf), 1.0, soft);
  float arcKeep = mix(step(0.95 * px, arcHalf * arcGap), 1.0, soft);

  float padFill = fillw(dPad, 0.45) * seamKeep;
  float seamFill = fillw(dSeam, 0.25) * seamKeep;
  float ringFill = fillw(dRing, 0.28) * ringKeep;
  float arcFill = fillw(dArc, 0.24) * arcKeep;

  float solid = max(max(padFill, seamFill), max(ringFill, arcFill));

  // Soft-theme warm seepage glow between sandal edge and ring; strictly zero on flat themes.
  float edgeFade = 1.0 - smoothstep(0.78, 0.96, r);
  float glowRing = halo(max(dRing, 0.0), rwHalf * 4.0 + 0.08) * (0.42 + 0.24 * p_warmth);
  float glowSeam = halo(max(dSeam, 0.0), 0.14 + 0.06 * p_warmth) * (0.52 + 0.24 * p_warmth);
  float glowPool = halo(max(r - outerR, 0.0), 0.14) * (0.14 + 0.12 * p_warmth) * smoothstep(soleR * 0.55, outerR, r);
  float bloom = soft * p_bloom * edgeFade * max(max(glowRing, glowSeam), glowPool);

  float cover = max(solid, bloom);
  if (cover < 0.002) return vec4(0.0);

  // Colouring: c2 for pressed earth pad & pressure arcs, c0 for seeping ring, c1 for hot sandal-ground seam.
  float hotMix = clamp(0.32 + 0.34 * p_warmth, 0.0, 0.92);
  float padShade = smoothstep(-soleR, 0.0, dSole);
  vec3 padCol = mix(c2, c0, 0.32 * padShade);
  vec3 arcCol = mix(c2, c0, 0.52);
  vec3 ringCore = mix(c0, c1, hotMix * (1.0 - clamp(abs(r - (outerR + ripple)) / max(rwHalf * 1.05, 0.001), 0.0, 1.0)));
  vec3 seamCol = mix(c0, c1, clamp(0.58 + 0.32 * p_warmth, 0.0, 0.96));

  vec3 solidRgb = padCol;
  solidRgb = mix(solidRgb, arcCol, arcFill);
  solidRgb = mix(solidRgb, ringCore, ringFill);
  solidRgb = mix(solidRgb, seamCol, seamFill);

  // Proportional ink distance keeps toon colour vivid inside thin rings.
  float dOuter = min(min(dPad, dSeam), min(dRing, dArc));
  float inkScale = max(1.0, 0.072 / max(min(rwHalf * 2.0, seamHalf * 2.0), 0.002));
  solidRgb = inked(solidRgb, dOuter * inkScale);

  vec3 bloomRgb = mix(c0, c1, clamp(glowSeam / max(glowSeam + glowRing + 0.001, 0.001), 0.0, 0.82));
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(solid / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Warm sheath of light climbing gently from the pressed sandal sole up to the ankle:
 * curved calligraphic side wisps hugging the heel-to-ankle taper, crowned by a smooth elliptical
 * ankle halo ring that holds steady and tapers cleanly away.
 * c0: primary lower rising warmth, c1: hot core gleam, c2: accent ankle halo & upper wisps.
 */
export const ankleSheath = defineShape({
  name: 'buff-ankle-sheath',
  about: 'Organic rising sheath of warm light climbing from sandal to ankle with tapered wisps and an elliptical ankle halo.',
  thin: 'cuffW',
  params: {
    climb: 0.85,
    exit: 0.0,
    warmth: 1.0,
    depth: 1.0,
    scroll: 0.0,
    cuffW: 0.11,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float keep = clamp(1.0 - p_exit, 0.0, 1.0);
  float topH = clamp(p_climb, 0.0, 1.0);
  if (keep < 0.04 || topH < 0.04) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float soft = smoothstep(0.15, 0.35, EDGE);
  // h = 0 at heel/ground seam (uv.y = -0.88), h = 1 at top ankle halo (uv.y = +0.60), leaving top halo room.
  float h = (uv.y + 0.88) / 1.48;
  float hClamped = clamp(h, 0.0, 1.0);
  float hRel = clamp(h / max(topH, 0.05), 0.0, 1.2);

  // Graceful concave taper: flared smoothly at the sandal base, cinched inward like an ankle.
  float sway = 0.026 * sin(h * 6.0 - p_scroll * 6.2831853 + SEED * 6.2831853) * smoothstep(0.0, 0.35, h);
  float ax = abs(uv.x - sway);
  float baseW = 0.46 + 0.07 * p_depth;
  float waistW = 0.24 + 0.03 * p_warmth;
  float profile = mix(baseW, waistW, smoothstep(0.0, 0.68, hClamped)) * (0.18 + 0.82 * keep);

  // Smooth 3D elliptical ankle halo ring encircling the ankle at height topH (exact far-field falloff).
  vec2 cRad = vec2(max(profile * 1.25, 0.09), 0.11 * (0.45 + 0.55 * keep));
  vec2 cRel = vec2(uv.x - sway, (h - topH) * 1.48);
  float k0 = length(cRel / cRad);
  float k1 = length(cRel / (cRad * cRad));
  float dEll = k0 < 0.001 ? -min(cRad.x, cRad.y) : k0 * (k0 - 1.0) / max(k1, 1e-4);
  float cuffHalf = p_cuffW * 0.38 * clamp(topH * 2.4, 0.0, 1.0) * keep;
  float dCuff = abs(dEll) - cuffHalf;

  // Pair of sweeping tapered flame/chi wisps climbing the outside of the heel up into the ankle halo.
  float wispTaper = sin(clamp(hRel, 0.0, 1.0) * 3.1415926);
  float wispHalf = (0.044 + 0.022 * p_warmth) * (0.28 + 0.72 * pow(max(wispTaper, 0.0), 0.65)) * keep;
  float wispRipple = 0.022 * sin(h * 10.0 - p_scroll * 6.2831853 + SEED * 6.2831853);
  float dWisp = max(abs(ax - (profile * 0.88 + wispRipple)) - wispHalf, max(-h, h - topH));

  // Tapered rising inner warm tongue lifting from the sandal center toward the ankle.
  float tongueTop = topH * (0.62 + 0.15 * p_warmth);
  float tongueFrac = clamp(h / max(tongueTop, 0.05), 0.0, 1.0);
  float tongueHalf = (0.11 + 0.05 * p_warmth) * (1.0 - 0.78 * tongueFrac * tongueFrac) * keep;
  float dTongue = max(ax - tongueHalf, max(0.01 - h, h - tongueTop));

  // Clean pixel cutoff on flat themes so shrinking wisps vanish cleanly without stray pixel crumbs.
  float cuffKeep = mix(step(0.95 * px, cuffHalf), 1.0, soft);
  float wispKeep = mix(step(0.95 * px, wispHalf), 1.0, soft);
  float tongueKeep = mix(step(0.95 * px, tongueHalf), 1.0, soft);

  float cuffFill = fillw(dCuff, 0.25) * cuffKeep;
  float wispFill = fillw(dWisp, 0.24) * wispKeep;
  float tongueFill = fillw(dTongue, 0.28) * tongueKeep;

  float solid = max(max(cuffFill, wispFill), tongueFill);

  // Soft themes get a warm translucent veil climbing from the sandal to the ankle halo; flat themes stay crisp.
  float quadMargin = (1.0 - smoothstep(0.78, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.80, 0.97, abs(uv.y)));
  float veilY = smoothstep(0.0, 0.14, h) * (1.0 - smoothstep(topH - 0.1, topH + 0.12, h));
  float veil = veilY * halo(max(ax - profile * 0.45, 0.0), profile * 0.85 + 0.14);
  float cuffHaloD = abs(k0 - 1.0) * min(cRad.x, cRad.y) * 1.65;
  float cuffHalo = halo(max(cuffHaloD - cuffHalf, 0.0), cuffHalf * 2.6 + 0.13) * (0.55 + 0.24 * p_warmth);
  float wispHalo = halo(max(dWisp, 0.0), 0.12 + 0.05 * p_warmth) * 0.34;
  float bloom = soft * p_bloom * quadMargin * keep * max(veil * (0.44 + 0.22 * p_warmth), max(cuffHalo, wispHalo));

  float cover = max(solid, bloom);
  if (cover < 0.002) return vec4(0.0);

  // Warm gradient: c0 (primary) rising from the sandal into c2 (accent) at the ankle, with c1 (core) hot crest.
  float riseT = smoothstep(0.08, 0.85, hClamped);
  vec3 wispCol = mix(c0, c2, riseT);
  vec3 tongueCol = mix(c0, c1, clamp(0.42 + 0.34 * p_warmth, 0.0, 0.92) * (1.0 - 0.35 * tongueFrac));
  vec3 cuffCol = mix(c2, c1, clamp(0.32 + 0.34 * p_warmth, 0.0, 0.9));

  vec3 solidRgb = wispCol;
  solidRgb = mix(solidRgb, tongueCol, tongueFill);
  solidRgb = mix(solidRgb, cuffCol, cuffFill);

  float dCrisp = min(min(dCuff, dWisp), dTongue);
  float inkScale = max(1.0, 0.075 / max(min(wispHalf * 2.0, cuffHalf * 2.0), 0.002));
  solidRgb = inked(solidRgb, dCrisp * inkScale);

  vec3 bloomRgb = mix(mix(c0, c2, riseT), c1, clamp(cuffHalo * 0.7, 0.0, 0.7));
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(solid / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
