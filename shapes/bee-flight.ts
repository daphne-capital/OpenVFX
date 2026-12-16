// Shapes for nature.bee-flight: stylized striped bee body, fluttering twin wings, and curved trail dashes.
import { defineShape } from '../core/define.ts';

/** Stylized flying bee body: plump striped abdomen, rounded head, antennae, eye glint and tiny stinger. */
export const beeBody = defineShape({
  name: 'bee-body',
  about: 'A stylized plump bee body with bold curved stripes, distinct head, antennae and stinger. c0 is the main body, c1 stripes and head, c2 highlight and eye.',
  params: { facing: 1, squash: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float sx = p_facing < 0.0 ? -1.0 : 1.0;
  vec2 q = vec2(uv.x * sx / max(p_squash, 0.55), uv.y);

  // Plump oval abdomen + thorax centered slightly left of origin.
  vec2 ab = (q - vec2(-0.10, -0.06)) / vec2(0.54, 0.40);
  float dBody = (length(ab) - 1.0) * 0.42;

  // Distinct rounded head at the front (+x) with slight neck pinch.
  float dHead = length(q - vec2(0.47, 0.05)) - 0.25;

  // Smooth union of abdomen and head.
  float kU = 0.055;
  float hU = clamp(0.5 + 0.5 * (dHead - dBody) / kU, 0.0, 1.0);
  float dTorso = mix(dHead, dBody, hU) - kU * hU * (1.0 - hU);

  // Small crisp tapered stinger at the rear (-x).
  vec2 sp = q - vec2(-0.56, -0.08);
  vec2 sb = vec2(-0.26, -0.06);
  float sh = clamp(dot(sp, sb) / dot(sb, sb), 0.0, 1.0);
  float dSting = length(sp - sb * sh) - mix(0.085, 0.018, sh);

  float dHull = min(dTorso, dSting);

  // Two bold arched antennae extending forward and upward from the head.
  float antW = max(0.044, PIXEL * 0.65);
  vec2 a1p = q - vec2(0.50, 0.25);
  vec2 a1b = vec2(0.24, 0.30);
  float a1h = clamp(dot(a1p, a1b) / dot(a1b, a1b), 0.0, 1.0);
  float dAnt1 = length(a1p - a1b * a1h - vec2(0.0, 0.07 * sin(a1h * 3.14159))) - antW;
  float dTip1 = length(q - vec2(0.75, 0.56)) - max(0.072, PIXEL * 0.85);

  vec2 a2p = q - vec2(0.59, 0.19);
  vec2 a2b = vec2(0.24, 0.17);
  float a2h = clamp(dot(a2p, a2b) / dot(a2b, a2b), 0.0, 1.0);
  float dAnt2 = length(a2p - a2b * a2h - vec2(0.0, 0.045 * sin(a2h * 3.14159))) - antW;
  float dTip2 = length(q - vec2(0.84, 0.37)) - max(0.064, PIXEL * 0.8);

  float dAnt = min(min(dAnt1, dTip1), min(dAnt2, dTip2));

  // Bold, unmistakable curved bee stripes wrapping across the plump abdomen.
  float sw = max(0.024, PIXEL * 0.45);
  float curveX = q.x - q.y * q.y * 0.42;
  float st1 = 1.0 - smoothstep(0.095, 0.095 + sw, abs(curveX + 0.38));
  float st2 = 1.0 - smoothstep(0.105, 0.105 + sw, abs(curveX + 0.02));
  float stTail = 1.0 - smoothstep(-0.58, -0.58 + sw, curveX);
  float headMask = smoothstep(0.30 - sw, 0.30 + sw, q.x);
  float darkBand = clamp(max(max(st1, st2), max(stTail, headMask)), 0.0, 1.0);

  // Fuzzy thorax collar and glossy upper-abdomen highlight in c2.
  float collar = (1.0 - smoothstep(0.075, 0.075 + sw, abs(curveX - 0.22))) * (1.0 - headMask);
  float gloss = smoothstep(0.08, 0.28, q.y) * (1.0 - smoothstep(0.28, 0.42, abs(q.x + 0.08))) * (1.0 - darkBand * 0.65);

  vec3 col = mix(c0, c1, darkBand);
  col = mix(col, c2, clamp(collar * 0.82 + gloss * 0.65, 0.0, 0.88));

  // Crisp bright eye on the head in c2.
  float dEye = length(q - vec2(0.55, 0.10)) - max(0.085, PIXEL * 0.9);
  float eyeMask = fillw(dEye, 0.2);
  col = mix(col, c2, eyeMask);

  float aHull = fill(dHull);
  float aAnt = fillw(dAnt, 0.18);
  float aGlow = EDGE * 0.42 * halo(max(dHull, 0.0), 0.18);

  vec3 hullRgb = inked(col, dHull);
  vec3 antRgb = mix(c1, c2, 0.22);

  float aSolid = max(aHull, aAnt);
  vec3 solidRgb = mix(antRgb, hullRgb, aHull / max(aSolid, 1e-4));
  vec3 glowRgb = mix(c0, c2, 0.42);
  float a = max(aSolid, aGlow);
  vec3 finalRgb = mix(glowRgb, solidRgb, aSolid / max(a, 1e-4));
  return vec4(finalRgb, a);
}`,
});

/** Twin rapidly fluttering bee wings rising prominently above the thorax. */
export const beeWings = defineShape({
  name: 'bee-wings',
  about: 'Twin teardrop insect wings that flutter up and back above the thorax. c0 is the main wing tint, c1 veins and rim, c2 bright root sheen.',
  params: { facing: 1, flap: 0.5, squash: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float sx = p_facing < 0.0 ? -1.0 : 1.0;
  vec2 q = vec2(uv.x * sx / max(p_squash, 0.55), uv.y);

  // Wing beat angles: generous teardrop forewing and trailing hindwing.
  float lift = clamp(p_flap, 0.0, 1.0);
  float ang1 = mix(-0.28, 0.34, lift);
  float ang2 = mix(0.28, 0.86, lift);
  float stretch = mix(0.82, 1.08, lift);

  vec2 root1 = vec2(0.06, -0.48);
  vec2 w1 = rot2(ang1) * (q - root1);
  w1.y /= stretch;
  float tip1 = mix(0.62, 1.16, clamp(w1.y / 0.86, 0.0, 1.0));
  float dW1 = (length(vec2(w1.x / (0.34 * tip1), (w1.y - 0.47) / 0.49)) - 1.0) * 0.34;

  vec2 root2 = vec2(-0.10, -0.48);
  vec2 w2 = rot2(ang2) * (q - root2);
  w2.y /= mix(0.78, 1.0, lift);
  float tip2 = mix(0.60, 1.12, clamp(w2.y / 0.76, 0.0, 1.0));
  float dW2 = (length(vec2(w2.x / (0.28 * tip2), (w2.y - 0.41) / 0.43)) - 1.0) * 0.30;

  float dAll = min(dW1, dW2);

  // Wing shading: bright sheen (c2), luminous wing blade (c0), crisp vein & rim (c1).
  float vein1 = 1.0 - smoothstep(0.025, 0.065, abs(w1.x)) * smoothstep(0.05, 0.76, w1.y);
  float vein2 = 1.0 - smoothstep(0.025, 0.065, abs(w2.x)) * smoothstep(0.05, 0.66, w2.y);
  float isFront = step(dW1, dW2);
  float vein = mix(vein2, vein1, isFront) * 0.5;
  float rootSheen = 1.0 - smoothstep(0.0, 0.52, length(q - root1));
  float rim = 1.0 - smoothstep(0.0, 0.085, abs(dAll));

  vec3 col = mix(c0, c2, clamp(rootSheen * 0.62 + isFront * 0.18, 0.0, 0.84));
  col = mix(col, c1, clamp(vein * 0.55 + rim * 0.48 + (1.0 - isFront) * 0.24, 0.0, 0.85));

  float aFill = fill(dAll);
  // Keep wings opaque in flat themes to avoid grey ghosts/checkerboards; luminous sheen in soft themes.
  float aBody = EDGE > 0.2 ? aFill * 0.88 : aFill;
  float aGlow = EDGE * 0.52 * halo(max(dAll, 0.0), 0.22);
  float a = max(aBody, aGlow);
  vec3 rgb = mix(mix(c0, c2, 0.5), inked(col, dAll), aBody / max(a, 1e-4));
  return vec4(rgb, a);
}`,
});

