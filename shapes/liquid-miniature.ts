// The doorway shrink pull (liquid.miniature-worlds): `doorCasing` is the doorway that holds its outline, `roomTunnel` is
// the room behind it contracting to a small lit window, its walls drawn as nested outlines that wobble like a pulled
// liquid. Both read the doorway's half-size (hw, hh) as shares of the quad's half-size, and its corner radius.
import { defineShape } from '../core/define.ts';

const RRECT = `
float rr(vec2 q, vec2 h, float r) {
  vec2 d = abs(q) - h + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
`;

export const doorCasing = defineShape({
  name: 'door-casing',
  about:
    'A doorway frame that holds its outline: a band of c0 just inside the edge of a rounded rectangle, a hot c1 line on ' +
    'its inner side and a soft halo outside in soft styles. hw, hh and round are shares of the quad half-size; width is the band.',
  params: { hw: 0.5, hh: 0.8, round: 0.08, width: 0.09 },
  thin: 'width',
  glsl: `${RRECT}
vec4 shape(vec2 uv) {
  float cel = 1.0 - smoothstep(0.1, 0.4, EDGE);
  float d = rr(uv, vec2(p_hw, p_hh), p_round);
  float w = max(p_width, 1e-4);
  float band = fillw(abs(d + w * 0.5) - w * 0.5, 0.3);
  float hot = stroke(d + w * 0.86, w * 0.1);
  float out_ = halo(max(d, 0.0), 0.22) * 0.45 * (1.0 - cel) * step(0.002, p_width);
  vec3 col = mix(c0, c1, hot);
  return vec4(inked(col, d + w * 0.1), max(band, out_));
}`,
});

export const roomTunnel = defineShape({
  name: 'room-tunnel',
  about:
    'The room behind a doorway contracting: nested outlines of the doorway (layers, up to 6) running down to a window of size ' +
    's (a share of the doorway), with rays from the doorway corners to the window corners, a faint c0 shading in soft styles, ' +
    'and a window of c1 lit toward c2 at its middle. s 1 is the doorway itself, 0 is nothing. wobble x agit ripples the walls.',
  params: { hw: 0.5, hh: 0.8, round: 0.08, s: 1, layers: 4, wobble: 0.5, agit: 0, width: 0.09, lit: 0.7 },
  thin: 'width',
  glsl: `${RRECT}
vec4 shape(vec2 uv) {
  float cel = 1.0 - smoothstep(0.1, 0.4, EDGE);
  vec2 H = vec2(p_hw, p_hh);
  float w = p_wobble * p_agit * 0.03 * sin(length(uv) * 16.0 - T * 9.0 + atan(uv.y, uv.x) * 3.0);
  float s = p_s;
  float alive = step(0.004, s);
  float dDoor = rr(uv, H, p_round);
  float inside = fill(dDoor + p_width * 0.9);
  float dWin = rr(uv, H * s, p_round * s) + w * s;
  float win = fill(dWin) * alive * mix(smoothstep(0.995, 0.85, s), step(s, 0.93), cel);
  float tun = inside * (1.0 - win);
  vec3 tcol = mix(c1, c0, smoothstep(0.0, 0.7, dWin));
  float ln = 0.0;
  float n = clamp(floor(p_layers + 0.5), 1.0, 6.0);
  for (int j = 0; j < 6; j++) {
    float on = step(float(j) + 0.5, n);
    float sj = pow(max(s, 0.004), (float(j) + 1.0) / (n + 1.0));
    ln = max(ln, on * stroke(rr(uv, H * sj, p_round * sj) + w * sj, p_width * 0.2));
  }
  vec2 q = abs(uv);
  vec2 B = H * s;
  vec2 ba = H * 0.97 - B;
  vec2 pa = q - B;
  float h = clamp(dot(pa, ba) / (dot(ba, ba) + 1e-6), 0.0, 1.0);
  float ray = stroke(length(pa - ba * h), p_width * 0.16) * step(0.02, 1.0 - s);
  float lines = max(ln, ray) * inside * alive;
  float x = clamp(-dWin / (min(H.x, H.y) * s + 1e-4), 0.0, 1.0);
  vec3 wcol = mix(c1, c2, p_lit * smoothstep(0.1, 0.65, x) * (1.0 - 0.85 * s));
  vec3 col = mix(tcol, inked(wcol, dWin), win);
  float a = max(tun * 0.5 * (1.0 - cel), win);
  col = mix(col, mix(c0, c2, 0.5), lines);
  a = max(a, lines);
  return vec4(col, a);
}`,
});
