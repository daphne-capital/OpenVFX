// Bespoke flask mouth and rolling vapour collar shapes for smoke.vacuum-flask-train-tea.
import { defineShape } from '../core/define.ts';

/**
 * Brushed steel vacuum-flask mouth viewed at a gentle perspective tilt, with a spinning metallic cap-twist glint
 * around its rim and warm rising steam light in the open throat.
 */
export const flaskMouth = defineShape({
  name: 'flask-mouth',
  about: 'Tilted steel vacuum-flask mouth with a twisting rim glint and warm open throat.',
  params: {
    radius: 0.72,
    width: 0.14,
    twist: 0,
    tilt: 1.85,
    bloom: 0.8,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * p_tilt);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float w = p_width * 0.5;
  float dr = r - p_radius;
  float dRim = abs(dr) - w;
  float dWell = r - (p_radius - w * 0.5);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float aRim = 0.0;
  float aWell = 0.0;
  if (EDGE < 0.2) {
    float minFlat = max(0.016, 1.05 * px);
    aRim = stroke(dr, max(w, 0.9 * PIXEL)) * step(minFlat, w);
    aWell = 0.0;
  } else {
    aRim = max(fill(dRim), EDGE * 0.48 * p_bloom * halo(max(dRim, 0.0), p_width * 1.3 + 0.02));
    aWell = fill(dWell) * 0.42;
  }

  // Spinning metallic glint arc as the steel cap twists off.
  float glintArc = pow(0.5 + 0.5 * cos(ang * 2.0 - p_twist), 3.0);
  vec3 rimCol = mix(c0, c2, 0.65 * glintArc);
  vec3 wellCol = mix(c1, c2, 0.35 * clamp(1.0 - r / max(p_radius, 0.01), 0.0, 1.0));
  float rimPick = step(dRim, dWell + 0.02);
  vec3 col = mix(wellCol, rimCol, rimPick);

  float d = min(dRim, dWell);
  float inkD = dRim * max(1.0, 0.12 / max(w, 1e-4));
  float a = max(aRim, aWell);
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * Organic multi-lobed vapour collar rolling outward over the open flask rim, catching the carriage window light
 * along one side as it swells and thins away.
 */
export const steamCollar = defineShape({
  name: 'steam-collar',
  about: 'Scalloped rolling vapour collar that billows over a flask rim and thins into the air.',
  params: {
    radius: 0.68,
    width: 0.24,
    lobes: 6,
    lobeAmp: 0.09,
    spin: 0,
    tilt: 1.55,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * p_tilt);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float puff = sin(ang * p_lobes + p_spin + PLAY * 6.2831853) * p_lobeAmp
    + cos(ang * (p_lobes - 2.0) - p_spin * 0.7) * (p_lobeAmp * 0.45);
  float targetR = p_radius + puff;
  float w = p_width * 0.5;
  float dr = r - targetR;
  float d = abs(dr) - w;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float a = 0.0;
  if (EDGE < 0.2) {
    float minFlat = max(0.025, 1.3 * px);
    a = stroke(dr, max(w, 0.95 * PIXEL)) * step(minFlat, w);
  } else {
    a = max(fill(d), EDGE * 0.58 * p_bloom * halo(max(d, 0.0), p_width * 1.45 + 0.03));
  }

  // Sunlit window catch along upper-right side, deeper warm vapour shade on the underside.
  float lightSide = smoothstep(-0.6, 0.7, uv.x * 0.7 + uv.y * 0.9);
  vec3 baseCol = mix(c1, c0, 0.35 + 0.65 * lightSide);
  vec3 col = mix(baseCol, c2, 0.42 * lightSide * clamp(1.0 - abs(dr) / max(w, 0.01), 0.0, 1.0));
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
