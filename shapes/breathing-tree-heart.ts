import { defineShape } from '../core/define.ts';

export const heartwood = defineShape({
  name: 'heartwood',
  about: 'Forked boughs under a scalloped crown or a torso with a collarbone, lit from within.',
  params: { spread: 1, trunk: 1, chest: 0, breath: 0.5, shade: 0.4 },
  glsl: `
float limb(vec2 q, vec2 a, vec2 b, float base, float tip) {
  vec2 axis = b - a;
  float t = clamp(dot(q - a, axis) / dot(axis, axis), 0.0, 1.0);
  return length(q - a - axis*t) - mix(base, tip, t);
}
float tuft(vec2 q, float r) {
  float t = atan(q.y, q.x + 0.0001);
  return length(q) - r * (1.0 + 0.083*cos(t*7.0 + 0.5) + 0.046*sin(t*11.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x /= p_spread;
  float d;
  float highlight;
  float light = p_breath;
  if (p_chest < 0.5) {
    vec2 v = vec2(abs(q.x), q.y + 0.034*sin(q.x*6.0));
    float crown = min(tuft(q - vec2(-0.05,0.61),0.292),
                      tuft(v - vec2(0.345,0.48),0.285));
    crown = min(crown, tuft(v - vec2(0.595,0.29),0.21));
    v.x += 0.026*sin(v.y*10.0);
    float width = (0.155 + 0.074*exp(-23.0*q.y*q.y) + 0.17*smoothstep(0.41,0.76,-q.y))*p_trunk;
    float bark = max(abs(q.x + 0.024*sin(q.y*9.0))-width,abs(q.y+0.125)-0.59);
    bark = max(bark, q.y - 0.39 + 0.053*cos(19.0*q.x));
    bark = min(bark,limb(v,vec2(0.06,-0.48),vec2(0.55,-0.74),0.139,0.009));
    bark = min(bark,limb(v,vec2(0.055,-0.51),vec2(0.22,-0.84),0.104,0.008));
    bark = min(bark,limb(v,vec2(0.05,0.006),vec2(0.56,0.25),0.113,0.03));
    bark = min(bark,limb(v,vec2(0.24,0.12),vec2(0.32,0.46),0.076,0.018));
    bark = min(bark,limb(v,vec2(0.02,0.14),vec2(0.17,0.58),0.084,0.01));
    d = min(crown,bark);
    float grain = sin(89.0*(v.x-width*0.78)+sin(13.0*q.y));
    float leaves = 0.47 + 0.21*sin(q.y*17.0+sin(q.x*26.0))+0.18*sin(q.x*24.0+q.y*12.0);
    highlight = mix(leaves,0.10+0.09*grain+0.25*smoothstep(-0.034,0.0,bark),fillw(bark,0.14));
  } else {
    vec2 v = vec2(abs(q.x)/(1.0+0.042*light),q.y);
    float shoulder = 0.425 + 0.23*(1.0-smoothstep(0.13,0.55,v.x)) - 0.23*smoothstep(0.47,0.79,v.x);
    float side = 0.53*p_trunk + 0.21*smoothstep(-0.62,0.3,v.y);
    vec2 edge = vec2(v.x-side,v.y-shoulder);
    d = min(max(edge.x,edge.y),-0.085)+length(max(edge+0.085,vec2(0.0)));
    d = max(d,-v.y-0.71+0.23*v.x*v.x);
    d = max(d,0.285-length(v-vec2(0.0,0.695)));
    float collar = limb(v,vec2(0.06,0.239),vec2(0.46,0.34),0.018,0.007);
    float arm = limb(v,vec2(0.52,0.11),vec2(0.48,-0.64),0.018,0.038);
    highlight = 0.15 + 0.58*fillw(collar,0.1) + 0.28*fillw(arm,0.1) + 0.32*exp(-abs(d)*18.0);
  }
  float r = length(uv * vec2(1.0,0.68));
  vec3 base = mix(c0*p_shade, c1, smoothstep(0.19,0.73,highlight));
  vec3 rgb = mix(base,c2,(0.39+0.56*light)*exp(-r*r/(0.052+0.095*light)));
  return vec4(inked(rgb, d*3.0),fillw(d,0.22));
}`,
});

export const warmKernel = defineShape({
  name: 'warm-kernel',
  about: 'Concentric eddies of light encircle a bright seed with pointed ends.',
  params: { breath: 0.5, taper: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x, uv.y*0.75);
  float r = length(v) + p_taper*(sqrt(v.x*v.x*v.y*v.y+0.001)-0.0316)*2.5;
  float d = r - (0.32 + p_breath*0.27);
  float lip = abs(d-0.115) - 0.028;
  float dist = min(d,lip);
  vec3 rgb = mix(c0,c1, smoothstep(-0.24,0.015,d));
  rgb = mix(rgb,c2,smoothstep(0.02,0.085,d));
  return vec4(inked(rgb,dist*4.0),fillw(dist,0.34));
}`,
});

export const treeRadiance = defineShape({
  name: 'tree-radiance',
  about: 'Soft amber radiance grading into an outer aureole.',
  params: { breath: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = 1.0-smoothstep(0.0,0.94,r);
  float d = r - 0.48;
  vec3 rgb = mix(c0,c1,smoothstep(0.08,0.65,r));
  float band = (PIXEL > 0.0 ? 0.82 : 0.3)*fillw(d,0.2);
  return vec4(rgb, mix(band,a*a*(0.4+0.6*p_breath), smoothstep(0.2,0.45,EDGE)));
}`,
});
