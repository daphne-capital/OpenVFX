// Ocean ridge spreading zone shapes: angular stepped basalt trench plates with transform fault offsets,
// a thin pulsing axial rift seam, and sleek drifting cold-water current veils.
// All shapes are WGSL-portable GLSL ES 3.00 and use only role colours c0, c1, c2.
import { defineShape } from '../core/define.ts';

// Shared axial rift spine: three tectonic spreading segments joined by sharp transform-fault jogs.
const SPINE_GLSL = `
float ridgeSpine(float x, float phase) {
  float p = fract(phase) * 6.2831853;
  float j1 = -0.25 + 0.08 * sin(p);
  float j2 =  0.24 + 0.08 * cos(p * 1.3);
  float step1 = (smoothstep(-0.045, 0.045, x - j1) - 0.5) * 0.20;
  float step2 = (smoothstep(-0.045, 0.045, x - j2) - 0.5) * -0.17;
  float kink = (vnoise(vec2(x * 7.5 + fract(phase) * 13.0, 1.7)) - 0.5) * 0.06;
  return step1 + step2 + kink;
}`;

/** Angular stepped basalt seafloor plates pulling apart on either side of the axial rift canyon. */
export const ridgeTrench = defineShape({
  name: 'ridge-trench',
  about:
    'Angular stepped basalt plates flanking an axial spreading canyon: c0 dark terraced basalt crust, c1 lit fault scarps and fracture ridges, c2 warm inner canyon walls reflecting the rift.',
  params: {
    len: 0.86,
    gap: 0.10,
    wall: 0.58,
    steps: 3,
    pulse: 1,
    bright: 1,
    phase: 0,
  },
  thin: '',
  glsl: `${SPINE_GLSL}
float smoothStepCoord(float v) {
  float fl = floor(v);
  return fl + smoothstep(0.32, 0.68, v - fl);
}
vec4 shape(vec2 uv) {
  float cy = ridgeSpine(uv.x, p_phase);
  float dy = uv.y - cy;
  float ay = abs(dy);
  float side = dy >= 0.0 ? 1.0 : -1.0;

  float ph = fract(p_phase);
  float pAng = ph * 6.2831853;
  float j1 = -0.25 + 0.08 * sin(pAng);
  float j2 =  0.24 + 0.08 * cos(pAng * 1.3);

  // Smoothly faceted tectonic slab envelope: angular shelf steps with continuous SDF derivatives.
  float tx = clamp(abs(uv.x) / max(p_len, 0.05), 0.0, 1.0);
  float endDrop = 1.0 - smoothstep(0.68, 1.0, tx);
  float qx = smoothStepCoord((uv.x + 1.0) * 5.2) * 0.192;
  float blockStep = (vnoise(vec2(qx * 6.5 + ph * 11.0, side * 3.7 + 1.4)) - 0.5) * 0.21;
  float fineJag = (vnoise(vec2(uv.x * 10.5 + ph * 5.0, side * 2.1 + 4.8)) - 0.5) * 0.08;
  float sideBias = side > 0.0 ? 0.04 : -0.03;
  float outerW = (p_gap + p_wall + blockStep + fineJag + sideBias) * (0.28 + 0.72 * endDrop);
  float innerW = p_gap * (0.35 + 0.65 * endDrop);

  // Jagged fractured left/right ends of the ridge segment.
  float endJag = (vnoise(vec2(uv.y * 6.5 + ph * 7.0, sign(uv.x) * 2.3 + 1.1)) - 0.5) * 0.10;
  float dOuter = max(ay - outerW, abs(uv.x) - (p_len + endJag));

  // Stepped basalt fault terraces climbing away from the shadowed central trough.
  float f = clamp((ay - innerW) / max(outerW - innerW, 0.04), 0.0, 1.0);
  float fJag = (vnoise(vec2(uv.x * 8.5 + ph * 9.0, ay * 7.0 + side * 2.9)) - 0.5) * 0.11;
  float ff = clamp(f + fJag, 0.0, 0.999);

  float nSteps = max(1.0, floor(p_steps + 0.5));
  float terrace = floor(ff * nSteps) / nSteps;
  float stepFrac = fract(ff * nSteps);
  float scarp = 1.0 - smoothstep(0.0, mix(0.24, 0.16, EDGE), min(stepFrac, 1.0 - stepFrac));
  scarp *= smoothstep(0.08, 0.20, f) * (1.0 - smoothstep(0.86, 0.98, f));

  // Transverse fracture-zone fault lines radiating outward from the two transform offsets.
  float dTrans = min(abs(uv.x - j1), abs(uv.x - j2));
  float transCrack = (1.0 - smoothstep(0.01, mix(0.036, 0.026, EDGE), dTrans)) * smoothstep(0.05, 0.25, f);

  // Cooling crust micro-veins across the mid-terraces.
  float vn = vnoise(vec2(uv.x * 13.0 + ph * 4.0, (uv.y - cy) * 14.0 + 3.2));
  float vein = (1.0 - smoothstep(0.0, mix(0.12, 0.09, EDGE), abs(vn - 0.5))) * (1.0 - smoothstep(0.45, 0.90, f));

  // Deep shadowed canyon floor near the seam, stepping up to lit outer basalt ledges.
  float troughDark = smoothstep(0.0, 0.24, f);
  float shade = mix(0.22, mix(0.88, 0.42, terrace), troughDark);

  // Warm magma reflection bouncing off the inner canyon cliff lips, pulsing with U.
  float beat = 1.0 + p_pulse * 0.32 * (0.5 - 0.5 * cos(U * 6.2831853));
  float cliffGlow = exp(-max(ay - innerW, 0.0) * 9.0) * smoothstep(0.02, 0.12, f) * (0.45 + 0.45 * clamp(p_bright, 0.2, 2.0)) * beat;
  cliffGlow *= (1.0 - smoothstep(0.75, 1.0, tx));

  // Paint with roles: c0 (secondary) basalt terraces, c1 (accent) fault scarps & transform ridges, c2 (primary) magma-lit canyon rim.
  vec3 col = c0 * shade;
  col = mix(col, c1, clamp(scarp * 0.78 + transCrack * 0.65 + vein * 0.38, 0.0, 0.88));
  col = mix(col, c2, clamp(cliffGlow * 0.82, 0.0, 0.88));

  // Flat styles: crisp cel-shaded basalt ledges, scarp bands and inner magma lip with zero muddy gradients.
  if (EDGE < 0.2) {
    float flatScarp = step(0.42, scarp + transCrack * 0.75 + vein * 0.35);
    col = mix(c0 * shade, c1, flatScarp * 0.88);
    col = mix(col, c2, step(0.36, cliffGlow) * 0.90);
  }
  return vec4(inked(col, dOuter), fill(dOuter));
}`,
});

