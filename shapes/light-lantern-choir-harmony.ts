// Shape for the lantern choir harmony effect: a ribbed festival paper lantern with wooden top and bottom
// collars, hanging hook, curved bamboo ribs, swaying silk tassel and a breathing candle heart that brightens
// in call-and-answer harmony.
import { defineShape } from '../core/define.ts';

/** Ribbed festival paper lantern: c0 warm paper body, c1 wooden caps, ribs & tassel, c2 breathing candle heart. */
export const paperLantern = defineShape({
  name: 'light-lantern-choir-harmony-paper-lantern',
  about: 'A hanging ribbed paper lantern with wooden top and bottom caps, silk tassel and a breathing candle heart.',
  params: {
    /** Lantern body half-width in uv units (leave >=0.28 margin for soft warm halo). */
    rx: 0.48,
    /** Lantern body half-height in uv units. */
    ry: 0.52,
    /** Live candle swell brightness 0 (resting warm glow) .. 1.6 (full chord swell). */
    swell: 0.6,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float rx = p_rx;
  float ry = p_ry;
  // Slightly lift the lantern globe inside its quad so the hanging tassel below stays comfortably clear of the bottom border.
  vec2 cUv = uv - vec2(0.0, 0.06);

  // Main softly-bulged oval paper lantern globe.
  vec2 gp = cUv / vec2(rx, ry);
  float dGlobe = (length(gp) - 1.0) * min(rx, ry);

  // Top and bottom lacquered wood/metal lantern caps.
  vec2 topCapP = abs(cUv - vec2(0.0, ry * 0.96)) - vec2(rx * 0.56, 0.072);
  float dTopCap = length(max(topCapP, 0.0)) + min(max(topCapP.x, topCapP.y), 0.0) - 0.015;
  vec2 botCapP = abs(cUv - vec2(0.0, -ry * 0.96)) - vec2(rx * 0.5, 0.068);
  float dBotCap = length(max(botCapP, 0.0)) + min(max(botCapP.x, botCapP.y), 0.0) - 0.015;
  float dCaps = min(dTopCap, dBotCap);

  // Small top suspension bail loop attaching to the harbour rope.
  float dHook = abs(length(cUv - vec2(0.0, ry * 1.12)) - 0.065) - max(0.022, 0.65 * PIXEL);

  // Tapered silk tassel hanging cleanly beneath the bottom cap.
  float tasselTop = -ry * 1.04;
  float tasselLen = 0.24;
  float ty = clamp((tasselTop - cUv.y) / tasselLen, 0.0, 1.0);
  float tasselW = mix(0.052, 0.022, ty);
  float dTassel = max(abs(cUv.x) - tasselW, max(cUv.y - tasselTop, (tasselTop - tasselLen) - cUv.y));

  float dAll = min(min(dGlobe, dCaps), min(dHook, dTassel));

  // Curved vertical bamboo lantern ribs following the oval longitude lines.
  float lat = sqrt(max(0.05, 1.0 - clamp((cUv.y / ry) * (cUv.y / ry), 0.0, 0.96)));
  float nx = cUv.x / max(rx * lat, 0.05);
  float rib1 = abs(abs(nx) - 0.36) * rx * lat;
  float rib2 = abs(abs(nx) - 0.72) * rx * lat;
  float ribW = max(0.018, 0.65 * PIXEL);
  float onRib = max(fillw(rib1 - ribW, 0.045), fillw(rib2 - ribW, 0.045)) * fillw(dGlobe, rx * 0.7);

  // Warm breathing candle heart glowing inside the paper lantern.
  float sw = clamp(p_swell, 0.0, 1.8);
  float coreR = length(cUv / vec2(rx * (0.48 + 0.22 * sw), ry * (0.56 + 0.22 * sw)));
  float flatStep = step(0.5, S);
  float heart = mix(clamp(1.0 - smoothstep(0.0, 1.05, coreR), 0.0, 1.0), step(coreR, 0.62 + 0.16 * sw), flatStep);
  float paperShade = 0.76 + 0.28 * (1.0 - clamp(length(gp), 0.0, 1.0));

  // Colour painting: rich c0 glowing paper body, bold c1 wooden caps, bamboo ribs & silk tassel, hot c2 candle heart.
  vec3 globeCol = c0 * (paperShade + 0.18 * sw);
  globeCol = mix(globeCol, c1 * 0.84, onRib * (0.68 - 0.18 * sw));
  globeCol = mix(globeCol, c2, clamp(heart * (0.46 + 0.32 * sw) * (1.0 - 0.18 * S), 0.0, 0.9));

  float onCaps = fillw(dCaps, 0.08);
  float onTassel = fillw(dTassel, 0.06);
  float onHook = fillw(dHook, 0.05);
  vec3 woodCol = c1 * (0.82 + 0.22 * smoothstep(-rx * 0.5, rx * 0.5, cUv.x + cUv.y));
  vec3 tasselCol = mix(c1, c0, 0.25);

  vec3 col = globeCol;
  col = mix(col, tasselCol, onTassel);
  col = mix(col, woodCol, max(onCaps, onHook));

  float bodyA = fill(dAll);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * (0.32 + 0.32 * sw) * halo(max(dGlobe, 0.0), 0.18 + 0.08 * sw);
  float edgeMask = 1.0 - smoothstep(0.86, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(bodyA, haloA * edgeMask);
  vec3 outCol = mix(c0, inked(col, dAll), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});
