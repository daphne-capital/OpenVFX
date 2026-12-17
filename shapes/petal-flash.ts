import { defineShape } from '../core/index.ts';

// Each sector is one petal. Curving the sector boundaries as a function of
// radius keeps neighbouring petals apart even when the bud is tightly wound.
export const petalFan = defineShape({
  name: 'petal-fan',
  about: 'A whorl of folded, cleft petals with a travelling band of light.',
  params: { petals: 7, spread: 0.93, fold: 0.2, clock: 0, sweep: 0, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float stepAngle = 6.2831853 / p_petals;
  float angle = atan(uv.y, uv.x + 0.00001) + (PLAY - 0.5) * stepAngle + p_fold * (1.0 - r);
  float sector = floor(angle / stepAngle + 0.5);
  float indexInFan = sector < 0.0 ? sector + p_petals : sector;
  float a = angle - sector * stepAngle;
  float x = r * cos(a);
  float y = r * sin(a);
  float span = sin(stepAngle * 0.5) * p_spread;
  float across = y / max(0.015, span * x);
  float lobe = abs(across);
  float notch = 0.082 * exp(-36.0 * across * across);
  float tip = 0.93 - notch - 0.29 * pow(lobe, 3.0);
  float side = abs(y) - span * x * (0.57 + 0.41 * smoothstep(0.04, 0.61, x));
  float d = max(0.052 - x, max(side, (x - tip) * 0.55));
  float seam = smoothstep(-0.09, 0.09, across + 0.05);
  vec3 petal = mix(c1, c0, clamp(0.18 + 0.51 * x + 0.29 * seam, 0.0, 1.0));
  float rib = abs(y + 0.042 * span * sin(x * 4.3));
  float vein = (1.0 - smoothstep(0.002, 0.016, rib)) * (1.0 - smoothstep(0.33, 0.76, x));
  float lip = (1.0 - smoothstep(0.014, 0.047, -d)) * smoothstep(0.48, 0.84, x);
  float timeHere = p_clock - p_sweep * indexInFan / max(1.0, p_petals - 1.0);
  float light = 1.0 - smoothstep(0.012, 0.091, abs(timeHere - 0.055 - 0.097 * x));
  petal = mix(petal, c2, clamp(0.55 * vein + 0.63 * lip + p_shine * light, 0.0, 1.0));
  return vec4(inked(petal, d * 1.9), fillw(d, 0.26));
}`,
});

export const pollenHeart = defineShape({
  name: 'pollen-heart',
  about: 'A domed flower centre circled by bead-like anthers.',
  params: { beads: 9 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float sector = 6.2831853 / p_beads;
  float a = mod(atan(uv.y, uv.x + 0.00001) + 0.5 * sector, sector) - 0.5 * sector;
  float bead = length(vec2(r * cos(a) - 0.73, r * sin(a))) - 0.144;
  float d = min(r - 0.56, bead);
  vec3 dome = mix(c0, c1, smoothstep(0.18, 0.56, r));
  dome = mix(dome, c2, 1.0 - smoothstep(0.14, 0.21, length(uv - vec2(-0.14, 0.15))));
  return vec4(inked(mix(dome, c2, step(0.575, r)), d), fillw(d, 0.4));
}`,
});
