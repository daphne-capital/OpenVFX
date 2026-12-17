import { defineShape } from '../core/index.ts';

// The lamp is the hinge of the opening in the mist. All distances are in the
// same space, so the banks peel back as the leading edge passes each point.
const channel = `
vec2 fromLamp(vec2 uv) {
  vec2 q = uv - vec2(-0.21, 0.09 + p_bob);
  q.y -= q.x * p_slope;
  return q;
}
float aperture(float x) { return 0.023 + max(x, 0.0) * p_spread; }
`;
const optics = { bob: 0, slope: 0, spread: 0.22, reach: 1 };

export const riverMist = defineShape({
  name: 'river-lamp-mist',
  about: 'Rolling banks of vapour separating above and below a shaft of light.',
  params: { ...optics, drift: 0, depth: 1 },
  glsl: channel + `
vec4 shape(vec2 uv) {
  if (uv.y < -0.19 || uv.y > 0.27 + 0.43 * p_depth || abs(uv.x) > 0.93) return vec4(0.0);
  vec2 q = fromLamp(uv);
  float pass = smoothstep(-0.18, 0.29, p_reach - q.x) * smoothstep(-0.20, 0.08, q.x);
  float y = uv.y - 0.165 - 0.09 * max(q.x, 0.0) * pass;
  vec2 cell = vec2(uv.x * 4.2 - p_drift + PLAY * 8.0, y * 8.0);
  float n = vnoise(cell);
  float curl = 0.5 + 0.36 * sin(5.2 * cell.y + 8.0 * n + cell.x * 1.7);
  float bank = length(vec2((uv.x - 0.076) * 1.04, y * 2.18 / p_depth)) - 0.705;
  bank += (n - 0.48) * 0.28;
  bank = max(bank, dot(uv, uv * vec2(1.0, 0.81)) - 0.75);
  float cut = (aperture(q.x) + 0.035 + (n - 0.5) * 0.11) * pass - abs(q.y);
  bank = max(bank, -0.21 - 2.0 * uv.y + 0.13 * (n - 0.5));
  float d = max(bank * 0.52, mix(-0.5, cut, smoothstep(0.0, 0.45, pass)));
  if (d > 0.075) return vec4(0.0);
  float sheen = smoothstep(0.44, 0.72, n + 0.32 * (curl - 0.5));
  vec3 mist = mix(c0, c1, sheen * 0.74);
  mist = mix(mist, c2, pass * (1.0 - smoothstep(0.0, 0.08, -cut)) * 0.8);
  if (EDGE < 0.2) {
    float gaps = (curl - 0.64) * 0.23 + 0.018 * sin(45.0 * y + n * 5.0);
    return vec4(mist, fillw(max(d, gaps), 0.23));
  }
  return vec4(mist, (0.25 + 0.49 * curl) * (1.0 - smoothstep(-0.13, 0.045, d)));
}`,
});

export const riverLamp = defineShape({
  name: 'river-lamp-beam',
  about: 'A lens with a bright central ray and a widening fan of scattered light.',
  params: { radius: 0.72, reach: 1, slope: 0, spread: 0.22, heat: 1 },
  glsl: `
vec4 shape(vec2 uv) {
  vec2 q = uv * p_radius + vec2(0.5 * p_reach, 0.0);
  q.y -= q.x * p_slope;
  float x = max(0.0, q.x) / max(0.001, p_reach);
  float w = 0.023 + max(q.x, 0.0) * p_spread;
  if (q.x < -0.25 || abs(q.y) > max(0.25, w + 0.07)) return vec4(0.0);
  float side = abs(q.y) - w;
  float r2 = dot(q, q);
  if (r2 > 0.065 && (side > 0.06 || x > 1.03 || q.x < 0.0)) return vec4(0.0);
  float r = sqrt(r2);
  float hot = 1.0 - smoothstep(0.0, 0.62, r);
  vec3 beam = mix(c0, c1, smoothstep(0.09, 1.0, x));
  beam = mix(beam, c2, hot + (1.0 - hot) * 0.48 * (1.0 - smoothstep(0.04, 0.36, abs(q.y) / w)));
  float lens = fillw(r - 0.048 * p_heat, 0.1);
  if (EDGE < 0.2) {
    float tip = q.x - p_reach + 0.46 * q.y * q.y / w;
    float ray = max(max(side, tip), -q.x);
    float slit = abs(q.y / w - 0.48) - 0.075;
    float shaft = fillw(max(ray, min(-slit * w, q.x - 0.24)), 0.2);
    return vec4(mix(beam, c2, lens), max(lens, shaft));
  }
  float rays = 0.78 + 0.22 * cos(q.y / w * 8.0 + PLAY * 2.0);
  float scatter = (1.0 - smoothstep(-0.04, 0.055, side)) * smoothstep(-0.02, 0.02, q.x);
  scatter *= (1.0 - smoothstep(0.44, 1.02, x)) * rays;
  float shine = 0.0;
  if (r < 0.25) shine = halo(r, 0.19 * p_heat);
  return vec4(mix(beam, c2, lens), min(1.0, lens + shine + scatter * p_heat));
}`,
});

