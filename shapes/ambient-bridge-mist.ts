// Custom shapes for ambient.bridge-deck-shaking-mist: a shaking truss bridge deck with railings and end piers,
// organic billowing mist banks that shroud and ripple with the tremor, and kinetic vibration arcs.
// All animated phases use integer multiples of 2*PI*U plus PLAY so looping layers close seamlessly without jumps.
import { defineShape } from '../core/define.ts';

/** Side-view truss bridge deck with piers and railings that jolts, tilts and buckles on a tremor cycle. */
export const bridgeMistDeck = defineShape({
  name: 'bridge-mist-deck',
  about:
    'A truss bridge deck with underside cross-bracing, stone end piers and railings shaking under a periodic tremor. ' +
    'c0 girder and pier body, c1 roadway surface and lower chord, c2 handrails, pier beacons and brace highlights.',
  params: {
    sp: 0.74,
    dy: -0.04,
    amp: 0.075,
    freq: 6,
    posts: 8,
    w: 1,
  },
  glsl: `
float bmSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
float bmBox(vec2 p, vec2 c, vec2 h) {
  vec2 q = abs(p - c) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float fr = max(floor(p_freq + 0.5), 1.0);
  float ph = tau * U * fr + PLAY * tau;
  float joltY = (sin(ph) * 0.62 + sin(ph * 2.0 + 1.15) * 0.38) * p_amp;
  float joltX = (cos(ph + 0.65) * 0.55 + sin(ph * 3.0 - 0.4) * 0.45) * p_amp * 0.48;
  float tilt = sin(ph + 0.5) * p_amp * 0.52;
  float px = PIXEL * 0.8;

  vec2 q = vec2(uv.x - joltX, uv.y);
  float cx = clamp(q.x, -p_sp, p_sp);
  float nx = cx / max(p_sp, 0.05);
  // Center span buckles and whips more strongly than the end piers.
  float buckle = (sin(ph * 2.0 + 0.3) * 0.65 + cos(ph * 1.0 - 0.7) * 0.35) * p_amp * 0.65 * max(0.0, 1.0 - nx * nx);
  float deckY = p_dy + joltY + tilt * nx + buckle;
  float ry = q.y - deckY;
  vec2 p = vec2(q.x, ry);

  // Main roadway girder slab and lower truss chord.
  float slabH = max(0.038 * p_w, px);
  float dSlab = bmBox(p, vec2(0.0, -0.012), vec2(p_sp, slabH));
  float chordH = max(0.019 * p_w, px);
  float dChord = bmBox(p, vec2(0.0, -0.165), vec2(p_sp * 0.94, chordH));

  // Folded bays for underside cross-braces and upper railing posts.
  float n = max(floor(p_posts + 0.5), 3.0);
  float bayW = (2.0 * p_sp) / n;
  float uBay = (q.x + p_sp) / bayW;
  float bi = clamp(floor(uBay), 0.0, n - 1.0);
  float bx = -p_sp + (bi + 0.5) * bayW;
  float hw = bayW * 0.5;
  vec2 lp = vec2(q.x - bx, ry);
  float braceW = max(0.013 * p_w, px);
  float dB1 = bmSeg(lp, vec2(-hw, -0.045), vec2(hw, -0.165)) - braceW;
  float dB2 = bmSeg(lp, vec2(-hw, -0.165), vec2(hw, -0.045)) - braceW;
  float dBraces = max(min(dB1, dB2), abs(q.x) - p_sp * 0.95);

  float pi = clamp(floor(uBay + 0.5), 0.0, n);
  float postX = -p_sp + pi * bayW;
  float postW = max(0.015 * p_w, px);
  float dPosts = bmBox(vec2(q.x - postX, ry), vec2(0.0, 0.115), vec2(postW, 0.10));

  // Handrails above the roadway.
  float railW = max(0.015 * p_w, px);
  float dRailTop = bmBox(p, vec2(0.0, 0.205), vec2(p_sp, railW));
  float dRailMid = bmBox(p, vec2(0.0, 0.11), vec2(p_sp, railW * 0.82));
  float dRails = min(min(dRailTop, dRailMid), dPosts);

  // Stone/steel end piers supporting each end of the deck, with top beacon caps.
  vec2 ap = vec2(abs(q.x), ry);
  float pierW = max(0.048 * p_w, px * 1.5);
  float dPier = bmBox(ap, vec2(p_sp, -0.055), vec2(pierW, 0.295));
  float lampR = max(0.035 * p_w, px * 1.25);
  float dLamp = length(ap - vec2(p_sp, 0.265)) - lampR;

  float dStruct = min(min(dSlab, dChord), dPier);
  float dDetail = min(dRails, dBraces);
  float d = min(min(dStruct, dDetail), dLamp);

  // Surface bands: roadway top stripe and truss chord in c1, rails/braces/lamps in c2, body in c0.
  vec3 col = c0;
  float isTop = step(-0.002, ry) * step(dSlab, 0.004);
  float isChord = step(dChord, dSlab) * step(dChord, dPier);
  col = mix(col, c1, max(isTop, isChord * 0.88));
  float isDetail = step(dDetail, dStruct - 0.002);
  float isLamp = step(dLamp, min(dStruct, dDetail));
  col = mix(col, c2, clamp(isDetail + isLamp, 0.0, 1.0));

  float a = max(fillw(d, 0.045), EDGE * 0.25 * halo(max(d, 0.0), 0.04));
  return vec4(inked(col, d), a);
}`,
});

