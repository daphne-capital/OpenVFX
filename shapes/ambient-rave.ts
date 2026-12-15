// The blackout-before-the-drop shapes (ambient.rave): the dark cover that a single bulb burns a hole in, the bulb with its
// rays, the cone of light it throws, and the pressure ring that draws in while the room holds its breath. All four are
// screen shapes for fx.post (anchored): uv is -1..1 across the screen and (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round
// coordinates centred on the effect, where the screen is 2 high. The bulb hangs `height` effect units above the origin
// (and `sx` units to the side while it swings); UNIT is the length of one effect unit in those round coordinates, so the
// bulb, its cone and the pool of light follow the play's scale. Without UNIT (a host that gives none) one unit is taken
// as 0.231 of half the screen, the framing of the effect's own previews.
import { defineShape } from '../core/define.ts';

/** Where the bulb is, in round coordinates, and how long one effect unit is there. */
const BULB = `float unitLen() { return UNIT > 0.0 ? UNIT : 0.231; }
vec2 bulbAt() { return vec2(p_sx, p_height) * unitLen(); }
float cel() { return 1.0 - smoothstep(0.1, 0.4, EDGE); }
`;

/**
 * The cover: everything outside a hole of light that opens round the bulb. `lit` 0 is shut (the whole screen covered),
 * 1 reaches past the far corner; `dark` is how much of the cover shows (0 for a lit room). Paint it with color
 * 'primary', color2 'secondary', color3 'accent'.
 *
 * In the theme's own colours (`whole` 0) the cover is the theme's dark ink tinted toward a dark `secondary` by `tint`.
 * Recoloured (`whole` 1: the effect or this part given one colour, a list or colour stops) it is a very dark shade of
 * the second colour, so the room stays a black-out in any colour. Either way the edge of the hole is lit by c2 (the
 * third colour): a glow on the cover beside the hole in soft themes, a solid band in flat ones. The light front goes
 * out as the hole opens past the screen.
 */
export const raveCover = defineShape({
  name: 'rave-cover',
  about: 'A dark cover with a hole of light opening round a hanging bulb: dark ink tinted toward a deep c1, its edge lit by c2. Animate lit from 0 to 1 to flood the room with light, dark from 0 to 1 to cut the lights.',
  params: { dark: 1, lit: 0, soft: 1, tint: 0.25, whole: 0, height: 2.4, sx: 0 },
  glsl: `${BULB}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  vec2 b = bulbAt();
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR))) + length(b);
  float dist = length(q - b);
  float d = p_lit * reach * 1.1 - dist;
  // The feather widens as the hole opens: a shut cover has no soft spot at its centre.
  float cover = fillw(d, 2.2 * p_soft * min(1.0, p_lit * 5.0));
  if (p_lit <= 0.001) cover = 1.0;
  vec3 deep = c1 * 0.2;
  // Recoloured: a dark shade of the first colour at the bulb, of the second across the room and of the third at the
  // corners, so every colour of a list shows in the dark itself.
  float far = dist / max(reach, 1e-3);
  vec3 tone = mix(mix(c0 * 0.4, c1 * 0.45, smoothstep(0.05, 0.45, far)), c2 * 0.34, smoothstep(0.5, 0.9, far));
  vec3 colour = p_whole > 0.5 ? tone : mix(INK, deep, p_tint);
  float flat1 = cel();
  // The front of the light: strongest as the hole opens, gone before it leaves the screen.
  float front = smoothstep(0.0, 0.06, p_lit) * (1.0 - smoothstep(0.55, 0.95, p_lit));
  float beyond = max(0.0, -d);
  float glow = (1.0 - smoothstep(0.0, 0.7, beyond)) * 0.85 * front;
  float band = step(beyond, 0.11) * 0.9 * step(0.02, front);
  colour = mix(colour, c2, mix(glow, band, flat1));
  return vec4(colour, cover * p_dark);
}`,
});

/**
 * The bulb: a hot disc (c0) in a halo (c1), with a star of thin rays (c2 at their tips) turning slowly. `glow` 0 to 1
 * is how far it has lit: it swells from 0.4 of its size to full. Paint it with color 'core', color2 'primary',
 * color3 'accent'. Fade it with the layer's alpha.
 */
