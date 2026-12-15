// Geyser shapes: the water that stands in a vent, and the dome it swells into before it bursts.
//
// Every animated term reads U (layer time 0..1) with whole cycles per layer period, never T or SEED, so a standing
// column shows no jump where a looping layer wraps.
import { defineShape } from '../core/define.ts';

/**
 * A column of water standing on the ground. Place the quad at [0, hh - y0] with size [hw, hh]: the ground is `y0`
 * units above the quad's bottom edge, and the column is `len` units tall at `rise` 1 and half `halfw` units wide.
 * Everything is measured in effect units, so the quad can be any shape. c0 is the body, c1 the white foam and the
 * highlight streak, c2 the shaded side and the deep water.
 */
export const geyserColumn = defineShape({
  name: 'energy-geysers-geyser-column',
  about:
    'A rising jet of water standing on the ground: a body (c0) that flares at the foot, shades to c2 on one side, ' +
    'carries bright upward streaks and a highlight (c1), and breaks into foam (c1) at its ragged head.',
  params: { len: 4.5, halfw: 0.45, rise: 1, y0: 0.3, flare: 1, wave: 1, bloom: 1 },
  glsl: `// Soft steps in a soft theme, hard ones in a flat theme.
float geyserStep(float edge, float x, float soft) {
  return EDGE < 0.2 ? step(edge, x) : smoothstep(edge - soft, edge + soft, x);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float y = q.y + SIZE.y - p_y0;
  float len = max(p_len, 0.05);
  float head = p_rise * len;
  float h = clamp(y / len, 0.0, 1.0);
  float TW = 6.2831853;
  // The column leans and swells a little as the water surges up it: whole cycles per period.
  float sway = p_wave * p_halfw * h * (0.32 * sin(TW * (h * 1.3 - U * 2.0)) + 0.18 * sin(TW * (h * 2.7 + U * 3.0) + 1.3));
  float bulge = 1.0 + 0.1 * p_wave * sin(TW * (y * 0.9 - U * 3.0));
  float w = p_halfw * (0.8 + 0.5 * h * h) * bulge + p_halfw * p_flare * 1.1 * exp(-y * 4.5);
  float dx = abs(q.x - sway) - w;
  // The head is ragged, and rounder the narrower the column.
  float open = clamp(p_rise * 4.0, 0.0, 1.0);
  float jag = open * p_wave * 0.2 * (sin(TW * (q.x * 1.6 / max(p_halfw, 0.1) + U * 2.0)) * 0.6 + sin(TW * (q.x * 3.1 / max(p_halfw, 0.1) - U * 3.0) + 2.0) * 0.4);
  float dCap = y - head + jag;
  vec2 e = vec2(dx, dCap);
  float d = min(max(e.x, e.y), 0.0) + length(max(e, 0.0));
  d = max(d, -y);
  float dd = d / SIZE.x;

  float t = (q.x - sway) / max(w, 0.001);
  // Shaded side (right) and a bright highlight streak on the left, which wanders a little.
  float shade = geyserStep(0.12, t, 0.55);
  float hl = 1.0 - geyserStep(0.13, abs(t + 0.42 + 0.08 * sin(TW * (h * 2.0 - U * 2.0))), 0.12);
  // Bright streaks of water running up the column.
  float run = 0.5 + 0.5 * sin(TW * (y * 1.5 - U * 4.0 + t * 0.35));
  float band = geyserStep(0.8, run, 0.14);
  // Foam where it breaks at the head and where it leaves the vent.
  float foamTop = geyserStep(head - 0.45 - 0.45 * h, y + jag * 0.5, 0.35);
  float foamFoot = 1.0 - geyserStep(0.22 + 0.2 * p_flare, y, 0.18);
  vec3 rgb = mix(c0, c2, shade * 0.85);
  rgb = mix(rgb, c1, max(max(hl * 0.8, band * 0.45), max(foamTop * 0.85, foamFoot * 0.7)));

  float body = fill(dd) * mix(1.0, 0.86, EDGE) * step(-0.02, y) * step(0.03, p_rise);
  // Soft light round the column, for themes that glow.
  float glowA = EDGE * 0.3 * p_bloom * halo(max(dd, 0.0), 0.3) * smoothstep(-0.2, 0.2, y) * step(0.03, p_rise);
  float a = max(body, glowA);
  return vec4(inked(rgb, dd), a);
}`,
});

/**
 * Water swelling over a vent: half an ellipse sitting on the ground line `ground` (in uv, -1 is the quad's bottom),
 * `radius` wide and `height` tall (both as fractions of the quad's half-size), quivering as the pressure builds.
 * c0 is the water, c1 the highlight and rim, c2 the dark water at its foot.
 */
export const geyserDome = defineShape({
  name: 'energy-geysers-geyser-dome',
  about: 'A dome of water bulging out of the ground: water (c0), a bright highlight and rim (c1) and dark water at the foot (c2).',
  params: { radius: 0.6, height: 0.5, ground: -0.7, quiver: 0, bloom: 1 },
  glsl: `float geyserDomeStep(float edge, float x, float soft) {
  return EDGE < 0.2 ? step(edge, x) : smoothstep(edge - soft, edge + soft, x);
}
vec4 shape(vec2 uv) {
  vec2 c = vec2(uv.x, uv.y - p_ground);
  float rx = max(p_radius, 0.001);
  float ry = max(p_height, 0.001);
  float ang = atan(c.y, c.x);
  float wob = p_quiver * 0.07 * sin(ang * 7.0 + U * 37.699) * (0.5 + 0.5 * sin(U * 25.133 + ang * 3.0));
  float e = length(vec2(c.x / rx, c.y / ry)) - 1.0 - wob;
  float d = e * min(rx, ry);
  d = max(d, -c.y);
  float lift = clamp(c.y / ry, 0.0, 1.0);
  float lit = max(0.0, dot(normalize(vec2(c.x / rx, c.y / ry) + vec2(1e-4)), vec2(-0.6, 0.8)));
  float spec = geyserDomeStep(0.62, lit, 0.12) * (1.0 - geyserDomeStep(0.9, e + 1.0, 0.1)) * geyserDomeStep(0.5, e + 1.0, 0.16);
  float rim = geyserDomeStep(-0.12 * min(rx, ry) * 0.6, e * min(rx, ry), 0.02);
  vec3 rgb = mix(c2, c0, geyserDomeStep(0.28, lift, 0.35));
  rgb = mix(rgb, c1, max(spec * 0.85, rim * 0.5));
  float body = fill(d) * mix(1.0, 0.8, EDGE) * step(0.0, ry - 0.002);
  float glowA = EDGE * 0.35 * p_bloom * halo(max(d, 0.0), 0.3) * smoothstep(-0.05, 0.1, c.y) * step(0.0, ry - 0.002);
  return vec4(inked(rgb, d), max(body, glowA));
}`,
});
