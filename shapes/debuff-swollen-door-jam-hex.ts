// Slapstick fantasy cottage door-jam hex, drawn as two coordinated shapes:
// - `hingeBulge`: an asymmetric fantasy cottage strap-hinge (vertical barrel + acorn finials, bolted jamb plate on
//   the left, long tapered spear-tip door strap on the right) whose central knuckle swells outward like a ripe plum
//   while corrosive rust patina creeps outward from the knuckle and strained bolt holes glow.
// - `hexJamRing`: an apprentice's wobbly notched jam-hex rune ring pulsing and turning behind the hinge.
//
// All standing-loop motion reads `U * p_cycles + p_phase` with integer `p_cycles`, never `T` or `SEED`,
// so the sustained loop wraps seamlessly at 12 fps (pixel), 15 fps (toon), and 60 fps (neon).
import { defineShape } from '../core/define.ts';

const HINGE_GLSL = `
float hjBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

float hjOval(vec2 p, vec2 c, vec2 r) {
  vec2 q = (p - c) / max(r, vec2(0.01));
  float k0 = length(q);
  float k1 = length(q / max(r, vec2(0.01)));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
`;

export const hingeBulge = defineShape({
  name: 'hinge-bulge',
  about:
    'Asymmetric cottage brass strap-hinge with acorn finials, bolted jamb plate, long tapered door strap and a central ' +
    'knuckle bulging like a ripe plum: c0 gleaming brass hardware, c1 creeping rust patina, c2 strained hex seams and bolt rings.',
  params: {
    /** Swell amount of the central plum knuckle (0.2..1.9). */
    swell: 1,
    /** Creeping rust patina coverage across the hinge metal (0.1..1.0). */
    rust: 0.72,
    /** Integer breathing strain cycles per loop period (0 during intro). */
    cycles: 2,
    /** 1 for full pulsing strain, 0 for reduced motion. */
    calm: 1,
    /** Phase offset in cycles for seamless intro-to-loop handoff. */
    phase: 0,
  },
  glsl: `${HINGE_GLSL}
vec4 shape(vec2 uv) {
  float edgeGuard = 1.0 - smoothstep(0.88, 0.99, max(abs(uv.x), abs(uv.y)));
  float cycN = max(0.0, floor(p_cycles + 0.5));
  float tCyc = U * cycN + p_phase;
  float pulse = (0.5 + 0.5 * sin(6.2831853 * tCyc)) * p_calm;
  float sw = clamp(p_swell, 0.15, 2.0) * (0.90 + 0.16 * pulse);

  // Shift barrel slightly left of centre (-0.22) so the long medieval cottage strap extends dramatically right.
  float bx = -0.22;
  vec2 pb = uv - vec2(bx, 0.0);

  // Left jamb mounting leaf: sturdy vertical bolted plate hugging the door frame.
  float dLeftLeaf = hjBox(uv - vec2(-0.52, 0.0), vec2(0.24, 0.44), 0.055);

  // Right cottage strap leaf: long forged brass strap tapering cleanly toward a rounded spear finial on the right!
  float strapT = clamp((uv.x - bx) / 1.02, 0.0, 1.0);
  float strapHalfH = mix(0.26, 0.11, strapT * strapT) + 0.025 * sw * (1.0 - strapT);
  float dStrapBody = max(abs(uv.y) - strapHalfH, max(bx - uv.x, uv.x - 0.74));
  float dStrapTip = length(uv - vec2(0.73, 0.0)) - 0.145;
  float dStrap = min(dStrapBody, dStrapTip);

  // Central vertical hinge barrel sleeves + rounded acorn pin finials at top & bottom.
  float barrelW = 0.11 + 0.015 * sw;
  float dBarrel = hjBox(pb, vec2(barrelW, 0.50), 0.05);
  float dCollarT = hjBox(pb - vec2(0.0, 0.44), vec2(barrelW * 1.25, 0.045), 0.022);
  float dCollarB = hjBox(pb - vec2(0.0, -0.44), vec2(barrelW * 1.25, 0.045), 0.022);
  float dFinialT = length(pb - vec2(0.0, 0.57 + 0.022 * sw)) - (0.088 + 0.01 * sw);
  float dFinialB = length(pb - vec2(0.0, -0.57 - 0.022 * sw)) - (0.088 + 0.01 * sw);
  float dPins = min(min(dBarrel, min(dCollarT, dCollarB)), min(dFinialT, dFinialB));

  // Hero ripe-plum swollen central knuckle bulging dramatically out of the middle of the barrel!
  vec2 plumR = vec2(0.145 + 0.125 * sw, 0.175 + 0.105 * sw);
  float dKnuckle = hjOval(pb, vec2(0.0, 0.0), plumR);

  float dAll = min(min(dLeftLeaf, dStrap), min(dPins, dKnuckle));
  float allA = fillw(dAll, 0.18) * edgeGuard;
  if (allA <= 0.002) return vec4(0.0);

  float knuckleA = fillw(dKnuckle, 0.16) * allA;
  float flatMode = 1.0 - smoothstep(0.05, 0.25, EDGE);

  // Gleaming forged brass base in c0 with bevelled edges & brushed sheen.
  float metalNoise = fbm(uv * vec2(5.0, 5.4) + vec2(-1.4, 2.8));
  float bevelBright = clamp(0.86 + 0.24 * (1.0 - smoothstep(-0.14, 0.0, dAll)) + 0.14 * metalNoise, 0.72, 1.26);
  vec3 brassCol = c0 * bevelBright;

  // Spherical plum dome shading on the swollen knuckle (glossy upper-left bulge, deep rounded belly).
  vec2 knUV = pb / max(plumR, vec2(0.05));
  float domeZ = sqrt(max(0.0, 1.0 - min(dot(knUV, knUV), 1.0)));
  float lightDot = clamp(0.42 + 0.68 * (domeZ * 0.72 - knUV.x * 0.36 + knUV.y * 0.44), 0.36, 1.30);
  float domeStep = mix(lightDot, floor(lightDot * 3.0 + 0.35) / 3.0, flatMode);
  vec3 plumBrass = c0 * (0.76 + 0.48 * domeStep);
  vec3 col = mix(brassCol, plumBrass, knuckleA);

  // Creeping corrosive rust patina (c1) blooming over the swollen knuckle and inner leaves,
  // while leaving the outer strap tip, bevel rim and acorn finials gleaming in brass c0!
  float rustReach = 0.18 + 0.56 * clamp(p_rust, 0.08, 1.0);
  float rustNoise = fbm(uv * vec2(6.2, 6.2) + vec2(3.9, -2.2));
  float distFromKnuckle = length(vec2((uv.x - bx) * 0.78, uv.y * 1.15));
  float keepBrassRim = smoothstep(-0.07, -0.015, dAll) * (1.0 - knuckleA);
  float keepFinials = fillw(min(dFinialT, dFinialB), 0.18);
  float rustField = rustReach - distFromKnuckle + (rustNoise - 0.46) * 0.30 - keepBrassRim * 0.28 - keepFinials * 0.55;
  float rustMask = mix(smoothstep(-0.08, 0.14, rustField), step(0.04, rustField), flatMode);
  vec3 rustCol = c1 * (0.76 + 0.40 * rustNoise) * (0.84 + 0.30 * knuckleA * domeStep);
  col = mix(col, rustCol, rustMask * clamp(0.48 + 0.44 * p_rust, 0.0, 0.88));

  // Four slotted brass bolts (2 vertical on the left jamb leaf, 2 horizontal along the right cottage strap).
  vec2 s1 = vec2(-0.56, 0.23);
  vec2 s2 = vec2(-0.56, -0.23);
  vec2 s3 = vec2(0.28, 0.0);
  vec2 s4 = vec2(0.66, 0.0);
  float boltR = 0.064;
  float dBolt = min(
    min(length(uv - s1), length(uv - s2)),
    min(length(uv - s3), length(uv - s4))
  ) - boltR;
  float boltA = fillw(dBolt, 0.14) * allA;
  float boltHalo = stroke(dBolt - 0.018, 0.022 + 0.010 * pulse) * allA;

  // Bolt slots wiggle slightly back and forth in sync with the strain pulse.
  float wob = sin(6.2831853 * tCyc) * 0.55 * p_calm;
  float cw = cos(wob);
  float swb = sin(wob);
  vec2 nearS = uv.x < 0.0 ? (uv.y >= 0.0 ? s1 : s2) : (uv.x < 0.47 ? s3 : s4);
  vec2 rs = uv - nearS;
  float slotDist = abs(rs.x * swb + rs.y * cw);
  float slotMask = stroke(slotDist, 0.014) * boltA;

  col = mix(col, c0 * 1.15, boltA * 0.85);
  col = mix(col, INK, slotMask * 0.78);
  col = mix(col, c2 * (1.10 + 0.24 * pulse), boltHalo * 0.94);

  // Glowing arcane strain rim & taut tension ribs around the swollen plum knuckle in c2!
  float knRim = stroke(dKnuckle, 0.022 + 0.010 * pulse) * allA;
  float knBand = stroke(abs(pb.y) - plumR.y * 0.46, 0.014) * knuckleA;
  float collarGlow = stroke(min(dCollarT, dCollarB), 0.014) * allA;
  float accentStrain = clamp(max(knRim * 0.92, max(knBand * 0.85, collarGlow * 0.7)), 0.0, 1.0);
  col = mix(col, c2 * (1.12 + 0.26 * pulse), accentStrain);

  // Glossy ripe-plum highlight crescent on upper-left of the swollen bulge.
  float shine = fillw(length(knUV - vec2(-0.34, 0.34)) - 0.22, 0.22) * knuckleA;
  col = mix(col, mix(c0, c2, 0.45) * 1.30, shine * 0.62);

  // Crisp internal barrel-separation ink line on inked themes.
  float innerInk = stroke(min(dKnuckle, dBarrel), 0.014) * allA * smoothstep(0.0, 0.08, uStyle.z);
  col = mix(col, INK, innerInk * 0.52);

  // Restrained outer hex-strain aura around the bulging knuckle on soft themes only.
  float outerHalo = EDGE * (0.20 + 0.22 * pulse) * halo(max(dKnuckle, 0.0), 0.16) * edgeGuard;
  vec3 outCol = inked(col, dAll);
  float a = clamp(max(allA, outerHalo), 0.0, 1.0);
  vec3 finalRgb = allA > 0.01 ? mix(c2, outCol, allA / max(a, 1e-4)) : c2;
  return vec4(finalRgb, a);
}
`,
});

