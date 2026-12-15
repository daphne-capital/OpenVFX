// Shapes for water.spice-pan-scale-sparkle: a low carved octagonal stone courtyard fountain basin
// and seamless looping surface splash rings widening and fading across the water.
import { defineShape } from '../core/define.ts';

/**
 * Low octagonal carved stone inn-courtyard fountain basin with bevelled stone coping rim,
 * shimmering dark-to-lit water pool and small central carved spout pedestal.
 * c0: carved stone coping & deep water (secondary), c1: lit water surface & warm stone bevel (primary), c2: lamplight shimmer (core).
 */
export const khanStoneBasin = defineShape({
  name: 'khan-stone-basin',
  about:
    'A low octagonal carved stone fountain basin with bevelled coping, shimmering water pool and central nozzle ' +
    'pedestal: c0 carved stone & deep water, c1 lit pool & stone lip, c2 lamplight shimmer.',
  params: {
    /** Lamplight warmth & surface shimmer intensity, 0.35..1.9. */
    warmth: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Theme chunk multiplier. */
    chunk: 1,
    /** 1 for reduced-motion (still water shimmer), 0 for gentle looping shimmer. */
    calm: 0,
  },
  thin: '',
  glsl: `
// Regular octagon signed distance (radius r, negative inside).
float khSdOctagon(vec2 p, float r) {
  const vec3 k = vec3(-0.92387953, 0.38268343, 0.41421356);
  p = abs(p);
  p -= 2.0 * min(dot(vec2(k.x, k.y), p), 0.0) * vec2(k.x, k.y);
  p -= 2.0 * min(dot(vec2(-k.x, k.y), p), 0.0) * vec2(-k.x, k.y);
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float warm = clamp(p_warmth, 0.3, 2.2);

  // Outer carved octagonal stone rim (radius 0.80 leaves generous room for halo & ink inside quad).
  float dOuter = khSdOctagon(uv, 0.80);
  // Inner water basin cavity (radius 0.67 gives a sturdy carved stone coping ledge).
  float dInner = khSdOctagon(uv, 0.67);
  // Small carved stone central spout pedestal.
  float dPed = length(uv) - 0.135;
  float dNozzle = length(uv) - 0.055;

  float bodyCov = fillw(dOuter, 0.16);
  float waterMask = fillw(dInner, 0.15);
  float pedMask = fillw(dPed, 0.15);
  float nozMask = fillw(dNozzle, 0.14);

  // Seamless looping lamplight water shimmer (whole cycles over U: 2 turns per period).
  float phase = mix(U * TURN * 2.0, 0.0, p_calm);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float caust = 0.5 + 0.5 * sin(r * 16.0 - phase + sin(ang * 4.0) * 0.7);
  float lampFall = clamp(0.62 - 0.32 * uv.x + 0.28 * uv.y, 0.0, 1.0);

  // Carved stone coping ledge: deeper stone c0 with warm lamplit c1 top bevel and masonry joint ticks.
  float stoneJoint = stroke(abs(sin(ang * 4.0)), 0.045) * (1.0 - waterMask) * bodyCov;
  vec3 stoneCol = mix(c0 * 0.78, mix(c0, c1, 0.42), clamp(0.28 + 0.52 * lampFall, 0.0, 1.0));
  stoneCol = mix(stoneCol, c0 * 0.55, stoneJoint * 0.45);

  // Shimmering basin pool: deep c0 toward outer stone wall, glowing c1/c2 lamplight shimmer near centre.
  float poolGrad = clamp(1.0 - r / 0.68, 0.0, 1.0);
  vec3 waterCol = mix(c0 * 0.56, c1, clamp(0.26 + 0.48 * poolGrad + 0.18 * warm * caust * (1.0 - 0.4 * S), 0.0, 0.92));
  waterCol = mix(waterCol, c2, clamp(0.14 * warm * poolGrad * (0.55 + 0.45 * caust), 0.0, 0.65));

  vec3 rgb = mix(stoneCol, waterCol, waterMask);

  // Crisp inner stone lip highlight catching the warm lamplight.
  float lipW = 0.020 * p_chunk;
  float lipLine = stroke(dInner, max(lipW, 0.85 * PIXEL)) * bodyCov;
  rgb = mix(rgb, mix(c1, c2, clamp(0.45 + 0.22 * warm, 0.0, 0.92)), lipLine * 0.88);

  // Carved central spout pedestal & dark wet bore.
  vec3 pedCol = mix(c0 * 0.75, mix(c1, c2, 0.55), clamp(0.35 + 0.55 * lampFall, 0.0, 1.0));
  rgb = mix(rgb, pedCol, pedMask);
  rgb = mix(rgb, mix(c1, c2, 0.75), nozMask);

  // Soft lamplight rim glow on soft themes only.
  float haloA = (1.0 - S) * EDGE * 0.20 * warm * halo(max(dOuter, 0.0), 0.14);
  float quadSafe = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float a = clamp(max(bodyCov, haloA * quadSafe), 0.0, 1.0);
  rgb = inked(rgb, dOuter * 1.15);
  a *= step(mix(0.0, 0.8 * px, S), 0.45);
  return vec4(rgb, a);
}`,
});

