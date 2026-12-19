import { defineShape } from '../core/define.ts';

// The back lip and bail sit behind the fruit; the near lip hides its lower edge.
export const wicker = defineShape({
  name: 'harvest-wicker',
  about: 'An arched split cane handle and a tapered basket with alternating woven strips.',
  params: { front: 0, depth: 0.65, reeds: 12 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float bowl = sqrt(max(0.0, 1.0 - x*x/0.7396));
  float opening = (length(vec2(x, y*5.6)) - 0.86) * 0.24;
  if (p_front < 0.5) {
    vec2 arch = vec2(x, max(y, 0.0)*0.87);
    float cane = max(abs(length(arch)-0.765)-0.05, -y-0.02);
    float slash = sin(38.0 * atan(arch.y, arch.x+0.0001) + 39.0*length(arch));
    vec3 strap = mix(c0, c2, 0.38 + 0.34*slash);
    strap = mix(strap, c1, 0.62*smoothstep(0.77,0.81,length(arch)));
    float d = min(cane, opening);
    vec3 inside = mix(c1*0.44, c0, 0.92*smoothstep(-0.032,-0.012,opening));
    return vec4(inked(mix(strap, inside, fillw(opening,0.12)),d*2.8),fillw(d,0.22));
  }
  float v = (-y - 0.12*bowl) / p_depth;
  float w = 0.84 - 0.24*v - 0.055*v*v;
  float side = abs(x) - w;
  float base = (v - 0.91)*p_depth + 0.13*x*x;
  float body = max(-v*p_depth, length(max(vec2(side,base)+0.08,0.0)) + min(max(side,base)+0.08,0.0)-0.08);
  float row = (v - 0.06)*4.8;
  float col = x / max(0.38,w) * p_reeds * 0.5;
  float over = mod(floor(col)+floor(row),2.0);
  float across = abs(fract(row)-0.5);
  float along = abs(fract(col)-0.5);
  float weave = mix(across,along,over);
  vec3 straw = mix(c0, c2, 0.16 + 0.69*over - 0.22*weave);
  straw = mix(straw,c1*0.58,0.92*smoothstep(0.32,0.47,weave));
  straw *= 0.99 - 0.33*x*x - 0.19*v;
  float lip = length(vec2(max(abs(x)-0.84,0.0),y+0.12*bowl))-0.077;
  float foot = max(abs(base+0.052)-0.04,side);
  float band = min(lip,foot);
  float ridges = smoothstep(0.76,0.95,cos(x*46.0 + 12.0*y));
  vec3 trim = mix(c0,c2,smoothstep(-0.18,-0.045,y + 0.09*bowl));
  trim = mix(trim,c1,0.5*ridges + 0.32*smoothstep(-0.04,0.0,band));
  float d = min(body,band);
  return vec4(inked(mix(straw,trim,fillw(band,0.18)),d*1.8),fillw(d,0.25));
}`,
});

export const orchardApple = defineShape({
  name: 'orchard-apple',
  about: 'A dimpled apple with two shoulders, a curled stem and a pointed leaf.',
  params: { lean: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x* p_lean,uv.y);
  float ax = abs(p.x);
  float apple = length(vec2((ax-0.16)*(1.06-0.24*p.y), (p.y+0.095)*0.94)) - 0.535;
  apple += 0.078*exp(-45.0*p.x*p.x)*smoothstep(0.0,0.3,p.y);
  float twig = max(abs(p.x + 0.7*(p.y-0.37)*(p.y-0.37))-0.046,abs(p.y-0.53)-0.22);
  vec2 l = p-vec2(0.29,0.655);
  vec2 leaf = vec2(0.85*l.x+0.53*l.y,0.85*l.y-0.53*l.x);
  float blade = length(vec2(leaf.x,abs(leaf.y)+0.25))-0.40;
  float d = min(apple,min(blade,twig));
  float shade = smoothstep(0.18,0.56,length((uv-vec2(-0.15,0.09))*vec2(0.91,0.8)));
  vec3 skin = mix(c0,c1,0.52*shade);
  float shine = length(vec2((uv.x+0.34)-0.46*(uv.y-0.19),0.72*(uv.y-0.19)))-0.092;
  skin = mix(skin,c2,fillw(shine,0.16));
  vec3 sprig = mix(c1*0.65,mix(c1,c2,0.64+0.24*sign(leaf.y)),fillw(blade,0.3));
  vec3 tint = mix(sprig,skin,fillw(apple,0.4));
  return vec4(inked(tint,d),fillw(d,0.42));
}`,
});
