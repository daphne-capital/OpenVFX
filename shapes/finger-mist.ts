import { defineShape } from '../core/define.ts';

/** All three passes share the same contact distance, including the round ends of the wipe. */
export const fingerMist = defineShape({
  name: 'finger-mist',
  about: 'A patch of condensation cut by an expanding coil, with water banked along its edges.',
  params: { layer: 0, head: 1, turns: 2.18, width: 0.074, angle: 0, grain: 1, beads: 11, sizeDrop: 1, cover: 1, pressure: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 seed = vec2(p_grain, 0.43 * p_grain);
  float cloud = vnoise(uv * 4.2 + seed);
  float fleck = vnoise(uv * 19.0 - seed);
  float fine = hash21(floor(uv * 135.0) + seed);
  vec2 box = abs(uv) * vec2(0.97, 1.05);
  float border = pow(pow(box.x, 3.4) + pow(box.y, 3.4), 1.0/3.4);
  float edge = border - 0.855 + (cloud - 0.5) * 0.17 + (fleck - 0.5) * 0.049;
  edge += (1.0 - p_cover) * (0.72 + 0.53 * cloud + 0.18 * fleck);
  float wet = EDGE > 0.2 ? 1.0 - smoothstep(-0.21, 0.04, edge) : fill(edge);

  // Project onto each winding and clamp to the part already traced.
  float tau = 6.2831853;
  vec2 q = uv * vec2(0.98, 1.04) + 0.012 * vec2(cloud - 0.5, fleck - 0.5);
  float r = length(q);
  float a = fract((p_angle - atan(q.y, q.x + 0.00001)) / tau);
  float spacing = 0.675 / p_turns;
  float endTurn = p_head * p_turns;
  float exitAngle = p_angle - tau * endTurn;
  vec2 tip = (0.028 + 0.675 * p_head) * vec2(cos(exitAngle), sin(exitAngle));
  float contact = length(q - tip);
  float d = min(contact, length(q - 0.028 * vec2(cos(p_angle), sin(p_angle))));
  for (int i = 0; i < 3; i++) {
    float t = a + float(i);
    float rr = 0.028 + t * spacing;
    float slope = spacing / tau;
    float offset = (r - rr) * slope / max(rr * r + slope * slope, 0.001);
    float nearTurn = clamp(t + clamp(offset, -0.9, 0.9) / tau, 0.0, endTurn);
    float theta = p_angle - tau * nearTurn;
    vec2 point = (0.028 + nearTurn * spacing) * vec2(cos(theta), sin(theta));
    d = min(d, length(q - point));
  }
  float band = p_width * (0.95 + 0.13 * cloud + 0.10 * (fleck - 0.5));
  float cut = d - band * p_pressure;
  if (p_layer < 0.5) {
    float haze = 0.32 + 0.38 * cloud + 0.19 * fleck + 0.11 * fine;
    float ray = uv.x - 0.42 * uv.y + 0.24;
    float shine = 1.0 - smoothstep(0.04, 0.23, abs(ray));
    vec3 fog = mix(c1, c0, clamp(haze - 0.24 * uv.y, 0.0, 1.0));
    fog = mix(fog, c2, 0.15 + 0.31 * shine + 0.19 * cloud);
    float opacity = EDGE > 0.2 ? 0.36 + 0.43 * haze : 1.0;
    return vec4(inked(fog, edge * 2.4), wet * opacity * fillw(-cut, 0.13));
  }
  if (p_layer < 1.5) {
    float ridge = abs(cut - 0.003) - (0.008 + 0.012 * fleck);
    float lip = fillw(ridge, 0.048);
    float glint = smoothstep(0.32, 0.70, cloud + 0.25 * fleck);
    vec3 rim = mix(c1, c0, glint);
    rim = mix(rim, c2, smoothstep(0.57, 0.82, fleck) * glint);
    float pad = fillw(abs(contact - band * 1.04) - 0.022, 0.05) * fillw(-cut - 0.009, 0.06);
    return vec4(mix(rim, c2, pad), max(lip, pad) * wet * p_pressure);
  }
  // A jittered field of lenses. Beads coalesce just outside the wiped line.
  vec2 grid = uv * p_beads + seed;
  vec2 cell = floor(grid);
  float h = hash21(cell);
  vec2 local = fract(grid) - 0.5 - 0.30 * (vec2(hash21(cell+3.1),hash21(cell-9.4)) - 0.5);
  float stretch = 0.63 + 0.36 * hash21(cell - 7.8);
  local.y *= stretch;
  float pile = 1.0 - smoothstep(0.0, 0.058, abs(cut - 0.015));
  float radius = min(0.34 * stretch, (0.058 + 0.246 * h * h * h + 0.094 * pile) * p_sizeDrop);
  vec2 v = local / radius;
  v.x *= 1.0 + 0.27 * clamp(v.y, -1.0, 1.0);
  float drop = (length(v) - 1.0) * radius / p_beads;
  float pearl = fillw(drop, 0.022) * step(0.59, h + pile) * fillw(-cut - 0.012, 0.04);
  float spec = 1.0 - smoothstep(0.23, 0.64, length(v - vec2(-0.28, 0.38)));
  vec3 bead = mix(c1, c0, smoothstep(-0.2, 0.89, -v.y));
  return vec4(mix(bead, c2, spec), pearl * wet);
}`,
});
