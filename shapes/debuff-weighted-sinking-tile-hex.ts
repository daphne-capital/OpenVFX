// Custom shapes for debuff.weighted-sinking-tile-hex: the recessed hexagonal floor socket, the 3D bevelled sinking
// hexagonal flagstone with racing hairline fracture splitting into three thinner forks, the central fracture light
// tick, and the expanding hexagonal dust ring.
// All geometry stays inside the quad borders so halos never clip, and flat themes draw crisp solid bands.
import { defineShape } from '../core/define.ts';

/**
 * Recessed hexagonal stone floor socket framing the sinking flagstone, showing inner sunken depth wall and
 * burden-curse seam glow around the edges of the neighbouring tiles.
 * Paint with color 'secondary' (outer stone curb), color2 'primary' (cursed seam glow), color3 'accent' (chiselled lip).
 */
export const sinkingHexSocket = defineShape({
  name: 'sinking-hex-socket',
  about: 'A recessed hexagonal floor socket framing a sinking flagstone with a bevelled stone curb.',
  params: { scale: 1, sink: 0.5, px: 0 },
  glsl: `float sdHex(vec2 p, float r) {
  vec2 q = abs(p);
  return max(q.x * 0.8660254 + q.y * 0.5, q.y) - r;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  if (abs(p.x) > 0.94 || abs(p.y) > 0.94) return vec4(c0, 0.0);

  float dOuter = sdHex(p, 0.80);
  float dWell = sdHex(p, 0.69);
  float outerMask = mix(fillw(dOuter, 0.24), step(dOuter, 0.0), hard);
  float wellMask = mix(fillw(dWell, 0.24), step(dWell, 0.0), hard);

  float edgeFade = (1.0 - smoothstep(0.80, 0.94, abs(p.x))) * (1.0 - smoothstep(0.80, 0.94, abs(p.y)));
  float haloAmt = (1.0 - cel) * halo(max(dOuter, 0.0), 0.12) * 0.42 * edgeFade;
  float a = clamp(max(outerMask, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  // Outer bevelled curb (c0) with bright top-left chisel highlight (c2) and deep sunken well wall (c0*0.30 + c1).
  float bevelLit = smoothstep(-0.6, 0.6, -p.x * 0.5 + p.y * 0.85);
  float seamRim = mix(fillw(abs(dWell) - 0.042, 0.26), step(abs(dWell), 0.042), hard);
  vec3 curbCol = mix(c0 * 0.72, mix(c0, c2, 0.58), mix(bevelLit, step(0.45, bevelLit), cel));
  vec3 wellCol = mix(c0 * 0.28, c1 * 0.50, clamp(0.26 + 0.48 * p_sink, 0.2, 0.78));

  vec3 col = mix(curbCol, wellCol, wellMask);
  col = mix(col, mix(c1, c2, 0.72), seamRim * clamp(0.58 + 0.40 * p_sink, 0.48, 0.96));
  if (uStyle.z > 0.0 && outerMask > 0.05) {
    col = inked(col, dOuter);
  }
  return vec4(col, a);
}`,
});

/**
 * 3D bevelled hexagonal stone flagstone sinking under heavy weight: a single jagged hairline fracture races from
 * the upper-left edge to the centre, then forks cleanly into three thinner hairline lines that stop short of the rim.
 * Paint with color 'secondary' (stone slab), color2 'primary' (burden rim & fracture underglow), color3 'accent' (bright hairline split).
 */
