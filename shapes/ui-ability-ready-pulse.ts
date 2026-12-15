// Custom SDF shapes for ui.ability-ready-pulse: a breathing square ability frame, luminous perimeter
// trace arcs, expanding square ready pulses, and four-corner star glints with architectural brackets.
import { defineShape } from '../core/define.ts';

/**
 * Rounded-square frame border that breathes smoothly outward.
 * c0: main rim body (primary), c1: outer breathing aura / bevel band (secondary), c2: inner hot filament (core).
 */
export const abilityFrame = defineShape({
  name: 'ability-frame',
  about: 'A luminous rounded-square ability border with a breathing outer glow and bright inner filament.',
  params: { half: 0.56, corner: 0.09, width: 0.055, glow: 0.14, bevel: 0.032, hot: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float corner = clamp(p_corner, 0.0, p_half * 0.85);
  vec2 b = vec2(max(p_half - corner, 0.001));
  vec2 q = abs(uv) - b;
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;

  float hw = p_width * 0.5;
  float on = step(0.0015, hw);
  float drawHw = max(hw, 0.72 * PIXEL);
  float dRim = abs(sd) - drawHw;

  float soft = step(0.2, EDGE);
  // Smooth rounded falloff well inside the quad so the outer bloom never clips into a visible square box.
  float quadDist = length(max(abs(uv) - vec2(0.45), 0.0)) / 0.55;
  float edgeFade = 1.0 - smoothstep(0.65, 0.98, quadDist);

  // Soft-theme coverage and colour
  float bodySoft = fillw(dRim, max(drawHw * 2.4, 0.07));
  float outerBloom = EDGE * halo(max(dRim, 0.0), max(p_glow, 0.02)) * (0.62 * edgeFade);
  float innerSheen = EDGE * halo(max(-sd - drawHw, 0.0), max(p_glow * 0.36, 0.02)) * 0.24 * smoothstep(0.0, -max(drawHw, 0.005), sd);
  float aSoft = max(bodySoft, max(outerBloom, innerSheen)) * on;
  float coreBand = 1.0 - smoothstep(0.0, max(drawHw * 0.68, 0.004), abs(sd));
  vec3 softCol = mix(c1, c0, smoothstep(0.0, 0.65, bodySoft + outerBloom * 0.25));
  softCol = mix(softCol, c2, coreBand * p_hot * bodySoft);
  softCol = inked(softCol, dRim * max(1.0, 0.09 / max(drawHw, 0.0001)));

  // Flat-theme coverage and colour (solid primary rim + solid secondary outer bevel, zero ghosting)
  float bevW = max(p_bevel, PIXEL > 0.0 ? 0.7 * PIXEL : 0.0);
  float bevOn = step(max(0.002, 0.95 * px), p_bevel) * on;
  float dOuter = abs(sd - drawHw - bevW * 0.9) - bevW;
  float rimCov = fillw(dRim, max(drawHw * 2.0, 0.07)) * on;
  float outerCov = fillw(dOuter, max(bevW * 2.0, 0.07)) * bevOn;
  float aFlat = max(rimCov, outerCov);
  float innerLine = step(sd, -drawHw * 0.22) * rimCov;
  vec3 flatCol = mix(c1, c0, rimCov);
  flatCol = mix(flatCol, c2, innerLine * p_hot * 0.85);
  float dUnion = bevOn > 0.5 ? min(dRim, dOuter) : dRim;
  // Keep ink outline crisp and thin relative to the rim band so toon colours stay vivid.
  flatCol = inked(flatCol, dUnion * max(1.0, 0.14 / max(drawHw + bevW, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(aFlat, aSoft, soft));
}`,
});

/**
 * Luminous tracer arcs gliding smoothly around the outer edge of the rounded-square frame.
 * c0: sweeping trail colour (accent), c1: blazing leading head (core).
 */
export const abilityTrace = defineShape({
  name: 'ability-trace',
  about: 'Symmetric luminous arcs that trace the outer perimeter of a rounded-square ability frame.',
  params: { half: 0.58, corner: 0.09, width: 0.048, count: 2, laps: 1, arc: 0.44, phase: 0, glow: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float corner = clamp(p_corner, 0.0, p_half * 0.85);
  vec2 b = vec2(max(p_half - corner, 0.001));
  vec2 q = abs(uv) - b;
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;

  // Smooth periodic coordinate around the frame; integer laps * count guarantees seamless wrap at U = 0 and 1.
  float ang = atan(uv.y, uv.x + 1e-6) / 6.2831853 + 1.0;
  float s = fract(ang);
  float cnt = max(floor(p_count + 0.5), 1.0);
  float behind = fract(p_phase + U * p_laps * cnt - s * cnt);

  float arcLen = clamp(p_arc, 0.08, 0.88);
  float headCap = smoothstep(0.0, 0.045, behind);
  float tailFade = smoothstep(arcLen, 0.045, behind);
  float env = headCap * tailFade;

  float hw = p_width * 0.5 * (0.25 + 0.75 * env);
  float on = step(max(0.002, 0.9 * px), hw) * step(0.03, env);
  float drawHw = max(hw, 0.72 * PIXEL);
  float dLine = abs(sd) - drawHw;

  float soft = step(0.2, EDGE);
  float quadDist = length(max(abs(uv) - vec2(0.45), 0.0)) / 0.55;
  float edgeFade = 1.0 - smoothstep(0.68, 0.98, quadDist);
  float headHot = smoothstep(arcLen * 0.4, 0.02, behind) * headCap;

  float bodySoft = fillw(dLine, max(drawHw * 2.4, 0.06)) * smoothstep(0.0, 0.16, env);
  float bloom = EDGE * halo(max(dLine, 0.0), max(p_glow, 0.025)) * env * 0.65 * edgeFade;
  float aSoft = max(bodySoft, bloom) * step(0.0015, p_width);
  vec3 softCol = mix(c0, c1, headHot * (0.5 + 0.5 * bodySoft));

  // Flat themes taper cleanly by width (solid comet ribbon, zero alpha dither).
  float aFlat = fillw(dLine, max(drawHw * 2.0, 0.06)) * on;
  vec3 flatCol = mix(c0, c1, step(0.58, headHot));
  flatCol = inked(flatCol, dLine * max(1.0, 0.14 / max(drawHw, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(aFlat, aSoft, soft));
}`,
});

/**
 * Expanding square ready-pulse echo wave that lifts off the frame and dissipates cleanly.
 * c0: pulse wave band (secondary), c1: bright inner rim (core).
 */
export const abilityPulse = defineShape({
  name: 'ability-pulse',
  about: 'An expanding rounded-square ready pulse that lifts off the ability border and thins away.',
  params: { half: 0.7, corner: 0.12, width: 0.065, bloom: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float corner = clamp(p_corner, 0.0, p_half * 0.85);
  vec2 b = vec2(max(p_half - corner, 0.001));
  vec2 q = abs(uv) - b;
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;

  float hw = p_width * 0.5;
  // Cut off cleanly once thinner than ~1.1 pixels so flat themes never show a faint dark ink hairline.
  float on = step(max(0.003, 1.15 * px), hw);
  float drawHw = max(hw, 0.75 * PIXEL);
  float d = abs(sd) - drawHw;

  float soft = step(0.2, EDGE);
  float quadDist = length(max(abs(uv) - vec2(0.55), 0.0)) / 0.45;
  float edgeFade = 1.0 - smoothstep(0.62, 0.98, quadDist);

  float bodySoft = fillw(d, max(drawHw * 2.4, 0.06));
  float haloSoft = EDGE * halo(max(d, 0.0), max(p_bloom, 0.02)) * 0.55 * edgeFade;
  float aSoft = max(bodySoft, haloSoft) * step(0.0015, hw);
  float inner = 1.0 - smoothstep(-drawHw, drawHw, sd);
  vec3 softCol = mix(c0, c1, inner * 0.45 * bodySoft);

  // Flat themes: crisp solid secondary band thinning cleanly to zero without dark-ink residue.
  float aFlat = stroke(sd, max(hw, 0.75 * PIXEL)) * on;
  vec3 flatCol = mix(c1, c0, step(-hw * 0.35, sd));
  flatCol = inked(flatCol, d * max(1.0, 0.16 / max(drawHw, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(aFlat, aSoft, soft));
}`,
});

/**
 * Crisp four-corner star glints and subtle corner L-brackets hugging the rounded-square frame.
 * c0: corner bracket & star arms (accent), c1: bright star centre (core), c2: outer glint halo (primary).
 */
export const abilityGlints = defineShape({
  name: 'ability-glints',
  about: 'Four crisp corner star glints and corner L-brackets that flash around a square ability frame.',
  params: { half: 0.56, corner: 0.09, star: 0.22, bracket: 0.16, width: 0.038, flare: 1, stagger: 0, laps: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float corner = clamp(p_corner, 0.0, p_half * 0.85);

  // Identify quadrant corner (TR=0.125, TL=0.375, BL=0.625, BR=0.875) for staggered glints synced to tracers.
  float qx = step(0.0, uv.x);
  float qy = step(0.0, uv.y);
  float cornerTurn = qy > 0.5 ? (qx > 0.5 ? 0.125 : 0.375) : (qx > 0.5 ? 0.875 : 0.625);
  float wave = 0.5 + 0.5 * cos(6.2831853 * (U * p_laps + p_phase - cornerTurn));
  float localFlare = mix(p_flare, p_flare * (0.55 + 0.7 * wave * wave), p_stagger);

  // Four-point crisp star glint perched right on the outer edge of each rounded corner.
  float anchor = p_half - corner * 0.26 + p_width * 0.55;
  vec2 g = abs(uv) - vec2(anchor);
  vec2 ag = abs(g);
  float starR = max(p_star * localFlare, 0.0);
  float starOn = step(max(0.012, 1.35 * px), starR);
  float sr = max(starR, 0.001);
  float coreDia = (ag.x + ag.y) * 0.7071 - sr * 0.36;
  float rayH = max(ag.x - sr, ag.y - sr * 0.24 * (1.0 - clamp(ag.x / sr, 0.0, 1.0)));
  float rayV = max(ag.y - sr, ag.x - sr * 0.24 * (1.0 - clamp(ag.y / sr, 0.0, 1.0)));
  float dStar = min(min(rayH, rayV), coreDia);

  // Outer architectural L-brackets framing each corner cleanly outside the main rim.
  float brkHalf = p_half + p_width * 1.9;
  float brkCorner = min(corner + p_width * 1.9, brkHalf * 0.85);
  vec2 qb = abs(uv) - vec2(max(brkHalf - brkCorner, 0.001));
  float sdBrk = length(max(qb, 0.0)) + min(max(qb.x, qb.y), 0.0) - brkCorner;
  float hw = p_width * 0.5;
  float brkOn = step(max(0.002, 0.9 * px), hw) * step(0.01, p_bracket);
  float drawHw = max(hw, 0.72 * PIXEL);
  float dMask = (brkHalf - p_bracket) - min(abs(uv.x), abs(uv.y));
  float dBrk = max(abs(sdBrk) - drawHw, dMask);

  float starCov = fillw(dStar, max(sr * 1.1, 0.045)) * starOn;
  float brkCov = fillw(dBrk, max(drawHw * 2.0, 0.05)) * brkOn;
  float solidCov = max(starCov, brkCov);

  float soft = step(0.2, EDGE);
  float quadDist = length(max(abs(uv) - vec2(0.5), 0.0)) / 0.5;
  float edgeFade = 1.0 - smoothstep(0.68, 0.98, quadDist);
  float starHalo = EDGE * halo(max(length(g) - sr * 0.15, 0.0), max(sr * 1.1, 0.04)) * 0.62 * starOn * edgeFade;
  float aSoft = max(solidCov, starHalo);

  float centerHot = (1.0 - smoothstep(0.0, max(sr * 0.48, 0.01), length(g))) * starCov;
  vec3 softCol = mix(c2, c0, clamp(solidCov / max(aSoft, 0.001), 0.0, 1.0));
  softCol = mix(softCol, c1, centerHot);

  vec3 flatCol = mix(c0, c1, step(length(g), sr * 0.38) * starCov);
  float dFlat = (starOn > 0.5 && brkOn > 0.5) ? min(dStar, dBrk) : (starOn > 0.5 ? dStar : dBrk);
  flatCol = inked(flatCol, dFlat * max(1.0, 0.14 / max(drawHw, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(solidCov, aSoft, soft));
}`,
});
