import { defineShape } from '../core/define.ts';

export const potteryBeam = defineShape({
  name: 'pottery-beam',
  about: 'A pendant light spilling down to an elliptical pool, contracting as the filament cools.',
  params: { power: 1, spread: 1, aperture: 0.23 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((0.85-uv.y)/1.62, 0.0, 1.0);
  float w = mix(p_aperture, p_spread*0.88, t) * (0.42+0.58*p_power);
  float x = abs(uv.x)/w;
  float bowl = uv.y+0.73+0.13*sqrt(max(0.0,1.0-x*x));
  float d = max(max(abs(uv.x)-w,uv.y-0.85),-bowl);
  float light = (1.0-0.65*t)*p_power;
  vec3 col = mix(c0,c1,0.75*(1.0-t));
  if (EDGE > 0.2) {
    float soft = 1.0-smoothstep(0.32,1.05,x);
    float pool = length(vec2(uv.x/w,(uv.y+0.73)*7.8));
    float a = max(soft*light*0.72,0.45*p_power*halo(pool,1.0));
    return vec4(col,a*fill(d));
  }
  float reach = 0.08+0.93*p_power;
  float taper = 1.0-smoothstep(0.24,0.85,p_power);
  float cut = max(d,max(abs(uv.x)-w*(0.72-0.31*taper)*(1.0-taper*t/reach),t-reach));
  vec3 shaft = mix(c0,col,0.55+0.45*light);
  return vec4(shaft,fillw(cut,0.12));
}`,
});

export const potteryShade = defineShape({
  name: 'pottery-shade',
  about: 'Cord, socket, flared metal hood and a glowing bulb under its rolled lip.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float stem = max(x-0.045,abs(y-0.65)-0.29);
  float cap = max(x-0.21,abs(y-0.37)-0.14);
  float hood = max(x-0.51+0.84*y,abs(y+0.05)-0.34);
  float lip = length(vec2(max(0.0,x-0.82),y+0.41))-0.068;
  float shell = min(min(stem,cap),min(hood,lip));
  float bulb = length(vec2(uv.x*0.92,y+0.43))-0.286;
  float d = min(shell,bulb);
  vec3 metal = mix(c1,c0,0.28+0.62*smoothstep(-0.2,0.72,-uv.x));
  metal *= 0.54+0.4*p_power;
  float seam = abs(uv.x+0.31-0.48*y)-0.068;
  metal = mix(metal,c2,0.5*fillw(max(seam,abs(y+0.06)-0.23),0.1));
  metal = mix(metal,c1,fillw(min(stem,cap),0.2));
  metal = mix(metal,mix(c0,c2,p_power),fillw(lip,0.1));
  vec3 glass = mix(c0,c2,p_power)*(0.26+0.74*p_power);
  vec3 col = mix(glass,metal,fillw(shell,0.25));
  return vec4(inked(col,d),fillw(d,0.35));
}`,
});

export const potteryWheel = defineShape({
  name: 'pottery-wheel',
  about: 'A foreshortened wheel head with a banded edge and revolving slip marks.',
  params: { angle: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x,(uv.y-0.16)*1.55);
  float r = length(q);
  float d = length(vec2(q.x,max(max(q.y,-q.y-0.55),0.0)))-0.92;
  float a = atan(q.y+0.0001,q.x)-p_angle;
  float smear = smoothstep(0.4,0.85,cos(3.0*a+3.0*r)+0.24*sin(5.0*a));
  float line = stroke(r-0.76,0.095)*smear;
  vec3 face = mix(c0,c2,0.16+0.82*line);
  float facing = asin(clamp(uv.x/0.92,-1.0,1.0))-p_angle;
  float bands = smoothstep(0.38,0.8,cos(facing*5.0)+0.25*cos(facing*2.0));
  vec3 side = mix(c1,c0,0.72+0.24*stroke(r-1.1,0.075));
  side = mix(side,c2,0.87*bands);
  vec3 col = mix(side,face,fillw(r-0.88,0.2));
  col *= 0.52+0.48*p_power;
  return vec4(inked(col,d),fillw(d,0.45));
}`,
});

export const potteryClay = defineShape({
  name: 'pottery-clay',
  about: 'Hollow thrown vessel with a rolled mouth, helical finger grooves and moving wet slip.',
  params: { angle: 0, power: 1, grooves: 6, neck: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float h = clamp((y+0.8)/1.51,0.0,1.0);
  float off = 0.024*sin(p_angle+2.0*h)*h;
  float x = uv.x-off;
  float radius = 0.49+0.37*smoothstep(0.0,0.36,h)-(0.86-p_neck)*smoothstep(0.44,0.89,h);
  float n = clamp(x/radius,-1.0,1.0);
  float front = sqrt(max(0.0,1.0-n*n));
  float theta = asin(n)-p_angle;
  float groove = 6.283185*(h+0.064*front)*p_grooves + 0.46*sin(theta+3.0*h);
  float wall = abs(x)-radius-0.011*sin(groove);
  float foot = y+0.78+0.086*front;
  float body = max(wall,max(-foot,y-0.71));
  vec2 rim = vec2(x/(p_neck+0.09),(y-0.71)/0.175);
  float lip = (length(rim)-1.0)*0.23;
  float hole = (length(rim*vec2(1.24,1.75))-1.0)*0.17;
  float d = min(body,lip);
  float lit = clamp(0.22+0.63*front+0.24*h-0.19*n,0.0,1.0);
  float ridges = 0.12*sin(groove)+0.10*smoothstep(0.7,1.0,cos(groove));
  float slip = smoothstep(0.76,0.99,cos(3.0*theta+1.35*y+0.09*sin(groove)));
  float wet = slip*smoothstep(0.12,0.47,front)*smoothstep(0.15,0.5,h);
  vec3 clay = mix(c1,c0,clamp(lit*lit+ridges,0.0,1.0));
  clay = mix(clay,c2,(0.23+0.36*p_power)*wet+0.29*p_power*pow(front,5.0)*h);
  vec3 edge = mix(c0,c2,0.45+0.4*p_power);
  clay = mix(clay,edge,fillw(lip,0.11));
  clay = mix(clay,c1*0.48,fillw(hole,0.1));
  clay *= 0.42+0.58*p_power;
  return vec4(inked(clay,d),fillw(d,0.3));
}`,
});