export const crackedHexFlagstone = defineShape({
  name: 'cracked-hex-flagstone',
  about: 'A bevelled hexagonal flagstone split by a racing hairline fracture that forks into three thinner lines.',
  params: { scale: 1, crack: 0.5, width: 1, flash: 1, px: 0 },
  glsl: `float sdHex(vec2 p, float r) {
  vec2 q = abs(p);
  return max(q.x * 0.8660254 + q.y * 0.5, q.y) - r;
}

float segD(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * h);
}

// Piece-wise jagged polyline distance progressing by fraction prog in [0, 1] from p0 -> p1 -> p2.
float crackPath(vec2 p, vec2 p0, vec2 p1, vec2 p2, float prog) {
  if (prog <= 0.005) return 9.0;
  float t1 = clamp(prog * 2.0, 0.0, 1.0);
  vec2 end1 = mix(p0, p1, t1);
  float d = segD(p, p0, end1);
  if (prog > 0.5) {
    float t2 = clamp((prog - 0.5) * 2.0, 0.0, 1.0);
    vec2 end2 = mix(p1, p2, t2);
    d = min(d, segD(p, p1, end2));
  }
  return d;
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  if (abs(p.x) > 0.92 || abs(p.y) > 0.92) return vec4(c0, 0.0);

  // 3D stone slab thickness: lower chiselled stone edge shifted down by 0.11 behind the bevelled top face.
  float dTop = sdHex(p - vec2(0.0, 0.04), 0.66);
  float dSide = sdHex(p - vec2(0.0, -0.06), 0.66);
  float dSlab = min(dTop, dSide);

  float maskSlab = mix(fillw(dSlab, 0.24), step(dSlab, 0.0), hard);
  float maskTop = mix(fillw(dTop, 0.24), step(dTop, 0.0), hard);
  float edgeFade = (1.0 - smoothstep(0.78, 0.92, abs(p.x))) * (1.0 - smoothstep(0.78, 0.92, abs(p.y)));
  float haloAmt = (1.0 - cel) * halo(max(dSlab, 0.0), 0.10) * 0.36 * edgeFade;
  float a = clamp(max(maskSlab, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  // Subtle carved inner hexagonal burden border recessed inside the top stone face.
  vec2 tp = p - vec2(0.0, 0.04);
  float dBorder = abs(sdHex(tp, 0.54)) - 0.022;
  float borderMask = mix(fillw(dBorder, 0.26), step(dBorder, 0.0), hard) * maskTop;

  // Stage 1 (p_crack 0..0.46): single hairline fracture races from upper-left hex edge (-0.54, +0.34) to centre (0, 0).
  float mainProg = clamp(p_crack / 0.46, 0.0, 1.0);
  // Stage 2 (p_crack 0.46..1.0): forks from centre into THREE thinner lines stopping short of the neighbouring tiles!
  float forkProg = clamp((p_crack - 0.46) / 0.54, 0.0, 1.0);

  float wMain = mix(0.028, 0.064, clamp((p_width - 0.5) / 1.35, 0.0, 1.0));
  if (hard > 0.5) wMain = max(wMain, PIXEL * 1.25);
  float wFork = wMain * 0.68;
  if (hard > 0.5) wFork = max(wFork, PIXEL * 1.15);

  float dMain = crackPath(tp, vec2(-0.56, 0.34), vec2(-0.26, 0.12), vec2(0.0, 0.0), mainProg);
  // Three thinner forked branches stopping cleanly inside r ≈ 0.54 (short of the 0.66 outer hex rim).
  float dF1 = crackPath(tp, vec2(0.0, 0.0), vec2(0.24, 0.10), vec2(0.46, 0.24), forkProg);
  float dF2 = crackPath(tp, vec2(0.0, 0.0), vec2(0.20, -0.18), vec2(0.42, -0.32), forkProg);
  float dF3 = crackPath(tp, vec2(0.0, 0.0), vec2(-0.14, -0.22), vec2(-0.28, -0.44), forkProg);

  float sdMainCrack = dMain - wMain * 0.5;
  float sdForkCrack = min(min(dF1, dF2), dF3) - wFork * 0.5;
  float sdCrack = min(sdMainCrack, sdForkCrack);

  float mainMask = mix(fillw(sdMainCrack, 0.28), step(sdMainCrack, 0.0), hard) * maskTop;
  float forkMask = mix(fillw(sdForkCrack, 0.28), step(sdForkCrack, 0.0), hard) * maskTop;
  float crackMask = max(mainMask, forkMask);
  // Subtle dark stone bevel edge hugging each fracture line so the glowing hairline pops dramatically on every theme.
  float bevelMask = mix(fillw(sdCrack - 0.024, 0.28), step(sdCrack, 0.024), hard) * (1.0 - crackMask) * maskTop;
  float seamGlow = (1.0 - cel) * halo(max(sdCrack, 0.0), 0.10) * 0.72 * maskTop;

  // Stone top face shaded cleanly in c0 with primary c1 carved burden border & rim highlight.
  float stoneGrad = smoothstep(-0.6, 0.6, -tp.x * 0.45 + tp.y * 0.85);
  vec3 sideCol = c0 * 0.52;
  vec3 topCol = mix(c0 * 0.76, mix(c0, c1, 0.36), mix(stoneGrad, step(0.48, stoneGrad), cel));
  topCol = mix(topCol, c1, borderMask * 0.82);
  topCol = mix(topCol, c0 * 0.42, bevelMask * 0.75);

  // Glowing cursed fracture seams: outer underglow in primary c1, crisp glowing fracture core in pure accent c2!
  float fl = clamp(p_flash, 0.3, 1.85);
  topCol = mix(topCol, c1, clamp(seamGlow * 0.85 * fl, 0.0, 0.85));
  topCol = mix(topCol, c2, clamp(crackMask * clamp(0.75 + 0.22 * fl, 0.72, 0.98), 0.0, 0.98));

  vec3 col = mix(sideCol, topCol, maskTop);
  if (uStyle.z > 0.0 && maskSlab > 0.05) {
    col = inked(col, dSlab);
    if (maskTop > 0.5 && abs(dTop) < 0.032) col = inked(col, dTop);
  }
  return vec4(col, a);
}`,
});