export const raveBulb = defineShape({
  name: 'rave-bulb',
  about: 'A white-hot bulb in a halo with a star of thin rays: disc c0, halo c1, ray tips c2. Animate glow from 0 to 1 to light it.',
  params: { glow: 1, rad: 0.32, rays: 8, flare: 1.1, turn: 0, height: 2.4, sx: 0 },
  glsl: `${BULB}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float us = unitLen();
  vec2 w = q - bulbAt();
  float r = length(w);
  float R = p_rad * us * (0.4 + 0.6 * p_glow);
  float flat1 = cel();
  float body = fill(r - R);
  // The halo: a smooth light in soft themes, one solid ring round the lamp in flat ones.
  float soft = halo(max(r - R, 0.0), R * 4.5 + 0.001) * 0.85 * p_glow;
  float ring = fill(r - R * 1.7) * p_glow;
  float hal = mix(soft, ring, flat1);
  // Thin rays: nearest spoke, its distance from the axis, tapering to a point at the tip.
  float n = max(p_rays, 1.0);
  float sector = 6.2831853 / n;
  float ang = atan(w.y, w.x + 1e-5) + p_turn;
  float off = mod(ang + 0.5 * sector, sector) - 0.5 * sector;
  float L = p_flare * us * p_glow;
  float along = clamp((r - R * 0.6) / max(L, 1e-3), 0.0, 1.0);
  float perp = abs(off) * r - R * 0.16 * (1.0 - along);
  float dr = max(perp, r - (R + L));
  float spokes = fillw(dr, 0.12) * step(R * 0.9, r) * step(0.01, p_glow);
  vec3 rayCol = mix(c0, c2, smoothstep(0.1, 0.8, along));
  vec3 col = c1;
  float a = hal;
  col = mix(col, rayCol, spokes);
  a = max(a, spokes);
  col = mix(col, c0, body);
  a = max(a, body);
  return vec4(col, a);
}`,
});

/**
 * The cone of light the bulb throws straight down: hot at the lamp (c0), c1 down its length, c2 along its edges. `glow`
 * 0 to 1 is how far it has dropped: its length is `len` effect units times it, and `spread` is its half-angle. Soft
 * themes draw a fading cone; flat themes three hard shafts, so the stage behind stays readable.
 */
export const raveBeam = defineShape({
  name: 'rave-beam',
  about: 'A cone of light hanging from a bulb: c0 at the lamp, c1 down its length, c2 at the edges. Animate glow from 0 to 1 to drop the beam.',
  params: { glow: 1, spread: 0.38, len: 5.5, rad: 0.32, height: 2.4, sx: 0 },
  glsl: `${BULB}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float us = unitLen();
  vec2 w = q - bulbAt();
  float down = -w.y;
  float L = p_len * us * p_glow;
  float wide = p_rad * us * 0.7 + tan(p_spread) * max(down, 0.0);
  float t = clamp(down / max(L, 1e-3), 0.0, 1.0);
  float flat1 = cel();
  // Soft: a cone that thins out with distance, its edges lit by c2.
  float d = max(max(abs(w.x) - wide, -down), down - L);
  float lateral = abs(w.x) / max(wide, 1e-3);
  float soft = fill(d) * (1.0 - t) * (1.0 - 0.45 * t);
  vec3 softCol = mix(mix(c0, c1, smoothstep(0.0, 0.35, t)), c2, smoothstep(0.5, 1.0, lateral) * 0.9);
  // Flat: three hard shafts that narrow toward their tips.
  float f = w.x / max(wide, 1e-3);
  float nearest = min(abs(f), abs(abs(f) - 0.72)) * wide;
  float shaft = 0.09 * us * (1.0 - 0.65 * t);
  float df = max(max(nearest - shaft, -down), down - L);
  float hard = fillw(df, 0.15) * step(0.01, p_glow) * step(abs(f), 1.05);
  vec3 hardCol = mix(c1, c2, smoothstep(0.4, 0.9, abs(f)));
  return vec4(mix(softCol, hardCol, flat1), mix(soft, hard, flat1) * step(0.01, p_glow));
}`,
});

/**
 * The ring that draws in on the bulb while the room is dark: c0 with a soft c1 breath of light round it. `r` is its
 * radius in effect units, `width` its half-width in units. Fade it with the layer's alpha.
 */
export const raveBreath = defineShape({
  name: 'rave-breath',
  about: 'A thin ring centred on a hanging bulb, in c0 with a faint c1 haze: the sub-bass pulling in. Animate r down to 0 to draw it in.',
  params: { r: 8, width: 0.05, height: 2.4, sx: 0 },
  glsl: `${BULB}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float us = unitLen();
  float d = abs(length(q - bulbAt()) - p_r * us) - p_width * us;
  float haze = (1.0 - cel()) * halo(max(d, 0.0), p_width * us * 7.0 + 0.001) * 0.5;
  float line = fill(d);
  vec3 col = mix(c1, c0, line);
  return vec4(col, max(line, haze));
}`,
});
