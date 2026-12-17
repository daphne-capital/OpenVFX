import { defineShape } from '../core/define.ts';

// Three pairs of parallel planes, with a small bevel where the planes intersect.
const facets = `
float resinEdge(vec2 q) {
  vec3 d = vec3(abs(q.x) - 0.82, (abs(q.y + 0.307*q.x) - 0.762)*0.956,
                (abs(q.y - 0.524*q.x) - 0.92)*0.886);
  float corner = max(d.x + d.y, max(d.x + d.z, d.y + d.z));
  return max(max(d.x, max(d.y, d.z)), 0.62*(corner + 0.043));
}`;

export const castResin = defineShape({
  name: 'cast-resin',
  about: 'Polished resin with marbled suspension, milled bevels and trapped bubbles.',
  params: { charge: 1, haze: 0.6, grain: 4, polish: 0.04, bubbles: 5 },
  glsl: `${facets}
vec4 shape(vec2 uv) {
  float d = resinEdge(uv);
  vec2 q = uv - vec2(0.19, 0.18);
  float seam = q.y + min(0.307*q.x, -0.524*q.x);
  float lid = smoothstep(-0.012, 0.012, seam);
  float side = smoothstep(-0.01, 0.01, q.x)*(1.0-lid);
  float ridge = min(abs(seam), length(vec2(q.x, max(q.y, 0.0))));
  vec2 st = uv * vec2(0.86, 1.28) * p_grain + PLAY*11.0;
  st.y += 0.58*sin(3.8*uv.x + 3.0*PLAY) + 0.35*side - 0.32*lid;
  float milk = fbm(st + 1.4*vnoise(st*0.7));
  float fog = smoothstep(0.32, 0.69, milk);
  float vein = 1.0 - smoothstep(0.015, 0.115, abs(milk - 0.56));
  float lit = 0.24 + 0.22*uv.y + 0.47*lid - 0.2*side + 0.23*p_charge;
  vec3 base = mix(c1, c0, clamp(lit, 0.0, 1.0));
  base = mix(base, c2, (0.16 + 0.72*fog)*p_haze*(1.0-0.55*lid));
  base = mix(base, c0, vein*p_haze*0.28);
  base *= (0.42 + 0.48*p_charge + 0.16*lid - 0.13*side + 0.16*fog);
  float gleam = stroke(uv.x - 0.73*uv.y + 0.55, p_polish*2.4);
  base = mix(base, c2, lid*gleam*(0.13+0.26*p_charge));
  float lip = stroke(d + p_polish, p_polish*1.15);
  float facet = stroke(ridge, p_polish*0.85);
  float shine = 0.32 + 0.23*sin(7.0*uv.x - 4.5*uv.y) + 0.36*p_charge;
  base = mix(base, c0, lip*0.8);
  base = mix(base, c2, max(lip, facet)*shine);
  for (int i = 0; i < 8; i++) {
    if (float(i) < p_bubbles) {
      vec2 h = vec2(float(i)*2.3, PLAY*8.0);
      vec2 center = vec2(hash21(h), hash21(h+3.1))*vec2(1.3,0.8) - vec2(0.65,0.47);
      float radius = 0.018 + hash21(h+7.0)*0.044;
      vec2 v = uv-center;
      float disk = fillw(length(v)-radius, 0.06);
      float glint = fillw(length(v+vec2(0.26,-0.34)*radius)-radius*0.46,0.035);
      base = mix(base, c1*0.45, disk*0.75);
      base = mix(base, c2, glint*(0.52+0.46*p_charge));
    }
  }
  return vec4(inked(base, d*1.5), fillw(d, 0.24));
}`,
});

export const resinHeart = defineShape({
  name: 'resin-heart',
  about: 'A knot of light diffused through curved strata of milky resin.',
  params: { power: 1, radius: 0.54, grain: 4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.065, 0.065);
  vec2 st = q*p_grain + PLAY*11.0;
  float curl = fbm(st + vec2(0.0, 0.65*sin(4.8*q.x + PLAY*5.0)));
  float r = length(q*vec2(0.91,1.15)) / (p_radius*(0.25 + 0.75*p_power));
  float density = max(0.0, 1.0 - r + (curl-0.5)*0.82);
  vec3 col = mix(c1, c0, smoothstep(0.05, 0.56, density));
  col = mix(col, c2, 0.82*smoothstep(0.56,1.08,density));
  float a = smoothstep(0.0, 0.77, density)*p_power;
  if (EDGE <= 0.2) a = fillw(0.28 - density*p_power, 0.35);
  return vec4(col, a);
}`,
});

export const resinSpill = defineShape({
  name: 'resin-spill',
  about: 'Coloured light escaping through the six outer edges of the casting.',
  params: { power: 1, spread: 0.5 },
  glsl: `${facets}
vec4 shape(vec2 uv) {
  float d = resinEdge(uv*1.65);
  float w = p_spread*p_power;
  float t = max(0.0, d) / max(0.001, w);
  float a = pow(max(0.0, 1.0 - t), 2.6)*p_power*0.78;
  if (EDGE <= 0.2) a = fillw(d-0.23*w,0.1)*step(0.025,w);
  return vec4(mix(c0, c1, smoothstep(0.0,0.58,t)), a);
}`,
});
