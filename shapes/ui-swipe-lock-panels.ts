// Shapes for ui.swipe-lock-panels:
// - grooveTrack: top and bottom grooved slide rails with recessed track channels and left/right far end-stop bumpers.
// - lockPanels: pair of brass-edged machined lock panels with circular central grip handles and uniform bevel trim.
// - seamReveal: sharp glowing unlock seam beam and receding directional unlock chevrons between parting halves.
import { defineShape } from '../core/define.ts';

/**
 * Top and bottom grooved rails with recessed slide channels and far end-stop bumpers.
 * Uses ASPECT-corrected coordinates so bumper blocks, latch pips and bevel thicknesses stay crisp and uniform.
 * Emerges and exits by thinning vertically into the rail line (never shrinking horizontally while panels are at the stops).
 * c0 is rail body (secondary), c1 is recessed groove channel, track inlay & stop trim (accent), c2 is specular bevel (core).
 */
export const grooveTrack = defineShape({
  name: 'ui-swipe-lock-panels-track',
  about: 'Top and bottom grooved metallic slide rails with recessed guide channels and twin far end-stop bumpers.',
  thin: '',
  params: { railX: 0.72, railY: 0.56, railH: 0.105, open: 1.0, locked: 0.0 },
  glsl: `float sBoxT(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.025) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float rx = p_railX * asp;
  float ry = p_railY;
  float rh = max(p_railH * op, PIXEL * 1.15);

  // Twin horizontal top/bottom grooved rails (symmetric in y).
  vec2 rp = vec2(p.x, abs(p.y) - ry);
  float dRail = sBoxT(rp, vec2(rx, rh));

  // Left and right end-stop bumper blocks capping the grooved track at +-rx.
  float stopW = max(0.1 * op, PIXEL * 1.1);
  float stopH = rh * 1.52;
  vec2 sp = vec2(abs(p.x) - (rx + stopW * 0.45), abs(p.y) - ry);
  float dStop = sBoxT(sp, vec2(stopW, stopH));

  // Slim vertical end-stop guide posts tying top and bottom bumpers together.
  float postW = max(0.048 * op, PIXEL * 1.0);
  float dPost = sBoxT(vec2(abs(p.x) - (rx + stopW * 0.65), p.y), vec2(postW, ry * smoothstep(0.0, 0.35, op)));

  float d = min(min(dRail, dStop), dPost);
  float cov = fillw(d, 0.24);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.36 * halo(max(d, 0.0), 0.12) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  // Bold recessed groove channel running along each rail + accent bumper faceplates.
  float grooveBand = 1.0 - smoothstep(rh * 0.24, rh * 0.62, abs(abs(p.y) - ry));
  grooveBand = mix(grooveBand, step(0.45, grooveBand), hard * 0.85);
  float inRail = step(abs(p.x), rx * 0.99) * step(abs(abs(p.y) - ry), rh * 0.95);
  float grooveTicks = smoothstep(0.45, 0.82, sin(p.x * 18.0) * 0.5 + 0.5);

  float onStop = step(dStop, min(dRail, dPost) + 0.002);
  float onPost = step(dPost, min(dRail, dStop) + 0.002);
  float pip = 1.0 - smoothstep(0.022, 0.058, length(sp));

  vec3 railCol = mix(c0 * 0.84, c0, 0.45 + 0.55 * (1.0 - grooveBand));
  railCol = mix(railCol, c1, clamp(inRail * grooveBand * (0.8 + 0.2 * grooveTicks) + onPost * 0.65 + onStop * 0.42, 0.0, 1.0));
  railCol = mix(railCol, c2, onStop * (0.22 + 0.75 * pip * clamp(p_locked, 0.0, 1.0)));
  float rimHl = 1.0 - smoothstep(0.0, rh * 0.28, abs(abs(p.y) - (ry + rh * 0.62)));
  railCol = mix(railCol, c2, 0.24 * rimHl * inRail);

  float inkScale = max(1.0, 0.095 / max(rh, 0.02));
  vec3 bodyRgb = inked(railCol, d * inkScale);
  vec3 outRgb = mix(c1, c2, 0.35 * clamp(p_locked, 0.0, 1.0));
  vec3 rgb = mix(outRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Pair of brass-edged lock panels parting horizontally left and right from the centre seam.
 * Uses ASPECT-corrected coordinates so the central grip medallion is truly circular and brass bevel edges
 * have crisp uniform thickness on all four sides.
 * On exit (p_tuck 0..1), the panels retract cleanly outward into the far end-stop pockets instead of floating outside.
 * c0 is brushed panel face (secondary), c1 is brass edge trim & grip handle (primary), c2 is specular highlight (core).
 */
export const lockPanels = defineShape({
  name: 'ui-swipe-lock-panels-halves',
  about: 'A pair of brass-edged lock panels with circular central grip clasps sliding apart along a grooved track.',
  thin: '',
  params: { halfW: 0.24, halfH: 0.48, split: 0.0, trim: 0.08, open: 1.0, tuck: 0.0, glint: 0.0 },
  glsl: `float sBoxP(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  float tk = clamp(p_tuck, 0.0, 1.0);
  float visW = op * (1.0 - tk);
  if (visW < 0.025) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float sx = abs(p.x);

  float fullHW = p_halfW * asp;
  float spX = p_split * asp;
  float hw = fullHW * visW;
  float hh = p_halfH * smoothstep(0.0, 0.22, op) * (1.0 - tk * 0.2);
  float outerX = spX + fullHW * 2.0;
  float cx = mix(spX + hw, outerX - hw, tk);
  float innerEdgeX = cx - hw;
  vec2 q = vec2(sx - cx, p.y);

  // Main brushed panel slab with uniform rounded chamfer corners.
  float cornerR = min(0.045, min(hw, hh) * 0.35);
  float dPanel = sBoxP(q, vec2(hw, hh), cornerR);

  // Perfectly circular semicircular brass grip medallion set cleanly on the inner seam edge.
  float tabR = min(hh * 0.27, 0.14) * smoothstep(0.0, 0.3, visW);
  float tabX = innerEdgeX + min(hw * 0.36, tabR * 0.55);
  float dTab = length(vec2(sx - tabX, p.y)) - tabR;

  float d = min(dPanel, dTab);
  float cov = fillw(d, 0.24);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.35 * halo(max(d, 0.0), 0.11) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  // Uniform brass frame trim around all 4 edges + reinforced inner parting lip.
  float distIn = max(-dPanel, 0.0);
  float tr = max(p_trim * smoothstep(0.0, 0.3, visW), PIXEL * 1.4);
  float onBrassFrame = 1.0 - smoothstep(tr * 0.65, tr * 1.08, distIn);
  float seamEdge = 1.0 - smoothstep(tr * 0.85, tr * 1.55, q.x + hw);
  float brassMask = clamp(max(onBrassFrame, seamEdge * 0.95), 0.0, 1.0);
  brassMask = mix(brassMask, step(0.45, brassMask), hard * 0.88);

  // Fine brushed horizontal grain + architectural inset panel border and horizontal structural ribs.
  float brush = sin(p.y * 52.0 + vnoise(vec2(q.x * 6.0, p.y * 16.0)) * 2.0) * 0.5 + 0.5;
  float insetBox = abs(sBoxP(q, vec2(max(hw - tr * 1.75, 0.02), max(hh - tr * 1.75, 0.02)), 0.02));
  float insetLine = 1.0 - smoothstep(0.005, 0.02, insetBox);
  float rib = (1.0 - smoothstep(0.008, 0.024, abs(abs(p.y) - hh * 0.42))) * step(tr * 1.5, distIn);

  // Circular grip clasp rings and central horizontal finger-catch notch.
  float inTab = 1.0 - smoothstep(-0.008, 0.008, dTab);
  float tabDist = length(vec2(sx - tabX, p.y));
  float tabRing = 1.0 - smoothstep(0.006, 0.022, abs(tabDist - tabR * 0.6));
  float tabNotch = (1.0 - smoothstep(0.006, 0.02, abs(p.y))) * inTab;

  // Travelling metallic sheen sweep across the brass bevel as the panel unlocks.
  float sheenPos = mix(-0.9, 0.9, clamp(p_glint, 0.0, 1.0));
  float sheen = 1.0 - smoothstep(0.0, 0.16, abs((p.y - q.x * 0.45) - sheenPos));
  sheen *= clamp(p_glint * 3.0, 0.0, 1.0) * (1.0 - clamp((p_glint - 0.72) / 0.28, 0.0, 1.0));

  vec3 bodyCol = mix(c0 * 0.74, c0, 0.46 + 0.36 * brush);
  bodyCol = mix(bodyCol, c1, 0.34 * insetLine + 0.24 * rib);
  vec3 brassCol = mix(c1, c2, 0.24 + 0.5 * sheen + 0.25 * (1.0 - smoothstep(0.0, tr * 0.45, distIn)));
  vec3 col = mix(bodyCol, brassCol, brassMask);
  vec3 tabCol = mix(c1, c2, 0.32 + 0.55 * tabRing + 0.35 * tabNotch);
  col = mix(col, tabCol, inTab * 0.92);

  float innerLip = (1.0 - smoothstep(0.0, 0.036, abs(sx - innerEdgeX))) * step(abs(p.y), hh);
  col = mix(col, c2, 0.58 * innerLip);

  float inkScale = max(1.0, 0.095 / max(min(hw, hh), 0.03));
  vec3 bodyRgb = inked(col, d * inkScale);
  vec3 glowRgb = mix(c1, c2, 0.45);
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Luminous unlock seam light: starts as a sharp bright vertical beam right along x = 0 as the swipe cuts
 * the lock, then cleanly thins out into crisp outward unlock chevrons and inner-lip edge gleams so the open space
 * between the parted panels reads cleanly in Neon, Toon, and Pixel (zero flat-theme dither ghosts!).
 * c0 is primary unlock light, c1 is outer seam accent, c2 is white-hot seam core.
 */
export const seamReveal = defineShape({
  name: 'ui-swipe-lock-panels-seam',
  about: 'A sharp vertical unlock seam beam that splits into receding edge gleams and unlock chevrons as panels part.',
  thin: '',
  params: { gap: 0.04, halfH: 0.48, power: 1.0, openFrac: 0.0 },
  glsl: `float sBoxS(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float pw = clamp(p_power, 0.0, 1.0);
  float gw = max(p_gap, 0.0);
  if (pw < 0.02 || gw < 0.008) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float gX = gw * asp;
  float hh = p_halfH * smoothstep(0.0, 0.16, pw);
  float of = clamp(p_openFrac, 0.0, 1.0);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));

  float inH = 1.0 - smoothstep(hh * 0.92, hh, abs(p.y));
  float inGap = 1.0 - smoothstep(gX - 0.02, gX + 0.02, abs(p.x));

  // 1. Sharp central unlock seam beam: full brightness at split start, thinning smoothly to 0 as the gap clears
  // (never lingering in pixel's 0.2..0.6 dither range).
  float beamFade = 1.0 - smoothstep(0.18, 0.62, of);
  float beamCov = 0.0;
  float dBeam = 9.0;
  if (beamFade > 0.03) {
    float beamW = max(0.088 * beamFade * pw, PIXEL * 1.15);
    dBeam = sBoxS(p, vec2(beamW, hh * (0.35 + 0.65 * beamFade)));
    beamCov = fillw(dBeam, 0.24) * mix(beamFade, step(0.28, beamFade), hard);
  }

  // 2. Twin parting edge-gleam strips hugging the inner faces of the sliding panels at x = +-gX.
  float stripFade = pw * (1.0 - smoothstep(0.84, 0.99, of) * 0.35);
  float stripCov = 0.0;
  float dStrip = 9.0;
  if (stripFade > 0.05) {
    float stripW = max(0.052 * stripFade, PIXEL * 1.15);
    dStrip = sBoxS(vec2(abs(p.x) - max(gX - stripW * 0.75, 0.0), p.y), vec2(stripW, hh * 0.92));
    stripCov = fillw(dStrip, 0.24) * mix(stripFade, step(0.32, stripFade), hard);
  }

  // 3. Bold outward-pointing unlock chevrons sweeping across the widening gap in accent/core!
  float chevVis = smoothstep(0.14, 0.42, of) * (1.0 - smoothstep(0.72, 0.94, of)) * pw;
  float chevCov = 0.0;
  float dChevCut = 9.0;
  if (chevVis > 0.04 && gX > 0.14) {
    float cx = abs(p.x) - gX * 0.48;
    float dChev = abs(cx + abs(p.y) * 0.62) - max(0.044 * chevVis, PIXEL * 1.15);
    dChevCut = max(dChev, abs(p.y) - hh * 0.48);
    chevCov = fillw(dChevCut, 0.24) * mix(chevVis, step(0.32, chevVis), hard) * inGap;
  }

  float solidParts = clamp(max(max(beamCov, stripCov), chevCov), 0.0, 1.0);
  // Soft atmospheric unlock light filling the gap in glowing themes ONLY (0 in toon/pixel).
  float softFill = EDGE * 0.5 * pw * (1.0 - of * 0.32) * inGap * inH * (1.0 - abs(p.x) / max(gX, 0.05) * 0.35);
  float softHalo = EDGE * 0.56 * pw * halo(max(min(min(dBeam, dStrip), dChevCut), 0.0), 0.18) * edgeFade;

  float a = max(max(solidParts, softFill), softHalo);
  if (a < 0.004) return vec4(c0, 0.0);

  vec3 col = mix(c1, c0, 0.42 + 0.58 * (1.0 - abs(p.x) / max(gX, 0.05)));
  // Paint the chevrons distinctly in c1 (accent) + c2 highlight so 3-colour lists pop brightly in the open gap.
  col = mix(col, mix(c1, c2, 0.38), chevCov * 0.85);
  col = mix(col, c2, clamp(beamCov * 0.88 + stripCov * 0.55, 0.0, 1.0));

  float dMark = min(min(dBeam, dStrip), dChevCut);
  vec3 bodyRgb = mix(col, inked(col, dMark * 1.8), hard * 0.72);
  vec3 glowRgb = mix(c1, c0, 0.55);
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(solidParts / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
