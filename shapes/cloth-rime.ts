import { defineShape } from '../core/define.ts';

// All passes use the same material coordinates so frost follows the folds, even without the swatch.
export const clothRime = defineShape({
  name: 'cloth-rime',
  about: 'A draped, fringed weave, a front of interlocking ice plates and six-way frost ferns.',
  params: { pass: 0, depth: 0.54, fold: 0.09, threads: 20, crystals: 5, reach: 0.6, phase: 0, tine: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.072 * uv.y - 0.023 * sin(5.0 * uv.y + p_phase);
  float wave = 10.0 * x + p_phase + 1.35 * uv.y;
  float ridge = sin(wave) + 0.32 * sin(2.0 * wave + 1.2);
  float y = uv.y - p_fold * ridge + 0.14 * (1.0 - x*x) - 0.10;
  vec2 q = vec2(x, y);
  float strand = floor((x + 0.84) * p_threads);
  float strandRand = hash21(vec2(strand, 3.7 + p_phase));
  float selvage = abs(x) - 0.835;
  float hem = abs(y) - p_depth;
  float edge = max(selvage, hem);
  float fringe = (abs(fract((x + 0.84) * p_threads) - 0.5) - 0.29) / p_threads;
  float tassels = max(max(selvage, y + p_depth), max(-y - p_depth - 0.055 - 0.092 * strandRand, fringe - 0.002));
  float cloth = min(edge, tassels);
  vec2 yarn = q * p_threads;
  vec2 ply = abs(fract(yarn) - 0.5);
  float stitch = mod(floor(yarn.x) + floor(yarn.y), 2.0);
  float twill = smoothstep(0.08, 0.49, mix(ply.x, ply.y, stitch));
  float lightFold = smoothstep(-1.0, 0.91, ridge);
  if (p_pass < 0.5) {
    float seam = max(abs(hem + 0.074) - 0.012, (ply.x - 0.32) / p_threads);
    float border = abs(hem + 0.074) - 0.044;
    vec3 yarnColor = mix(c0, c1, 0.04 + 0.22 * lightFold + 0.16 * twill);
    yarnColor *= 0.51 + 0.34 * lightFold + 0.14 * twill;
    yarnColor = mix(yarnColor, c0 * (0.4 + 0.25*lightFold), fillw(border, 0.08));
    yarnColor = mix(yarnColor, c2, fillw(seam, 0.035));
    return vec4(inked(yarnColor, cloth * 3.5), fillw(cloth, 0.14));
  }
  // Freeze first on the raised warp threads. Forked tips lead the thicker crust.
  vec2 grain = q * p_crystals + vec2(p_phase, 0.7);
  float mottling = vnoise(grain * 2.3) - 0.5;
  float front = x - 0.47*y + 0.20*mottling + 0.062*ridge + 0.052*(strandRand - 0.5) - p_reach;
  if (p_pass < 1.5) {
    vec2 cell = grain * 1.72;
    vec2 f = fract(cell);
    float chip = hash21(floor(cell) + vec2(step(f.x + f.y, 1.0), 0.0));
    float plane = 0.05 + 0.16 * (1.0 - lightFold) + 0.22 * chip;
    vec3 frost = mix(c0, c1, plane) * (0.41 + 0.32 * lightFold + 0.23 * chip + 0.04 * twill);
    float fringeIce = max(tassels, -y - p_depth - 0.04 - 0.065 * strandRand);
    float frozenEdge = min(edge, fringeIce);
    float lip = max(1.0 - smoothstep(0.0, 0.085, abs(front)), 0.8 * fillw(-frozenEdge - 0.027, 0.03));
    float facets = 0.52 * smoothstep(0.56, 0.85, chip) * (1.0 - 0.4 * lightFold);
    frost = mix(frost, c2, max(lip, facets));
    return vec4(inked(frost, frozenEdge * 5.0), fillw(max(frozenEdge, front), 0.09));
  }
  grain.x += 0.5 * mod(floor(grain.y), 2.0);
  vec2 index = floor(grain);
  float h = hash21(index + 3.1);
  vec2 local = fract(grain) - 0.5;
  local += 0.12 * (vec2(h, hash21(index + 7.2)) - 0.5);
  float radius = length(local);
  float angle = mod(atan(local.y, local.x + 0.00001) + h*3.0, 1.047198) - 0.523599;
  vec2 arm = radius * vec2(cos(angle), abs(sin(angle)));
  float growth = smoothstep(-0.10, 0.23, -front + 0.13);
  float len = (0.21 + 0.22*h) * growth;
  float line = max(arm.y - p_tine, arm.x - len);
  float barb = max(abs(arm.y - 1.22 * (arm.x - len*0.47)) - p_tine, arm.x - len * 0.80);
  float fern = max(min(line, barb), radius - len);
  float d = max(max(edge, front - 0.21), fern / p_crystals);
  vec3 ice = mix(c0, c1, smoothstep(0.02, 0.31, radius));
  ice = mix(ice, c2, smoothstep(0.13, 0.0 + 0.31, front + 0.22));
  return vec4(ice, fillw(d, 0.035));
}`,
});
