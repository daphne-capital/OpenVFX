// Shapes for an aerial cable car: a lattice pylon with a wheel at its top, and a hanging cabin on its grip.
import { defineShape } from '../core/define.ts';

/**
 * A lattice pylon. The quad is [half-width, half-height] in units: the ground is at 90% of the quad's half-height below its centre, the
 * cable's wheel sits at 84% of its height. Legs are c0, braces and rungs c1, the cap and wheel c2. `w` is the line width
 * in units, `braces` the number of cross-braced bays.
 */
export const cablePylon = defineShape({
  name: 'cable-pylon',
  about: 'A tapering lattice pylon with a cap and a cable wheel at its top; uses the quad as [half-width, half-height].',
  params: { w: 0.06, braces: 4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  float k = 1.0 / min(S.x, S.y);
  vec2 q = uv * S;
  float ppx = PIXEL * S.y;
  float w = max(p_w, 0.9 * ppx);
  float yb = -0.9 * S.y;
  float yt = 0.84 * S.y;
  float t = clamp((q.y - yb) / (yt - yb), 0.0, 1.0);
  float bw = 0.7 * S.x;
  float tw = 0.2 * S.x;
  float xl = mix(bw, tw, t);
  float above = max(step(yt + 0.02, q.y), step(q.y, yb - 0.005));
  float dLeg = abs(abs(q.x) - xl) * 0.96 - w;
  float N = max(p_braces, 1.0);
  float ct = t * N;
  float cell = floor(ct);
  float lt = fract(ct);
  float sgn = mod(cell, 2.0) * 2.0 - 1.0;
  float dBr = abs(q.x - sgn * (2.0 * lt - 1.0) * xl) * 0.62 - w * 0.75;
  float dRung = abs(lt - 0.0) * (yt - yb) / N;
  dRung = min(dRung, (1.0 - lt) * (yt - yb) / N) - w * 0.7;
  float inside = step(abs(q.x), xl);
  float gap = (1.0 - inside) * 4.0;
  dBr += gap;
  dRung += gap;
  float dCap = max(abs(q.x) - (tw + 0.1 * S.x), abs(q.y - (yt - 0.02 * S.y)) - 0.05 * S.y);
  float dWheel = abs(length(q - vec2(0.0, yt + 0.0)) - 0.08 * S.y) - w * 0.8;
  float dHub = length(q - vec2(0.0, yt)) - 0.04 * S.y;
  float dTop = min(dCap, min(dWheel, dHub));
  float dBody = min(dLeg, min(dBr, dRung)) + above * 8.0;
  float dAll = min(dBody, dTop);
  vec3 col = c0;
  col = mix(col, c1, step(min(dBr, dRung), dLeg) * step(dBody, dTop));
  col = mix(col, c2, step(dTop, dBody));
  return vec4(inked(col, dAll * k), fillw(dAll * k, 0.05));
}`,
});

/**
 * A cabin hanging from its grip on the cable. The quad is square; the grip is near the top and `swing` turns the whole
 * cabin about it, in radians. The hanger and roof are c1, the body c0, the windows c2, the stripe c1.
 */
export const cableCabin = defineShape({
  name: 'cable-cabin',
  about: 'A cable car cabin on its hanger, swinging about its grip at the top of the quad.',
  params: { swing: 0, w: 0.04 },
  glsl: `float rbox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 g = vec2(0.0, 0.88);
  float c = cos(p_swing);
  float s = sin(p_swing);
  vec2 d0 = uv - g;
  vec2 q = vec2(c * d0.x - s * d0.y, s * d0.x + c * d0.y) + g;
  float w = max(p_w, 1.1 * PIXEL);
  float dHang = max(abs(q.x) - w, max(q.y - g.y, 0.4 - q.y));
  float dGrip = rbox(q - vec2(0.0, g.y - 0.02), vec2(0.17, 0.07), 0.04);
  float dRoof = rbox(q - vec2(0.0, 0.36), vec2(0.4, 0.08), 0.06);
  float dBody = rbox(q - vec2(0.0, -0.13), vec2(0.62, 0.41), 0.13);
  float dWin = rbox(q - vec2(0.0, -0.04), vec2(0.5, 0.15), 0.05);
  float mull = max(abs(abs(q.x) - 0.17) - max(0.025, 0.9 * PIXEL), abs(q.y + 0.04) - 0.15);
  float dWinA = max(dWin, -mull);
  
  float stripe = step(abs(q.y + 0.37), 0.06);
  float dTop = min(dHang, min(dGrip, dRoof));
  float d = min(dBody, dTop);
  vec3 col = c0;
  col = mix(col, c1, step(dTop, dBody) + stripe * step(dBody, 0.0));
  col = mix(col, c2, step(dWinA, 0.0) * step(dBody, 0.0) * step(0.0, 1.0));
  return vec4(inked(col, d), fill(d));
}`,
});
