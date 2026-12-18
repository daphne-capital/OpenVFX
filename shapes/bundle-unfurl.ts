import { defineShape } from '../core/define.ts';

// Coordinates follow the two hems, so the print travels with the fabric as it flattens.
export const bundleWrap = defineShape({
  name: 'bundle-wrap',
  about: 'Gathered cloth with overlapping pleats, a diamond border and a turning hem.',
  params: { open: 0, curl: 0, bias: 0, weave: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float side = smoothstep(-0.22, 0.22, uv.x)*2.0-1.0;
  float x = abs(uv.x) / 0.90;
  float a = clamp(p_open + side * p_bias, 0.0, 1.0);
  float dome = sqrt(max(0.0, 1.0 - pow(min(x, 1.0), 4.0)));
  float wave = sin(7.4*x - 4.0*a + side*0.5);
  float tip = smoothstep(0.54, 1.0, x);
  float curl = p_curl * (0.36 * tip + 0.16 * wave * x);
  float shoulder = 0.58 - 0.25*smoothstep(0.0, 0.53, x) + 0.48*(dome-1.0);
  float top = mix(shoulder, -0.30 + 0.19*x + 0.07*wave, a) + curl;
  float bottom = mix(-0.14 - 0.57*dome, -0.59 + 0.22*x*x, a) + curl * 0.76;
  float edge = x - 1.0 + 0.045*a*smoothstep(0.04,0.24,abs(uv.y-top));
  float d = max(edge, max(uv.y-top, bottom-uv.y));
  float h = clamp((uv.y-bottom) / max(0.08, top-bottom), 0.0, 1.0);
  float pleat = (uv.x + 0.14*(1.0-h)) / (1.14-0.69*h*(1.0-a));
  float fold = sin(pleat*10.0 + 0.6*sin(h*3.0));
  float overlap = uv.x - 0.84*(h-0.83)*(1.0-a);
  float shade = 0.26 + 0.34*smoothstep(-0.5,0.9,fold) + 0.21*h;
  shade += 0.13 * smoothstep(0.0, 0.025, overlap) - 0.16*tip;
  vec3 cloth = mix(c1, c0, clamp(shade,0.0,1.0));
  cloth = mix(cloth,c1,0.72*fillw(abs(overlap)-0.021,0.04)*(1.0-a));
  float hem = (uv.y - bottom) / (1.0 - 0.50*a);
  float band = fillw(abs(hem - 0.146) - 0.089, 0.12);
  float tile = abs(fract(uv.x*p_weave + 0.5)-0.5);
  float diamond = fillw(tile/p_weave + abs(hem-0.146) - 0.052,0.05);
  cloth = mix(cloth, mix(c1,c2,diamond), band);
  cloth = mix(cloth,c2,0.85*fillw(abs(hem-0.048)-0.014,0.03));
  float turn = top-uv.y;
  cloth = mix(cloth,c1,fillw(turn - (0.025+0.13*tip)*a,0.06)*a);
  cloth = mix(cloth,c2,0.85*fillw(abs(turn-0.04)-0.018,0.04));
  return vec4(inked(cloth,d*1.5),fillw(d,0.28));
}`,
});

export const bundleJewel = defineShape({
  name: 'bundle-jewel',
  about: 'A cushion-cut stone with a flat crown and alternating triangular facets.',
  params: { glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float d = max(y-0.66, max(0.77*x+0.62*y-0.75, 0.79*x-0.62*y-0.55));
  float waist = 0.18;
  float edge = abs(y-waist);
  float facet = x-0.43+0.43*edge;
  vec3 stone = mix(c0,c1,smoothstep(-0.02,0.02,facet));
  stone = mix(stone,c2,0.62*fillw(x-0.45*edge,0.2));
  if (y > waist) stone = mix(c0,c2,0.40+0.46*step(0.0,facet));
  stone *= 0.82 + 0.18 * step(0.0,-uv.x);
  stone = mix(stone,c2,fillw(abs(y-waist)-0.025,0.06));
  stone = mix(stone,c2,0.8*fillw(abs(uv.x-0.4*y-p_glint)-0.065,0.1));
  return vec4(inked(stone,d),fillw(d,0.32));
}`,
});
