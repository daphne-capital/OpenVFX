// Screen shapes for transition.curtain: two sliding panels with optional draped theatre pleats, their inner border
// trim, and the bright vertical seam that flares where they meet. uv is -1..1 across the screen.
import { defineShape } from '../core/define.ts';

/**
 * The two sliding halves (left and right). `gap` 1 leaves the screen clear, 0 covers it completely.
 * `folds` blends from sleek flat sliding doors (0) to deep gathered theatre curtains (1); `sway` billows the lower
 * curtain hem gently while moving and swings at impact; `tilt` slants the parting line diagonally.
 *
 * Paint with color 'primary', color2 'secondary', color3 'accent'. In plain theme colours (`whole` 0), panels take
 * the theme's dark ink shaded with `c1` in deep fold valleys, `c0` on lit fold ridges and `c2` along the inner hem.
 * When recoloured (`whole` 1), `c0` paints the main body and fold ridges, `c1` the deep valleys and outer shading,
 * and `c2` the inner hem sheen.
 */
export const curtainPanels = defineShape({
  name: 'curtain-panels',
  about: 'Two halves sliding in from the screen edges to meet in the middle, with draped curtain pleats or flat sliding door panels.',
  params: { gap: 1, folds: 0.65, sway: 0, tilt: 0, tint: 0.55, whole: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Subtle lower-hem fabric billow while sliding (0 at gap 0 and gap 1, and 0 for flat doors when folds is 0).
  float billow = p_sway * p_folds * (1.0 - uv.y) * 0.055 * sin(clamp(p_gap, 0.0, 1.0) * 3.14159265);
  float sx = (uv.x - ANCHOR.x) + uv.y * p_tilt;
  float reach = 1.0 + abs(ANCHOR.x) + abs(p_tilt) + 0.08;
  float edge = p_gap * reach + billow;
  float d = edge - abs(sx);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float cov = fillw(d, 0.05 * min(1.0, p_gap * 8.0));
  cov = mix(cov, step(d, 0.0), hard);
  if (p_gap <= 0.001) cov = 1.0;

  float into = max(0.0, abs(sx) - edge);
  // Gathered theatre pleats: slightly narrower near the top rod (uv.y = +1) and fanning gently wider toward the floor.
  float fan = 1.0 - 0.14 * (1.0 - uv.y);
  float pPhase = into * 17.5 * fan + 0.04 * p_sway * (1.0 - uv.y) + 0.35;
  // Asymmetric fold profile: broad lit velvet belly with a sharper shadowed valley crease.
  float wv = 0.5 + 0.5 * sin(pPhase) + 0.14 * sin(pPhase * 2.0 + 0.9);
  float softPleat = smoothstep(0.12, 0.96, wv);
  float celPleat = step(0.44, wv);
  float pleat = mix(softPleat, celPleat, cel);
  // Subtle top valance shadow near the top of the screen for draped curtains.
  float topShade = mix(smoothstep(0.45, 1.0, uv.y), step(0.84, uv.y), cel) * p_folds * 0.35;

  // Outer panel darkening (and subtle horizontal bevel seam on flat doors when folds is low).
  float far = mix(smoothstep(0.16, 0.92, into), step(0.42, into), cel);
  float doorRib = (1.0 - p_folds) * mix(1.0 - smoothstep(0.0, 0.04, abs(abs(uv.y) - 0.48)), step(abs(abs(uv.y) - 0.48), 0.025), cel) * 0.35;
  // Inner hem sheen beside the meeting edge.
  float hemBand = mix(1.0 - smoothstep(0.0, 0.36, into), step(into, 0.14), cel);
  float hem = hemBand * (0.35 + 0.25 * smoothstep(0.0, 0.3, p_gap));

  // Plain theme colours: deep rich theatre velvet in ink/secondary with restrained primary fold ridges so the
  // panels read dramatically on both dark and light backdrops without creating a luminance flash over dark scenes.
  vec3 valleyPlain = mix(INK, c1, 0.38 * p_tint);
  vec3 ridgePlain = mix(mix(INK, c1, 0.72 * p_tint), c0, 0.16 * p_tint);
  float plainVal = mix(0.75 * far + doorRib, clamp(1.0 - pleat * (0.92 - 0.35 * far) + topShade, 0.0, 1.0), p_folds);
  vec3 colPlain = mix(ridgePlain, valleyPlain, clamp(plainVal, 0.0, 1.0));
  colPlain = mix(colPlain, c2, hem * 0.2 * p_tint);

  // Recoloured (whole > 0.5): c0 (1st) main body & fold ridges, c1 (2nd) deep valleys & outer shading, c2 (3rd) inner hem.
  float recolVal = mix(0.82 * far + doorRib, clamp(0.1 + 0.9 * (1.0 - pleat * (1.0 - 0.48 * far)) + topShade * 0.7, 0.0, 1.0), p_folds);
  vec3 colRecol = mix(c0, c1, clamp(recolVal, 0.0, 1.0));
  colRecol = mix(colRecol, c2, hem * 0.75);

  vec3 colour = mix(colPlain, colRecol, step(0.5, p_whole));
  if (p_gap > 0.002) colour = inked(colour, d * 2.2);
  return vec4(colour, cov);
}`,
});

/**
 * The inner border trim riding the meeting edge of each panel (theatre gold fringe or door bevel rail).
 * Paint with color 'accent', color2 'core'. Width follows play scale and part size via UNIT * p_units.
 */
export const curtainTrim = defineShape({
  name: 'curtain-trim',
  about: 'Vertical border strips riding the inner meeting edges of the two curtain panels.',
  params: { gap: 1, trim: 0.042, folds: 0.65, sway: 0, tilt: 0, units: 4, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float billow = p_sway * p_folds * (1.0 - uv.y) * 0.055 * sin(clamp(p_gap, 0.0, 1.0) * 3.14159265);
  float sx = (uv.x - ANCHOR.x) + uv.y * p_tilt;
  float reach = 1.0 + abs(ANCHOR.x) + abs(p_tilt) + 0.08;
  float edge = p_gap * reach + billow;
  float w = p_trim * (UNIT > 0.0 ? UNIT * p_units : 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float into = abs(sx) - edge;
  float d = max(-into, into - w);
  float mask = mix(fillw(d, 0.05), step(d, 0.0), hard) * step(0.0005, w);
  mask *= step(edge, reach - 0.01);
  // Subtle bright pinstripe along the inner edge of the trim strip.
  float stripe = mix(1.0 - smoothstep(0.0, max(w * 0.34, 0.001), abs(into - w * 0.28)), step(abs(into - w * 0.28), w * 0.18), cel);
  vec3 colour = mix(c0, c1, 0.2 * stripe);
  colour = inked(colour, d * 2.8);
  return vec4(colour, mask);
}`,
});

