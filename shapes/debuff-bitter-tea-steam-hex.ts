// Shapes for debuff.bitter-tea-steam-hex: a ringed saucer with turning hex marks and a brewing tea swirl.
import { defineShape } from '../core/define.ts';

/**
 * A cursed ringed saucer sitting on the floor (`space: 'ground'`): an outer porcelain rim (c0), an inner tea-stain
 * ring (c1), a swirling brew pool inside on soft themes, and six rotating hex notches (c2) spaced round the rim.
 * Whole steps of `turn` keep the loop seamless.
 */
export const hexSaucer = defineShape({
  name: 'hex-saucer',
  about: 'A ringed saucer with an inner brew stain, soft tea swirl and rotating hex marks round the rim.',
  params: {
    radius: 0.82,
    inner: 0.48,
    width: 0.075,
    marks: 6,
    mark: 0.095,
    turn: 1,
    pool: 0.34,
    bloom: 0.95,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float wOut = p_width * 0.5;
  float wIn = p_width * 0.4;
  float dOuter = abs(r - p_radius) - wOut;
  float dInner = abs(r - p_inner) - wIn;

  // Six hex diamond notches between the inner stain ring and outer rim, stepping smoothly per loop period.
  float nMarks = max(p_marks, 1.0);
  float cell = 6.2831853 / nMarks;
  float spin = U * cell * p_turn;
  float k = floor((ang - spin) / cell + 0.5);
  float ca = k * cell + spin;
  float midR = 0.5 * (p_radius + p_inner);
  vec2 dir = vec2(cos(ca), sin(ca));
  vec2 tanv = vec2(-dir.y, dir.x);
  vec2 rel = uv - midR * dir;
  vec2 q = vec2(dot(rel, dir), dot(rel, tanv));
  float dMark = (abs(q.x) * 1.05 + abs(q.y) * 1.35) - p_mark;

  float outerA = fill(dOuter);
  float innerA = fill(dInner);
  float markA = step(0.001, p_mark) * fill(dMark / max(p_mark * 1.35, 0.001));
  float solidA = max(max(outerA, innerA), markA);

  // Swirling tea brew inside the inner ring (soft themes only; p_pool is 0 on flat themes).
  float rn = r / max(p_inner, 0.01);
  float swirl = 0.5 + 0.5 * cos(3.0 * (ang - 6.2831853 * U) + 5.2 * rn);
  float poolA = p_pool * fill(r - p_inner) * (0.45 + 0.55 * swirl) * smoothstep(0.03, 0.38, rn);

  // Soft outer rim and mark glow that tapers out before the quad edge so it never clips into flat sides.
  float dMinRing = min(dOuter, dInner);
  float dMinAll = min(dMinRing, dMark);
  float bloomA = EDGE * p_bloom * 0.62 * halo(max(dMinAll, 0.0), p_width * 2.0 + 0.06) * (1.0 - smoothstep(0.82, 0.96, r));
  float cover = max(solidA, max(bloomA, poolA));

  // Scale ink distance on thin bands so flat themes keep a crisp sliver of ink rather than turning solid black.
  float inkOuter = dOuter * max(1.0, 0.055 / max(wOut, 0.0001));
  float inkInner = dInner * max(1.0, 0.055 / max(wIn, 0.0001));
  vec3 outerRgb = inked(c0, inkOuter);
  vec3 innerRgb = inked(c1, inkInner);

  vec3 ringRgb = mix(outerRgb, innerRgb, step(dInner, dOuter));
  vec3 solidRgb = mix(ringRgb, c2, 1.0 - smoothstep(-0.015, 0.0, dMark - dMinRing));
  vec3 poolRgb = mix(c1, c0, 0.45 * swirl);
  vec3 rgb = mix(poolRgb, solidRgb, clamp(solidA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
