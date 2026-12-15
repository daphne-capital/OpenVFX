// Custom shape for ambient.ski-school-lesson-line: a fluttering two-tone ski-school pennant on a short ski pole.
// Uses integer wave cycles per period (TAU * p_wave * U) and PLAY for a seamless sustained loop.
import { defineShape } from '../core/define.ts';

/**
 * A bright two-tone ski-school instructor flag snapping in the mountain breeze on a short ski pole with grip and
 * snow basket: c0 main cloth, c1 pole/basket/hoist chevron, c2 diagonal accent stripe and sunlit wave crests.
 */
export const lessonFlag = defineShape({
  name: 'lesson-flag',
  about:
    'A fluttering ski-school pennant on a short pole: c0 main cloth, c1 ski pole/basket/chevron band, c2 bright diagonal stripe and crest sheen.',
  params: {
    /** Amplitude of cloth ripple and snap (0.25..2). */
    flutter: 1,
    /** Integer cloth wave cycles per loop period for seamless looping (1..4). */
    wave: 2,
    /** Width multiplier of the diagonal chevron stripe on the flag (0.4..1.8). */
    stripe: 1,
    /** Soft outer glow on soft themes (0..1). */
    bloom: 1,
  },
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  return sdBox(p, b - vec2(r)) - r;
}
vec4 shape(vec2 uv) {
  float minT = max(PIXEL * 0.85, 0.036);
  float poleX = -0.52;

  // Short ski pole on the left: shaft, top pommel knob, ergonomic hand grip and circular snow-basket near base.
  float dShaft = sdRoundBox(uv - vec2(poleX, -0.02), vec2(max(0.044, minT), 0.68), 0.018);
  float dPommel = length(uv - vec2(poleX, 0.68)) - max(0.082, minT * 1.5);
  float dGrip = sdRoundBox(uv - vec2(poleX, -0.44), vec2(max(0.068, minT * 1.35), 0.14), 0.025);
  float dBasket = sdRoundBox(uv - vec2(poleX, -0.60), vec2(0.16, max(0.036, minT * 0.85)), 0.016);
  float dPole = min(min(dShaft, dPommel), min(dGrip, dBasket));

  // Fluttering pennant cloth extending right from the pole (x from poleX to +0.72, y centred around +0.26).
  float clothSpan = 1.22;
  float along = clamp((uv.x - poleX) / clothSpan, 0.0, 1.0);
  float amp = clamp(p_flutter, 0.1, 2.2) * 0.11;
  float cycles = max(1.0, floor(p_wave + 0.5));
  float phase = along * 6.2 - 6.2831853 * cycles * U + fract(PLAY * 7.3) * 6.2831853;
  float waveY = sin(phase) * amp * pow(along, 1.15);
  float crest = cos(phase) * along;

  // Gently tapered swallowtail / ski-school pennant shape that billows cleanly in the breeze.
  float halfH = mix(0.36, 0.21, along);
  vec2 clothP = vec2(uv.x - (poleX + clothSpan * 0.5), uv.y - (0.26 + waveY));
  float dClothBase = sdRoundBox(clothP, vec2(clothSpan * 0.5, halfH), 0.035);
  // Subtle swallowtail V-notch cut at the trailing right edge.
  float notch = -(length(vec2((uv.x - (poleX + clothSpan + 0.06)) * 0.9, (uv.y - (0.26 + waveY)) * 1.35)) - 0.16);
  float dCloth = max(dClothBase, notch);

  float dAll = min(dPole, dCloth);
  float coverPole = fillw(dPole, max(0.16, PIXEL * 1.4));
  float coverCloth = fillw(dCloth, max(0.18, PIXEL * 1.4));
  float coverAll = max(coverPole, coverCloth);

  // Two-tone ski-school diagonal chevron & hoist band across the waving cloth:
  // c0 main cloth (~38%), c1 ski pole/basket & bold hoist chevron (~30%), c2 crisp diagonal stripe (~32%).
  float sBold = clamp(p_stripe, 0.35, 2.0);
  float localY = (uv.y - (0.26 + waveY)) / max(halfH, 0.1);
  float diag = along * 1.45 - abs(localY) * 0.42;
  float dAccentStripe = abs(diag - 0.68) - 0.145 * sBold;
  float dDarkChevron = abs(diag - 0.24) - 0.105 * sBold;
  float accentMask = fillw(dAccentStripe, max(0.09, PIXEL * 1.3));
  float darkMask = fillw(dDarkChevron, max(0.09, PIXEL * 1.3));

  // Cloth shading follows the travelling wave crests so the breeze reads dynamically in every theme.
  float shade = 0.88 + 0.20 * crest;
  vec3 clothCol = c0 * shade;
  clothCol = mix(clothCol, c1 * (0.92 + 0.16 * crest), darkMask * 0.94);
  clothCol = mix(clothCol, c2 * (0.95 + 0.18 * max(crest, 0.0)), accentMask * 0.96);

  // Pole in c1 (secondary) with bright pommel/basket rim in c2 (accent).
  vec3 poleCol = mix(c1 * 0.96, c2, fillw(min(dPommel, dBasket), max(0.14, PIXEL * 1.3)) * 0.45);
  vec3 bodyCol = mix(clothCol, poleCol, clamp(coverPole / max(coverAll, 1e-4), 0.0, 1.0));

  float inkD = dAll * max(1.0, 0.075 / max(minT, 0.01));
  vec3 inkedCol = inked(bodyCol, inkD);

  // Soft sunlit snow-glare halo on soft themes (tapered well inside quad edges).
  float haloA = EDGE * p_bloom * (0.30 + 0.12 * min(p_flutter, 1.6)) * halo(max(dAll, 0.0), 0.15)
              * (1.0 - smoothstep(0.84, 1.0, max(abs(uv.x), abs(uv.y))));
  float a = max(coverAll, haloA);
  vec3 outRgb = mix(mix(c2, c0, 0.4), inkedCol, clamp(coverAll / max(a, 1e-4), 0.0, 1.0));
  return vec4(outRgb, a);
}`,
});
