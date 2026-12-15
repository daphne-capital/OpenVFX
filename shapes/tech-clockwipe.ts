// The clock-hand wipe's screen shapes (tech.transitions): the cover, the hand along its leading edge, the hub at the
// pivot and the dial ticks, one shape each so each is its own part with its own colours. uv is -1..1 across the whole
// screen; (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round, effect-centred coordinates, in which the screen is 2 high.
import { defineShape } from '../core/define.ts';

/**
 * The sector coordinate `s` of round point q: 0 to 1 across the wedge one hand sweeps, going clockwise from `start`.
 * `hands` equal wedges tile the circle, and `twist` bends every edge into a spiral, so the pattern is a bundle of
 * curves that all turn together. `arc` is the length of one wedge at q's distance from the pivot: it turns a share of
 * a wedge into a length in screen units, so an edge softens and a hand is as wide at the rim as near the pivot.
 */
const SECTOR = `float sectorOf(vec2 q) {
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float rn = length(q) / reach;
  float turns = atan(q.x, q.y + 1e-5) / 6.2831853 + p_start;
  return fract(turns * p_hands - p_twist * rn);
}
float arcOf(vec2 q) { return 6.2831853 * max(length(q), 0.05) / p_hands; }
`;

/**
 * The cover: everything the hand has swept (closing, `c` 0 to 1), then everything it has not yet swept again (opening,
 * `o` 0 to 1). Paint it with color 'primary', color2 'secondary', color3 'accent'.
 *
 * In the theme's own colours (`whole` 0) it is the theme's dark ink tinted toward c1 (the effect's deep colour) by
 * `tint`, with a band of c2 behind the hand. Recoloured (`whole` 1: the effect or this part given one colour, a list or
 * colour stops) it is c0 deepening to c1 toward the screen's edges, lit by c2 behind the hand: a glow in soft themes,
 * one solid band in flat ones. `act` (0 to 1) is how much the hand is moving, so the light goes out as it stops.
 * Set `px` to the theme's art pixel size (fx.look.theme.pixel): pixel themes then decide each art pixel whole.
 */
export const clockCover = defineShape({
  name: 'tech-transitions-clock-cover',
  about: 'The cover of a clock-hand wipe: wedges swept clockwise by one or more hands round a pivot, in dark ink tinted toward c1; recoloured (whole 1), c0 deepening to c1 toward the edges, lit by c2 behind each hand. Animate c from 0 to 1 to cover, then o from 0 to 1 to uncover.',
  params: { c: 0, o: 0, px: 0, soft: 1, tint: 0, whole: 0, hands: 1, start: 0, twist: 0, trail: 0.2, act: 0 },
  glsl: `${SECTOR}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float s = sectorOf(q);
  float arc = arcOf(q);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float sw = 0.12 * p_soft;
  float cover = 1.0;
  // Behind the hand, in wedge shares: how far the covered side reaches back from its edge (closing), or forward (opening).
  float behind = 0.0;
  if (p_c < 0.999) {
    float front = fillw((s - p_c) * arc, sw);
    float back = fillw(-s * arc, sw);
    // Art pixels decide each pixel whole, so a wedge (covered or not) under a pixel and a half wide would break into
    // dots: such a sliver is joined to the side it borders.
    float hc = step(s, p_c) * step(1.5 * PIXEL, p_c * arc);
    hc = max(hc, step((1.0 - p_c) * arc, 1.5 * PIXEL) * step(0.001, p_c));
    cover = mix(front * back, hc, hard);
    behind = p_c - s;
  } else if (p_o > 0.001) {
    float front = fillw((p_o - s) * arc, sw);
    float back = fillw((s - 1.0) * arc, sw);
    float ho = step(p_o, s) * step(1.5 * PIXEL, (1.0 - p_o) * arc);
    ho = max(ho, step(p_o * arc, 1.5 * PIXEL));
    cover = mix(front * back, ho, hard);
    behind = s - p_o;
  }
  if (p_c <= 0.001 || p_o >= 0.999) cover = 0.0;
  vec3 colour = mix(INK, c1, p_tint);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float far = length(q) / reach;
  float lit = 1.0 - smoothstep(0.0, max(p_trail, 0.02), behind);
  lit = mix(lit, step(behind, 0.5 * p_trail), cel) * step(0.0, behind) * p_act;
  if (p_whole > 0.5) {
    float deep = mix(smoothstep(0.25, 0.9, far), step(0.6, far), cel);
    colour = mix(c0, c1, 0.8 * deep);
    colour = mix(colour, c2, mix(0.7 * lit, 0.55 * lit, cel));
  } else {
    colour = mix(colour, c2, mix(0.35 * lit, 0.45 * lit, cel));
  }
  return vec4(colour, cover);
}`,
});

