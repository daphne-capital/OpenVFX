import { defineShape } from '../core/define.ts';

export const sluiceFrame = defineShape({
  name: 'sluice-frame',
  about: 'Paired grooved guideposts with flared feet and a bolted crosshead.',
  params: { rail: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float post = max(abs(q.x - 0.62) - p_rail, abs(q.y - 0.245) - 0.56);
  float foot = max(abs(q.x - 0.62) - p_rail - 0.055, abs(q.y + 0.285) - 0.085);
  float cap = max(q.x - 0.69 - p_rail, abs(q.y - 0.774) - 0.074);
  float housing = max(q.x - 0.198, abs(q.y - 0.82) - 0.108);
  float d = min(min(post, foot), min(cap, housing)) + 0.012;
  float groove = (q.x - 0.62) / p_rail;
  vec3 col = mix(c0, c1, 0.26 + 0.32 * step(0.0, groove));
  col = mix(col, c0, fillw(abs(groove + 0.43) - 0.19, 0.1));
  col = mix(col, c2, 0.66 * fillw(abs(groove - 0.55) - 0.09, 0.1));
  if (foot < 0.01) col = mix(c0, c1, 0.16 + 0.53 * step(-0.26, q.y));
  if (cap < 0.01) col = mix(c0, c1, 0.22 + 0.68 * step(0.796, q.y));
  if (housing < 0.01) {
    col = mix(c1, c0, fillw(housing + 0.036, 0.08));
    col = mix(col, c2, fillw(max(q.x - 0.11, abs(q.y - 0.832) - 0.016), 0.04));
  }
  float bolt = min(length(q - vec2(0.62, 0.77)),length(q - vec2(0.62, -0.29)));
  col = mix(col, c2, fillw(bolt - 0.029, 0.04));
  return vec4(inked(col, d * 2.5), fillw(d, 0.15));
}`,
});

export const sluiceBlade = defineShape({
  name: 'sluice-blade',
  about: 'Sliding slatted shutter with a reinforced lip, piston rods and a descending chevron.',
  params: { lip: 0.21 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y - p_lip);
  float blade = max(q.x - 0.61, abs(q.y - 0.232) - 0.232);
  float rods = max(abs(q.x - 0.32) - 0.033, max(0.44 - q.y, uv.y - 0.76));
  float d = min(blade, rods);
  vec3 col = mix(c0, c2, 0.67 * step(0.32, q.x));
  if (blade < 0.005) {
    float slat = fract((q.y - 0.064) / 0.114);
    col = mix(c0, c1, 0.14 + 0.38 * slat);
    col = mix(col, c0, fillw((slat - 0.14) * 0.114, 0.03));
    if (q.y < 0.072 || q.y > 0.404) col = mix(c1, c2, 0.52 * step(0.048, q.y));
    if (abs(q.x - 0.423) < 0.037) col = mix(c1, c0, 0.46 * step(q.x, 0.416));
    float stud = length(vec2(q.x - 0.423, abs(q.y - 0.233) - 0.147));
    col = mix(col, c2, fillw(stud - 0.021, 0.04));
    float notch = max(q.x - 0.177, abs(q.y - 0.179 - 0.68 * q.x) - 0.044);
    col = mix(col, c0, fillw(notch - 0.021, 0.04));
    col = mix(col, c2, fillw(notch, 0.06));
  }
  return vec4(inked(col, d * 2.6), fillw(d, 0.12));
}`,
});

export const sluiceRun = defineShape({
  name: 'sluice-run',
  about: 'Water under a shutter runs out into a foaming fan; the last surge travels down the channel.',
  params: { lip: 0.21, flow: 1, travel: 0, chop: 1, reach: 0.61, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = -0.20 - uv.y;
  float t = clamp(y / p_reach, 0.0, 1.0);
  float x = uv.x;
  float bend = sin(8.0 * t + p_phase) * 0.03 * t;
  float a = x - bend;
  float wave = p_travel - y * 9.0;
  float f = clamp(p_flow + 0.29 * t * sin(3.14159 * p_flow), 0.0, 1.0);
  float radius = mix(0.54, 0.69, t) * (0.09 + 0.91 * f);
  float edge = 0.019 * p_chop * (sin(16.0 * y - p_travel + a * 5.0) + 0.47 * sin(27.0 * y + a * 8.0));
  float lane = a / max(radius, 0.07);
  float tip = p_reach * (0.32 + 0.68 * f) * (1.0 - 0.23 * lane * lane);
  float curl = p_chop * (0.024 * sin(21.0 * x + wave) + 0.018 * sin(37.0 * x - wave));
  float front = y - tip + curl;
  float side = abs(a) - radius + edge;
  float d = max(max(side, front), uv.y - p_lip - 0.015);
  float noise = vnoise(vec2(lane * 5.5 + p_phase, wave * 0.48));
  float band = sin(24.0 * lane + noise * 3.4 + 0.48 * sin(wave));
  vec3 col = mix(c1, c0, clamp(0.45 + 0.29 * band + 0.29 * noise + 0.17 * t, 0.0, 1.0));
  col = mix(col, c1, 0.68 * smoothstep(-0.15, 0.18, uv.y));
  float stream = smoothstep(0.63, 0.79, noise) * smoothstep(0.12, 0.8, band);
  float foam = min(-front - 0.052 - 0.027 * noise, -side - 0.023);
  col = mix(col, c2, max(0.79 * stream, fillw(foam, 0.07)));
  return vec4(inked(col, d * 3.3), fillw(d, 0.11));
}`,
});
