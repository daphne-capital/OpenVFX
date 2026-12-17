// Shapes for beam.light-bridge: arched bright light bridge with glowing cross-ribs, stylized standing figure
// silhouettes linked at each end, and diamond light pulses gliding across the span.
import { defineShape } from '../core/define.ts';

/**
 * An arched bridge of bright light spanning between (-len/2, 0) and (+len/2, 0) in effect units.
 * Draws a solid luminous deck curving upward by `arch`, periodic glowing cross-ribs stepping across the span,
 * a bright core spine (c2), primary deck body (c0), and secondary structural ribs and rim bands (c1).
 */
export const lightBridgeSpan = defineShape({
  name: 'light-bridge-span',
  about: 'An arched bridge of bright light with glowing cross-ribs, inner core spine and clean flat-theme edges.',
  params: {
    len: 2.4,
    width: 0.36,
    arch: 0.46,
    ribs: 9,
    flow: 2,
    phase: 0,
    reach: 1,
    bloom: 1,
  },
  glsl: `float bridgeY(float s) {
  return p_arch * (sin(s * 3.14159265) - 0.45);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfWBase = p_width * 0.5;
  if (halfWBase / max(SIZE.y, 0.001) < 0.6 * px || p_reach <= 0.005) return vec4(0.0);

  vec2 pos = uv * SIZE;
  float L = max(p_len, 0.1);
  float sRaw = (pos.x + 0.5 * L) / L;
  float s = clamp(sRaw, 0.0, 1.0);

  // Sample a small local window along the finite arch curve (8 segments max) for exact perpendicular distance.
  float win = min(0.5 * p_reach, max(0.08, (halfWBase * 1.8 + p_arch * 0.25 + 0.12) / L));
  float s0 = clamp(s - win, 0.0, max(p_reach - 2.0 * win, 0.0));
  float s1 = min(p_reach, s0 + 2.0 * win);
  float ds = (s1 - s0) * 0.125;

  vec2 a = vec2((s0 - 0.5) * L, bridgeY(s0));
  float bestD2 = dot(pos - a, pos - a);
  float bestS = s0;
  float bestSigned = pos.y - a.y;

  for (int i = 1; i <= 8; i++) {
    float ts = s0 + ds * float(i);
    vec2 b = vec2((ts - 0.5) * L, bridgeY(ts));
    vec2 ab = b - a;
    float h = clamp(dot(pos - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
    vec2 diff = pos - a - ab * h;
    float d2 = dot(diff, diff);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestS = mix(ts - ds, ts, h);
      vec2 nrm = normalize(vec2(-ab.y, ab.x) + vec2(0.0, 1e-6));
      bestSigned = dot(diff, nrm);
    }
    a = b;
  }

  float dist = sqrt(bestD2);
  // Bridge widens gracefully across the middle and sockets cleanly at the two ends.
  float endCap = 0.72 + 0.28 * sin(bestS * 3.14159265);
  // Standing shimmer wave travelling smoothly across the span (integer cycles for seamless loop).
  float wave = 0.5 + 0.5 * sin((bestS * 3.0 - (U * p_flow + p_phase)) * 6.2831853);
  float halfW = halfWBase * endCap * (0.92 + 0.12 * wave);
  float halfWUv = halfW / max(SIZE.y, 0.001);
  if (halfWUv < 0.6 * px) return vec4(0.0);

  // Subtle stepped light-rib planks projecting gently from the deck edges for an architectural light-bridge silhouette.
  float ribCoord = bestS * p_ribs;
  float ribCell = abs(fract(ribCoord) - 0.5) * 2.0;
  float ribEndMask = smoothstep(0.05, 0.14, bestS) * (1.0 - smoothstep(0.86, 0.95, bestS));
  float ribFlare = (1.0 - smoothstep(0.16, 0.48, ribCell)) * ribEndMask;
  float effHalfW = halfW * (1.0 + 0.28 * ribFlare);

  float d = (dist - effHalfW) / max(SIZE.y, 0.001);
  float body = fillw(d, clamp(halfWUv * 3.8, 0.14, 0.72));

  // Soft outer light bloom only on soft themes, faded cleanly well inside quad bounds.
  float edgeMask = (1.0 - smoothstep(0.80, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.78, 0.96, abs(uv.y)));
  float haloR = max(halfWUv * 2.6, 0.14);
  float glowA = EDGE * 0.68 * p_bloom * halo(max(d, 0.0), haloR) * edgeMask;
  float alpha = max(body, glowA);
  if (alpha < 0.002) return vec4(0.0);

  // Interior shading: c1 (secondary) forms strong outer bevel rails & stepped cross-ribs;
  // c0 (primary) forms the bright luminous deck body; c2 (core) runs as a radiant central light spine + rib glints.
  float fracR = abs(bestSigned) / max(effHalfW, 0.001);
  float outerBand = smoothstep(0.48, 0.74, fracR);
  float ribStripe = (1.0 - smoothstep(0.14, 0.40, ribCell)) * ribEndMask;
  float secMix = clamp(max(outerBand * 0.94, ribStripe * 0.82), 0.0, 1.0);

  // Bright central spine and shimmer crest
  float spine = 1.0 - smoothstep(0.0, 0.34, fracR);
  float coreMix = clamp(spine * (0.64 + 0.34 * wave) + ribStripe * (0.28 * wave + 0.22 * spine), 0.0, 1.0);

  vec3 inner = mix(c0, c1, secMix);
  inner = mix(inner, c2, coreMix);

  float inkD = d * max(1.0, 0.095 / max(halfWUv, 0.001));
  vec3 solidRgb = inked(inner, inkD);
  vec3 rgb = mix(c0, solidRgb, clamp(body / max(alpha, 0.001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * A stylized radiant standing human figure silhouette facing toward the bridge (facing = +1 right, -1 left).
 * Head, shoulders, torso, lower robe/legs and an outstretched hand reaching into the bridge anchor, with a
 * glowing chest crest. Painted with c0 (secondary silhouette), c1 (primary luminous rim), c2 (accent/core heart).
 */
export const linkedFigure = defineShape({
  name: 'linked-figure',
  about: 'A stylized luminous standing figure silhouette reaching toward a light bridge.',
  thin: '',
  params: {
    facing: 1,
    glowAmt: 1,
    pulse: 0,
    bloom: 1,
  },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  // Mirror horizontally by facing (+1 faces right toward +x, -1 faces left toward -x),
  // and use aspect-corrected coordinates so head and limbs keep crisp circular proportions.
  float asp = SIZE.x / max(SIZE.y, 0.001);
  vec2 q = vec2(uv.x * p_facing * asp, uv.y);

  // Head
  float dHead = length(q - vec2(0.0, 0.57)) - 0.17;
  // Neck
  float dNeck = sdSeg(q, vec2(0.0, 0.41), vec2(0.0, 0.30), 0.074);
  // Shoulders & upper torso
  float dShoulders = sdSeg(q, vec2(-0.20, 0.25), vec2(0.20, 0.24), 0.12);
  float dTorso = sdSeg(q, vec2(0.0, 0.24), vec2(0.0, -0.15), 0.162);
  // Standing legs in a grounded heroic stance (sturdy enough to read crisply on pixel grids)
  float dLegL = sdSeg(q, vec2(-0.08, -0.13), vec2(-0.15, -0.75), 0.094);
  float dLegR = sdSeg(q, vec2(0.08, -0.13), vec2(0.15, -0.75), 0.094);
  // Outstretched arm reaching forward toward the light bridge anchor
  float dArmF = sdSeg(q, vec2(0.16, 0.22), vec2(0.45, 0.16), 0.078);
  // Back arm resting calmly at side
  float dArmB = sdSeg(q, vec2(-0.19, 0.21), vec2(-0.30, -0.15), 0.074);

  float dBody = smin(dHead, dNeck, 0.04);
  dBody = smin(dBody, dShoulders, 0.055);
  dBody = smin(dBody, dTorso, 0.065);
  dBody = smin(dBody, dLegL, 0.045);
  dBody = smin(dBody, dLegR, 0.045);
  dBody = smin(dBody, dArmF, 0.045);
  dBody = smin(dBody, dArmB, 0.045);

  float bodyCov = fillw(dBody, 0.24);
  float edgeMask = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));
  float haloCov = EDGE * 0.62 * p_bloom * p_glowAmt * halo(max(dBody, 0.0), 0.20) * edgeMask;
  float alpha = max(bodyCov, haloCov);
  if (alpha < 0.002) return vec4(0.0);

  // Luminous rim facing the light bridge (q.x > 0) + radiant chest/hand crest where the bridge links in.
  float facingLight = smoothstep(-0.18, 0.26, q.x);
  float rim = (1.0 - smoothstep(0.0, 0.13, abs(dBody))) * (0.50 + 0.50 * facingLight);
  float handCrest = 1.0 - smoothstep(0.04, 0.25, length(q - vec2(0.36, 0.17)));
  float chestCrest = 1.0 - smoothstep(0.05, 0.24, length(q - vec2(0.06, 0.18)));
  float crest = max(handCrest, chestCrest * 0.85) * (0.76 + 0.24 * p_pulse);

  vec3 col = mix(c0, c1, clamp(rim * 0.85 + facingLight * 0.36, 0.0, 1.0));
  col = mix(col, c2, clamp(crest * 0.92, 0.0, 1.0));

  vec3 solidRgb = inked(col, dBody);
  vec3 rgb = mix(c1, solidRgb, clamp(bodyCov / max(alpha, 0.001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * A bright diamond light pulse gliding along the bridge arch.
 * Uses c0 (accent outer aura), c1 (primary body) and c2 (core heart).
 */
export const bridgePulse = defineShape({
  name: 'bridge-pulse',
  about: 'A sleek diamond-chevron pulse of light travelling along an arched bridge.',
  thin: '',
  params: {
    rx: 0.64,
    ry: 0.36,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv / max(vec2(p_rx, p_ry), vec2(0.02));
  // Faceted diamond-lozenge silhouette that reads clearly even at pixel resolution.
  vec2 a = abs(p);
  float dNorm = (a.x * 0.82 + a.y * 0.95) - 0.82;
  float dRound = length(p) - 0.88;
  float d = mix(dNorm, dRound, 0.32) * min(p_rx, p_ry);

  float body = fillw(d, max(min(p_rx, p_ry) * 0.75, 0.12));
  float edgeMask = (1.0 - smoothstep(0.76, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float glowA = EDGE * 0.68 * p_bloom * halo(max(d, 0.0), 0.20) * edgeMask;
  float alpha = max(body, glowA);
  if (alpha < 0.002) return vec4(0.0);

  float r = length(p);
  float mid = 1.0 - smoothstep(0.22, 0.82, r);
  float hot = 1.0 - smoothstep(0.0, 0.44, r);
  vec3 col = mix(c0, c1, mid);
  col = mix(col, c2, hot);

  vec3 solidRgb = inked(col, d);
  vec3 rgb = mix(c0, solidRgb, clamp(body / max(alpha, 0.001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
