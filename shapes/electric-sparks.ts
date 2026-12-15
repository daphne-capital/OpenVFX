import { defineShape } from '../core/define.ts';

/**
 * Short erratic zigzag electric arcs crackling out from the origin.
 * Up to 4 arcs, each a 6-segment polyline staying inside length(uv) <= 0.78 so its glow never clips the quad edge.
 */
export const shortArcs = defineShape({
  name: 'short-arcs',
  about: 'Short erratic zigzag arcs jumping from a fault at the origin; c0 is hot core, c1 main electric glow, c2 outer halo.',
  params: { count: 3, width: 0.045, jag: 0.16, snap: 18, reach: 0.72 },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float beat = p_snap > 0.5 ? floor(mod(T * p_snap, 1024.0)) : 0.0;
  float s0 = fract(SEED * 17.31 + beat * 0.137);
  float dMin = 10.0;
  int nArcs = int(clamp(floor(p_count + 0.5), 1.0, 4.0));
  for (int i = 0; i < 4; i++) {
    if (i < nArcs) {
      float fi = float(i);
      float ang = hash21(vec2(fi + 1.3, s0 * 53.7)) * 6.2831853;
      float len = p_reach * (0.58 + 0.42 * hash21(vec2(fi + 7.1, s0 * 31.9)));
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 perp = vec2(-dir.y, dir.x);
      vec2 prev = vec2(0.0);
      for (int k = 1; k <= 5; k++) {
        float fk = float(k) / 5.0;
        float h = hash21(vec2(fi * 11.3 + float(k) * 3.7, s0 * 71.1)) - 0.5;
        float env = sin(fk * 3.1415926);
        vec2 nextPt = dir * (fk * len) + perp * (h * p_jag * 2.0 * env);
        dMin = min(dMin, segDist(uv, prev, nextPt));
        prev = nextPt;
      }
    }
  }
  float w = p_width > 0.001 ? max(p_width, PIXEL * 1.15) : 0.0;
  float d = dMin - w * 0.5;
  float core = w > 0.0 ? fillw(d + w * 0.22, w * 1.4) : 0.0;
  float body = w > 0.0 ? fillw(d, w * 2.0) : 0.0;
  float glowA = w > 0.0 ? EDGE * 0.78 * halo(max(d, 0.0), w * 3.4 + 0.045) : 0.0;
  vec3 col = mix(c2, c1, clamp(body + glowA * 0.72, 0.0, 1.0));
  col = mix(col, c0, core);
  float a = max(body, glowA);
  return vec4(col, a);
}`,
});