/** Rolling organic mist bank shrouding the bridge deck with tapered cloud tails and tremor ripples. */
export const bridgeMistBank = defineShape({
  name: 'bridge-mist-bank',
  about:
    'A billowing mist cloud rolling across a bridge deck, tapering into rounded cloud tails at the sides and shivering with the tremor. ' +
    'layer 0 is the deep rear mist shroud, layer 1 is the foreground curling mist veil. ' +
    'c0 main mist body, c1 deep lower mist, c2 lit upper cloud crests.',
  params: {
    sp: 0.74,
    dy: -0.04,
    height: 0.44,
    billow: 0.6,
    amp: 0.075,
    freq: 6,
    layer: 0,
    w: 1,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float isFront = step(0.5, p_layer);
  float driftMul = mix(1.0, 2.0, isFront);
  float drift = tau * U * driftMul + PLAY * tau;
  float fr = max(floor(p_freq + 0.5), 1.0);
  float tremPh = tau * U * fr + PLAY * tau;

  // Seamless circular noise coordinates so the mist billows organically and loops without any seam.
  vec2 circ = vec2(cos(tau * U + PLAY * tau), sin(tau * U + PLAY * tau)) * 0.48;
  float n1 = vnoise(vec2(uv.x * 2.2 + isFront * 2.7, uv.y * 1.9) + circ);
  float n2 = vnoise(vec2(uv.x * 4.4 - isFront * 1.9, uv.y * 3.5 + 1.3) - circ * 1.25);

  // Scrolling periodic cloud lobes along x plus tremor-coupled ripples.
  float s1 = sin(uv.x * 4.6 - drift);
  float s2 = sin(uv.x * 8.6 + drift + 1.5 + isFront * 2.1);
  float ripple = sin(tremPh + uv.x * 6.0) * p_amp * (0.45 + 0.35 * isFront);
  float lobes = (s1 * 0.52 + s2 * 0.28 + (n1 - 0.45) * 1.05) * p_billow;

  // Smooth elliptical taper at left/right ends so the mist forms organic cloud tails, never a boxy wall.
  float halfLen = p_sp * mix(1.18, 1.12, isFront);
  float nx = uv.x / max(halfLen, 0.1);
  float arch = sqrt(max(0.0, 1.0 - min(nx * nx, 1.0)));

  // Vertical envelope pinches smoothly to zero at |nx| = 1.
  float flatDrop = step(EDGE, 0.2) * isFront * 0.11;
  float midY = p_dy + mix(0.02, -0.14, isFront) - flatDrop * 0.5 + ripple * 0.65;
  float topReach = p_height * mix(0.95, 0.34, isFront) * (0.2 + 0.8 * arch) + lobes * p_height * 0.52 * arch;
  float botReach = p_height * mix(0.82, 0.72, isFront) * (0.2 + 0.8 * arch) + (n2 - 0.5) * 0.12 * p_billow * arch;
  float yTop = midY + max(topReach, 0.01);
  float yBot = midY - max(botReach, 0.01);

  float dx = abs(uv.x) - halfLen;
  float dyDist = max(uv.y - yTop, yBot - uv.y);
  // Blend end pinch cleanly into Euclidean SDF so edges stay smooth in uv units.
  float d = length(max(vec2(dx, dyDist), 0.0)) + min(max(dx, dyDist), 0.0);

  // Multi-tone cloud fold shading across c1 (deep lower mist), c0 (mid mist), and c2 (lit upper crest).
  float spanY = max(yTop - yBot, 0.05);
  float h = clamp((uv.y - yBot) / spanY, 0.0, 1.0);
  float fold = clamp(h * 0.74 + (n1 * 0.65 + n2 * 0.35 - 0.35) * 0.6 + 0.14 * s2, 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.12, 0.54, fold));
  col = mix(col, c2, smoothstep(0.54, 0.92, fold));

  // Flat themes get crisp inked cloud banks with zero semi-transparent ghosting; soft themes get volumetric feathering.
  float soft = step(0.2, EDGE);
  float bodyA = fillw(d, mix(0.07, 0.18, soft));
  float glowA = soft * EDGE * 0.54 * halo(max(d, 0.0), 0.16);
  float a = max(bodyA, glowA) * mix(1.0, mix(0.86, 0.56, isFront), soft);
  return vec4(inked(col, d), a);
}`,
});

/** Kinetic vibration arcs above and below the bridge deck, pulsing outward in sync with the tremor. */
export const bridgeTremorArcs = defineShape({
  name: 'bridge-tremor-arcs',
  about:
    'Paired kinetic vibration arcs above and below the shaking bridge deck that pulse outward with each jolt. ' +
    'c0 outer vibration wave, c1 hot inner vibration wave.',
  params: {
    sp: 0.74,
    dy: -0.04,
    amp: 0.075,
    freq: 6,
    w: 1,
  },
  glsl: `
float btArc(vec2 p, vec2 c, float hw, float curv, float thick) {
  float dx = clamp(p.x - c.x, -hw, hw);
  float y = c.y + curv * dx * dx;
  return length(p - vec2(c.x + dx, y)) - thick;
}
vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float fr = max(floor(p_freq + 0.5), 1.0);
  float ph = tau * U * fr + PLAY * tau;
  float pulse = 0.5 + 0.5 * sin(ph);
  float pulse2 = 0.5 + 0.5 * sin(ph + 2.0943951);
  float px = PIXEL * 0.85;
  float thick1 = max(0.019 * p_w * (0.78 + 0.48 * pulse), px);
  float thick2 = max(0.014 * p_w * (0.58 + 0.62 * pulse2), px);

  float lift = 0.30 + p_amp * (1.2 + 1.1 * pulse);
  float drop = 0.27 + p_amp * (1.1 + 1.0 * pulse2);

  // Center pair (above and below deck).
  float cTop1 = btArc(uv, vec2(0.0, p_dy + lift), 0.23 + 0.08 * pulse, -1.0, thick1);
  float cTop2 = btArc(uv, vec2(0.0, p_dy + lift + 0.085 + p_amp * 0.55), 0.16 + 0.07 * pulse2, -1.1, thick2);
  float cBot1 = btArc(uv, vec2(0.0, p_dy - drop), 0.21 + 0.07 * pulse2, 1.0, thick1);
  float cBot2 = btArc(uv, vec2(0.0, p_dy - drop - 0.085 - p_amp * 0.52), 0.15 + 0.06 * pulse, 1.1, thick2);

  // Symmetric left/right flank pairs using abs(uv.x).
  vec2 sym = vec2(abs(uv.x), uv.y);
  float fxPos = p_sp * 0.56;
  float fTop1 = btArc(sym, vec2(fxPos, p_dy + lift - 0.04 + 0.045 * pulse2), 0.14 + 0.05 * pulse2, -1.3, thick1 * 0.92);
  float fBot1 = btArc(sym, vec2(fxPos, p_dy - drop + 0.03 - 0.045 * pulse), 0.13 + 0.05 * pulse, 1.3, thick1 * 0.92);

  float dInner = min(min(cTop1, cBot1), min(fTop1, fBot1));
  float dOuter = min(cTop2, cBot2);
  float d = min(dInner, dOuter);

  // Thin bright lines: colour directly without inked() so toon never crushes them to solid ink.
  float isInner = step(dInner, dOuter);
  vec3 col = mix(c0, c1, isInner * (0.62 + 0.38 * pulse));
  float a = max(fillw(d, 0.03), EDGE * 0.52 * halo(max(d, 0.0), 0.06));
  return vec4(col, a);
}`,
});
