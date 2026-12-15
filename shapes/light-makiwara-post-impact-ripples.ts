// Shapes for light.makiwara-post-impact-ripples: stone footing with floor light pool,
// tapered hardwood striking post with cathedral grain and post-pass darkening, braided rope wrap,
// rising grain-ring sheen, and low floor hall lamp.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float sdBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// Signed distance to a vertically tapered hardwood post centred at x = 0, y in [yBot, yTop].
float sdPost(vec2 p, float yBot, float yTop, float wBot, float wTop) {
  float t = clamp((p.y - yBot) / max(yTop - yBot, 1e-4), 0.0, 1.0);
  float hw = mix(wBot, wTop, t);
  float midY = 0.5 * (yBot + yTop);
  float hh = 0.5 * (yTop - yBot);
  return sdRoundBox(p - vec2(0.0, midY), vec2(hw, hh), hw * 0.14);
}
// Organic arched cathedral hardwood growth-ring field along the post face (0..1 ridges).
float woodRings(vec2 p, float yBot, float yTop, float hw, float seed) {
  float yn = (p.y - yBot) / max(yTop - yBot, 1e-4);
  float xn = p.x / max(hw, 1e-4);
  // Off-centre cathedral heartwood knot so curved annual growth rings sweep organically across the plank.
  float kx = (seed - 0.5) * 0.35;
  float ky = 0.28 + seed * 0.22;
  float warp = (vnoise(vec2(xn * 1.8 + seed * 7.0, yn * 3.4 + seed * 4.0)) - 0.5) * 0.28;
  float arch = length(vec2((xn - kx) * 0.95, (yn - ky) * 0.58)) + warp;
  float rings = 0.5 + 0.5 * sin(arch * 19.0 + yn * 2.5);
  // Subtle secondary grain fibre ripple along the wood.
  float fibre = 0.5 + 0.5 * sin((xn + warp * 0.6) * 14.0 + yn * 6.0);
  return mix(rings, fibre, 0.18);
}
`;

/** Flat stone footing block and warm floor light pool around the base of the striking post. */
export const makiwaraFooting = defineShape({
  name: 'makiwara-footing',
  about: 'A bevelled stone footing block with a warm low-lamp floor pool under a hardwood striking post.',
  params: { lampTint: 0.45, pulse: 0.5, flat: 0 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  // Elliptical warm light pool spilled onto the dojo boards from the low lamp on the right.
  vec2 poolP = (uv - vec2(0.14, 0.02)) * vec2(1.0, 1.25);
  float poolR = length(poolP);
  float edgeSafe = 1.0 - smoothstep(0.76, 0.96, max(abs(uv.x), abs(uv.y)));

  // Bevelled rectangular stone plinth centred under the post.
  float dStone = sdRoundBox(uv - vec2(-0.06, 0.0), vec2(0.44, 0.36), 0.08);
  float dBevel = sdRoundBox(uv - vec2(-0.06, 0.03), vec2(0.35, 0.27), 0.06);
  // Recessed wooden mortise collar where the post enters the stone.
  float dSocket = sdRoundBox(uv - vec2(-0.06, 0.04), vec2(0.20, 0.12), 0.03);

  float grain = vnoise(vec2(uv.x * 7.0 + PLAY * 13.0, uv.y * 7.0)) * 0.14 - 0.07;
  float lampFall = clamp(1.0 - length(uv - vec2(0.56, 0.05)) * 0.95, 0.0, 1.0);
  vec3 lampGlow = mix(c2, c1, clamp(p_lampTint, 0.0, 1.0));

  float aStone = fillw(dStone, 0.22);
  float aBevel = fillw(dBevel, 0.22);
  float aSocket = fillw(dSocket, 0.18);

  vec3 stoneCol = mix(c0 * 0.72, c0, aBevel * 0.85 + 0.15 + grain);
  stoneCol = mix(stoneCol, lampGlow, lampFall * 0.55);
  stoneCol = mix(stoneCol, c0 * 0.55, aSocket * 0.7);
  stoneCol = inked(stoneCol, dStone * 1.4);

  if (p_flat > 0.5 || EDGE <= 0.2) {
    // Crisp stepped cel-shaded light pool on the floor around the stone footing (no ink border on light).
    float dPool = poolR - (0.70 + 0.08 * p_lampTint + 0.03 * sin(p_pulse * 6.2831853));
    float dPoolIn = poolR - 0.44;
    float aPool = fillw(dPool, 0.24) * step(0.14, edgeSafe);
    float aPoolIn = fillw(dPoolIn, 0.24) * aPool;
    vec3 poolCol = mix(c1 * 0.85, lampGlow, clamp(aPoolIn * 0.7 + 0.25, 0.0, 1.0));
    float cover = max(aPool, aStone);
    vec3 col = mix(poolCol, stoneCol, aStone);
    return vec4(col, cover);
  }

  float poolA = halo(max(poolR - 0.16, 0.0), 0.68 + 0.12 * p_lampTint) * (0.60 + 0.08 * sin(p_pulse * 6.2831853)) * edgeSafe;
  vec3 poolCol = mix(c1, lampGlow, smoothstep(0.15, 0.8, poolA));
  float cover = max(poolA, aStone);
  vec3 col = mix(poolCol, stoneCol, clamp(aStone / max(cover, 1e-4), 0.0, 1.0));
  return vec4(col, cover);
}`,
});