/** Thin incandescent axial rift seam pulsing along the dark trench floor and dimming under drifting cold water. */
export const ridgeSeam = defineShape({
  name: 'ridge-seam',
  about:
    'Thin molten axial rift line glowing in c0 with a white-hot c1 filament and c2 pillow-vent nodes; pulses over U and dims as cold water drifts across.',
  params: {
    len: 0.82,
    width: 0.056,
    bright: 1,
    pulse: 1,
    haze: 1,
    drift: 1,
    phase: 0,
  },
  glsl: `${SPINE_GLSL}
vec4 shape(vec2 uv) {
  float cy = ridgeSpine(uv.x, p_phase);
  float dy = uv.y - cy;
  float ay = abs(dy);
  float tx = clamp(abs(uv.x) / max(p_len, 0.05), 0.0, 1.0);
  float tip = max(0.0, 1.0 - tx * tx);
  float ph = fract(p_phase);

  // Pinches and incandescent magma vent nodes along the fissure.
  float pinch = 0.64 + 0.48 * vnoise(vec2(uv.x * 10.0 + ph * 11.0, 2.4));
  float nodes = smoothstep(0.52, 0.84, vnoise(vec2(uv.x * 6.5 - ph * 7.0, 5.1)));

  // Seamless slow breathing + traveling magma heartbeat along the spreading axis.
  float breathe = 0.5 - 0.5 * cos(U * 6.2831853);
  float travel = 0.5 + 0.5 * cos(uv.x * 4.8 - U * 6.2831853);
  float pMod = 1.0 + p_pulse * (0.30 * breathe + 0.25 * travel - 0.12);

  // Cold-water drift dimming film crossing obliquely over the seam.
  float cycles = floor(p_drift + 0.5);
  float coldWave = 0.5 + 0.5 * sin(uv.x * 3.0 + uv.y * 5.2 - U * 6.2831853 * cycles + ph * 6.2831853);
  float dim = 1.0 - clamp(p_haze, 0.0, 2.0) * 0.26 * coldWave;

  float vis = smoothstep(0.0, 0.004, p_width);
  float bScale = clamp(p_bright, 0.25, 2.2);
  float hw = max(p_width * tip * pinch * (0.72 + 0.28 * bScale) * (0.85 + 0.15 * pMod) * mix(1.0, dim, 0.45), 0.0);
  float dX = abs(uv.x) - p_len;
  float dSeam = max(ay - hw, dX);
  float dCore = max(ay - hw * 0.44, dX + 0.03);

  // Small lateral fissure spurs branching briefly off the vent nodes.
  float spurWave = abs(sin(uv.x * 13.5 + ph * 9.0));
  float spurLen = (0.04 + 0.075 * nodes) * tip * smoothstep(0.01, 0.04, p_width);
  float dSpur = max(ay - spurLen, max((1.0 - spurWave) * 0.08 - 0.014, dX + 0.06));
  float dLine = min(dSeam, dSpur);

  float bodyA = fill(dLine) * vis;
  float coreA = fill(dCore) * vis;

  // Soft outer magma halo on glowing themes, tapered well inside quad edges.
  float quadFade = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.72, 0.98, abs(uv.y)));
  float glowR = (0.11 + 0.11 * bScale) * pMod * dim;
  float bloom = EDGE * bScale * 0.74 * pMod * dim * halo(max(dLine, 0.0), glowR) * quadFade * smoothstep(0.0, 0.012, p_width);
  float a = max(bodyA, bloom);

  // Colour: c0 (primary) molten seam, c2 (accent) vent nodes & spur tips, c1 (core) incandescent central filament.
  vec3 base = mix(c0, c2, clamp(nodes * 0.56 + (1.0 - coreA) * 0.28, 0.0, 0.85));
  vec3 col = mix(base, c1, clamp(coreA * (0.84 + 0.16 * breathe), 0.0, 1.0));
  float inkD = dLine * max(1.0, 0.11 / max(p_width, 0.002));
  vec3 finalRgb = mix(mix(c0, c2, 0.30), inked(col, inkD), clamp(bodyA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

/** Sleek cold abyssal water haze veils drifting obliquely across the glowing rift seam. */
export const ridgeWaterHaze = defineShape({
  name: 'ridge-water-haze',
  about:
    'Elongated cold-water current veils drifting diagonally over the rift seam: soft scattering mist in glowing themes and sleek cel current wisps in flat themes.',
  params: {
    len: 0.90,
    width: 0.52,
    haze: 1,
    drift: 1,
    phase: 0,
  },
  glsl: `${SPINE_GLSL}
vec4 shape(vec2 uv) {
  float cy = ridgeSpine(uv.x, p_phase);
  float dy = uv.y - cy;
  float ay = abs(dy);
  float ph = fract(p_phase);
  float cycles = floor(p_drift + 0.5);
  float ang = U * 6.2831853 * cycles;

  // Elongated laminar current ribbons sweeping obliquely across the rift canyon.
  float shearX = uv.x * 2.4 + dy * 1.6;
  float shearY = dy * 6.6 - uv.x * 1.6;
  float warp = (vnoise(vec2(shearX * 1.5 + ph * 7.0, shearY * 0.7 + 2.3)) - 0.5) * 1.15;
  float s1 = sin(shearY + warp - ang + ph * 6.2831853);
  float s2 = sin(shearY * 0.55 - shearX * 1.35 - ang + ph * 4.1);
  float streak = pow(clamp(0.5 + 0.5 * s1, 0.0, 1.0), 2.5) * (0.55 + 0.45 * (0.5 + 0.5 * s2));

  float envX = 1.0 - smoothstep(p_len * 0.52, p_len, abs(uv.x));
  float envY = 1.0 - smoothstep(p_width * 0.25, max(p_width, 0.02), ay);
  float env = envX * envY;

  float vis = smoothstep(0.0, 0.015, p_width) * smoothstep(0.0, 0.02, p_haze);
  vec3 col = mix(c1, c0, clamp(streak * 0.8 + 0.2, 0.0, 1.0));

  if (EDGE > 0.2) {
    float a = clamp(streak * env * 0.60 * p_haze, 0.0, 0.80) * vis;
    return vec4(col, a);
  }
  // Flat themes: sleek narrow diagonal current strands that drift past the glowing seam without hiding it.
  float narrow = pow(clamp(0.5 + 0.5 * s1, 0.0, 1.0), 5.5) * smoothstep(0.18, 0.78, 0.5 + 0.5 * s2);
  float thresh = mix(0.68, 0.36, clamp(p_haze * 0.5, 0.0, 1.0));
  float dStreak = (thresh - narrow * env) * 0.38;
  float flatA = fill(dStreak) * vis;
  return vec4(inked(col, dStreak * 1.8), flatA);
}`,
});
