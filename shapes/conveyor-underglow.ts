import { defineShape } from '../core/define.ts';

export const conveyor = defineShape({
  name: 'conveyor',
  about: 'A return belt over driven rollers, with a bank of failing lamps and their scalloped downlight.',
  params: { layer: 0, banks: 5, travel: 4, drop: 0.43, flicker: 0.75, phase: 0, thickness: 0.13, flat: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = p_thickness;
    float h = 0.91-r;
    vec2 q = uv - vec2(0.0, r+0.055);
    float travel = U*p_travel+p_phase;
    if (p_layer < 0.5) {
      // Distance from the straight axle line, capped with the two end drums.
      float edge = length(vec2(max(abs(q.x)-h,0.0),q.y))-r;
      float pitch = h*0.5;
      float dx = mod(q.x+pitch*0.5,pitch)-pitch*0.5;
      vec2 wheel = vec2(dx,q.y)/r;
      float d = length(wheel);
      float angle = 6.2831853*travel/4.0;
      float spoke = abs(dot(wheel,vec2(cos(angle),-sin(angle))));
      vec3 metal = mix(c0,c1,0.24)*0.32;
      vec3 rim = mix(c0,c1,0.45+0.38*wheel.y);
      vec3 drum = mix(rim,c0*0.38,fillw(d-0.52,0.1));
      drum = mix(drum,c2,fillw(spoke-0.10,0.1)*fillw(d-0.47,0.1));
      drum = mix(drum,c1,fillw(d-0.21,0.1));
      vec3 body = mix(metal,drum,fillw(d-0.65,0.1));
      float link = abs(fract((q.x-0.55*q.y)*7.0-sign(q.y)*travel)-0.5);
      float tooth = fillw(link-0.32,0.12);
      vec3 tread = mix(c0*0.4,mix(c1,c2,0.4),tooth);
      body = mix(body,tread,fillw(r*0.67-abs(q.y),0.06));
      float cleat = max((link-0.32)/7.0,abs(q.y-r*1.09)-0.235*r);
      cleat = max(cleat,abs(q.x)-h-0.03);
      vec3 surface = mix(inked(body,edge*6.0),mix(c1,c2,0.65),fillw(cleat,0.045));
      return vec4(surface,fillw(min(edge,cleat),0.065));
    }
    float w = 1.60/p_banks;
    float cell = (uv.x+0.8)/w;
    float i = clamp(floor(cell),0.0,p_banks-1.0);
    float x = (cell-i-0.5)*2.0;
    float a = 6.2831853*(U+p_phase+i*0.213);
    float sag = smoothstep(0.24,0.96,sin(2.0*a+0.65*sin(3.0*a+i)));
    float cut = smoothstep(0.68,0.98,cos(5.0*a+i));
    float power = (1.0-p_flicker*max(sag,cut*0.72))*p_power;
    float y = 0.012-uv.y;
    if (p_layer < 1.5) {
      float depth = y/p_drop;
      float footprint = length(vec2(x*0.88,(depth-0.82)*(5.0+2.6*p_drop/w)));
      float cone = max(max(abs(x)-0.66-0.37*depth,-depth),depth-0.83);
      float light = max(0.0,1.0-depth)*power;
      float spill = halo(max(cone,0.0),0.34)*light;
      float pool = halo(footprint,1.14)*power;
      float opacity = max(spill,pool)*smoothstep(-0.08,0.02,depth);
      vec3 rgb = mix(c0,c1,smoothstep(0.1,0.85,depth));
      if (p_flat > 0.5) {
        float band = max(cone,depth-(0.19+0.52*sqrt(power)-0.13*abs(x))*p_power);
        opacity = max(fillw(band,0.1),fillw(footprint-0.88*power,0.1));
        rgb = mix(c1,c0,step(depth,0.32*power));
      }
      return vec4(rgb,opacity);
    }
    float led = length(vec2(max(abs(x)-0.68,0.0)*w*0.5,y))-0.034*(0.48+0.52*power);
    vec3 tube = mix(c1*0.42,c0,power);
    tube = mix(tube,c2,fillw(led+0.018,0.04)*power);
    float aura = halo(max(led,0.0),0.095)*power;
    return vec4(tube,max(fillw(led,0.06),aura*(1.0-p_flat)*0.65));
  }`,
});
