// Ground crack network shape for heavy floor impacts and seismic slams. Place with space: 'ground'.
import { defineShape } from '../core/define.ts';

export const groundCracks = defineShape({
  name: 'ground-slam-ground-cracks',
  about:
    'Jagged radial floor cracks with secondary fork branches and a shattered centre: glows bright c1/c0 when hot ' +
    'and cools to dark c2 seams as heat drops. Animate progress 0..1 to race cracks outward and width down to close.',
  params: {
    /** Number of radial cracks around the centre (rounded to a whole number). */
    cracks: 6,
    /** Maximum reach of the cracks in uv units inside the quad (leave margin for glow). */
    reach: 0.84,
    /** 0..1: how far the cracks have raced outward from the impact centre. */
    progress: 1,
    /** Half-width of the main crack root in uv units; animate to 0 to close cleanly. */
    width: 0.055,
    /** 1 = blazing hot glowing fissure (c0/c1), 0 = cooled dark seam (darkened c2). */
    heat: 1,
    /** Amplitude of the jagged fracture zig-zag in uv units. */
    jag: 0.14,
    /** Constant per-play rotation and fracture seed offset, 0..1. */
    phase: 0,
    /** 1 for hard-edged themes (fx.look.solid > 0): opaque crisp fractures and no soft outer glow. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float on = step(mix(1e-4, 0.5 * px, S), p_width) * step(0.01, p_progress);
  if (on < 0.5) return vec4(0.0);

  float N = max(3.0, floor(p_cracks + 0.5));
  float cell = TURN / N;
  float ph = p_phase * TURN;
  float baseAng = atan(uv.y, uv.x) - ph;
  float baseIdx = floor(baseAng / cell);
  float d = 10.0;
  float minW = S * 0.75 * px;

  // Check this sector and its two neighbours so jagged cracks and forks never clip across sector edges.
  for (int j = -1; j <= 1; j++) {
    float idx = mod(baseIdx + float(j), N);
    float sd = fract(p_phase * 13.7 + idx * 0.271);
    float h1 = hash21(vec2(idx + 1.0, sd * 17.0));
    float h2 = hash21(vec2(idx + 5.0, sd * 29.0));
    float h3 = hash21(vec2(idx + 9.0, sd * 43.0));

    float a = (idx + 0.5 + (h1 - 0.5) * 0.42) * cell + ph;
    vec2 dir = vec2(cos(a), sin(a));
    vec2 perpV = vec2(-dir.y, dir.x);
    float along = dot(uv, dir);
    float perp = dot(uv, perpV);

    float maxL = p_reach * (0.74 + 0.26 * h2);
    float curL = maxL * clamp(p_progress, 0.0, 1.0);

    // Piecewise-linear jagged fracture displacement along the ray (continuous at every kink).
    float seg = clamp(along, 0.0, maxL) / max(p_reach, 0.05) * 5.0;
    float si = floor(seg);
    float sf = fract(seg);
    float z0 = si < 0.5 ? 0.0 : (hash21(vec2(idx * 7.0 + si, sd * 31.0)) - 0.5);
    float z1 = hash21(vec2(idx * 7.0 + si + 1.0, sd * 31.0)) - 0.5;
    float zig = mix(z0, z1, sf) * p_jag * smoothstep(0.0, 0.14, along);

    float taper = clamp(1.0 - max(along, 0.0) / max(curL, 0.001), 0.0, 1.0);
    float hw = p_width * (0.16 + 0.84 * pow(taper, 0.72));
    float endDist = max(0.0, max(-along, along - curL));
    float dMain = hw > minW ? length(vec2(perp - zig, endDist)) - hw : 10.0;
    d = min(d, dMain);

    // Secondary fork branch splitting off partway down the main crack.
    float bStart = maxL * (0.34 + 0.18 * h3);
    float bLen = max(0.0, min(curL - bStart, maxL * 0.38));
    if (bLen > 0.02) {
      float bSeg = bStart / max(p_reach, 0.05) * 5.0;
      float bsi = floor(bSeg);
      float bsf = fract(bSeg);
      float bz0 = bsi < 0.5 ? 0.0 : (hash21(vec2(idx * 7.0 + bsi, sd * 31.0)) - 0.5);
      float bz1 = hash21(vec2(idx * 7.0 + bsi + 1.0, sd * 31.0)) - 0.5;
      float bZig = mix(bz0, bz1, bsf) * p_jag * smoothstep(0.0, 0.14, bStart);
      vec2 bOrig = dir * bStart + perpV * bZig;
      float bSign = h3 > 0.5 ? 1.0 : -1.0;
      float bAng = a + bSign * (0.48 + 0.22 * h1);
      vec2 bDir = vec2(cos(bAng), sin(bAng));
      vec2 bPerp = vec2(-bDir.y, bDir.x);
      vec2 rel = uv - bOrig;
      float bAlong = dot(rel, bDir);
      float bP = dot(rel, bPerp);
      float bTaper = clamp(1.0 - max(bAlong, 0.0) / max(bLen, 0.001), 0.0, 1.0);
      float bHw = p_width * 0.58 * (0.14 + 0.86 * bTaper);
      float bEnd = max(0.0, max(-bAlong, bAlong - bLen));
      float dFork = bHw > minW ? length(vec2(bP, bEnd)) - bHw : 10.0;
      d = min(d, dFork);
    }
  }

  // Jagged shattered crater hub joining the crack roots at the contact point.
  float r = length(uv);
  float hubJag = 0.85 + 0.22 * sin(atan(uv.y, uv.x) * N + ph);
  float dHub = r - p_width * 2.2 * hubJag * clamp(p_progress * 2.5, 0.0, 1.0);
  d = min(d, dHub);

  // In pixel themes widen slightly so diagonal crack segments stay connected as whole art pixels.
  float dDraw = d - S * PIXEL * 0.32;
  float body = fillw(dDraw, max(p_width * 2.2, 0.08));

  // Inner molten/glowing fissure line cooling into a dark charred seam (derived from c2 so recolours reach it).
  float hotCore = 1.0 - smoothstep(-p_width * 0.55, -p_width * 0.05, d);
  float heat = clamp(p_heat, 0.0, 1.0);
  vec3 seamCol = mix(c2 * mix(0.46, 0.44, S), mix(c0, c1, 0.5) * 0.58, hotCore * 0.42);
  vec3 glowCol = mix(c0, c1, hotCore * 0.9);
  vec3 crackCol = mix(seamCol, glowCol, heat);

  // Scale ink distance on thin lines so toon outlines stay a fine edge instead of turning the crack all ink.
  float inkD = dDraw * max(1.0, 0.075 / max(p_width, 1e-4));
  vec3 solidRgb = inked(crackCol, inkD);

  // Glowing aura around hot cracks on soft themes, fading as the cracks cool and tapering before the quad edge.
  float outer = (1.0 - S) * EDGE * (0.22 + 0.78 * heat) * halo(max(d, 0.0), p_width * 2.6 + 0.055)
    * (1.0 - smoothstep(0.88, 1.0, r));
  float cover = max(body, outer);
  vec3 outCol = mix(mix(c2 * 0.5, c0, heat), solidRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});
