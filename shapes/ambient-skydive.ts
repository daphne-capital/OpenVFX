// A freefall star: skydivers in a ring, each gripping the wrists of its two neighbours. Seen from below, spread-eagled:
// a body and helmet, two legs trailing outward and two arms reaching along the ring to meet the next diver's hand at the
// middle of the gap. `phase` turns the ring; a whole number of turns per layer period repeats exactly.
import { defineShape } from '../core/define.ts';

export const skydiveStar = defineShape({
  name: 'skydive-star',
  about: 'Up to eight skydivers round a ring, each reaching to grip its neighbours. c0 the divers, c1 the grips where hands meet, c2 the helmets. radius, body and link are fractions of the quad half-size; phase is in turns.',
  params: { count: 4, radius: 0.5, phase: 0, body: 0.07, link: 1 },
  glsl: `float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0));
}
vec2 rot(vec2 v, float a) { return vec2(cos(a) * v.x - sin(a) * v.y, sin(a) * v.x + cos(a) * v.y); }
vec4 shape(vec2 uv) {
  float n = max(p_count, 2.0);
  float dLimbs = 1.0e3;
  float dBody = 1.0e3;
  float dHead = 1.0e3;
  float dGrip = 1.0e3;
  float lw = p_body * 0.32;
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, p_count);
    float a = 6.2831853 * (p_phase + float(i) / n);
    float aPrev = 6.2831853 * (p_phase + float(i - 1) / n);
    float aNext = 6.2831853 * (p_phase + float(i + 1) / n);
    vec2 dirOut = vec2(cos(a), sin(a));
    vec2 pos = p_radius * dirOut;
    vec2 mNext = 0.5 * (pos + p_radius * vec2(cos(aNext), sin(aNext)));
    vec2 mPrev = 0.5 * (pos + p_radius * vec2(cos(aPrev), sin(aPrev)));
    // Arms out along the ring to the hand-grip in the middle of each gap.
    float arms = min(seg(uv, pos, mNext), seg(uv, pos, mPrev)) - lw;
    // Legs trailing outward, a little apart.
    vec2 foot = pos + dirOut * p_body * 2.3;
    float legs = min(seg(uv, pos, foot + rot(dirOut, 0.5) * p_body * 0.6), seg(uv, pos, foot + rot(dirOut, -0.5) * p_body * 0.6)) - lw;
    float body = length(uv - pos) - p_body * 0.8;
    float head = length(uv - (pos - dirOut * p_body * 1.2)) - p_body * 0.55;
    float grip = min(length(uv - mNext), length(uv - mPrev)) - p_body * 0.42 * p_link;
    dLimbs = min(dLimbs, mix(1.0e3, min(arms, legs), on));
    dBody = min(dBody, mix(1.0e3, body, on));
    dHead = min(dHead, mix(1.0e3, head, on));
    dGrip = min(dGrip, mix(1.0e3, grip, on));
  }
  float dDiver = min(min(dLimbs, dBody), dHead);
  float d = min(dDiver, dGrip);
  vec3 rgb = mix(c1, c0, step(dDiver, dGrip));
  rgb = mix(rgb, c2, step(dHead, 0.0));
  return vec4(inked(rgb, d * 3.0), fillw(d, 0.12));
}`,
});
