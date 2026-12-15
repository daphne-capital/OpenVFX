// Coils of thick liquid seen from the side: glossy horizontal capsules, up to three to a quad so a tall stack costs few draw
// items. Everything is in units, relative to the quad's centre, so a long coil and a short one keep the same real thickness
// and the same soft edge however big the quad that holds them. Nothing in it moves by itself: the effect sets every number.
import { defineShape } from '../core/define.ts';

export const viscousCoil = defineShape({
  name: 'viscous-coil',
  about:
    'Up to three horizontal capsules of glossy liquid in one quad (a coil with thick 0 is not drawn): c0 the body, c1 the ' +
    'bright streak along the top, c2 the shadow along the underside (when tone is 1; with tone 0 the shadow is c0 darkened). ' +
    'x, y, len and thick, numbered 1 to 3, are a coil\'s centre across and up from the quad centre, half-length and half-thickness, ' +
    'in units; the highest coil is drawn on top. shine is the strength of the streak (0 none); scale is a typical coil ' +
    'half-thickness, which sets how soft the edge and the ink outline are.',
  params: {
    x1: 0, y1: 0, len1: 0.7, thick1: 0.16,
    x2: 0, y2: 0, len2: 0.7, thick2: 0,
    x3: 0, y3: 0, len3: 0.7, thick3: 0,
    shine: 1, tone: 1, scale: 0.25,
  },
  thin: '',
  glsl: `// One coil: its distance (negative inside) and the vertical position within it, -1 at the bottom to 1 at the top.
float coilDist(vec2 q, float x, float y, float L, float r, out float t) {
  float rr = max(r, 1e-3);
  float LL = max(L, rr);
  vec2 e = vec2(max(abs(q.x - x) - (LL - rr), 0.0), q.y - y);
  t = clamp((q.y - y) / rr, -1.0, 1.0);
  return length(e) - rr;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  // A distance in units, turned into the quad's own units, but with the softness and ink of a quad one coil big.
  float k = 1.0 / SIZE.y;
  float rel = p_scale * k;
  float xs[3] = float[3](p_x1, p_x2, p_x3);
  float ys[3] = float[3](p_y1, p_y2, p_y3);
  float ls[3] = float[3](p_len1, p_len2, p_len3);
  float rs[3] = float[3](p_thick1, p_thick2, p_thick3);
  float a = 0.0;
  float top = -1e9;
  vec3 col = c0;
  float glowA = 0.0;
  for (int i = 0; i < 3; i++) {
    float live = step(0.0001, rs[i]);
    float t;
    float d = coilDist(q, xs[i], ys[i], ls[i], rs[i], t);
    float dk = d * k;
    float ai = fillw(dk, rel) * live;
    glowA = max(glowA, EDGE * 0.4 * halo(max(dk, 0.0), 0.22 * rel) * live);
    if (ai > 0.02 && ys[i] >= top) {
      top = ys[i];
      vec3 shade = mix(c0 * 0.55, c2, p_tone);
      vec3 base = mix(shade, c0, smoothstep(-0.95, 0.3, t));
      float along = abs(q.x - xs[i]) / max(ls[i], rs[i]);
      float hl = smoothstep(0.3, 0.62, t) * (1.0 - smoothstep(0.4, 0.95, along)) * p_shine;
      base = mix(base, c1, clamp(hl, 0.0, 1.0));
      col = inked(base, dk / rel * 0.5);
      a = ai;
    }
  }
  return vec4(col, max(a, glowA));
}`,
});
