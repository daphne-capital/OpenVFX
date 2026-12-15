// Bespoke WGSL-portable shapes for light.star-projector-night-light:
// 1. ceilingCanopy: curved night-sky ceiling dome halo and boundary rim behind the projected dots.
// 2. pinholeRays: soft/flat light shafts sweeping upward from the rotating tin shade's punched holes, clipped cleanly inside the dome.
// 3. ceilingStarDots: two concentric rings of pale star dots & tiny 4-point star pinholes sliding across the ceiling, shrinking to pinpoints on stop.
// 4. tinProjectorLamp: rotating punched tin cylinder shade on its spindle, warm crown leak and sturdy base.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float spBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float spEllipse(vec2 p, vec2 r) {
  vec2 k = p / max(r, vec2(1e-4));
  return (length(k) - 1.0) * min(r.x, r.y);
}
float spStar4(vec2 p, float r) {
  vec2 q = abs(p);
  // Four pointed diamond rays tapering smoothly to crisp tips.
  float w = max(r * 0.34, 1e-4);
  float d1 = (q.x / max(r, 1e-4) + q.y / w - 1.0) * w * 0.92;
  float d2 = (q.y / max(r, 1e-4) + q.x / w - 1.0) * w * 0.92;
  return min(d1, d2);
}
vec4 spOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const ceilingCanopy = defineShape({
  name: 'ceiling-canopy',
  about:
    'A soft circular bedroom ceiling dome (c0 rim, c1 inner wash, c2 faint accent arcs) framing the projected star field.',
  params: {
    /** Outer dome radius in uv units (keep <= 0.74 for soft outer halo margin). */
    radius: 0.74,
    /** Warmth of the ambient ceiling wash, 0.35..1.8. */
    warmth: 1,
    /** 1 for flat themes (crisp solid rim without semi-transparent fog), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = clamp(p_radius, 0.2, 0.74);
  float W = clamp(p_warmth, 0.3, 2.0);
  float r = length(uv);
  float dDisc = r - R;
  float normR = clamp(r / max(R, 1e-4), 0.0, 1.4);

  vec4 col = vec4(0.0);

  // Soft bedroom ceiling wash inside the projection dome (skipped in flat themes to avoid grey haze).
  if (S < 0.5) {
    float wash = pow(clamp(1.0 - normR, 0.0, 1.0), 1.35);
    float washA = fill(dDisc) * clamp((0.12 + 0.26 * wash) * (0.55 + 0.32 * W), 0.0, 0.65);
    vec3 washC = mix(c0, c1, clamp(wash * 0.85, 0.0, 1.0));
    col = spOver(vec4(washC, washA), col);
  } else {
    // Flat themes: subtle un-inked concentric ceiling dome guide line.
    float midD = abs(r - R * 0.6) - 0.018;
    col = spOver(vec4(c1, fillw(midD, 0.16)), col);
  }

  // Crisp outer ceiling dome rim in c0 with subtle c2 inner highlight.
  float rimW = mix(0.024, 0.038, S);
  float dRim = abs(r - R) - rimW;
  float rimA = max(fillw(dRim, 0.18), (1.0 - S) * EDGE * 0.5 * halo(max(dRim, 0.0), 0.075));
  float inner = stroke(r - (R - rimW * 0.3), max(0.012, 0.75 * PIXEL));
  vec3 rimC = mix(c0, c2, clamp(inner * 0.5, 0.0, 1.0));
  col = spOver(vec4(inked(rimC, dRim * 1.4), rimA), col);

  return col;
}`,
});

export const pinholeRays = defineShape({
  name: 'pinhole-rays',
  about:
    'Rotating light shafts (c0 body, c1 hot core, c2 outer rim) fanning upward from the punched tin shade inside the ceiling dome.',
  params: {
    /** Number of light shafts (3..8). */
    count: 6,
    /** Full turns per period; rounded to an integer (0 for reduced motion). */
    turns: 2,
    /** Brightness and width multiplier, 0.25..1.85. */
    strength: 1,
    /** Outer reach in uv units matching the ceiling canopy (keep <= 0.74). */
    reach: 0.74,
    /** 1 for flat themes (crisp slender solid rays), 0 for soft volumetric shafts. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float count = clamp(floor(p_count + 0.5), 3.0, 8.0);
  float turns = floor(p_turns + 0.5);
  float str = clamp(p_strength, 0.2, 2.0);
  float reach = clamp(p_reach, 0.25, 0.74);

  // Rays originate at the tin shade near the lower dome and fan upward/outward, clipped strictly inside the dome.
  vec2 o = uv - vec2(0.0, -0.34);
  float r = length(o);
  float ang = atan(o.y, o.x) - U * turns * TURN;
  float sector = fract((ang / TURN) * count + 0.5) - 0.5;
  float halfAng = (0.044 + 0.032 * str) * mix(1.0, 0.78, S);
  float angDist = (abs(sector) - halfAng) * (TURN / count) * max(r, 0.08);
  // Keep every ray cleanly inside the ceiling dome and above the lamp pedestal.
  float domeDist = length(uv) - reach * 0.92;
  float upwardMask = smoothstep(-0.22, 0.06, o.y);

  if (S < 0.5) {
    float domeFade = 1.0 - smoothstep(-0.22, 0.0, domeDist);
    float radialFade = smoothstep(0.14, 0.3, r) * domeFade * upwardMask;
    float shaft = (1.0 - smoothstep(0.0, 0.075 + 0.045 * str, max(angDist, 0.0))) * radialFade;
    float core = (1.0 - smoothstep(0.0, 0.025, max(angDist, 0.0))) * radialFade;
    float a = clamp(shaft * (0.3 + 0.24 * str), 0.0, 0.84);
    vec3 rgb = mix(c0, c1, clamp(core * 0.75 + (1.0 - clamp(r / max(reach, 0.1), 0.0, 1.0)) * 0.25, 0.0, 1.0));
    return vec4(rgb, a);
  } else {
    // Flat themes: crisp opaque slender light wedges clipped strictly inside the ceiling dome and above the lamp base.
    float dClip = max(max(0.2 - r, domeDist), -0.06 - o.y);
    float d = length(max(vec2(angDist, dClip), 0.0)) + min(max(angDist, dClip), 0.0);
    float a = fillw(d, 0.16);
    vec3 rgb = mix(c0, c1, smoothstep(reach, 0.2, r) * 0.42);
    return vec4(rgb, a);
  }
}`,
});

export const ceilingStarDots = defineShape({
  name: 'ceiling-star-dots',
  about:
    'Two concentric rings of projected star dots and tiny 4-point stars sliding smoothly across the ceiling ' +
    '(c0 outer ring, c1 inner ring, c2 hot centres). Animate dotSize down on stop to shrink dots to pinpoints.',
  params: {
    /** Number of pinhole dot pairs (3..8). */
    count: 6,
    /** Full turns per period; rounded to an integer (0 for reduced motion). */
    turns: 2,
    /** Size multiplier of the projected dots (0 shrinks to nothing). */
    dotSize: 1,
    /** Outer ring radius in uv units (keep <= 0.68 for halo margin). */
    radius: 0.65,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float count = clamp(floor(p_count + 0.5), 3.0, 8.0);
  float turns = floor(p_turns + 0.5);
  float ds = max(0.0, p_dotSize) * mix(1.0, 1.24, S);
  float R = clamp(p_radius, 0.2, 0.68);
  float rot = U * turns * TURN;

  vec4 col = vec4(0.0);
  if (ds <= 0.005) return col;

  // Fixed 8-step loop (no break/continue) draws an outer star-dot ring (c0/c2) and a staggered inner dot ring (c1/c2).
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, count);
    float baseAng = (fi / count) * TURN + rot;

    // Outer ring: alternating projected 4-point star sparkle and soft oval pinhole dot in c0 with c2 hot centre.
    float outR = R * (0.85 + 0.1 * sin(fi * 2.1));
    vec2 outPos = vec2(cos(baseAng), sin(baseAng)) * outR;
    vec2 dpOut = rot2(-baseAng) * (uv - outPos);
    float shimmerOut = 0.88 + 0.16 * sin(U * TURN + fi * 1.7);
    float rOut = (0.06 + 0.012 * mod(fi, 2.0)) * ds * shimmerOut;
    float isStar = step(0.5, mod(fi, 2.0));
    float dOutDot = spEllipse(dpOut, vec2(rOut * 0.9, rOut * 1.15));
    float dOutStar = spStar4(dpOut, rOut * 1.35);
    float dOut = mix(dOutDot, dOutStar, isStar);
    float dOutCore = length(dpOut) - rOut * 0.44;
    float outA = max(fillw(dOut, 0.22), (1.0 - S) * EDGE * 0.72 * halo(max(dOut, 0.0), rOut * 1.3)) * on;
    vec3 outRgb = mix(c0, c2, clamp(fillw(dOutCore, 0.16) * 0.8, 0.0, 1.0));
    // Projected ceiling light dots stay luminous without heavy dark outlines.
    col = spOver(vec4(outRgb, outA), col);

    // Inner ring: staggered pale pinhole dots in c1 with c2 core.
    float inAng = baseAng + (0.5 / count) * TURN;
    float inR = R * (0.52 + 0.08 * cos(fi * 1.9));
    vec2 inPos = vec2(cos(inAng), sin(inAng)) * inR;
    vec2 dpIn = uv - inPos;
    float shimmerIn = 0.9 + 0.14 * cos(U * TURN - fi * 1.3);
    float rIn = (0.048 + 0.01 * mod(fi + 1.0, 2.0)) * ds * shimmerIn;
    float dIn = length(dpIn) - rIn;
    float dInCore = length(dpIn) - rIn * 0.44;
    float inA = max(fillw(dIn, 0.2), (1.0 - S) * EDGE * 0.65 * halo(max(dIn, 0.0), rIn * 1.25)) * on;
    vec3 inRgb = mix(c1, c2, clamp(fillw(dInCore, 0.16) * 0.8, 0.0, 1.0));
    col = spOver(vec4(inRgb, inA), col);
  }

  return col;
}`,
});

export const tinProjectorLamp = defineShape({
  name: 'tin-projector-lamp',
  about:
    'A nostalgic rotating tin star-projector night light: curved punched tin drum (c0), base pedestal and rim (c1), ' +
    'and glowing pinholes, top crown leak and brass finial (c2).',
  params: {
    /** Number of punched holes visible around the shade (3..8). */
    holes: 6,
    /** Full turns per period; rounded to an integer (0 for reduced motion). */
    turns: 2,
    /** Warmth of the internal bulb leak, 0.35..1.8. */
    warmth: 1,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  const float FIT = 1.34;
  float S = clamp(p_solid, 0.0, 1.0);
  float W = clamp(p_warmth, 0.3, 2.0);
  float holes = clamp(floor(p_holes + 0.5), 3.0, 8.0);
  float turns = floor(p_turns + 0.5);
  vec2 p = uv * FIT;

  vec4 col = vec4(0.0);

  // 1. Warm bulb light leaking upward from the open top vent of the tin shade in c2/c0.
  float dLeak = spEllipse(p - vec2(0.0, 0.42), vec2(0.32, 0.15)) / FIT;
  float leakA = max(fillw(dLeak, 0.22), (1.0 - S) * EDGE * (0.55 + 0.25 * W) * halo(max(dLeak, 0.0), 0.14));
  vec3 leakRgb = mix(c0, c2, 0.72);
  col = spOver(vec4(leakRgb, clamp(leakA, 0.0, 1.0)), col);

  // 2. Sturdy lamp pedestal base below the tin shade in c1.
  float dBase = spBox(p - vec2(0.0, -0.52), vec2(0.48, 0.13), 0.05) / FIT;
  float dFoot = spBox(p - vec2(0.0, -0.64), vec2(0.56, 0.06), 0.03) / FIT;
  float dPed = min(dBase, dFoot);
  col = spOver(vec4(inked(c1, dPed), fill(dPed)), col);

  // Small amber power/base collar slit between base and shade in c2.
  float dSlit = spBox(p - vec2(0.0, -0.37), vec2(0.4, 0.04), 0.02) / FIT;
  float slitA = max(fillw(dSlit, 0.18), (1.0 - S) * EDGE * 0.55 * halo(max(dSlit, 0.0), 0.08));
  col = spOver(vec4(c2, slitA), col);

  // 3. Gently tapered cylindrical tin shade body in c0 shaded toward c1 at the curved edges.
  float taper = 0.46 - 0.09 * clamp((p.y + 0.34) / 0.74, 0.0, 1.0);
  float dDrum = max(abs(p.x) - taper, abs(p.y - 0.02) - 0.37) / FIT;
  float cylShade = smoothstep(0.0, 0.44, abs(p.x));
  vec3 tinRgb = mix(c0, c1, 0.36 * cylShade);
  col = spOver(vec4(inked(tinRgb, dDrum), fill(dDrum)), col);

  // Top tin crown collar and central spindle finial in c1/c2.
  float dCrown = spBox(p - vec2(0.0, 0.4), vec2(0.38, 0.055), 0.025) / FIT;
  col = spOver(vec4(inked(c1, dCrown * 1.35), fillw(dCrown, 0.2)), col);
  float dSpindle = spBox(p - vec2(0.0, 0.51), vec2(0.055, 0.10), 0.025) / FIT;
  float dFinial = (length(p - vec2(0.0, 0.64)) - 0.08) / FIT;
  float dTop = min(dSpindle, dFinial);
  col = spOver(vec4(inked(c2, dTop * 1.4), fillw(dTop, 0.2)), col);

  // 4. Glowing punched pinholes sliding smoothly across the front face of the rotating tin shade in c2.
  float rot = U * turns * TURN;
  float insideDrum = step(abs(p.y - 0.02), 0.31);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, holes);
    float theta = (fi / holes) * TURN + rot;
    float facing = cos(theta);
    float vis = step(0.05, facing) * on * insideDrum;
    float hx = sin(theta) * 0.34;
    float hy = 0.04 + 0.15 * sin(fi * 2.3);
    float holeRx = 0.058 * (0.45 + 0.55 * facing);
    float dHole = spEllipse(p - vec2(hx, hy), vec2(holeRx, 0.062)) / FIT;
    float hA = max(fillw(dHole, 0.18), (1.0 - S) * EDGE * 0.65 * halo(max(dHole, 0.0), 0.07)) * vis;
    col = spOver(vec4(c2, hA), col);
  }

  return col;
}`,
});
