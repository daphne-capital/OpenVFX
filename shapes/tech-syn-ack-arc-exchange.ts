// Syn Ack Arc Exchange shapes: twin squat tidewater bank lamps and the narrow shimmering strait
// water surface carrying their patient reflections and low atmospheric mist haze.
import { defineShape } from '../core/define.ts';

/**
 * Squat maritime tidewater lamp standing on a chamfered bank plinth, with a domed cap,
 * ribbed lantern cage and pulsing luminous core.
 * c0 = squat plinth & lantern cap (secondary), c1 = glass cage & frame glow (primary),
 * c2 = bright pulsing lantern core filament (core).
 */
export const tidewaterNodeLamp = defineShape({
  name: 'tidewater-node-lamp',
  about: 'A squat tidewater bank lamp with chamfered plinth, lantern glass cage, domed cap and pulsing bright core.',
  params: { glow: 1.1, pulse: 0.5, open: 1, bloom: 1 },
  thin: '',
  glsl: `float sdRoundBoxLamp(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  if (p_open < 0.06) return vec4(0.0);
  float op = clamp(p_open, 0.0, 1.0);
  float g = clamp(p_glow, 0.0, 2.2);
  float pls = clamp(p_pulse, 0.0, 1.0);
  float level = clamp(0.32 + 0.68 * pls, 0.0, 1.0);

  // All geometry inset cleanly inside [-0.72, 0.72] so soft glow and toon ink never clip the quad edge.
  // 1. Squat stone/iron bank plinth base.
  float dPlinth = sdRoundBoxLamp(uv - vec2(0.0, -0.40) * op, vec2(0.46, 0.16) * op, 0.04 * op);
  // 2. Squat lantern glass chamber sitting on the plinth.
  float dGlass = sdRoundBoxLamp(uv - vec2(0.0, -0.02) * op, vec2(0.34, 0.25) * op, 0.06 * op);
  // 3. Overhanging domed weather cap + top finial nub.
  float dCap = sdRoundBoxLamp(uv - vec2(0.0, 0.29) * op, vec2(0.44, 0.10) * op, 0.07 * op);
  float dFinial = length(uv - vec2(0.0, 0.44) * op) - 0.075 * op;
  float dShell = min(dPlinth, min(dCap, dFinial));
  float dBody = min(dShell, dGlass);

  float bodyFill = fill(dBody);
  float glassFill = fillw(dGlass, 0.14);
  float shellFill = fillw(dShell, 0.12);

  // Vertical brass/iron guard mullions across the squat glass window.
  float barW = max(0.03 * op, PIXEL * 1.15);
  float dBarL = abs(uv.x + 0.16 * op) - barW;
  float dBarR = abs(uv.x - 0.16 * op) - barW;
  float barsM = fillw(min(dBarL, dBarR), 0.06) * glassFill;

  // Bright pulsing lantern core inside the glass chamber (scales by radius so flat themes pulse cleanly).
  float coreR = (0.10 + 0.11 * level * min(g, 1.6)) * op;
  float dCore = length((uv - vec2(0.0, -0.01) * op) * vec2(0.92, 1.15)) - coreR;
  float coreFill = fillw(dCore, 0.12) * glassFill;

  // Soft warm beacon aura around the lantern chamber in soft themes only.
  float aura = EDGE * p_bloom * min(g, 1.9) * (0.34 + 0.56 * pls) * halo(max(dGlass, 0.0), 0.34 * op) * (1.0 - smoothstep(0.76, 0.98, length(uv)));

  // Shade the squat plinth & dome cap with subtle metallic vertical bevel.
  float vShade = clamp((uv.y + 0.55 * op) / max(1.0 * op, 0.05), 0.0, 1.0);
  vec3 shellCol = c0 * (0.64 + 0.36 * vShade);
  // Subtle warm top-rim reflection on the plinth below the glowing glass.
  float plinthLit = smoothstep(-0.34 * op, -0.22 * op, uv.y) * fillw(dPlinth, 0.1);
  shellCol = mix(shellCol, c1, plinthLit * (0.28 + 0.38 * pls));

  // Glass chamber glows from c1 into hot c2 at the core.
  vec3 glassCol = mix(c1 * (0.72 + 0.28 * level), c2, coreFill * (0.72 + 0.28 * pls));
  glassCol = mix(glassCol, c0 * 0.72, barsM * 0.78);

  vec3 col = mix(shellCol, glassCol, glassFill * (1.0 - shellFill * 0.85));
  float a = max(bodyFill, aura);
  if (a < 0.002) return vec4(0.0);
  vec3 finalCol = mix(c1, inked(col, dBody), clamp(bodyFill / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalCol, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Narrow tidewater strait surface lying between the twin lamps: deep rippling water,
 * twin shimmering vertical lamp reflections, central crossing shimmer, and low water haze.
 * c0 = deep strait water (secondary), c1 = rippling water crests & mist haze (primary),
 * c2 = shimmering lamp reflections on the water (accent).
 */
export const tidewaterStrait = defineShape({
  name: 'tidewater-strait',
  about: 'A shimmering narrow tidewater channel carrying twin rippling lamp reflections and low atmospheric haze.',
  params: { haze: 1, leftLit: 0.5, rightLit: 0.5, arcLit: 0.5, ripples: 2, open: 1, bloom: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  if (p_open < 0.06) return vec4(0.0);
  float op = clamp(p_open, 0.0, 1.0);
  float hz = clamp(p_haze, 0.15, 2.2);
  float rCycles = max(1.0, floor(p_ripples + 0.5));
  float phase = 6.2831853 * U * rCycles;
  float seedA = fract(PLAY * 13.17) * 5.0;

  // Tapered horizon water-channel silhouette inset cleanly inside [-0.88, 0.88] x [-0.70, 0.70].
  // Keeps horizontal span under the twin banks during close while collapsing vertically cleanly to 0.
  float xHalf = 0.86 * (0.58 + 0.42 * op);
  float xNorm = uv.x / max(xHalf, 0.05);
  float ySpan = (0.58 - 0.14 * xNorm * xNorm) * op * op;
  float shoreWave = 0.032 * sin(uv.x * 7.5 + phase + seedA) * op;
  float bankNotch = 0.024 * sin(uv.y * 8.5 + seedA) * op;
  float dX = abs(uv.x) - (xHalf + bankNotch);
  float dY = abs(uv.y - shoreWave * 0.4) - max(ySpan, 0.01);
  // Smooth rounded water channel silhouette.
  float bevel = min(0.16 * op, max(ySpan * 0.85, 0.01));
  vec2 q = vec2(max(dX + bevel, 0.0), max(dY + bevel, 0.0));
  float dWater = length(q) + min(max(dX + bevel, dY + bevel), 0.0) - bevel;

  float waterFill = fill(dWater);
  float softHalo = EDGE * 0.36 * p_bloom * min(hz, 1.8) * halo(max(dWater, 0.0), 0.18 * op);
  if (waterFill < 0.002 && softHalo < 0.002) return vec4(0.0);

  // Seamless U-periodic horizontal tidewater ripple bands.
  float rip1 = 0.5 + 0.5 * sin(uv.y * 26.0 + uv.x * 3.2 + phase);
  float rip2 = 0.5 + 0.5 * sin(uv.y * 42.0 - uv.x * 4.8 - phase + seedA);
  float waveBand = rip1 * 0.62 + rip2 * 0.38;

  // Deep strait water body (c0) with rippled crest highlights (c1).
  float depthGrad = clamp((uv.y + 0.58 * op) / max(1.16 * op, 0.05), 0.0, 1.0);
  vec3 waterCol = mix(c0 * 0.62, c0 * 0.94, depthGrad);
  float crestMask = EDGE < 0.2 ? step(0.64, waveBand) : smoothstep(0.52, 0.88, waveBand);
  waterCol = mix(waterCol, c1, crestMask * (0.28 + 0.24 * min(hz, 1.6)));

  // Twin vertical rippling reflections stretching down directly beneath the left (-0.56) and right (+0.56) lamps.
  float sway = 0.042 * sin(uv.y * 20.0 + phase) * op;
  float colW = (0.15 + 0.08 * (1.0 - depthGrad)) * op;
  float dRefL = abs(uv.x + 0.56 * op + sway) - colW;
  float dRefR = abs(uv.x - 0.56 * op - sway) - colW;
  float refL = fillw(dRefL, 0.14) * waterFill * (0.48 + 0.52 * clamp(p_leftLit, 0.0, 1.0));
  float refR = fillw(dRefR, 0.14) * waterFill * (0.48 + 0.52 * clamp(p_rightLit, 0.0, 1.0));
  // Break reflections into shimmering horizontal ripple bars.
  float barBreak = EDGE < 0.2 ? step(0.3, waveBand) : (0.35 + 0.65 * smoothstep(0.18, 0.78, waveBand));
  float refMask = clamp(max(refL, refR) * barBreak, 0.0, 1.0);

  // Subtle central crossing shimmer on the water between the two reflections when an arc passes overhead.
  float midSpan = (1.0 - smoothstep(0.08 * op, 0.54 * op, abs(uv.x))) * smoothstep(0.24 * op, -0.05 * op, abs(uv.y));
  float arcShimmer = midSpan * barBreak * (0.28 + 0.58 * clamp(p_arcLit, 0.0, 1.0)) * waterFill;

  // Low atmospheric water haze veil hugging the upper waterline.
  float hazeBand = smoothstep(-0.12 * op, 0.44 * op, uv.y) * waterFill * clamp((hz - 0.1) * 0.5, 0.0, 0.72);

  vec3 col = mix(waterCol, c1, hazeBand * (EDGE < 0.2 ? 0.55 : 0.72));
  col = mix(col, c2, clamp(refMask * 0.94 + arcShimmer * 0.68, 0.0, 1.0));

  float waterBaseA = EDGE < 0.2 ? 1.0 : mix(0.84, 0.96, clamp(hz * 0.4, 0.0, 1.0));
  float a = max(waterFill * waterBaseA, softHalo);
  vec3 finalCol = mix(c1, inked(col, dWater), clamp(waterFill / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalCol, clamp(a, 0.0, 1.0));
}`,
});
