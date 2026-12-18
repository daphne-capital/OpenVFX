import { defineShape } from '../core/index.ts';

// Both banks move in material coordinates. Compress the foam into each shoulder
// rather than erasing stationary bubbles to make a hole.
export const foamBank = defineShape({
  name: 'foam-bank',
  about: 'A rolling pool with two rafts of cellular froth pushed apart by a boil.',
  params: { opening: 0, grain: 6, heat: 1, wave: 0.05, froth: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = U * p_heat;
    vec2 q = uv;
    q.y += 0.024*sin(8.0*q.x+6.0*t+PLAY*5.0);
    float shore = length(q) - 0.87 + 0.028*sin(q.x*11.0+3.0*t)*sin(q.y*9.0-7.0*t);
    float bend = p_wave*(sin(5.0*q.y+4.0*t+PLAY*5.0)+0.44*sin(12.0*q.y-7.0*t));
    float gap = p_opening*(1.0-0.74*q.y*q.y);
    float edge = abs(q.x-bend)-gap;
    if (p_froth < 0.5) {
      float current = length(vec2((q.x-bend)*1.65,q.y));
      float ripple = sin(30.0*current-24.0*t+sin(q.y*12.0+t*8.0));
      float gleam = smoothstep(0.68,1.0,ripple)*smoothstep(0.02,0.6,q.y-q.x);
      vec3 water = mix(c0,c1,0.29+0.22*q.y+0.095*ripple);
      water = mix(water,c2,0.4*gleam+0.28*smoothstep(-0.09,-0.02,shore));
      return vec4(inked(water,shore),fillw(shore,0.38));
    }
    vec2 m = vec2((abs(q.x-bend)-gap)/(1.0-0.67*gap),q.y);
    m.y += 0.028*sin(11.0*m.x+6.0*t);
    vec2 grid = m*p_grain + vec2(0.28,PLAY*4.0);
    grid.x += step(0.0,q.x-bend)*3.7;
    vec2 base = floor(grid);
    vec2 dir = vec2(0.0);
    float best = 4.0;
    float shade = 0.0;
    for(int i=0;i<4;i++) {
      vec2 id = base+vec2(float(i%2),float(i/2));
      float h = hash21(id+vec2(4.0,12.0)+PLAY);
      vec2 c = id + 0.23*vec2(sin(34.0*h+3.0*t),cos(59.0*h-4.0*t));
      vec2 delta = grid-c;
      float radius = 0.41+0.15*h+0.084*sin(28.0*h+13.0*t);
      float d = length(delta)-radius;
      if(d<best) { best=d; dir=delta/radius; shade=h; }
    }
    float lip = min(edge+0.04,-shore-0.07);
    float scallop = clamp(best+0.09,-0.31,0.25)/p_grain;
    float bank = max(-lip+scallop,shore+0.018);
    float dome = smoothstep(-0.25,0.03,best);
    float glint = fillw(length((dir-vec2(-0.29,0.36))*vec2(0.72,1.0))-0.21,0.16);
    vec3 film = mix(c0,c1,clamp(0.38+0.3*dir.y+0.23*shade,0.0,1.0));
    film = mix(film,c2,0.78*dome+glint*(1.0-dome));
    return vec4(inked(film,bank*2.5),fillw(bank,0.16));
  }`,
});

export const foamBlister = defineShape({
  name: 'foam-blister',
  about: 'A liquid lens with a curved reflection that breaks into an expanding ripple.',
  params: { burst: 0, x: 0, y: 0, radius: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 lensPos = (uv*0.82-vec2(p_x,p_y))/max(0.001,p_radius);
    float r = length(lensPos);
    float d = max(r-0.86, p_burst-0.13-r);
    float shine = stroke(length(lensPos-vec2(0.06,-0.06))-0.63,0.15)*smoothstep(0.27,0.67,lensPos.y-lensPos.x);
    vec3 lens = mix(c0,c1,clamp(0.44-0.38*lensPos.y+0.28*r,0.0,1.0));
    lens = mix(lens,c2,max(shine,smoothstep(0.68,0.85,r)*0.75));
    return vec4(inked(lens,d),fillw(d,0.5));
  }`,
});
