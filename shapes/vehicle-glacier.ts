// Shapes for a glacier tongue seen from above, valley running along x: the ice, with crevasses that creep toward its
// snout, and the pale bare rock the snout leaves behind it.
//
// Both work in effect units (uv times SIZE), so a tongue keeps its real width whatever the quad's shape. The ice's snout
// is a semicircle; the crevasses are arcs about its centre, and the effect's moraine ridges are arcs about the same
// centre, so ice, cracks and ridges all curve the same way.
import { defineShape } from '../core/define.ts';

/** The glacier's ice. */
export const glacierIce = defineShape({
  name: 'glacier-ice',
  about:
    'A glacier tongue in plan view with a round snout at x = 0 (the quad extends margin units past it) and a rounded back end: ' +
    'c0 the ice, c1 snow and highlights, c2 shadow and crevasses. halfWidth is in units; flow is how far the crevasses have crept, in turns.',
  params: {
    /** Half the width of the tongue, in units. */
    halfWidth: 0.9,
    /** Units from the snout to the quad's right edge. */
    margin: 0.25,
    /** Crevasse arcs per unit length. */
    crack: 1.8,
    /** Turns the crevasses have crept toward the snout; whole turns per period make the loop close. */
    flow: 0,
    /** Crevasse and edge weight multiplier; pass the theme's chunk so lines read in flat themes. */
    line: 1,
    /** 1 for flat themes: banded shading, no noise. */
    solid: 0,
    /** Scale of what is drawn inside the quad; give a closing curve here as well as to size, so the content shrinks with the quad. */
    fit: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 sz = SIZE / max(p_fit, 0.001);
  vec2 q = uv * sz;
  vec2 p = q - vec2(sz.x - p_margin, 0.0);
  float w = p_halfWidth;
  // Rounded back end, snout a semicircle: a box whose corners are as round as the tongue is wide. The tongue is
  // narrower at its back and widens into a lobe at the snout.
  float len = sz.x * 2.0 - p_margin - 0.2;
  float taper = mix(0.62, 1.0, smoothstep(-len, -w * 0.9, p.x));
  vec2 pt = vec2(p.x, p.y / taper);
  vec2 b = abs(pt - vec2(-len * 0.5, 0.0)) - vec2(len * 0.5, w) + vec2(w * 0.98);
  float d = (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - w * 0.98) * taper;
  // Light lobes along the edge, so the outline is not a clean slot.
  d += 0.035 * (vnoise(vec2(p.x * 2.1, p.y * 1.7 + 3.0)) - 0.5);
  float depth = clamp(-d / max(w * 0.7, 0.01), 0.0, 1.0);
  // Ice: deep colour at the thin edge, pale in the middle; snow patches on top.
  float band = mix(smoothstep(0.0, 0.55, depth), floor(depth * 3.0 + 0.5) / 3.0, p_solid);
  // Across the tongue the ice is deeper along the middle and shaded toward the sides.
  float side = abs(p.y) / max(w * taper, 0.01);
  float shade = mix(0.55 * side * side, floor(side * 2.0 + 0.3) * 0.3, p_solid);
  vec3 col = mix(mix(c2, c0, band), c2, clamp(shade, 0.0, 0.75) * 0.6);
  float snow = mix(smoothstep(0.45, 0.7, fbm(q * 1.5 + 4.0 * PLAY)), step(0.6, vnoise(q * 1.5 + 4.0 * PLAY)), p_solid);
  col = mix(col, c1, snow * 0.75 * smoothstep(0.1, 0.5, depth));
  // Crevasses: arcs about the snout's centre, broken up, creeping outward.
  float s = length(vec2(p.x + len + 0.2, p.y * 1.6));
  float sp = s * p_crack - p_flow;
  float nearD = (fract(sp + 0.5) - 0.5) / p_crack;
  float gate = step(0.3, vnoise(vec2(p.y * 2.4, s * 0.9 + 2.0 * PLAY)));
  float crack = stroke(nearD, 0.05 * p_line) * gate * smoothstep(0.0, 0.2, depth);
  float lip = stroke(nearD - 0.08, 0.025 * p_line) * gate * smoothstep(0.0, 0.2, depth);
  col = mix(col, c1, lip * 0.6);
  col = mix(col, c2, crack);
  return vec4(inked(col, d), fill(d));
}`,
});

/** The bare rock the snout has left. */
export const glacierRock = defineShape({
  name: 'glacier-rock',
  about:
    'A band of bare rock in plan view from the snout (x = 0, hidden under the ice) to length units out: c0 pale rock, c1 pale ' +
    'pebbles, c2 darker pebbles and the wet stain near the snout. halfWidth is in units.',
  params: {
    /** Units from the snout to the far end of the band. */
    length: 2,
    halfWidth: 0.95,
    /** Units from the snout to the quad's left edge. */
    margin: 0.5,
    /** 1 for flat themes: pebbles are plain blocks, the stain is banded. */
    solid: 0,
    line: 1,
    /** Scale of what is drawn inside the quad; give a closing curve here as well as to size, so the content shrinks with the quad. */
    fit: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 sz = SIZE / max(p_fit, 0.001);
  vec2 q = uv * sz;
  // x = 0 at the snout.
  vec2 p = vec2(q.x + sz.x - p_margin, q.y);
  float w = p_halfWidth;
  float hx = (p_length + p_margin - 0.12) * 0.5;
  float rc = min(w, 0.45);
  vec2 b = abs(p - vec2(hx - p_margin + 0.12, 0.0)) - vec2(hx, w) + vec2(rc);
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - rc;
  d += 0.04 * (vnoise(vec2(p.x * 1.6, p.y * 2.0 + 7.0 * PLAY)) - 0.5);
  // Base rock with a slow stain, darker and wetter next to the snout.
  float stain = fbm(p * 1.3 + 9.0 * PLAY);
  float wet = 1.0 - smoothstep(0.0, 0.9, p.x);
  float tone = mix(0.45 * (stain - 0.5) + 0.35 * wet, floor((stain + 0.7 * wet) * 2.0) / 2.0 * 0.5, p_solid);
  // Raw rock is pale: the colour is lightened and half drained, so a recolour still reaches it but it stays a pale band.
  vec3 pale = mix(c0, c1, 0.4);
  pale = mix(pale, vec3(dot(pale, VFX_LUMA)), 0.45);
  vec3 col = mix(pale, c2, clamp(tone, 0.0, 0.8));
  // Pebbles: one in a cell, light or dark.
  float cell = 0.2 * p_line;
  vec2 g = p / cell;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(id);
  float r = 0.16 + 0.22 * fract(h * 7.3);
  float dot0 = length(f - 0.28 * (vec2(fract(h * 3.7), fract(h * 11.9)) - 0.5)) - r;
  float pebble = fillw(dot0 * cell, 0.04) * step(0.42, h);
  col = mix(col, mix(c2, c1, step(0.72, fract(h * 13.1))), pebble * 0.85);
  return vec4(inked(col, d), fill(d));
}`,
});
