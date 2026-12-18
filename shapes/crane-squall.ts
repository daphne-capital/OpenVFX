import { defineShape } from '../core/index.ts';

export const towerRig = defineShape({
  name: 'tower-rig',
  about: 'A lattice mast with a braced jib, counterweight, glazed cab and suspended hook.',
  params: { cable: 0.59, reach: 1, sway: 0 },
  glsl: `
float rigBar(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}
float rigBox(vec2 q, vec2 radius) {
  vec2 d = abs(q) - radius;
  return max(d.x, d.y);
}
vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.265, 0.0);
  float endX = 1.01 * p_reach;
  float hoist = endX * 0.81;
  float wire = max(0.014, PIXEL * 0.56);
  float rail = max(0.022, PIXEL * 0.68);
  float mast = max(abs(abs(q.x) - 0.076) - rail, abs(q.y + 0.14) - 0.52);
  float cell = mod(q.y + 0.66, 0.24);
  float brace = abs(q.x - 1.27 * (abs(cell - 0.12) - 0.06)) * 0.62;
  mast = min(mast, max(brace - wire, abs(q.y + 0.14) - 0.52));
  mast = min(mast, rigBox(q + vec2(0.0, 0.675), vec2(0.174, 0.037)));
  float crown = rigBar(vec2(abs(q.x), q.y), vec2(0.080, 0.40), vec2(0.0, 0.745)) - rail;
  float ties = min(rigBar(q, vec2(-0.45, 0.43), vec2(0.0, 0.745)),
                   rigBar(q, vec2(0.0, 0.745), vec2(endX * 0.88, 0.43))) - wire;
  float trim = min(ties, rigBar(q, vec2(0.0, 0.745), vec2(endX * 0.44, 0.43)) - wire);
  float cutoff = max(-0.49 - q.x, q.x - endX);
  float girder = abs(abs(q.y - 0.38) - 0.05) - rail;
  float web = abs(q.y - 0.33 - abs(mod(q.x, 0.2) - 0.10)) * 0.707 - wire;
  float arm = max(cutoff, min(girder, max(web, abs(q.y - 0.38) - 0.05)));
  float metal = min(min(mast, arm), crown);
  float counter = rigBox(q - vec2(-0.39, 0.277), vec2(0.098, 0.068));
  float cabin = rigBox(q - vec2(0.14, 0.253), vec2(0.087, 0.078));
  float windowPane = rigBox(q - vec2(0.15, 0.268), vec2(0.052, 0.035));
  vec2 h = vec2(hoist + p_sway, 0.32 - p_cable);
  vec2 foot = q - h;
  float rope = rigBar(q, vec2(hoist, 0.34), h) - wire;
  float block = rigBox(foot, vec2(0.041, 0.041));
  float hook = max(abs(length(foot + vec2(0.0, 0.079)) - 0.043) - rail,
                   min(foot.x, foot.y + 0.076));
  float hardware = min(min(counter, cabin), min(block, hook));
  float d = min(min(metal, hardware), min(trim, rope));
  vec3 col = mix(c2, c0, fillw(metal, 0.04));
  col = mix(col, c1, fillw(hardware, 0.05));
  col = mix(col, c2, fillw(windowPane, 0.04));
  return vec4(inked(col, d * 4.0), fillw(d, 0.055));
}`,
});

export const squallBank = defineShape({
  name: 'squall-bank',
  about: 'A rolling bank of scalloped thunderheads with wind-sheared wisps and nested shadow shelves.',
  params: { advance: 0, turbulence: 0.05, loft: 1, drift: 0, shade: 0.26 },
  glsl: `
float bankUnion(float a, float b) {
  float h = max(0.065 - abs(a - b), 0.0);
  return min(a, b) - h*h * 3.846;
}
float bankField(vec2 p, float f) {
  float d = length(p - vec2(-0.12, 0.20)) - 0.53;
  d = bankUnion(d, length(p - vec2(0.32, 0.11 + 0.05*f)) - 0.40);
  d = bankUnion(d, length(p - vec2(-0.50, 0.025)) - 0.325);
  d = bankUnion(d, length(p - vec2(0.58, -0.135)) - 0.255);
  d = bankUnion(d, length(p - vec2(0.17, -0.30)) - 0.345);
  d = bankUnion(d, length(p - vec2(-0.30, -0.24 + 0.055*f)) - 0.355);
  return d;
}
vec4 shape(vec2 uv) {
  float a = p_advance;
  vec2 center = vec2(-0.58, 0.49) * (1.0 - a);
  vec2 q = (uv - center) / (0.25 + a * 0.75);
  q.y /= p_loft;
  vec2 flow = q * vec2(5.0, 7.0) + vec2(PLAY * 9.0 - p_drift, 1.2 * p_drift);
  float noise = (vnoise(flow) - 0.5) + 0.45 * (vnoise(2.5 * flow) - 0.5);
  q += p_turbulence * vec2(noise, noise * 1.35);
  float f = sin(3.0 * p_drift + PLAY * 5.0);
  float d = bankField(q, f);
  float shelf = bankField(q * vec2(1.04, 1.2) + vec2(0.08, 0.31), -f);
  float curl = length(q - vec2(-0.31, -0.42 - 0.04*f)) - 0.25;
  curl = bankUnion(curl, length(q - vec2(0.04, -0.39 + 0.07*f)) - 0.31);
  curl = bankUnion(curl, length(q - vec2(0.41, -0.39)) - 0.235);
  curl = bankUnion(curl, length(q - vec2(0.65, -0.31 + 0.04*f)) - 0.16);
  float soft = 0.012 + EDGE * 0.095;
  float rim = smoothstep(-0.065 - soft, -0.021, d);
  float seam = 1.0 - smoothstep(0.0, 0.034 + soft, abs(shelf));
  vec3 col = mix(c0, c1, smoothstep(-soft, soft, shelf)) * (p_shade + 0.11 * noise);
  float underside = smoothstep(-soft, soft, -curl);
  col = mix(col, c2 * (0.04 + p_shade + 0.09 * noise), underside);
  col = mix(col, c0, 0.32 * seam * (1.0 - underside));
  col = mix(col, c1, 0.36 * (1.0 - smoothstep(0.0, 0.025 + soft, abs(curl))));
  col = mix(col, mix(c1, c2, smoothstep(-0.3, 0.5, q.y)), rim * 0.82);
  return vec4(inked(col, d * 1.9), fillw(d, 0.3));
}`,
});
