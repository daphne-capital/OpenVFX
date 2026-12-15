// Custom shapes for light.will-o-wisp-lure-lights: a flickering teardrop spirit flame orb, an asymmetric swaying
// fen reed cluster lit from above by the wisp, and a calm oval fen water reflection pool.
// Every animated term reads U with integer cycles (never T or SEED) so the loop closes seamlessly.
import { defineShape } from '../core/define.ts';

export const wispLantern = defineShape({
  name: 'wisp-lantern',
  about:
    'A bobbing marsh-gas will-o-wisp flame: c1 hot teardrop inner heart, c0 luminous spirit mantle with rising flame ' +
    'tongue, and c2 ethereal outer spectral rim.',
  params: {
    /** Base orb radius in uv units (leave >= 0.34 margin for flame tip and soft aura). */
    radius: 0.38,
    /** Integer flicker cycles per loop period for seamless animation. */
    cycles: 2,
    /** Constant per-play/per-wisp phase offset in turns, 0..1. */
    phase: 0,
    /** Brightness pulse 0.25..1.0 driven by the wisp's bob height and glowDim parameter. */
    bright: 1,
    /** 1 for flat themes (crisp opaque 3-tone flame, no soft halo); 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float ph = TURN * (U * cyc + p_phase);

  // Graceful flickering spirit-flame sway along the upper tongue (periodic in U).
  float tongue = smoothstep(-0.12, 0.62, uv.y);
  float sway = (0.11 * sin(ph + uv.y * 3.8) + 0.045 * cos(ph * 2.0 - uv.y * 2.8)) * tongue;
  vec2 p = vec2(uv.x - sway, uv.y);

  // Expressive teardrop marsh-flame silhouette: full rounded lantern belly below, sleek licking flame point above.
  float pinch = 1.0 + 1.15 * smoothstep(-0.08, 0.68, p.y);
  vec2 q = vec2(p.x * pinch, (p.y - 0.04) * 0.78);
  float r = length(q);
  float R = p_radius * (0.94 + 0.06 * sin(ph));
  float dBody = r - R;
  float body = fill(dBody);

  // Outer accent spectral veil hugging the flame silhouette.
  float dOuter = r - R * 1.22;
  float outerA = fill(dOuter);

  // Hot inner teardrop heart in c1 (core), seated slightly lower in the lantern belly.
  vec2 qCore = vec2(p.x * (1.0 + 0.65 * smoothstep(-0.08, 0.42, p.y)), (p.y + 0.06) * 0.88);
  float dCore = length(qCore) - R * 0.54;
  float coreA = fillw(dCore, 0.42);

  // Layer the three distinct tones: c2 outer spectral rim -> c0 main flame mantle -> c1 hot heart.
  float b = clamp(p_bright, 0.28, 1.0);
  vec3 col = mix(c2 * (0.86 + 0.24 * b), c0 * (0.88 + 0.22 * b), body);
  col = mix(col, mix(c0, c1, 0.80 + 0.20 * b), coreA);

  // Soft themes get a wide ethereal halo fading to 0 well inside the quad margin; flat themes stay crisp and inked.
  float haloA = (1.0 - S) * EDGE * (0.58 * b) * halo(max(dOuter, 0.0), 0.26);
  float fillA = max(outerA, body);
  float a = max(fillA, haloA);
  vec3 outRgb = mix(mix(c2, c0, 0.55), inked(col, dOuter), fillA);
  return vec4(outRgb, clamp(a, 0.0, 1.0));
}`,
});

export const fenReeds = defineShape({
  name: 'fen-reeds',
  about:
    'Two organic asymmetric tufts of dusk fen reeds and cattails framing the water surface: c1 deep reed stalks, ' +
    'c0 rim-lit upper blades catching the hovering wisp light, and c2 cattail heads.',
  params: {
    /** Integer sway cycles per loop period. */
    cycles: 2,
    /** Sway amplitude at reed tips in uv units. */
    sway: 0.08,
    /** Horizontal position of the hovering wisp in isotropic uv.x, for top-down rim lighting on the reeds. */
    wispX: 0,
    /** Brightness of the wisp light illuminating the reed tips, 0.2..1. */
    lit: 0.85,
    /** Stalk thickness multiplier (pass sqrt(chunk) so flat/pixel themes draw crisp readable blades). */
    thick: 1,
    /** 1 for flat themes (crisp opaque stalks); 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float wispReedBlade(vec2 p, float x0, float y0, float h, float lean, float w, float sway) {
  float t = clamp((p.y - y0) / max(h, 0.1), 0.0, 1.0);
  float cx = x0 + lean * t * t + sway * t * t;
  // Taper gently toward the tip while staying >= 0.72 art pixels in half-width so pixel art stays unbroken.
  float halfW = max(w * (1.0 - 0.52 * t), 0.72 * PIXEL);
  float dx = abs(p.x - cx) - halfW;
  float dy = max(-(p.y - y0), p.y - (y0 + h));
  return max(dx, dy);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float asp = max(ASPECT, 0.8);
  vec2 q = vec2(uv.x * asp, uv.y);
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float ph = TURN * U * cyc;
  float wBase = max(0.066 * p_thick, 0.88 * PIXEL);

  float s1 = p_sway * sin(ph);
  float s2 = p_sway * sin(ph + 0.85);
  float s3 = p_sway * sin(ph - 0.75);

  // Two organic sedge & reed tufts framing an open center dip where the wisp hovers above the fen water.
  float d = 1e4;
  // Left reed bank (curving gently outward and inward).
  d = min(d, wispReedBlade(q, -0.78, -0.52, 0.92, -0.34, wBase * 1.05, s1));
  d = min(d, wispReedBlade(q, -0.58, -0.58, 1.24, -0.14, wBase * 1.18, s2));
  d = min(d, wispReedBlade(q, -0.38, -0.60, 0.84,  0.14, wBase * 0.98, s3));
  // Low central water-edge sedge blades so the wisp dips down among the stems.
  d = min(d, wispReedBlade(q, -0.10, -0.62, 0.52, -0.10, wBase * 0.88, s1));
  d = min(d, wispReedBlade(q,  0.14, -0.60, 0.58,  0.12, wBase * 0.90, s3));
  // Right reed bank (tall asymmetric cattail cluster).
  d = min(d, wispReedBlade(q,  0.42, -0.58, 1.18, -0.06, wBase * 1.14, s2));
  d = min(d, wispReedBlade(q,  0.62, -0.54, 1.02,  0.22, wBase * 1.08, s1));
  d = min(d, wispReedBlade(q,  0.80, -0.48, 0.78,  0.34, wBase * 0.95, s3));

  // Two sculpted cattail seed heads on the tallest left and right reeds.
  vec2 catL = vec2(-0.58 - 0.14 * 0.72 + s2 * 0.72, -0.58 + 1.24 * 0.76);
  vec2 catR = vec2( 0.42 - 0.06 * 0.72 + s2 * 0.72, -0.58 + 1.18 * 0.78);
  float dCatL = length(vec2((q.x - catL.x) * 1.8, (q.y - catL.y) * 0.70)) - max(0.095, 1.0 * PIXEL);
  float dCatR = length(vec2((q.x - catR.x) * 1.8, (q.y - catR.y) * 0.70)) - max(0.095, 1.0 * PIXEL);
  float dCats = min(dCatL, dCatR);
  d = min(d, dCats);

  // Two small natural mossy root tussocks under the left and right banks (no flat bar across the water!).
  float dTussL = length(vec2((q.x + 0.58) * 1.35, (q.y + 0.57) * 3.8)) - 0.34;
  float dTussR = length(vec2((q.x - 0.58) * 1.35, (q.y + 0.55) * 3.8)) - 0.34;
  d = min(d, min(dTussL, dTussR));

  float body = fillw(d, 0.32);

  // Rim lighting from the hovering wisp above: deep c1 stalks, c2 cattails, c0 top-lit tips near wispX.
  float tipH = smoothstep(-0.42, 0.42, q.y);
  float nearWisp = 1.0 - smoothstep(0.15, 1.35, abs(q.x - p_wispX));
  vec3 stalkCol = c1 * mix(0.68, 1.06, tipH);
  stalkCol = mix(stalkCol, mix(c1, c2, 0.65), fillw(dCats, 0.3) * 0.88);
  float topGlow = clamp(tipH * (0.42 + 0.58 * nearWisp) * p_lit, 0.0, 1.0);
  vec3 rgb = mix(stalkCol, mix(c0, c2, 0.25), topGlow * 0.68);

  // Scale ink distance on slender blades so toon outlines stay crisp instead of swallowing the stalk colour.
  float inkD = d * max(1.0, 0.09 / max(wBase, 1e-4));
  float haloA = (1.0 - S) * EDGE * 0.22 * tipH * p_lit * halo(max(d, 0.0), 0.14);
  float a = max(body, haloA);
  vec3 outRgb = mix(c0, inked(rgb, inkD), body);
  return vec4(outRgb, clamp(a, 0.0, 1.0));
}`,
});

export const fenPool = defineShape({
  name: 'fen-pool',
  about:
    'A calm oval dusk fen water mirror with breathing concentric ripples reflecting the hovering wisp: ' +
    'c1 deep water sheen, c0 central reflected light, c2 outer accent ripple rings.',
  params: {
    /** Outer pool radius in uv units (leaves >= 0.28 margin so halos never clip). */
    radius: 0.70,
    /** Integer ripple cycles per loop period. */
    cycles: 2,
    /** Wisp reflection brightness 0.25..1. */
    lit: 0.85,
    /** 1 for flat themes (crisp opaque ripples, no semi-transparent wash); 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  float R = p_radius;
  float dPool = r - R;
  float cyc = max(1.0, floor(p_cycles + 0.5));

  // Two outward-drifting concentric ripples repeating seamlessly every loop period.
  float t1 = fract(U * cyc);
  float t2 = fract(U * cyc + 0.5);
  float r1 = mix(0.20, R * 0.94, t1);
  float r2 = mix(0.20, R * 0.94, t2);
  // Keep pixel-art ripples >= 0.92 art pixels in half-width so curved rings stay unbroken solid pixel rings.
  float w1 = max(0.052 * (1.0 - 0.45 * t1), 0.92 * PIXEL);
  float w2 = max(0.052 * (1.0 - 0.45 * t2), 0.92 * PIXEL);

  float fade1 = mix(1.0 - smoothstep(0.72, 1.0, t1), step(t1, 0.80), S);
  float fade2 = mix(1.0 - smoothstep(0.72, 1.0, t2), step(t2, 0.80), S);
  float ring1 = stroke(r - r1, w1) * fade1;
  float ring2 = stroke(r - r2, w2) * fade2;
  float rings = max(ring1, ring2);

  // Soft central wisp reflection pool in c0/c1, solid inner core disc on flat themes.
  float dReflect = r - R * (0.48 + 0.06 * sin(U * 6.2831853 * cyc));
  float reflectFill = fillw(dReflect, 0.5);
  float poolFill = fill(dPool);

  float b = clamp(p_lit, 0.28, 1.0);

  // Flat themes: opaque reflection disc (c1 + c0 heart) and crisp unbroken c2 accent ripple ring — zero ghosting!
  float flatMask = max(reflectFill, rings * step(r, R));
  vec3 flatCol = mix(c2, mix(c1, c0, fillw(r - R * 0.28, 0.4)), reflectFill);
  float dRingNearest = min(abs(r - r1) - w1, abs(r - r2) - w2);
  float flatInkD = min(dReflect, dRingNearest * 1.8);

  // Soft themes: glowing fen water mirror with deep c1 base, luminous c0 reflection, and c2 rippling edges.
  float softBase = poolFill * (0.34 + 0.28 * b) * (1.0 - smoothstep(0.2, R, r) * 0.55);
  float softCenter = halo(max(r, 0.0), R * 0.62) * (0.55 * b);
  float softA = clamp(max(max(softBase, softCenter), rings * 0.78), 0.0, 1.0);
  vec3 softCol = mix(c1, c0, clamp(softCenter + 0.25, 0.0, 1.0));
  softCol = mix(softCol, c2, clamp(rings * 0.88, 0.0, 1.0));

  float a = mix(softA, flatMask, S);
  vec3 rgb = mix(softCol, inked(flatCol, flatInkD), S);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