/**
 * The thin bright seam down the parting line where the two panels meet, with a central impact flare on collision.
 * Paint with color 'core', color2 'accent', color3 'primary'. On soft themes it blooms with a radiant vertical halo
 * and centre pinch flash; on flat and pixel themes it stays solid and enters/leaves cleanly by width.
 */
export const curtainSeam = defineShape({
  name: 'curtain-seam',
  about: 'A thin bright vertical seam flaring where the two curtain panels meet in the middle.',
  params: { strength: 0, flash: 0, width: 0.025, tilt: 0, units: 4, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sx = (uv.x - ANCHOR.x) + uv.y * p_tilt;
  float ax = abs(sx);
  float sc = UNIT > 0.0 ? UNIT * p_units : 1.0;
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Soft themes: crisp hot vertical slit with radiant bloom and a bright centre pinch flash at the moment of impact.
  float vert = 1.0 - 0.35 * uv.y * uv.y;
  float coreW = p_width * (0.4 + 0.48 * p_flash) * sc * (0.5 + 0.5 * p_strength);
  float haloW = p_width * (3.4 + 3.2 * p_flash) * sc * (0.4 + 0.6 * p_strength);
  float coreSoft = stroke(ax, coreW) * p_strength;
  float glowSoft = halo(ax, max(haloW, 0.001)) * p_strength * vert * (0.75 + 0.25 * p_flash);
  // Central diamond pinch bloom at uv.y = 0 right as the doors meet.
  float pinchDist = length(vec2(ax / max(p_width * 4.5 * sc, 0.002), uv.y / 0.45));
  float pinchSoft = halo(pinchDist, 1.0) * p_flash * 0.9;
  float aSoft = clamp(max(max(coreSoft, glowSoft), pinchSoft), 0.0, 1.0);
  vec3 colSoft = mix(mix(c2, c1, clamp(glowSoft * 1.35, 0.0, 1.0)), c0, clamp(max(coreSoft, pinchSoft) * 1.2, 0.0, 1.0));

  // Flat and pixel themes: solid layered band that widens on impact and shrinks cleanly to nothing by width.
  float flare = 1.0 + 0.9 * p_flash * max(0.0, 1.0 - abs(uv.y) * 1.4);
  float bandW = p_width * 1.5 * sc * p_strength * flare * (0.75 + 0.25 * vert);
  float innerW = bandW * 0.48;
  float vis = step(max(0.75 * px, 0.002), bandW) * step(0.02, p_strength);
  float aFlat = mix(stroke(ax, bandW), step(ax, max(bandW, 0.5 * PIXEL)), hard) * vis;
  float coreFlat = mix(stroke(ax, innerW), step(ax, max(innerW, 0.5 * PIXEL)), hard);
  vec3 colFlat = mix(c1, c0, coreFlat);

  return vec4(mix(colSoft, colFlat, cel), mix(aSoft, aFlat, cel));
}`,
});
