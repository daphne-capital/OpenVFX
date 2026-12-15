// Shapes for a round dial on a wrist: a sweeping arc with a bright head, and the bezel with its ticks that the arc
// lights as it passes. Angles are in radians, 0 at 12 o'clock, growing clockwise.
import { defineShape } from '../core/define.ts';

/**
 * A thin arc round a dial with a bright, round head. The head sits at `head`; the arc trails behind it (anticlockwise)
 * over `span` of the full circle. c0 is the body, c1 the hot head and c2 the tail it cools to. In soft styles the tail
 * fades by `falloff`; flat styles (`fade` 0) have no see-through paint, so there it thins by `taper` instead.
 */
export const dialArc = defineShape({
  name: 'dial-arc',
  about: 'A thin arc round a dial: a bright round head at an angle, a tail that cools and thins or fades behind it.',
  params: { radius: 0.8, width: 0.09, span: 0.35, head: 0, falloff: 1.6, fade: 1, taper: 0.7, bead: 1.25, glow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float TWO = 6.2831853;
  float r = length(uv);
  float ang = atan(uv.x, uv.y);
  float span = max(p_span, 0.002) * TWO;
  float behind = mod(p_head - ang, TWO);
  // Position along the arc: 0 at the head, 1 at the tail's end. Points ahead of the head or past the tail are measured to
  // the nearest end of the arc, so its caps and glow are round, never cut off along a line.
  float sr = (behind > 0.5 * (TWO + span) ? behind - TWO : behind) / span;
  float t = clamp(sr, 0.0, 1.0);
  float a0 = p_head - t * span;
  float w = max(p_width * mix(1.0, 1.0 - t, p_taper), 0.75 * PIXEL);
  float d = length(uv - p_radius * vec2(sin(a0), cos(a0))) - 0.5 * w;
  vec2 H = p_radius * vec2(sin(p_head), cos(p_head));
  float rHead = 0.5 * p_width * p_bead;
  float body = mix(1.0, pow(1.0 - t, p_falloff), p_fade);
  float a = fill(d) * body;
  float bloom = EDGE * 0.8 * p_glow * halo(max(d, 0.0), p_width * 1.7 + 0.03) * body * (1.0 - smoothstep(0.8, 1.0, r));
  float bead = fill(length(uv - H) - max(rHead, 0.75 * PIXEL));
  vec3 col = mix(c0, c2, pow(t, 0.7));
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  col = inked(col, inkD);
  col = mix(col, c1, bead);
  return vec4(col, max(max(a, bead), bloom));
}`,
});

/**
 * The rim of a dial and its ticks. Ticks the arc has passed light up in the arc's colours and cool as it moves away,
 * so `head`, `span` and `falloff` match the arc's. c0 is the rim and the unlit ticks, c1 and c2 the lit ones.
 */
export const dialBezel = defineShape({
  name: 'dial-bezel',
  about: 'The rim of a round dial with evenly spaced ticks that light as a sweeping arc passes over them.',
  params: { rim: 0.93, width: 0.035, ticks: 12, tickLen: 0.07, tickWidth: 0.022, head: 0, span: 0.35, falloff: 1.6, dim: 0.5, major: 1.6 },
  glsl: `vec4 shape(vec2 uv) {
  float TWO = 6.2831853;
  float r = length(uv);
  float w = max(p_width, 1.5 * PIXEL);
  float dRim = abs(r - p_rim) - 0.5 * w;
  float a = max(fillw(dRim, w), EDGE * 0.22 * halo(max(dRim, 0.0), w * 1.5 + 0.01));
  vec3 col = c0;
  if (p_ticks >= 1.0) {
    float cell = TWO / floor(p_ticks + 0.5);
    float ang = atan(uv.x, uv.y);
    float k = floor(ang / cell + 0.5);
    float ca = k * cell;
    float t = r * sin(ang - ca);
    float major = (mod(k, 5.0) < 0.5 && p_ticks >= 10.0) ? p_major : 1.0;
    float len = p_tickLen * major;
    float rm = p_rim - 0.5 * w - 0.5 * len;
    float tw = max(p_tickWidth, 1.5 * PIXEL);
    float dTick = max(abs(r * cos(ang - ca) - rm) - 0.5 * len, abs(t) - 0.5 * tw);
    float s = mod(p_head - ca, TWO) / (max(p_span, 0.002) * TWO);
    float lit = step(s, 1.0) * pow(1.0 - clamp(s, 0.0, 1.0), p_falloff);
    float tickA = fillw(dTick, tw) * mix(p_dim, 1.0, lit);
    vec3 tickCol = mix(c0, mix(c1, c2, clamp(s, 0.0, 1.0)), lit);
    col = mix(col, tickCol, step(a, tickA) * step(0.001, tickA));
    a = max(a, tickA);
  }
  return vec4(col, a);
}`,
});
