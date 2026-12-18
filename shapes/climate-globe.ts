import { defineShape } from '../core/index.ts';

// Orthographic projection keeps the continents foreshortened at the limb.
export const climateWorld = defineShape({
  name: 'climate-world',
  about: 'A tilted ocean world with scalloped coasts and a seasonally advancing ice line.',
  params: { turn: 0, ice: 0.2, season: 0, tilt: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = rot2(p_tilt) * uv / 0.92;
    float r = length(q);
    float z = sqrt(max(0.0, 1.0 - dot(q,q)));
    float angle = p_turn + 6.2831853*PLAY;
    vec3 n = vec3(q.x*cos(angle) + z*sin(angle), q.y, z*cos(angle) - q.x*sin(angle));
    vec2 m = vec2(n.x + 0.62*n.z, n.y + 0.32*n.z);
    float coast = sin(5.6*n.x + 2.3*n.z + sin(5.0*n.y)) + 0.84*cos(6.4*n.y - 3.8*n.z + n.x);
    coast += 0.63*sin(9.0*n.z + 4.5*n.y - 3.1*n.x) + 0.78*(vnoise(m*12.0+8.0)-0.5);
    float land = smoothstep(0.13, 0.22, coast);
    float cap = abs(q.y + p_season) - (1.0 - p_ice) + 0.042*sin(15.0*m.x+3.0*m.y) + 0.022*cos(31.0*m.y);
    float frost = smoothstep(-0.012, 0.012, cap);
    float sunward = clamp(0.44 + 0.48*z - 0.39*uv.x + 0.38*uv.y, 0.0, 1.0);
    vec3 sea = mix(c1, c0, 0.08 + 0.26*sunward);
    vec3 terrain = mix(c1, c0, 0.77 + 0.23*sunward);
    vec3 globe = mix(mix(sea, terrain, land), c2, frost);
    globe *= 0.58 + 0.42*sunward;
    globe = mix(globe, c2, smoothstep(0.91, 0.985, r)*0.72);
    float d = length(uv)-0.92;
    return vec4(inked(globe, d), fillw(d, 0.19));
  }`,
});

export const climateSun = defineShape({
  name: 'climate-sun',
  about: 'Sun with detached, round-ended spokes and a slim crescent of shade.',
  params: { angle: 0, rays: 9, reach: 0.89, radius: 0.59 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 local = (uv*1.67 - vec2(-0.75,0.75))/p_radius;
    float r = length(local);
    float sector = 6.2831853/p_rays;
    float a = mod(atan(local.y, local.x+0.00001)+p_angle+sector*0.5,sector)-sector*0.5;
    vec2 v = r*vec2(cos(a),sin(a));
    v.x -= clamp(v.x,0.635,p_reach);
    float ray = length(v)-0.064;
    float disk = r-0.495;
    float d = min(ray,disk);
    vec3 color = mix(c0, c1, 0.6*fillw(length(local-vec2(-0.09,0.11))-0.386,0.26));
    return vec4(inked(color,d), fillw(d*p_radius/1.67,0.035));
  }`,
});

export const climateBank = defineShape({
  name: 'climate-bank',
  about: 'A bank of three rolling cloud lobes with a level base and a shaded underside.',
  params: { billow: 0.44, breadth: 0.7, front: 0.2 },
  glsl: `vec4 shape(vec2 point) {
    vec2 uv = (point*1.2-vec2(p_front,0.14))/p_breadth;
    float l = length(uv-vec2(-0.56,-0.065))-0.323;
    float m = length(uv-vec2(-0.115,0.045))-p_billow;
    float r = length(uv-vec2(0.445,-0.005))-0.415;
    float base = length(vec2(max(abs(uv.x)-0.55,0.0),uv.y+0.135))-0.262;
    float d = min(min(l,m),min(r,base));
    float shade = smoothstep(-0.26,-0.18,uv.y-0.045*sin(8.0*uv.x));
    vec3 body = mix(c1,c0,0.18+0.82*shade);
    body = mix(body,c2,smoothstep(-0.085,-0.055,d));
    return vec4(inked(body,d),fillw(d,0.22));
  }`,
});
