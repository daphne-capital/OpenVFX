// Bespoke sweeping shaved-ice spray fan crest shape for ice.hockey-stop-ice-spray.
import { defineShape } from '../core/define.ts';

/**
 * A directional sweeping fan crest of shaved ice kicking out from turned skate blades along +x (angled upward).
 * Sculpted with billowing snow-spray crest lobes and directional frost streaks; stays cleanly inside uv [-0.86, 0.86].
 */
export const sprayFan = defineShape({
  name: 'spray-fan',
  about: 'A directional curved fan plume of shaved ice kicking out from turned skate blades with frosted ridges.',
  params: {
    reach: 0.72,
    spread: 0.85,
    lift: 0.46,
    thin: 0,
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Shift fan origin toward lower-left so the forward-up shaved-ice plume fills the quad cleanly inside [-0.86, 0.86].
  vec2 q = uv - vec2(-0.46, -0.34);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float dAng = atan(sin(ang - p_lift), cos(ang - p_lift));

  float halfSpread = clamp(p_spread * 0.56, 0.24, 1.18);
  float angNorm = clamp(abs(dAng) / max(halfSpread, 0.1), 0.0, 1.4);
  // Organic rounded plume envelope: tallest along the main kick direction, curling gracefully back at the fan edges.
  float domeEnv = sqrt(max(0.0, 1.0 - min(angNorm * angNorm * 0.72, 0.96)));
  float ridge = sin(dAng * 8.0 + PLAY * 6.2831853) * 0.065 + cos(dAng * 14.0 - PLAY * 4.3) * 0.032;
  float maxR = p_reach * (0.45 + 0.55 * domeEnv) + ridge * domeEnv;
  float minR = mix(0.05, maxR * 0.78, clamp(p_thin, 0.0, 1.0));

  float dOuter = r - maxR;
  float dInner = minR - r;
  float dEdge = (abs(dAng) - halfSpread) * max(r, 0.18);
  float d = max(max(dOuter, dInner), dEdge);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float bandThick = maxR - minR;
  float a = 0.0;
  if (EDGE < 0.2) {
    a = fill(d) * step(max(0.035, 1.25 * px), bandThick);
  } else {
    a = max(fill(d), EDGE * 0.48 * p_bloom * halo(max(d, 0.0), 0.095));
  }

  // Bright frosted crest along the leading spray edge, deeper ice-blue shade near the blade base, accent streaks.
  float rFrac = clamp((r - minR) / max(bandThick, 0.02), 0.0, 1.0);
  float streaks = 0.5 + 0.5 * sin(dAng * 16.0 + r * 5.5 + PLAY * 6.2831853);
  vec3 body = mix(c1, c0, 0.34 + 0.66 * smoothstep(0.05, 0.85, rFrac));
  vec3 col = mix(body, c2, 0.55 * streaks * smoothstep(0.22, 0.95, rFrac));

  float inkD = d * max(1.0, 0.1 / max(bandThick * 0.5, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
