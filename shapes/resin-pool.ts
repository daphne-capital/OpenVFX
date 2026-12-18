import { defineShape } from '../core/index.ts';

// The cured edge is a second, slightly lower copy of the meniscus. Both
// contours use the same low harmonics so the lip keeps a uniform thickness.
export const resinPool = defineShape({
  name: 'resin-pool',
  about: 'A shallow pour of glossy resin with a rounded lip and trapped air.',
  params: { depth: 0.11, gloss: 0.7, charge: 0.5 },
  glsl: `float resinEdge(vec2 q) {
  vec2 n = q / max(0.001, length(q));
  float lobe = n.x * (n.x*n.x - 3.0*n.y*n.y);
  float wave = (4.0*n.x*n.y) * (n.x*n.x - n.y*n.y);
  return length(q) - 0.84 - 0.053*lobe - 0.037*wave - 0.034*sin(7.0*q.x + 3.0*q.y + PLAY*5.0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.52) - vec2(0.0, p_depth*0.45);
  float d = resinEdge(q);
  float side = resinEdge(q + vec2(0.0, p_depth));
  float edge = min(d, side);
  float rim = 1.0 - smoothstep(0.0, 0.13, abs(d + 0.055));
  float caustic = smoothstep(0.12, 0.74, -q.y + q.x*0.26);
  float flow = sin(9.0*q.y + 3.0*sin(3.0*q.x + PLAY) + PLAY*6.0);
  float lit = 0.14 + 0.17*flow + 0.52*caustic + rim*0.33;
  vec3 resin = mix(c0, c1, clamp(lit, 0.04, 0.91));
  resin *= 0.56 + 0.36*caustic + 0.17*p_charge;
  // Backscatter from the live channel picks out a band in the pour and
  // gathers along the raised edge, leaving the deeper resin visible below.
  float band = 1.0 - smoothstep(0.01, 0.53, abs(q.y - 0.25*q.x + 0.09*flow));
  resin = mix(resin, c2, 0.29*rim + 0.44*p_charge*band);
  vec3 lip = mix(c0*0.43, mix(c1, c2, 0.48)*0.78, smoothstep(-0.15, 0.0, side));
  resin = mix(lip, resin, fillw(d, 0.07));
  float shine = stroke(d + 0.092, 0.045) * smoothstep(0.37, 0.54, q.y - 0.42*q.x);
  shine += stroke(d + 0.056, 0.023) * smoothstep(0.41, 0.63, -q.y + 0.24*q.x);
  for (int i = 0; i < 6; i++) {
    float j = float(i);
    vec2 ctr = vec2(-0.5 + 0.19*j, (0.29 + 0.13*sin(j*4.5 + PLAY*5.0))*cos(j*3.14159));
    vec2 b = (q - ctr)*vec2(1.0, 0.64);
    float r = 0.021 + 0.021*(0.5 + 0.5*cos(j*2.4));
    float bead = length(b) - r;
    resin = mix(resin, c0*0.45, fillw(bead, 0.05)*0.8);
    shine += stroke(bead, 0.013) * smoothstep(-r, r, b.y-b.x);
  }
  resin = mix(resin, c2, clamp(shine*p_gloss, 0.0, 1.0));
  return vec4(inked(resin, edge), fillw(edge, 0.12));
}`,
});
