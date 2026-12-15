// Shapes for ui.rubber-dome-key-collapse:
// - pocketFrame: recessed rounded-square keypad switch housing with backlit corner traces
// - siliconeDome: translucent curved rubber dome that sags inward with concentric fold wrinkles and reactive skin sheen
// - contactPill: central carbon actuator pad beneath the dome crown that lights up on press
import { defineShape } from '../core/define.ts';

export const pocketFrame = defineShape({
  name: 'pocket-frame',
  about: 'A recessed rounded-square switch pocket with backlit rim and corner circuit traces (c0 housing, c1 rim backlight, c2 active trace).',
  params: {
    /** Outer pocket half-size in uv units. */
    size: 0.78,
    /** Backlight brightness multiplier. */
    backlight: 1.0,
    /** Pressure sag phase 0..1 synced to U. */
    cycles: 1,
    /** Depth of pressure modulation (0 holds steady). */
    sag: 1.0,
  },
  thin: '',
  glsl: `
float sdBoxR(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - (b - vec2(r));
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float nCyc = max(1.0, floor(p_cycles + 0.5));
  float press = p_sag * (0.45 + 0.55 * (0.5 - 0.5 * cos(6.2831853 * U * nCyc)));

  float dOuter = sdBoxR(uv, vec2(p_size), 0.16);
  float dWell = sdBoxR(uv, vec2(p_size * 0.80), 0.12);
  float dRim = max(dOuter, -dWell);

  float bodyA = fill(dOuter);
  float rimA = fillw(dRim, 0.12);

  // Subtle circuit traces running orthogonally from the central dome pocket to the four housing walls
  float traceW = max(0.036, PIXEL * 1.1);
  float dCross = min(abs(uv.x), abs(uv.y)) - traceW * 0.5;
  float r = length(uv);
  float traceMask = smoothstep(p_size * 0.42, p_size * 0.52, r) * (1.0 - smoothstep(p_size * 0.86, p_size * 0.96, r));
  float traceA = fillw(dCross, 0.07) * traceMask;

  // Corner backlit LED notches glowing inside the switch bezel
  vec2 cp = abs(uv) - vec2(p_size * 0.68);
  float dCorner = length(cp) - max(0.055, PIXEL * 1.1);
  float cornerA = fillw(dCorner, 0.08);

  // Switch pocket housing rim shines cleanly in c0 (secondary), contrasting with the translucent dome (primary) and active corner traces (c2)
  vec3 wellCol = c0 * mix(0.42, 0.96, rimA);
  float bl = clamp(p_backlight * (0.65 + 0.35 * press), 0.2, 1.8);
  float dInnerLip = abs(dWell) - max(0.025, PIXEL * 0.9);
  float innerLipA = fillw(dInnerLip, 0.06);
  wellCol = mix(wellCol, c1 * min(1.25, 0.78 + 0.30 * bl), innerLipA * 0.80);
  wellCol = mix(wellCol, c2 * min(1.3, 0.85 + 0.35 * press), max(traceA * 0.92, cornerA * 0.95));

  float edgeGuard = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloGlow = EDGE * 0.48 * clamp(p_backlight, 0.2, 1.5) * halo(max(dOuter, 0.0), 0.16) * edgeGuard;
  float a = clamp(max(bodyA, haloGlow), 0.0, 1.0);
  vec3 col = mix(c0, inked(wellCol, dOuter), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const siliconeDome = defineShape({
  name: 'silicone-dome',
  about:
    'A clear curved rubber dome that bows inward under finger pressure, darkening its sheen where it bends and forming concentric fold wrinkles (c0 dome, c1 shaded skirt, c2 sheen).',
  params: {
    /** Resting dome radius in uv units. */
    radius: 0.58,
    /** Depth of inward sag and skirt bulge (0.25..2.0). */
    sag: 1.0,
    /** Strength of the curved specular sheen across the rubber skin (0.2..2.0). */
    sheen: 1.0,
    /** Number of pressure-sag cycles per period (whole number 1..3). */
    cycles: 1,
    /** Number of concentric silicone fold wrinkle rings (1..4). */
    wrinkles: 2,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float nCyc = max(1.0, floor(p_cycles + 0.5));
  float wave = 0.5 - 0.5 * cos(6.2831853 * U * nCyc);
  float sag = p_sag * (0.35 + 0.65 * wave);
  float bend = clamp(sag * 0.52, 0.0, 1.0);

  // Outer rubber skirt visibly bulges outward as the crown bows inward under finger pressure
  float rBulge = p_radius * (1.0 + 0.12 * bend);
  float r = length(uv);
  float rn = r / max(rBulge, 0.05);
  float d = r - rBulge;
  float bodyA = fill(d);

  // Curved dome surface normal approximation: arches convexly when relaxed, dimples sharply inward as bend rises
  float dimple = bend * exp(-rn * rn * 3.8);
  float slope = clamp(rn - dimple * 1.45, 0.0, 1.0);

  // Concentric silicone fold wrinkle rings that sharpen where the dome bends
  float wCount = max(1.0, floor(p_wrinkles + 0.5));
  float ringPhase = cos((rn - 0.20) * wCount * 6.2831853 * 0.85);
  float wrinkleMask = smoothstep(0.18, 0.36, rn) * (1.0 - smoothstep(0.84, 0.96, rn));
  float wrinkleBand = smoothstep(0.20, 0.78, ringPhase) * wrinkleMask * (0.28 + 0.72 * bend);

  // Broad curved specular sheen along the upper-left dome skin:
  // bright when relaxed, darkens and pulls inward where the crown bends under finger weight
  vec2 shineP = uv - vec2(-rBulge * (0.34 - 0.08 * bend), rBulge * (0.34 - 0.08 * bend));
  float dArc = length(vec2(shineP.x * 0.74 + shineP.y * 0.67, -shineP.x * 0.67 + shineP.y * 0.74) * vec2(0.85, 2.1)) - rBulge * 0.24;
  float arcA = fillw(dArc, 0.12);
  // Secondary lower-right rim sheen
  vec2 rimRefP = uv - vec2(rBulge * 0.36, -rBulge * 0.35);
  float dRimRef = length(rimRefP) - rBulge * 0.11;
  float rimRefA = fillw(dRimRef, 0.09);

  // Sheen darkens dramatically where it bends and brightens crisp and glossy as pressure eases
  float sheenMod = clamp(p_sheen * (1.38 - 1.28 * bend), 0.04, 1.65);
  // Outer translucent rim lip
  float rimW = max(0.072 * rBulge, PIXEL * 1.25);
  float dLip = abs(d + rimW * 0.5) - rimW * 0.5;
  float lipA = fillw(dLip, 0.09);

  // Shade rubber dome: luminous c0 rim & convex crown, rich c1 in concave sag & fold rings, crisp c2 skin sheen
  vec3 colBody = mix(c1 * 0.82, c0, 0.34 + 0.52 * (1.0 - slope));
  colBody *= 1.0 - 0.48 * dimple;
  colBody = mix(colBody, c1 * 0.58, wrinkleBand * 0.65);
  colBody = mix(colBody, c0 * 1.08, lipA * 0.84);
  colBody = mix(colBody, c2, clamp((arcA * 0.88 + rimRefA * 0.45) * sheenMod, 0.0, 0.96));

  float edgeGuard = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float bloom = EDGE * 0.36 * halo(max(d, 0.0), 0.12) * edgeGuard;
  float a = clamp(max(bodyA, bloom), 0.0, 1.0);
  vec3 col = mix(c0, inked(colBody, d), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const contactPill = defineShape({
  name: 'contact-pill',
  about: 'A central carbon actuator pill beneath the dome crown that pulses bright as the dome bottoms out (c0 pill, c1 hot contact, c2 outer ring).',
  params: {
    /** Contact pill radius in uv units. */
    radius: 0.36,
    /** Pressure cycles per period (whole number 1..3). */
    cycles: 1,
    /** Sag depth driving the contact pulse brightness. */
    sag: 1.0,
    /** Backlight multiplier. */
    backlight: 1.0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float nCyc = max(1.0, floor(p_cycles + 0.5));
  float wave = 0.5 - 0.5 * cos(6.2831853 * U * nCyc);
  float press = clamp(p_sag * (0.3 + 0.7 * wave) * 0.65, 0.0, 1.2);

  float r = length(uv);
  float rad = p_radius * (0.80 + 0.28 * press);
  float d = r - rad;
  float bodyA = fillw(d, max(rad * 0.65, 0.12));

  // Crisp inner contact cross-pad marking the switch actuator
  float barW = max(rad * 0.24, PIXEL * 0.95);
  float dCross = min(
    max(abs(uv.x) - rad * 0.56, abs(uv.y) - barW * 0.5),
    max(abs(uv.y) - rad * 0.56, abs(uv.x) - barW * 0.5)
  );
  float crossA = fillw(dCross, 0.08);

  float rimW = max(rad * 0.18, PIXEL * 0.9);
  float dRing = abs(r - rad * 0.84) - rimW * 0.5;
  float ringA = fillw(dRing, 0.08);

  vec3 colPill = mix(c0 * (0.72 + 0.35 * press), c2, ringA * 0.75);
  colPill = mix(colPill, c1, crossA * (0.55 + 0.40 * press));

  float edgeGuard = 1.0 - smoothstep(0.76, 0.98, length(uv));
  float bloom = EDGE * 0.58 * clamp(p_backlight * (0.55 + 0.55 * press), 0.2, 1.5) * halo(max(d, 0.0), rad * 0.95 + 0.08) * edgeGuard;
  float a = clamp(max(bodyA, bloom), 0.0, 1.0);
  float inkD = d * max(1.0, 0.14 / max(rad, 0.05));
  vec3 col = mix(c0, inked(colPill, inkD), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});