/** Streamlined tapered dash capsule for the bee's curved fading trail. */
export const trailDash = defineShape({
  name: 'trail-dash',
  about: 'A tapered aerodynamic dash segment along a flight curve. c0 is the front end, c1 the tail end, c2 the bright centre.',
  params: { len: 0.78, thick: 0.34 },
  thin: 'thick',
  glsl: `vec4 shape(vec2 uv) {
  // Keep geometry plus soft neon halo comfortably inside the [-1, 1] quad so edges never clip.
  float halfL = clamp(p_len * 0.34, 0.04, 0.40);
  float px = clamp(uv.x, -halfL, halfL);
  float along = clamp((px + halfL) / max(2.0 * halfL, 1e-4), 0.0, 1.0);
  float r = max(p_thick * mix(0.44, 0.68, along), PIXEL * 0.55);
  float d = length(uv - vec2(px, 0.0)) - r;

  float core = 1.0 - smoothstep(0.0, max(r * 0.85, 0.02), length(vec2((uv.x - halfL * 0.15) * 0.65, uv.y)));
  vec3 col = mix(c1, c0, along);
  col = mix(col, c2, core * 0.48);

  float aFill = fill(d);
  float aGlow = EDGE * 0.46 * halo(max(d, 0.0), r * 0.65 + 0.03);
  float a = max(aFill, aGlow);
  vec3 rgb = mix(c0, inked(col, d), aFill / max(a, 1e-4));
  return vec4(rgb, a);
}`,
});