/** Tapered vertical hardwood striking post with cathedral wood grain and post-pass darkening wake. */
export const makiwaraPost = defineShape({
  name: 'makiwara-post',
  about: 'A tapered hardwood striking post whose grain rings brighten on a rising light pass and darken in its wake.',
  params: {
    cx: 0, cy: 0, qw: 1.0, qh: 1.8,
    yBot: -1.2, yTop: 1.3, wBot: 0.42, wTop: 0.32,
    grainDepth: 0.9, waveY: 0.0, sheenW: 0.34,
    darkenTrail: 0.65, lampTint: 0.45,
  },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(p_cx, p_cy) + uv * vec2(p_qw, p_qh);
  float dPost = sdPost(p, p_yBot, p_yTop, p_wBot, p_wTop);
  float dUv = dPost / max(p_qh, 0.2);
  float a = fillw(dUv, 0.16);

  float yn = clamp((p.y - p_yBot) / max(p_yTop - p_yBot, 1e-4), 0.0, 1.0);
  float hw = mix(p_wBot, p_wTop, yn);
  float xn = clamp(p.x / max(hw, 1e-4), -1.0, 1.0);

  // Organic arched cathedral hardwood growth rings along the post face.
  float rings = woodRings(p, p_yBot, p_yTop, hw, PLAY);
  float grainContrast = clamp(p_grainDepth * 0.58, 0.14, 0.96);
  float ringBand = smoothstep(0.5 - 0.34 * (1.0 - 0.32 * grainContrast), 0.5 + 0.34 * (1.0 - 0.32 * grainContrast), rings);

  // Low-lamp illumination from lower-right: stronger near the base and right bevel edge.
  float lampSide = smoothstep(-0.85, 0.95, xn) * 0.55 + (1.0 - yn) * 0.45;
  float edgeRim = smoothstep(0.58, 0.95, xn);

  // Post-pass darkening wake: immediately behind (below) the rising sheen front p_waveY (in 0..1),
  // the wood settles noticeably darker, then recovers gradually before the next shimmer rises from the base.
  float behind = fract(p_waveY - yn + 1.0);
  float wake = smoothstep(0.02, 0.14, behind) * (1.0 - smoothstep(0.18, 0.88, behind));
  float darkMul = 1.0 - p_darkenTrail * 0.46 * wake;

  // Warmth/highlight shift driven by lampTint (all theme roles: c0 primary, c1 secondary, c2 accent).
  vec3 paleWood = mix(c0, c2, 0.36 * (1.0 - p_lampTint) + edgeRim * 0.38);
  vec3 deepGrain = mix(c1, c0 * 0.68, 0.24 * p_lampTint);
  vec3 woodCol = mix(deepGrain, paleWood, mix(0.5, ringBand, grainContrast));
  woodCol *= (0.76 + 0.28 * lampSide) * darkMul;

  // Chamfered top end-grain cap.
  float topBevel = smoothstep(0.92, 0.99, yn);
  woodCol = mix(woodCol, mix(c0, c2, 0.5), topBevel * 0.45);

  woodCol = inked(woodCol, dUv * 1.9);
  return vec4(woodCol, a);
}`,
});

/** Tightly wound braided hemp rope and straw striking pad around the upper post section. */
export const makiwaraRopeWrap = defineShape({
  name: 'makiwara-rope-wrap',
  about: 'Braided hemp rope coils bound around the padded striking head of a makiwara post.',
  params: {
    cx: 0, cy: 0, qw: 1.0, qh: 1.8,
    y0: 0.35, y1: 1.15, halfW: 0.40,
    coils: 6, waveY: 0.0, yBot: -1.2, yTop: 1.3,
    lampTint: 0.45,
  },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(p_cx, p_cy) + uv * vec2(p_qw, p_qh);
  float midY = 0.5 * (p_y0 + p_y1);
  float hh = 0.5 * (p_y1 - p_y0);

  // Slightly bulged cushion profile with rope coil ridges along the sides.
  float v = clamp((p.y - p_y0) / max(p_y1 - p_y0, 1e-4), 0.0, 1.0);
  float bulge = 1.0 + 0.08 * sin(v * 3.14159);
  float coilPhase = v * p_coils + (p.x / max(p_halfW, 1e-4)) * 0.16;
  float coilWave = sin(coilPhase * 6.2831853);
  float ridge = 0.045 * p_halfW * coilWave;

  float dPad = sdRoundBox(p - vec2(0.0, midY), vec2(p_halfW * bulge + ridge, hh), p_halfW * 0.16);
  float dUv = dPad / max(p_qh, 0.2);
  float a = fillw(dUv, 0.18);

  // Diagonal braided fibre texture inside each rope turn.
  float xn = clamp(p.x / max(p_halfW, 1e-4), -1.0, 1.0);
  float groove = smoothstep(-0.85, 0.65, coilWave);
  float braid = 0.5 + 0.5 * sin(p.x * 32.0 + coilPhase * 8.0);
  float rightLit = smoothstep(-0.75, 0.9, xn);

  // Catch the rising sheen highlight when the shimmer wave reaches the upper rope coils.
  float yn = clamp((p.y - p_yBot) / max(p_yTop - p_yBot, 1e-4), 0.0, 1.0);
  float distW = abs(fract(yn - p_waveY + 0.5) - 0.5);
  float sheenHit = exp(-distW * distW / 0.018);

  vec3 ropeShadow = mix(c2, c1, 0.35);
  vec3 ropeMain = mix(c0, c1, p_lampTint * 0.32);
  vec3 col = mix(ropeShadow * 0.72, ropeMain, groove * (0.72 + 0.28 * braid));
  col = mix(col, c0 * 1.12, rightLit * 0.32 + sheenHit * 0.58);
  col = inked(col, dUv * 1.9);
  return vec4(col, a);
}`,
});

