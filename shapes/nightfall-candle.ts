import { defineShape } from '../core/index.ts';

// All four drawings share a wick at the anchor. Keep the horizon level on wide screens.
export const nightfallSky = defineShape({
  name: 'nightfall-sky',
  about: 'Dusk over two receding ridges, seen through a casement or in the open air.',
  params: { dusk: 0, depth: 1, stars: 10, room: 0, horizon: 0, tint: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float y = q.y - p_horizon;
  float h = smoothstep(-0.4, 1.15, y);
  float late = p_depth * p_dusk;
  vec3 sky = mix(mix(c2,c0,0.24), c1, h);
  sky = mix(sky, mix(c1,c0,0.14) * (0.24-0.18*h), late);
  vec2 sun = vec2(q.x+0.51, y-0.45+0.85*p_dusk*(1.0-p_calm));
  float disk = length(sun);
  sky += c2 * (0.38*halo(disk,0.47)+0.56*fillw(disk-0.125,0.12)) * (1.0-p_dusk);
  vec2 grid = q * p_stars;
  vec2 cell = floor(grid);
  float r = hash21(cell+PLAY*17.0);
  vec2 point = fract(grid)-0.21-0.58*vec2(r,hash21(cell+5.0));
  float star = length(point)/p_stars;
  float pin = fillw(star-max(0.006+0.009*r,PIXEL*0.49),0.014);
  sky += (c0+c2)*0.70*pin*step(0.84,r)*smoothstep(0.2,0.87,p_dusk)*smoothstep(-0.2,0.4,y);
  float farHill = -0.14+0.24*vnoise(vec2(3.8*q.x,PLAY*9.0))+0.045*sin(24.0*q.x);
  float nearHill = -0.34+0.25*vnoise(vec2(5.2*q.x,7.8))+0.018*cos(36.0*q.x);
  sky = mix(sky, mix(c1,c2,0.22)*(0.52-0.43*late),fillw(y-farHill,0.09));
  sky = mix(sky, c1*(0.29-0.24*late),fillw(y-nearHill,0.08));
  float sill = fillw(q.y+0.49,0.06);
  float floorLight = exp(-3.1*abs(q.x)-4.5*abs(q.y+0.62));
  vec3 boards = mix(c1,c2,0.37)*(0.34-0.29*late+0.46*floorLight);
  boards *= 0.82+0.18*smoothstep(0.0,0.04,fract((q.y+0.49)*5.8));
  if (p_room > 0.0) {
    vec2 pane = abs(q-vec2(0.0,0.31))-vec2(0.61,0.69);
    float frame = max(pane.x,pane.y);
    float rail = min(abs(q.x),abs(q.y-0.39))-0.023;
    float wall = 0.67+0.33*smoothstep(0.01,0.06,fract(q.x*6.0));
    vec3 panel = mix(c2,c1,0.53)*(0.56-0.51*late)*wall;
    panel += c2*(0.29-0.15*late)*fillw(abs(frame-0.048)-0.012,0.02);
    panel += c0*0.11*exp(-2.8*length(q))*fillw(abs(rail)-0.008,0.012);
    vec3 window = mix(panel,sky,fillw(max(frame,-rail),0.04));
    sky = mix(sky,window,p_room);
  }
  vec3 scene = mix(sky,boards,sill);
  // Carry a custom palette into the shaded ridges and wood, not just the sunset.
  scene += p_tint * (0.17*c0 + 0.09*c1) * (1.0-0.55*h) * (0.55+0.45*late);
  return vec4(scene*(1.0-0.36*p_calm),1.0);
}`,
});

export const nightfallHalo = defineShape({
  name: 'nightfall-halo',
  about: 'A wash of lamplight with a foreshortened pool on the sill.',
  params: { radius: 0.6, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv-ANCHOR)*vec2(ASPECT,1.0);
  float air = length(q-vec2(0.0,0.14))/p_radius;
  float pool = length((q+vec2(0.0,0.67))*vec2(0.63,3.1))/p_radius;
  float light = halo(air,0.68)+0.65*halo(pool,0.65);
  return vec4(mix(c0,c1,smoothstep(0.0,0.92,air)*0.56),min(1.0,light*p_strength));
}`,
});

export const nightfallWax = defineShape({
  name: 'nightfall-wax',
  about: 'A cupped saucer, a turned beeswax pillar, melting rim and charred wick.',
  params: { width: 0.14, warmth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv-ANCHOR)*vec2(ASPECT,1.0);
  float x = q.x/p_width;
  float side = abs(q.x)-p_width;
  float lip = length(vec2(q.x,(q.y+0.6)*4.6))-p_width-0.17;
  float bowl = length(vec2(q.x,(q.y+0.6)*2.5))-p_width-0.155;
  float plate = min(lip,max(bowl,q.y+0.6));
  vec3 col = mix(c1*0.27,c0*0.64,fillw(lip,0.05));
  col = mix(col,c1*0.44,fillw(lip+0.032,0.025));
  float top = length(vec2(q.x,(q.y+0.068)*4.4))-p_width;
  float bottom = length(vec2(q.x,(q.y+0.59)*5.0))-p_width;
  float stem = min(min(top,bottom),max(side,max(q.y+0.068,-q.y-0.59)));
  float heat = exp(-5.0*abs(q.y))*p_warmth;
  vec3 wax = mix(c1*0.28,c0,0.54-0.32*x*x+0.36*heat);
  wax = mix(wax,c2,0.12+0.41*heat+0.16*exp(-95.0*(x+0.62)*(x+0.62)));
  float drip = min(length(vec2(q.x+0.53*p_width,max(-q.y-0.245,0.0)))-0.021,
                   length(vec2(q.x-0.24*p_width,max(-q.y-0.166,0.0)))-0.016);
  float rim = min(drip,q.y*(-1.0)-0.117-0.009*cos(10.0*x));
  wax = mix(wax,wax*0.66,fillw(rim-0.009,0.015));
  wax = mix(wax,mix(c0,c2,0.41),fillw(rim,0.012));
  wax = mix(wax,mix(c0,c2,0.79),fillw(top,0.035));
  col = mix(col,inked(wax,stem*3.2),fillw(stem,0.04));
  float wick = max(abs(q.x+0.009*sin(q.y*54.0))-0.009,abs(q.y+0.027)-0.045);
  col = mix(col,c1*0.12,fillw(wick,0.015));
  return vec4(col,fillw(min(plate,min(stem,wick)),0.04));
}`,
});

export const nightfallFlame = defineShape({
  name: 'nightfall-flame',
  about: 'A leaning tongue of fire that narrows to a wind-bent tip over a bright heart.',
  params: { height: 0.35, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv-ANCHOR)*vec2(ASPECT,1.0);
  float t = clamp((q.y+0.018)/p_height,0.0,1.0);
  q.x -= p_lean*t*t+0.018*sin(t*6.0)*t;
  float radius = p_height*0.28*sqrt(max(0.0,4.0*t*(1.0-t)))*(1.0-0.85*t);
  float fire = max(abs(q.x)-radius,abs(q.y+0.018-p_height*0.5)-p_height*0.5);
  float heart = length(vec2(q.x,(q.y-p_height*0.19)*0.52))-p_height*0.105;
  vec3 firelight = mix(c1,c0,smoothstep(0.0,0.055,-fire));
  firelight = mix(firelight,c2+0.92*c0,fillw(heart,0.055));
  return vec4(inked(firelight,fire*5.0),fillw(fire,0.075));
}`,
});