/**
 * Seamless looping widening splash rings scattered across the basin water surface where the spray lands.
 * Runs exact whole cycles over U so the 2-second loop closes with zero seam jump.
 * c0: widening ripple ring (accent), c1: bright impact splash core (core), c2: trailing outer shimmer (primary).
 */
export const basinSurfaceRings = defineShape({
  name: 'khan-basin-ripples',
  about:
    'Three to six widening water splash rings looping seamlessly across the fountain basin surface: ' +
    'c0 ripple ring, c1 bright splash core, c2 trailing outer tint.',
  params: {
    /** Number of splash rings around the basin surface (3..6). */
    count: 5,
    /** Normalized landing radius of the spray inside the basin (0.20..0.52). */
    spread: 0.36,
    /** Lamplight brightness & ring contrast multiplier. */
    warmth: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Theme chunk multiplier. */
    chunk: 1,
    /** 1 for reduced motion (slower 1-cycle ripples), 0 for brisk 2-cycle ripples. */
    calm: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float count = clamp(floor(p_count + 0.5), 3.0, 6.0);
  float spread = clamp(p_spread, 0.18, 0.50);
  float warm = clamp(p_warmth, 0.3, 2.2);
  float cycles = p_calm > 0.5 ? 1.0 : 2.0;
  float playOff = floor(PLAY * 59.0) * 0.13;

  // Clip rings cleanly inside the octagonal basin water surface (radius <= 0.64).
  float basinMask = fillw(length(uv) - 0.64, 0.14);

  // First 4 landing spots match the exact 4 arching fountain jets; spots 5 & 6 catch outer spray droplets.
  vec2 ringSpots[6] = vec2[6](
    vec2(-1.00, -0.04),
    vec2( 1.00, -0.04),
    vec2(-0.56, -0.34),
    vec2( 0.56,  0.26),
    vec2(-0.18, -0.62),
    vec2( 0.22,  0.54)
  );

  float maxA = 0.0;
  vec3 accRgb = c0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < count - 0.2) {
      float rJit = 0.90 + 0.18 * hash21(vec2(fi + 2.7, playOff + 1.9));
      vec2 center = ringSpots[i] * (spread * rJit);

      // Seamless whole-cycle expansion over U.
      float phase = fract(U * cycles + fi / count + 0.15 * hash21(vec2(fi, playOff + 7.3)));
      float easeOut = 1.0 - pow(1.0 - phase, 2.1);
      float rad = mix(0.025, 0.25, easeOut);

      // Thin smoothly to 0 before phase = 1 so flat themes never leave a ghost ring.
      float wBase = (0.026 + 0.009 * warm) * p_chunk;
      float wNow = wBase * (1.0 - smoothstep(0.10, 0.92, phase));
      float wSolid = max(wNow, max(0.85 * px, 0.90 * PIXEL));
      float ringAlive = step(mix(0.001, 0.72 * px, S), wNow);

      float d = abs(length(uv - center) - rad);
      float softCov = max(stroke(d, wNow), EDGE * 0.80 * warm * halo(max(d - wNow, 0.0), wNow * 2.6 + 0.014)) * (1.0 - phase * 0.80);
      float flatCov = (PIXEL > 0.0 ? stroke(d, wSolid) : 1.0 - smoothstep(wSolid - px * 0.55, wSolid + px * 0.55, d)) * ringAlive;
      float cov = mix(softCov, flatCov, S) * basinMask;

      if (cov > maxA) {
        float hot = (1.0 - smoothstep(0.0, 0.35, phase)) * 0.75 + stroke(d, max(wNow * 0.45, 0.45 * PIXEL)) * 0.45;
        vec3 col = mix(c2, c0, clamp(0.62 + 0.35 * (1.0 - phase), 0.0, 1.0));
        accRgb = mix(col, c1, clamp(hot * (0.65 + 0.25 * warm), 0.0, 1.0));
        maxA = cov;
      }
    }
  }

  return vec4(accRgb, clamp(maxA, 0.0, 1.0));
}`,
});
