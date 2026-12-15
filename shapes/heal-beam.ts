// Healing beam shape: a soft, gentle, wavy tether running between two characters, with flowing healing crests and
// seamless slackening and sagging when stopped.
import { defineShape } from '../core/define.ts';

/**
 * A soft, gently swaying ribbon between (-len/2, 0) and (+len/2, 0) in effect units. Both ends are pinned so it stays
 * seated in the healer and ally rings while the body sways slowly and carries luminous crests from left to right.
 * Multiply `sag` from 1 to 2 and `width` down to 0 via `close.p` on stop so the tether slackens, sags and thins away
 * cleanly in every art style with no jump or ghost.
 */
export const healTether = defineShape({
  name: 'heal-tether',
  about: 'A soft wavy healing tether with flowing crests that slackens and sags on stop.',
  params: {
    len: 3.2,
    width: 0.36,
    wave: 0.24,
    waves: 1.5,
    sway: 2,
    phase: 0,
    flow: 5,
    flowOff: -0.1,
    sag: 1,
    sagDepth: 0.45,
    reach: 1,
    bloom: 1,
  },
  glsl: `float tetherY(float s) {
  float pin = sin(s * 3.14159265);
  float tp = U * p_sway + p_phase;
  float a1 = s * 6.2831853 * p_waves - tp * 6.2831853;
  float a2 = s * 3.14159265 + tp * 3.14159265 + 1.3;
  float sway = pin * p_wave * (0.72 * sin(a1) + 0.28 * sin(a2));
  float slack = max(0.0, p_sag - 1.0);
  float droop = -pin * p_sagDepth * (0.1 + 0.9 * slack);
  return sway + droop;
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfWBase = p_width * 0.5;
  if (halfWBase / max(SIZE.y, 0.001) < 0.65 * px || p_reach <= 0.002) return vec4(0.0);

  vec2 pos = uv * SIZE;
  float L = max(p_len, 0.05);
  float sRaw = (pos.x + 0.5 * L) / L;
  float s = clamp(sRaw, 0.0, 1.0);

  // A steep tangent extends far beyond a tight bend. Use the nearest point on
  // the finite ribbon for both the stroke and halo, including its rounded tips.
  // Only nearby bends can contribute. Centre the sampling window on this
  // fragment, covering the full stroke plus room for the glow on either side.
  float span = min(0.5 * p_reach, min(0.45 / p_waves, (halfWBase * 1.4 + 0.08) / L));
  float first = clamp(s - span, 0.0, max(p_reach - 2.0 * span, 0.0));
  vec2 start = vec2((first - 0.5) * L, tetherY(first));
  float best = dot(pos - start, pos - start);
  for (int i = 1; i <= 8; i++) {
    float t = first + span * float(i) * 0.25;
    vec2 endPt = vec2((t - 0.5) * L, tetherY(t));
    vec2 line = endPt - start;
    float h = clamp(dot(pos - start, line) / max(dot(line, line), 1e-8), 0.0, 1.0);
    vec2 delta = pos - start - line * h;
    best = min(best, dot(delta, delta));
    start = endPt;
  }
  float dist = sqrt(best);

  // Flowing energy crests travel from healer (s = 0) to ally (s = 1), speeding up slightly near the ally.
  float crestArg = (s - 1.0 + 0.25 * (s * s - 1.0)) * 12.56637 - (U * p_flow + p_flowOff) * 6.2831853 + 1.5707963;
  float crest = 0.5 + 0.5 * sin(crestArg);
  float endTaper = 0.68 + 0.32 * smoothstep(0.0, 0.14, s) * (1.0 - smoothstep(0.86, 1.0, s));
  float halfW = halfWBase * endTaper * (0.88 + 0.16 * crest);
  float halfWUv = halfW / max(SIZE.y, 0.001);
  if (halfWUv < 0.65 * px) return vec4(0.0);

  float d = (dist - halfW) / max(SIZE.y, 0.001);
  // Keep edge softness proportional to the ribbon's own thickness so thin tethers stay crisp.
  float body = fillw(d, clamp(halfWUv * 4.5, 0.14, 0.75));

  // Soft outer glow on glowing themes, fading well before the quad border so it is never clipped.
  float edgeMask = (1.0 - smoothstep(0.82, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.97, abs(uv.y)));
  float haloR = max(halfWUv * 2.4, 0.12);
  float glowA = EDGE * 0.6 * p_bloom * halo(max(d, 0.0), haloR) * edgeMask;
  float alpha = max(body, glowA);
  if (alpha < 0.002) return vec4(0.0);

  // Inner luminous filament and flowing healing crests: c0 body (good), c1 hot core, c2 gentle secondary sheen.
  float coreBand = 1.0 - smoothstep(0.0, max(halfW * 0.58, 0.001), dist);
  float shimmer = crest * crest * smoothstep(0.04, 0.22, s);
  vec3 inner = mix(c0, c2, 0.18 * shimmer);
  inner = mix(inner, c1, coreBand * (0.38 + 0.34 * crest));
  // Scale ink distance on thin bands so flat themes keep a coloured centre inside a clean outline.
  float inkD = d * max(1.0, 0.09 / max(halfWUv, 0.001));
  vec3 solidRgb = inked(inner, inkD);
  vec3 rgb = mix(c0, solidRgb, clamp(body / max(alpha, 0.001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
