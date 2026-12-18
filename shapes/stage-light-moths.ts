import { defineShape } from '../core/define.ts';

export const theatreCan = defineShape({
  name: 'theatre-can',
  about: 'Suspended vented lantern, pivot bolts, shutter leaves and a recessed lens.',
  params: { lamp: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    float bow = max(abs(max(q.x, q.y - 0.23) - 0.53) - 0.044, 0.24 - q.y);
    float hook = max(q.x - 0.08, abs(q.y - 0.83) - 0.105);
    float barrel = max(q.x - 0.44 + 0.11*q.y, abs(q.y - 0.27) - 0.31);
    float pivot = length(q-vec2(0.50, 0.28)) - 0.104;
    float hood = max(q.x + 0.34*q.y - 0.62, abs(q.y - 0.28) - 0.104);
    float side = max(abs(q.x + 0.37*q.y - 0.61) - 0.121, abs(q.y) + 0.24*q.x - 0.39);
    float bezel = length(q*vec2(1.0, 1.52)) - 0.548;
    float d = min(min(bow,hook),min(min(barrel,pivot),min(hood,min(side,bezel))));
    float vents = max(q.x-0.275, abs(fract(q.y*11.0) - 0.5) - 0.22);
    vec3 shell = mix(c1*0.29,c1*0.85,0.35+0.55*q.x);
    shell = mix(shell,c0,0.72*fillw(bow,0.12));
    shell = mix(shell,c0*0.75,fillw(max(vents,0.395-q.y),0.08));
    shell = mix(shell,c1*0.32,fillw(min(side,hood),0.24));
    shell = mix(shell,c0,fillw(min(abs(side+0.035)-0.014,pivot+0.04),0.055));
    shell = mix(shell,c1*0.22,fillw(bezel,0.48));
    shell = mix(shell,c0,stroke(bezel+0.049,0.029));
    float r = length(q*vec2(1.0,1.52))/0.43;
    vec3 glass = mix(c2,c0,smoothstep(0.35,1.02,r));
    glass *= 1.0 - 0.18*fillw(abs(fract(r*4.0)-0.5)-0.12,0.09);
    shell = mix(shell,mix(c1*0.17,glass,p_lamp),fillw((r-1.0)*0.43,0.3));
    return vec4(inked(shell,d*1.8),fillw(d,0.22));
  }`,
});

export const footlightShaft = defineShape({
  name: 'footlight-shaft',
  about: 'Fan of light in stage haze, splitting into three shafts in flat art.',
  params: { width: 0.55, tilt: 0.12, mouth: 0.22, lamp: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float h = -uv.y;
    float w = mix(p_mouth,p_width,clamp(h,0.0,1.0));
    float x = (uv.x - p_tilt*h)/w;
    float edge = abs(x);
    float end = h + 0.115*x*x;
    float d = max(max((edge-1.0)*w,-h),end-0.94);
    float stripe = abs(x+0.18);
    vec3 hue = mix(c0,c1,smoothstep(0.12,1.0,edge+0.28*h));
    hue = mix(hue,c2,0.73*(1.0-smoothstep(0.06,0.48,stripe)));
    if (EDGE < 0.2) {
      float fins = min(abs(x-0.77)-0.084,abs(x+0.77)-0.084);
      float spread = min(abs(x)-0.49,fins);
      float cut = max(max(spread*w,-h),end-(0.86-0.15*smoothstep(0.5,0.68,edge))*p_lamp);
      return vec4(mix(hue,c1,0.35),fillw(cut,0.14));
    }
    float fade = (1.0-smoothstep(0.04,0.96,end))*(1.0-smoothstep(0.62,1.0,edge));
    return vec4(hue,p_lamp*fillw(d,0.22)*fade*(0.67+0.19*cos(10.0*x)));
  }`,
});

export const velvetMoth = defineShape({
  name: 'velvet-moth',
  about: 'Swept forewings with paired eyespots, rounded hindwings and a pair of feelers.',
  params: { wing: 1, lit: 0, lamp: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x),uv.y);
    vec2 a = vec2(q.x/p_wing,q.y);
    float front = max(max(a.x-0.76-0.26*a.y,a.y-0.14-0.73*a.x),max(-a.y-0.21+0.35*a.x,a.x+0.5*a.y-1.16));
    float hind = length((a-vec2(0.36,-0.185))*vec2(1.04,0.92))-0.34;
    float body = length(q*vec2(1.0,0.28))-0.14;
    float antenna = max(abs(q.x-0.60*q.y+0.18)-0.034,abs(q.y-0.51)-0.22);
    float d = min(min(front,hind)*p_wing,min(body,antenna));
    vec3 dust = mix(c0,c2,0.8*p_lit);
    vec3 wings = mix(dust*0.68,dust,fillw(front,0.25));
    wings = mix(wings,c1*0.43,fillw(abs(a.x+0.24*a.y-0.69)-0.066,0.12));
    wings = mix(wings,c2,fillw(length(a-vec2(0.49,0.27))-0.096,0.13));
    wings = mix(wings,c1*0.28,fillw(min(body,antenna),0.125));
    return vec4(inked(wings*(0.39+0.61*p_lamp),d),fillw(d,0.25));
  }`,
});
