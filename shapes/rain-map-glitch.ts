import { defineShape } from '../core/define.ts';

// Sample the chart and precipitation at the same misplaced scan lines. The
// transport sits outside the decoder, so its controls never tear with the map.
const decoder = `
float displacement(float y) {
  float a = y - p_row;
  float b = y + p_row + 0.06;
  return p_shift * (step(abs(a), 0.073) - 0.72 * step(abs(b), 0.045)
    + 0.47 * step(abs(a - 0.116), 0.014) - 0.35 * step(abs(b + 0.085), 0.009));
}
float windowEdge(vec2 uv) {
  vec2 q = abs(uv - vec2(0.0, 0.09)) - vec2(0.878, 0.595);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.054;
}`;

export const rainChart = defineShape({
  name: 'rain-chart-coast',
  about: 'A gridded coastal chart with a branching inlet, offshore islands and station dots.',
  params: { row: 0.2, shift: 0, grid: 6, relief: 0.5 },
  glsl: `${decoder}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(displacement(uv.y), 0.0);
  float edge = windowEdge(uv);
  float rough = vnoise(q * 8.0 + p_relief) * 0.16 + vnoise(q * 24.0) * 0.055;
  float shore = q.x - 0.27 - 0.24 * sin(q.y * 6.0) - rough;
  float bay = length((q - vec2(0.26,0.21)) * vec2(0.56,1.2)) - 0.15 + 0.35 * rough;
  float isle = min(length((q - vec2(0.66,-0.20)) * vec2(1.1,0.58)) - 0.15,
                   length(q - vec2(0.53,-0.39)) - 0.086) + rough * 0.48;
  float land = min(max(shore, -bay), isle);
  vec3 base = mix(c0 * 0.32, mix(c0,c1,0.18) * 0.68, fillw(land,0.018));
  vec2 grid = abs(fract(q * p_grid * 0.5 + 0.5) - 0.5) * 2.0 / p_grid;
  base = mix(base, c1, 0.28 * stroke(min(grid.x,grid.y),0.008));
  base = mix(base, mix(c1,c2,0.32), 0.84 * stroke(land,0.025));
  float station = min(min(length(q - vec2(-0.68,0.34)), length(q - vec2(-0.4,-0.33))),
                      min(length(q - vec2(0.02,0.04)), length(q - vec2(0.29,0.54))));
  base = mix(base,c2, max(stroke(station - 0.038,0.012),fillw(station - 0.014,0.018)));
  base = mix(base, c1, stroke(edge + 0.021,0.026));
  return vec4(inked(base, edge * 4.0), fillw(edge,0.045));
}`,
});

export const rainPlayback = defineShape({
  name: 'rain-playback-returns',
  about: 'Stepped bands of rain around irregular storm cores dragged sideways by dropped scan lines.',
  params: { row: 0.2, shift: 0, phase: 0.5, spread: 1, detail: 1, seed: 0 },
  glsl: `${decoder}
vec4 shape(vec2 uv) {
  float slip = displacement(uv.y);
  vec2 q = uv - vec2(slip, 0.09);
  q -= vec2(1.06,0.24) * (p_phase - 0.5);
  q.x -= 0.48 * q.y - 0.085 * sin(8.0 * q.y);
  vec2 z = q * p_detail + vec2(p_seed,0.32 * p_phase);
  float noise = (vnoise(6.0*z) - 0.5) * 0.19 + (vnoise(15.0*z) - 0.5) * 0.10
              + (vnoise(34.0*z) - 0.5) * 0.051;
  float body = min(length((q - vec2(-0.20,0.16)) * vec2(1.0,0.63)) - 0.31 * p_spread,
                   length((q - vec2(-0.11,-0.24)) * vec2(1.12,0.84)) - 0.235 * p_spread);
  float cells = min(length((q - vec2(0.36,-0.14)) * vec2(0.84,1.0)) - 0.161 * p_spread,
                    length(q - vec2(0.29,0.32)) - 0.117 * p_spread);
  float d = min(body,cells) + noise;
  vec3 rain = mix(c0, c1, fillw(d + 0.068 * p_spread,0.025));
  rain = mix(rain, c2, fillw(d + 0.152 * p_spread,0.03));
  rain = mix(rain, c1, 0.45 * stroke(d + 0.217 * p_spread,0.016));
  float edge = max(d,windowEdge(uv) + 0.041);
  return vec4(inked(rain,edge * 3.0),fillw(edge,0.043));
}`,
});

export const rainTransport = defineShape({
  name: 'rain-map-transport',
  about: 'Play triangle, time divisions, a sliding handle and a droplet beside the intensity key.',
  params: { phase: 0.5, weight: 1, ticks: 10 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 t = uv - vec2(-0.83,-0.702);
  float play = max(-t.x - 0.06, abs(t.y) - 0.056 + t.x * 0.62);
  float cursor = -0.64 + 1.43 * p_phase;
  float bar = max(abs(t.y) - 0.017 * p_weight, abs(uv.x - 0.075) - 0.715);
  float knob = length(vec2(uv.x-cursor,t.y)) - 0.053 * p_weight;
  float tick = abs(fract((uv.x + 0.64) / 1.43 * p_ticks + 0.5) - 0.5) * 1.43 / p_ticks;
  float marks = max(max(tick - 0.008,abs(t.y + 0.064)-0.015),abs(uv.x-0.075)-0.726);
  vec2 h = uv - vec2(-0.80,0.568);
  float drop = length(vec2(h.x, h.y + 0.017)) - 0.064;
  drop = min(drop,max(-h.y,abs(h.x) - 0.062 + h.y * 0.56));
  float key = max(abs(uv.y - 0.552) - 0.026 * p_weight,abs(uv.x + 0.547) - 0.143);
  vec3 hue = mix(c0,c1,step(cursor,uv.x));
  hue = mix(hue,c2,max(fillw(knob,0.04),fillw(play,0.05)));
  if (uv.y > 0.0) hue = mix(mix(c0,c1,step(-0.59,uv.x)),c2,step(-0.50,uv.x));
  float d = min(min(play,min(bar,knob)),min(marks,min(drop,key)));
  vec2 rail = abs(uv - vec2(0.0,-0.703)) - vec2(0.874,0.055);
  float panel = length(max(rail,0.0)) + min(max(rail.x,rail.y),0.0) - 0.058;
  vec3 backing = mix(c1 * 0.48, c0 * 0.70, stroke(panel + 0.012,0.013));
  return vec4(mix(backing,hue,fillw(d,0.024)),fillw(min(panel,d),0.028));
}`,
});

export const rainDropout = defineShape({
  name: 'rain-map-dropout',
  about: 'Broken horizontal traces of data caught at the edges of two displaced bands.',
  params: { row: 0.2, shift: 0, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float a = uv.y - p_row;
  float b = uv.y + p_row + 0.06;
  float line = min(abs(a + 0.073),abs(b - 0.045));
  float bits = hash21(floor(vec2((uv.x + p_shift) * p_grain * 13.0, uv.y * 77.0)));
  float d = min(line - 0.008, max(min(abs(a-0.05),abs(b+0.04)) - 0.028,0.71 - bits));
  d = max(d,abs(uv.x - 0.10 * p_shift) - 0.83);
  return vec4(mix(c0,c1,step(0.42,bits)),fillw(d,0.014));
}`,
});
