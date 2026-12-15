// Orbital sky-beam shapes: a straight vertical beam column descending from the sky, a shrinking ground targeting
// reticle, and a glowing scorched ground crater disc that cools away cleanly in every theme.
import { defineShape } from '../core/define.ts';

/**
 * A straight vertical sky-beam column descending from the top of its quad down to a grounded contact base at `base`
 * (in uv.y units, leaving room below for the impact collar and halo so the quad never clips).
 * c0 is the white-hot inner core, c1 the main beam body, c2 the outer sheath and halo.
 */
export const skyColumn = defineShape({
  name: 'sky-column',
  about: 'A straight vertical beam column descending from the sky with a hot core, vertical plasma flutes, downward surge bands and a grounded impact base.',
  params: {
    /** Half-width of the beam body in uv.x units (0 draws nothing). */
    width: 0.24,
    /** Inner hot core as a fraction of width. */
    core: 0.44,
    /** How far the column has descended from the top (0 top, 1 reached base). */
    reach: 1,
    /** Ground contact y coordinate inside the quad (-1..1), leaving room below for the impact collar. */
    base: -0.72,
    /** Downward energy surge banding strength (0 holds a calm steady column). */
    pulse: 0.5,
    /** Downward scroll phase in cycles. */
    flow: 0,
    /** Strength of the impact collar at the base (0 for a hairline, 1 for full slam). */
    flare: 1,
    /** 1 for flat themes with no see-through paint (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_width;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = mix(0.001, 0.45 * px, S);
  if (w <= minW || p_reach <= 0.001) return vec4(0.0);

  // Straight vertical column from top of quad down to ground contact point p_base.
  float topY = 0.96;
  float span = max(topY - p_base, 0.05);
  float tipY = mix(topY, p_base, clamp(p_reach, 0.0, 1.0));
  // Height coordinate: 0 at ground base, 1 at upper sky.
  float h = clamp((uv.y - p_base) / span, 0.0, 1.0);

  // Downward-sweeping energy compression waves pouring from orbit into the ground.
  float waveA = 0.5 + 0.5 * sin(h * 14.0 + p_flow * 6.2831853);
  float waveB = 0.5 + 0.5 * sin(h * 28.0 + p_flow * 12.56637 + SEED * 6.2831853);
  float surge = p_pulse * (0.65 * waveA + 0.35 * waveB);
  float swell = 1.0 + 0.045 * (surge - 0.5);

  // Flared collar where the straight column meets the ground.
  float nearBase = exp(-max(uv.y - p_base, 0.0) * 5.8);
  float localW = w * swell * (1.0 + 0.28 * p_flare * nearBase);

  // Keep column sides strictly straight and parallel all the way up; fade cleanly into the sky before uv.y = 0.98
  // so flat themes never look pointed like a blade and no border ever clips.
  float cy = clamp(uv.y, tipY, topY);
  float dy = (uv.y - cy) * 1.45;
  float dist = length(vec2(uv.x, dy));

  float topFade = 1.0 - smoothstep(mix(0.78, 0.86, S), 0.97, uv.y);
  float sideFade = 1.0 - smoothstep(0.84, 0.98, abs(uv.x));
  float botFade = 1.0 - smoothstep(0.86, 0.98, -uv.y);
  float guard = topFade * sideFade * botFade;

  // Signed distances for outer sheath, main body and hot core.
  float dBody = dist - localW;
  float coreW = localW * clamp(p_core, 0.15, 0.8) * (1.0 + 0.08 * surge);
  float dCore = dist - coreW;
  float innerW = localW * 0.76;
  float dInner = dist - innerW;

  // Parallel vertical energy flutes inside the column (straight orbital beam structure).
  float nx = abs(uv.x) / max(localW, 1e-4);
  float flute = smoothstep(0.58, 0.72, nx) * (1.0 - smoothstep(0.74, 0.88, nx)) * smoothstep(0.06, 0.14, localW);
  float ringBand = p_pulse * pow(waveA, 4.0) * (1.0 - smoothstep(0.78, 1.0, nx)) * step(tipY, uv.y);

  // Ground impact collar: horizontal fiery crown right where the column hits (0, 0), strictly bounded inside the quad.
  float availBot = max(0.08, 0.94 + p_base);
  float bulbRx = min(w * 1.38, 0.56);
  float bulbRy = min(w * 0.36 + 0.03, availBot * 0.42);
  vec2 bp = vec2(uv.x / max(bulbRx, 0.02), (uv.y - p_base) / max(bulbRy, 0.02));
  float dBulb = (length(bp) - 1.0) * bulbRy;
  float bulbMask = p_flare * smoothstep(0.8, 1.0, p_reach);

  // Crisp edge factor so both wide columns and thin hairlines stay sharp and readable.
  float k = clamp(0.24 / max(localW, 0.028), 1.4, 6.0);
  float bodyA = fill(dBody * k);
  float innerA = fill(dInner * k);
  float coreA = fill(dCore * k);
  float bulbA = fill(dBulb * 2.2) * bulbMask;

  float solidA = max(bodyA, bulbA * 0.94) * guard;
  float coreMix = clamp(max(coreA, fill((dBulb + bulbRy * 0.38) * 2.4) * bulbMask), 0.0, 1.0);
  float innerMix = clamp(max(innerA, bulbA), 0.0, 1.0);

  // Colour layers: c2 outer sheath, c1 main body with bright flutes & downward compression bands, c0 hot core.
  vec3 bodyRgb = mix(c2, c1, innerMix);
  float accentLight = clamp(0.32 * ringBand + 0.28 * flute * (0.6 + 0.4 * surge), 0.0, 0.75);
  bodyRgb = mix(bodyRgb, c0, clamp(coreMix + accentLight * (1.0 - S * 0.3), 0.0, 1.0));

  // Keep ink outlines crisp on the outer column boundary without swallowing thin hairlines.
  float inkD = min(dBody, mix(9.0, dBulb, step(0.15, bulbMask))) * max(1.0, 0.075 / max(localW, 0.004));
  bodyRgb = inked(bodyRgb, inkD);

  // Soft outer aura on glowing themes only, strictly sized to reach 0 organically before any quad border.
  float maxSideHalo = max(0.06, 0.86 - localW);
  float haloR = min(max(localW * 1.15, 0.1), maxSideHalo * 0.75);
  float colHalo = halo(max(dBody, 0.0), haloR) * (0.75 + 0.25 * surge);
  // Radial base glow that reaches 0 cleanly inside both horizontal and bottom margins (zero rectangular chop).
  float gRx = min(bulbRx + haloR * 1.15, 0.88);
  float gRy = min(bulbRy + availBot * 0.52, availBot * 0.92);
  float bDist = length(vec2(uv.x / max(gRx, 0.02), (uv.y - p_base) / max(gRy, 0.02)));
  float bulbHalo = pow(clamp(1.0 - bDist, 0.0, 1.0), 2.1) * bulbMask;
  float glowA = (1.0 - S) * EDGE * clamp(max(colHalo * 0.72, bulbHalo * 0.92), 0.0, 1.0) * guard;
  vec3 glowRgb = mix(c2, c1, clamp(max(colHalo, bulbHalo) * 1.35, 0.0, 1.0));

  float a = solidA + glowA * (1.0 - solidA);
  vec3 rgb = (bodyRgb * solidA + glowRgb * glowA * (1.0 - solidA)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * A shrinking ground targeting reticle for an orbital strike: a bold outer ring, four inward-pointing cardinal
 * lock ticks, an inner tracking ring and a centre lock dot. Designed for space: 'ground'.
 * c0 is the main reticle colour, c1 the hot core highlight, c2 the deeper accent/secondary backing.
 */
export const targetReticle = defineShape({
  name: 'target-reticle',
  about: 'A shrinking orbital targeting ring with four cardinal lock ticks and a centre dot. Use with space: ground.',
  params: {
    /** Outer ring radius in uv units (0..0.82). */
    radius: 0.72,
    /** Ring line width in uv units. */
    width: 0.06,
    /** Length of the four inward lock ticks in uv units. */
    ticks: 0.2,
    /** Rotation angle in turns (0..1). */
    spin: 0,
    /** Centre lock dot radius in uv units (0 hides it). */
    dot: 0.07,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (p_radius <= 0.004 || p_width <= 0.001) return vec4(0.0);

  // In pixel themes keep lines at least 1.5 art pixels wide so the shrinking circle never breaks into dots.
  float w = max(p_width, max(1.1 * px, 1.55 * PIXEL) * S);
  float iw = max(p_width * 0.58, max(0.95 * px, 1.35 * PIXEL) * S);

  // Outer shrinking targeting ring and inner concentric ring.
  float dRing = abs(r - p_radius) - w * 0.5;
  float dInner = abs(r - p_radius * 0.46) - iw * 0.5;

  // Four cardinal lock brackets pointing inward from the outer ring.
  vec2 q = abs(rot2(p_spin * 6.2831853) * uv);
  vec2 tickP = q.x > q.y ? q : q.yx;
  float tMin = max(p_radius - p_ticks, p_dot * 1.45);
  float tMax = p_radius + p_ticks * 0.38;
  float tx = clamp(tickP.x, tMin, tMax);
  float dTick = length(vec2(tickP.x - tx, tickP.y)) - w * 0.56;

  // Centre pinpoint where the hairline lands.
  float dDot = r - max(p_dot, 1.2 * PIXEL * S);

  float guard = 1.0 - smoothstep(0.88, 0.98, r);
  float k = clamp(0.2 / max(w, 0.015), 2.4, 5.5);
  float ringA = fill(dRing * k);
  float innerA = fill(dInner * k) * mix(0.75, 1.0, S);
  float tickA = fill(dTick * k);
  float dotA = p_dot > 0.002 ? fill(dDot * k) : 0.0;

  float solidA = max(max(ringA, tickA), max(innerA, dotA)) * guard;
  // Crisp reticle lines with zero muddying ink: c2 outer edge backing, c0 vivid body, c1 hot centre highlight.
  float hot = clamp(max(dotA, tickA * 0.72 + (1.0 - clamp(abs(r - p_radius) / max(w * 0.55, 0.005), 0.0, 1.0)) * ringA * 0.5), 0.0, 1.0);
  float outerRim = clamp((r - p_radius) / max(w * 0.5, 0.004), 0.0, 1.0) * ringA;
  vec3 bodyRgb = mix(c0, c2, clamp(outerRim * 0.7 + (1.0 - max(ringA, tickA)) * 0.5, 0.0, 1.0));
  bodyRgb = mix(bodyRgb, c1, hot * (1.0 - S * 0.2));

  float dAll = min(min(dRing, dTick), p_dot > 0.002 ? dDot : 9.0);
  float glowA = (1.0 - S) * EDGE * 0.65 * halo(max(dAll, 0.0), w * 2.2 + 0.05) * guard;
  float a = solidA + glowA * (1.0 - solidA);
  vec3 rgb = (bodyRgb * solidA + c0 * glowA * (1.0 - solidA)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * A circular glowing scorched ground crater disc left behind after an orbital strike: a charred circular burn rim,
 * concentric molten rings and fine radial magma fissures that cool from the outside in, then vanish cleanly without
 * flat-theme ghosts. Designed for space: 'ground'.
 * c0 is the white-hot molten core, c1 the glowing primary ember colour, c2 the deeper charred/secondary crater bed.
 */
export const scorchDisc = defineShape({
  name: 'sky-beam-scorch-disc',
  about: 'A circular glowing scorched crater disc with radial heat cracks that cools from molten to charred and vanishes cleanly. Use with space: ground.',
  params: {
    /** Outer crater radius in uv units (0..0.78). */
    radius: 0.74,
    /** Heat 1 (fresh white-hot impact) down to 0 (cooled). */
    heat: 1,
    /** Presence 1..0; in flat themes dissolves cleanly by shrinking/eroding instead of turning into a grey patch. */
    life: 1,
    /** 1 for flat themes (toon/pixel), 0 for soft glowing themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float L = clamp(p_life, 0.0, 1.0);
  if (L <= 0.002 || p_radius <= 0.004) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float seed = fract(SEED * 13.37) * 6.2831853;

  // Keep the scorch unmistakably circular with only subtle organic crater roughness.
  float grit = fbm(uv * 4.5 + vec2(seed * 0.6, seed * 0.35));
  float rimRough = 0.024 * sin(ang * 7.0 + seed) + 0.018 * cos(ang * 13.0 - seed * 1.4) + 0.03 * (grit - 0.5);

  // In flat themes, life shrinks the crater cleanly from the outside in so no translucent grey/checker patch lingers.
  float effR = p_radius * mix(0.94 + 0.06 * L, pow(L, 0.72), S);
  float edgeR = effR * (1.0 + rimRough);
  float d = r - edgeR;
  float rn = r / max(edgeR, 1e-4);

  float guard = 1.0 - smoothstep(0.86, 0.98, r);
  float bodyA = fill(d * 1.8) * guard;

  // Fine radial magma cracks + charred scorch crust (not a symmetric flower).
  float crackA = abs(sin(ang * 6.0 + seed + grit * 2.2));
  float crackB = abs(sin(ang * 10.0 - seed * 1.3 - grit * 2.6));
  float cracks = max(1.0 - smoothstep(0.0, 0.22, crackA), 0.85 * (1.0 - smoothstep(0.0, 0.18, crackB)));
  cracks *= smoothstep(0.12, 0.32, rn) * (1.0 - smoothstep(0.7, 0.94, rn));

  // Cooling pulls heat inward toward the glowing centre over time, leaving a dark charred bed before vanishing.
  float H = clamp(p_heat, 0.0, 1.0);
  float coreRad = 0.14 + 0.52 * H;
  float coreField = 1.0 - smoothstep(0.0, coreRad, rn - 0.07 * (grit - 0.5));
  float innerRing = (1.0 - smoothstep(0.0, 0.15, abs(rn - 0.52))) * (0.12 + 0.72 * H);
  float hotVal = clamp(max(coreField * (0.12 + 1.05 * H), max(cracks * (0.1 + 0.95 * H), innerRing * 0.6)), 0.0, 1.0);

  // Deep charred scorch rim (c2 darkened as it cools) -> glowing ember ring & fissures (c1) -> white-hot centre (c0).
  float rimRidge = smoothstep(0.68, 0.88, rn) * (1.0 - smoothstep(0.92, 1.04, rn));
  float coolShade = mix(0.28, 0.55, H);
  vec3 charred = mix(c2 * coolShade, c2 * (coolShade + 0.34), 0.35 + 0.65 * grit + 0.35 * rimRidge);
  vec3 ember = mix(charred, c1, smoothstep(0.28, 0.72, hotVal) * smoothstep(0.05, 0.35, H));
  vec3 molten = mix(ember, c0, smoothstep(0.58, 0.92, hotVal * H));
  vec3 bodyRgb = inked(molten, d);

  // Soft outer heat glow on glowing themes, cooling with heat and life.
  float glowA = (1.0 - S) * EDGE * (0.22 + 0.62 * H) * L * halo(max(d, 0.0), 0.18) * guard;
  float alphaBody = bodyA * mix(L, 1.0, S);

  float a = alphaBody + glowA * (1.0 - alphaBody);
  vec3 rgb = (bodyRgb * alphaBody + mix(c1, c0, H * 0.45) * glowA * (1.0 - alphaBody)) / max(a, 1e-4);
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
