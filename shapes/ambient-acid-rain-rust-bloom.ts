// Ground-plane rust bloom and sizzling acid corrosion patch for ambient.acid-rain-rust-bloom.
// Uses PLAY (constant across loop wraps) for the plate pattern and periodic sin(TAU * U) for seamless pulsing.
import { defineShape } from '../core/define.ts';

export const rustBloom = defineShape({
  name: 'rust-bloom',
  about:
    'An organic corroded rust bloom on a dented hull plate: c1 jagged oxidized crust, c0 pitted acid pool, and c2 sizzling reaction pits.',
  params: {
    /** Mean radius of the bloom inside the quad (-1..1). Leave room for jagged lobes and soft halo. */
    radius: 0.76,
    /** Strength of crust jaggedness, sizzling pit pulsing and reaction blisters (0.25..2). */
    pulse: 1,
    /** Outer halo strength on soft themes (0..1). */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Slightly wider than tall so the patch reads as a hull plate deposit even in top-down views.
  vec2 q = vec2(uv.x, uv.y * 1.18);
  float r = length(q);
  vec2 seedOff = vec2(fract(PLAY * 13.37) * 5.0, fract(PLAY * 29.71) * 5.0);

  // Seamless breathing wave across each loop period (U wraps 0..1).
  float breath = 0.5 + 0.5 * sin(6.2831853 * U);
  float pScale = clamp(p_pulse, 0.2, 2.5);

  // Irregular corroded rust outline: multi-octave fbm roughness instead of symmetric star lobes.
  float rough = fbm(q * 3.4 + seedOff) - 0.5;
  float chip = vnoise(q * 7.8 + seedOff * 1.7 + 2.3) - 0.5;
  float edgeR = p_radius * (0.91 + 0.045 * breath * min(pScale, 1.5))
              + rough * (0.24 + 0.09 * pScale)
              + chip * (0.07 + 0.03 * pScale);
  float d = r - edgeR;

  // Inner pitted rust crust and stepped oxidation bands (stays fixed across loop wraps).
  float grain = fbm(q * 5.4 + seedOff + 4.2);
  float pitNoise = vnoise(q * 11.5 + seedOff * 0.9);
  float crustMask = smoothstep(edgeR * 0.34, edgeR * 0.78, r + (grain - 0.5) * 0.34);
  // Subtle terraced rust crust contour so flat/toon/pixel styles show clear crust layers.
  float crustBand = mix(crustMask, smoothstep(0.36, 0.58, crustMask), 1.0 - EDGE * 0.65);

  // Colour split: c0 (primary) fills the active acid bed, c1 (secondary) forms the rough oxidized outer crust.
  vec3 col = mix(c0, c1, crustBand);
  // Pitted metal surface variation (preserves recolour fidelity on every backdrop).
  col *= 0.80 + 0.34 * grain - 0.12 * smoothstep(0.55, 0.85, pitNoise);

  // Six periodic sizzling contact pits & organic fizz blisters inside the hull bloom (c2 = core / bright reaction).
  float pitMask = 0.0;
  float ringMask = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float pa = fi * 1.0471975 + fract(PLAY * 7.13 + fi * 0.41) * 0.85;
    float pr = p_radius * (0.16 + 0.46 * hash21(vec2(fi + 1.3, floor(PLAY * 53.0))));
    vec2 pc = vec2(cos(pa), sin(pa)) * pr;
    float phase = fract(U + fi * 0.16667 + hash21(vec2(fi, 4.1)) * 0.25);
    float fizz = sin(phase * 3.14159265);
    // Slight organic noise jitter so blisters read as corroded pits rather than geometric bullseyes.
    float jitter = (vnoise(q * 13.0 + seedOff + fi * 3.7) - 0.5) * 0.032;
    float distP = length(q - pc) + jitter;
    float spotR = (0.028 + 0.040 * fizz) * (0.65 + 0.30 * pScale);
    float dp = distP - spotR;
    float spotA = fillw(dp, max(spotR * 1.6, max(PIXEL * 1.4, 0.045))) * smoothstep(0.05, 0.35, fizz);
    pitMask = max(pitMask, spotA);

    float ringR = spotR + 0.11 * phase * (0.7 + 0.30 * pScale);
    float dr = abs(distP - ringR) - (0.012 + 0.005 * pScale);
    float rA = fillw(dr, max(0.055, PIXEL * 1.5)) * (1.0 - phase) * smoothstep(0.0, 0.22, phase);
    ringMask = max(ringMask, rA);
  }

  // Blend sizzling reaction pits and expanding organic fizz rings into c2.
  col = mix(col, c2, clamp(pitMask * 0.9 + ringMask * 0.5, 0.0, 1.0));

  // Outer coverage: crisp inked body on flat themes, plus soft caustic halo on soft themes (tapered before quad edge).
  float body = fill(d);
  float glowHalo = EDGE * p_bloom * 0.40 * halo(max(d, 0.0), 0.18 + 0.04 * pScale) * (1.0 - smoothstep(0.86, 1.0, length(uv)));
  float a = max(body, glowHalo);

  vec3 inkedBody = inked(col, d);
  vec3 finalRgb = mix(mix(c0, c1, 0.5), inkedBody, clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});
