// Custom shapes for ice.figure-skate-edge-tracings: the polished oval rink ice patch with overhead lamp sheen,
// the tilted steel figure-skate blade with stanchions and serrated toe pick, and the four-point rink-lamp glint.
// All geometry stays well inside the quad borders so halos never clip, and flat themes draw crisp solid bands.
import { defineShape } from '../core/define.ts';

/**
 * Polished 3/4-perspective rink ice surface with overhead lamp diagonal sheen reflection, subtle prior scoring
 * arcs, and crisp frosty rim.
 * Paint with color 'secondary' (chilled ice body), color2 'primary' (luminous ice gloss), color3 'accent' (lamp sheen).
 */
export const rinkIcePatch = defineShape({
  name: 'rink-ice-patch',
  about: 'A polished oval patch of rink ice catching diagonal overhead lamp sheen and faint scoring arcs.',
  params: { scale: 1, sheen: 1, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.20 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  float r = length(p);
  if (r > 0.94) return vec4(c0, 0.0);

  float outerR = 0.85;
  float innerR = 0.73;
  float dOuter = r - outerR;
  float dInner = r - innerR;

  float outerMask = mix(fillw(dOuter, 0.28), step(dOuter, 0.0), hard);
  float innerMask = mix(fillw(dInner, 0.28), step(dInner, 0.0), hard);

  // Diagonal overhead rink-lamp sheen bands reflected across the glazed ice surface.
  float diag = p.x * 0.55 + p.y * 0.84;
  float dBand1 = abs(diag - 0.22) - 0.14;
  float dBand2 = abs(diag + 0.34) - 0.085;
  float bandMask = max(
    mix(fillw(dBand1, 0.34), step(dBand1, 0.0), hard),
    mix(fillw(dBand2, 0.34), step(dBand2, 0.0), hard)
  ) * innerMask;

  // Faint concentric prior figure-skating scoring trace etched into the ice.
  float rScore = length(p - vec2(0.06, -0.08));
  float dScore = abs(rScore - 0.46) - 0.024;
  float scoreMask = mix(fillw(dScore, 0.30), step(dScore, 0.0), hard) * innerMask;

  float edgeFade = 1.0 - smoothstep(0.78, 0.94, r);
  float haloAmt = (1.0 - cel) * halo(max(dOuter, 0.0), 0.14) * 0.42 * edgeFade;
  float a = clamp(max(outerMask, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  float sh = clamp(p_sheen, 0.3, 1.8);
  float depthShade = smoothstep(0.08, innerR, r);
  // Crisp frosted rink rim in bright accent c2 mixed with primary c1; interior ice stays deeper c0/c1 so hairline pops!
  vec3 rimCol = mix(c1, c2, 0.78);
  vec3 iceCol = mix(mix(c0 * 0.76, c1 * 0.86, 0.40), c0 * 0.62, mix(depthShade * 0.72, step(0.55, depthShade) * 0.55, cel));
  iceCol = mix(iceCol, c2, clamp(bandMask * 0.48 * sh + scoreMask * 0.28 * sh, 0.0, 0.72));

  vec3 col = mix(rimCol, iceCol, innerMask);
  if (uStyle.z > 0.0 && outerMask > 0.05) {
    col = inked(col, dOuter);
  }
  return vec4(col, a);
}`,
});

/**
 * Tilted precision steel figure-skate blade with curved rocker runner, serrated front toe-pick notches,
 * twin mounting stanchions, and sculpted skate boot sole edge. Bottom blade runner sits cleanly along uv.y ≈ -0.58.
 * Paint with color 'secondary' (boot sole & stanchions), color2 'primary' (steel runner & heel), color3 'accent' (razor edge glint & toe pick).
 */
export const figureSkateBlade = defineShape({
  name: 'figure-skate-blade',
  about: 'A steel figure-skate blade with curved rocker runner, serrated toe pick, stanchions and boot edge.',
  params: { scale: 1, gleam: 1, px: 0 },
  glsl: `float segD(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  // Scale around the blade's ice-contact point (0, -0.56) so the runner stays locked to the hairline as it lifts/scales.
  float s = max(sc, 0.1);
  vec2 p = vec2(uv.x / s, (uv.y + 0.56) / s - 0.56);
  if (abs(p.x) > 0.92 || abs(p.y) > 0.92) return vec4(c0, 0.0);

  float minW = hard > 0.5 ? PIXEL * 1.2 : 0.0;

  // 1) Curved steel rocker blade runner along the bottom (x in [-0.74, +0.66], gently curved up at toe).
  float curveY = -0.56 + 0.16 * pow(max(0.0, p.x + 0.12), 2.0);
  float bladeHW = max(0.068, minW);
  float sdRunner = max(abs(p.y - curveY) - bladeHW, max(-0.74 - p.x, p.x - 0.64));
  // Curved toe-pick prow + 3 small pick teeth at front-right (+0.62..+0.78).
  float sdToeCurve = segD(p, vec2(0.56, -0.48), vec2(0.72, -0.26)) - max(0.062, minW);
  float sdPick1 = length(p - vec2(0.76, -0.34)) - max(0.042, minW);
  float sdPick2 = length(p - vec2(0.73, -0.43)) - max(0.038, minW);
  float sdSteel = min(min(sdRunner, sdToeCurve), min(sdPick1, sdPick2));

  // 2) Twin blade mounting stanchions connecting runner up to boot sole.
  float sdPostRear = segD(p, vec2(-0.46, -0.52), vec2(-0.36, -0.10)) - max(0.075, minW);
  float sdPostFront = segD(p, vec2(0.32, -0.50), vec2(0.28, -0.12)) - max(0.072, minW);
  float sdPosts = min(sdPostRear, sdPostFront);

  // 3) Sculpted figure-skate boot sole, heel block, and sleek ankle cuff above the stanchions.
  float sdSole = segD(p, vec2(-0.56, -0.06), vec2(0.54, -0.10)) - 0.095;
  float sdBootUpper = segD(p, vec2(-0.44, 0.04), vec2(-0.32, 0.56)) - 0.18;
  float sdToeBox = segD(p, vec2(-0.18, 0.04), vec2(0.46, -0.02)) - 0.135;
  float sdBoot = min(min(sdSole, sdBootUpper), sdToeBox);

  float dAll = min(min(sdSteel, sdPosts), sdBoot);
  float maskAll = mix(fillw(dAll, 0.24), step(dAll, 0.0), hard);
  float maskSteel = mix(fillw(sdSteel, 0.24), step(sdSteel, 0.0), hard);
  float maskBoot = mix(fillw(sdBoot, 0.24), step(sdBoot, 0.0), hard);

  float edgeFade = (1.0 - smoothstep(0.78, 0.92, abs(p.x))) * (1.0 - smoothstep(0.78, 0.92, abs(p.y)));
  float haloAmt = (1.0 - cel) * halo(max(dAll, 0.0), 0.11) * 0.42 * edgeFade;
  float a = clamp(max(maskAll, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  // Boot body in bright primary c0 with sleek heel/sole accent in c2 and lace trim in c1!
  float bootSheen = smoothstep(-0.12, 0.46, p.y);
  float laceStripe = step(abs(p.x + 0.14 - p.y * 0.22), 0.06) * step(0.02, p.y) * maskBoot;
  float soleMask = mix(fillw(sdSole, 0.24), step(sdSole, 0.0), hard);
  vec3 bootCol = mix(c0 * 0.80, mix(c0, c1, 0.35), mix(bootSheen, step(0.45, bootSheen), cel));
  bootCol = mix(bootCol, c2, soleMask * 0.72);
  bootCol = mix(bootCol, c1, laceStripe * 0.90);

  // Polished steel runner and stanchions in c1 (accent) with razor-bright bottom edge & toe-pick highlight!
  float razorEdge = smoothstep(curveY + 0.02, curveY - bladeHW, p.y) * maskSteel;
  float toeGleam = smoothstep(0.44, 0.72, p.x) * maskSteel;
  float gl = clamp(p_gleam, 0.35, 1.6);
  vec3 steelCol = mix(mix(c0, c1, 0.78), c1, clamp((razorEdge * 0.88 + toeGleam * 0.55) * gl, 0.0, 0.98));

  vec3 col = mix(c1, bootCol, maskBoot);
  col = mix(col, steelCol, maskSteel);
  if (uStyle.z > 0.0 && maskAll > 0.05) {
    col = inked(col, dAll);
  }
  return vec4(col, a);
}`,
});

/**
 * Crystalline four-point rink-lamp star glint sliding along the freshly cut inside-edge hairline.
 * Paint with color 'accent' (hot star core), color2 'primary' (outer rays), color3 'secondary' (halo ring).
 */
export const rinkLightGlint = defineShape({
  name: 'rink-light-glint',
  about: 'A sharp four-point rink-lamp star glint sliding along the freshly carved ice hairline.',
  params: { swell: 1, gleam: 1, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sw = clamp(p_swell, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sw <= (cel > 0.5 ? 0.18 : 0.04)) return vec4(c0, 0.0);

  float r = length(uv);
  if (r > 0.92) return vec4(c0, 0.0);

  float gl = clamp(0.65 + 0.35 * p_gleam, 0.55, 1.25);
  float armL = (0.34 + 0.48 * sw) * min(1.05, gl);
  float armW = mix(0.045, 0.105, sw);
  if (hard > 0.5) armW = max(armW, PIXEL * 1.15);

  // Tall vertical + horizontal needle star rays plus shorter 45-deg crystalline sub-rays.
  float dMain = min(
    max(abs(uv.x) - armW * max(0.20, 1.0 - abs(uv.y) / max(armL, 0.1)), abs(uv.y) - armL),
    max(abs(uv.y) - armW * max(0.20, 1.0 - abs(uv.x) / max(armL, 0.1)), abs(uv.x) - armL)
  );
  vec2 dp = vec2(uv.x + uv.y, uv.y - uv.x) * 0.7071068;
  float subL = armL * 0.52;
  float dSub = min(
    max(abs(dp.x) - armW * 0.65 * max(0.25, 1.0 - abs(dp.y) / max(subL, 0.1)), abs(dp.y) - subL),
    max(abs(dp.y) - armW * 0.65 * max(0.25, 1.0 - abs(dp.x) / max(subL, 0.1)), abs(dp.x) - subL)
  );
  float dCore = r - (0.11 + 0.12 * sw);
  float dStar = min(min(dMain, dSub), dCore);

  float mask = mix(fillw(dStar, 0.28), step(dStar, 0.0), hard);
  float edgeFade = 1.0 - smoothstep(0.72, 0.92, r);
  float haloAmt = (1.0 - cel) * halo(max(dStar, 0.0), 0.22) * 0.68 * sw * edgeFade;
  float a = clamp(max(mask, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  vec3 col = mix(c2, c1, clamp(haloAmt * 1.2 + (1.0 - r), 0.0, 1.0));
  col = mix(col, c0, clamp(mask * 0.92 + (1.0 - smoothstep(0.0, 0.35, r)) * 0.35, 0.0, 1.0));
  return vec4(col, a);
}`,
});
