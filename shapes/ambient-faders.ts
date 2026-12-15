// Shapes for ambient.studio-production: a mixing desk seen from above, a row of channel strips each with a fader slot,
// and the fader caps that ride up it one by one. The three shapes share one description of the walk (`rise`, `stagger`,
// `travel`, `spread`), so a cap, its lit slot and its glow always belong to the same strip.
import { defineShape } from '../core/define.ts';

// The desk fills 0.94 of the quad on both axes. It slides up from the bottom as `born` grows and is taken away from the
// top as `gone` grows.
const DESK = `
const float WALL = 0.94;
const float SLOT = 0.74;
float topLine() {
  float up = -WALL - 0.05 + p_born * (2.0 * WALL + 0.1);
  float down = WALL + 0.05 - p_gone * (2.0 * WALL + 0.1);
  return min(up, down);
}
float chanOf(float ux) { return clamp(floor((ux + WALL) / (2.0 * WALL) * p_chans), 0.0, p_chans - 1.0); }
float chanW() { return 2.0 * WALL / p_chans; }
// Where inside its strip a point is: -0.5 at the left edge, 0.5 at the right.
float localX(float ux, float i) { return (ux + WALL) / chanW() - i - 0.5; }
// How far up its slot fader i has got, 0..1, with a small overshoot and settle. The faders go left to right, one by one.
float walkOf(float i) {
  float delay = (i / max(p_chans - 1.0, 1.0)) * 0.8 * p_stagger + 0.05 * hash21(vec2(i + 0.5, 3.0 + PLAY * 7.0)) * p_stagger;
  float t = clamp((p_rise - delay) / (1.0 - 0.8 * p_stagger - 0.05 * p_stagger), 0.0, 1.0);
  float k = t - 1.0;
  return 1.0 + 2.2 * k * k * k + 1.2 * k * k;
}
// Where fader i stops, as a share of the slot: all the same when spread is 0, at their own heights when it is 1.
float levelOf(float i) {
  float h = hash21(vec2(i + 1.5, 6.1 + PLAY * 5.0));
  return p_travel * mix(1.0, 0.3 + 0.7 * h, p_spread);
}
// Height of the cap's centre, in uv.
float capY(float i) { return -SLOT + 2.0 * SLOT * levelOf(i) * clamp(walkOf(i), 0.0, 1.1); }
// How awake strip i is: 0 while its fader sits at the foot, 1 once it has risen.
float wakeOf(float i) { return smoothstep(0.0, 0.45, clamp(walkOf(i), 0.0, 1.0)); }
`;

/**
 * The desk: the panel, a strip for every channel with a fader slot down its middle, and tick marks either side of the
 * slot. A strip is dark until its fader rises, then lit. c0 the panel, c1 the ticks and the slot's lit run, c2 the
 * strip's light.
 */
export const deskPanel = defineShape({
  name: 'desk-panel',
  about: 'A mixing desk panel: channel strips with fader slots that light up as their faders rise.',
  params: { chans: 8, rise: 0, stagger: 0.7, travel: 0.8, spread: 0.5, glow: 1, born: 0, gone: 0 },
  thin: '',
  glsl: `${DESK}
vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(WALL);
  float d = max(max(q.x, q.y), uv.y - topLine());
  float i = chanOf(uv.x);
  float lx = localX(uv.x, i);
  float cw = chanW();
  float wake = wakeOf(i);
  float cap = capY(i);
  // The panel, lit from the foot of the strip up to its cap by the strip's own light.
  float below = fillw(uv.y - cap, 0.1);
  vec3 col = mix(c0 * 0.62, mix(c0, c2, 0.4), wake * (0.55 + 0.45 * below) * p_glow);
  // The gap between strips.
  float seam = max(step(0.5 - 0.5 / (cw * 40.0 + 1.0) - 0.012, abs(lx)), 0.0);
  col = mix(col, c0 * 0.3, seam * 0.8);
  // The slot, dark, with its lit run from the foot up to the cap.
  float sx = abs(lx) * cw;
  float slotW = max(0.012, 0.03 * cw);
  float inSlot = fillw(sx - slotW, 0.03) * step(abs(uv.y), SLOT + 0.02);
  float slotDark = 1.0 - inSlot;
  col = mix(col, c0 * 0.18, 1.0 - slotDark);
  float run = (1.0 - slotDark) * below * step(-SLOT, uv.y) * wake;
  col = mix(col, c1, run * 0.85 * clamp(p_glow, 0.0, 1.0));
  // Ticks either side of the slot.
  float tickY = fract((uv.y + SLOT) / (2.0 * SLOT) * 10.0 + 0.0);
  float tick = stroke(tickY - 0.5, 0.07) * step(slotW * 1.8, sx) * step(sx, slotW * 3.2 + 0.03) * step(abs(uv.y), SLOT + 0.02);
  col = mix(col, c1, tick * (0.4 + 0.5 * wake));
  return vec4(inked(col, d), fillw(d, 0.04));
}`,
});

/**
 * The fader caps. Each is a block with a groove across its middle and a lit edge on top, riding its slot to its own
 * height. c0 the cap, c1 the groove, c2 the lit edge.
 */
export const faderCaps = defineShape({
  name: 'fader-caps',
  about: 'A row of fader caps riding up their slots one after another, each with a groove and a lit top edge.',
  params: { chans: 8, rise: 0, stagger: 0.7, travel: 0.8, spread: 0.5, glow: 1, born: 0, gone: 0 },
  thin: '',
  glsl: `${DESK}
vec4 shape(vec2 uv) {
  float i = chanOf(uv.x);
  float lx = localX(uv.x, i);
  float cw = chanW();
  float cy = capY(i);
  float hw = 0.36 * cw;
  float hh = 0.075 + 0.02 * min(cw, 0.5);
  vec2 p = vec2(lx * cw, uv.y - cy);
  vec2 a = abs(p) - vec2(hw, hh);
  float d = max(a.x, a.y);
  float wake = wakeOf(i);
  vec3 col = c0;
  // The groove across the middle of the cap.
  col = mix(col, c1, stroke(p.y, 0.012 + 0.006 * cw) * step(abs(p.x), hw * 0.85));
  // The lit top edge, brighter as the strip wakes.
  col = mix(col, c2, step(hh * 0.55, p.y) * (0.35 + 0.65 * wake * p_glow));
  float inside = 1.0 - step(0.0, uv.y - topLine());
  float vis = step(0.0001, p_born);
  return vec4(inked(col, d), fillw(d, 0.04) * inside * vis);
}`,
});

/** The light each cap throws on its own strip: a soft halo, for styles with soft light. c0 the light, c1 its heart. */
export const capLight = defineShape({
  name: 'cap-light',
  about: 'A soft halo around each fader cap, stronger as its strip wakes.',
  params: { chans: 8, rise: 0, stagger: 0.7, travel: 0.8, spread: 0.5, glow: 1, born: 0, gone: 0 },
  thin: '',
  glsl: `${DESK}
vec4 shape(vec2 uv) {
  float i = chanOf(uv.x);
  float lx = localX(uv.x, i);
  float cw = chanW();
  vec2 p = vec2(lx * cw, uv.y - capY(i));
  float r = length(p * vec2(1.0, 0.8)) / (0.75 * cw);
  float x = clamp(1.0 - r, 0.0, 1.0);
  float wake = wakeOf(i);
  float inside = 1.0 - step(0.0, uv.y - topLine());
  return vec4(mix(c0, c1, x * x), pow(x, 1.8) * wake * p_glow * 0.8 * inside);
}`,
});
