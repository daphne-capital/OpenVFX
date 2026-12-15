// Shapes for light.shop-shutter-sunrise-rise:
// - sunBar: the bright bar of morning sunrise light growing beneath each rising wooden shutter.
// - lathShutters: 1..3 wooden shopfront frames with horizontal rattling lath slats rolling upward into the eave hood
//   and brass pulley wheels.
// - stepLight: the wedge of morning sunlight spreading across the stone step as slat shadows fall away.
import { defineShape } from '../core/define.ts';

/**
 * Growing bar of morning sunrise light revealed inside 1..3 shopfront openings beneath the rising wooden shutters.
 * Padded well inside uv [-0.78, +0.78] so soft neon halos never clip the quad edge.
 * Loop runs fixed 3 steps with branchless `live` gating.
 * c0 is warm morning light (primary), c1 is upper dawn horizon glow (accent), c2 is brilliant sunrise bar (core).
 */
export const sunBar = defineShape({
  name: 'light-shop-shutter-sunrise-rise-sunbar',
  about: 'Growing bars of morning sunlight revealed beneath rising wooden shopfront shutters.',
  thin: '',
  params: { count: 2, spanX: 0.66, bayH: 0.64, prog: 0.0, rise: 1.0 },
  glsl: `float sBoxB(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float rz = clamp(p_rise, 0.0, 1.0);
  if (rz < 0.025 || p_prog < 0.01) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float cnt = clamp(floor(p_count + 0.5), 1.0, 3.0);
  float span = p_spanX * asp;
  float sillY = -p_bayH;
  float fullH = p_bayH * 2.0;
  float pitch = (2.0 * span) / max(cnt, 1.0);
  // Tuck sunBar edges cleanly behind the timber jamb and mullion posts so no vertical gap ever shows in toon/pixel.
  float bayHW = pitch * 0.485;
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));

  float covAll = 0.0;
  float dMin = 9.0;
  float localY = 0.0;
  float localX = 0.0;

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float live = fi < cnt ? 1.0 : 0.0;
    float cx = -span + pitch * (fi + 0.5);
    float delay = (fi / max(cnt, 1.0)) * 0.16;
    float bProg = clamp((p_prog - delay) / max(1.0 - delay, 0.2), 0.0, 1.0);
    float lift = 1.0 - (1.0 - bProg) * (1.0 - bProg);
    float openH = fullH * 0.8 * lift * rz;
    float vis = live * step(0.015, openH);

    vec2 boxC = vec2(cx, sillY + openH * 0.5);
    float dBay = sBoxB(p - boxC, vec2(bayHW, max(openH * 0.5, 0.005))) + (1.0 - vis) * 9.0;
    float c = fillw(dBay, 0.28) * vis;
    if (c > covAll) {
      covAll = c;
      localY = clamp((p.y - sillY) / max(openH, 0.02), 0.0, 1.0);
      localX = (p.x - cx) / max(bayHW, 0.02);
    }
    dMin = min(dMin, dBay);
  }

  float gl = EDGE * 0.55 * rz * halo(max(dMin, 0.0), 0.16) * edgeFade;
  float a = max(covAll, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  // Diagonal morning sun shafts slanting across a rich sunrise gradient (core sill -> primary mid -> accent upper dawn).
  float rays = sin((localX * 4.5 + localY * 3.2) - T * 1.4 + SEED * 6.28) * 0.5 + 0.5;
  float rayBand = smoothstep(0.45, 0.85, rays);
  rayBand = mix(rayBand, step(0.55, rayBand), hard * 0.85);
  float sillBright = 1.0 - smoothstep(0.0, 0.36, localY);
  float upperDawn = smoothstep(0.32, 0.92, localY);

  vec3 lightCol = mix(c0, c1, upperDawn * 0.82);
  lightCol = mix(lightCol, c2, clamp(sillBright * 0.72 + rayBand * 0.36, 0.0, 1.0));
  vec3 glowRgb = mix(c0, c1, 0.45);
  vec3 rgb = mix(glowRgb, lightCol, clamp(covAll / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * 1..3 wooden shopfront shutters with horizontal lath slats climbing past the frame into top eave hoods,
 * plus side timber mullions, stone sill bar and brass pulley wheel.
 * Padded inside uv [-0.78, +0.78] so halos never clip.
 * c0 is wooden slats & timber posts (secondary), c1 is eave hood fascia, brass pulley & sill trim (accent),
 * c2 is warm morning rim catch on the bottom rising edge (core).
 */
export const lathShutters = defineShape({
  name: 'light-shop-shutter-sunrise-rise-shutters',
  about: 'Wooden shopfront frames with horizontal lath slats hoisting upward on brass pulleys.',
  thin: '',
  params: { count: 2, spanX: 0.66, bayH: 0.64, prog: 0.0, rise: 1.0, rattle: 1.0 },
  glsl: `float sBoxS(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float rz = clamp(p_rise, 0.0, 1.0);
  if (rz < 0.025) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float cnt = clamp(floor(p_count + 0.5), 1.0, 3.0);
  float span = p_spanX * asp;
  float sillY = -p_bayH;
  float fullTopY = p_bayH;
  float topY = mix(sillY + 0.04, fullTopY, rz);
  float curH = max(topY - sillY, 0.02);
  float midY = (sillY + topY) * 0.5;
  float wScale = smoothstep(0.0, 0.25, rz);
  float pitch = (2.0 * span) / max(cnt, 1.0);
  float bayHW = pitch * 0.465 * wScale;
  float postW = max(0.058 * wScale, PIXEL * 1.1);

  // Bold timber eave hood box (holds the rolled slats) + carved threshold sill bar.
  float eaveHH = max(0.105 * wScale, PIXEL * 1.2);
  float dEave = sBoxS(p - vec2(0.0, topY - eaveHH * 0.35), vec2(span + postW * 1.5, eaveHH), 0.022);
  float sillHH = max(0.056 * wScale, PIXEL * 1.0);
  float dSill = sBoxS(p - vec2(0.0, sillY - sillHH * 0.35), vec2(span + postW * 1.65, sillHH), 0.016);

  // Outer left & right timber jamb posts.
  float dOuterPost = sBoxS(vec2(abs(p.x) - (span + postW * 0.45), p.y - midY), vec2(postW * 0.68, curH * 0.5), 0.012);
  // Brass pulley wheel mounted on the right eave corner (aligned cleanly with hoistRope top).
  float pulleyR = 0.105 * wScale;
  vec2 pulP = p - vec2(span + postW * 1.45, topY - eaveHH * 0.25);
  float dPulley = length(pulP) - pulleyR;
  // Wall rope cleat right below the pulley at sill height.
  vec2 cleatP = p - vec2(span + postW * 1.35, sillY + 0.08 * rz);
  float dCleat = sBoxS(cleatP, vec2(0.045 * wScale, 0.065 * wScale), 0.015);

  float dFrame = min(min(dEave, dSill), min(dOuterPost, min(dPulley, dCleat)));
  float dSlatsAll = 9.0;
  float slatBotY = sillY;
  float slatLocalX = 0.0;
  float slatBotEdge = 0.0;

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float live = fi < cnt ? 1.0 : 0.0;
    float cx = -span + pitch * (fi + 0.5);
    float delay = (fi / max(cnt, 1.0)) * 0.16;
    float bProg = clamp((p_prog - delay) / max(1.0 - delay, 0.2), 0.0, 1.0);
    float lift = 1.0 - (1.0 - bProg) * (1.0 - bProg);
    float moving = smoothstep(0.0, 0.08, bProg) * (1.0 - smoothstep(0.88, 1.0, bProg));
    float jitterX = sin(T * 36.0 + fi * 4.1) * 0.012 * p_rattle * moving;

    float hasDiv = (fi + 1.0) < cnt ? 1.0 : 0.0;
    float divX = -span + pitch * (fi + 1.0);
    float dDiv = sBoxS(p - vec2(divX, midY), vec2(postW * 0.58, curH * 0.5), 0.01) + (1.0 - hasDiv) * 9.0;
    dFrame = min(dFrame, dDiv);

    float curBot = sillY + (fullTopY - sillY) * 0.78 * lift;
    float curTop = topY - eaveHH * 0.85;
    float sHH = max((curTop - curBot) * 0.5, 0.0);
    float sVis = live * step(0.018, sHH);
    float dSlat = sBoxS(p - vec2(cx + jitterX, (curBot + curTop) * 0.5), vec2(bayHW, max(sHH, 0.005)), 0.01) + (1.0 - sVis) * 9.0;
    if (dSlat < dSlatsAll) {
      dSlatsAll = dSlat;
      slatBotY = curBot;
      slatLocalX = (p.x - cx) / max(bayHW, 0.02);
      slatBotEdge = 1.0 - smoothstep(0.0, 0.08, p.y - curBot);
    }
  }

  float dAll = min(dFrame, dSlatsAll);
  float cov = fillw(dAll, 0.24);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.3 * halo(max(dAll, 0.0), 0.1) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  float onSlats = step(dSlatsAll, dFrame + 0.002);
  float onPulley = step(min(dPulley, dCleat), min(dEave, min(dSill, dOuterPost)) + 0.002) * (1.0 - onSlats);
  float onEaveOrSill = step(min(dEave, dSill), dOuterPost + 0.002) * (1.0 - onSlats) * (1.0 - onPulley);

  float slatPhase = (p.y - slatBotY) * 14.5;
  float slatStep = fract(slatPhase);
  float slatGroove = 1.0 - smoothstep(0.06, 0.2, slatStep);
  float slatHighlight = smoothstep(0.75, 0.94, slatStep);
  float woodGrain = vnoise(vec2(slatLocalX * 7.0, floor(slatPhase) * 3.1 + SEED * 17.0));

  vec3 slatCol = mix(c0 * 0.72, c0 * 1.08, 0.45 + 0.35 * woodGrain + 0.2 * slatHighlight);
  slatCol = mix(slatCol, c0 * 0.42, slatGroove * 0.82);
  slatCol = mix(slatCol, c1, 0.52 * slatBotEdge);
  slatCol = mix(slatCol, c2, 0.65 * slatBotEdge * (1.0 - hard * 0.2));

  // Rich accent painted eave fascia & threshold trim, plus gleaming brass pulley & cleat.
  vec3 frameCol = mix(c0 * 0.74, c1, 0.78 * onEaveOrSill + 0.28);
  float pulRing = 1.0 - smoothstep(0.01, 0.036, abs(length(pulP) - pulleyR * 0.55));
  vec3 pulCol = mix(c1, c2, 0.32 + 0.58 * pulRing);

  vec3 col = mix(frameCol, slatCol, onSlats);
  col = mix(col, pulCol, onPulley);

  float inkScale = max(1.0, 0.095 / max(postW, 0.02));
  vec3 bodyRgb = inked(col, dAll * inkScale);
  vec3 outRgb = mix(c1, c0, 0.5);
  vec3 rgb = mix(outRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Wedge of morning sunlight spreading across the stone step below the shopfront while the striped shadow
 * of the wooden slats falls away across the flagstones!
 * Padded inside uv [-0.78, +0.78] so halos never clip.
 * c0 is sunlit stone wedge (primary), c1 is falling slat shadow stripes (secondary), c2 is threshold glare (core).
 */
export const stepLight = defineShape({
  name: 'light-shop-shutter-sunrise-rise-step',
  about: 'A widening wedge of morning sunlight spreading across a stone step as shutter slat shadows retreat.',
  thin: '',
  params: { spread: 0.0, recede: 0.0, mouthW: 0.58, shadowOut: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
  float sp = clamp(p_spread, 0.0, 1.0);
  float rec = clamp(p_recede, 0.0, 1.0);
  float eff = sp * (1.0 - rec);
  if (eff < 0.025) return vec4(c0, 0.0);

  vec2 q = vec2(uv.x, uv.y - 0.58);
  float lenY = mix(0.08, 1.18, eff);
  float fy = clamp(-q.y / max(lenY, 0.05), 0.0, 1.2);
  float halfW = mix(p_mouthW, min(0.76, p_mouthW + 0.24 * eff), clamp(fy, 0.0, 1.0));
  float dSide = abs(q.x) - halfW;
  float dTop = q.y - 0.03 * smoothstep(0.0, 0.25, eff);
  float dBot = -q.y - lenY;
  float d = max(dSide, max(dTop, dBot));

  float cov = fillw(d, 0.3);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.44 * halo(max(d, 0.0), 0.14) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  float stoneX = 1.0 - smoothstep(0.012, 0.035, abs(fract(q.x * 2.6 + 0.5) - 0.5));
  float stoneY = 1.0 - smoothstep(0.012, 0.035, abs(fract(q.y * 3.0) - 0.5));
  float joints = clamp(max(stoneX, stoneY) * 0.32, 0.0, 0.35);

  float shadowFront = clamp(p_shadowOut, 0.0, 1.0);
  float inShadowZone = smoothstep(shadowFront * 0.9 - 0.12, shadowFront * 0.9 + 0.18, fy);
  float slatBars = smoothstep(0.35, 0.65, sin(fy * 22.0 - shadowFront * 12.0) * 0.5 + 0.5);
  float shadowMask = inShadowZone * (0.48 + 0.52 * slatBars) * (1.0 - smoothstep(0.78, 1.0, shadowFront));
  shadowMask = mix(shadowMask, step(0.42, shadowMask), hard * 0.85);

  float threshBright = 1.0 - smoothstep(0.0, 0.38, fy);
  vec3 sunCol = mix(c0, c2, clamp(threshBright * 0.68, 0.0, 1.0));
  sunCol = mix(sunCol, c1 * 0.72, joints);
  sunCol = mix(sunCol, c1 * 0.62, shadowMask * 0.82);

  vec3 bodyRgb = inked(sunCol, d * 1.25);
  vec3 glowRgb = mix(c0, c2, 0.45);
  vec3 rgb = mix(glowRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
