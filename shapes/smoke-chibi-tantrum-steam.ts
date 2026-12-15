// Shapes for smoke.chibi-tantrum-steam: a plump, bubbly cartoon kettle-steam cloud (`chibiCloud`)
// and a bold bouncy chibi comic cross-vein fluster pop mark (`chibiTick`).
import { defineShape } from '../core/define.ts';

export const chibiCloud = defineShape({
  name: 'chibi-cloud',
  about:
    'A plump, scalloped cartoon steam puff built from overlapping bubbly lobes: c0 bright crown, c1 cosy underside shading, and c2 comic swirl curl.',
  params: {
    /** Wobble strength of the cloud lobes as the puff rises; 0 holds them steady. */
    wobble: 1,
    /** Phase offset so each puff in a column wobbles on its own beat. */
    phase: 0,
    /** Horizontal squash-stretch factor (1 is round, >1 stretched wide on pop). */
    squash: 1,
  },
  thin: '',
  glsl: `float chibiSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float ph = p_phase * 6.2831853 + SEED * 6.2831853;
  float wob = p_wobble * 0.048;
  float sq = clamp(p_squash, 0.76, 1.28);

  // Subtle squash-and-stretch and lively lobe wobble, strictly inside [-0.72, 0.72] of uv.
  vec2 q = vec2(uv.x / sq, uv.y * sq);
  float w1 = wob * sin(U * 18.849556 + ph);
  float w2 = wob * cos(U * 15.707963 + ph * 1.35);

  // Five distinct bulbous cloud lobes with crisp scalloped valleys (small k = 0.045).
  float d0 = length(q - vec2(0.0, -0.06 + w1 * 0.35)) - 0.31;
  float d1 = length(q - vec2(-0.34 - w2 * 0.4, -0.1 + w1 * 0.8)) - 0.25;
  float d2 = length(q - vec2(0.35 + w2 * 0.4, -0.08 - w1 * 0.8)) - 0.24;
  float d3 = length(q - vec2(-0.16 + w1 * 0.5, 0.22 + w2 * 0.45)) - 0.28;
  float d4 = length(q - vec2(0.2 - w1 * 0.45, 0.19 - w2 * 0.45)) - 0.25;

  float d = chibiSmin(d0, d1, 0.045);
  d = chibiSmin(d, d2, 0.045);
  d = chibiSmin(d, d3, 0.045);
  d = chibiSmin(d, d4, 0.045);

  // Crisp cel-shaded cloud volume: cosy c1 shaded underside crescent, bright c0 puffy crown.
  float shadeLine = q.y + 0.06 + 0.08 * sin(q.x * 5.2 + ph * 0.4);
  float belly = 1.0 - smoothstep(-0.1, 0.08, shadeLine);
  vec3 col = mix(c0, c1, belly * 0.88);

  // Bold cartoon steam swirl (C-curl) inside the right-middle lobe + bright specular bean on upper-left lobe in c2.
  vec2 curlP = q - vec2(0.06, 0.01);
  float curlR = abs(length(curlP) - 0.17) - max(0.044, PIXEL * 1.1);
  float curlCut = max(curlR, -curlP.x - curlP.y * 0.4);
  float curlMask = fillw(curlCut, 0.14);

  vec2 beanP = (q - vec2(-0.2, 0.25)) * vec2(0.85, 1.25);
  float glintD = length(beanP) - max(0.095, PIXEL * 1.2);
  float glintMask = fillw(glintD, 0.14);

  col = mix(col, c2, clamp(max(curlMask * 0.95, glintMask * 0.96), 0.0, 1.0));

  float softGlow = smoothstep(0.18, 0.5, EDGE);
  float bodyA = fill(d);
  float a = max(bodyA, softGlow * 0.34 * halo(max(d, 0.0), 0.1));

  return vec4(inked(col, d), a);
}
`,
});

export const chibiTick = defineShape({
  name: 'chibi-tick',
  about:
    'A bold playful chibi cartoon cross-vein fluster pop mark: four outward-curving brackets around a bright centre dot, painted in c0 with c1 inner core and c2 centre.',
  params: {
    /** Bracket thickness in uv units. */
    width: 0.15,
    /** Outward spread of the four curved brackets. */
    spread: 0.48,
  },
  thin: '',
  glsl: `float chibiArcDist(vec2 p, float rad, float halfW) {
  // Quarter-circle bracket centred in the (+x, +y) quadrant opening away from the origin.
  vec2 a = abs(p) - vec2(rad);
  float r = length(a);
  float ringD = abs(r - rad * 0.66) - halfW;
  return max(ringD, max(a.x, a.y));
}

vec4 shape(vec2 uv) {
  float rad = clamp(p_spread, 0.32, 0.54);
  float halfW = max(clamp(p_width, 0.06, 0.22) * 0.5, PIXEL * 1.05);

  float d = chibiArcDist(uv, rad, halfW);
  float inner = fillw(d + halfW * 0.5, 0.12);
  float dotD = length(uv) - max(0.062, PIXEL * 0.85);
  float dAll = min(d, dotD);

  vec3 col = mix(c0, c1, inner * 0.55);
  col = mix(col, c2, fillw(dotD, 0.12));

  float softGlow = smoothstep(0.18, 0.5, EDGE);
  float a = max(fill(dAll), softGlow * 0.38 * halo(max(dAll, 0.0), 0.1));

  // Scale ink distance slightly so bold toon brackets keep a vivid coloured interior.
  float inkD = dAll * 1.35;
  return vec4(inked(col, inkD), a);
}
`,
});
