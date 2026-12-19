import { defineShape } from '../core/index.ts';

// Evaluate the same carpentry above and below the waterline. Only the
// reflection's sample coordinates follow the slopes of the passing waves.
export const dockReflection = defineShape({
  name: 'dock-reflection',
  about: 'Side view of a timber pier and its broken mirror in a moving patch of water.',
  params: { layer: 0, bend: 0.1, waves: 4, depth: 1, height: 0.32, piles: 4, weight: 0.04, sun: 0.34, motion: 1 },
  glsl: `
float timber(vec2 q, vec2 halfSize) {
  vec2 d = abs(q) - halfSize;
  return max(d.x,d.y);
}
float brace(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  float cycle = U*6.2831853;
  float t = PLAY*6.2831853 + (p_motion < 0.5 ? 0.23*sin(cycle) : cycle);
  float x = uv.x;
  float z = -uv.y;
  float drift = sin(4.0*x-t)*p_motion;
  float surface = z + 0.012*drift + 0.007*sin(13.0*x+t)*p_motion;
  float depth = max(z,0.0)/p_depth;
  float a = depth*p_waves*6.2831853 + drift + 1.9*x;
  float swell = sin(a-2.0*t);
  float chop = sin(2.75*a + 3.0*x + t) * (1.0-0.76*smoothstep(4.0,7.0,p_waves));
  float slope = (swell + 0.36*chop) * p_motion;
  float reach = smoothstep(0.0,0.34,depth);
  float rim = 0.91 - depth*depth*0.58 + 0.031*slope + 0.014*sin(49.0*depth+t);
  float edge = max(abs(x)-rim, depth-0.82 + 0.018*sin(x*22.0+t) + 0.13*x*x);
  float lake = max(-surface, edge);
  if (p_layer < 0.5) {
    float sky = max(length(uv-vec2(0.24,0.34))-p_sun,-uv.y);
    vec3 disc = mix(c0,c1,smoothstep(0.12,0.72,uv.y));
    return vec4(inked(disc,sky*2.5),fillw(sky,0.25));
  }
  float bands = 0.5+0.5*swell;
  if (p_layer < 1.5) {
    vec3 basin = mix(c1*0.56,c0,0.28+0.48*bands-0.2*depth);
    return vec4(inked(basin,lake*3.0),fillw(lake,0.18));
  }
  // Sunlight is a separate pass between water and timber, clipped to the same waves.
  if (p_layer > 4.5) {
    float gleam = abs(x-0.24 + p_bend*slope*reach) - p_sun*(0.94-depth*0.65);
    float mask = fillw(max(gleam,lake),0.18);
    if (EDGE < 0.2) return vec4(c0*(0.67+0.33*bands),mask);
    return vec4(c0,mask*(0.45+0.36*bands));
  }
  if (p_layer < 3.5) {
    bool wet = p_layer > 2.5;
    vec2 q = uv;
    if (wet) {
      q.x += p_bend*reach*slope;
      q.y = depth + p_bend*reach*(0.21*swell+0.065*chop)*p_motion;
    }
    float h = p_height;
    float pitch = 1.28/(p_piles-1.0);
    float index = clamp(floor((q.x+0.68)/pitch+0.5),0.0,p_piles-1.0);
    float dx = q.x+0.68-pitch*index;
    float farEnd = step(p_piles-1.5,index);
    float top = h+0.16+0.095*farEnd+0.025*sin(index*5.0);
    float post = timber(vec2(dx,q.y-top*0.5),vec2(p_weight,top*0.5+0.04));
    float cap = timber(vec2(dx,q.y-top-0.02),vec2(p_weight*1.35,0.023));
    float deck = timber(q-vec2(-0.07,h),vec2(0.78,0.047));
    float beam = brace(vec2(abs(dx),q.y),vec2(0.0,0.28*h),vec2(pitch*0.44,h-0.032))-0.018;
    beam = max(beam,abs(q.x+0.04)-0.65);
    float curve = dx/pitch;
    float cord = max(abs(q.y-h-0.124+0.34*abs(curve)*(1.0-abs(curve)))-0.011,abs(q.x+0.04)-0.64);
    float d = min(min(deck,min(cap,post)),min(beam,cord));
    float lip = max(abs(q.y-h-0.034)-0.014,abs(q.x+0.07)-0.78);
    float face = dx*sign(0.24-q.x+dx);
    float side = max(post,0.42*p_weight-face);
    float shine = min(max(lip,-post), max(cap,top+0.017-q.y));
    vec3 wood = mix(c0,c1,0.34+0.16*q.y)*(wet ? 0.24 : 0.38);
    vec3 edgeLight = wet ? c1 : mix(c1,c2,0.24);
    wood = mix(wood,edgeLight,fillw(side,0.03)*(wet ? 0.18 : 0.72));
    wood = mix(wood,c2,fillw(shine,0.03)*(wet ? 0.28 : 0.85));
    d = max(d,wet ? lake : surface);
    return vec4(inked(wood,4.0*d),fillw(d,0.07));
  }
  float crest = abs(a-2.0*t-6.2831853*floor((a-2.0*t)/6.2831853+0.5))/(6.2831853*p_waves);
  float split = sin(11.0*x+8.0*depth+t) + 0.43*sin(19.0*x-2.0*t);
  float line = max(crest-0.011-0.006*split,0.018*(0.08-split));
  float foam = min(max(line,lake),max(abs(surface)-0.013,abs(x)-0.91));
  return vec4(mix(c0,c1,0.45+0.4*sin(6.0*x+t)),fillw(foam,0.045));
}`,
});
