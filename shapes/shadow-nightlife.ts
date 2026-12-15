// Nightlife shapes: the lit floor of a club. Use them with space: 'ground'.
import { defineShape } from '../core/define.ts';

/**
 * A square grid of floor panels that answers a drum beat. Every two seconds a bar plays: up to four kicks, each a
 * white-hot ring that runs out from one panel and leaves the panels behind it glowing; a snare after each kick wipes
 * the lit panels back to their idle colour, with a short dip below it. Two modes share the maths so the layers
 * agree: mode 0 draws the panel bodies, mode 1 draws only their bright frames.
 *
 * Colours: c0 is the hot flare, c1 the idle colour, c2 the glow the ring leaves behind.
 * Each origin is a panel's grid index packed as column * 32 + row.
 */
export const floorTiles = defineShape({
  name: 'floor-tiles',
  about: 'A grid of square floor panels. Kicks send a ring of light across them and snares reset them; two-second bar.',
  params: {
    cells: 8, fit: 0.1, shrink: 1, mode: 0, kicks: 2, reset: 0.5, speed: 14, tail: 0.2, hold: 0.4, snare: 1, gain: 1, calm: 0,
    o0: 0, o1: 0, o2: 0, o3: 0,
  },
  glsl: `vec2 tileOrigin(float code, float n) {
  float ix = floor(code / 32.0 + 0.001);
  return vec2(ix, code - ix * 32.0) + 0.5 - 0.5 * n;
}

// A blend between two colours in soft styles; a clean switch in flat ones, which have no in-between colours.
float tone(float lo, float hi, float x) {
  return EDGE > 0.2 ? smoothstep(lo, hi, x) : step(0.5 * (lo + hi), x);
}

vec4 shape(vec2 uv) {
  float n = p_cells;
  float span = 0.9;
  float pitch = 2.0 * span / n;
  vec2 g = (uv + span) / pitch;
  vec2 cell = clamp(floor(g), 0.0, n - 1.0);
  vec2 cc = cell + 0.5 - 0.5 * n;
  vec2 lp = g - cell - 0.5;
  float reach = 0.7071 * n;

  // The panels grow open from the middle when the effect starts and shut from the edges when it stops.
  float dc = length(cc);
  float open = clamp((T / 0.45 * (reach + 2.0) - dc) / 2.0, 0.0, 1.0);
  float shut = clamp(p_shrink * 1.5 - 0.5 * dc / reach, 0.0, 1.0);
  float sc = min(open, shut);

  // The bar: kicks spaced evenly, each lighting the panels as its ring passes them.
  float tt = mod(T, 2.0);
  float spacing = 2.0 / p_kicks;
  float reset = min(p_reset, 0.78 * spacing);
  float lvl = 0.0;
  float dip = 0.0;
  for (int j = 0; j < 4; j++) {
    float fj = float(j);
    float a = tt - fj * spacing;
    float on = step(fj + 0.5, p_kicks) * step(0.0, a);
    float code = j == 0 ? p_o0 : (j == 1 ? p_o1 : (j == 2 ? p_o2 : p_o3));
    float d0 = length(cc - tileOrigin(code, n));
    float ta = a - d0 / p_speed;
    // The snare resets the grid in a fast wave from the same panel.
    float wipe = reset + d0 / (mix(3.0, 1.0, p_calm) * p_speed);
    float alive = 1.0 - smoothstep(0.0, mix(0.05, 0.45, p_calm), a - wipe);
    float l = (p_hold + (1.0 - p_hold) * exp(-max(ta, 0.0) / p_tail)) * smoothstep(0.0, 0.03, ta) * alive * on;
    lvl = max(lvl, l);
    dip = max(dip, exp(-max(a - wipe, 0.0) / 0.14) * smoothstep(0.0, 0.03, a - wipe) * on * (1.0 - p_calm));
  }
  lvl = clamp(lvl * p_gain, 0.0, 1.0);
  // The calm version lights the panels to a gentle accent only: no white-hot flare, no hard reset.
  lvl = mix(lvl, min(lvl, 0.6), p_calm);

  float hw = 0.5 * (1.0 - p_fit) * sc;
  float cr = 0.14 * hw;
  vec2 q = abs(lp) - hw + cr;
  float d = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - cr) * pitch;
  vec3 hot = mix(c2, c0, tone(0.45, 1.0, lvl) * (1.0 - p_calm));

  if (p_mode > 0.5) {
    // Frames: a band just inside each panel's edge, at least one art pixel wide.
    float fw = max(0.13, 0.9 * PIXEL / pitch) * sc * pitch;
    float dF = abs(d + fw * 0.5) - fw * 0.5;
    vec3 col = mix(c1, hot, tone(0.0, 0.3, lvl));
    return vec4(col, fillw(dF, 0.5 * pitch) * step(0.4, sc));
  }
  vec3 col = mix(c1 * (1.0 - 0.4 * p_snare * dip * step(0.2, EDGE)), hot, tone(0.0, 0.3, lvl));
  // Lit panels spill light into the gaps in soft styles.
  float spill = EDGE * 0.4 * lvl * halo(max(d, 0.0), 0.5 * pitch) * smoothstep(0.3, 1.0, sc);
  return vec4(inked(col, d), max(fillw(d, 0.5 * pitch) * step(0.4, sc), spill));
}`,
});
