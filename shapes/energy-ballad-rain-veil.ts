// Shapes for energy.ballad-rain-veil: a suspended, shimmering rain curtain held aloft by a sung musical note,
// and the warm harmonic breath core glowing within it.
import { defineShape } from '../core/define.ts';

/**
 * The hanging rain veil: a gracefully arched, gossamer curtain of fine vertical water filaments and delicate
 * suspended dewdrop beads swaying gently with a sung harmonic wave. In soft themes it drapes without hard box walls,
 * blending silky pleated rain-threads and inner lamplight; in flat themes (p_solid > 0.5) it renders crisp inked
 * teardrop beads, short trailing rain-dashes, and a delicate arched harmonic brow with zero see-through paint.
 */
export const balladVeil = defineShape({
  name: 'ballad-veil',
  about:
    'An arched hanging curtain of silky vertical water filaments and suspended teardrop beads: c0 main water strands, c1 core glints, c2 deeper pleats.',
  params: {
    /** Number of hanging water columns across the curtain. Rounded to a whole number. */
    strands: 9,
    /** Horizontal harmonic sway amplitude in quad uv units. */
    sway: 0.07,
    /** Depth of the sung breath swell over each 2 s loop (0 holds steady). */
    breath: 1,
    /** Brightness of the inner lamplight illuminating the veil from within. */
    coreGlow: 1,
    /** 0..1 unfurl scale used for smooth opening and release collapse. */
    unfurl: 1,
    /** Strength of the luminous water beads suspended along the strands (0..2). */
    beads: 1,
    /** Whole bead cells per loop, signed so the hanging threads follow gravity without a seam. */
    drift: 1,
    /** Constant per-play phase offset 0..1 from fx.rand, so repeated plays vary. */
    phase: 0,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float unf = clamp(p_unfurl, 0.0, 1.0);
  if (unf < 0.01) return vec4(0.0);

  float tau = 6.2831853;
  float phaseRad = p_phase * tau;
  float breathWave = 0.5 - 0.5 * cos(U * tau);
  float swell = 1.0 + 0.14 * clamp(p_breath, 0.0, 2.0) * (breathWave - 0.5);

  // Smooth bell-arch curtain silhouette with zero hard corner shoulders.
  float halfW = 0.86 * unf;
  float halfH = 0.86 * unf;
  float nx = clamp(uv.x / max(halfW, 0.001), -1.2, 1.2);
  float archCurve = 0.5 + 0.5 * cos(clamp(nx, -1.0, 1.0) * 3.1415926);
  float archTop = halfH * (0.42 + 0.56 * archCurve);
  float hemWave = 0.055 * sin(uv.x * 5.6 + U * tau + phaseRad) + 0.025 * cos(uv.x * 9.5 - U * tau);
  float hemBot = -halfH * (0.44 + 0.52 * archCurve) + hemWave * unf;

  float dX = abs(uv.x) - halfW;
  float dTop = uv.y - archTop;
  float dBot = hemBot - uv.y;
  float dCurtain = max(dX, max(dTop, dBot));

  // Harmonic horizontal sway: calm near the arched crown, swaying gently toward the lower hem.
  float hang = clamp((archTop - uv.y) / max(archTop - hemBot, 0.01), 0.0, 1.0);
  float swayOff = p_sway * sin(uv.y * 4.2 - U * tau + phaseRad) * (0.18 + 0.82 * hang);
  float wx = uv.x + swayOff;

  // Hanging rain columns across the arched curtain.
  float nStr = max(3.0, floor(p_strands + 0.5));
  float span = max(halfW * 2.0, 0.01);
  float gx = (wx / span + 0.5) * nStr;
  float idx = floor(gx);
  float cellX = (fract(gx) - 0.5) * (span / nStr);
  float rnd = hash21(vec2(mod(idx, 64.0) + 1.0, floor(p_phase * 53.0) + 3.0));
  float rnd2 = hash21(vec2(mod(idx, 64.0) + 19.0, floor(p_phase * 37.0) + 7.0));

  // Staggered vertical rain-thread dashes & delicate suspended teardrop beads (scroll 1 whole cell per loop -> seamless).
  float beadFreq = 2.6;
  float gy = uv.y * beadFreq + rnd * 5.0 + U * p_drift;
  float fy = fract(gy) - 0.5;
  float beadY = fy / beadFreq;

  // Sleek filament & delicate water-pearl proportions (crisp in flat themes, fine and silky in soft themes).
  float baseW = mix(0.011, 0.024, step(0.5, p_solid)) * (0.8 + 0.4 * rnd) * (0.78 + 0.22 * (9.0 / max(nStr, 3.0)));
  // On coarse grids leave space between pleats rather than filling every cell with a bead.
  float strandW = PIXEL > 0.0 ? min(max(baseW, 0.35 * PIXEL), 0.34 * span / nStr) : baseW;
  float beadR = mix(0.024, max(strandW * 1.75, 0.038), step(0.5, p_solid)) * clamp(0.68 + 0.28 * p_beads, 0.55, 1.25);
  if (PIXEL > 0.0) beadR = min(beadR, 0.31 * span / nStr);
  float neck = 1.0 + 0.45 * clamp(beadY / max(beadR * 1.6, 0.01), -0.25, 1.0);
  vec2 bq = vec2(cellX * neck, beadY * 0.62);
  float dBead = length(bq) - beadR;

  // Silky water filament tail trailing above each bead.
  float tailHalfLen = mix(0.16, 0.11, step(0.5, p_solid)) * (0.75 + 0.5 * rnd2);
  float tailCenterY = beadY - tailHalfLen * 0.72;
  float dDash = max(abs(cellX) - strandW * 0.82, abs(tailCenterY) - tailHalfLen);

  // Delicate curved upper harmonic brow-arc crowning the curtain.
  float browW = max(mix(0.014, 0.026, step(0.5, p_solid)), 0.68 * PIXEL);
  float dBrow = max(abs(uv.y - (archTop - browW * 1.1)) - browW, abs(uv.x) - halfW * 0.84);

  // Inner lamplight warmth radiating softly from the heart of the veil.
  vec2 cq = uv * vec2(1.3 / max(halfW, 0.2), 1.25 / max(halfH, 0.2));
  float coreField = exp(-dot(cq, cq) * 2.6) * clamp(p_coreGlow, 0.15, 1.7) * swell;

  // Pleat shading between c0 (primary) and c2 (secondary) so both roles claim strong, balanced visual shares.
  float pleat = 0.5 + 0.5 * sin(wx * 3.1415926 * nStr / max(span, 0.01) * 0.5 + phaseRad);
  vec3 waterTone = mix(c2, c0, 0.35 + 0.55 * pleat);

  if (p_solid > 0.5) {
    // Flat / pixel themes: crisp solid staggered teardrops, short trailing rain-dashes, and delicate arched brow.
    float dSolidBead = max(dBead, dCurtain);
    float dSolidDash = max(dDash, dCurtain);
    float dShape = min(dBrow, min(dSolidBead, dSolidDash));
    float cov = fillw(dShape, 0.22);
    if (cov < 0.002) return vec4(0.0);

    float isAlt = step(0.5, fract(idx * 0.5));
    vec3 col = mix(c0, c2, isAlt * 0.82);
    float beadMask = fillw(dSolidBead, 0.18);
    float browMask = fillw(dBrow, 0.18);
    float glint = fillw(length(vec2(cellX, (beadY + beadR * 0.18) * 0.8)) - beadR * 0.42, 0.15);
    col = mix(col, c1, clamp(glint * 0.82 + browMask * 0.32 + beadMask * step(0.45, coreField) * 0.3, 0.0, 1.0));
    float inkD = dShape * max(1.0, 0.085 / max(strandW, 0.005));
    return vec4(inked(col, inkD), cov);
  }

  // Soft themes: silky gossamer rain curtain with soft organic edges, luminous rain filaments, and delicate dewdrop pearls.
  float edgeFadeX = 1.0 - smoothstep(halfW * 0.28, halfW * 1.02, abs(uv.x));
  float edgeFadeY = smoothstep(hemBot - 0.04, hemBot + 0.28, uv.y) * (1.0 - smoothstep(archTop - 0.22, archTop + 0.04, uv.y));
  float veilMask = edgeFadeX * edgeFadeY;

  float pleatWave = 0.5 + 0.5 * cos(wx * (nStr * 1.5707963) / max(halfW, 0.2) + sin(uv.y * 2.6 - U * tau));
  float sheetAlpha = veilMask * (0.14 + 0.18 * pleatWave + 0.15 * clamp(coreField, 0.0, 1.0)) * swell;

  // Fine silky vertical rain-threads running through the veil + brighter staggered shimmering streaks.
  float dFullStrand = abs(cellX) - strandW * 0.65;
  float silkCov = EDGE * 0.44 * halo(max(dFullStrand, 0.0), strandW * 3.0 + 0.014) * veilMask;
  float dashCov = max(fillw(dDash, 0.12), EDGE * 0.52 * halo(max(dDash, 0.0), strandW * 2.6 + 0.016)) * veilMask;
  float beadCov = max(fillw(dBead, 0.12), EDGE * 0.58 * halo(max(dBead, 0.0), beadR * 1.55)) * veilMask * clamp(p_beads, 0.25, 1.35);
  float browFade = 1.0 - smoothstep(halfW * 0.55, halfW * 0.90, abs(uv.x));
  float browCov = max(fillw(dBrow, 0.14), EDGE * 0.5 * halo(max(dBrow, 0.0), 0.06)) * browFade;

  float quadGuard = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));
  float outerAura = EDGE * 0.16 * halo(max(dCurtain, 0.0), 0.16) * quadGuard * edgeFadeX * swell;

  float alpha = clamp(max(max(sheetAlpha, outerAura), max(browCov * 0.72, max(max(silkCov, dashCov * 0.82), beadCov * 0.92))), 0.0, 1.0);
  vec3 col = mix(c2, waterTone, 0.40 + 0.60 * pleatWave);
  col = mix(col, c0, clamp(silkCov * 0.55 + dashCov * 0.72 + browCov * 0.58 + coreField * 0.28, 0.0, 1.0));
  col = mix(col, c1, clamp(beadCov * 0.72 + coreField * 0.22 + browCov * 0.26, 0.0, 1.0));
  return vec4(col, alpha);
}`,
});

/**
 * The glowing harmonic breath heart at the centre of the curtain: a radiant warm lamplight chime-star in soft themes,
 * and a crisp solid inked harmonic star emblem with flanking resonance arcs in flat themes.
 */
export const balladCore = defineShape({
  name: 'ballad-core',
  about:
    'The sung musical breath heart inside the rain veil: soft radiant chime-star bloom in glowing themes, crisp harmonic emblem in flat themes.',
  params: {
    /** Overall radius inside the quad (0..0.9). */
    radius: 0.56,
    /** Breath swell modulation amplitude (0..1). */
    pulse: 0.35,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float b = 0.5 - 0.5 * cos(U * tau);
  float rad = p_radius * (0.86 + 0.24 * clamp(p_pulse, 0.0, 1.0) * b);
  if (rad < 0.01) return vec4(0.0);

  vec2 q = abs(uv);
  // Slender 4-pointed harmonic chime star.
  float star = (sqrt(q.x / max(rad, 0.01)) + sqrt(q.y / max(rad, 0.01)) - 1.0) * rad * 0.42;
  float r = length(uv);
  float dRing = abs(r - rad * 0.60) - max(rad * 0.07, 0.65 * PIXEL);

  if (p_solid > 0.5) {
    float dArc = max(dRing, 0.28 * rad - q.x);
    float dAll = min(star, dArc);
    float cov = fillw(dAll, 0.26);
    if (cov < 0.002) return vec4(0.0);
    float inStar = fillw(star, 0.22);
    float innerHot = fillw(r - rad * 0.22, 0.18);
    vec3 col = mix(c2, c0, inStar);
    col = mix(col, c1, innerHot);
    return vec4(inked(col, dAll), cov);
  }

  float falloff = clamp(1.0 - r / max(rad * 1.38, 0.01), 0.0, 1.0);
  float aura = pow(falloff, 2.4) * 0.44;
  float starGlow = max(fillw(star, 0.22), EDGE * 0.65 * halo(max(star, 0.0), rad * 0.34));
  float ringGlow = EDGE * 0.44 * halo(max(dRing, 0.0), rad * 0.18);
  float quadGuard = 1.0 - smoothstep(0.86, 0.99, max(q.x, q.y));
  float alpha = clamp(max(aura, max(starGlow * 0.84, ringGlow)) * quadGuard, 0.0, 1.0);
  vec3 col = mix(c0, c2, clamp(ringGlow * 0.85 + (1.0 - falloff) * 0.58, 0.0, 1.0));
  col = mix(col, c1, clamp(starGlow * 0.72 + pow(falloff, 3.6) * 0.48, 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
