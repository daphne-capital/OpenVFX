// Custom shapes for ambient.double-exposure-overlay: backlit profile window with swaying pine grove & exposure frame.
import { defineShape } from '../core/define.ts';

/**
 * Backlit human side-profile silhouette acting as a double-exposure window onto a swaying grove of pines.
 * Uses c0 (luminous backlit face/sky), c1 (swaying conifer grove & ridge) and c2 (backlit profile rim & crown highlights).
 */
export const pineProfileWindow = defineShape({
  name: 'pine-profile-window',
  about: 'Backlit side-profile silhouette filled with a double-exposed grove of gently swaying pine trees.',
  thin: '',
  params: {
    edgeSoft: 0.55,
    pines: 6.0,
    blend: 0.85,
    sway: 1.0,
    bloom: 0.75,
  },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Crisp upward-pointing pine bough tier.
float sdPineTier(vec2 p, float w, float h) {
  float t = clamp(p.y / max(h, 0.001), 0.0, 1.0);
  float halfW = w * (1.0 - t * 0.94);
  float dx = abs(p.x) - halfW;
  float dy = max(-p.y, p.y - h);
  return max(dx, dy);
}

// Three-tiered conifer silhouette with distinct jagged boughs, slender trunk and gentle treetop sway.
float sdPineTree(vec2 p, float h, float w, float sway) {
  float bend = sway * pow(clamp(p.y / max(h, 0.01), 0.0, 1.0), 1.65);
  vec2 q = vec2(p.x - bend, p.y);
  float t1 = sdPineTier(q - vec2(0.0, h * 0.14), w, h * 0.4);
  float t2 = sdPineTier(q - vec2(0.0, h * 0.4), w * 0.78, h * 0.36);
  float t3 = sdPineTier(q - vec2(0.0, h * 0.66), w * 0.54, h * 0.34);
  float trunk = max(abs(q.x) - w * 0.14, max(-q.y, q.y - h * 0.22));
  return min(min(t1, t2), min(t3, trunk));
}

vec4 shape(vec2 uv) {
  // Scale uv inward so profile, treetops and backlit halo stay cleanly inside the quad borders.
  vec2 p = uv * 1.24;

  // 1. Classical human side profile facing right (+x): cranium, brow, nose, lips, chin, jawline and neck.
  float dCranium = length(p - vec2(-0.08, 0.24)) - 0.4;
  float dForehead = sdSeg(p, vec2(0.15, 0.46), vec2(0.32, 0.22)) - 0.11;
  float dCheek = length(p - vec2(0.1, -0.01)) - 0.28;
  float dNose = sdSeg(p, vec2(0.3, 0.19), vec2(0.5, 0.03)) - 0.048;
  float dNoseBase = sdSeg(p, vec2(0.48, 0.03), vec2(0.32, -0.02)) - 0.04;
  float dUpperLip = length(p - vec2(0.38, -0.1)) - 0.05;
  float dLowerLip = length(p - vec2(0.36, -0.17)) - 0.046;
  float dChin = length(p - vec2(0.34, -0.27)) - 0.074;
  float dJaw = sdSeg(p, vec2(-0.1, -0.22), vec2(0.31, -0.28)) - 0.11;
  float dNeck = sdSeg(p, vec2(-0.14, -0.22), vec2(-0.18, -0.66)) - 0.17;
  float dShoulder = sdSeg(p, vec2(-0.46, -0.72), vec2(0.18, -0.72)) - 0.14;

  float dFace = smin(dCranium, dForehead, 0.08);
  dFace = smin(dFace, dCheek, 0.08);
  dFace = smin(dFace, min(dNose, dNoseBase), 0.042);
  dFace = smin(dFace, min(dUpperLip, dLowerLip), 0.032);
  dFace = smin(dFace, smin(dChin, dJaw, 0.05), 0.05);
  float dProfile = smin(dFace, smin(dNeck, dShoulder, 0.1), 0.08);
  // Crisp horizontal photographic crop along the bust base.
  dProfile = max(dProfile, -0.74 - p.y);

  // 2. Double-exposed pine grove rising boldly across the jaw, cheek and forehead (3..8 swaying conifers).
  float count = clamp(floor(p_pines + 0.5), 3.0, 8.0);
  float phase = U * 6.2831853;
  float dGrove = 10.0;
  float dFarRidge = p.y - (-0.34 + 0.09 * sin(p.x * 4.4 + 0.8) + 0.05 * cos(p.x * 8.0));
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float isTree = step(fi + 0.5, count);
    float frac = fi / max(count - 1.0, 1.0);
    float tx = mix(-0.4, 0.36, frac);
    // Anchor trees along the jawline & neck so their tiered crowns sweep right across the cheek and forehead!
    float ty = mix(-0.44, -0.28, 0.5 + 0.5 * sin(fi * 2.2)) + 0.06 * sin(frac * 3.14159);
    float th = 0.68 + 0.28 * sin(fi * 1.9 + 0.5) + 0.18 * (1.0 - abs(frac - 0.48) * 1.5);
    float tw = 0.15 + 0.05 * cos(fi * 1.4);
    float treeSway = 0.055 * p_sway * sin(phase + fi * 0.95);
    float dt = sdPineTree(p - vec2(tx, ty), th, tw, treeSway);
    dGrove = min(dGrove, mix(10.0, dt, isTree));
  }

  // Let only the tallest pine spires above the brow (p.y > 0.32) break gently out of the crown,
  // keeping the forehead, nose, lips, chin, jaw and back of the head a razor-sharp portrait silhouette.
  float crownPeek = max(dGrove, max(p.y - 0.8, 0.32 - p.y));
  float dCrownMask = max(crownPeek, dProfile - 0.2);
  float peekAmt = smoothstep(0.32, 0.82, p_blend);
  float dCombined = min(dProfile, mix(10.0, dCrownMask, peekAmt));

  // 3. Crisp silhouette & pine masks + backlit profile rim.
  float profFill = fillw(dProfile, 0.3 + 0.22 * p_edgeSoft * EDGE);
  float groveMask = fillw(dGrove, 0.2);
  float ridgeMask = fillw(dFarRidge, 0.26);
  float peekFill = fillw(dCrownMask, 0.22) * peekAmt;

  // Sunlit backlit rim along the forehead, nose, lips and chin contour.
  float rimWidth = 0.042 + 0.048 * p_edgeSoft;
  float facingLight = smoothstep(-0.22, 0.28, p.x);
  float rimBand = (1.0 - smoothstep(0.0, rimWidth, abs(dProfile + rimWidth * 0.32))) * (0.45 + 0.55 * facingLight);

  // Bright backlit sky/skin canvas (c0) contrasting sharply with the swaying pine grove (c1) and golden rim (c2).
  float skyGrad = smoothstep(-0.6, 0.55, p.y);
  vec3 skinSky = mix(c0, mix(c0, c2, 0.35), skyGrad * 0.5);

  vec3 exposed = mix(skinSky, mix(c0, c1, 0.45), ridgeMask * 0.55 * p_blend);
  // Subtle backlit edge highlight along each pine tier's silhouette so layered trees read distinctly.
  float pineEdge = 1.0 - smoothstep(0.0, 0.032, abs(dGrove + 0.012));
  vec3 pineCol = mix(c1, c2, clamp(0.15 * skyGrad + pineEdge * 0.32, 0.0, 0.65));
  exposed = mix(exposed, pineCol, groveMask * p_blend);
  exposed = mix(exposed, c2, rimBand * (0.62 + 0.32 * p_edgeSoft));

  vec3 col = inked(exposed, dCombined);
  vec3 peekCol = inked(mix(c1, c2, 0.28), dCrownMask);
  col = mix(col, peekCol, peekFill * (1.0 - profFill));

  float bodyAlpha = max(profFill, peekFill);
  // Backlit outer halo in soft themes only; smoothly tapered before quad edge so it never clips.
  float borderFade = 1.0 - smoothstep(0.8, 0.96, max(abs(uv.x), abs(uv.y)));
  float haloReach = 0.08 + 0.11 * p_edgeSoft;
  float outerHalo = EDGE * p_bloom * (0.35 + 0.35 * p_edgeSoft) * halo(max(dProfile, 0.0), haloReach) * borderFade;
  float alpha = max(bodyAlpha, outerHalo);

  vec3 haloCol = mix(c0, c2, 0.55);
  vec3 finalCol = mix(haloCol, col, clamp(bodyAlpha / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(finalCol, alpha);
}`,
});

/**
 * Analog double-exposure photographic viewfinder corner L-brackets and subtle offset ghost corner marks.
 * Cuts cleanly to zero when thin so flat themes never leave dotted hairlines or ghosts.
 */
export const exposureFrame = defineShape({
  name: 'exposure-frame',
  about: 'Double-exposure photographic corner L-brackets and subtle offset registration marks framing a portrait.',
  thin: '',
  params: {
    width: 0.72,
    height: 0.8,
    thickness: 0.042,
    offset: 0.06,
    bloom: 0.6,
  },
  glsl: `float sdBoxOutline(vec2 p, vec2 b, float w) {
  vec2 q = abs(p) - b;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return abs(d) - w;
}

// Open viewfinder corner L-brackets: keeps only segments near the four corners.
float sdCornerBrackets(vec2 p, vec2 b, float w, float armFrac) {
  float dBox = sdBoxOutline(p, b, w);
  float inX = step(b.x * armFrac, abs(p.x));
  float inY = step(b.y * armFrac, abs(p.y));
  // Both x and y must be near a corner, giving four clean open L-brackets!
  float corner = min(inX, inY);
  return mix(10.0, dBox, corner);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float breath = 0.5 + 0.5 * sin(U * 6.2831853);
  float w = max(p_thickness * 0.5, PIXEL > 0.0 ? PIXEL * 0.68 : px * 0.9);

  vec2 b = vec2(p_width, p_height);
  float dCorners = sdCornerBrackets(uv, b, w, 0.6);

  // Second subtly expanded double-exposure ghost bracket breathing gently outside the main corners.
  float drift = 1.0 + p_offset * (1.2 + 0.45 * breath);
  float dGhost = sdCornerBrackets(uv, b * drift, w * 0.65, 0.72);

  float cut = step(0.55 * px, w);
  float a1 = fillw(dCorners, max(w * 3.0, 0.03)) * cut;
  float a2 = fillw(dGhost, max(w * 2.5, 0.03)) * cut * (EDGE > 0.2 ? 0.65 : 1.0);
  float solid = max(a1, a2);

  float borderFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float dMin = min(dCorners, dGhost);
  float glow = EDGE * p_bloom * 0.4 * halo(max(dMin, 0.0), 0.08) * borderFade;
  float alpha = max(solid, glow);

  float inkScale = max(1.0, 0.08 / max(w, 0.005));
  vec3 cMain = inked(c0, dCorners * inkScale);
  vec3 cSecond = inked(mix(c1, c2, 0.4), dGhost * inkScale);
  vec3 solidCol = mix(cSecond, cMain, clamp(a1 / max(solid, 0.0001), 0.0, 1.0));
  vec3 col = mix(c0, solidCol, clamp(solid / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
