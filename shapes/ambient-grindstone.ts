// Shapes for a round grinding stone seen from above, and the wet shine that crosses it.
import { defineShape } from '../core/define.ts';

/**
 * A round grinding slab with a shallow groove near its rim and a worn patch in the middle. Paste lies in the groove
 * as a ring whose thickness is `paste` (0 empty, 1 full) and as a smear on the worn patch. c0 is the paste, c1 the
 * stone and c2 the colour of the worn patch. Everything is flat colour with the theme's ink outline.
 */
export const grindStone = defineShape({
  name: 'grind-stone',
  about: 'A round grinding stone seen from above: a groove near the rim that fills with pale paste, and a worn middle with a smear.',
  params: { radius: 0.87, trough: 0.7, groove: 0.16, paste: 1, lump: 0.5, wear: 0.42, grain: 1, pale: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 1e-4);
  float dStone = r - p_radius;
  // Grain of the stone and an uneven edge to the paste: noise of the direction, so it joins up all the way round.
  float grain = vnoise(uv * 6.0 + PLAY * 19.0);
  float edge = vnoise(dir * 2.2 + PLAY * 13.0);
  // The stone is a dull, greyed version of its colour: dark over a dark scene, pale over a light one, so the paste on it reads.
  vec3 base = mix(vec3((c1.r + c1.g + c1.b) / 3.0), c1, 0.55);
  vec3 col = mix(base * 0.55, (base + (1.0 - base) * 0.5), p_pale) * (0.9 + 0.2 * p_grain * grain);
  // The worn patch in the middle takes a little of the third colour.
  float worn = 1.0 - smoothstep(p_wear * 0.7, p_wear, r);
  col = mix(col, mix(base, c2, 0.55), worn * 0.55);
  // The groove is a darker channel.
  float dGroove = abs(r - p_trough) - p_groove * 0.5;
  col = mix(col, col * 0.6, fillw(dGroove, p_groove));
  // A smear of paste on the worn patch, as large as the paste is thick.
  float smear = r - p_wear * (0.55 + 0.35 * edge) * sqrt(p_paste);
  col = mix(col, c0, 0.65 * fill(smear) * step(0.02, p_paste));
  // The paste in the groove: a band as wide as the paste is thick, with a lumpy edge.
  float hw = p_groove * 0.5 * p_paste * (1.0 + p_lump * (edge - 0.5) * 0.9);
  float dPaste = abs(r - p_trough) - hw;
  float pasteInk = dPaste * max(1.0, 0.09 / max(hw, 1e-4));
  vec3 pasteCol = inked(c0, pasteInk);
  col = mix(col, pasteCol, fillw(dPaste, p_groove * 0.6) * step(0.004, p_paste));
  return vec4(inked(col, dStone), fill(dStone));
}`,
});

/**
 * A curved glint of wet shine: a band of a ring that fades at both ends, centred on the angle `angle`. c0 is the shine,
 * c1 the tone at its ends.
 */
export const wetSheen = defineShape({
  name: 'wet-sheen',
  about: 'A curved glint that tapers to both ends, laid along a circle: the shine of water on wet stone.',
  params: { radius: 0.56, span: 0.9, width: 0.09, angle: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float da = abs(mod(a - p_angle + 3.14159265, 6.2831853) - 3.14159265);
  float t = clamp(da / max(p_span, 0.01), 0.0, 1.0);
  float w = p_width * (1.0 - t * t);
  float d = abs(r - p_radius) - w * 0.5;
  float body = fillw(d, p_width) * (1.0 - step(1.0, t));
  float bloom = EDGE * 0.5 * halo(max(d, 0.0), p_width * 2.0) * (1.0 - t);
  return vec4(mix(c0, c1, t * 0.7), max(body, bloom));
}`,
});
