// A fan of warp threads: thin lines that spread from one fixed point to a bright arc, the way a weaver's warp spreads
// from the far beam to the strap. The threads sag when slack, run straight when taut and quiver along their length;
// every number that moves is a parameter, so an effect animates them from its own curves.
//
// The shape is computed in the quad's own height (the quad is 2 high), with the fan's fixed point `ax` units left of
// the quad's centre, so widths stay right in pixel themes. All lengths in the parameters are in effect units.
import { defineShape } from '../core/define.ts';

// Shared by the thread layers and the arc: the displaced fan. The point is un-displaced (the sag and the quiver are
// smooth fields in fan coordinates, so threads never tear between their cells) and then looked up in the straight fan.
const FAN = `
  float H = SIZE.y;
  vec2 q = (uv * SIZE - vec2(p_ax, 0.0)) / H;
  float L = p_reach * (0.93 + 0.07 * p_tension) / H;
  if (L * H < 0.12) return vec4(0.0);
  float rr = min(length(q) / L, 1.25);
  float th0 = atan(q.y, q.x);
  float per = 0.75 + 0.25 * sin(th0 * 5.0 + 1.3);
  float modes = sin(1.5708 * rr) + 0.35 * sin(4.7124 * rr) * cos(th0 * 3.0);
  q.y -= (-p_sag * (1.0 - p_tension) * pow(rr, 1.3) + p_shake * modes * per) / H;
  float r = length(q);
  float th = atan(q.y, q.x);
  float S = 0.5 * p_spread;
`;

/** The threads, or a bright band of light running along them (mode 1). Colours: c0 and c1 and c2 stripe the warp. */
export const warpFan = defineShape({
  name: 'warp-fan',
  about: 'A fan of warp threads from a fixed point: sagging when slack, straight when taut, quivering. mode 1 draws only a travelling band of light along them in c0.',
  params: { n: 9, reach: 2.4, spread: 1.1, sag: 0.3, tension: 1, shake: 0, width: 0.05, mode: 0, pulse: 0, pulseW: 0.1, ax: 0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {${FAN}
  float step1 = 2.0 * S / max(p_n - 1.0, 1.0);
  float k = clamp(floor((th + S) / step1 + 0.5), 0.0, p_n - 1.0);
  float dth = th - (-S + k * step1);
  float along = r * cos(dth);
  if (along <= 0.0 || along > L) return vec4(0.0);
  float perp = r * abs(sin(dth));
  float rt = along / L;
  float tw = p_width / H * mix(0.5, 1.0, smoothstep(0.0, 0.5, rt));
  float stripe = mod(k, 3.0);
  vec3 col = stripe < 0.5 ? c0 : (stripe < 1.5 ? c1 : c2);
  float cov = stroke(perp, tw);
  if (p_mode > 0.5) {
    float band = fill((abs(rt - p_pulse) - p_pulseW) * L);
    col = c0;
    cov = stroke(perp, tw * 1.5) * band;
  }
  return vec4(col, cov);
}`,
});

/** The bright arc the threads end on. c0 is its hot line, c1 its flank, c2 where it meets the strap. */
export const warpArc = defineShape({
  name: 'warp-arc',
  about: 'The arc a warp fan ends on: a bright line along a circle round the fan\'s fixed point, hot in the middle, glowing in soft light.',
  params: { reach: 2.4, spread: 1.1, sag: 0.3, tension: 1, shake: 0, arc: 0.06, ax: 0, bloom: 1 },
  thin: 'arc',
  glsl: `vec4 shape(vec2 uv) {${FAN}
  float ta = clamp(th, -S, S);
  float da = length(q - L * vec2(cos(ta), sin(ta)));
  float aw = p_arc / H;
  float cov = max(stroke(da, aw), EDGE * 0.5 * p_bloom * halo(max(da - aw, 0.0), aw * 4.0 + 0.02));
  vec3 col = mix(c0, c1, smoothstep(0.0, aw * 1.4, da));
  col = mix(col, c2, smoothstep(0.65, 1.0, abs(ta) / max(S, 0.01)) * 0.8);
  return vec4(col, cov);
}`,
});
