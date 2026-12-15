// Wagon axle grease drip shapes: an iron-banded wooden wheel hub box with a recessed annular
// grease gap packed with glistening tallow paste around the axle end, and a flat wooden paddle.
// All shapes are WGSL-portable GLSL ES 3.00 and use only role colours c0, c1, c2.
import { defineShape } from '../core/define.ts';

/** Iron-banded wooden wagon wheel hub box with spoke stubs, axle end, and glossy tallow paste packing the gap. */
export const wagonHubBox = defineShape({
  name: 'wagon-hub-box',
  about:
    'Wooden wagon hub box with spoke stubs, recessed grease cavity packed with glossy tallow paste, and central axle end: c0 wooden hub and iron bands, c1 glistening tallow paste, c2 brass axle collar and gleam.',
  params: {
    /** How full the annular gap around the axle is packed with tallow paste (0.25..1). */
    fill: 0.78,
    /** Warmth and wet specular gloss of the pressed tallow paste (0.3..2). */
    warmth: 1,
    /** Paddle compression pulse depth darkening and shining the paste (0..2). */
    press: 1,
    /** Number of radial wooden spoke stubs around the hub rim (4..10). */
    spokes: 6,
    /** Per-play seed. */
    phase: 0,
  },
  thin: '',
  glsl: `
float sdBoxW(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ph = fract(p_phase);

  // Radial wooden wheel spoke stubs peeking out around the iron-bound hub perimeter.
  float nSp = max(4.0, floor(p_spokes + 0.5));
  float sector = 6.2831853 / nSp;
  float localA = mod(ang + sector * 0.5 + ph * 6.2831853, sector) - sector * 0.5;
  vec2 spP = vec2(cos(localA), sin(localA)) * r;
  float dSpoke = sdBoxW(spP - vec2(0.58, 0.0), vec2(0.14, 0.072), 0.025);

  // Main cylindrical wooden hub body + outer/inner iron hoop bands.
  float dHub = r - 0.56;
  float dAll = min(dHub, dSpoke);
  float bodyA = fill(dAll);
  float inHub = fillw(dHub, 0.14) * bodyA;
  float ironRim = fillw(abs(r - 0.52) - 0.042, 0.12) * inHub;

  // Recessed annular grease gap (hub box cavity) encircling the iron axle end.
  float dGapOuter = r - 0.40;
  float dAxle = r - 0.17;
  float inGap = fillw(dGapOuter, 0.12) * (1.0 - fillw(dAxle, 0.12)) * inHub;
  float inAxle = fillw(dAxle, 0.12) * inHub;

  // Iron linchpin bar slotted through the centre of the protruding axle end.
  float dPin = sdBoxW(uv, vec2(0.036, 0.125), 0.014);
  float inPin = fillw(dPin, 0.10) * inAxle;
  float axleRim = fillw(abs(dAxle) - 0.022, 0.10) * inHub;

  // Soft tallow paste packing the annular gap: expands smoothly with p_fill and compresses under paddle beat.
  float pressBeat = 0.5 - 0.5 * cos(U * 6.2831853);
  float fl = clamp(p_fill, 0.25, 1.0);
  // Angular coverage of packed paste wraps from lower-right upward around the axle as fillLevel increases.
  float arcPhase = fract((ang + 1.15) / 6.2831853);
  float pasteArc = smoothstep(fl + 0.08, fl - 0.05, arcPhase);
  float lumpy = 0.022 * sin(ang * 5.0 + ph * 6.2831853) + 0.014 * cos(ang * 9.0 - ph * 4.0);
  float pasteR = mix(0.24, 0.395, fl) + lumpy + 0.015 * pressBeat * clamp(p_press, 0.0, 2.0);
  float inPaste = fillw(r - pasteR, 0.12) * inGap * max(pasteArc, step(0.92, fl));

  // Pressing with the paddle darkens the rich paste slightly while lifting a bright glossy sheen along its curve.
  float pressAmt = pressBeat * clamp(p_press, 0.0, 2.0) * 0.45;
  float glossArc = exp(-abs(r - (0.26 + 0.06 * fl)) * 18.0) * smoothstep(-0.3, 0.65, uv.x * 0.6 + uv.y * 0.8);
  float sheen = clamp(glossArc * (0.45 + 0.55 * clamp(p_warmth, 0.3, 2.0)) * (0.75 + 0.5 * pressAmt), 0.0, 1.0);

  // Subtle concentric wood-grain texture on the hub face.
  float grain = 0.88 + 0.12 * sin(r * 42.0 + sin(ang * 3.0) * 1.4);

  // Subtle lantern rim-light bevel around the wooden spokes and outer hub so dark wood reads cleanly on dark backdrops.
  float rimBevel = fillw(abs(dAll + 0.025) - 0.018, 0.10) * bodyA * (1.0 - inGap);
  vec3 woodCol = mix(c0 * 0.64, c0 * 1.08, clamp((uv.y + 0.65) / 1.3, 0.0, 1.0)) * grain;
  woodCol = mix(woodCol, mix(c0 * 1.35, c2, 0.42), rimBevel * (EDGE > 0.2 ? 0.62 : 0.32));
  vec3 ironCol = mix(c0 * 0.36, c2 * 0.72, 0.36);
  vec3 gapShadow = c0 * 0.20;
  vec3 pasteCol = mix(c1 * (1.06 - 0.24 * pressAmt), c2 * 1.12, sheen * 0.82);
  vec3 axleCol = mix(c0 * 0.40, c2 * 0.92, clamp(0.35 + (uv.y + 0.18) * 1.5, 0.0, 0.95));

  vec3 col = woodCol;
  col = mix(col, ironCol, ironRim * 0.88);
  col = mix(col, gapShadow, inGap);
  col = mix(col, pasteCol, inPaste);
  col = mix(col, axleCol, inAxle);
  col = mix(col, c2, clamp(axleRim * 0.85 + inPin * 0.92, 0.0, 0.95));

  float quadFade = 1.0 - smoothstep(0.76, 0.95, r);
  float bloom = EDGE * 0.32 * clamp(p_warmth, 0.3, 2.0) * halo(max(dGapOuter, 0.0), 0.14) * quadFade;
  float a = max(bodyA, bloom);

  vec3 finalRgb = mix(c1, inked(col, dAll), clamp(bodyA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

/** Flat carved wooden greasing paddle coated at its blade tip with a glossy dab of tallow paste. */
export const tallowPaddle = defineShape({
  name: 'tallow-paddle',
  about:
    'Flat wooden tallow-packing paddle with a greased blade tip: c0 carved wooden handle, c1 soft tallow paste coating the blade, c2 glossy wet highlight.',
  params: {
    /** Amount of tallow paste clinging to the paddle blade (0.25..1). */
    fill: 0.78,
    /** Warm gloss highlight on the coated blade (0.3..2). */
    warmth: 1,
  },
  thin: '',
  glsl: `
float sdBoxP(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  // Paddle oriented along +x: blade tip at left (-0.52), carved handle extending right (+0.56).
  float dBlade = sdBoxP(uv - vec2(-0.22, 0.0), vec2(0.32, 0.17), 0.06);
  float dHandle = sdBoxP(uv - vec2(0.28, 0.0), vec2(0.30, 0.075), 0.035);
  float dAll = min(dBlade, dHandle);
  float bodyA = fill(dAll);

  // Soft mound of tallow paste clinging to the flat blade end.
  float coatSpan = mix(0.16, 0.30, clamp(p_fill, 0.25, 1.0));
  float dPaste = sdBoxP(uv - vec2(-0.54 + coatSpan * 0.5, -0.02), vec2(coatSpan * 0.55, 0.155), 0.07);
  float inPaste = fillw(dPaste, 0.14) * bodyA;

  // Glossy wet highlight along the bevelled edge of the tallow paste.
  float dSpec = sdBoxP(uv - vec2(-0.44 + coatSpan * 0.25, 0.055), vec2(coatSpan * 0.34, 0.036), 0.02);
  float inSpec = fillw(dSpec, 0.12) * inPaste;

  // Wooden grain stripe and crisp upper edge bevel so the flat paddle reads clearly on dark backdrops.
  float handleRib = fillw(abs(uv.y) - 0.024, 0.10) * fillw(dHandle, 0.12) * (1.0 - inPaste);
  float topEdge = fillw(abs(dAll + 0.03) - 0.018, 0.10) * smoothstep(-0.02, 0.10, uv.y) * bodyA;

  vec3 woodCol = mix(c0 * 0.72, c0 * 1.18, clamp((uv.y + 0.18) / 0.36, 0.0, 1.0));
  woodCol = mix(woodCol, c0 * 0.48, handleRib * 0.52);
  woodCol = mix(woodCol, mix(c0, c2, 0.5), topEdge * 0.55);
  vec3 pasteCol = mix(c1 * 0.94, c2, clamp(inSpec * (0.58 + 0.35 * clamp(p_warmth, 0.3, 2.0)), 0.0, 0.96));
  vec3 col = mix(woodCol, pasteCol, inPaste);

  float quadFade = (1.0 - smoothstep(0.72, 0.95, abs(uv.x))) * (1.0 - smoothstep(0.55, 0.92, abs(uv.y)));
  float bloom = EDGE * 0.34 * clamp(p_warmth, 0.3, 2.0) * halo(max(dAll, 0.0), 0.10) * quadFade;
  float a = max(bodyA, bloom);

  vec3 finalRgb = mix(c1, inked(col, dAll), clamp(bodyA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});
