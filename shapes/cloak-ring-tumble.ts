import { defineShape } from '../core/define.ts';

/** Project the hoop onto its tumbling plane, keeping a round section even nearly edge-on. */
export const rollingBrass = defineShape({
  name: 'rolling-brass',
  about: 'A burnished round hoop with a moving reflection along its bevel.',
  params: { depth: 0.6, gauge: 0.12, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 axes = vec2(0.78, 0.78 * p_depth);
  vec2 q = uv / axes;
  float r = max(length(q), 0.0001);
  vec2 dir = q / r;
  float section = (r - 1.0) / max(length(dir / axes), 1.0);
  float d = abs(section) - p_gauge;
  float v = section / p_gauge;
  float a = atan(dir.y, dir.x) + p_phase;
  float light = 0.5 + 0.5 * sin(2.0 * a + v * 1.4);
  float ridge = 1.0 - smoothstep(0.45, 1.0, abs(v + 0.12));
  float gleam = pow(light, 6.0) * ridge;
  vec3 metal = mix(c0 * 0.34, c0, 0.18 + 0.42 * light + 0.4 * ridge);
  metal = mix(metal, c2, 0.24 * (1.0 - ridge));
  metal = mix(metal, c1, 0.85 * gleam + 0.12 * ridge);
  return vec4(inked(metal, d * 1.65), fillw(d, 0.24));
}`,
});

/** Fan pleats from the gathered neck down to a double-bound, scalloped edge. */
export const sweepingCloak = defineShape({
  name: 'sweeping-cloak',
  about: 'Cloak folds pulled from one shoulder with a braided hem lifting over a passing hoop.',
  params: { folds: 5, billow: 0, lift: 0.2, pass: 0, braid: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp((0.81 - uv.y) / 1.5, 0.0, 1.0);
  float middle = 0.22 * (1.0 - h) + p_billow * h * h - 0.07 * sin(3.14 * h);
  float shoulder = 0.13 * smoothstep(0.02, 0.18, h) * (1.0 - smoothstep(0.18, 0.56, h));
  float span = 0.17 + shoulder + 0.64 * pow(h, 0.88);
  float x = (uv.x - middle) / span;
  float wave = (x + 1.0) * 3.141593 * p_folds + 0.75 * sin(h * 4.0 + p_billow * 8.0);
  float pleat = 0.5 + 0.5 * cos(wave);
  float gap = (uv.x - p_pass) * 2.6;
  float bottom = -0.72 + 0.1 * x + 0.12 * pleat + p_lift * exp(-gap * gap);
  float border = uv.y - bottom;
  float d = max(max(abs(uv.x - middle) - span, -border), uv.y - 0.8 + 0.05 * x * x);
  float face = 0.5 + 0.5 * cos(wave - 0.85);
  float fold = smoothstep(0.09, 1.0, face) * (0.66 + 0.23 * sin(x * 4.0 + h));
  vec3 cloth = mix(c0 * 0.5, c1 * 0.8, 0.12 + 0.83 * fold);
  cloth *= 0.76 + 0.24 * h;
  float collar = uv.y - 0.53 - 0.18 * x * x;
  cloth = mix(cloth, c0 * (0.43 + 0.4 * face), smoothstep(-0.01, 0.01, collar));
  float clasp = length((uv - vec2(0.153, 0.54)) * vec2(1.12, 1.0)) - 0.068;
  cloth = mix(cloth, c2, fillw(min(clasp, abs(collar) - 0.016), 0.08));
  float seam = abs(border - p_braid) - p_braid * 0.35;
  float stitch = abs(border - 1.78 * p_braid) - 0.012;
  cloth = mix(cloth, c2 * (0.6 + 0.4 * face), fillw(min(seam, stitch), 0.08));
  return vec4(inked(cloth, d), fillw(d, 0.32));
}`,
});
