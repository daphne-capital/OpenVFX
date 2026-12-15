// A flock of doves for the dove burst: up to eight birds leave one point (the eave) and scatter along a fan, each
// flapping, slowing as it goes. Colours come only from c0, c1 and c2 (the layer's colour roles).
import { defineShape } from '../core/define.ts';

/**
 * A flock leaving the eave. flight (0..1) is how far into the scatter it is; birds is how many (up to 8); spread the
 * fan's width in radians, reach how far the farthest goes, in units; size a bird's length in units; flap the wing
 * beats a second. scale multiplies every bird's size (a flat theme thins it as the flock fades). span is the quad's
 * half-size in units; ex and ey where the flock leaves from, in units. c0 the body, c1 the near wing, c2 the far wing
 * and tail.
 */
export const doveFlock = defineShape({
  name: 'dove-flock',
  about: 'Up to eight flapping doves scattering from a point along a fan as flight runs 0 to 1. c0 body, c1 near wing, c2 far wing and tail. See the source for each number.',
  params: { flight: 0, birds: 6, spread: 2, reach: 2.2, size: 0.5, flap: 3, scale: 1, span: 4.4, ex: -0.6, ey: -0.9, aim: 1.4 },
  thin: 'scale',
  glsl: `float capsule(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
vec4 shape(vec2 uv) {
  float S = p_span;
  vec2 q0 = uv * S;
  vec3 rgb = vec3(0.0);
  float alpha = 0.0;
  float t = clamp(p_flight, 0.0, 1.0);
  float slow = 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_birds);
    float h1 = hash21(vec2(fi, floor(PLAY * 97.0)));
    float h2 = hash21(vec2(fi + 11.0, floor(PLAY * 53.0)));
    float h3 = hash21(vec2(fi + 23.0, floor(PLAY * 31.0)));
    float k = p_birds > 1.5 ? fi / (p_birds - 1.0) : 0.5;
    float a = p_aim + (k - 0.5) * p_spread + (h1 - 0.5) * 0.25;
    vec2 dir = vec2(cos(a), sin(a));
    float d = p_reach * (0.55 + 0.45 * h2) * slow;
    // A gentle bob on the way, so the flock does not fly on rails.
    float bob = 0.12 * sin(t * 6.0 + h3 * 6.283) * slow;
    vec2 pos = vec2(p_ex, p_ey) + dir * d + vec2(-dir.y, dir.x) * bob;
    float flip = dir.x < 0.0 ? -1.0 : 1.0;
    float sz = p_size * p_scale * (0.75 + 0.35 * h3) * (0.55 + 0.45 * smoothstep(0.0, 0.12, t));
    vec2 q = (q0 - pos) / max(sz, 1e-4);
    q.x *= flip;
    float tilt = clamp(atan(dir.y, abs(dir.x)), -0.6, 0.9) * 0.45;
    q = rot2(-tilt) * q;
    float ph = T * p_flap * 6.2831853 * (0.85 + 0.3 * h2) + h1 * 6.2831853;
    float fl = -0.7 + 0.9 * sin(ph);
    vec2 w = rot2(fl) * vec2(-0.32, 1.0);
    vec2 piv = vec2(0.08, 0.06);
    float dFar = capsule(q, piv + vec2(-0.08, 0.0), piv + vec2(-0.08, 0.0) + w * 0.8, 0.2, 0.04);
    float dNear = capsule(q, piv, piv + w * 1.0, 0.26, 0.05);
    float dBody = (length(q / vec2(0.55, 0.2)) - 1.0) * 0.18;
    float dHead = length(q - vec2(0.52, 0.09)) - 0.13;
    float dTail = capsule(q, vec2(-0.45, -0.02), vec2(-0.85, -0.1), 0.1, 0.03);
    float dAll = min(min(dBody, dHead), min(dNear, min(dFar, dTail))) * sz / S;
    float small = 0.12 * sz / S;
    vec3 col = c0;
    float dm = min(dBody, dHead);
    if (dTail < dm) col = mix(c2, c0, 0.2);
    if (dFar < min(dm, dTail)) col = mix(c2, c0, 0.45);
    if (dNear < min(dm, min(dTail, dFar))) col = mix(c1, c0, 0.62);
    float cov = fillw(dAll, small * 2.0) * on;
    float ink = dAll * max(1.0, 0.1 / max(small, 1e-4));
    vec3 shaded = inked(col, ink);
    rgb = mix(rgb, shaded, cov);
    alpha = max(alpha, cov);
  }
  return vec4(rgb, alpha);
}`,
});
