// Shapes for tech.spoofed-signal-decoys: a bold armoured carrier launch hatch with wide swinging clamshell doors,
// crisp unfolding holographic lure drones with bright swept wing outlines, and forward directional decoy telemetry arcs.
import { defineShape } from '../core/define.ts';

/** Armoured carrier hatch whose twin bay doors swing wide open to eject a row of lure drones. */
export const carrierHatch = defineShape({
  name: 'carrier-hatch',
  about: 'A stylised carrier launch hatch facing +x: c1 armoured hull and wide swinging clamshell doors, c0 illuminated launch bay and c2 rail beacons.',
  params: {
    /** Door opening factor: 0 closed, 1 swung wide open. */
    open: 1.0,
    /** Overall scale factor inside the quad (0..1) for crisp shrink-in/out. */
    scale: 1.0,
    /** Soft glow strength in soft-edged themes. */
    bloom: 0.65,
  },
  thin: '',
  glsl: `float sdBox2(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  if (sc < 0.01) return vec4(0.0);
  vec2 p = uv / max(sc, 0.01);

  float op = clamp(p_open, 0.0, 1.0);
  float swing = op * 1.28;

  // Armoured carrier bay bulkhead housing (left side, facing +x).
  float dHousing = sdBox2(p - vec2(-0.18, 0.0), vec2(0.34, 0.62)) - 0.05;
  // Illuminated launch bay throat opening toward +x.
  float dBay = sdBox2(p - vec2(0.04, 0.0), vec2(0.18, 0.44 * (0.25 + 0.75 * op))) - 0.03;

  // Top swinging hatch door hinged at (0.14, 0.52), sweeping boldly outward as it opens.
  vec2 topHinge = vec2(0.14, 0.52);
  vec2 topLoc = rot2(swing) * (p - topHinge);
  float dTopDoor = sdBox2(topLoc - vec2(0.0, -0.25), vec2(0.08, 0.27)) - 0.02;

  // Bottom swinging hatch door hinged at (0.14, -0.52).
  vec2 botHinge = vec2(0.14, -0.52);
  vec2 botLoc = rot2(-swing) * (p - botHinge);
  float dBotDoor = sdBox2(botLoc - vec2(0.0, 0.25), vec2(0.08, 0.27)) - 0.02;

  float dDoors = min(dTopDoor, dBotDoor);
  float dAll = min(dHousing, dDoors);

  // Twin accent status beacons and illuminated inner launch rail.
  float dPip = min(length(p - vec2(-0.32, 0.4)), length(p - vec2(-0.32, -0.4))) - 0.075;
  float dRail = sdBox2(p - vec2(0.15, 0.0), vec2(0.05, 0.48)) - 0.012;

  // Armoured hull bevel ribs.
  float rib = 1.0 - smoothstep(0.014, 0.032, abs(abs(p.y) - 0.18));
  vec3 hullCol = c1 * (0.88 + 0.18 * smoothstep(-0.48, 0.18, p.x) - 0.14 * rib);

  vec3 col = hullCol;
  // Glowing bay cavity (c0) shining when hatch opens.
  float bayMask = fillw(dBay, 0.24) * smoothstep(0.04, 0.32, op);
  col = mix(col, c0, bayMask * 0.94);
  // Doors slightly lighter tint so their open angle pops cleanly.
  float doorMask = 1.0 - smoothstep(-0.015, 0.015, dDoors - dHousing);
  col = mix(col, mix(c1, c0, 0.28), doorMask * 0.88);
  // Accent launch beacons & hot bay lip.
  float accentMask = max(fillw(dPip, 0.14), fillw(dRail, 0.14) * smoothstep(0.1, 0.45, op));
  col = mix(col, c2, clamp(accentMask, 0.0, 1.0));

  float bodyA = fill(dAll * sc);
  float quadFade = 1.0 - smoothstep(0.84, 0.97, length(uv));
  float bayGlow = EDGE * 0.58 * p_bloom * op * halo(max(dBay * sc, 0.0), 0.18) * quadFade;
  float a = max(bodyA, bayGlow);
  vec3 outCol = mix(c0, inked(col, dAll * sc), clamp(bodyA / max(a, 0.001), 0.0, 1.0));
  return vec4(outCol, a);
}`,
});

