import { defineShape } from '../core/define.ts';

/** A shared mat connects the generations; its frilled growing edge passes each bud first. */
export const livingCrust = defineShape({
  name: 'coral-bud-crust',
  about: 'Scalloped reef tissue with shallow pits and a fresh rim.',
  params: { phase: 0, lobes: 12 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + p_phase;
  float rim = 0.85 + 0.052*cos(a*p_lobes) + 0.022*sin(5.0*a) + 0.018*sin(19.0*a);
  float d = r - rim;
  vec2 grid = uv*10.0 + vec2(p_phase, 0.0);
  grid.x += 0.5*mod(floor(grid.y), 2.0);
  float spot = length(fract(grid)-0.5) - 0.11 - 0.1*hash21(floor(grid));
  float pits = fillw(spot*0.1, 0.04);
  float ribs = 0.5 + 0.5*cos(a*p_lobes*2.0 + r*4.0);
  vec3 tissue = mix(c0,c1,0.12 + 0.21*ribs + 0.24*pits);
  tissue *= 0.34 + 0.24*r + 0.12*uv.y;
  tissue = mix(tissue,c2,0.55*smoothstep(-0.055,-0.014,d));
  return vec4(inked(tissue,d*2.5),fillw(d,0.16));
}`,
});

/** Fold the polar angle to one tentacle, bending it progressively from root to tip. */
export const buddingCup = defineShape({
  name: 'coral-bud-cup',
  about: 'A corrugated cup opening into a wreath of flexible tentacles with swollen tips.',
  params: {
    unfurl: 1, arms: 8, reach: 0.82, curl: 0, aperture: 0.14,
    count: 1, orbit: 0, stagger: 0, scale: 1, sway: 1, closing: 1, phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Each wedge owns a cup, so even a dense ring takes just one draw.
  float f = p_unfurl;
  float twistAmount = p_curl;
  vec2 local = uv;
  if (p_count > 1.0) {
    float stepAngle = 6.2831853/p_count;
    float index = mod(floor((atan(uv.y,uv.x + 0.00001)-p_phase)/stepAngle + 0.5), p_count);
    float age = T - p_stagger*index/p_count;
    float angle = index*stepAngle + p_phase;
    vec2 axis = vec2(cos(angle),sin(angle));
    float variation = hash21(vec2(index,SEED));
    float orbit = p_orbit*(0.97 + 0.055*variation)*(0.87 + 0.13*smoothstep(0.0,0.42,age));
    float scale = p_scale*(0.91 + 0.12*variation)*smoothstep(0.0,0.36,age);
    local = (vec2(dot(uv,axis),dot(uv,vec2(-axis.y,axis.x))) - vec2(orbit,0.0))/max(scale,0.0001);
    f = smoothstep(0.16,0.58,age)*p_closing;
    twistAmount = 0.25*(1.0-f) + p_sway*0.12*sin(5.0*age + variation*6.28);
  }
  float r = length(local);
  float a = atan(local.y, local.x + 0.00001);
  float span = 6.2831853/p_arms;
  float twist = twistAmount*smoothstep(0.30,0.87,r);
  float ray = floor((a-twist)/span + 0.5);
  float bend = a-twist-ray*span;
  vec2 q = vec2(cos(bend),sin(bend))*r;
  float tip = mix(0.35,p_reach - 0.032 + 0.045*cos(ray*span*3.0 + SEED*6.28),f);
  float shaft = length(q-vec2(clamp(q.x,0.26,tip),0.0)) - mix(0.142,0.081,smoothstep(0.32,tip+0.01,r));
  float knob = length(q-vec2(tip,0.0)) - 0.123;
  float ridge = 0.5 + 0.5*cos(a*p_arms*2.0);
  float cup = r - (0.505 - 0.065*f + 0.023*ridge);
  float d = min(cup,min(shaft,knob));
  vec3 col = mix(c1,c0,0.25+0.58*ridge);
  col *= 0.75 + 0.24*local.y + 0.18*cos(16.0*r);
  vec3 arm = mix(c0,c2,0.18 + 0.78*fillw(knob,0.09));
  col = mix(col,arm,fillw(min(shaft,knob),0.12));
  float mouth = r - (0.065 + f*p_aperture);
  col = mix(col,c2,fillw(mouth-0.076,0.12));
  col = mix(col,c1*0.34,fillw(mouth,0.12));
  col = mix(col,c0,fillw(length(local*vec2(1.0,2.3))-0.10*f,0.08));
  return vec4(inked(col,d*1.5),fillw(d,0.13));
}`,
});
