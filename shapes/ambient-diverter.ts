// Parts of a sorting line: a belt of slats that rolls between two rails, and a parcel that rides it.
//
// Nothing here reads T or SEED, so a play is a pure function of its age. The belt's motion is the `scroll` input:
// pass it as a curve that grows with time and the slats travel along +x, the chute's too in its own direction.
import { defineShape } from '../core/define.ts';

/** A rolling belt (or chute): slats across a lane with a rail down each side, studs on the rails. */
export const beltStrip = defineShape({
  name: 'belt-strip',
  about:
    'A belt of slats between two rails, as long as the quad. c0 the slats, c1 the gaps between them and the rails, c2 ' +
    'the studs on the rails and the second half of each slat. scroll slides the slats along +x (in slats), slats is how many fit the length, rail the ' +
    'rail width as a share of the lane, gap the dark gap between slats as a share of a slat.',
  params: { scroll: 0, slats: 12, rail: 0.22, gap: 0.14 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(ASPECT, 1.0);
  vec2 b = vec2(ASPECT - 0.14, 0.84);          // inside the quad with a margin for the soft edge
  vec2 q = abs(p) - b + 0.1;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;
  float edge = 0.84 * (1.0 - p_rail);
  bool onRail = abs(p.y) > edge;
  float x = p.x / (2.0 * ASPECT) * p_slats + p_scroll;
  float f = fract(x);
  float aa = max(fwidth(x), 0.002);
  // A thin dark gap at the start of each slat; a lighter leading half for a little roll.
  float gapLine = 1.0 - smoothstep(p_gap, p_gap + aa, f);
  vec3 col = mix(c0, mix(c0, c2, 0.55), step(0.5, f));   // every second half-slat takes the third colour
  col = mix(col, c1, gapLine);
  if (onRail) {
    float stud = step(abs(fract(x * 0.5 + 0.25) - 0.5), 0.12);
    col = mix(c1, c2, stud * step(0.2, p_rail));
  }
  return vec4(inked(col, d), fill(d));
}`,
});

/** A parcel seen from above: a rounded box with a strip of tape across it and a lit corner. */
export const parcelBox = defineShape({
  name: 'parcel-box',
  about:
    'A parcel seen from above: a rounded square. c0 the cardboard, c1 the tape across it, c2 the lit top corner. tape is ' +
    'the tape width as a share of the box (0 for none), corner the roundness.',
  params: { tape: 0.2, corner: 0.16 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.82) + p_corner;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_corner;
  vec3 col = c0;
  // A lighter corner at the top left and a darker one at the bottom right: the box has height.
  float lit = clamp((uv.y - uv.x) * 0.5, -1.0, 1.0);
  col = mix(col, c2, smoothstep(0.35, 1.0, lit) * 0.7);
  col = mix(col, col * 0.8, smoothstep(0.35, 1.0, -lit));
  float tape = step(abs(uv.x), p_tape) * step(abs(uv.y), 0.82 - 0.02);
  col = mix(col, c1, tape);
  return vec4(inked(col, d), fill(d));
}`,
});
