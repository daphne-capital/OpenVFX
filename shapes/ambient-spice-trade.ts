// A dhow seen from the side: a curved hull, a mast and a triangular lateen sail that swings round the mast, drawn
// above the waterline; or, with `mirror` on, its broken reflection below the waterline. Everything is measured in
// units from the waterline (y up) and the quad's centre line is the waterline.
import { defineShape } from '../core/define.ts';

export const dhow = defineShape({
  name: 'dhow',
  about: 'A dhow from the side, or its wavering reflection. c0 the sail, c1 the hull, c2 the mast, yard and gunwale. The waterline is the quad centre line.',
  params: { len: 1.1, fs: 1, swing: 0, height: 1, flutter: 0.4, mirror: 0, refl: 0.5, slide: 0, ripple: 0.5 },
  glsl: `
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * h);
}
float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0;
  vec2 e1 = p2 - p1;
  vec2 e2 = p0 - p2;
  vec2 v0 = p - p0;
  vec2 v1 = p - p1;
  vec2 v2 = p - p2;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / max(dot(e0, e0), 0.0001), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / max(dot(e1, e1), 0.0001), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / max(dot(e2, e2), 0.0001), 0.0, 1.0);
  float s = e0.x * e2.y - e0.y * e2.x;
  s = s < 0.0 ? -1.0 : 1.0;
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * (d.y < 0.0 ? -1.0 : 1.0);
}
vec4 over(vec4 base, vec3 col, float a) {
  return vec4(mix(base.rgb, col, a), 1.0 - (1.0 - base.a) * (1.0 - a));
}
vec4 ship(vec2 q) {
  float L = p_len;
  vec2 s = vec2(q.x / p_fs, q.y);
  float k = 0.5 + 0.5 * p_fs;
  float u2 = 1.0 / SIZE.y;
  float t = clamp(s.x / L, -1.0, 1.0);
  float tt = t * t;
  float top = 0.44 + (t > 0.0 ? 0.45 : 0.7) * tt;
  float thick = 0.62 * pow(max(1.0 - tt, 0.0), 0.6);
  float dHull = max(max(s.y - top, top - thick - s.y) * 0.85, (abs(s.x) - L) * k) * u2;
  vec4 o = vec4(c1, 0.0);
  vec3 hullCol = mix(c1, c2, step(top - 0.09, s.y));
  o = over(o, inked(hullCol, dHull), fillw(dHull, 0.06));
  float mx = 0.15 * L;
  float mastTop = 0.4 + 1.45 * p_height;
  float dMast = max(abs(s.x - mx) * k - 0.03, max(0.25 - s.y, s.y - mastTop)) * u2;
  o = over(o, c2, fillw(dMast, 0.02));
  float ca = cos(p_swing);
  vec2 p = s;
  p.x += p_flutter * 0.08 * sin(p.y * 7.0 + T * 7.0) * abs(sin(p_swing));
  vec2 tk = vec2(mx + (0.85 * L - mx) * ca, 0.45);
  vec2 pk = vec2(mx + (0.45 * L - mx) * ca, mastTop);
  vec2 ck = vec2(mx + (-0.8 * L - mx) * ca, 0.5);
  float dSail = sdTri(p, tk, pk, ck) * k * u2;
  o = over(o, inked(c0, dSail), fillw(dSail, 0.1));
  float dFoot = max((sdSeg(p, tk, ck) * k - 0.09) * u2, dSail);
  o = over(o, c2, fillw(dFoot, 0.06));
  float dYard = (sdSeg(p, tk, pk) * k - 0.035) * u2;
  o = over(o, c2, fillw(dYard, 0.03));
  return o;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float soft = smoothstep(0.1, 0.3, EDGE);
  if (p_mirror < 0.5) {
    if (q.y < 0.0) return vec4(0.0);
    return ship(q);
  }
  if (q.y >= 0.0) return vec4(0.0);
  float depth = clamp(-q.y / SIZE.y, 0.0, 1.0);
  vec2 r = vec2(q.x - p_slide * depth * 1.2 + p_ripple * 0.1 * sin(q.y * 11.0 + T * 3.5) * (0.4 + depth), -q.y);
  vec4 c = ship(r);
  float fsoft = p_refl * (1.0 - 0.75 * depth) * (0.75 + 0.25 * sin(q.y * 28.0 + T * 2.0));
  float fflat = step(fract(q.y * 4.0 + 0.3 * sin(q.x * 2.0 + p_slide)), 0.25 + 0.7 * p_refl * (1.0 - depth)) * step(0.02, p_refl);
  return vec4(c.rgb * 0.85, c.a * mix(fflat, fsoft, soft));
}`,
});