export const riverLaunch = defineShape({
  name: 'river-lamp-launch',
  about: 'A small pilothouse launch with a raked bow, two windows and a pennant.',
  params: {},
  glsl: `
float panel(vec2 p, vec2 b) { return max(abs(p.x) - b.x, abs(p.y) - b.y); }
vec4 shape(vec2 uv) {
  vec2 q = uv * 0.43 - vec2(0.24, 0.0);
  float deck = -0.126 + 0.038 * smoothstep(-0.19, 0.11, q.x);
  float side = max(-q.x - 0.63 - 0.28 * q.y, q.x - 0.205 - q.y * 0.91);
  float keel = max(side, max(q.y - deck, -q.y - 0.275));
  float house = panel(q - vec2(-0.275, -0.04), vec2(0.171 + 0.018 * (0.08 - q.y), 0.103));
  float roof = panel(q - vec2(-0.275, 0.073), vec2(0.209, 0.02));
  float windowPane = panel(vec2(abs(q.x + 0.275) - 0.074, q.y + 0.012), vec2(0.053, 0.048));
  float mast = panel(q - vec2(-0.35, 0.19), vec2(0.018, 0.13));
  float flag = max(abs(q.y - 0.263) - 0.061 - (q.x + 0.35) * 0.29, q.x + 0.35);
  float stand = panel(q + vec2(0.02, 0.069), vec2(0.025, 0.065));
  float lamp = panel(q + vec2(0.028, 0.0), vec2(0.057, 0.044));
  float d = min(min(min(keel, house), min(roof, mast)), min(flag, min(lamp, stand)));
  vec3 paint = mix(c0, c1, fillw(house, 0.13));
  paint = mix(paint, c1, fillw(min(flag, max(keel, abs(q.y - deck + 0.037) - 0.016)), 0.06));
  paint = mix(paint, c2, fillw(windowPane, 0.08));
  return vec4(inked(paint, d * 3.0), fillw(d, 0.16));
}`,
});

export const riverGlints = defineShape({
  name: 'river-lamp-glints',
  about: 'Broken ripples and a foreshortened reflection below the searchlight.',
  params: { phase: 0, rows: 8, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float depth = (-uv.y - 0.15) * 2.25;
  if (depth < -0.02 || depth > 1.02) return vec4(0.0);
  float row = depth * p_rows;
  float n = hash21(vec2(floor(row), PLAY));
  float edge = abs(uv.x) + depth * 0.35 - 0.92 + n * 0.15;
  if (edge > 0.012) return vec4(0.0);
  float x = uv.x + 0.05 * sin(p_phase + 23.0 * n);
  float wave = fract(row) - 0.49 + 0.12 * sin(x * 13.0 + n * 11.0 + p_phase);
  float band = abs(wave) / (2.25 * p_rows) - max(PIXEL * 0.48, (0.31 - depth * 0.14) / (2.25 * p_rows));
  if (band > 0.012 || edge > 0.012) return vec4(0.0);
  float echo = 1.0 - smoothstep(0.025, 0.32, abs(x + 0.21 - depth * 0.45 * p_reach + 0.08 * n));
  float gap = abs(fract(x * (2.4 + n) + 5.0 * n + p_phase * 0.1) - 0.5) * 4.0 - 1.0;
  float lastRow = 1.0 - smoothstep(0.76, 0.91, U);
  float d = max(max(edge, max(-depth, depth - lastRow)), max(band, 0.04 * (gap - echo)));
  vec3 water = mix(c0, c1, n);
  return vec4(mix(water, c2, echo * p_reach), fillw(d, 0.045));
}`,
});