/** Rising grain-ring shimmer wave & curved specular wood-ring arcs travelling up the hardwood post. */
export const makiwaraGrainSheen = defineShape({
  name: 'makiwara-grain-sheen',
  about: 'A slow sheen travelling upward along the wood rings of a striking post, leaving subtle ripple highlights.',
  params: {
    cx: 0, cy: 0, qw: 1.0, qh: 1.8,
    yBot: -1.2, yTop: 1.3, wBot: 0.42, wTop: 0.32,
    grainDepth: 0.9, waveY: 0.0, sheenW: 0.34,
    lampTint: 0.45, flat: 0,
  },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 p = vec2(p_cx, p_cy) + uv * vec2(p_qw, p_qh);
  float dPost = sdPost(p, p_yBot, p_yTop, p_wBot * 1.03, p_wTop * 1.03);
  float yn = clamp((p.y - p_yBot) / max(p_yTop - p_yBot, 1e-4), 0.0, 1.0);
  float hw = mix(p_wBot, p_wTop, yn);
  float xn = p.x / max(hw, 1e-4);

  // Curved cathedral ring sheen wave climbing from base (0) to top (1).
  float rings = woodRings(p, p_yBot, p_yTop, hw, PLAY);
  float wavePos = p_waveY;
  // Arched ripple front higher near the centre and lamp-facing right bevel.
  float curveShift = 0.055 * xn - 0.045 * xn * xn;
  float dy = yn - (wavePos + curveShift);
  float bandHalf = max(p_sheenW * 0.50, 0.07);
  float band = clamp(1.0 - abs(dy) / bandHalf, 0.0, 1.0);
  band = band * band * (3.0 - 2.0 * band);

  // Secondary subtle trailing echo arc just behind the main shimmer crest for ripple-ring readability.
  float dy2 = dy + bandHalf * 0.62;
  float echo = clamp(1.0 - abs(dy2) / (bandHalf * 0.42), 0.0, 1.0);
  echo = echo * echo * 0.52;

  float ringCatch = smoothstep(0.24, 0.86, rings) * (0.45 + 0.55 * clamp(p_grainDepth, 0.2, 1.8) * 0.55);
  float coreRidge = exp(-dy * dy / max(bandHalf * bandHalf * 0.14, 1e-4));

  float inPost = fillw(dPost / max(p_qh, 0.2), 0.14);

  // Crisp 4-point specular wood glint riding the bright crest of the shimmer on the lamp-facing face.
  vec2 gp = vec2(hw * 0.36, mix(p_yBot, p_yTop, clamp(wavePos, 0.05, 0.95)));
  vec2 gq = abs(p - gp);
  float gSz = hw * (0.48 + 0.24 * p_sheenW);
  float minPx = PIXEL * p_qh * 0.85;
  float armX = max(gq.x - gSz * 1.15, gq.y - max(minPx, gSz * 0.18 * (1.0 - clamp(gq.x / max(gSz * 1.15, 0.01), 0.0, 0.88))));
  float armY = max(gq.y - gSz * 1.00, gq.x - max(minPx, gSz * 0.18 * (1.0 - clamp(gq.y / max(gSz * 1.00, 0.01), 0.0, 0.88))));
  float dStar = min(armX, armY);
  float aStar = fillw(dStar / max(p_qh, 0.2), 0.14);
  float starHalo = EDGE * 0.58 * halo(max(length(p - gp) - gSz * 0.1, 0.0), gSz * 1.35);

  vec3 sheenBase = mix(c0, c2, clamp(p_lampTint * 0.62, 0.0, 1.0));
  vec3 col = mix(sheenBase, c1, clamp(coreRidge * 0.82 + aStar * 0.90, 0.0, 1.0));

  float edgeSafe = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));

  if (p_flat > 0.5 || EDGE <= 0.2) {
    // Crisp graphic shimmer bands tracing the arched wood rings + solid 4-point star glint.
    float stripe = step(0.28, max(band, echo) * (0.58 + 0.65 * ringCatch)) * inPost;
    float flatA = max(stripe, step(0.34, aStar)) * step(0.1, edgeSafe);
    return vec4(col, flatA);
  }

  float bodyA = clamp(max(band, echo) * (0.56 + 0.62 * ringCatch) * inPost, 0.0, 1.0);
  float cover = clamp(max(bodyA * 0.95, max(aStar, starHalo)) * edgeSafe, 0.0, 1.0);
  return vec4(col, cover);
}`,
});

/** Low wooden-framed floor hall lamp resting beside the base of the striking post, casting warm upward light. */
export const makiwaraLowLamp = defineShape({
  name: 'makiwara-low-lamp',
  about: 'A low dojo floor lantern with wooden frame, glowing paper shade, inner flame and subtle upward light fan.',
  params: { lampTint: 0.45, flicker: 0.5, flat: 0 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  float fl = 0.92 + 0.08 * sin(p_flicker * 6.2831853);
  float edgeSafe = 1.0 - smoothstep(0.76, 0.97, max(abs(uv.x), abs(uv.y)));

  // Low floor lamp seated around (0.18, -0.20) in local quad so its upward beam fans up-left behind the post.
  vec2 lp = uv - vec2(0.18, -0.20);

  // Wooden base stand, corner posts, top rim cap and shoji-style top lattice bar.
  float dBase = sdRoundBox(lp - vec2(0.0, -0.30), vec2(0.29, 0.065), 0.02);
  float dTop = sdRoundBox(lp - vec2(0.0, 0.26), vec2(0.27, 0.055), 0.02);
  float dHandle = sdRoundBox(lp - vec2(0.0, 0.35), vec2(0.14, 0.025), 0.01);
  float dPostL = sdBox(lp - vec2(-0.23, -0.02), vec2(0.042, 0.28));
  float dPostR = sdBox(lp - vec2(0.23, -0.02), vec2(0.042, 0.28));
  float dFrame = min(min(dBase, min(dTop, dHandle)), min(dPostL, dPostR));

  // Glowing washi paper shade and warm inner flame.
  float dPaper = sdRoundBox(lp - vec2(0.0, -0.02), vec2(0.21, 0.25), 0.03);
  vec2 fp = (lp - vec2(0.0, -0.04)) * vec2(1.42, 1.0);
  float dFlame = length(fp) - 0.145 * fl;

  float aFrame = fillw(dFrame, 0.22);
  float aPaper = fillw(dPaper, 0.24);
  float aFlame = fillw(dFlame, 0.20);
  float aLamp = max(aFrame, aPaper);

  // Upward-left warm light beam aimed from the low lamp across the base and lower shaft of the post.
  vec2 toP = lp - vec2(-0.04, 0.06);
  float dist = length(toP);
  vec2 aim = normalize(vec2(-0.78, 0.62));
  vec2 dir = toP / max(dist, 1e-4);
  float ang = acos(clamp(dot(dir, aim), -1.0, 1.0));
  float beamCone = 0.42 + 0.18 * p_lampTint;
  float beamLen = 0.88 + 0.12 * p_lampTint;

  vec3 shadeTint = mix(c2, c0, clamp(0.22 + 0.78 * p_lampTint, 0.0, 1.0));
  vec3 paperCol = mix(shadeTint, c1, clamp(aFlame * 0.92 + (1.0 - clamp(length(lp) / 0.30, 0.0, 1.0)) * 0.32, 0.0, 1.0));
  vec3 lampCol = mix(paperCol, c2, step(dFrame, dPaper + 0.008));
  lampCol = inked(lampCol, min(dFrame, dPaper) * 1.55);

  if (p_flat > 0.5 || EDGE <= 0.2) {
    // Clean tapered cel-shaded upward light fan drawn BEHIND the post so it frames the wood without covering its grain.
    float dBeam = max(ang - beamCone * (1.0 - 0.38 * clamp(dist / beamLen, 0.0, 1.0)), dist - beamLen);
    float aBeam = fillw(dBeam, 0.25) * step(0.16, edgeSafe);
    float cover = max(aLamp, aBeam);
    vec3 col = mix(shadeTint, lampCol, aLamp);
    return vec4(col, cover);
  }

  float angFall = 1.0 - smoothstep(beamCone * 0.28, beamCone * 1.15, ang);
  float radFall = pow(clamp(1.0 - dist / beamLen, 0.0, 1.0), 1.3);
  float lanternHalo = halo(max(dPaper, 0.0), 0.46) * 0.58;
  float beamA = clamp((angFall * radFall * 0.68 + lanternHalo) * edgeSafe, 0.0, 1.0);
  float cover = max(aLamp, beamA);
  vec3 col = mix(shadeTint, lampCol, clamp(aLamp / max(cover, 1e-4), 0.0, 1.0));
  return vec4(col, cover);
}`,
});
