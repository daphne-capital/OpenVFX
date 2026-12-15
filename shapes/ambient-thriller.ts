// A shut door with light under it and a wall clock beside it, drawn in four modes of one shape so the layers agree
// on where everything stands:
//   mode 0  the door: a dark panel (c0) in a lit frame with two hinges (c1);
//   mode 1  the light: a hot strip along the bottom of the door (c1) and the pool it spills across the floor (c0);
//   mode 2  the clock: a face with a ring and twelve ticks (c0), a stepping hand and its pivot (c1), a dim face (c2);
//   mode 3  the shadow: a dark wedge of the hinge, cut into the pool, that stretches toward the viewer over time.
// Everything is measured in half-widths of the quad (the quad is wide, so the y axis uses the same unit), from the
// bottom middle of the door. The hand steps `dial` times a second and the shadow grows over `shtime` seconds, both
// read from T, which keeps counting across the periods of a looping layer; `life` shrinks the light and the shadow
// out when the effect is stopped.
import { defineShape } from '../core/define.ts';

export const doorLight = defineShape({
  name: 'door-light',
  about:
    'A door, the light under it, a wall clock and the hinge shadow. mode 0 the door (c0 panel, c1 frame and hinges), mode 1 the light ' +
    '(c1 hot strip, c0 pool), mode 2 the clock (c0 ring and ticks, c1 hand, c2 face), mode 3 the shadow (c0, darkened). Sizes are in half-widths of the quad.',
  params: {
    mode: 0,
    x0: 0,
    y0: 0,
    dw: 0.25,
    dh: 0.7,
    gap: 0.02,
    len: 0.4,
    beam: 0.4,
    shlen: 0.8,
    shtime: 6,
    dial: 1,
    cx: 0.6,
    cy: 0.45,
    cr: 0.14,
    flick: 0.3,
    life: 1,
  },
  thin: '',
  glsl: `const float TAUV = 6.2831853;
float boxD(vec2 q, vec2 c, vec2 hs) {
  vec2 d = abs(q - c) - hs;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float segD(vec2 q, vec2 a, vec2 b) {
  vec2 pa = q - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.000001), 0.0, 1.0);
  return length(pa - ba * h);
}
// How much of the floor pool is lit at r (origin at the middle of the door's foot, y up): 0 outside, 1 hot by the door.
float pool(vec2 r) {
  float s = -r.y;
  float len = p_len * p_life;
  if (s <= 0.0 || s >= len) return 0.0;
  float hw = p_dw * 0.96 + s * p_beam;
  float edge = 1.0 - smoothstep(hw * 0.8, hw, abs(r.x));
  float fall = pow(1.0 - s / len, 1.3);
  if (EDGE < 0.2) {
    // Flat styles have no see-through paint: the pool is solid, in bands that cool with distance.
    return step(abs(r.x), hw) * step(0.5, fall + 0.25);
  }
  return edge * fall;
}
float flicker() {
  float n = vnoise(vec2(T * 6.0, 3.7));
  return 1.0 - p_flick * 0.6 * smoothstep(0.55, 0.9, n) * step(0.2, EDGE);
}
vec4 doorPart(vec2 r) {
  float fr = 0.04;
  vec2 c = vec2(0.0, p_dh * 0.5);
  float outer = boxD(r, c, vec2(p_dw + fr, p_dh * 0.5 + fr));
  float inner = boxD(r, c + vec2(0.0, -fr * 0.0), vec2(p_dw, p_dh * 0.5));
  float panel = fillw(boxD(r, vec2(0.0, p_dh * 0.5), vec2(p_dw * 0.62, p_dh * 0.36)) , 0.05);
  vec3 body = mix(c1 * 0.5, c0 * 0.55, panel);
  vec3 col = mix(c1 * 0.9, body, step(inner, 0.0));
  float hinge = min(boxD(r, vec2(-p_dw, p_dh * 0.22), vec2(0.018, 0.035)), boxD(r, vec2(-p_dw, p_dh * 0.8), vec2(0.018, 0.035)));
  col = mix(col, c1, step(hinge, 0.0));
  float knob = length(r - vec2(p_dw * 0.78, p_dh * 0.45)) - 0.02;
  col = mix(col, c1, step(knob, 0.0));
  return vec4(inked(col, outer), fillw(outer, 0.06));
}
vec4 lightPart(vec2 r) {
  float a = pool(r);
  float s = -r.y;
  float near = 1.0 - smoothstep(0.0, p_len * 0.45 * p_life, s);
  vec3 col = mix(c0, c1, near * (EDGE < 0.2 ? step(0.5, near) : near * 0.8));
  float strip = fillw(boxD(r, vec2(0.0, -p_gap * 0.5 * p_life), vec2(p_dw * 0.96, max(p_gap * 0.5 * p_life, 0.0001))), 0.02) * step(0.001, p_life);
  col = mix(col, c1, strip);
  return vec4(col, max(a * flicker() * (EDGE < 0.2 ? 1.0 : 0.8), strip));
}
vec4 clockPart(vec2 r) {
  vec2 rc = r - vec2(p_cx, p_cy);
  float len = length(rc);
  float d = len - p_cr;
  float ringw = p_cr * 0.12;
  float ring = fillw(abs(d + ringw * 0.5) - ringw * 0.5, 0.03);
  vec3 col = c0 * 0.5;
  float ang = atan(rc.y, rc.x);
  float tk = abs(fract(ang / (TAUV / 12.0) + 0.5) - 0.5) * (TAUV / 12.0) * len;
  float tick = step(tk, p_cr * 0.05) * step(p_cr * 0.74, len) * step(len, p_cr * 0.9);
  float hand = fillw(segD(rc, vec2(0.0), vec2(cos(1.5707963 - TAUV * floor(T * p_dial) / 60.0), sin(1.5707963 - TAUV * floor(T * p_dial) / 60.0)) * p_cr * 0.78) - p_cr * 0.045, 0.03);
  float hour = fillw(segD(rc, vec2(0.0), vec2(cos(2.4), sin(2.4)) * p_cr * 0.46) - p_cr * 0.065, 0.03);
  col = mix(col, c1, max(ring, tick));
  col = mix(col, c1, hour);
  col = mix(col, c1, hand);
  col = mix(col, c1, step(len, p_cr * 0.08));
  return vec4(inked(col, d), fillw(d, 0.05));
}
vec4 shadowPart(vec2 r) {
  float grow = smoothstep(0.0, 1.0, clamp(T / max(p_shtime, 0.1), 0.0, 1.0));
  float L = max(p_shlen * grow, 0.0001) * p_life;
  float s = -r.y;
  float hx = -p_dw * 0.7;
  float hw = 0.012 + s * 0.14;
  float bar = step(0.0, s) * step(s, L) * (1.0 - smoothstep(hw * 0.7, hw, abs(r.x - hx)));
  if (EDGE < 0.2) bar = step(0.0, s) * step(s, L) * step(abs(r.x - hx), hw);
  float a = bar * (pool(r) > 0.0 ? 1.0 : 0.0);
  return vec4(c0 * 0.22, a * 0.9);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * SIZE.y / SIZE.x);
  vec2 r = q - vec2(p_x0, p_y0);
  if (p_mode < 0.5) return doorPart(r);
  if (p_mode < 1.5) return lightPart(r);
  if (p_mode < 2.5) return clockPart(r);
  return shadowPart(r);
}`,
});