export const hexJamRing = defineShape({
  name: 'hex-jam-ring',
  about:
    'Apprentice jam-hex rune ring pulsing behind the swollen door hinge: c0 notched pressure ring, ' +
    'c1 radial hex ticks, c2 soft tension halo on glowing themes.',
  params: {
    /** Ring radius inside the quad (0..0.9). */
    radius: 0.76,
    /** Ring stroke half-width. */
    width: 0.042,
    /** Integer breathing pulse cycles per period. */
    cycles: 2,
    /** 1 for full wobble/pulse, 0 for reduced motion. */
    calm: 1,
    /** Phase offset in cycles. */
    phase: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float edgeGuard = 1.0 - smoothstep(0.88, 0.99, max(abs(uv.x), abs(uv.y)));
  float cycN = max(0.0, floor(p_cycles + 0.5));
  float tCyc = U * cycN + p_phase;
  float pulse = (0.5 + 0.5 * sin(6.2831853 * tCyc)) * p_calm;

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Subtle wobbly hand-drawn apprentice hex wobble (strictly periodic in tCyc).
  float wobble = 0.018 * sin(ang * 6.0 + 6.2831853 * tCyc) * p_calm;
  float rad = clamp(p_radius, 0.2, 0.86) + wobble + 0.018 * pulse;
  float w = max(0.022, p_width);

  // Six notched breaks turning smoothly by one sixth-turn per cycle (solid step on flat themes).
  float notchWave = cos(ang * 6.0 - 6.2831853 * tCyc * p_calm);
  float flatMode = 1.0 - smoothstep(0.05, 0.25, EDGE);
  float arcMask = mix(smoothstep(-0.35, -0.10, notchWave), step(-0.22, notchWave), flatMode);

  float dRing = abs(r - rad);
  float ringA = stroke(dRing, w) * arcMask * edgeGuard;

  // Twelve crisp radial hex ticks turning in lockstep with the ring in c1.
  float tickWave = cos(ang * 12.0 - 6.2831853 * tCyc * 2.0 * p_calm);
  float tickAng = mix(smoothstep(0.84, 0.96, tickWave), step(0.88, tickWave), flatMode);
  float tickRad = fillw(abs(r - (rad + w * 1.45)) - w * 1.15, 0.18);
  float tickA = tickAng * tickRad * edgeGuard;

  // Soft outer tension glow on glowing themes only (strictly 0 on flat/toon/pixel themes).
  float haloA = EDGE * (0.28 + 0.24 * pulse) * halo(dRing, 0.18) * edgeGuard;

  float solidA = clamp(max(ringA, tickA), 0.0, 1.0);
  vec3 solidCol = mix(c0 * (0.94 + 0.20 * pulse), c1 * 1.08, tickA * (1.0 - ringA * 0.6));
  solidCol = inked(solidCol, min(dRing - w, abs(r - (rad + w * 1.45)) - w * 1.15));

  float a = clamp(max(solidA, haloA), 0.0, 1.0);
  vec3 finalRgb = solidA > 0.01 ? mix(c2, solidCol, solidA / max(a, 1e-4)) : c2;
  return vec4(finalRgb, a);
}
`,
});
