import { defineShape } from '../core/define.ts';

export const pass = defineShape({
  name: 'searchlight-pass',
  about: 'Overlapping spurs with snow cornices and a stream winding out of the pass.',
  params: { relief: 1, offset: 0, lightX: 0, lightY: -0.4, radius: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float side = abs(x);
  float a = abs(x + 0.68 + p_offset);
  float b = abs(x - 0.63 + p_offset);
  float c = abs(x + 0.32 - p_offset);
  float e = abs(x - 0.29 - p_offset);
  float peak = max(max(0.89 - 1.46*a, 0.79 - 1.35*b), max(0.59 - 1.1*c, 0.53 - 1.22*e));
  float rock = vnoise(vec2(31.0*x, PLAY*9.0)) - 0.5;
  float crest = -0.39 + p_relief*peak + rock*0.092;
  float base = -0.72 + 0.19*side*side + 0.07*side;
  float edge = max(max(y - crest, base - y), side - 0.94 + 0.12*abs(y));
  float slope = -0.42 + p_relief*(0.77*side + 0.074*sin(x*16.0)) + rock*0.052;
  float nearBank = -0.54 + 0.61*side - 0.048*cos(18.0*x) + 0.03*rock;
  float lit = smoothstep(-0.05,0.03, sin(14.0*x - 4.0*y + rock*0.48));
  vec3 col = mix(mix(c0,c2,0.52)*0.58,c1*0.72,lit);
  float snow = (crest-y) - max(0.0, peak-0.55)*(0.41 + 0.23*sin(39.0*x+7.0*y));
  col = mix(col, mix(c1,c2,0.46+0.42*lit),fillw(snow,0.08));
  vec3 spur = mix(c0*0.8,c2*0.64,lit);
  col = mix(col,spur,fillw(y-slope,0.12));
  col = mix(col,c0*(0.42+0.19*lit),fillw(y-nearBank,0.11));
  float depth = clamp((-y-0.37)/0.35,0.0,1.0);
  float bend = (0.035+0.13*depth)*sin(9.5*depth+0.75);
  float river = max(abs(x-bend) - (0.008 + 0.085*depth*depth),y+0.37);
  col = mix(col,mix(c1,c2,0.35+0.23*sin(94.0*y)),fillw(river,0.05));
  float shine = halo(length((uv-vec2(p_lightX,p_lightY))*vec2(0.7,1.1)),p_radius*1.65);
  col = mix(col,c2,shine*0.44);
  return vec4(inked(col,edge*2.5),fillw(edge,0.14));
}`,
});

export const beaconLight = defineShape({
  name: 'valley-beacon-light',
  about: 'A narrow glint across a bright lens, or a light pool with a raised rim on the rock.',
  params: { x: 0, y: 0, radius: 0.14, flare: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = (uv-vec2(p_x,p_y))/p_radius;
  float r = length(p * vec2(1.0,3.6));
  float d = (r-1.0)*p_radius;
  float shine = 1.0-smoothstep(0.06,0.89,r);
  float rim = stroke((r-0.94)*p_radius,0.015);
  vec3 col = mix(mix(c0,c1,shine),c2,rim);
  if (p_flare > 0.0) {
    float star = min(length(p)-0.45, length(p*vec2(0.38,6.8))-0.78);
    d = star*p_radius;
    col = mix(c0,c1,1.0-smoothstep(0.21,1.52,length(p)));
  }
  float glow = EDGE*0.84*halo(max(d,0.0),0.64*p_radius);
  return vec4(inked(col,d*6.0),max(fillw(d,0.074),glow));
}`,
});

export const searchFan = defineShape({
  name: 'valley-search-fan',
  about: 'A flared shaft cut into long facets by its lens, with a hazy outer penumbra.',
  params: { top: 0.68, foot: -0.4, pan: 0, spread: 0.16, haze: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((p_top-uv.y)/(p_top-p_foot),0.0,1.0);
  float w = mix(0.016,p_spread,t);
  float dx = uv.x - t*p_pan;
  float f = dx / max(w,0.001);
  float d = max(abs(dx)-w,max(uv.y-p_top,p_foot-uv.y));
  float stripe = smoothstep(0.52,0.93,cos(13.0*f+0.8));
  float rim = smoothstep(0.75,0.96,abs(f));
  float hot = clamp(0.94 - 0.26*t + 0.12*stripe + 0.18*rim,0.0,1.0);
  vec3 col = mix(mix(c1,c2,0.34+0.55*stripe),c0,hot);
  float body = fillw(d,0.12);
  if (EDGE < 0.2) {
    float slit = abs(f-0.54) - 0.058*t;
    float outer = d - p_haze*0.036*t;
    vec3 flatCol = mix(c1,col,body);
    return vec4(inked(flatCol,outer*4.0), fillw(outer,0.095) * fillw(-slit,0.025));
  }
  float falloff = 1.0 - 0.72*smoothstep(0.83,1.0,t + 0.042*f*f);
  float strength = (0.94-0.43*t+0.15*stripe+0.14*rim)*falloff;
  float mist = p_haze*halo(max(0.0,d),0.068+0.06*t);
  return vec4(col, max(body*strength,mist*(0.57-0.32*t)));
}`,
});
