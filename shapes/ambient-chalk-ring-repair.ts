import { defineShape } from '../core/define.ts';

// Both banks of the scuff use the same polar coordinate, measured from the near edge.
export const mendingChalk = defineShape({
  name: 'mending-chalk',
  about: 'A dry double drag of chalk with ragged ends that close over a worn patch.',
  params: { width: 0.15, grain: 1, gap: 0, seed: 1, fresh: 0, reach: 0.5, wear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.32;
  vec2 paper = q + vec2(p_seed, 0.7 * p_seed);
  float tooth = vnoise(paper * 36.0);
  float grit = hash21(floor(paper * 92.0));
  float drift = vnoise(paper * 4.0) - 0.5;
  float radial = length(q) - 1.0 + 0.048 * drift + 0.014 * sin(9.0*q.x + 5.0*q.y + p_seed);
  float a = abs(atan(q.x, -q.y + 0.00001));
  float rough = p_grain * (0.063 * (tooth - 0.5) + 0.043 * (grit - 0.5));
  float edge = p_gap - a + rough;
  float h = 0.5 * p_width * (1.0 + 0.34 * drift);
  float body = abs(radial) - h + rough;
  float drag = abs(radial + 1.48*h + 0.014*drift) - 0.19*h + 0.6*rough;
  float d = max(min(body, drag), edge);
  float porous = 0.53 * tooth + 0.47 * grit;
  float fade = p_wear - (0.62 * porous + 0.38 * (0.5 + drift));
  d = max(d, 0.24 * fade);
  float side = smoothstep(-0.2, 0.75, radial / h + rough / h);
  vec3 chalk = mix(c0, c1, 0.83 * side);
  float grainLight = smoothstep(0.35, 0.88, porous - 0.24*radial/h);
  chalk = mix(chalk, c2, 0.78 * grainLight);
  float seam = p_fresh * (1.0 - smoothstep(p_reach, p_reach+0.08, a));
  chalk = mix(chalk, c2, seam * (0.25 + 0.75 * (1.0-smoothstep(0.0, 0.15, a-p_gap))));
  return vec4(inked(chalk, d * 4.6), fillw(d / 1.32, 0.14));
}`,
});

export const chalkTread = defineShape({
  name: 'chalk-tread',
  about: 'The powdered impression of a split heel and ridged forefoot, lifting from heel to toe.',
  params: { seed: 1, lift: 0, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float grit = hash21(floor((q + p_seed) * 48.0));
  float fleck = vnoise((q + p_seed) * 18.0);
  float rough = p_grain * (0.05*(grit-0.5) + 0.076*(fleck-0.5));
  float x = q.x * 0.81 - 0.065*q.y;
  float toe = length(vec2(x*1.12, max(abs(q.y-0.4)-0.135,0.0))) - 0.36;
  float heel = length(vec2((x+0.04)*0.88, max(abs(q.y+0.55)-0.065,0.0))) - 0.254;
  float sole = min(toe, heel);
  float strip = abs(fract((q.y - 0.42 * abs(x)) * 4.5 + 0.2) - 0.5) - 0.34;
  float tread = min(0.22 * strip, -sole - 0.075);
  float d = max(sole, tread) + rough * 0.35;
  d = max(d, p_lift - q.y + rough * 5.0);
  vec3 pigment = mix(c0, c1, smoothstep(0.28,0.82,0.5*grit+0.5*fleck));
  return vec4(inked(mix(pigment,c2,1.0-smoothstep(0.0,0.065,-sole)),d*3.5),fillw(d,0.12));
}`,
});
