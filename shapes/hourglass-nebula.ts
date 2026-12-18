import { defineShape } from '../core/define.ts';

/** Cut through both walls of a bipolar outflow, with corrugated fronts inside the shell. */
export const bipolarShell = defineShape({
  name: 'bipolar-shell',
  about: 'Two flaring gas lobes with hollow chambers, rolled lips and bright inner filaments.',
  params: { throat: 0.1, depth: 0.18, curl: 0.1, fronts: 5, drift: 0.3, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float phase = 6.2831853 * U;
  vec2 orbit = vec2(cos(phase), sin(phase)) * p_drift;
  vec2 field = uv * vec2(3.6, 5.3) + vec2(p_offset, PLAY * 9.0);
  float folds = fbm(field + orbit);
  float veins = vnoise(field * 3.7 + orbit * 1.7);
  float height = abs(uv.y);
  float x = abs(uv.x + 0.035 * uv.y * sin(6.0 * uv.y + p_offset));
  float rough = (folds - 0.5 + 0.13 * (veins - 0.5)) * p_curl * 0.86;
  float side = (x - p_throat - 1.06 * height + 0.12 * height * height) * 0.72;
  float cap = height - 0.85 + 0.27 * x * x;
  float roll = max(0.31 - abs(side - cap), 0.0);
  float wall = max(side, cap) + roll * roll / 1.24 + rough;
  float front = height + 0.22 * x * x + 0.55 * rough;
  float wave = cos(6.2831853 * front * p_fronts - phase + 1.6 * folds);
  float ridge = abs(wall + p_depth * (0.54 + 0.13 * wave));
  float seam = 1.0 - smoothstep(0.0, 0.38 * p_depth, ridge);
  float edge = max(wall, -wall - p_depth * (0.97 + 0.24 * folds + 0.08 * wave));
  float heat = clamp(0.19 + 0.72 * seam + 0.56 * (folds - 0.5) + 0.18 * wave, 0.0, 1.0);
  float crest = smoothstep(0.58, 0.98, heat);
  vec3 gas = mix(mix(c1, c0, smoothstep(0.13, 0.65, heat)), c2, crest);
  float cover = fillw(edge, 0.32);
  if (EDGE > 0.2) {
    cover = max(cover * (0.4 + 0.6 * heat), 0.37 * halo(max(edge, 0.0), 0.13));
  } else {
    gas = mix(mix(c1, c0, step(0.37, heat)), c2, step(0.75, heat));
  }
  return vec4(inked(gas, edge * 2.4), cover);
}`,
});
