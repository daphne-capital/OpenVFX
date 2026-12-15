// Shapes for tech.walkie-talkie-squelch: chunky retro handset with grille & LED, and stepped telescoping whip antenna.
// Pure WGSL-portable GLSL ES 3.00: no loops over 8 steps, no textures, no NaN/Inf, colours purely from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * Chunky retro plastic walkie-talkie handset with a side PTT button, recessed horizontal speaker grille,
 * metallic antenna collar socket, and a lit transmit indicator lamp.
 * c0: chunky plastic handset body (secondary), c1: grille bezel, PTT key & antenna collar (primary), c2: transmit LED & squelch lamp glow (accent).
 */
export const walkieHandset = defineShape({
  name: 'walkie-handset',
  about:
    'A chunky retro plastic walkie-talkie handset with speaker grille slots, side transmit button, antenna collar and indicator lamp. ' +
    'c0 is the plastic body, c1 the metallic collar and trim, c2 the lit transmit LED and grille glow.',
  params: {
    /** Brightness of the transmit indicator lamp and speaker squelch glow (0..1). */
    lamp: 0.8,
    /** Clean scale-out progress 0..1 (1 vanishes completely on flat themes). */
    close: 0,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float wtBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float sc = clamp(1.0 - p_close, 0.0, 1.0);
  if (sc < mix(0.05, 0.14, S)) return vec4(c0, 0.0);
  vec2 p = uv / max(sc, 0.05);

  // Main chunky rounded handset chassis (leaves generous quad margin for zero clipping).
  float dBody = wtBox(p - vec2(0.0, -0.05), vec2(0.42, 0.56), 0.12);
  // Left-side push-to-talk (PTT) thumb button protruding slightly on the left flank.
  float dPtt = wtBox(p - vec2(-0.45, 0.06), vec2(0.07, 0.17), 0.03);
  // Top metallic antenna ferrule / socket collar centred on top shoulder.
  float dCollar = wtBox(p - vec2(0.0, 0.55), vec2(0.11, 0.09), 0.025);
  // Small top channel-click dial knob on the right shoulder.
  float dKnob = wtBox(p - vec2(0.24, 0.54), vec2(0.075, 0.06), 0.02);

  float d = min(min(dBody, dPtt), min(dCollar, dKnob));
  float body = fillw(d, 0.35);
  float glowA = (1.0 - S) * EDGE * 0.22 * halo(max(d, 0.0), 0.08);
  float a = max(body, glowA);
  if (a < 0.005) return vec4(c0, 0.0);

  // Recessed faceplate panel inside the handset.
  float dFace = wtBox(p - vec2(0.0, -0.06), vec2(0.32, 0.44), 0.07);
  float onFace = fillw(dFace, 0.25) * body;

  // Four crisp horizontal speaker grille slots across the upper faceplate.
  float gy = p.y - 0.14;
  float slotRow = floor((gy + 0.18) / 0.09);
  float slotLocal = fract((gy + 0.18) / 0.09) - 0.5;
  float inSlots = step(0.0, slotRow) * step(slotRow, 3.5);
  float dSlot = wtBox(vec2(p.x, slotLocal * 0.09), vec2(0.23, max(0.019, 0.75 * px)), 0.01);
  float slotMask = fillw(dSlot, 0.2) * inSlots * onFace;

  // Lower recessed frequency / channel display strip in c2 (accent).
  float dLabel = wtBox(p - vec2(0.0, -0.33), vec2(0.25, 0.1), 0.028);
  float labelMask = fillw(dLabel, 0.22) * onFace;

  // Glowing round transmit indicator LED lamp on the upper-left corner of the faceplate.
  float dLed = length(p - vec2(-0.21, 0.34)) - 0.08;
  float ledFill = fillw(dLed, 0.28) * body;
  float ledHalo = (1.0 - S) * EDGE * 0.65 * halo(max(dLed, 0.0), 0.12) * clamp(p_lamp, 0.0, 1.0) * body;

  float isTrim = max(max(fillw(dPtt, 0.25), fillw(dCollar, 0.25)), fillw(dKnob, 0.25));

  // Plastic chassis shading: sculpted bevel highlight on left/top edge.
  float bevel = clamp(0.15 + 0.28 * (0.5 - p.x * 0.8 + p.y * 0.4), 0.0, 0.5);
  vec3 col = mix(c0, c1, bevel * 0.42);
  // Slightly deeper recessed faceplate.
  col = mix(col, c0 * 0.78, onFace * 0.65);
  // Metallic collar, PTT button & dial knob in c1 (primary).
  col = mix(col, c1, clamp(isTrim * 0.94, 0.0, 0.96));
  // Channel display strip and lit speaker grille slots in c2 (accent).
  vec3 slotCol = mix(c0 * 0.45, c2, clamp(0.35 + 0.55 * p_lamp, 0.0, 0.9));
  col = mix(col, slotCol, clamp(slotMask * 0.95, 0.0, 0.98));
  col = mix(col, c2, clamp(labelMask * 0.92, 0.0, 0.96));
  // Bright transmit LED lamp & halo in c2 (accent).
  col = mix(col, c2, clamp(ledFill * (0.65 + 0.35 * clamp(p_lamp, 0.0, 1.0)) + ledHalo * 0.7, 0.0, 0.98));

  return vec4(inked(col, d), a);
}
`,
});

/**
 * Stepped telescoping silver whip antenna that slides out in discrete clicking sections with bright joint collars,
 * a round metallic tip bead, and a springy damped wobble at the tip once extended.
 * c0: metallic whip shaft (primary), c1: bright specular shaft line & tip catchlight (core), c2: locking joint rings & collar highlights (accent).
 */
export const telescopingWhip = defineShape({
  name: 'telescoping-whip',
  about:
    'A stepped telescoping metal whip antenna that extends in clicking sections with visible joint collars, a round tip bead and springy wobble. ' +
    'c0 is the metallic shaft, c1 the specular highlight line, c2 the illuminated locking joint collars.',
  params: {
    /** Current extended share of full whip height, 0..1. */
    extend: 1,
    /** Number of stepped telescoping sections (2..5). */
    sections: 3,
    /** Current tip lateral wobble offset in uv units (-0.35..0.35). */
    wobble: 0,
    /** Clean thickness/scale fade-out 0..1 at the end of the effect. */
    close: 0,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float sc = clamp(1.0 - p_close, 0.0, 1.0);
  float ext = clamp(p_extend, 0.0, 1.0);
  if (sc < mix(0.05, 0.14, S) || ext < 0.02) return vec4(c0, 0.0);

  // Convert to isotropic aspect coordinates so tip bead is a crisp circle and shaft stays cleanly proportional.
  vec2 p = vec2(uv.x * max(ASPECT, 0.2), uv.y);
  // Whip runs vertically from y = -0.82 (top of handset collar) up to y = -0.82 + 1.56 * ext (leaves ample top/bottom margin).
  float yBase = -0.82;
  float fullH = 1.54;
  float curH = fullH * ext;
  float yRel = p.y - yBase;
  float t = clamp(yRel / max(curH, 0.02), 0.0, 1.0);

  // Cantilever bending curve: rigid at base, smoothly deflecting to p_wobble at the whip tip.
  float bend = p_wobble * (t * t);
  float lx = p.x - bend;

  // Stepped telescoping tube sections: thicker at bottom, distinctly stepping narrower at each section joint!
  float nSec = clamp(floor(p_sections + 0.5), 2.0, 5.0);
  float secPos = clamp(t * nSec, 0.0, nSec - 0.001);
  float secIdx = floor(secPos);
  float secFrac = fract(secPos);
  float secRatio = secIdx / max(nSec - 1.0, 1.0);

  float minHalfW = PIXEL > 0.0 ? 0.95 * PIXEL * max(ASPECT, 0.2) : 0.022;
  float shaftHalfW = max(mix(0.088, 0.036, secRatio) * sc, minHalfW);

  // Distance to the vertical stepped whip shaft segment from yBase to yBase + curH.
  float dyShaft = max(0.0, max(yBase - p.y, p.y - (yBase + curH)));
  float dShaft = length(vec2(max(0.0, abs(lx) - shaftHalfW), dyShaft));
  if (dyShaft == 0.0 && abs(lx) < shaftHalfW) dShaft = abs(lx) - shaftHalfW;

  // Subtle bulging collar rings at each section lock joint (between sections).
  float nearJoint = 1.0 - smoothstep(0.0, 0.11, min(secFrac, 1.0 - secFrac));
  float validJoint = step(0.12, t) * step(t, 0.94);
  float jointMask = nearJoint * validJoint;
  float dJoint = dShaft - jointMask * 0.022 * sc;

  // Round metallic ball bead at the very tip of the whip antenna.
  float tipR = max(0.076 * sc, minHalfW * 1.5);
  float dTip = length(vec2(p.x - p_wobble, p.y - (yBase + curH))) - tipR;

  float d = min(dJoint, dTip);
  float body = fillw(d, 0.3);
  float glowA = (1.0 - S) * EDGE * 0.42 * halo(max(d, 0.0), 0.065);
  float a = max(body, glowA);
  if (a < 0.005) return vec4(c0, 0.0);

  // Cylindrical silver specular stripe along the left edge of the telescoping metal tubes.
  float specStripe = 1.0 - smoothstep(0.0, max(shaftHalfW * 0.65, 0.012), abs(lx + shaftHalfW * 0.28));
  float tipSpec = fillw(length(vec2(p.x - p_wobble + tipR * 0.28, p.y - (yBase + curH) - tipR * 0.26)) - tipR * 0.36, 0.3);

  float tipFill = fillw(dTip, 0.3);
  vec3 col = mix(c0 * 0.82, c0, 0.45 + 0.55 * (1.0 - abs(lx) / max(shaftHalfW, 0.01)));
  // Locking collars and metallic antenna tip bead shine crisply in c2 (accent), with c1 specular catchlight.
  col = mix(col, c2, clamp(jointMask * 0.92 + tipFill * 0.9, 0.0, 0.96));
  col = mix(col, c1, clamp(specStripe * 0.68 + tipSpec * 0.92, 0.0, 0.96));

  float inkD = d * max(1.0, 0.12 / max(shaftHalfW * 2.0, 0.04));
  return vec4(inked(col, inkD), a);
}
`,
});
