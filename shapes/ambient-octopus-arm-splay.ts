// Shapes for ambient.octopus-arm-splay: a swirling water-current ripple ring, an O(1) polar-folded
// N-arm spiral octopus fan that uncoils as a tip-to-mantle ripple passes, twin glowing sucker-dot rows
// locked to the same arm curves, and a playful central octopus mantle. All four are WGSL-portable.
import { defineShape } from '../core/define.ts';

/**
 * Expanding water-current ripple ring and swirling wake beneath the splaying octopus arms.
 * Painted in c0 (secondary) current pool, c1 (accent) swirling crest arc, and c2 (core) bright inner shimmer.
 */
export const splayCurrent = defineShape({
  name: 'splay-current',
  about: 'Swirling water-current ripple ring beneath the octopus fan (c0 pool, c1 accent crest, c2 core shimmer).',
  params: {
    /** Expansion progress 0..1 as the arms fan outward. */
    expand: 1,
    /** Number of arms (4..8) to echo subtle star-shaped wake lobes. */
    arms: 8,
    /** Spiral swirl offset in radians. */
    twist: 0.6,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float ex = clamp(p_expand, 0.0, 1.0);
  float vis = step(0.05, ex);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float n = max(p_arms, 4.0);
  float lobe = 0.055 * cos(ang * n - p_twist * 2.5);

  // Outer current ripple ring; translucent inner water pool strictly on soft themes so flat/pixel never dithers.
  float outerR = mix(0.38, 0.84, ex) + lobe;
  float ringW = mix(0.11, 0.085, ex);
  float dRing = abs(r - outerR) - ringW;
  float dPool = r - (outerR - 0.02);

  float ringA = fill(dRing) * vis;
  float poolA = fill(dPool) * 0.30 * softOn * vis;
  float bodyA = max(ringA, poolA);

  // Swirling secondary/accent currents around the ring.
  float swirlBand = 0.5 + 0.5 * sin(ang * n * 0.5 + r * 8.0 - p_twist * 4.0);
  vec3 poolCol = mix(c0, c1, smoothstep(0.35, 0.85, r / max(outerR, 0.1)) * 0.45);
  vec3 ringCol = mix(c0, c1, mix(step(0.38, swirlBand), smoothstep(0.18, 0.78, swirlBand), softOn));
  ringCol = mix(ringCol, c2, fillw(dRing + ringW * 0.55, 0.14) * 0.52);
  vec3 col = mix(poolCol, ringCol, clamp(ringA / max(bodyA, 1e-4), 0.0, 1.0));

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, r);
  float haloA = softOn * 0.42 * halo(max(dRing, 0.0), 0.16) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 rgb = mix(c1, inked(col, dRing), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha * edgeFade);
}`,
});

/**
 * Polar-folded N-arm octopus spiral that unwinds cleanly from a tight coil into a flat star-shaped fan
 * as a luminous ripple travels from the tips inward toward the central mantle.
 */
export const octopusFan = defineShape({
  name: 'octopus-fan',
  about: 'N coiled octopus arms (c0 body, c1 shaded flank, c2 tip-to-mantle ripple crest) unfurling into a wide fan.',
  params: {
    /** Number of arms (4..8). */
    arms: 8,
    /** Spiral coil twist in radians (high when coiled, low when splayed). */
    coil: 2.2,
    /** Radial reach of the arm tips (0.35..0.88). */
    reach: 0.84,
    /** Arm thickness multiplier (0.6..1.55). */
    width: 1,
    /** Playful tip curl & wave sway amplitude (0.2..1.9). */
    curl: 1,
    /** Travelling tip-to-mantle release ripple radius (1.0 -> 0.12). */
    ripple: 0.5,
    /** Wave phase in radians for playful organic sway. */
    phase: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float reach = clamp(p_reach, 0.0, 0.92);
  float vis = step(0.08, reach);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  float n = max(floor(p_arms + 0.5), 4.0);
  float sectorW = 6.2831853 / n;
  float rn = clamp(r / max(reach, 0.05), 0.0, 1.3);

  // Spiral coil + playful sinuous tip curl along each arm's radial spine.
  float twist = p_coil * rn * 1.35 + p_curl * 0.24 * sin(rn * 5.2 - p_phase) * rn * rn;
  float a = atan(uv.y, uv.x) - twist;
  float localA = (fract(a / sectorW + 0.5) - 0.5) * sectorW;
  float signedPerp = r * sin(clamp(localA, -1.5, 1.5));
  float dPerp = abs(signedPerp);

  // Bold plump tapered tentacle width: sturdy near mantle, playful rounded tip that reads cleanly even with toon ink.
  float baseW = (0.132 + 0.032 * (8.0 - n) * 0.25) * clamp(p_width, 0.55, 1.6);
  float armHW = mix(baseW, baseW * 0.34, pow(clamp(rn, 0.0, 1.0), 0.78));
  // Organic swell right where the tip-to-mantle release ripple passes!
  float ripD = abs(rn - clamp(p_ripple, 0.0, 1.2));
  float ripWave = exp(-ripD * ripD * 26.0);
  armHW += 0.026 * ripWave;

  // Smooth rounded tip cap at r = reach.
  float dTip = max(r - reach, 0.0);
  float dArm = length(vec2(dPerp, dTip)) - armHW;
  // Blend smoothly into the central hub so arms never detach from the mantle.
  float dHub = r - 0.24;
  float dAll = min(dArm, dHub);
  float bodyA = fill(dAll) * vis;

  // Shaded underside flank on one side of each tentacle (c1 secondary), vivid upper body (c0 primary).
  float flank = smoothstep(-armHW * 0.2, armHW * 0.85, signedPerp);
  float edgeSh = mix(step(0.54, flank), flank, softOn);
  vec3 col = mix(c0, c1, edgeSh * 0.76);

  // Bright central spine highlight + luminous travelling tip-to-mantle release ripple (c2 core).
  float spine = 1.0 - smoothstep(0.0, armHW * 0.55, dPerp);
  col = mix(col, c2, clamp(ripWave * 0.82 + spine * 0.22, 0.0, 0.92));

  float edgeFade = 1.0 - smoothstep(0.86, 0.99, r);
  float haloA = softOn * (0.24 + 0.42 * ripWave) * halo(max(dAll, 0.0), 0.14) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 haloCol = mix(c0, c2, ripWave * 0.65);
  vec3 rgb = mix(haloCol, inked(col, dAll), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha * edgeFade);
}`,
});

