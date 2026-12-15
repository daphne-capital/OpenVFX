// Shapes for beam.drain: a dark, ragged twisting siphon ribbon (and its thin bright core thread) plus the ragged ring
// of wisps being plucked away at the target's end. All U-driven waves use integer cycle counts for seamless loops.
import { defineShape } from '../core/define.ts';

const DRAIN_COMMON = `
const float DRAIN_TAU = 6.2831853;

float drainCenter(float s, float amp, float freq, float flow, float phase) {
  float env = pow(max(0.0, sin(3.14159265 * clamp(s, 0.0, 1.0))), 0.78);
  float w1 = sin(s * freq * DRAIN_TAU + U * flow * DRAIN_TAU + phase * DRAIN_TAU);
  float w2 = 0.34 * sin(s * freq * 1.85 * DRAIN_TAU + U * flow * 2.0 * DRAIN_TAU + phase * 11.3);
  return env * amp * (w1 + w2);
}
`;

export const drainRibbon = defineShape({
  name: 'drain-ribbon',
  about:
    'A dark, ragged twisting siphon ribbon from caster (left) to target (right), with a vivid c0 edge, dark c1/c2 body, ' +
    'and mode 1 for the thin bright thread twisting through its core. Shrink keep from 1 to 0 to snap back and fray.',
  params: {
    /** Distance between caster and target, in effect units. */
    len: 4,
    /** Full width of the ribbon in effect units. */
    width: 0.42,
    /** Lateral twist amplitude in effect units. */
    amp: 0.28,
    /** Coils along the length of the beam. */
    freq: 1.4,
    /** Whole wave cycles per period moving target -> caster; 0 holds still for reduced motion. */
    flow: 2,
    /** How torn and ragged the ribbon edges are. */
    ragged: 1,
    /** 0..1 latching reach from caster toward target during opening. */
    reach: 1,
    openTime: 0.22,
    /** 1..0 remaining share from caster end; shrinking to 0 snaps back toward target and frays. */
    keep: 1,
    /** Per-play random phase 0..1. */
    phase: 0,
    /** 0 draws the dark ragged ribbon body (c0 edge, dark c1/c2 interior); 1 draws the thin bright core thread. */
    mode: 0,
    /** Thickness multiplier for the bright core thread. */
    coreW: 1,
  },
  glsl: `${DRAIN_COMMON}
vec4 shape(vec2 uv) {
  float keep = clamp(p_keep, 0.0, 1.0);
  float reach = clamp(p_reach, 0.0, 1.0) * (1.0 - 0.82 * pow(1.0 - smoothstep(0.0, p_openTime, T), 2.0));
  float s0 = 1.0 - keep;
  float s1 = reach;
  if (s1 - s0 < 0.015) return vec4(0.0);

  float len = max(p_len, 0.25);
  float px = uv.x * SIZE.x;
  float py = uv.y * SIZE.y;
  float s = px / len + 0.5;
  float sc = clamp(s, s0, s1);
  float dx = (s - sc) * len;
  float t = clamp((sc - s0) / max(s1 - s0, 0.001), 0.0, 1.0);

  float fray = 1.0 - keep;
  float amp = p_amp * (1.0 + 0.6 * fray);
  float flow = floor(p_flow + 0.5);
  float cy = drainCenter(sc, amp, p_freq, flow, p_phase);
  // Perpendicular thickness correction so tight twists keep uniform weight instead of pinching on steep bends.
  float ds = 0.015;
  float cy2s = drainCenter(min(1.0, sc + ds), amp, p_freq, flow, p_phase);
  float cy1s = drainCenter(max(0.0, sc - ds), amp, p_freq, flow, p_phase);
  float slope = (cy2s - cy1s) / max(0.001, (min(1.0, sc + ds) - max(0.0, sc - ds)) * len);
  float perp = 1.0 / sqrt(1.0 + min(slope * slope, 1.25));
  float twistP = sc * p_freq * DRAIN_TAU + U * flow * DRAIN_TAU + p_phase * DRAIN_TAU;
  float env = pow(max(0.0, sin(3.14159265 * sc)), 0.78);
  float endTaper = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.90, 1.0, t));
  float scaleY = max(SIZE.y, 0.2);

  if (p_mode > 0.5) {
    // Thin bright thread twisting inside the dark ribbon, with sharp energy beads surging toward the caster.
    float cyC = cy + env * p_width * 0.14 * sin(twistP * 1.5 + 0.9);
    float bead = 0.5 + 0.5 * cos(sc * 3.0 * DRAIN_TAU + U * flow * 2.0 * DRAIN_TAU + p_phase * DRAIN_TAU);
    float pulseW = 0.8 + 0.55 * pow(bead, 3.0);
    float coreHalf = max(0.018, p_width * 0.106 * p_coreW) * endTaper * pulseW * (1.0 - 0.65 * fray);
    float dyC = abs(py - cyC) * perp - coreHalf;
    float duC = length(vec2(dx, max(dyC, 0.0))) + min(dyC, 0.0);
    float dC = duC / scaleY;
    // Reserve a narrow continuous centreline even when the thread is thinner than a screen pixel.
    float pxPad = max(PIXEL * 0.45, 0.9 * fwidth((py - cyC) * perp / scaleY)) * endTaper * step(0.05, keep);
    float coreA = fillw(dC - pxPad, 0.12);
    // Keep the neon halo tight so the dark ragged ribbon body around the thread stays clearly dark.
    float glowA = EDGE * 0.75 * halo(max(dC, 0.0), 0.036 * p_coreW + 0.02) * endTaper;
    float a = clamp(max(coreA, glowA), 0.0, 1.0);
    vec3 col = mix(c1, c0, clamp(coreA * (0.72 + 0.28 * bead) + 0.22 * bead, 0.0, 1.0));
    return vec4(col, a);
  }

  // Dark ragged ribbon: asymmetric torn barbs & periodic fbm tatters streaming from target (+x) to caster (-x).
  float ang = U * flow * DRAIN_TAU;
  vec2 loopOff = vec2(cos(ang), sin(ang));
  float ph = fract(p_phase * 7.13) * 5.0;
  float shred = fbm(vec2(sc * 7.5 + ph, py * 2.6) + loopOff * 0.75);

  float funnel = mix(0.76, 1.18, sc);
  float flatSpin = 0.72 + 0.28 * abs(cos(twistP));
  float baseH = p_width * 0.54 * funnel * flatSpin * endTaper * (1.0 - 0.35 * fray);

  // Asymmetric sawtooth-like harmonics make the ragged barbs visibly lean toward the caster (-x).
  float ragScale = p_ragged * p_width * 0.36 * endTaper;
  float pTop = sc * 15.0 + U * flow * 2.0 * DRAIN_TAU + 1.1;
  float pBot = sc * 17.0 + U * flow * 2.0 * DRAIN_TAU + 3.8;
  float rTop = ragScale * (0.48 * sin(pTop) + 0.28 * sin(pTop * 2.0) + 0.24 * sin(sc * 29.0 + U * flow * 3.0 * DRAIN_TAU + ph));
  float rBot = ragScale * (0.48 * sin(pBot) + 0.28 * sin(pBot * 2.0) + 0.24 * sin(sc * 31.0 + U * flow * 3.0 * DRAIN_TAU + ph * 1.7));

  // Standing ragged bites + heavy fraying gaps as keep shrinks toward 0 on stop.
  float erode = (p_ragged * 0.11 * p_width * (shred - 0.42) + fray * p_width * (0.36 + 0.85 * shred)) * endTaper;
  float dyMid = (py - cy) * perp;
  float dy1 = max(dyMid - (baseH + rTop - erode), -(baseH + rBot - erode) - dyMid);
  float du1 = length(vec2(dx, max(dy1, 0.0))) + min(dy1, 0.0);

  // Second braided tendril twisting around the main ribbon so the twist reads clearly in still frames.
  float cy2 = cy - env * p_width * 0.44 * sin(twistP + sc * p_freq * 0.15 * DRAIN_TAU + 0.5);
  float hw2 = p_width * 0.16 * endTaper * (0.62 + 0.38 * cos(sc * 11.0 + U * flow * DRAIN_TAU)) * max(0.0, 1.0 - 1.15 * fray);
  float dy2 = abs(py - cy2) * perp - hw2;
  float du2 = length(vec2(dx, max(dy2, 0.0))) + min(dy2, 0.0);

  float du = min(du1, du2);
  float d = du / scaleY;

  float bodyA = fill(d);
  float haloA = EDGE * 0.48 * halo(max(d, 0.0), 0.11) * endTaper;
  float a = clamp(max(bodyA, haloA), 0.0, 1.0);

  // Bold vivid c0 ('bad') ragged edge framing a dark shadowy interior tinted by c1 ('secondary') so recolours hold.
  float edgeW = max(0.075, p_width * 0.30 / scaleY);
  edgeW = max(edgeW, PIXEL * 1.6);
  float inEdge = smoothstep(-edgeW, -edgeW * 0.26, d);
  vec3 darkBody = mix(c1 * 0.20, c2 * 0.32, 0.26) * (0.72 + 0.46 * shred);
  darkBody = mix(darkBody, c0 * 0.65, 0.18 * smoothstep(0.6, 0.88, shred));
  vec3 col = mix(darkBody, c0, inEdge);
  col = mix(col, c0, smoothstep(-0.01, 0.02, d));
  // Keep the toon ink outline crisp and narrow so the vivid 'bad' ragged edge shines inside it.
  float inkD = d * 1.9;
  return vec4(inked(col, inkD), a);
}`,
});

