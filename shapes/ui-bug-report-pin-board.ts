// Custom WGSL-portable shapes for ui.bug-report-pin-board:
// 1. ticketDropShadow: soft-to-tight cast shadow beneath the falling paper bug ticket.
// 2. bugTicketCard: ruled pale paper bug ticket with header strip, bug emblem, status tag and dog-ear corner fold.
// 3. ticketPushPin: bold glossy domed pushpin with metallic collar, pin shadow and specular dome highlight.
import { defineShape } from '../core/define.ts';

export const ticketDropShadow = defineShape({
  name: 'bug-ticket-drop-shadow',
  about: 'A cast drop shadow beneath a falling paper ticket that tightens and sharpens as the ticket lands flat.',
  thin: '',
  params: {
    soften: 0.7,
    lift: 0.5,
    scale: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sc = max(p_scale, 1e-4);
  vec2 p = uv / sc;
  // Wider while airborne; tightens snugly under the card footprint as lift drops to 0.
  float spread = 0.02 + p_lift * p_soften * 0.075;
  vec2 q = abs(p) - vec2(0.54 + spread, 0.63 + spread);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.07;
  float dogEar = dot(p - vec2(0.45 + spread, -0.54 - spread), vec2(0.7071, -0.7071));
  d = max(d, dogEar);
  d *= sc;

  vec3 col = c0 * 0.72;
  if (EDGE > 0.2) {
    float blur = 0.04 + (0.04 + 0.12 * p_lift) * p_soften;
    float a = (1.0 - smoothstep(-blur * 0.4, blur, d)) * mix(0.72, 0.38, clamp(p_lift * 0.75, 0.0, 1.0));
    return vec4(col, clamp(a, 0.0, 1.0));
  }
  // Flat themes: crisp solid offset shadow with zero alpha ghosting.
  float a = fill(d);
  return vec4(inked(col, d), a);
}`,
});

export const bugTicketCard = defineShape({
  name: 'bug-ticket-card',
  about: 'A paper bug report ticket with a coloured header strip, pin dimple, bug icon, ruled lines and folded corner.',
  thin: '',
  params: {
    scale: 1,
    dip: 0,
  },
  glsl: `float sdBox2(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 1e-4);
  // Subtle squash-and-stretch dip when the ticket lands under the pin.
  vec2 p = vec2(uv.x / (sc * (1.0 + p_dip * 0.09)), uv.y / (sc * (1.0 - p_dip * 0.09)));

  float cardD = sdBox2(p, vec2(0.54, 0.63), 0.06);
  // Dog-ear cut at bottom-right corner.
  float foldLine = dot(p - vec2(0.42, -0.51), vec2(0.7071, -0.7071));
  float d = max(cardD, foldLine);

  float aa = EDGE > 0.2 ? 0.018 : max(0.008, PIXEL * 0.85);

  // Base paper fill with gentle paper tone gradient.
  float paperShade = 0.94 + 0.06 * clamp(p.y + 0.5, 0.0, 1.0);
  vec3 col = c0 * paperShade;

  // Bold top header strip painted in c1 (primary), leaving the pushpin cap (accent) to pop cleanly on top.
  float headerMask = smoothstep(0.36 - aa, 0.36 + aa, p.y);
  col = mix(col, c1, headerMask);

  // Crisp left-edge priority bar running down the margin in c1.
  float marginBar = 1.0 - smoothstep(-aa, aa, p.x + 0.47);
  col = mix(col, c1, marginBar * 0.88);

  // Horizontal divider rule beneath header strip.
  float ruleTop = 1.0 - smoothstep(0.015, 0.015 + aa, abs(p.y - 0.355));
  col = mix(col, c2 * 0.85, ruleTop * 0.8);

  // Small tack hole dimple at top center of header.
  float holeD = length(p - vec2(0.0, 0.51)) - 0.05;
  float holeMask = 1.0 - smoothstep(-aa, aa, holeD);
  col = mix(col, c2 * 0.55, holeMask);

  // Minimalist geometric bug emblem on upper-left below header (oval body + head + wing split).
  float bugBody = length(vec2((p.x + 0.27) * 1.12, (p.y - 0.14) * 0.88)) - 0.092;
  float bugHead = length(p - vec2(-0.27, 0.245)) - 0.044;
  float bugD = min(bugBody, bugHead);
  float bugMask = 1.0 - smoothstep(-aa, aa, bugD);
  col = mix(col, c2, bugMask * 0.94);

  // Ruled bug-report text lines (four crisp bars, zero loops).
  float line1 = sdBox2(p - vec2(0.14, 0.18), vec2(0.26, 0.028), 0.012);
  float line2 = sdBox2(p - vec2(0.1, 0.04), vec2(0.22, 0.025), 0.012);
  float line3 = sdBox2(p - vec2(0.02, -0.13), vec2(0.35, 0.025), 0.012);
  float line4 = sdBox2(p - vec2(-0.04, -0.28), vec2(0.29, 0.025), 0.012);
  float linesD = min(min(line1, line2), min(line3, line4));
  float linesMask = 1.0 - smoothstep(-aa, aa, linesD);
  col = mix(col, c2, linesMask * 0.9);

  // Compact severity status pill near bottom-left in c1.
  float pillD = sdBox2(p - vec2(-0.18, -0.46), vec2(0.18, 0.052), 0.032);
  float pillMask = 1.0 - smoothstep(-aa, aa, pillD);
  col = mix(col, c1, pillMask * 0.96);

  // Folded bottom-right dog-ear triangle flap shaded in c2.
  float flapBox = max(p.x - 0.32, -(p.y + 0.41));
  float flapIn = max(-foldLine - 0.002, max(0.32 - p.x, p.y + 0.41));
  float flapMask = (1.0 - smoothstep(-aa, aa, flapIn)) * step(flapBox, 0.22);
  col = mix(col, mix(c0, c2, 0.62), flapMask);

  // Clean outer border rule for crisp contrast over light backdrops.
  float borderMask = (1.0 - smoothstep(0.026, 0.026 + aa, abs(d + 0.026))) * step(d, 0.0);
  col = mix(col, c2, borderMask * (EDGE > 0.2 ? 0.62 : 0.24));

  float a = fill(d * sc);
  return vec4(inked(col, d * sc), a);
}`,
});

export const ticketPushPin = defineShape({
  name: 'bug-ticket-push-pin',
  about: 'A bold glossy domed pushpin cap with a tapered stem collar, base shadow and bright specular highlight.',
  thin: '',
  params: {
    scale: 1,
    press: 0,
    shine: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sc = max(p_scale, 1e-4);
  vec2 p = uv / sc;

  // Short cast shadow & metallic tack collar peeking down-right beneath the glossy pin cap.
  float stemDrop = mix(0.28, 0.14, p_press);
  vec2 stemUv = p - vec2(0.06, -stemDrop - 0.14);
  float stemD = max(abs(stemUv.x) - 0.13, abs(stemUv.y) - 0.22);

  // Flared base flange + main domed glossy pushpin cap (generous margin inside [-1, 1] quad).
  float flangeD = length(p - vec2(0.0, -0.06)) - 0.56;
  float headD = length(p - vec2(0.0, 0.06)) - 0.48;
  float capD = min(flangeD, headD);
  float d = min(capD, stemD);

  float aa = EDGE > 0.2 ? 0.022 : max(0.01, PIXEL * 0.9);
  float onCap = 1.0 - smoothstep(-aa, aa, capD);
  float onDome = 1.0 - smoothstep(-aa, aa, headD);

  // Flange base shaded deeper c0/c2, domed top bright vivid c0 (accent), specular highlight c1.
  vec3 flangeCol = mix(c0, c2 * 0.78, 0.42);
  float rimShadow = smoothstep(0.1, 0.48, length((p - vec2(0.0, 0.06)) + vec2(-0.14, 0.14)));
  vec3 domeCol = mix(c0, c2 * 0.82, rimShadow * 0.36);

  // Crisp glossy specular oval on upper-left of the dome, pulsing gently with p_shine.
  float glintD = length((p - vec2(-0.15, 0.22)) * vec2(0.95, 1.25)) - (0.13 + p_shine * 0.05);
  float glintMask = 1.0 - smoothstep(-aa, aa, glintD);
  domeCol = mix(domeCol, c1, glintMask * (0.82 + 0.18 * p_shine));

  vec3 capCol = mix(flangeCol, domeCol, onDome);
  vec3 col = mix(c2 * 0.85, capCol, onCap);

  float bodyA = fill(d * sc);
  if (EDGE > 0.2) {
    float g = halo(max(capD * sc, 0.0), 0.13) * EDGE * 0.36;
    return vec4(col, clamp(max(bodyA, g), 0.0, 1.0));
  }
  return vec4(inked(col, d * sc), bodyA);
}`,
});