/**
 * Compact crisp three-way fracture tick of light flaring right where the main hairline hits centre and forks into three.
 * Paint with color 'accent' (hot tick core), color2 'primary' (inner stress ring), color3 'secondary' (outer sheen).
 */
export const fractureTickFlash = defineShape({
  name: 'fracture-tick-flash',
  about: 'A sharp three-way stress tick of light popping where a stone fracture forks at the hex centre.',
  params: { pulse: 1, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float pu = clamp(p_pulse, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (pu <= (cel > 0.5 ? 0.18 : 0.04)) return vec4(c0, 0.0);

  float r = length(uv);
  if (r > 0.92) return vec4(c0, 0.0);

  // 6-ray hexagonal stress tick matching the hex geometry.
  float ang = atan(uv.y, uv.x);
  float ray = abs(cos(ang * 3.0));
  float rayLen = (0.28 + 0.52 * pu) * mix(0.42, 1.0, pow(ray, 5.0));
  float dStar = r - rayLen;
  float ringR = mix(0.72, 0.24, pu);
  float ringW = hard > 0.5 ? max(0.065, PIXEL * 1.15) : 0.065;
  float dRing = abs(r - ringR) - ringW * 0.5;

  float mStar = mix(fillw(dStar, 0.28), step(dStar, 0.0), hard);
  float mRing = mix(fillw(dRing, 0.28), step(dRing, 0.0), hard) * step(0.32, pu);
  float mask = max(mStar, mRing);

  float edgeFade = 1.0 - smoothstep(0.74, 0.92, r);
  float haloAmt = (1.0 - cel) * halo(max(dStar, 0.0), 0.18) * 0.65 * pu * edgeFade;
  float a = clamp(max(mask, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  vec3 col = mix(c2, c1, clamp(mRing + haloAmt, 0.0, 1.0));
  col = mix(col, c0, clamp(mStar * 0.92 + (1.0 - smoothstep(0.0, 0.32, r)) * 0.35, 0.0, 1.0));
  return vec4(col, a);
}`,
});

/**
 * Hexagonal dust & pressure ring kicked outward around the sinking flagstone edge as the heavy weight presses down.
 * Paint with color 'primary', color2 'accent', color3 'secondary'.
 */
export const hexFootfallDustRing = defineShape({
  name: 'hex-footfall-dust-ring',
  about: 'An expanding hexagonal ring of dust and shock pressure pushed outward from a sinking flagstone.',
  params: { radius: 0.5, width: 0.1, px: 0 },
  glsl: `float sdHex(vec2 p, float r) {
  vec2 q = abs(p);
  return max(q.x * 0.8660254 + q.y * 0.5, q.y) - r;
}

vec4 shape(vec2 uv) {
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float minW = cel > 0.5 ? 0.032 : 0.005;
  float rawW = p_width >= minW ? p_width : 0.0;
  if (rawW <= 0.0) return vec4(c0, 0.0);
  float w = hard > 0.5 ? max(rawW, PIXEL * 1.25) : rawW;

  float r = length(uv);
  if (r > 0.94) return vec4(c0, 0.0);

  float rad = clamp(p_radius, 0.14, 0.82);
  float dHex = abs(sdHex(uv, rad)) - w * 0.5;
  float mask = mix(fillw(dHex, 0.28), step(dHex, 0.0), hard);
  float edgeFade = 1.0 - smoothstep(0.76, 0.94, r);
  float haloAmt = (1.0 - cel) * halo(max(dHex, 0.0), 0.12) * 0.48 * edgeFade;

  float a = clamp(max(mask, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  float leadEdge = smoothstep(rad - w * 0.4, rad + w * 0.4, max(abs(uv.x) * 0.8660254 + abs(uv.y) * 0.5, abs(uv.y)));
  vec3 col = mix(c2, c0, clamp(mask + haloAmt, 0.0, 1.0));
  col = mix(col, c1, clamp(leadEdge * mask * 0.78, 0.0, 0.90));
  return vec4(col, a);
}`,
});
