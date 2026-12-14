// The iris wipe's screen shapes (transition.iris): the cover and its rim, one shape each so each is its own part with
// its own colours. uv is -1..1 across the whole screen; (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round, effect-centred
// coordinates, in which the screen is 2 high.
import { defineShape } from '../core/define.ts';

/**
 * The radius of the hole at round point q: `open` 1 reaches the screen's far corner, 0 is shut. The wavy edge is seven
 * slow scallops that turn as it moves. Their depth fades in as the circle leaves the far corner and out as it reaches
 * it again, so an open iris is a whole circle at the corner: the first and last frames draw nothing even in a trough.
 */
const RADIUS = `float irisR(vec2 q) {
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float r = p_open * reach;
  float wave = p_wave * (1.0 - smoothstep(0.8, 1.0, p_open));
  // Skipped at 0, where atan at the very centre is not needed.
  if (wave > 0.0) r *= 1.0 + wave * sin(atan(q.y, q.x + 1e-5) * 7.0 + T * 1.5 + PLAY * 6.2831853);
  return r;
}
`;

/**
 * The cover: everything outside the hole. Paint it with color 'primary', color2 'secondary', color3 'accent'.
 *
 * In the theme's own colours (`whole` 0) it is the theme's dark ink tinted toward c1 (the effect's deep colour) by
 * `tint`. Recoloured (`whole` 1: the effect or this part given one colour, a list or colour stops) it is drawn in the
 * given colours, each with its own job: c0 (the first) is the cover itself, which deepens to c1 (the second) toward the
 * screen's edges, and c2 (the third) lights the cover along the hole's edge, a light that goes out as the hole shuts.
 * Soft themes shade in smooth ramps; flat themes (hard edges, or `px` set) in solid steps.
 *
 * Set `px` to the theme's art pixel size (fx.look.theme.pixel): pixel themes then decide each art pixel whole, at its
 * centre.
 */
export const irisCover = defineShape({
  name: 'iris-cover',
  about: 'The cover of an iris wipe: everything outside a closing circle, in dark ink tinted toward c1; recoloured (whole 1), c0 deepening to c1 toward the screen edges and lit by c2 along the hole. Animate open from 1 to 0 to cover the screen.',
  params: { open: 1, px: 0, soft: 1, wave: 0, tint: 0, whole: 0 },
  glsl: `${RADIUS}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float len = length(q);
  float d = irisR(q) - len;
  // The soft edge narrows as the hole closes, and a closed iris covers everything: a soft edge around a hole of
  // radius 0 would otherwise leave a see-through spot at the centre for as long as the screen is meant to be covered.
  float cover = fillw(d, 0.5 * min(1.0, p_open * 6.0) * p_soft);
  // Pixel themes hand every fragment of an art pixel the same uv (its centre), but fwidth of that snapped uv jumps
  // between 0 and a whole art pixel from one 2x2 fragment group to the next, so a soft edge would split art pixels.
  // There, decide each art pixel whole: in or out at its centre.
  cover = mix(cover, step(d, 0.0), step(0.5, p_px));
  if (p_open <= 0.001) cover = 1.0;
  vec3 colour = mix(INK, c1, p_tint);
  if (p_whole > 0.5) {
    float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
    // Deeper toward the screen's edges: a smooth ramp, or one solid step round the corners.
    float far = mix(smoothstep(0.5, 1.4, len), step(1.0, len), cel);
    // Lit along the hole's edge: a glow fading over a fifth of the screen height, or one solid band a tenth of it
    // wide; as the hole shuts the glow dims and the band narrows, both gone once it is shut, so the covered screen is
    // the cover alone.
    float lit = smoothstep(0.0, 0.3, p_open);
    float beyond = max(0.0, -d);
    float glow = (1.0 - smoothstep(0.0, 0.4, beyond)) * 0.65 * lit;
    float band = step(beyond, 0.2 * lit) * 0.55 * step(0.02, lit);
    colour = mix(mix(c0, c1, 0.8 * far), c2, mix(glow, band, cel));
  }
  return vec4(colour, cover);
}`,
});

/**
 * The rim: a ring round the hole. `rim` is its half-width as a share of the screen height at the effect's own size,
 * where one effect unit is 1/`units` of half the screen, and UNIT (the play's scale times this part's size) makes it
 * grow and shrink with both. Paint it with color 'primary', color2 'accent': it is drawn in c0, or in c1 with `hi` 1
 * (the whole effect recoloured, when the cover takes the first colour and the rim the third, the light along the edge).
 */
export const irisRim = defineShape({
  name: 'iris-rim',
  about: 'The rim of an iris wipe: a ring of c0 (c1 with hi 1) round a closing circle whose width follows the play\'s scale and the part\'s size. Animate open from 1 to 0 with the cover.',
  params: { open: 1, rim: 0.02, units: 4, px: 0, wave: 0, hi: 0 },
  glsl: `${RADIUS}
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = irisR(q);
  float d = r - length(q);
  float w = p_rim * (UNIT > 0.0 ? UNIT * p_units : 1.0);
  float hard = step(0.5, p_px);
  // Where the circle is passing a screen corner, the cover there is a thin wedge (inside: how far the cover reaches
  // past the circle toward that corner), so the first and last frames, where the circle only clips a corner, must not
  // leave specks of rim. Soft themes fade the rim in once the cover reaches past it, over at most the width of a thin
  // rim, so a wide rim is not half see-through for the whole move. Flat themes cannot fade (a half-faded rim on solid
  // paint is a muddy third colour): there the rim narrows with the wedge it borders, from its full width once the wedge
  // is as wide, to nothing once the wedge is half as wide, so the two leave together and no rim is left alone.
  vec2 corner = vec2(ASPECT * (q.x < 0.0 ? 1.0 + ANCHOR.x : 1.0 - ANCHOR.x), q.y < 0.0 ? 1.0 + ANCHOR.y : 1.0 - ANCHOR.y);
  float inside = length(corner) - r;
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float wf = min(w, 2.0 * max(0.0, inside - 0.5 * w));
  float soft = mix(stroke(d, w), step(abs(d), w), hard) * smoothstep(w, w + 3.0 * min(w, 0.035), inside);
  float solid = mix(stroke(d, wf), step(abs(d), wf), hard) * step(0.0001, wf);
  float rim = mix(soft, solid, cel) * step(0.001, p_open);
  return vec4(p_hi > 0.5 ? c1 : c0, rim);
}`,
});
