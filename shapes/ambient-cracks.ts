// Cracks in a rock face: a handful of kinked fissures splitting out of the strike point, one random pattern per play.
import { defineShape } from '../core/define.ts';

/**
 * Up to eight kinked cracks from the centre of the quad, thick at the strike and tapering to the tips. `reach` is
 * how far the longest crack runs as a share of the quad half-size and `grow` 0..1 how much of it is split open, so a
 * crack can race out and then hold. `pit` is the radius of the dent at the strike. The pattern is fixed by PLAY, so a
 * bright flash layer and a dull scar layer of one play crack the same way. c0 is the crack near the strike and c1 its
 * far tips.
 */
export const cracks = defineShape({
  name: 'ambient-cracks',
  about: 'Kinked cracks splitting outward from the centre, thick at the strike and thin at the tips, with a small dent at the middle.',
  params: { branches: 6, reach: 0.9, grow: 1, width: 0.07, jag: 1, turn: 0, pit: 0.07, glow: 1 },
  glsl: `float crSeg(vec2 p, vec2 a, vec2 b, out float h) {
  vec2 pa = p - a, ba = b - a;
  h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float best = 1e3;
  float along = 0.0;
  float pl = floor(PLAY * 97.0);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_branches);
    float h1 = hash21(vec2(fi, pl)) * 2.0 - 1.0;
    float h2 = hash21(vec2(fi + 11.0, pl)) * 2.0 - 1.0;
    float h3 = hash21(vec2(fi + 23.0, pl));
    float ang = (fi + 0.5 * h1) / max(p_branches, 1.0) * 6.2831853 + p_turn;
    float len = p_reach * p_grow * (0.5 + 0.5 * h3);
    vec2 dir = vec2(cos(ang), sin(ang));
    vec2 nrm = vec2(-dir.y, dir.x);
    vec2 m = dir * len * 0.42 + nrm * len * 0.13 * h1 * p_jag;
    vec2 e = dir * len + nrm * len * 0.12 * h2 * p_jag;
    float ha, hb;
    float da = crSeg(uv, vec2(0.0), m, ha);
    float db = crSeg(uv, m, e, hb);
    float t = da < db ? ha * 0.42 : 0.42 + hb * 0.58;
    float w = p_width * mix(1.0, 0.3, t);
    float d = (da < db ? da : db) - w * 0.5;
    d = mix(1e3, d, on);
    along = d < best ? t : along;
    best = min(best, d);
  }
  float pit = length(uv) - p_pit * min(1.0, p_grow * 4.0);
  float inPit = step(pit, best);
  along = mix(along, 0.0, 1.0 - inPit);
  best = min(best, pit);
  float a = max(fillw(best, p_width), EDGE * 0.4 * p_glow * halo(max(best, 0.0), p_width * 2.2));
  return vec4(mix(c0, c1, smoothstep(0.0, 0.8, along)), a);
}`,
});
