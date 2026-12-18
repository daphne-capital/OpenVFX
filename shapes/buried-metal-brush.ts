import { defineShape } from '../core/define.ts';

export const dugMedallion = defineShape({
  name: 'dug-medallion',
  about: 'Foreshortened metal disc with a milled rim, a stamped compass and a travelling reflection.',
  params: { shine: 0, stamp: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.31);
  float r = length(q);
  float d = min(r, length(q+vec2(0.0,0.085))) - 0.735;
  float a = atan(q.y, q.x + 0.0001);
  float lightSide = 0.5 + 0.5*cos(2.0*a + 1.2);
  float reflection = q.x - 0.42*q.y - p_shine;
  float sheen = 1.0-smoothstep(0.04, 0.20, abs(reflection));
  float grain = vnoise(vec2(q.x*8.0,q.y*85.0)+PLAY*4.0);
  vec3 metal = mix(c1,c0,0.42+0.23*q.y+0.15*grain);
  metal = mix(metal,c2,0.15+0.34*lightSide);
  float rim = smoothstep(0.53,0.55,r);
  metal = mix(metal,mix(c1,c2,lightSide),rim);
  metal = mix(metal,c1*0.48,stroke(r-0.55,0.033));
  metal = mix(metal,c2,stroke(r-0.693,0.037));
  float teeth = smoothstep(0.42,0.68,cos(a*28.0))*stroke(r-0.623,0.073);
  metal = mix(metal,c0*0.54,teeth);
  vec2 v = abs(vec2(q.x+0.24*q.y,q.y-0.24*q.x));
  float star = max(v.x,v.y)+2.45*min(v.x,v.y)-p_stamp;
  metal = mix(metal, mix(c1*0.55,c2,step(v.x,v.y)),fillw(star,0.12));
  metal = mix(metal,c2,stroke(r-0.122,0.035));
  metal = mix(metal,c2,sheen*0.91);
  float flute = 0.36+0.16*cos(90.0*q.x);
  metal = mix(metal,c1*flute,smoothstep(0.722,0.742,r));
  return vec4(inked(metal,d*1.7),fillw(d,0.15));
}`,
});

export const siftedEarth = defineShape({
  name: 'sifted-earth',
  about: 'Clumped soil with parallel furrows left by two opposing passes of the brush.',
  params: { top: -1, bottom: 1, grit: 12, depth: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0,1.24);
  vec2 seed = vec2(PLAY*11.0,PLAY*5.0);
  float lumps = vnoise(q*6.0+seed);
  float dust = vnoise(q*p_grit+seed);
  float flecks = vnoise(q*p_grit*2.9+seed);
  float rough = (lumps-0.5)*0.13+(dust-0.5)*0.08;
  float d = length(q) - 0.845 - rough - 0.055*(flecks-0.5);
  float furrow = vnoise(vec2(q.x*2.0,q.y*44.0)+seed)-0.5;
  float lane = q.y + 0.07*rough + 0.035*sin(q.x*6.0);
  float cut = 0.15*furrow + rough*0.55;
  float upper = max(p_top-q.x+cut,-lane-0.038);
  float lower = max(q.x-p_bottom+cut,lane-0.038);
  float cleared = min(upper,lower);
  float rimLoss = smoothstep(0.67,0.82,p_depth) * (0.07+0.1*lumps);
  float margin = p_depth + rough + 0.06*furrow + rimLoss - length(q);
  float bank = min(cleared,margin);
  d = max(d,bank);
  float grit = 0.24*lumps + 0.5*dust + 0.26*flecks;
  vec3 earth = mix(c1*0.35,c0*0.78,smoothstep(0.28,0.72,grit));
  earth = mix(earth,c2*0.87,smoothstep(0.67,0.79,flecks)*smoothstep(0.45,0.62,dust));
  earth *= 0.72 + 0.27*smoothstep(-0.6,0.6,uv.y);
  float ridge = min(abs(p_top-q.x+cut),abs(q.x-p_bottom+cut));
  earth = mix(earth,c2*0.76,0.54*stroke(bank+0.044,0.044)*(1.0-smoothstep(0.055,0.14,ridge)));
  return vec4(inked(earth,d*2.5),fillw(d,0.09));
}`,
});

export const digBrush = defineShape({
  name: 'dig-brush',
  about: 'A fan of flexing bristles, banded ferrule and a tapered handle with a hanging hole.',
  params: { flex: 0.1, fan: 0.42 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv+vec2(0.72,0.39);
  float t = clamp(q.x/0.59,0.0,1.0);
  float y = q.y-0.43*q.x;
  float w = mix(p_fan,0.229,t);
  float strand = y/w;
  float bend = p_flex * (1.0-t)*(1.0-t);
  float tip = q.x-bend-0.033*cos(strand*19.0)-0.018*sin(strand*27.0);
  float hair = max(max(-tip,q.x-0.59),abs(y)-w);
  float collar = max(abs(q.x-0.695)-0.164,abs(y)-0.235);
  float grip = length(vec2(q.x-clamp(q.x,0.82,1.46),y))-0.111-0.038*smoothstep(0.99,1.44,q.x);
  float hole = length(vec2(q.x-1.46,y))-0.049;
  float d = min(min(hair,collar),max(grip,-hole));
  float lines = 0.5+0.5*sin(strand*29.0+sin(strand*9.0));
  vec3 bristles = mix(c1,c0,0.28+0.61*lines);
  bristles = mix(bristles,c2,0.55*(1.0-t));
  bristles *= 0.63 + 0.37*smoothstep(0.0,0.15,tip);
  vec3 handle = mix(c1,c0,0.23+0.68*smoothstep(-0.09,0.09,y));
  handle = mix(handle,c2,0.7*stroke(y-0.067,0.026));
  vec3 band = mix(c1,c2,0.22+0.75*(1.0-smoothstep(0.0,0.18,abs(y-0.085))));
  band = mix(band,c1*0.48,stroke(abs(q.x-0.695)-0.11,0.034));
  vec3 body = mix(bristles,handle,step(0.72,q.x));
  body = mix(body,band,fillw(collar,0.07));
  return vec4(inked(body,d*1.45),fillw(d,0.08));
}`,
});