export const drainRing = defineShape({
  name: 'drain-ring',
  about:
    'A broken, ragged ring of swirling wisps round the drain target, pinched and pulled toward -x (the caster) as energy is plucked away.',
  params: {
    /** Ring radius as a fraction of the quad half-size. */
    radius: 0.60,
    openTime: 0.154,
    /** Band thickness as a fraction of the quad half-size. */
    width: 0.17,
    /** Whole turns per period; 0 holds still for reduced motion. */
    spin: 1,
    /** Ragged wisp modulation strength. */
    ragged: 1,
    /** Per-play random phase 0..1. */
    phase: 0,
  },
  glsl: `const float DRING_TAU = 6.2831853;
vec4 shape(vec2 uv) {
  // Pinch the caster-facing side (-x) toward the tether mouth so the wisps look actively plucked leftward.
  float pull = 1.0 - smoothstep(-0.85, 0.25, uv.x);
  float ready = clamp(T / p_openTime, 0.0, 1.0);
  float grow = 0.25 + 0.75 * smoothstep(0.0, 0.85, ready) + 0.1 * sin(ready * 3.14159265);
  vec2 q = vec2(uv.x + 0.10 * pull * grow, uv.y * (1.0 + 0.18 * pull)) / grow;
  float r = length(q);
  float a = atan(q.y, q.x);
  float spin = floor(p_spin + 0.5);
  float rot = U * spin * DRING_TAU + p_phase * DRING_TAU;

  // Five distinct ragged wisp arcs swirling around the ring, with clean breaks between them.
  float w1 = 0.5 + 0.5 * cos(a * 5.0 - rot);
  float w2 = 0.5 + 0.5 * sin(a * 10.0 - rot * 2.0 + p_phase * 7.3);
  float rad = p_radius + (0.075 * (w1 - 0.5) + 0.035 * (w2 - 0.5)) * p_ragged;
  // Break into chunky individual wisps rather than an unbroken thin wire; swell where wisps funnel toward -x.
  float wispShape = smoothstep(0.16, 0.78, w1) * (0.78 + 0.22 * w2);
  float bandW = p_width * (0.28 + 0.72 * wispShape + 0.25 * pull);
  // Thin out cleanly between wisps so the ring reads as plucked wisps, while staying solid when width > 0.
  float gap = smoothstep(0.06, 0.24, w1 + 0.22 * pull);
  float d = abs(r - rad) - bandW * 0.5 * gap;

  float rim = max(PIXEL * 0.42, fwidth(r - rad) * 0.72) * gap;
  float bodyA = fillw(d - rim, 0.18) * step(0.008, p_width);
  float haloA = EDGE * 0.52 * halo(max(d, 0.0), p_width * 1.15 + 0.035) * step(0.008, p_width);
  float alpha = clamp(max(bodyA, haloA), 0.0, 1.0);
  // Vivid c0 ('bad') ragged wisps with a deep c1 shadow core and bright c2 tips where wisps pull toward -x.
  vec3 col = mix(c1 * 0.52, c0, smoothstep(-bandW * 0.42, -bandW * 0.14, d));
  col = mix(col, c2, 0.52 * pow(w1, 2.5) * (0.45 + 0.55 * pull));
  col = mix(col, c0, smoothstep(-0.01, 0.02, d));
  return vec4(inked(col, (d - rim) * 2.1), alpha);
}`,
});
