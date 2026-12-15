// Shapes for fire.molten-glass-bead-limbs: a glowing molten glass torso & head formed from fused liquid glass
// with orbiting beads sinking into the pulsing orange chest heart, plus a loose outer cloud of floating limb beads.
import { defineShape } from '../core/define.ts';

/**
 * Molten glass figure core: rounded translucent blown-glass head, torso, and budding shoulder forms welded
 * via smooth metaball blending around a pulsing molten chest heart, with six nearby glass beads periodically
 * drawn inward to stretch molten necks, stick, and sink into the glowing centre.
 * Painted in c0 (primary) molten glass glow, c1 (core) white-hot chest heart & glossy specular highlights,
 * c2 (secondary) deeper translucent outer glass shell & fused limb rim.
 */
export const beadFigureCore = defineShape({
  name: 'bead-figure-core',
  about:
    'A translucent glass figure torso and head around a pulsing molten chest heart that draws nearby glass beads inward to fuse.',
  params: {
    /** Seamless loop phase in radians (0..TAU * pulses). */
    phase: 0.0,
    /** Normalized pulse swell 0..1 (1 at peak heartbeat intake). */
    pulse: 0.5,
    /** Depth multiplier for chest breathing and bead intake motion (0.25..1.75). */
    pulseDepth: 1.0,
    /** Outer warmth & furnace halo spread (0.3..1.9). */
    heatHalo: 1.0,
    /** Overall entry/exit scale (0..1.15). */
    scale: 1.0,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp. */
    onLight: 0,
  },
  glsl: `float sminGlass(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdCapGlass(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float pulse = clamp(p_pulse, 0.0, 1.0);
  float depth = clamp(p_pulseDepth, 0.25, 1.75);
  float heat = clamp(p_heatHalo, 0.3, 1.9);
  float swell = (pulse - 0.5) * 0.08 * depth;

  // Sculpted glass figure silhouette: rounded head, breathing ribcage torso, tapering waist & shoulder/hip buds.
  vec2 chestC = vec2(0.0, 0.07);
  float dHead = length(p - vec2(0.0, 0.53 + swell * 0.35)) - 0.155;
  float dNeck = sdCapGlass(p, vec2(0.0, 0.39), vec2(0.0, 0.26), 0.060);
  float dChest = length(p - chestC) - (0.275 + swell);
  float dWaist = sdCapGlass(p, vec2(0.0, 0.02), vec2(0.0, -0.37), 0.145 + swell * 0.42);
  float dShL = length(p - vec2(-0.30 - swell * 0.5, 0.22)) - 0.102;
  float dShR = length(p - vec2(0.30 + swell * 0.5, 0.22)) - 0.102;
  float dHipL = length(p - vec2(-0.15, -0.39)) - 0.095;
  float dHipR = length(p - vec2(0.15, -0.39)) - 0.095;

  float dTorso = sminGlass(dChest, dWaist, 0.13);
  dTorso = sminGlass(dTorso, dNeck, 0.075);
  dTorso = sminGlass(dTorso, dHead, 0.065);
  dTorso = sminGlass(dTorso, min(dShL, dShR), 0.095);
  dTorso = sminGlass(dTorso, min(dHipL, dHipR), 0.085);

  // Six nearby molten beads drawn inward cyclically on each heartbeat to stretch sticky necks and sink into the chest.
  float dBody = dTorso;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float ang = fi * 1.04719755 + 0.35 + sin(p_phase + fi) * 0.14;
    float w = 0.5 - 0.5 * cos(p_phase + fi * 2.0943951);
    float rad = mix(0.60, 0.14, w * (0.78 + 0.22 * clamp(depth, 0.4, 1.3)));
    vec2 bPos = chestC + vec2(cos(ang) * rad * 1.06, sin(ang) * rad * 0.92);
    float bR = mix(0.068, 0.044, w);
    float dBead = length(p - bPos) - bR;
    dBody = sminGlass(dBody, dBead, 0.115);
  }

  // Distance to the warm pulsing molten heart inside the chest.
  float rChest = length(p - chestC);
  float heartGlow = exp(-rChest * rChest / max(0.048 + 0.068 * pulse * heat, 0.02));
  float innerMolten = 1.0 - smoothstep(0.08, 0.36 + 0.12 * pulse * clamp(depth, 0.5, 1.4), rChest);

  // Subtle blown-glass curved specular highlights along the upper-left cheek of head & chest.
  float specHead = 1.0 - smoothstep(0.015, 0.070, length(p - vec2(-0.055, 0.57)));
  float specChest = 1.0 - smoothstep(0.02, 0.095, length(p - vec2(-0.11, 0.18)));

  if (p_solid > 0.5) {
    float cov = fillw(dBody, 0.24);
    if (cov < 0.002) return vec4(0.0);
    // Deep c2 blown-glass outer body, vivid c0 pulsing molten chest chamber, bright c1 incandescent heart.
    vec3 col = mix(c2, c0, step(0.30, innerMolten + heartGlow * 0.38));
    float hotHeart = step(0.58 - 0.20 * pulse, heartGlow);
    col = mix(col, c1, max(hotHeart, max(specHead, specChest) * 0.72));
    return vec4(inked(col, dBody), cov);
  }

  float bodyCov = fillw(dBody, 0.20);
  float quadGuard = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));

  // Soft warm furnace heat halo radiating out from the molten chest and glass figure silhouette.
  float haloChest = EDGE * (0.34 + 0.26 * heat) * (0.62 + 0.48 * pulse) * halo(max(rChest - 0.17, 0.0), 0.30 * (0.72 + 0.28 * heat)) * quadGuard;
  float haloShell = EDGE * (0.20 + 0.15 * heat) * halo(max(dBody, 0.0), 0.14) * quadGuard;
  float alpha = clamp(max(bodyCov * 0.94, max(haloChest, haloShell)), 0.0, 1.0);

  float hiAmt = mix(0.84, 0.42, step(0.5, p_onLight));
  float rimFactor = clamp(smoothstep(-0.20, 0.0, dBody), 0.0, 1.0);
  // Outer blown-glass shell (head, hips, and figure edge) carries deep translucent c2 secondary glass;
  // molten chest cavity glows vivid c0 primary -> hot c1 core at the centre.
  float outerGlass = clamp(1.0 - innerMolten * 0.85, 0.0, 1.0);
  vec3 bodyCol = mix(c0, c2, clamp(max(rimFactor * 0.82, outerGlass * 0.72), 0.0, 0.92));
  bodyCol = mix(bodyCol, c1, clamp(heartGlow * hiAmt * (0.74 + 0.34 * pulse), 0.0, 0.94));
  bodyCol = mix(bodyCol, c1, clamp((specHead * 0.65 + specChest * 0.48) * hiAmt, 0.0, 0.75));

  vec3 haloCol = mix(c2, mix(c0, c1, 0.32 * (1.0 - step(0.5, p_onLight))), clamp(haloChest / max(haloChest + haloShell, 0.001), 0.0, 1.0));
  vec3 col = mix(haloCol, bodyCol, clamp(bodyCov / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * Loose outer cloud of shimmering glass beads loosely outlining the figure's forming arms, legs, and halo
 * around the molten chest. Beads breathe softly inward on each pulse, giving the figure its unmistakable
 * floating-bead-limb silhouette and strong accent-colour presence across every theme.
 * Painted in c0 (accent) floating glass beads, c1 (core) glossy bead specular dots, c2 (secondary) deep glass edge.
 */
export const glassBeadHalo = defineShape({
  name: 'glass-bead-halo',
  about:
    'A loose cloud of floating glass beads sketching the forming arms, legs, and halo around the molten figure core.',
  params: {
    /** Seamless loop phase in radians. */
    phase: 0.0,
    /** Normalized pulse intake 0..1. */
    pulse: 0.5,
    /** Spread of the loose outer bead cloud (0.55..1.55). */
    spread: 1.0,
    /** Overall entry/exit scale (0..1.15). */
    scale: 1.0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** 1 on light soft backdrops. */
    onLight: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / sc;

  float pulse = clamp(p_pulse, 0.0, 1.0);
  float sp = clamp(p_spread, 0.55, 1.55);
  // On each pulse, the loose outer beads breathe gently inward toward the molten chest.
  float pullIn = 1.0 - 0.15 * pulse;
  vec2 chestC = vec2(0.0, 0.07);

  // 7 symmetric left/right bead pairs (14 floating glass beads total, keeping loop steps <= 8).
  float dMin = 10.0;
  float bestSpec = 0.0;

  for (int t = 0; t < 7; t++) {
    float tier = float(t);
    vec2 halfPos;
    float baseR;
    if (tier < 3.0) {
      float k = tier / 2.0;
      halfPos = vec2(0.43 + 0.17 * k, 0.20 - 0.20 * k + sin(k * 2.2) * 0.05);
      baseR = mix(0.082, 0.056, k);
    } else if (tier < 5.0) {
      float k = tier - 3.0;
      halfPos = vec2(0.25 + 0.07 * k, -0.47 - 0.19 * k);
      baseR = mix(0.075, 0.058, k);
    } else {
      float k = tier - 5.0;
      halfPos = vec2(0.33 - 0.12 * k, 0.49 + 0.16 * k);
      baseR = mix(0.064, 0.052, k);
    }

    float fiL = tier * 2.0;
    vec2 relL = (vec2(-halfPos.x, halfPos.y) - chestC) * mix(1.0, sp, 0.40) * pullIn;
    vec2 bPosL = chestC + relL + vec2(sin(p_phase + fiL * 1.37) * 0.032, cos(p_phase + fiL * 1.93) * 0.036);
    float dL = length(p - bPosL) - baseR;
    if (dL < dMin) {
      dMin = dL;
      bestSpec = 1.0 - smoothstep(0.008, baseR * 0.55, length(p - (bPosL + vec2(-baseR * 0.30, baseR * 0.30))));
    }

    float fiR = tier * 2.0 + 1.0;
    vec2 relR = (halfPos - chestC) * mix(1.0, sp, 0.40) * pullIn;
    vec2 bPosR = chestC + relR + vec2(sin(p_phase + fiR * 1.37) * 0.032, cos(p_phase + fiR * 1.93) * 0.036);
    float dR = length(p - bPosR) - baseR;
    if (dR < dMin) {
      dMin = dR;
      bestSpec = 1.0 - smoothstep(0.008, baseR * 0.55, length(p - (bPosR + vec2(-baseR * 0.30, baseR * 0.30))));
    }
  }

  if (dMin > 0.30) return vec4(0.0);

  if (p_solid > 0.5) {
    float cov = fillw(dMin, 0.22);
    if (cov < 0.002) return vec4(0.0);
    vec3 col = mix(c0, c1, step(0.45, bestSpec) * 0.72);
    return vec4(inked(col, dMin * 1.22), cov);
  }

  float bodyCov = fillw(dMin, 0.18);
  float glowA = EDGE * (0.48 + 0.24 * pulse) * halo(max(dMin, 0.0), 0.095);
  float alpha = clamp(max(bodyCov * 0.94, glowA), 0.0, 1.0);
  float hiAmt = mix(0.75, 0.25, step(0.5, p_onLight));
  float rim = clamp(smoothstep(-0.04, 0.0, dMin), 0.0, 1.0);
  vec3 beadCol = mix(c0, c2, rim * 0.35);
  beadCol = mix(beadCol, c1, clamp(bestSpec * hiAmt, 0.0, 0.88));
  vec3 glowCol = mix(c0, c1, 0.25 * (1.0 - step(0.5, p_onLight)));
  vec3 col = mix(glowCol, beadCol, clamp(bodyCov / max(alpha, 0.001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
