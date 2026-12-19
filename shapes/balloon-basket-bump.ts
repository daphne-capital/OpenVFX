import { defineShape } from '../core/define.ts';

/** Lobed cloth gores converge on the narrow burner skirt. */
export const flightEnvelope = defineShape({
  name: 'flight-envelope',
  about: 'A striped hot air balloon with a scalloped crown, curved sash and bound skirt.',
  params: { panels: 5, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = abs(uv.x);
  float crown = sqrt(max(0.0, 1.0 - pow(max(0.0, y - 0.17) / 0.76, 2.0)));
  float taper = smoothstep(-1.04, 0.2, y);
  float r = (0.16 + 0.73 * taper) * crown;
  float lateral = clamp(uv.x / max(0.01, r), -1.0, 1.0);
  float sector = asin(lateral) * p_panels / 3.14159 + p_turn;
  float seam = abs(fract(sector + 0.5) - 0.5);
  float d = max(x - r + 0.025 * smoothstep(0.34, 0.5, seam), max(y - 0.93, -0.83 - y));
  float skirt = max(x - 0.19, abs(y + 0.84) - 0.081);
  float edge = min(d, skirt);
  float stripe = smoothstep(-0.055, 0.055, cos(3.14159 * sector));
  vec3 fabric = mix(c1, c0, stripe);
  float sash = abs(y + 0.22 - 0.18 * lateral * lateral);
  fabric = mix(fabric, c2, fillw(sash - 0.095, 0.12));
  float lightness = 0.98 - 0.18 * lateral - 0.24 * seam * seam - 0.24 * (1.0 - taper);
  fabric *= lightness;
  float sheen = length((uv - vec2(-0.34, 0.46)) * vec2(1.9, 1.0));
  fabric = mix(fabric, c2, 0.48 * (1.0 - smoothstep(0.01, 0.3, sheen)));
  fabric = mix(fabric, mix(c1, c2, 0.68), fillw(skirt, 0.15));
  return vec4(inked(fabric, edge), fillw(edge, 0.35));
}`,
});

/** The lip and four alternating rows of cane turn with the basket. */
export const wickerCarrier = defineShape({
  name: 'wicker-carrier',
  about: 'Tapered woven balloon gondola with a thick rolled rail and corner straps.',
  params: { weave: 5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float halfSpan = 0.75 + 0.13 * y;
  float tub = max(x - halfSpan, abs(y + 0.09) - 0.7);
  float lip = max(x - 0.92, abs(y - 0.6) - 0.18);
  float base = max(x - 0.68, abs(y + 0.77) - 0.079);
  float d = min(min(tub, lip), base);
  float row = (y + 0.8) * 3.3;
  float col = uv.x * p_weave * 0.61 + 0.5 * floor(row);
  float cane = smoothstep(0.0, 0.14, min(fract(row), 1.0 - fract(row))) * smoothstep(0.0, 0.16, fract(col));
  vec3 wicker = mix(c1 * 0.53, c0, 0.18 + 0.76 * cane);
  wicker *= 0.9 - 0.19 * uv.x + 0.08 * sin(6.283 * col);
  float band = abs(x - halfSpan * 0.69) - 0.065;
  wicker = mix(wicker, c1 * 0.75, fillw(min(band, base), 0.12));
  wicker = mix(wicker, mix(c1, c2, smoothstep(0.42, 0.7, y)), fillw(lip, 0.18));
  return vec4(inked(wicker, d), fillw(d, 0.32));
}`,
});
