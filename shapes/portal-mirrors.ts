// Shapes for a drop landing on a polished mirror: ripples that bend a reflected lamp, and the lamp's own wavering image.
// Colours are the layer's: c0, c1 and c2 only, never written into the GLSL.
import { defineShape } from '../core/define.ts';

/**
 * Concentric ripples on a mirror. Ring i is born i * gap (a share of the layer's time) after the first, races out over
 * its own life and thins to nothing, so every ring is gone exactly as the layer ends. Where a ring crosses the
 * direction of the reflected lamp it swells, turns c1 and waves: the lamp's light bent into a bright arc.
 */
export const mirrorRipples = defineShape({
  name: 'mirror-ripples',
  about:
    'Concentric rings that race outward and thin away; c0 is each ring, c2 its trailing side and c1 the bright arc ' +
    'where a ring bends the reflected lamp. width, lamp and waver are in quad units, shares and radians.',
  params: {
    /** Rings, rounded; at most 8. */
    count: 4,
    /** Time between one ring and the next, as a share of a ring's life. */
    gap: 0.16,
    /** Outermost reach, as a share of the quad half-size. */
    maxr: 0.78,
    /** Ring width, as a share of the quad half-size. */
    width: 0.11,
    /** Direction of the reflected lamp, radians. */
    lampang: 2.2,
    /** Half-width of the lamp arc, radians. */
    lampw: 0.5,
    /** How much a ring swells and brightens where it bends the lamp, 0 for none. */
    lamp: 1,
    /** How much the arc wavers. */
    waver: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float len = length(uv);
  float ang = atan(uv.y, uv.x);
  float n = clamp(floor(p_count + 0.5), 1.0, 8.0);
  float x = U * (1.0 + (n - 1.0) * p_gap);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float best = 1.0e3;
  float bestHw = 0.05;
  float bestS = 0.0;
  float bestG = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float a0 = x - fi * p_gap;
    float live = (fi < n && a0 > 0.0 && a0 < 1.0) ? 1.0 : 0.0;
    float a = clamp(a0, 0.001, 0.999);
    float r0 = (1.0 - pow(1.0 - a, 2.2)) * p_maxr;
    float da = ang - p_lampang - p_waver * 0.3 * sin(a * 9.0 - fi + T * 7.0);
    da = atan(sin(da), cos(da));
    float lw = p_lampw * (0.6 + 0.8 * a);
    float g = exp(-da * da / (lw * lw));
    float r = r0 + g * p_waver * 0.018 * sin(ang * 7.0 + T * 12.0 + fi * 2.0);
    float hw = 0.5 * p_width * pow(1.0 - a, mix(0.9, 0.55, g)) * (1.0 + 0.4 * p_lamp * g);
    live *= (hw >= 0.75 * px) ? 1.0 : 0.0;
    hw = max(hw, 0.75 * PIXEL);
    float d = abs(len - r) - hw + (1.0 - live) * 1.0e3;
    if (d < best) { best = d; bestHw = hw; bestS = len - r; bestG = g; }
  }
  if (best > 0.99e3) return vec4(0.0);
  vec3 base = mix(c2, c0, smoothstep(-bestHw, bestHw, bestS));
  float crest = 1.0 - smoothstep(0.0, 0.6 * bestHw, abs(bestS - 0.35 * bestHw));
  vec3 col = mix(base, c1, clamp(bestG * p_lamp * 1.3 + 0.55 * crest, 0.0, 1.0));
  float inkD = best * max(1.0, 0.12 / max(2.0 * bestHw, 1e-4));
  float cover = fill(best);
  float bloom = EDGE * 0.8 * halo(max(best, 0.0), 1.2 * bestHw + 0.012) * (0.5 + 0.5 * bestG);
  return vec4(inked(col, inkD), max(cover, bloom));
}`,
});

/**
 * The image of a ceiling lamp in the mirror: a wide rounded oval, c1 at its heart and c0 toward its edge, whose edge
 * and body are waved sideways by `wob` (0 is a still, clean image) as the ripples pass through it.
 */
export const mirrorLamp = defineShape({
  name: 'mirror-lamp',
  about: 'A wide rounded lamp image, c1 at its centre and c0 at its edge. wob waves it as if ripples ran through it; 0 is still.',
  params: {
    /** Half-width of the oval as a share of the quad half-size. */
    radius: 0.8,
    /** Width over height. */
    wide: 1.8,
    /** How far the image is waved: 0 still, 1 strongly broken. */
    wob: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x += p_wob * 0.04 * sin(q.y * 8.0 + T * 12.0);
  q.y += p_wob * 0.03 * sin(q.x * 7.0 - T * 9.0);
  q = vec2(q.x / p_wide, q.y);
  float rad = p_radius / p_wide;
  float d = (length(q) - rad) * p_wide;
  d += p_wob * 0.025 * sin(atan(q.y, q.x) * 3.0 + T * 14.0);
  float core = 1.0 - smoothstep(0.0, 1.0, length(q) / rad);
  vec3 col = mix(c0, c1, core * core);
  float a = max(fill(d), EDGE * 0.6 * halo(max(d, 0.0), 0.3));
  return vec4(inked(col, d), a);
}`,
});
