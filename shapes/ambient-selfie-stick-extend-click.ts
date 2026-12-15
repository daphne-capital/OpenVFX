// Shape for ambient.selfie-stick-extend-click: a bold stepped telescoping selfie stick with ribbed
// grip handle, thumb unlock button, sequentially snapping metallic tubes, crisp locking collars and tip phone clamp.
import { defineShape } from '../core/define.ts';

/**
 * A directional telescoping selfie stick along +x (uv.x from -0.84 handle butt to +0.70 full tip).
 * c0: metallic telescoping shaft & collar rings (primary), c1: ribbed grip handle & shaded underside (secondary),
 * c2: longitudinal metallic sun-sheen & joint lock glints (core).
 */
export const telescopingStick = defineShape({
  name: 'ambient-telescoping-stick',
  about:
    'A bold stepped telescoping selfie stick with ribbed grip handle, sequential snapping tubes, locking collars and a spring-loaded tip phone clamp.',
  params: {
    /** Overall extension progress 0 (folded) .. 1 (fully extended). */
    ext: 1,
    /** Number of telescoping segments (2..6). */
    segments: 4,
    /** Shaft and handle thickness multiplier. */
    width: 1,
    /** Tip phone cradle clamp scale multiplier. */
    clampSize: 1,
    /** Joint lock glint intensity multiplier. */
    glint: 1,
    /** Overall thickness scale (shrinks cleanly to 0 at end for flat themes). */
    thick: 1,
    /** Aspect ratio of quad (width / height) for circular pivot and uniform rounding. */
    ratio: 2.5,
  },
  thin: 'thick',
  glsl: `float sdCapBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - max(b - vec2(r), vec2(0.0));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  if (p_thick <= 0.02) return vec4(0.0);
  // Work in isotropic coordinates where x spans [-ratio, +ratio] and y spans [-1, +1].
  float rat = max(p_ratio, 1.0);
  vec2 p = vec2(uv.x * rat, uv.y);

  float n = clamp(floor(p_segments + 0.5), 2.0, 6.0);
  float wScale = clamp(p_width, 0.45, 2.0) * p_thick;
  float handleH = max(0.24 * wScale, PIXEL * 1.6);
  float tubeBaseH = max(0.16 * wScale, PIXEL * 1.25);

  float xStart = -0.84 * rat;
  float xHandleEnd = -0.54 * rat;
  float maxTravel = 1.04 * rat;
  float segFullLen = maxTravel / n;

  // Ergonomic ribbed grip handle at the base, with a crisp thumb unlock button & rear wrist-strap lug.
  vec2 hCenter = vec2(0.5 * (xStart + xHandleEnd), 0.0);
  float dHandle = sdCapBox(p - hCenter, vec2(0.5 * (xHandleEnd - xStart), handleH), handleH * 0.42);
  vec2 btnPos = vec2(xHandleEnd - 0.1 * rat, handleH * 0.96);
  float dBtn = sdCapBox(p - btnPos, vec2(0.048 * rat, handleH * 0.34), handleH * 0.14);
  float dGrip = min(dHandle, dBtn);

  // Tactile grip ribs along the handle sleeve.
  float gripGroove = step(xStart + 0.05 * rat, p.x) * step(p.x, xHandleEnd - 0.16 * rat)
    * smoothstep(0.55, 0.92, sin((p.x - xStart) * 24.0));

  // Sequentially extending stepped telescoping segments (6 fixed steps, WGSL-portable).
  float curX = xHandleEnd;
  float dTubes = 10.0;
  float dCollars = 10.0;
  float glintFlash = 0.0;
  float tubeHalfH = tubeBaseH;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float segOn = step(fi + 0.5, n);
    // Sequential snap-out per segment with crisp cubic deceleration.
    float localU = clamp(p_ext * n - fi, 0.0, 1.0);
    float eased = 1.0 - pow(1.0 - localU, 3.0);
    float segLen = segFullLen * (0.06 + 0.94 * eased) * segOn;
    // Noticeable telescoping step-down from base tube to tip tube.
    float h = max(tubeBaseH * (1.0 - 0.135 * fi), PIXEL * 1.0);

    float midX = curX + segLen * 0.5;
    float dSeg = sdCapBox(p - vec2(midX, 0.0), vec2(max(segLen * 0.5 + 0.015, 0.01), h), h * 0.32);
    // Crisp raised metallic locking collar band right at each joint seam.
    float collarW = max(0.046 * wScale, PIXEL * 1.0);
    float dCol = sdCapBox(p - vec2(curX, 0.0), vec2(collarW, h * 1.36), collarW * 0.35);

    if (segOn > 0.5) {
      if (dSeg < dTubes) {
        dTubes = dSeg;
        tubeHalfH = h;
      }
      dCollars = min(dCollars, dCol);
      // Freshly locked joint catches a sharp sun-glint flash right as localU completes.
      float lockWindow = smoothstep(0.58, 0.95, localU) * (1.0 - smoothstep(0.95, 1.0, localU) * 0.35);
      float jointDist = length(p - vec2(curX, 0.0));
      glintFlash = max(glintFlash, lockWindow * exp(-jointDist * jointDist * 18.0) * p_glint);
    }
    curX += segLen;
  }

  // Bold spring-loaded phone cradle clamp riding on the extending tip (curX): thumbscrew pivot + C-frame + upper/lower jaws.
  float cScale = clamp(p_clampSize, 0.45, 2.0) * p_thick;
  float pivotR = max(0.125 * cScale, PIXEL * 1.15);
  float dPivot = length(p - vec2(curX + pivotR * 0.35, 0.0)) - pivotR;

  vec2 cp = p - vec2(curX + pivotR * 1.55, 0.0);
  float jawH = min(0.46 * cScale, 0.78);
  float jawW = 0.145 * cScale;
  float spine = sdCapBox(cp - vec2(-jawW * 0.52, 0.0), vec2(jawW * 0.48, jawH), jawW * 0.25);
  float jaws = sdCapBox(vec2(cp.x - jawW * 0.2, abs(cp.y) - jawH + jawW * 0.44), vec2(jawW * 1.05, jawW * 0.48), jawW * 0.24);
  float dClamp = min(dPivot, min(spine, jaws));

  float dMetal = min(dTubes, min(dCollars, dClamp));
  float dAll = min(dGrip, dMetal);

  float solid = fillw(dAll, 0.24);
  float edgeFade = 1.0 - smoothstep(0.9, 0.995, max(abs(uv.x), abs(uv.y)));
  float haloA = EDGE * (0.36 + 0.52 * glintFlash) * halo(max(dAll, 0.0), 0.15 + 0.08 * p_glint) * edgeFade;

  float isGrip = 1.0 - smoothstep(-0.012, 0.012, dGrip - dMetal);
  float isCollar = 1.0 - smoothstep(-0.01, 0.01, dCollars - min(dTubes, dClamp));
  float isClamp = 1.0 - smoothstep(-0.01, 0.01, dClamp - min(dTubes, dCollars));

  // Cylindrical sun-sheen highlight running cleanly along the upper third of the handle and metallic tubes.
  float cylY = clamp((p.y / max(isGrip > 0.5 ? handleH : tubeHalfH, 0.05)) * 0.5 + 0.5, 0.0, 1.0);
  float topSheen = smoothstep(0.55, 0.85, cylY) * (1.0 - smoothstep(0.88, 1.0, cylY));
  float underShade = 1.0 - smoothstep(0.05, 0.48, cylY);

  vec3 gripRgb = mix(c1 * 0.78, c1 * 1.15, topSheen * 0.55);
  gripRgb = mix(gripRgb, c0 * 0.7, gripGroove * 0.4);
  gripRgb = mix(gripRgb, c2, step(dBtn, dHandle) * 0.45);

  vec3 metalRgb = mix(c0, c1 * 0.82, underShade * 0.55);
  // Phone clamp takes a crisp contrasting trim so its silhouette reads clearly against the tip shaft.
  metalRgb = mix(metalRgb, mix(c1, c0, 0.42), isClamp * 0.55);
  metalRgb = mix(metalRgb, c2, clamp(topSheen * 0.72 + isCollar * 0.55 + glintFlash * 0.85, 0.0, 1.0));

  vec3 bodyCol = mix(metalRgb, gripRgb, isGrip);
  float inkD = dAll * max(1.0, 0.15 / max(tubeBaseH, 0.01));
  vec3 inkedBody = inked(bodyCol, inkD);

  float cover = max(solid, haloA);
  vec3 glowCol = mix(c0, c2, clamp(glintFlash * 0.82, 0.0, 1.0));
  vec3 col = mix(glowCol, inkedBody, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(col, cover);
}`,
});
