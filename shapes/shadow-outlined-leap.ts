// Shapes for shadow.outlined-leap: an agile leaping shadow figure with a flowing shadow-scarf tail and crisp glowing
// outline, plus a cast ground shadow pool with a matching luminous rim. Uses only c0, c1, c2 and theme helpers.
import { defineShape } from '../core/define.ts';

/**
 * A leaping moving shadow silhouette with a bold, unmistakable glowing outline.
 * `phase` (0..1) morphs smoothly from coiled crouch (0) -> soaring mid-leap (0.5) -> landing crouch (1).
 * `outline` sets the outline thickness in uv units. `hollow` (0..1) thins the interior on echoes so the outline pops.
 * `shrink` (0..1) cleanly collapses the silhouette away with zero flat-theme ghosts.
 * c0 is the shadow body, c1 is the vivid main outline, c2 is the leading-edge rim highlight.
 */
export const leapingShadow = defineShape({
  name: 'shadow-outlined-leap-figure',
  about: 'A dynamic leaping shadow figure with a trailing scarf and crisp glowing outline. c0 body, c1 outline, c2 rim highlight.',
  params: { phase: 0.5, lean: 0.16, outline: 0.085, shrink: 1, hollow: 0, px: 0 },
  thin: 'shrink',
  glsl: `float leapCap(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

float leapSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  if (p_shrink <= 0.04) return vec4(c0, 0.0);
  float sc = 1.0 / max(p_shrink, 0.14);
  vec2 p = rot2(-p_lean) * (uv * 1.18 * sc);
  float ph = clamp(p_phase, 0.0, 1.0);
  // Airborne factor: 0 at crouch/landing, 1 at high mid-leap apex.
  float air = sin(ph * 3.1415926);
  float crouch = 1.0 - air;

  // Bold, readable leaping shadow posture: coiled low at takeoff/landing, soaring forward midair.
  vec2 hip = vec2(-0.06, -0.14 - 0.1 * crouch + 0.08 * air);
  vec2 shoulder = hip + vec2(0.14 + 0.1 * air, 0.36 - 0.08 * crouch + 0.04 * air);
  vec2 head = shoulder + vec2(0.08 + 0.06 * air, 0.24 - 0.02 * crouch);

  // Flowing shadowy cloak/scarf tail streaming backward opposite the leap direction.
  float wave = 0.055 * sin(ph * 6.283185 + PLAY * 6.283185);
  vec2 tailMid = shoulder + vec2(-0.32 - 0.1 * air, -0.02 + 0.07 * air + wave);
  vec2 tailTip = tailMid + vec2(-0.26 - 0.12 * air, -0.09 + 0.05 * air - wave * 0.8);

  // Leading leg: crouched under on takeoff, driven high midair, reaching down to plant on landing.
  vec2 fKnee = hip + vec2(0.28 + 0.12 * air, -0.02 + 0.22 * air - 0.06 * ph);
  vec2 fFoot = fKnee + vec2(0.06 + 0.14 * ph, -0.32 + 0.1 * air);

  // Trailing leg: springs off behind on launch, streams back cleanly at apex, tucks in for landing.
  vec2 bKnee = hip + vec2(-0.22 - 0.14 * air, -0.12 - 0.06 * crouch + 0.08 * ph);
  vec2 bFoot = bKnee + vec2(-0.18 - 0.15 * air, -0.22 + 0.12 * air + 0.06 * ph);

  // Leading arm reaches forward along the leap; trailing arm sweeps back for balance.
  vec2 fHand = shoulder + vec2(0.32 + 0.09 * air, 0.08 + 0.09 * air - 0.14 * ph);
  vec2 bHand = shoulder + vec2(-0.26 - 0.07 * air, -0.15 + 0.06 * crouch);

  float dHead = length(p - head) - 0.185;
  float dTorso = leapCap(p, hip, shoulder, 0.178, 0.198);
  float dScarf = min(leapCap(p, shoulder + vec2(-0.04, 0.04), tailMid, 0.12, 0.082), leapCap(p, tailMid, tailTip, 0.082, 0.036));
  float dFLeg = min(leapCap(p, hip, fKnee, 0.128, 0.108), leapCap(p, fKnee, fFoot, 0.102, 0.078));
  float dBLeg = min(leapCap(p, hip, bKnee, 0.12, 0.098), leapCap(p, bKnee, bFoot, 0.095, 0.072));
  float dArms = min(leapCap(p, shoulder, fHand, 0.098, 0.072), leapCap(p, shoulder, bHand, 0.092, 0.068));

  float dCore = leapSmin(dTorso, dHead, 0.055);
  dCore = leapSmin(dCore, dScarf, 0.065);
  float dLimbs = min(min(dFLeg, dBLeg), dArms);
  float dRaw = leapSmin(dCore, dLimbs, 0.05);

  // Subtle organic shadow edge ripple so the moving silhouette feels alive.
  float wisp = (vnoise(p * 4.5 + vec2(PLAY * 17.0, ph * 3.0)) - 0.5) * 0.022;
  float dBody = (dRaw + wisp) / (1.18 * sc);

  float hard = step(0.5, p_px);
  float soft = smoothstep(0.15, 0.4, EDGE);
  // Crisp, unmistakable outline band hugging the outside of the dark shadow silhouette.
  float rimW = max(p_outline * (0.85 + 0.15 * p_shrink), hard * max(PIXEL * 1.25, 0.026));
  float dOuter = dBody - rimW;

  float bodyA = mix(fillw(dBody, 0.2), step(dBody, 0.0), hard);
  float outerA = mix(fillw(dOuter, 0.2), step(dOuter, 0.0), hard);
  // Outline sits outside the shadow core with only a razor bite inside, preserving a large bold dark shadow interior.
  float innerRim = rimW * 0.14;
  float rimBand = clamp(outerA - mix(fillw(dBody + innerRim, 0.2), step(dBody + innerRim, 0.0), hard), 0.0, 1.0);

  // Directional leading-edge accent along the forward/upper leap direction (+x, +y).
  float lead = clamp(0.45 + 0.65 * p.x + 0.45 * p.y, 0.0, 1.0);
  // Outline colour: vivid primary (c1) wrapping the silhouette, flaring into bright accent (c2) along the leading crest.
  vec3 rimCol = mix(c1, c2, smoothstep(0.54, 0.94, lead) * 0.78);
  // Pure dark shadow interior (c0) with only a faint edge transition right into the glowing outline.
  vec3 solidCol = mix(c0, rimCol, rimBand);

  // On echoes (hollow > 0), soft themes thin the interior so the glowing outline trail pops; flat themes stay solid.
  float innerWeight = mix(1.0, mix(1.0, 0.42, clamp(p_hollow, 0.0, 1.0)), soft);
  float solidA = max(bodyA * innerWeight, rimBand);
  // In toon, ink stays on the outermost edge of the outline band so the coloured outline reads bright and crisp.
  float inkScale = max(1.0, 0.12 / max(rimW, 0.01));
  vec3 finalCol = inked(solidCol, dOuter * inkScale);

  // Luminous outer glow around the outline in soft styles only (zero ghosting in flat toon/pixel).
  float glowA = soft * EDGE * 0.56 * p_shrink * halo(max(dOuter, 0.0), rimW * 1.9 + 0.055);
  vec3 outCol = mix(rimCol, finalCol, clamp(solidA, 0.0, 1.0));
  return vec4(outCol, max(solidA, glowA));
}`,
});

