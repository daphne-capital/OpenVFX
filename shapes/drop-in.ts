// Shapes for spawn.drop-in: a shrinking floor landing-spot marker with cardinal ticks, and a crisp expanding
// impact shockwave ring that thins cleanly to zero with no ghosts in toon or pixel themes.
import { defineShape } from '../core/define.ts';

/**
 * A shrinking landing-spot target ring on the floor (space: 'ground') with four inward cardinal ticks so it
 * reads unmistakably as a drop-zone lock converging on the origin right before touchdown.
 */
export const dropTarget = defineShape({
  name: 'drop-target',
  about: 'A shrinking ground target ring with four inward cardinal ticks marking a drop-in landing spot.',
  params: {
    radius: 0.78,
    width: 0.045,
    /** Spin angle in turns as the lock tightens. */
    turn: 0,
    /** 1 = opaque flat-theme drawing (toon/pixel), 0 = soft glowing drawing. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  if (p_width < 0.002 || p_radius < 0.02) return vec4(0.0);

  vec2 q = rot2(-TURN * p_turn) * uv;
  float r = length(q);
  float uvPx = max(length(fwidth(uv)) * 0.55, 0.002);
  float minW = PIXEL > 0.0 ? max(0.005, PIXEL * 0.45) : (S > 0.5 ? 0.005 : 0.002);
  float w = max(p_width, PIXEL * 0.65);
  float on = step(minW, p_width);

  // Main converging ring.
  float dRing = abs(r - p_radius);
  float cRing = (PIXEL > 0.0 ? step(dRing, w)
              : (S > 0.5 ? 1.0 - smoothstep(w - uvPx, w + uvPx, dRing) : stroke(dRing, w))) * on;

  // Four short inward cardinal lock ticks pointing toward the landing origin.
  vec2 aq = abs(q);
  float dAxis = min(aq.x, aq.y);
  float tickIn = max(0.05, p_radius - 0.16);
  float tickOut = p_radius + 0.04;
  float inTick = step(tickIn, r) * step(r, tickOut);
  float wTick = max(p_width * 0.9, PIXEL * 0.65);
  float cTick = (PIXEL > 0.0 ? step(dAxis, wTick)
              : (S > 0.5 ? 1.0 - smoothstep(wTick - uvPx, wTick + uvPx, dAxis) : stroke(dAxis, wTick))) * inTick * on;

  // Tiny centre bullseye dot locking the landing point.
  float dDot = r - max(p_width * 1.4, PIXEL * 0.85);
  float cDot = (PIXEL > 0.0 ? step(dDot, 0.0)
             : (S > 0.5 ? 1.0 - smoothstep(-uvPx, uvPx, dDot) : fillw(dDot, 0.15))) * on;

  float quadFade = 1.0 - smoothstep(0.84, 0.97, r);
  float glowA = (1.0 - S) * EDGE * 0.65 * halo(max(min(dRing, mix(10.0, dAxis, inTick)) - w, 0.0), w * 3.2 + 0.05) * quadFade * on;

  float cov = max(max(cRing, cTick), cDot);
  float a = max(cov, glowA);
  vec3 col = mix(c0, c1, clamp(0.14 * cRing + 0.35 * cTick + 0.6 * cDot, 0.0, 1.0));
  return vec4(col, a);
}`,
});

/**
 * An expanding impact shockwave ring on the floor (space: 'ground') with a crisp bright outer crest and a
 * trailing echo ring that thins cleanly to zero without leaving flat-theme ghosts.
 */
export const dropRing = defineShape({
  name: 'drop-ring',
  about: 'An expanding floor shockwave ring with an inner echo wave that breaks into organic receding arcs as it dissipates.',
  params: {
    radius: 0.78,
    width: 0.075,
    /** Expansion progress 0..1. */
    progress: 0.3,
    /** Breakup 0..1 over the tail end so flat and pixel themes dissipate smoothly without popping. */
    breakup: 0,
    /** 1 = opaque flat-theme drawing (toon/pixel), 0 = soft glowing drawing. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  if (p_width < 0.002 || p_breakup >= 0.999) return vec4(0.0);

  float r = length(uv);
  float uvPx = max(length(fwidth(uv)) * 0.55, 0.002);
  float minW = PIXEL > 0.0 ? max(0.006, PIXEL * 0.45) : (S > 0.5 ? 0.005 : 0.002);

  // Organic multi-harmonic wave crest so the trailing dissipation breaks naturally instead of mechanical slices.
  float ang = atan(uv.y, uv.x);
  float ph = fract(PLAY) * 6.2831853;
  float crest = 0.5 + 0.32 * cos(ang * 5.0 + ph) + 0.18 * cos(ang * 3.0 - ph * 0.7);
  // Soft themes thin continuously with gentle angular variation; flat themes break cleanly into receding arcs.
  float softMask = p_breakup <= 0.001 ? 1.0
                 : smoothstep(p_breakup * 0.85 - 0.25, p_breakup * 0.85 + 0.25, crest) * (1.0 - p_breakup);
  float flatMask = p_breakup <= 0.001 ? 1.0 : step(p_breakup, crest);
  float arcMask = mix(softMask, flatMask, S);

  // Leading crisp shockwave ring with subtle organic width variation.
  float wMod = 0.88 + 0.12 * crest;
  float d1 = abs(r - p_radius);
  float w1 = max(p_width * wMod, PIXEL * 0.65);
  float on1 = step(minW, p_width);
  float c1Cov = (PIXEL > 0.0 ? step(d1, w1)
              : (S > 0.5 ? 1.0 - smoothstep(w1 - uvPx, w1 + uvPx, d1) : stroke(d1, w1))) * on1 * arcMask;

  // Tight inner pressure ring trailing behind the shock front.
  float r2 = p_radius * (0.72 + 0.14 * p_progress);
  float w2Raw = p_width * 0.52 * (1.0 - 0.45 * p_progress);
  float w2 = max(w2Raw, PIXEL * 0.58);
  float d2 = abs(r - r2);
  float on2 = step(minW, w2Raw);
  float c2Cov = (PIXEL > 0.0 ? step(d2, w2)
              : (S > 0.5 ? 1.0 - smoothstep(w2 - uvPx, w2 + uvPx, d2) : stroke(d2, w2))) * on2 * 0.84 * arcMask;

  float quadFade = 1.0 - smoothstep(0.84, 0.97, r);
  float glowA = (1.0 - S) * EDGE * 0.75 * halo(max(d1 - w1, 0.0), w1 * 3.2 + 0.06) * quadFade * on1 * arcMask;

  float cov = max(c1Cov, c2Cov);
  float a = max(cov, glowA);
  float coolT = smoothstep(0.12, 0.82, p_progress);
  float hot = (1.0 - clamp(d1 / max(w1, 0.002), 0.0, 1.0)) * (1.0 - 0.65 * p_progress);
  vec3 outerCol = mix(c0, c2, 0.68 * coolT);
  vec3 ringCol = mix(outerCol, c1, clamp(0.12 + 0.55 * hot, 0.0, 1.0));
  vec3 haloCol = mix(c0, c2, 0.45 + 0.45 * coolT);
  vec3 innerCol = mix(c2, c0, 0.22);
  vec3 col = mix(haloCol, ringCol, c1Cov);
  col = mix(col, innerCol, c2Cov * (1.0 - c1Cov));

  float dSigned = d1 - w1;
  float inkD = dSigned * max(1.0, 0.06 / max(w1, 1e-4));
  col = mix(col, inked(col, inkD), c1Cov * S);

  return vec4(col, a);
}`,
});
