// Shapes for a dark abyss: a yawning jagged bottomless pit with receding terraced strata (`abyssWell`),
// eerie luminous depth contours sinking into pitch-black infinity (`abyssDepths`), and a fractured glowing
// chasm rim with sharp radiating ground fissures (`abyssRim`).
//
// All periodic motion uses U in 0..1 with whole-number cycles of `speed`, so sustained loops close seamlessly.
import { defineShape } from '../core/define.ts';

/** Shared chasm parameters read by all three abyss layers so their jagged outlines align exactly. */
const CHASM = {
  /** Base mouth radius as a share of quad half-size; leave margin for jagged peaks and radiating fissures. */
  radius: 0.62,
  /** Vertical foreshortening ratio: 0.42 steep floor chasm, 1.0 round vertical shaft. */
  squash: 0.72,
  /** Jaggedness amplitude of the chasm lip, 0.04..0.42. */
  jagged: 0.22,
  /** Per-play random angle offset, 0..1. */
  phase: 0,
};

// Shared GLSL: organic craggy chasm silhouette and foreshortened Euclidean distance to the lip.
const CHASM_GLSL = `
float abyssEdge(float ang, float baseR, float jag, float phase) {
  float p1 = phase * 6.2831853;
  float w1 = sin(ang * 3.0 + p1) * 0.38 + cos(ang * 5.0 - p1 * 1.7) * 0.26;
  float w2 = sin(ang * 7.0 + p1 * 2.3) * 0.16 + cos(ang * 11.0 - p1 * 0.9) * 0.08;
  float crag = (0.5 - abs(sin(ang * 4.0 + p1 * 0.6))) * 0.32;
  return baseR * (1.0 + jag * (w1 + w2 + crag));
}

struct AbyssCoord {
  vec2 q;
  float r;
  float ang;
  float edgeR;
  float d;
  float rn;
  float dp;
  float z;
};

AbyssCoord abyssAt(vec2 uv) {
  AbyssCoord c;
  float sq = max(p_squash, 0.25);
  c.q = vec2(uv.x, uv.y / sq);
  c.r = length(c.q);
  c.ang = atan(c.q.y, c.q.x);
  c.edgeR = abyssEdge(c.ang, p_radius, p_jagged, p_phase);
  float grad = length(vec2(c.q.x, c.q.y / sq)) / max(c.r, 0.001);
  c.d = (c.r - c.edgeR) / max(grad, 1.0);
  c.rn = c.r / max(c.edgeR, 0.05);

  // Perspective parallax: looking down into a foreshortened chasm exposes the plunging far cliff wall (+y)
  // while the pitch-black bottomless throat recedes slightly toward the near overhang (-y).
  float inside = clamp(1.0 - c.rn, 0.0, 1.0);
  vec2 qDeep = c.q + vec2(0.0, 0.26 * (1.0 - sq) * p_radius * inside);
  float rDeep = length(qDeep);
  float angDeep = atan(qDeep.y, qDeep.x);
  float edgeDeep = abyssEdge(angDeep, p_radius, p_jagged, p_phase);
  c.dp = clamp(rDeep / max(edgeDeep, 0.05), 0.0, 1.0);
  // Logarithmic depth coordinate: 0 at the chasm lip, 1 at the bottomless black core.
  c.z = clamp(-log(max(c.dp, 0.14)) / 1.966, 0.0, 1.0);
  return c;
}`;

