import { defineShape } from '../core/define.ts';

// A pair shares one quad, but the colour front reaches each seat at a different time.
export const spectator = defineShape({
  name: 'crowd-spectator',
  about: 'Spectators in striped shirts bow their heads and drop their fists as the cheering stops.',
  params: { grey: 0, slump: 0, reach: 1, pose: 0, hair: 0, band: 0.08, shade: 1, bob: 0,
    gap: 0, nextGrey: 0, nextSlump: 0, swing: 0 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(q-a-v*clamp(dot(q-a,v)/max(dot(v,v),0.0001),0.0,1.0));
}
vec4 fan(vec2 q, float slump, float grey, float pose, float hair, vec3 fabric, vec3 trimColor) {
  vec2 s = vec2(abs(q.x),q.y);
  float lift = (1.0-slump)*clamp(p_reach + sign(q.x)*pose,0.0,1.0);
  vec2 elbow = vec2(0.47+0.09*lift,-0.49+0.51*lift);
  vec2 fist = vec2(elbow.x-0.08+0.2*lift,mix(-0.68,0.64,lift));
  float sleeve = limb(s,vec2(0.26,-0.19),elbow)-0.114;
  float arm = limb(s,elbow,fist)-0.083;
  float hand = length(s-fist)-0.113;
  vec2 coat = vec2(s.x-0.24,abs(q.y+0.44)-0.25);
  float shirt = length(max(coat,0.0))+min(max(coat.x,coat.y),0.0)-0.16;
  float neck = limb(q,vec2(0.0,-0.13),vec2(0.0,0.13))-0.123;
  vec2 h = q-vec2(pose*0.16,0.308-0.146*slump);
  float skull = length(h*vec2(1.0,0.91))-0.263;
  float ear = length(vec2(abs(h.x)-0.252,h.y+0.022))-0.061;
  float head = min(skull,ear);
  float body = min(shirt,sleeve);
  float d = min(min(body,neck),min(head,min(arm,hand)));
  vec3 cloth = fabric*(0.86+0.14*smoothstep(-0.36,0.18,-q.x));
  float stripe = abs(q.y+0.415+0.47*(0.32-s.x));
  cloth = mix(cloth,trimColor,fillw(stripe-p_band,0.15));
  vec3 skin = mix(trimColor,fabric,0.22)*1.09;
  vec3 rgb = mix(skin*0.79,skin,fillw(hand,0.15));
  rgb = mix(rgb,cloth,fillw(body,0.32));
  rgb = mix(rgb,skin*0.76,fillw(neck,0.2));
  vec3 face = skin*(0.86+0.14*smoothstep(-0.25,0.22,-h.x));
  float fringe = h.y-0.124+0.047*sin(13.0*h.x+hair*6.28)+0.096*slump;
  face = mix(face,c1*0.48,smoothstep(-0.014,0.014,fringe));
  vec2 eye = vec2(abs(h.x)-0.101,h.y+0.024+0.082*slump);
  float lids = length(eye*vec2(1.0-0.46*slump,0.69+0.57*slump))-0.029;
  float mouth = length((h-vec2(0.0,-0.135-0.071*slump))*vec2(0.83,0.84+slump*1.8))-0.046;
  face = mix(face,c1*0.24,fillw(min(lids,mouth),0.066));
  rgb = mix(rgb,face,fillw(head,0.25));
  float value = 0.24*rgb.r + 0.61*rgb.g + 0.15*rgb.b;
  float trim = fillw(body,0.32)*fillw(stripe-p_band,0.15)*(1.0-fillw(head,0.25));
  float tone = mix(0.67,1.17,max(trim,fillw(head,0.25)));
  rgb = mix(rgb,vec3(value*tone),grey)*p_shade;
  rgb *= 1.0-0.47*smoothstep(-0.068,-0.014,d);
  return vec4(inked(rgb,d),fillw(d,0.29));
}
vec4 shape(vec2 uv) {
  vec2 q = uv*vec2(1.0+p_gap,1.0);
  vec4 a = fan(q+vec2(p_gap,-p_bob),p_slump,p_grey,p_pose,p_hair,c0,c2);
  if (p_gap < 0.01) return a;
  vec4 b = fan(q-vec2(p_gap,p_swing),p_nextSlump,p_nextGrey,-p_pose*0.73,1.0-p_hair,c2,c0);
  return vec4(mix(a.rgb,b.rgb,b.a),max(a.a,b.a));
}`,
});

export const cheer = defineShape({
  name: 'crowd-cheer',
  about: 'A fan of three short strokes above a cheering section.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(abs(uv.x),uv.y);
  vec2 a = v-vec2(0.39,0.03);
  vec2 dir = vec2(0.65,0.76);
  float d = min(length(a-dir*clamp(dot(a,dir),-0.25,0.34)),length(vec2(v.x,max(abs(v.y-0.43)-0.29,0.0))))-0.097;
  return vec4(inked(mix(c0,c1,step(0.16,v.x)),d),fillw(d,0.18));
}`,
});
