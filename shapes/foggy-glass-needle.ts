import { defineShape } from '../core/define.ts';

export const cloudedDial = defineShape({
  name: 'clouded-dial',
  about: 'A recessed face with milled divisions, four long indices and a rounded metal lip.',
  params: { ticks: 32 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.95;
  float a = atan(uv.y, uv.x + 0.00001);
  float key = dot(uv, vec2(-0.64,0.77));
  float sheen = 0.5 + 0.5 * cos(2.0*a - 1.7);
  float ridge = 1.0 - smoothstep(0.0,0.04,abs(r-0.902));
  vec3 lip = mix(c0 * 0.38, c1, ridge * (0.34 + 0.66 * sheen));
  lip = mix(lip,c2,stroke(r-0.925,0.014) * sheen);
  vec3 face = mix(c0,c1,0.16 + 0.12*key) * (0.35 - 0.24*smoothstep(0.55,0.88,r));
  float stepAngle = 6.2831853 / p_ticks;
  float dx = abs(mod(a+0.5*stepAngle, stepAngle)-0.5*stepAngle) * r;
  float major = min(abs(uv.x), abs(uv.y));
  float notch = max(dx - max(0.017,PIXEL*0.5),abs(r-0.79)-0.049);
  float point = max(major - 0.24*(r-0.645),abs(r-0.745)-0.1);
  face = mix(face,c1,fillw(notch,0.08));
  face = mix(face,c2,fillw(point,0.1));
  vec3 color = mix(face,lip,smoothstep(0.853,0.866,r));
  return vec4(inked(color,d*1.7),fillw(d,0.25));
}`,
});

export const compassHand = defineShape({
  name: 'compass-hand',
  about: 'A split polished lance with a shortened counterweight and a curved speed trace.',
  params: { breadth: 0.1, reach: 0.77, arc: 1.2 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y,uv.x+0.00001);
  float arc = clamp(1.0-a/max(p_arc,0.001),0.0,1.0);
  float trail = fillw(abs(r-p_reach*0.92)-0.05*arc,0.08)*step(0.0,a)*arc;
  float l = uv.x < 0.0 ? p_reach*0.66 : p_reach;
  float d = abs(uv.y) - p_breadth*(1.0-abs(uv.x)/l);
  d = max(d,abs(uv.x)-l);
  vec3 metal = mix(c0,c1,step(0.0,uv.x));
  metal = mix(metal,c2,step(0.0,uv.y)*0.57);
  metal = mix(metal,c2,0.56*stroke(uv.y,0.012));
  float body = fillw(d-0.019,0.07);
  vec3 blade = mix(c0*0.12,metal,fillw(d,0.05));
  return vec4(mix(c1,inked(blade,(d-0.013)*3.0),body),max(body,trail));
}`,
});

export const dewLens = defineShape({
  name: 'dew-lens',
  about: 'Mottled mist with a clear centre, scattered beads and twin reflections on curved glass.',
  params: { mist: 0.65, grain: 7, salt: 0.4, drift: 0, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 q = uv*3.4 + p_salt*17.0;
  float cloud = fbm(q + vec2(p_drift,0.0));
  float bank = smoothstep(0.22,0.86,r + 0.43*(cloud-0.5));
  float across = abs(dot(uv,vec2(-sin(p_angle),cos(p_angle))));
  float clear = smoothstep(0.045,0.16,across) * (1.0 - 0.85*smoothstep(0.735,0.828,r));
  float veil = p_mist * (0.09 + bank*(0.28+0.64*cloud)) * clear;
  vec3 fog = mix(c0,c1,clamp(cloud*0.72 + 0.26*uv.y,0.0,1.0));
  vec2 grid = uv*p_grain + p_salt*3.0;
  vec2 cell = floor(grid);
  float n = hash21(cell+3.0);
  vec2 local = fract(grid)-0.5 + (vec2(n,hash21(cell))-0.5)*0.52;
  float bead = length(local) - (0.07+0.18*n);
  float drops = fillw(bead/p_grain,0.06) * step(0.48,n)*smoothstep(0.38,0.63,r);
  vec3 wet = mix(c0*0.54,c2,smoothstep(-0.025,0.085,local.y-local.x));
  float gleam = dot(uv,vec2(-0.81,0.586)) + 0.17*r*r + p_drift*0.34;
  float stripe = max(fillw(abs(gleam-0.68)-0.065,0.1)*0.4,fillw(abs(gleam-0.8)-0.014,0.06)*0.7);
  float shine = max(stripe,stroke(r-0.817,0.029)*smoothstep(0.6,0.95,gleam));
  float alpha = max(veil,max(drops,shine));
  if (EDGE < 0.2) alpha = max(step(0.34,veil),max(step(0.5,drops),step(0.38,shine)));
  vec3 color = mix(fog,wet,drops);
  color = mix(color,c2,clamp(shine*1.55,0.0,1.0));
  return vec4(color,alpha*fillw(r-0.853,0.1));
}`,
});