/** The yawning dark chasm body: stepped cliff walls plunging steeply into a wide pitch-black core. */
export const abyssWell = defineShape({
  name: 'abyss-well',
  about:
    'The dark chasm body of an abyss: jagged terraced walls in c0 (shadowed rock) and c1 (lit cliff ledges), ' +
    'accented by c2, plunging steeply into a wide pitch-black bottomless core. Draw with glow 0.',
  params: {
    ...CHASM,
    /** Number of stepped receding depth strata inside the pit. */
    tiers: 5,
    /** Whole depth cycles per layer period; 0 holds still. */
    speed: 1,
    /** Extra phase offset in cycles for seamless intro handoff. */
    shift: 0,
  },
  glsl: `${CHASM_GLSL}
vec4 shape(vec2 uv) {
  AbyssCoord c = abyssAt(uv);
  float a = fillw(c.d, 0.22);
  if (a <= 0.001) return vec4(0.0);

  float isSoft = smoothstep(0.05, 0.4, EDGE);
  float spd = floor(p_speed + 0.5);
  float tiers = max(2.0, p_tiers);
  float tc = c.z * tiers - spd * U - p_shift;
  float tf = fract(tc);

  // Static craggy wall texture along the chasm walls so the rock feels carved and rough.
  float rock = fbm(c.q * 4.5 + vec2(p_phase * 5.3, p_phase * 2.9));

  // Stepped terrace ledge: sharp upper cliff shelf, deep shadowed undercut below it.
  float softLedge = smoothstep(0.0, 0.15, tf) * (1.0 - smoothstep(0.24, 0.65, tf));
  float flatLedge = fillw(abs(tf - 0.16) - 0.14, 0.12);
  float ledge = mix(flatLedge, softLedge, isSoft);

  // Steep exponential plunge into darkness so the abyss feels genuinely bottomless while the upper cliff walls read clearly.
  float shade = pow(1.0 - c.z, 1.8);
  // Exposed upper/far cliff wall catches slightly more light than the overhanging near rim.
  float farWall = 0.68 + 0.32 * clamp(c.q.y / max(c.edgeR, 0.1), -0.65, 1.0);

  // Wall colour: rich shadowed c0 rock on the upper cliff ledges, lit c1 terrace edges, eerie c2 undertone mid-depth.
  vec3 wall = mix(c0 * 0.54, c0 * 0.98, rock * 0.58 + 0.42);
  wall = mix(wall, c1 * 0.90, ledge * (0.30 + 0.28 * shade));
  wall = mix(wall, c2 * 0.65, smoothstep(0.26, 0.58, c.z) * (0.24 + 0.28 * ledge));
  wall *= (0.12 + 0.88 * shade) * farWall;

  // Wide pitch-black abyssal throat swallowing the centre, subtly tinted by c0/c2 so recolours keep zero theme hue.
  float throat = smoothstep(0.38, 0.74, c.z);
  vec3 voidCol = mix(c0 * 0.03, c2 * 0.05, 1.0 - smoothstep(0.55, 0.95, c.z));
  vec3 col = mix(wall, voidCol, throat);

  // Bold cel-shaded canyon steps in flat themes, dropping cleanly into a wide pitch-black centre.
  // fillw(d, s) is 1 where d < 0, so c.z - 0.54 < 0 marks the outer terraced walls and c.z > 0.54 is the black throat.
  float flatWallMask = fillw(c.z - 0.54, 0.08);
  float celStep = floor(shade * 3.0 + 0.35) / 3.0;
  vec3 flatWall = mix(c0 * 0.34, mix(c0 * 0.78, c1 * 0.92, ledge * 0.68), celStep);
  flatWall = mix(flatWall, c2 * 0.68, fillw(abs(c.z - 0.35) - 0.08, 0.08));
  vec3 flatCol = mix(voidCol, flatWall, flatWallMask);
  col = mix(flatCol, col, isSoft);

  return vec4(inked(col, c.d), a);
}`,
});

/** Sinking luminous depth contours and eerie abyssal seams vanishing into the pitch-black throat. */
export const abyssDepths = defineShape({
  name: 'abyss-depths',
  about:
    'Luminous concentric depth echoes and glowing cliff seams sinking into the dark abyss in c0 (accent), ' +
    'c1 (hot highlights) and c2 (upper shimmer), vanishing into the pitch-black centre.',
  params: {
    ...CHASM,
    /** Number of sinking depth contours visible at once. */
    tiers: 5,
    /** Whole depth cycles per layer period; 0 holds still. */
    speed: 1,
    /** Extra phase offset in cycles for seamless intro handoff. */
    shift: 0,
    /** Thickness multiplier for the glowing depth rings. */
    width: 1,
  },
  glsl: `${CHASM_GLSL}
vec4 shape(vec2 uv) {
  AbyssCoord c = abyssAt(uv);
  float inside = fillw(c.d + 0.018, 0.16);
  if (inside <= 0.001) return vec4(0.0);

  float isSoft = smoothstep(0.05, 0.4, EDGE);
  float spd = floor(p_speed + 0.5);
  float tiers = max(2.0, p_tiers);
  float tc = c.z * tiers - spd * U - p_shift;
  float tf = fract(tc);

  // Crisp sinking contour rings along the upper and middle walls; vanish before the pitch-black throat.
  float ringDist = min(tf, 1.0 - tf);
  float lineW = (isSoft > 0.5 ? 0.078 : 0.145) * clamp(p_width, 0.4, 2.0);
  float ringCore = 1.0 - smoothstep(lineW * 0.42, lineW * 1.1, ringDist);
  float ringFlat = fillw(ringDist - lineW * 0.82, 0.14);
  float ringGlow = EDGE * 0.62 * exp(-ringDist * 8.5);
  float ringA = mix(ringFlat, max(ringCore, ringGlow), isSoft);

  // Fade away cleanly as contours plunge into the wide black core (keeping the centre genuinely dark!).
  float env = smoothstep(0.04, 0.12, c.z) * (1.0 - smoothstep(0.45, 0.68, c.z));

  // Subtle vertical energy seams descending the upper chasm walls.
  float seamWave = 0.5 + 0.5 * cos(c.ang * 6.0 + p_phase * 6.2831853 + c.z * 1.8);
  float seam = pow(seamWave, 6.0) * smoothstep(0.06, 0.24, c.z) * (1.0 - smoothstep(0.42, 0.66, c.z));
  float seamA = mix(0.0, seam * 0.48, isSoft);

  float a = clamp(max(ringA * env, seamA) * inside, 0.0, 1.0);
  // On flat themes keep contours razor-clean with zero pixel dither speckles.
  a = mix(fillw(0.32 - a, 0.08), a, isSoft);
  if (a <= 0.001) return vec4(0.0);

  // Paint boldly in c0 (accent), warmed by c2 (primary) near the upper lip and crisp c1 (core) crests.
  float upper = 1.0 - smoothstep(0.04, 0.44, c.z);
  vec3 col = mix(c0, c2, upper * 0.32);
  col = mix(col, c1, clamp(ringCore * 0.48 * (0.45 + 0.55 * upper), 0.0, 0.68));
  return vec4(col, a);
}`,
});