/**
 * Twin rows of glowing sucker dots locked directly onto the exact same polar-folded arm spine as `octopusFan`.
 * Painted in c0 (accent) glowing sucker cups, c1 (core) bioglow centres, and c2 (secondary) outer cup rings.
 */
export const suckerDots = defineShape({
  name: 'sucker-dots',
  about: 'Twin rows of glowing sucker dots lining every uncoiling octopus arm (c0 accent, c1 core, c2 secondary rim).',
  params: {
    /** Number of arms (4..8). */
    arms: 8,
    /** Spiral coil twist matching octopusFan. */
    coil: 2.2,
    /** Radial reach matching octopusFan. */
    reach: 0.84,
    /** Arm thickness multiplier matching octopusFan. */
    width: 1,
    /** Tip curl matching octopusFan. */
    curl: 1,
    /** Travelling tip-to-mantle ripple radius matching octopusFan. */
    ripple: 0.5,
    /** Wave phase matching octopusFan. */
    phase: 0,
    /** Sucker dot size and brightness multiplier (0.3..2.0). */
    glowAmt: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float reach = clamp(p_reach, 0.0, 0.92);
  float vis = step(0.10, reach) * step(0.20, r) * step(r, reach - 0.03);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  float n = max(floor(p_arms + 0.5), 4.0);
  float sectorW = 6.2831853 / n;
  float rn = clamp(r / max(reach, 0.05), 0.0, 1.2);

  // Exact same spiral spine transform as octopusFan so every sucker sits cleanly on its arm.
  float twist = p_coil * rn * 1.35 + p_curl * 0.24 * sin(rn * 5.2 - p_phase) * rn * rn;
  float a = atan(uv.y, uv.x) - twist;
  float localA = (fract(a / sectorW + 0.5) - 0.5) * sectorW;
  float signedPerp = r * sin(clamp(localA, -1.5, 1.5));

  // Twin offset rows of glowing sucker cups spaced smoothly along the plump tentacle body.
  float baseW = (0.132 + 0.032 * (8.0 - n) * 0.25) * clamp(p_width, 0.55, 1.6);
  float armHW = mix(baseW, baseW * 0.34, pow(clamp(rn, 0.0, 1.0), 0.78));
  float rowOffset = armHW * 0.44;
  float dRow = abs(abs(signedPerp) - rowOffset);

  // Alternating radial cell phase between the two rows so cups stagger like real octopus suckers.
  float sideSign = step(0.0, signedPerp);
  float spacing = 0.132;
  float cellPos = (r / spacing) + sideSign * 0.5;
  float dAlong = abs(fract(cellPos) - 0.5) * spacing;

  float ripD = abs(rn - clamp(p_ripple, 0.0, 1.2));
  float ripBoost = exp(-ripD * ripD * 22.0);
  float rawCupR = clamp(armHW * (0.38 + 0.14 * min(p_glowAmt, 1.8)) * (1.0 + 0.32 * ripBoost), 0.026, 0.062);
  float cupR = rawCupR * mix(1.0, 0.76, softOn);
  float dCup = length(vec2(dRow, dAlong)) - cupR;
  float bodyA = fill(dCup) * vis;

  // Vivid c0 (accent) glowing cup body, c2 (secondary) outer cup rim, bright c1 (core) inner bioglow dot.
  float inner = fillw(dCup + cupR * 0.48, 0.16);
  vec3 col = mix(c2, c0, fillw(dCup + cupR * 0.12, 0.14));
  col = mix(col, c1, clamp(inner * (0.36 + 0.38 * ripBoost + 0.16 * min(p_glowAmt, 1.8)), 0.0, 0.86));

  float edgeFade = 1.0 - smoothstep(0.86, 0.99, r);
  float haloA = softOn * clamp(0.32 + 0.36 * p_glowAmt * (0.6 + 0.6 * ripBoost), 0.2, 0.88) * halo(max(dCup, 0.0), 0.052) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 rgb = mix(c0, inked(col, dCup), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha * edgeFade);
}`,
});

/**
 * Playful central octopus mantle dome where all arms converge, with two bright expressive eyes and a
 * breathing pulse when the tip-to-mantle release ripple arrives.
 */
export const octopusMantle = defineShape({
  name: 'octopus-mantle',
  about: 'A rounded central octopus mantle dome (c0 secondary, c1 primary crown, c2 bright eyes and breathing sheen).',
  params: {
    /** Breathing pulse 0..1 when the release ripple arrives at the mantle. */
    pulse: 0.5,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float softOn = smoothstep(0.15, 0.35, EDGE);
  float sc = 1.0 + 0.08 * clamp(p_pulse, 0.0, 1.0);
  vec2 p = uv / sc;

  // Plump slightly pear-shaped octopus head/mantle dome.
  vec2 mp = vec2(p.x * (1.0 - 0.10 * p.y), p.y * 0.94);
  float dHead = length(mp) - 0.66;
  float bodyA = fill(dHead);

  // Two cute wide-set bright eyes near the lower-front rim of the mantle.
  float dEyeL = length(p - vec2(-0.24, -0.18)) - 0.14;
  float dEyeR = length(p - vec2(0.24, -0.18)) - 0.14;
  float dEyes = min(dEyeL, dEyeR);
  float dPupilL = length(p - vec2(-0.24, -0.20)) - 0.055;
  float dPupilR = length(p - vec2(0.24, -0.20)) - 0.055;
  float dPupils = min(dPupilL, dPupilR);

  // Secondary mantle body (c0) with primary crown highlight (c1) and gentle dome sheen (c2).
  float crown = smoothstep(-0.25, 0.55, p.y - abs(p.x) * 0.35);
  vec3 col = mix(c0, c1, mix(step(0.52, crown), crown * 0.68, softOn));
  float sheen = exp(-length(p - vec2(-0.18, 0.24)) * 4.5);
  col = mix(col, c2, clamp(sheen * (0.45 + 0.35 * p_pulse), 0.0, 0.85));

  // Crisp luminous eyes (c2 core) with dark secondary pupils (c0).
  col = mix(col, c2, fillw(dEyes, 0.14));
  col = mix(col, c0, fillw(dPupils, 0.14));

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, length(uv));
  float haloA = softOn * (0.28 + 0.36 * p_pulse) * halo(max(dHead, 0.0), 0.24) * edgeFade;
  float alpha = max(bodyA, haloA);
  vec3 rgb = mix(c0, inked(col, dHead), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