/** Lure drone pod that tumbles out and unfolds into bold, unmistakable bright swept wing outlines. */
export const lureDrone = defineShape({
  name: 'lure-drone',
  about: 'A decoy lure drone unfolding from a sleek capsule into bright swept wing outlines: c1 fuselage, c0 bold outer wing wireframe and c2 luminous core and wingtip chevrons.',
  params: {
    /** Wing unfold progress: 0 folded tumbling pod, 1 wide bright wing outlines. */
    unfold: 1.0,
    /** Line thickness of the unfolded wing outlines. */
    stroke: 0.105,
    /** Soft glow strength in soft-edged themes. */
    bloom: 0.82,
  },
  thin: '',
  glsl: `float sdSeg2(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float unf = clamp(p_unfold, 0.0, 1.0);
  float lw = clamp(p_stroke, 0.055, 0.16);

  // Symmetric top and bottom swept wings (drone faces +x).
  vec2 q = vec2(uv.x, abs(uv.y));

  // Sleek central fuselage capsule (c1 hull + c2 glowing nose & tail thruster).
  float dPod = sdSeg2(q, vec2(-0.28, 0.0), vec2(0.36, 0.0)) - 0.125;
  float dNose = length(q - vec2(0.35, 0.0)) - 0.085;
  float dTail = length(q - vec2(-0.3, 0.0)) - 0.095;

  // Bold swept holographic wing outline unfolding outward in y as p_unfold goes 0 -> 1.
  float span = 0.14 + 0.62 * unf;
  float tipX = 0.06 - 0.42 * unf;
  vec2 rootF = vec2(0.3, 0.06);
  vec2 tip = vec2(tipX, span);
  vec2 notch = vec2(-0.18 - 0.14 * unf, 0.1 + 0.24 * unf);
  vec2 rootB = vec2(-0.26, 0.07);

  float dLead = sdSeg2(q, rootF, tip) - lw * 0.56;
  float dOuterTrail = sdSeg2(q, tip, notch) - lw * 0.48;
  float dInnerTrail = sdSeg2(q, notch, rootB) - lw * 0.44;
  // Inner holographic strut glowing in accent (c2) once unfolded.
  float dStrut = sdSeg2(q, mix(rootF, tip, 0.52), vec2(-0.04, 0.06)) - lw * 0.36;
  float dWingFrame = min(min(dLead, dOuterTrail), dInnerTrail);
  float dWing = min(dWingFrame, dStrut);

  float dAll = min(dPod, dWing);
  float bodyA = fill(dAll);

  // Colour zones: c1 fuselage, c0 bright unfolded wing frame, c2 luminous nose/tail/strut/wingtips.
  vec3 col = c0;
  float podMask = 1.0 - smoothstep(-0.015, 0.015, dPod - dWing);
  col = mix(col, c1, podMask * 0.92);
  float strutMask = (1.0 - smoothstep(-0.015, 0.015, dStrut - min(dPod, dWingFrame))) * smoothstep(0.18, 0.65, unf);
  float tipPip = fillw(length(q - tip) - (0.07 + 0.03 * unf), 0.14) * smoothstep(0.2, 0.65, unf);
  float hotMask = max(max(fillw(dNose, 0.16), fillw(dTail, 0.16)), max(tipPip, strutMask * 0.9));
  col = mix(col, c2, clamp(hotMask, 0.0, 1.0));

  float quadFade = 1.0 - smoothstep(0.82, 0.97, length(uv));
  float glowA = EDGE * 0.72 * p_bloom * halo(max(dAll, 0.0), 0.15) * quadFade;
  float a = max(bodyA, glowA);
  // Keep ink delicate on wing outlines so toon/pixel keep bright glowing wing colours.
  float inkD = dAll * max(1.15, 0.16 / max(lw, 0.03));
  vec3 outCol = mix(mix(c0, c2, 0.45), inked(col, inkD), clamp(bodyA / max(a, 0.001), 0.0, 1.0));
  return vec4(outCol, a);
}`,
});

/** Forward-facing directional sci-fi decoy telemetry arcs sweeping ahead of the ejecting drones. */
export const decoyPing = defineShape({
  name: 'decoy-ping',
  about: 'Dual forward-facing segmented decoy radar pulse arcs sweeping along +x: c0 lead arc, c1 trailing secondary arc and c2 bright apex ticks.',
  params: {
    /** Lead arc radius from the left offset origin, in uv units. */
    radius: 0.95,
    /** Arc band thickness in uv; 0 draws nothing. */
    width: 0.062,
    /** Half angular span of the forward telemetry arc in radians. */
    halfAngle: 0.98,
    /** Number of dashed segments along the lead arc. */
    segments: 5.0,
    /** Soft glow strength in soft-edged themes. */
    bloom: 0.58,
  },
  glsl: `vec4 shape(vec2 uv) {
  float vis = smoothstep(0.002, 0.008, p_width);
  // Arc origin offset toward the hatch side so the quad stays compact and centred over the effect.
  vec2 q = uv - vec2(-0.45, 0.0);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float halfA = clamp(p_halfAngle, 0.35, 1.45);
  float dQuad = length(uv) - 0.84;

  float dCone = (abs(ang) - halfA) * max(r, 0.22);
  float segs = max(2.0, floor(p_segments + 0.5));
  float uAng = (ang / max(halfA, 0.1)) * 0.5 + 0.5;
  float dashA = abs(fract(uAng * segs) - 0.5) * 2.0;
  float dashB = abs(fract(uAng * (segs + 2.0) + 0.25) - 0.5) * 2.0;

  // Lead segmented radar arc (c0/c2).
  float dLead = max(max(max(abs(r - p_radius) - p_width * 0.5, dCone), (dashA - 0.72) * max(r, 0.22) * 0.35), dQuad);
  // Trailing secondary echo arc (c1) behind the lead pulse.
  float rTrail = max(0.18, p_radius - p_width * 3.1);
  float dTrail = max(max(max(abs(r - rTrail) - p_width * 0.38, (abs(ang) - halfA * 0.84) * max(r, 0.22)), (dashB - 0.62) * max(r, 0.22) * 0.38), dQuad);
  float d = min(dLead, dTrail);

  float quadFade = 1.0 - smoothstep(0.84, 0.96, length(uv));
  float a = max(fill(d), EDGE * 0.48 * p_bloom * halo(max(d, 0.0), p_width * 1.3 + 0.02) * quadFade) * vis;
  float inkD = d * max(1.6, 0.24 / max(p_width, 0.002));
  float trailMask = 1.0 - smoothstep(-0.01, 0.01, dTrail - dLead);
  vec3 col = mix(c0, c1, trailMask);
  col = mix(col, c2, (1.0 - trailMask) * smoothstep(halfA * 0.85, 0.0, abs(ang)) * 0.7);
  return vec4(inked(col, inkD), a);
}`,
});
