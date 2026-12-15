// Shapes for debuff.sour-milk-curdle-hex: a brindled stoneware milk jug whose open creamy surface
// ripples and curdles into a slow eddy under a mischievous kitchen hex rune halo.
import { defineShape } from '../core/define.ts';

/**
 * A 3/4-angled brindled stoneware milk jug with side ear-handle, pouring spout, creeping sour-hex tint,
 * and an open elliptical milk surface rippling into wavering stripes and a swirling curd eddy.
 * c0 = secondary brindled stoneware clay & stripes, c1 = primary creeping sour-hex glaze & curdle eddy,
 * c2 = accent glowing rim hex band, ripple crests & fresh milk cream highlight.
 */
export const brindleJug = defineShape({
  name: 'brindle-jug',
  about: 'A brindled stoneware milk jug with open rippling milk eddy: c0 stoneware, c1 sour hex tint & eddy, c2 rim & cream crests.',
  params: {
    ripples: 3,
    tint: 1,
    wobble: 1,
    twist: 1,
    calm: 0,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float ripN = clamp(floor(p_ripples + 0.5), 1.0, 5.0);
  float wobSpd = clamp(p_wobble, 0.3, 2.2);
  float tintAmt = clamp(p_tint, 0.15, 1.8);
  float twistAmt = clamp(p_twist, 0.2, 2.2);
  float mot = 1.0 - clamp(p_calm, 0.0, 1.0) * 0.78;

  // Playful damped stoneware wobble when the hex strikes the rim.
  float wobAmp = 0.055 * exp(-U * 2.4) * sin(U * 14.0 * wobSpd) * mot;
  float cs = cos(wobAmp);
  float sn = sin(wobAmp);
  vec2 p0 = uv - vec2(0.0, -0.58);
  vec2 p = vec2(p0.x * cs - p0.y * sn, p0.x * sn + p0.y * cs) + vec2(0.0, -0.58);

  // 1. Plump stoneware jug silhouette: rounded belly + tapered neck + wide flared lip + pouring spout (left).
  vec2 bellyRel = (p - vec2(0.0, -0.23)) / vec2(0.45, 0.44);
  float dBelly = (length(bellyRel) - 1.0) * 0.44;
  // Flat ceramic foot resting neatly at y = -0.66 with subtle base rim.
  dBelly = max(dBelly, -0.66 - p.y);
  vec2 qFoot = abs(p - vec2(0.0, -0.635)) - vec2(0.31, 0.032);
  float dFoot = length(max(qFoot, vec2(0.0))) + min(max(qFoot.x, qFoot.y), 0.0) - 0.012;
  // Flared stoneware collar / neck rising up to the open mouth at y = +0.28.
  float neckT = clamp((p.y + 0.02) / 0.32, 0.0, 1.0);
  float neckHalfW = mix(0.29, 0.39, neckT * neckT);
  float dNeck = max(abs(p.x) - neckHalfW, max(p.y - 0.3, -0.02 - p.y));
  // Pinched pouring lip extending left at the rim.
  vec2 spoutRel = (p - vec2(-0.4, 0.27)) / vec2(0.13, 0.088);
  float dSpout = (length(spoutRel) - 1.0) * 0.088;

  // Curved stoneware ear-handle on the right side (x = +0.39..+0.64, y = -0.22..+0.20).
  vec2 hRel = (p - vec2(0.39, 0.0)) / vec2(0.23, 0.24);
  float dHandleOuter = (length(hRel) - 1.0) * 0.23;
  float dHandleInner = (length((p - vec2(0.39, 0.0)) / vec2(0.135, 0.145)) - 1.0) * 0.135;
  float dHandle = max(max(dHandleOuter, -dHandleInner), 0.26 - p.x);

  // Wide 3/4 open elliptical rim lip & creamy milk pool at y = +0.28 so ripples & eddy read unmistakably.
  vec2 rimRel = (p - vec2(0.0, 0.28)) / vec2(0.41, 0.19);
  float dRim = (length(rimRel) - 1.0) * 0.19;
  vec2 milkRel = (p - vec2(0.0, 0.28)) / vec2(0.34, 0.152);
  float dMilk = (length(milkRel) - 1.0) * 0.152;

  float dBody = min(min(min(dBelly, dFoot), dNeck), min(dSpout, dRim));
  float dAll = min(dBody, dHandle);

  float covBody = fillw(dBody, 0.1);
  float covHandle = fillw(dHandle, 0.1);
  float covRim = fillw(dRim, 0.1);
  float covMilk = fillw(dMilk, 0.11);
  float tot = max(covBody, covHandle);

  // 2. Brindled country stoneware stripes + decorative shoulder glaze band + climbing sour-hex tint.
  float cylShade = clamp(0.75 + 0.34 * (0.4 - p.x * 0.9), 0.5, 1.15);
  float brindle = 0.5 + 0.5 * sin(p.y * 22.0 + sin(p.x * 9.0) * 1.4);
  float hexClimb = smoothstep(0.06, 0.65, U);
  float hexFront = smoothstep(mix(-0.72, 0.42, hexClimb), mix(-0.72, 0.42, hexClimb) - 0.26, p.y);
  float hexWash = clamp(hexFront * 0.52 * clamp(tintAmt, 0.2, 1.6), 0.0, 0.85);
  float shoulderBand = (1.0 - smoothstep(0.032, 0.058, abs(p.y + 0.04))) * step(abs(p.x), 0.42);

  vec3 clayCol = mix(c0 * 0.84, mix(c0, c2, 0.36), step(0.56, brindle) * 0.72) * cylShade;
  clayCol = mix(clayCol, c2 * cylShade, shoulderBand * 0.82);
  // Glaze specular streak down left shoulder of stoneware jug.
  float glazeSheen = (1.0 - smoothstep(0.03, 0.1, abs(p.x + 0.2))) * step(-0.5, p.y) * step(p.y, 0.16);
  clayCol = mix(clayCol, mix(c0, c2, 0.68), glazeSheen * 0.48);
  // Creeping sour hex tint washes across the stoneware glaze in c1 (primary).
  clayCol = mix(clayCol, c1 * cylShade, hexWash);

  // Carved glowing hex rim collar hugging the stoneware lip in c2 (accent).
  float rimCollar = (1.0 - smoothstep(0.022, 0.052, abs(dMilk - 0.025))) * covRim;
  float collarRunes = 0.55 + 0.45 * cos(atan(rimRel.y, rimRel.x) * 10.0 + U * 4.0 * wobSpd);
  vec3 rimCol = mix(mix(c0, c1, 0.42), c2, clamp(0.52 + 0.46 * collarRunes * hexClimb, 0.0, 1.0));

  // 3. Open milk surface rippling with concentric hex waves and curdling into a turning eddy (pure theme roles).
  float mr = length(milkRel);
  float ma = atan(milkRel.y, milkRel.x);
  float curdleT = smoothstep(0.16, 0.76, U);
  // Expanding concentric ripples crossing the milk surface into wavering stripes.
  float waveArg = mr * ripN * 7.8 - U * (8.5 + 3.5 * wobSpd) + 0.42 * sin(ma * 3.0 - U * 5.0 * wobSpd);
  float rippleStripe = 0.5 + 0.5 * sin(waveArg);
  // Slow turning sour eddy spiral + floating curd islands.
  float eddy = 0.5 + 0.5 * sin(ma * 3.0 + mr * (4.8 * twistAmt) - U * 5.2 * wobSpd);
  float curdSpots = smoothstep(0.42, 0.72, sin(milkRel.x * 11.0 + U * 2.5) * cos(milkRel.y * 10.0 - U * 2.1) * 0.5 + 0.5);

  vec3 freshCream = c2 * 1.15;
  vec3 sourMilk = mix(c1, c2, clamp(rippleStripe * 0.56 + eddy * 0.4, 0.0, 1.0));
  vec3 milkCol = mix(freshCream, sourMilk, clamp(0.32 + 0.62 * curdleT * clamp(tintAmt, 0.35, 1.4), 0.0, 0.94));
  milkCol = mix(milkCol, c2 * 1.14, clamp(rippleStripe * (1.0 - curdleT * 0.35) * 0.55 + curdSpots * curdleT * 0.4, 0.0, 0.9));

  vec3 col = clayCol;
  col = mix(col, rimCol, covRim);
  col = mix(col, c2, rimCollar * 0.88);
  col = mix(col, milkCol, covMilk);

  // Subtle exterior hex aura around the stoneware jug on soft themes.
  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * (0.28 + 0.24 * hexClimb) * halo(max(dAll, 0.0), 0.11) * quadFade;
  float aSoft = clamp(max(tot * 0.98, edgeGlow), 0.0, 1.0);
  float aFlat = tot * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c1, col, clamp(tot / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(col, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * A tilted glowing hex rune halo encircling the mouth of the milk jug, firing widening ripple rings
 * and rotating rune glyphs that settle into a calm swirl before vanishing cleanly.
 * c0 = primary sour-hex halo & widening ripple ring, c1 = accent flashing rune ticks, c2 = core bright glint.
 */
export const hexRimHalo = defineShape({
  name: 'hex-rim-halo',
  about: 'A tilted glowing hex rune ring encircling the jug mouth with widening ripples: c0 ring, c1 rune ticks, c2 glint.',
  params: {
    ripples: 3,
    wobble: 1,
    twist: 1,
    calm: 0,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float ripN = clamp(floor(p_ripples + 0.5), 1.0, 5.0);
  float wobSpd = clamp(p_wobble, 0.3, 2.2);
  float twistAmt = clamp(p_twist, 0.2, 2.2);
  float mot = 1.0 - clamp(p_calm, 0.0, 1.0) * 0.72;

  // Foreshortened horizontal halo matching the 3/4 view angle of the stoneware jug mouth.
  vec2 p = vec2(uv.x, uv.y * 1.85);
  float r = length(p);
  float ang = atan(p.y, p.x);

  // Expanding primary rune ring + secondary concentric hex echo rings kept cleanly inside [-0.76, +0.76].
  float expand = 0.34 + 0.41 * (1.0 - pow(1.0 - clamp(U, 0.0, 1.0), 2.3));
  float wob = 0.036 * sin(ang * (3.0 + ripN) - U * 7.5 * wobSpd * mot) * (1.0 - smoothstep(0.55, 0.9, U));
  float ringR = expand + wob;

  float closeEnv = 1.0 - smoothstep(0.68, 0.88, U);
  float thick = mix(0.068, 0.088, smoothstep(0.0, 0.35, U)) * mix(0.42, 1.0, closeEnv);
  float dRing = (abs(r - ringR) - thick) * 0.58;
  float covRing = fillw(dRing, 0.12);

  // Secondary inner ripple wave echo pulsing outward from the jug mouth.
  float innerR = expand * (0.64 + 0.06 * sin(U * ripN * TURN));
  float dInner = (abs(r - innerR) - thick * 0.52) * 0.58;
  float covInner = fillw(dInner, 0.12) * 0.78;

  // Rotating witchy rune ticks & curdle beads orbiting along the tilted halo.
  float spinAng = ang - U * 2.2 * twistAmt * wobSpd * mot;
  float tickWave = cos(spinAng * 8.0);
  float tickMask = smoothstep(0.52, 0.84, tickWave) * (1.0 - smoothstep(thick * 0.4, thick * 1.4, abs(r - ringR)));

  float dAll = min(dRing, dInner);
  float tot = max(covRing, covInner);

  float crest = 1.0 - smoothstep(0.0, max(thick * 0.72, 0.01), abs(r - ringR));
  vec3 haloCol = mix(c0, c1, clamp(0.36 + 0.56 * tickMask + 0.25 * covInner, 0.0, 1.0));
  haloCol = mix(haloCol, c2, clamp(mix(crest * 0.74, step(0.54, crest) * 0.78, S), 0.0, 1.0));

  float inFade = smoothstep(0.0, 0.12, U);
  float endFade = 1.0 - smoothstep(0.6, 0.9, U);
  float env = inFade * endFade;
  float flatEnd = step(U, 0.74) * step(0.04, U);

  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * 0.56 * halo(max(dAll, 0.0), 0.12) * quadFade * env;
  float aSoft = clamp(max(tot * 0.94 * env, edgeGlow), 0.0, 1.0);
  float aFlat = tot * flatEnd * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c0, haloCol, clamp((tot * env) / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(haloCol, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});
