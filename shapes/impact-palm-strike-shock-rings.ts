// Shapes for impact.palm-strike-shock-rings: a bowed rope-weave impact imprint and forward-punching pressure shock rings.
import { defineShape } from '../core/define.ts';

/**
 * An upright elliptical palm-impact pressure imprint scored with bowed rope-fibre tension arcs.
 * Higher p_slack bows the horizontal wrap arcs farther outward around the sunken palm-heel core.
 * c0 is the bowed rope-wrap tension arcs (accent), c1 the sunken palm indentation (secondary), c2 the strike lip (core).
 */
export const makiwaraRopeImpact = defineShape({
  name: 'makiwara-rope-impact',
  about: 'An upright elliptical palm-heel impact imprint with horizontal rope-fibre tension arcs that bow outward.',
  thin: 'strength',
  params: {
    dip: 0.9,
    slack: 1.0,
    strength: 1.0,
    cords: 5.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float str = clamp(p_strength, 0.0, 1.0);
  float minStr = mix(0.12, 0.02, step(0.2, EDGE));
  float visible = step(minStr, str);

  float slackAmt = clamp(p_slack, 0.2, 2.0);
  // Upright narrow perspective ellipse matching the strike plane (no boxy corners).
  float rx = 0.34 * (0.42 + 0.58 * str);
  float ry = 0.78 * (0.42 + 0.58 * str);
  // Subtle backward bow along -x where the palm heel pushes the wrapped surface inward.
  float bowX = -0.14 * slackAmt * p_dip * exp(-uv.y * uv.y * 3.2);
  vec2 q = vec2(uv.x - bowX, uv.y);

  vec2 ell = vec2(q.x / max(rx, 0.04), q.y / max(ry, 0.04));
  float elLen = length(ell);
  float gradLen = max(length(vec2(ell.x / max(rx, 0.04), ell.y / max(ry, 0.04))), 1e-4);
  float dOval = elLen < 0.01 ? -min(rx, ry) : (elLen - 1.0) * elLen / gradLen;

  // Inner sunken palm-heel core ring inside the tension arcs.
  vec2 dipEll = vec2(q.x / max(rx * 0.55, 0.03), q.y / max(ry * 0.42, 0.03));
  float dipLen = length(dipEll);
  float dipGrad = max(length(vec2(dipEll.x / max(rx * 0.55, 0.03), dipEll.y / max(ry * 0.42, 0.03))), 1e-4);
  float dDip = dipLen < 0.01 ? -min(rx * 0.55, ry * 0.42) : (dipLen - 1.0) * dipLen / dipGrad;

  // Bowed horizontal rope-fibre tension bands across the upright impact ellipse.
  float cordCount = clamp(p_cords, 4.0, 8.0);
  float cordPhase = (uv.y + sign(uv.y) * 0.07 * slackAmt * p_dip * exp(-abs(uv.x) * 4.0)) * cordCount * 3.1415926;
  float cordBand = 0.5 + 0.5 * cos(cordPhase);
  float cordGap = smoothstep(0.18, 0.45, cordBand);

  float borderSafe = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));
  float outerCov = fillw(dOval, max(rx * 0.8, 0.08)) * visible * borderSafe * step(1.4 * px, rx);
  // Carve subtle rope-cord grooves around the outer crescent while keeping the central palm core solid.
  float inCore = 1.0 - smoothstep(-0.02, 0.04, dDip);
  float carved = mix(outerCov * (0.35 + 0.65 * cordGap), outerCov, max(inCore, 1.0 - step(0.2, EDGE) * 0.5));
  float solidCov = mix(outerCov, carved, 0.75);

  float bloom = EDGE * 0.48 * halo(max(dOval, 0.0), 0.14) * str * borderSafe * visible;
  float cover = max(solidCov, bloom);

  vec3 ropeCol = mix(c1, c0, 0.25 + 0.75 * smoothstep(0.25, 0.8, cordBand));
  float dipRim = 1.0 - smoothstep(0.0, 0.075, abs(dDip));
  vec3 padCol = mix(ropeCol, mix(c1, c0, 0.22), inCore * 0.78);
  padCol = mix(padCol, c2, dipRim * (0.55 + 0.45 * EDGE) * p_dip);

  float inkD = dOval * max(1.0, 0.095 / max(rx, 1e-4));
  vec3 solidRgb = inked(padCol, inkD);
  vec3 finalRgb = mix(c0, solidRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Staggered perspective-foreshortened elliptical pressure rings punching forward along +x from a palm strike.
 * True gradient-normalized ellipse SDF gives uniform visual line thickness in neon, toon and pixel themes.
 * c0 is the leading shock hoop (primary), c1 the trailing pressure band & wake (secondary), c2 the hot pressure lip (core).
 */
export const palmShockRings = defineShape({
  name: 'palm-shock-rings',
  about: 'A forward-cascading sequence of perspective-tilted elliptical palm-strike pressure shock rings.',
  thin: 'width',
  params: {
    progress: 0.35,
    rings: 3,
    width: 0.12,
    slack: 1.0,
    stretch: 2.25,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float count = clamp(floor(p_rings + 0.5), 1.0, 6.0);
  float slackAmt = clamp(p_slack, 0.2, 2.0);
  // Crisp flat-theme cutoff: never breaks into hairline dots, while keeping pixel art rings bold.
  float minThick = mix(max(1.25 * px, 0.015), 0.55 * px, step(0.2, EDGE));
  float borderSafe = (1.0 - smoothstep(0.84, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));

  float minD = 10.0;
  float bestW = 0.025;
  float bestSec = 0.0;
  float bestCore = 0.0;
  float glowSum = 0.0;
  float anyAlive = 0.0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi < count) {
      float frac = fi / max(count - 1.0, 1.0);
      float delay = frac * 0.26;
      float localU = clamp((p_progress - delay) / max(1.0 - delay, 0.28), 0.0, 1.0);
      float lifeGate = step(0.005, localU) * step(localU, 0.96);
      float easeOut = 1.0 - (1.0 - localU) * (1.0 - localU) * (1.0 - localU);

      // Ring centre punches forward along +x from near -0.74 toward +0.66.
      float cx = mix(-0.74, 0.66 - 0.18 * frac, easeOut);
      float ry = mix(0.22, 0.78 - 0.09 * frac, easeOut);
      float rx = ry / clamp(p_stretch, 1.5, 3.2);

      vec2 rel = uv - vec2(cx, 0.0);
      vec2 ell = vec2(rel.x / max(rx, 0.04), rel.y / max(ry, 0.04));
      float elLen = length(ell);
      // True Euclidean-asymptotic ellipse SDF: uniform band thickness around perimeter AND linear growth far outside.
      vec2 normGrad = vec2(ell.x / max(rx, 0.04), ell.y / max(ry, 0.04));
      float gradLen = max(length(normGrad), 1e-4);
      float ang = atan(rel.y, rel.x * p_stretch);
      float flutter = 0.024 * slackAmt * sin(ang * 4.0 + localU * 6.2831853 - fi * 1.4) * (1.0 - 0.4 * localU);
      float dPerim = elLen < 0.01 ? -min(rx, ry) : (elLen - 1.0 + flutter) * elLen / gradLen;

      // Immediate punchy entry and crisp thinning exit well before localU=1.
      float enter = 0.55 + 0.45 * smoothstep(0.0, 0.12, localU);
      float exit = 1.0 - smoothstep(0.45, 0.88, localU);
      float halfW = p_width * 0.5 * enter * exit * mix(1.08, 0.84, frac);
      float ringAlive = lifeGate * step(minThick, halfW);
      float dBand = abs(dPerim) - halfW;

      if (ringAlive > 0.5) {
        anyAlive = 1.0;
        if (dBand < minD) {
          minD = dBand;
          bestW = max(halfW, 0.01);
          float odd = mod(fi, 2.0);
          float front = smoothstep(-rx * 0.75, rx * 0.75, rel.x);
          bestSec = clamp(0.25 + 0.45 * (1.0 - front) + 0.32 * odd, 0.0, 1.0);
          bestCore = clamp(front * 0.56 * (1.0 - 0.45 * localU) + (1.0 - abs(dPerim) / max(halfW, 1e-4)) * 0.34, 0.0, 1.0);
        }
        glowSum += halo(max(dBand, 0.0), halfW * 2.1 + 0.04) * exit * (0.55 + 0.45 * (1.0 - frac));
      }
    }
  }

  float solidCov = fillw(minD, max(bestW * 1.85, 0.075)) * anyAlive * borderSafe;
  float bloom = EDGE * 0.5 * clamp(glowSum, 0.0, 1.35) * borderSafe * anyAlive;
  float cover = max(solidCov, bloom);

  vec3 bandRgb = mix(c0, c1, bestSec);
  bandRgb = mix(bandRgb, c2, bestCore * (0.42 + 0.48 * EDGE));

  float inkD = minD * max(1.0, 0.13 / max(bestW, 1e-4));
  vec3 solidRgb = inked(bandRgb, inkD);
  vec3 bloomRgb = mix(c1, c0, 0.55);
  vec3 finalRgb = mix(bloomRgb, solidRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
