import { defineShape } from '../core/define.ts';

// Inverse-map each half of the fan to its resting carving. All the grooves and
// chipped edges then follow the wrist, even while one side is still folded.
export const stonePinions = defineShape({
  name: 'gargoyle-pinions',
  about: 'Paired scalloped stone wings with raised finger bones and hooked wrists.',
  params: { left: 0, right: 0, rise: 1, vein: 1, weather: 0, mineral: 0 },
  glsl: `float rib(vec2 p, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  float open = mix(p_left,p_right,step(0.0,uv.x));
  float span = 0.54 + 0.46*open;
  float x = (abs(uv.x)-0.115)/span+0.115;
  float y = uv.y - (x-0.115)*(0.46*open*p_rise-0.36);
  vec2 p = vec2(x,y);
  float crown = min(0.57+0.49*(x-0.55), 0.68-1.78*(x-0.78));
  float top = min(crown,0.04+(x-0.115)*1.23);
  float toe = clamp((x-0.12)/0.27,0.0,3.0);
  float scallop = fract(toe);
  float base = -0.30+0.12*toe-0.10*max(toe-2.0,0.0)*2.0;
  float bottom = base + 0.58*scallop*(1.0-scallop);
  float d = max(max((0.115-x)*span,(x-0.93+0.10*(y+0.14))*span),max((y-top)*0.64,bottom-y));
  vec2 wrist = vec2(0.765,0.621);
  float hook = max(abs(x-0.75-0.36*(y-0.63))-0.050+0.29*(y-0.63),abs(y-0.67)-0.11);
  d = min(d,hook);
  float ribs = min(rib(p,wrist,vec2(0.39,-0.18)),rib(p,wrist,vec2(0.66,-0.06)));
  ribs = min(ribs,rib(p,wrist,vec2(0.12,-0.29)));
  float ridge = min(min((top-y)*0.68,(0.93-x-0.10*(y+0.14))),ribs);
  float field = vnoise(p*19.0+p_weather);
  float grain = hash21(floor(p*85.0)+p_weather);
  vec3 web = mix(c1,c0,0.16+0.36*scallop+0.13*field)*(0.48+0.24*step(0.5,scallop));
  vec3 bone = mix(c2,c0,0.32*step(0.012,ridge));
  vec3 col = mix(web,bone,fillw(ridge-0.026*p_vein,0.04));
  col = mix(col,c0,fillw(top-y-0.015,0.03));
  col *= 0.80+0.16*field+0.12*grain;
  col = mix(col,(col + col.gbr + col.brg)/3.0,p_mineral);
  return vec4(inked(col,d*2.4),fillw(d,0.24));
}`,
});

export const stoneWatcher = defineShape({
  name: 'gargoyle-watcher',
  about: 'Crouching carved guardian with swept horns, a broad muzzle and folded haunches.',
  params: { horns: 1, watch: 0, weather: 0, mineral: 0 },
  glsl: `float oval(vec2 p, vec2 r) { return (length(p/r)-1.0)*min(r.x,r.y); }
vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x),uv.y);
  float x = p.x;
  float y = p.y;
  float chest = max(max(x-0.49-0.27*y,y-0.23+0.38*x),-y-0.74);
  float knee = max(oval(p-vec2(0.439,-0.435),vec2(0.296,0.361)),x-0.762-0.19*y);
  float heel = max(abs(x-0.47)-0.14,abs(y+0.716)-0.085);
  knee = min(knee,heel);
  float arm = max(abs(x-0.35-0.19*y)-0.127,abs(y+0.30)-0.405);
  float paw = max(abs(x-0.245)-0.20,abs(y+0.743)-0.111+0.26*abs(x-0.245));
  float body = min(min(chest,knee),min(arm,paw));
  float h = y-0.046*p_watch;
  float face = max(max(x-0.36-0.18*h,h-0.535+0.27*x),-h-0.22+0.42*x);
  float hornY = (h-0.37)/p_horns;
  float horn = max(abs(x-0.316-0.83*hornY+0.72*hornY*hornY)-0.145+0.294*hornY,abs(hornY-0.19)-0.29);
  float ear = max(abs(h-0.02-0.49*x)-0.22+0.33*x,abs(x-0.45)-0.22);
  float snout = max(x-0.277+0.42*abs(h-0.015),abs(h-0.015)-0.152+0.17*x);
  float head = min(min(face,snout),min(ear,horn));
  float d = min(head,body);
  float lightSide = step(uv.x,0.0);
  vec3 shade = c1*0.45;
  vec3 stone = mix(c0,c2,0.23+0.23*lightSide);
  vec3 col = mix(shade,stone,0.35+0.24*lightSide);
  col = mix(col,stone*0.72,fillw(knee+0.04,0.18));
  col = mix(col,shade,fillw(arm-0.022,0.1));
  col = mix(col,stone*(0.62+0.35*step(x,0.34+0.19*y)),fillw(arm,0.12));
  col = mix(col,stone,fillw(paw,0.1));
  float claws = abs(fract((x+0.01)*8.0)-0.5);
  col = mix(col,shade,fillw(max(max(paw,y+0.72),0.408-claws),0.04));
  col = mix(col,shade,fillw(head-0.035,0.14));
  vec3 mask = mix(stone,c0,0.18)*mix(0.62,1.0,step(x+0.38*h,0.385));
  mask = mix(mask,mix(c2,c1,step(0.295+0.56*hornY,x)*0.74),fillw(horn,0.1));
  mask = mix(mask,shade,fillw(ear+0.045,0.07));
  float eyeLine = h-0.145-0.345*x;
  float hollow = max(abs(eyeLine)-0.092+0.16*abs(x-0.196),abs(x-0.196)-0.152);
  mask = mix(mask,shade*0.32,fillw(hollow,0.1));
  mask = mix(mask,c2*(1.0+0.4*p_watch),fillw(hollow+0.032,0.05));
  mask = mix(mask,stone*1.12,fillw(snout,0.12));
  float nostril = oval(vec2(x-0.137,h-0.064),vec2(0.046,0.035));
  float mouth = max(abs(h+0.048+0.12*x)-0.043,x-0.238);
  mask = mix(mask,shade*0.26,fillw(min(mouth,nostril),0.055));
  float fang = max(abs(x-0.16)-0.03-0.32*(h+0.046),abs(h+0.057)-0.06);
  mask = mix(mask,c2,fillw(fang,0.045));
  col = mix(col,mask,fillw(head,0.2));
  col *= 0.80+0.20*vnoise(uv*16.0+p_weather)+0.12*hash21(floor(uv*56.0)+p_weather);
  col = mix(col,(col + col.gbr + col.brg)/3.0,p_mineral);
  return vec4(inked(col,d*1.6),fillw(d,0.22));
}`,
});

export const stoneCorbel = defineShape({
  name: 'gargoyle-corbel', about: 'A chamfered stone shelf with a projecting cap and fluted supports.',
  params: { mineral: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float slab = max(x-0.91+0.08*abs(y-0.52),abs(y-0.52)-0.33);
  float foot = max(x-0.68-0.24*y,abs(y+0.22)-0.62);
  float d = min(slab,foot);
  vec3 col = mix(c1,c0,0.34*step(0.36,fract(x*6.0)))*0.62;
  col = mix(col,c2*0.66,step(0.04,y));
  col = mix(col,c1*0.60,step(0.19,y));
  col = mix(col,c0,step(0.35,y));
  col = mix(col,c2,step(0.66,y));
  col = mix(col,(col + col.gbr + col.brg)/3.0,p_mineral);
  return vec4(inked(col,d),fillw(d,0.25));
}`,
});
