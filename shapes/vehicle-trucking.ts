// Shapes of vehicle.trucking: a trailer box that flexes in a travelling wave, and a row of rumble-strip bars.
import { defineShape } from '../core/define.ts';

/**
 * A long trailer seen from the side, drawn as lines: the box, its ribs, the rear doors, the hitch and two wheels. The
 * whole drawing is bent by a wave that leaves the hitch (the +x end) at t = 0 and reaches the rear doors `travel`
 * seconds later: at each point along the box the sway starts when the wave arrives, rings at `freq` and dies away at
 * `decay`, and `end` (1 down to 0) takes the last of it away so a loop joins up. Sizes are in units, read against the
 * quad's own size, so a thin line keeps its weight at every length of trailer.
 */
export const trailerFlex = defineShape({
  name: 'trailer-flex',
  about: 'A side-on trailer outline (box, ribs, rear doors, hitch, wheels) bent by a sway that travels from the hitch to the rear doors.',
  params: { len: 3.2, hh: 0.6, amp: 0.35, t: 0, travel: 0.7, freq: 1.3, decay: 2, end: 1, lw: 0.075, pitch: 0.9, body: 1, show: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_show <= 0.01) return vec4(0.0);
  float sc = max(p_show, 0.01);
  vec2 q = (uv * SIZE) / sc;
  float k = sc / SIZE.y;
  float L = p_len;
  float H = p_hh;
  float s = clamp((L - q.x) / (2.0 * L), 0.0, 1.0);
  float tau = p_t - p_travel * s;
  float g = tau > 0.0 ? sin(6.2831853 * p_freq * tau) * exp(-p_decay * tau) * smoothstep(0.0, 0.12, tau) : 0.0;
  float w = p_amp * p_end * g * (0.55 + 0.7 * s);
  vec2 b = vec2(q.x, q.y - w);
  float rr = min(0.14, 0.4 * H);
  vec2 e = abs(b) - vec2(L - rr, H - rr);
  float dBox = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - rr;
  float lw = p_lw;
  // Interior body panel: solid in flat themes, translucent energy fill in soft themes.
  float bodyMask = p_body * fill(dBox * k);
  float bodyAlpha = EDGE > 0.2 ? bodyMask * 0.32 : bodyMask;
  // Lower chassis band along the bottom of the trailer.
  float dRail = max(dBox, b.y + H * 0.46);
  float aRail = p_body * fillw(dRail * k, 0.14);
  // Bold livery stripe along the upper side of the trailer and rear door panel in accent (c2).
  float dStripe = max(dBox, abs(b.y - H * 0.34) - H * 0.19);
  float aStripe = p_body * fillw(dStripe * k, 0.12);
  float dRear = max(dBox, b.x + L - 0.52);
  float aRear = p_body * fillw(dRear * k, 0.12);
  // Ribs: vertical corrugation bars along the box, inside it and clear of the doors.
  float rx = abs(fract((b.x + L) / p_pitch + 0.5) - 0.5) * p_pitch;
  float dRib = max(rx - lw * 0.45, max(abs(b.y) - (H - lw * 1.4), abs(b.x + 0.18) - (L - 0.65)));
  float aRib = fillw(dRib * k, 0.06);
  // Outer box stroke.
  float aBox = stroke(abs(dBox) * k, lw * k);
  // Rear doors: upright split near the rear end, and the hitch bar out of the front end.
  float dDoor = max(abs(b.x + L - 0.52) - lw * 0.55, abs(b.y) - (H - lw * 1.2));
  float aDoor = fillw(dDoor * k, 0.06);
  vec2 hp = b - vec2(L + 0.14, -H + 0.18);
  float dHitch = length(vec2(max(abs(hp.x) - 0.3, 0.0), hp.y)) - lw * 1.45;
  float aHitch = fillw(dHitch * k, 0.1);
  // Two wheels under the rear end: a thick tire ring and a solid hub.
  float wr = 0.34;
  vec2 w1 = b - vec2(-L + 0.9, -H - 0.04);
  vec2 w2 = b - vec2(-L + 1.72, -H - 0.04);
  float dW = min(length(w1), length(w2));
  float dTire = abs(dW - wr * 0.72) - wr * 0.28;
  float aTire = fillw(dTire * k, 0.12);
  float aHub = fillw((dW - 0.11) * k, 0.08);
  float aWheel = max(aTire, aHub);
  float a = 0.0;
  vec3 col = c0;
  if (bodyAlpha > 0.001) {
    a = bodyAlpha;
    col = EDGE > 0.2 ? c0 : inked(c0, dBox * k);
  }
  if (aRail > 0.001) {
    float ra = EDGE > 0.2 ? aRail * 0.58 : aRail;
    col = mix(col, EDGE > 0.2 ? c1 : inked(c1, dBox * k), ra);
    a = max(a, ra);
  }
  if (aStripe > 0.001) {
    float sa = EDGE > 0.2 ? aStripe * 0.75 : aStripe;
    col = mix(col, EDGE > 0.2 ? c2 : inked(c2, dBox * k), sa);
    a = max(a, sa);
  }
  if (aRear > 0.001) {
    float rra = EDGE > 0.2 ? aRear * 0.65 : aRear;
    col = mix(col, EDGE > 0.2 ? c2 : inked(c2, dBox * k), rra);
    a = max(a, rra);
  }
  if (aRib > 0.001) {
    float ribA = EDGE > 0.2 ? aRib * 0.85 : aRib;
    col = mix(col, c1, ribA);
    a = max(a, ribA);
  }
  if (aBox > 0.001) {
    vec3 boxCol = EDGE > 0.2 ? c0 : inked(c0, dBox * k);
    col = mix(col, boxCol, aBox);
    a = max(a, aBox);
  }
  if (aDoor > 0.001) {
    col = mix(col, c2, aDoor);
    a = max(a, aDoor);
  }
  if (aHitch > 0.001) {
    vec3 hCol = EDGE > 0.2 ? c2 : inked(c2, dHitch * k);
    col = mix(col, hCol, aHitch);
    a = max(a, aHitch);
  }
  if (aWheel > 0.001) {
    vec3 wCol = EDGE > 0.2 ? c2 : inked(c2, min(dTire, dW - 0.11) * k);
    col = mix(col, wCol, aWheel);
    a = max(a, aWheel);
  }
  float glow = EDGE * 0.45 * halo(max(abs(dBox) * k - lw * k, 0.0), 0.1);
  if (glow > a) { a = glow; col = c0; }
  return vec4(col, a);
}`,
});

/**
 * A row of rumble-strip bars sitting on a line at the bottom of the quad. Bar i jumps when the wheel reaches it, at
 * `t` = i x `gap`, then settles; `show` (1 down to 0) shrinks the whole row away.
 */
export const rumbleBars = defineShape({
  name: 'rumble-bars',
  about: 'A row of short raised bars on the road that jump one after the other as a wheel crosses them.',
  params: { n: 6, pitch: 0.26, bar: 0.12, h: 0.34, t: 0, gap: 0.06, show: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_show <= 0.01) return vec4(0.0);
  vec2 q = uv * SIZE;
  float k = 1.0 / SIZE.y;
  float n = max(p_n, 1.0);
  float base = -0.8 * SIZE.y;
  float i = clamp(floor(q.x / p_pitch + 0.5 * n), 0.0, n - 1.0);
  float cx = (i - 0.5 * (n - 1.0)) * p_pitch;
  float tau = p_t - i * p_gap;
  float jump = tau > 0.0 ? exp(-tau * 7.0) * smoothstep(0.0, 0.03, tau) : 0.0;
  float hgt = p_show * (0.45 * p_h + p_h * jump);
  vec2 c = vec2(cx, base + 0.5 * hgt);
  vec2 e = abs(q - c) - vec2(0.5 * p_bar * (0.65 + 0.35 * p_show), 0.5 * hgt);
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
  float hot = clamp(jump * 1.6, 0.0, 1.0);
  vec3 col = mix(c0, c1, hot);
  return vec4(EDGE > 0.2 ? col : inked(col, d * k), fillw(d * k, 0.14) * step(0.001, hgt));
}`,
});
