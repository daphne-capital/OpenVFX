import { defineShape } from '../core/define.ts';

// Shared distance field: the light can stay on the exact contour even when the host hides the paint.
export const crashProfile = defineShape({
  name: 'crash-profile',
  about: 'A low coupe in profile, or just the reflected light travelling around its edges.',
  params: { roof: 0.32, band: 0.035, trace: 0, front: 1, erase: 1, roll: 0, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.55);
  float x = q.x, y = q.y;
  // Chamfer the nose and tail, then blend the two sloping pillars into the beltline.
  float deck = min(0.139 - 0.053*x, min(0.353 - 0.35*x, 0.53 + 0.43*x));
  float glass = min(p_roof, min(0.399 - 0.68*x, 0.54 + 0.69*x));
  float shell = max(abs(x) - 0.876, max(-0.13 - y, y - max(deck, glass)));
  shell = max(shell, abs(x) - 0.943 - 0.75*y);
  shell -= 0.014;
  vec2 axle = vec2(abs(x + 0.014) - 0.56, y + 0.126);
  float r = length(axle);
  float edge = min(shell, r - 0.155);
  float windowEdge = max(y - glass + 0.037, max(deck + 0.013 - y, 0.017 - abs(x + 0.13 - 0.24*y)));
  float arc = abs(r - 0.174);
  float release = 1.0 - p_erase;
  float cut = max(x - (1.06 - 2.18 * release * release), -p_front - x);
  if (p_trace > 0.5) {
    float crest = 1.0 - smoothstep(0.0, 0.31, abs(x + p_front - 0.08));
    float lit = min(abs(edge), max(arc, -axle.y));
    float w = p_band * (0.51 + 0.41*crest + 0.13*smoothstep(0.0, 0.16, y));
    float d = max(lit - w, cut);
    float a = max(fillw(d, 0.05), EDGE * 0.62 * halo(max(0.0, d), 0.082));
    vec3 col = mix(c0, c1, smoothstep(-0.13, 0.19, y));
    col = mix(col, c2, max(crest, 0.64 * (1.0 - smoothstep(0.0, w, lit))));
    return vec4(col, a);
  }
  vec3 body = mix(c1, c0, 0.24 + 0.69*smoothstep(-0.105, 0.1, y));
  float waist = abs(y - 0.029 + 0.053*x);
  body = mix(body, c2, 0.86*fillw(waist - 0.012, 0.035));
  float shine = 1.0 - smoothstep(0.025, 0.07, abs(x - y*0.51 - p_glint));
  body = mix(body, mix(c1, c2, 0.15 + 0.74*shine), fillw(windowEdge, 0.1));
  float lamp = max(abs(x) * -1.0 + 0.761, abs(y - 0.032 + 0.044*x) - 0.025);
  body = mix(body, c2, fillw(lamp, 0.06));
  float spoke = cos(5.0 * (atan(axle.y, axle.x + 0.00001) + p_roll));
  float hub = max(1.0 - smoothstep(0.023, 0.036, r), fillw(abs(r - 0.098) - 0.012, 0.04));
  vec3 wheel = mix(c1, c0, 0.78 * step(0.51, spoke) * step(r, 0.095));
  body = mix(body, mix(wheel, c2, hub), fillw(r - 0.173, 0.15));
  float stripe = floor(y * 29.0);
  float breakup = hash21(vec2(stripe, PLAY));
  float cross = abs(fract(y * 29.0) - 0.5);
  float trail = x + 3.1 * release - 1.0 - breakup * 0.79;
  float d = max(edge, max(trail, (cross - 0.51 + 0.54 * release) / 29.0));
  if (release < 0.02) d = edge;
  return vec4(inked(body, 2.8*edge), fillw(d, 0.07));
}`,
});