/** Fractured glowing chasm lip and sharp radiating ground cracks framing the abyss mouth. */
export const abyssRim = defineShape({
  name: 'abyss-rim',
  about:
    'A fractured glowing lip around the abyss mouth in c0 (main lip) and c2 (inner hot crest), ' +
    'with sharp jagged radiating ground fissures in c1 (accent).',
  params: {
    ...CHASM,
    /** Number of radiating fissures around the rim, 3..12. */
    cracks: 7,
    /** Thickness multiplier for the rim band and fissures. */
    width: 1,
    /** Breath speed in cycles per period. */
    pulse: 1,
  },
  glsl: `${CHASM_GLSL}
vec4 shape(vec2 uv) {
  AbyssCoord c = abyssAt(uv);
  float isSoft = smoothstep(0.05, 0.4, EDGE);
  float w = (isSoft > 0.5 ? 0.024 : 0.032) * p_width;
  float breath = 0.88 + 0.12 * cos(6.2831853 * (floor(p_pulse + 0.5) * U + p_phase));

  // Main jagged lip hugging d = 0.
  float lipLine = stroke(c.d, w);
  float lipHalo = EDGE * 0.68 * halo(abs(c.d), w * 3.6 + 0.038) * smoothstep(-0.07, 0.02, c.d);
  float lipA = clamp(max(lipLine, lipHalo), 0.0, 1.0);

  // Sharp angular ground fracture fissures radiating outward from the chasm lip (d >= 0).
  float nCracks = max(3.0, floor(p_cracks + 0.5));
  float turn = fract(c.ang / 6.2831853 + 1.0 + p_phase * 0.37);
  float sector = floor(turn * nCracks);
  float local = fract(turn * nCracks) - 0.5;
  float h1 = hash21(vec2(sector, floor(fract(p_phase) * 97.0)));
  float h2 = hash21(vec2(sector + 13.0, floor(fract(p_phase) * 73.0)));
  float jitterAng = (h1 - 0.5) * 0.34;
  // Crisp triangle-wave angular fracture kink (sharp geological crack, not a soft wiggly curl).
  float kinkPhase = fract(max(c.d, 0.0) * 9.5 + sector * 0.43 + h1);
  float kink = (abs(kinkPhase - 0.5) * 2.0 - 0.5) * 0.042;
  float da = (local - jitterAng) * (6.2831853 / nCracks) + kink;

  float crackLen = (0.11 + 0.13 * h2) * clamp(0.78 + 0.22 * p_width, 0.68, 1.18);
  float outProg = clamp(c.d / max(crackLen, 0.05), 0.0, 1.0);
  // Needle-sharp taper from base at the rim to a fine tip.
  float crackW = w * 0.92 * pow(1.0 - outProg, 1.25);
  float dCrack = abs(da) * max(c.r, 0.15) - crackW;
  float outMask = smoothstep(-0.012, 0.012, c.d) * (1.0 - smoothstep(crackLen * 0.88, crackLen, c.d));

  float crackCore = fillw(dCrack, 0.10) * outMask;
  float crackHalo = EDGE * 0.58 * halo(max(dCrack, 0.0), w * 2.4 + 0.022) * outMask;
  float crackA = clamp(max(crackCore, crackHalo), 0.0, 1.0);

  float a = clamp(max(lipA, crackA) * mix(1.0, breath, isSoft), 0.0, 1.0);
  if (a <= 0.001) return vec4(0.0);

  // Colour: c0 along the jagged chasm lip, c2 hot crest on the exact edge, c1 boldly along the radiating fissures.
  vec3 lipCol = mix(c0, c2, clamp(stroke(c.d, w * 0.42) * 0.68, 0.0, 0.68));
  vec3 crackCol = mix(c1, c2, clamp(crackCore * (1.0 - outProg) * 0.35, 0.0, 0.35));
  float crackMix = clamp(crackA / max(lipA + crackA, 0.001), 0.0, 1.0);
  vec3 col = mix(lipCol, crackCol, smoothstep(0.18, 0.72, crackMix));
  return vec4(col, a);
}`,
});
