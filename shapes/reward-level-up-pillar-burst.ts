// Level-up light pillar shape: a climbing vertical column of light with a flared boot base,
// streaming vertical energy flutes, a sleek brightening inner core, and a graceful luminous crown.
import { defineShape } from '../core/define.ts';

/**
 * A vertical light column climbing from the bottom of the quad (boots) to p_progress near the top (above the head).
 * c0 paints the radiant mid-shaft, c1 the rich outer energy sleeves and rising flutes, and c2 the hot inner core spine.
 */
export const rankPillar = defineShape({
  name: 'rank-pillar',
  about: 'A rising vertical light pillar with a bell-flared boot base, streaming flutes, sleek inner core and arched crown.',
  params: {
    /** Climb progress from boots (0) to crown (1). */
    progress: 1,
    /** Overall horizontal width multiplier (0..1; animate to 0 to settle cleanly on flat themes). */
    width: 1,
    /** Brilliance and width of the hot central core spine (0.3..2). */
    core: 1,
    /** Upward scroll phase for streaming vertical energy flutes. */
    scroll: 0,
    /** 0 normal, 1 reduced-motion (still, calm column). */
    calm: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float wScale = clamp(p_width, 0.0, 1.35);
  float prog = clamp(p_progress, 0.0, 1.0);
  if (wScale <= 0.01 || prog <= 0.01) {
    return vec4(0.0);
  }

  // Remap vertical coordinate so y01 = 0 at boots (-0.88) and 1 at full crown (+0.88).
  float yBot = -0.88;
  float yTop = mix(-0.70, 0.88, prog);
  float ySpan = max(yTop - yBot, 0.08);
  float y01 = clamp((uv.y - yBot) / ySpan, 0.0, 1.0);

  // Bell-shaped energy flare at the hero's boots, sleek waisted shaft, and smoothly tapered rounded crown.
  float bootFlare = 1.0 + 0.50 * pow(1.0 - y01, 4.0);
  float waist = 1.0 - 0.12 * sin(y01 * 3.14159265);
  float crownTaper = 1.0 - 0.58 * pow(max(0.0, (y01 - 0.68) / 0.32), 2.0);
  float halfW = (0.44 * wScale) * bootFlare * waist * crownTaper;
  float roundR = min(0.09, halfW * 0.65);

  // Smooth rounded-cap signed distance so the ink outline stays uniform around both the crown and boot flare.
  float dx = abs(uv.x) - max(halfW - roundR, 0.0);
  float dy = max((yBot + roundR) - uv.y, uv.y - (yTop - roundR));
  float dCol = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0) - roundR;

  // Clean cutoff on flat/pixel themes so the narrowing beam never leaves a dark ink needle.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minCut = mix(max(0.032, 1.15 * px), 0.7 * px, smoothstep(0.08, 0.3, EDGE));
  float minW = step(minCut, 0.44 * wScale);
  float body = fill(dCol) * minW;

  // Radial share across the shaft: 0 at centreline, 1 at outer edge.
  float rx = abs(uv.x) / max(halfW, 1e-4);

  // Streaming upward energy flutes and chevron bands climbing the light column.
  float flow = mix(p_scroll, 0.0, clamp(p_calm, 0.0, 1.0));
  float fluteA = 0.5 + 0.5 * sin(uv.x * 14.0 + sin(y01 * 5.5 - flow) * 1.3);
  float chevron = 0.5 + 0.5 * cos((y01 * 10.5 - flow * 1.5) - rx * 2.0);
  float energy = 0.52 * fluteA + 0.48 * chevron;

  // Three distinct radiant colour bands: outer c1 (secondary) sleeves, mid c0 (primary) body, sleek c2 (core) spine.
  float softBand = 0.04 + 0.22 * EDGE;
  float coreW = clamp(0.11 + 0.17 * p_core * (0.4 + 0.6 * prog), 0.10, 0.42);
  float sleeveCut = clamp(0.50 - 0.08 * clamp(p_core - 1.0, -0.5, 1.0), 0.36, 0.62);

  float isSleeve = smoothstep(sleeveCut - softBand, sleeveCut + softBand, rx + (energy - 0.5) * 0.18);
  float isCore = 1.0 - smoothstep(coreW - softBand, coreW + softBand, rx - (chevron - 0.5) * 0.06);
  float bootGlow = pow(1.0 - y01, 4.0) * (1.0 - smoothstep(0.25, 0.88, rx)) * 0.45;
  float crownGleam = smoothstep(0.76, 0.96, y01) * (1.0 - smoothstep(0.3, 0.85, rx)) * clamp(0.4 + 0.25 * p_core, 0.3, 0.8);

  vec3 col = mix(c0, c1, isSleeve);
  col = mix(col, c2, clamp(max(isCore, max(bootGlow, crownGleam)), 0.0, 0.92));
  col *= 0.90 + 0.16 * energy;

  // Keep ink outline proportional on thin beams so settling pillars stay colourful instead of turning all ink.
  float inkD = dCol * max(1.0, 0.14 / max(halfW, 1e-4));

  // Soft vertical-feathered outer glow halo on glowing themes only, tapered cleanly before quad borders.
  float edgeMask = (1.0 - smoothstep(0.82, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float haloA = EDGE * 0.48 * clamp(0.5 + 0.4 * p_core, 0.35, 1.1) * halo(max(dCol, 0.0), 0.24) * edgeMask * minW;
  // Soften the bottom edge slightly on glowing themes so the beam rises organically out of the boot ring.
  float softBoot = mix(1.0, smoothstep(-0.90, -0.78, uv.y), EDGE * 0.65);
  float cover = max(body, haloA) * softBoot;
  vec3 haloCol = mix(c1, c0, 0.45);
  vec3 finalRgb = mix(haloCol, inked(col, inkD), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