/**
 * The hand: the leading edge of the sweep, a bright line from the pivot to beyond the screen, narrowing toward its tip.
 * `rim` is its half-width as a share of the screen height at the effect's own size, where one effect unit is 1/`units`
 * of half the screen, and UNIT (the play's scale times this part's size) makes it grow and shrink with both. `e` is
 * where the hand stands in its wedge (0 to 1) and `act` (0 to 1) how much it is moving: at 0 it is not drawn.
 * Paint it with color 'accent', color2 'core': the tip is c0, the end at the pivot c1.
 */
export const clockHand = defineShape({
  name: 'tech-transitions-clock-hand',
  about: 'The hand of a clock-hand wipe: a line along the leading edge of the sweep, c0 at its tip and c1 at the pivot, narrowing toward the tip. Animate e with the cover, act from 0 to 1 and back.',
  params: { e: 0, px: 0, rim: 0.02, units: 4, hands: 1, start: 0, twist: 0, act: 0 },
  glsl: `${SECTOR}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float s = sectorOf(q);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float far = length(q) / reach;
  float d = abs(s - p_e) * arcOf(q);
  float w = p_rim * (UNIT > 0.0 ? UNIT * p_units : 1.0) * (1.25 - 0.7 * far) * p_act;
  float hard = step(0.5, p_px);
  float line = mix(stroke(d, w), step(d, w), hard) * step(0.08, p_act);
  // Not drawn right at the pivot, where the hub stands, and the wedges' edges meet there.
  line *= smoothstep(0.0, 0.03, length(q));
  return vec4(mix(c1, c0, smoothstep(0.0, 0.7, far)), line);
}`,
});

/** The hub: a disc at the pivot with a ring round it, so the hands read as one clock. */
export const clockHub = defineShape({
  name: 'tech-transitions-clock-hub',
  about: 'The pivot of a clock-hand wipe: a disc of c0 with a ring of c1 round it, at the effect\'s centre. Animate k from 0 to 1 to grow it in and out.',
  params: { k: 0, hub: 0.04, units: 4, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = p_hub * (UNIT > 0.0 ? UNIT * p_units : 1.0) * p_k;
  float len = length(q);
  float hard = step(0.5, p_px);
  float disc = mix(fillw(len - r, 0.05), step(len, r), hard);
  float ring = mix(stroke(len - r * 1.9, r * 0.35), step(abs(len - r * 1.9), r * 0.35), hard);
  float on = step(0.001, p_k);
  return vec4(mix(c0, c1, ring * (1.0 - disc)), max(disc, ring) * on);
}`,
});

/**
 * The dial: tick marks on a ring round the pivot, shown only where the cover already is, so the clock face appears as the
 * hand passes. Every third mark is longer and drawn in c1. `ticks` marks; `ring` is the dial's radius as a share of half
 * the screen height. Paint it with color 'core', color2 'accent'.
 */
export const clockTicks = defineShape({
  name: 'clock-ticks',
  about: 'The dial of a clock-hand wipe: tick marks on a ring, drawn only on the swept wedges, every third one longer and in c1. Animate c and o with the cover and k from 0 to 1 to fade the dial in.',
  params: { c: 0, o: 0, px: 0, ticks: 12, ring: 0.82, size: 0.03, units: 4, hands: 1, start: 0, twist: 0, k: 0 },
  glsl: `${SECTOR}
float sweptAt(vec2 q) {
  float s = sectorOf(q);
  if (p_c < 0.999) return step(s, p_c) * step(0.001, p_c);
  return step(p_o, s) * step(p_o, 0.999);
}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float len = length(q);
  float ang = atan(q.x, q.y + 1e-5);
  float n = max(p_ticks, 1.0);
  float idx = floor(ang / 6.2831853 * n + 0.5);
  float a = idx * 6.2831853 / n;
  float tang = len * sin(ang - a);
  float rad = len - p_ring;
  float unit = p_size * (UNIT > 0.0 ? UNIT * p_units : 1.0);
  float big = step(abs(mod(abs(idx), 3.0)), 0.5);
  float half_len = unit * mix(1.0, 2.2, big);
  float half_w = unit * 0.28;
  float d = max(abs(tang) - half_w, abs(rad) - half_len);
  float hard = step(0.5, p_px);
  float mark = mix(fillw(d, 0.03), step(d, 0.0), hard);
  // Is this tick's own centre swept? One decision per mark, so a mark is whole or absent, never cut by the hand.
  vec2 centre = vec2(sin(a), cos(a)) * p_ring;
  mark *= sweptAt(centre) * step(0.001, p_k);
  mark *= step(abs(tang), unit * 2.0) * step(0.5, p_ticks);
  return vec4(mix(c0, c1, big), mark);
}`,
});