/**
 * A moving cast shadow pool on the ground directly beneath the leaping shadow, wrapped in a glowing outline ring.
 * `stretch` elongates it along +x as the shadow sprints/leaps; `pulse` flares the contact rim at takeoff and landing.
 * c0 is the dark cast shadow interior, c1 is the vivid outline ring, c2 is the takeoff/landing contact pulse.
 */
export const castLeapShadow = defineShape({
  name: 'shadow-outlined-leap-ground',
  about: 'A ground cast shadow ellipse with a vivid glowing outline ring and takeoff/landing pulse. c0 shadow, c1 outline, c2 contact pulse.',
  params: { rx: 0.62, ry: 0.34, outline: 0.085, pulse: 0, shrink: 1, px: 0 },
  thin: 'shrink',
  glsl: `vec4 shape(vec2 uv) {
  if (p_shrink <= 0.04) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float soft = smoothstep(0.15, 0.4, EDGE);
  float rx = max(p_rx * p_shrink, 0.05);
  float ry = max(p_ry * p_shrink, 0.03);
  vec2 q = vec2(uv.x / rx, uv.y / ry);
  float wobble = (vnoise(uv * 5.0 + vec2(PLAY * 19.0, 1.7)) - 0.5) * 0.05;
  float dEll = (length(q) - 1.0 + wobble) * min(rx, ry);

  float rimW = max(p_outline * 0.9 * p_shrink, hard * max(PIXEL * 1.25, 0.022));
  float dOuter = dEll - rimW;

  float bodyA = mix(fillw(dEll, 0.22), step(dEll, 0.0), hard);
  float outerA = mix(fillw(dOuter, 0.22), step(dOuter, 0.0), hard);
  float rimBand = clamp(outerA - mix(fillw(dEll + rimW * 0.28, 0.22), step(dEll + rimW * 0.28, 0.0), hard), 0.0, 1.0);

  // Expanding outer contact outline wave at takeoff and landing when pulse > 0.
  float waveR = 1.0 + 0.34 * clamp(p_pulse, 0.0, 1.0);
  float dWave = abs((length(q) - waveR) * min(rx, ry)) - rimW * 0.45;
  float waveOn = step(0.06, p_pulse) * (1.0 - smoothstep(0.75, 0.98, p_pulse));
  float waveA = mix(fillw(dWave, 0.2), step(dWave, 0.0), hard) * waveOn;

  // Inner cast core kept dark (c0) so the cast shadow pool always reads unmistakably as a dark shadow with a glowing rim.
  vec3 rimCol = mix(c1, c2, clamp(p_pulse * 0.75 + 0.25 * (uv.x + 0.5), 0.0, 1.0));
  vec3 col = mix(c0, rimCol, rimBand);
  float a = max(bodyA, rimBand);
  col = mix(col, c2, waveA);
  a = max(a, waveA);

  float inkScale = max(1.0, 0.1 / max(rimW, 0.01));
  vec3 finalCol = inked(col, min(dOuter, mix(1.0, dWave, step(0.1, waveOn))) * inkScale);
  float glowA = soft * EDGE * 0.52 * p_shrink * halo(max(dOuter, 0.0), rimW * 2.0 + 0.06);
  vec3 outCol = mix(rimCol, finalCol, clamp(a, 0.0, 1.0));
  return vec4(outCol, max(a, glowA));
}`,
});
