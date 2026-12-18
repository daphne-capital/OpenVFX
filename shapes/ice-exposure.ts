import { defineShape } from '../core/index.ts';

// The bevel and each displaced colour exposure share exactly the same fracture map.
export const iceExposure = defineShape({
  name: 'ice-exposure',
  about: 'An oblique slice of ice, its broken silvering and the separated images of its edges.',
  params: { pass: 0, shift: 0, depth: 0.13, slope: 0.5, line: 0.02, travel: 0, branches: 4, tilt: 0 },
  glsl: `float floe(vec2 q) {
  float ends = max(q.x - 0.79, -q.x - 0.81);
  float sides = max(q.y - 0.49 - 0.06*q.x, -q.y - 0.48 - 0.13*q.x);
  float east = max(dot(q, vec2(0.75,0.66))-0.66, dot(q, vec2(0.56,-0.83))-0.64);
  float west = max(dot(q, vec2(-0.61,0.79))-0.65, dot(q, vec2(-0.8,-0.6))-0.62);
  return max(max(ends,sides),max(east,west));
}
float splinter(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  float h = clamp(dot(q-a,v)/dot(v,v),0.0,1.0);
  return length(q-a-v*h)*(0.85+0.4*h);
}
float fractures(vec2 q) {
  vec2 a = vec2(-0.39,0.16);
  vec2 b = vec2(-0.12,0.065);
  vec2 c = vec2(0.085,-0.16);
  vec2 e = vec2(0.42,-0.205);
  float d = min(splinter(q,vec2(-0.74,0.34),a),splinter(q,a,b));
  d = min(d,min(splinter(q,b,c),splinter(q,c,e)));
  d = min(d,splinter(q,e,vec2(0.68,-0.46)));
  if (p_branches > 0.5) d = min(d,min(splinter(q,b,vec2(0.22,0.24)),splinter(q,vec2(0.22,0.24),vec2(0.31,0.56))));
  if (p_branches > 1.5) d = min(d,min(splinter(q,c,vec2(-0.14,-0.275)),splinter(q,vec2(-0.14,-0.275),vec2(-0.22,-0.47))));
  if (p_branches > 2.5) d = min(d,splinter(q,a,vec2(-0.52,-0.095))*1.35);
  if (p_branches > 3.5) d = min(d,splinter(q,vec2(0.22,0.24),vec2(0.58,0.15))*1.3);
  if (p_branches > 4.5) d = min(d,splinter(q,e,vec2(0.51,0.09))*1.3);
  if (p_branches > 5.5) d = min(d,splinter(q,vec2(-0.14,-0.275),vec2(-0.49,-0.245))*1.4);
  return d;
}
vec4 shape(vec2 uv) {
  float offset = sign(p_shift)*max(abs(p_shift),min(1.08*PIXEL,abs(p_shift)*1.7));
  vec2 q = uv - offset * vec2(1.0,p_tilt);
  q.y = (q.y - 0.5*p_depth)/p_slope;
  float top = floe(q)*p_slope;
  float base = floe(q+vec2(0.0,p_depth/p_slope))*p_slope;
  float edge = min(top,base);
  float band = q.x - 0.42*q.y - p_travel;
  if (p_pass < 0.5) {
    float facet = step(-0.42,q.x)*0.35+step(0.37,q.x)*0.4+step(0.72,q.x)*0.25;
    vec3 wall = mix(c0,c1,0.06+0.26*facet);
    float pane = 0.12+0.31*(q.y+0.5)+0.18*step(q.y,0.38*q.x+0.11);
    pane += 0.13*step(q.y,-0.76*q.x-0.12)+0.16*(1.0-smoothstep(0.0,0.32,abs(band)));
    vec3 face = mix(c0,c1,pane);
    face = mix(face,c2,0.32*step(-0.07,top));
    return vec4(inked(mix(wall,face,fillw(top,0.14)),edge),fillw(edge,0.24));
  }
  if (p_pass > 2.5) {
    float flash = max(abs(band)-0.044,abs(q.y-0.18)-0.22);
    float hair = max(abs(band-0.082)-0.012,abs(q.y+0.12)-0.24);
    float ray = max(min(flash,hair),top+0.045);
    return vec4(mix(c0,c1,0.85),fillw(ray,0.07));
  }
  float crack = fractures(q)*p_slope;
  float width = max(p_line,0.48*PIXEL);
  float rim = min(abs(top),abs(edge));
  float d = min(rim-width,max(crack-width*0.66,top));
  float shine = 1.0-smoothstep(0.0,0.27,abs(band));
  vec3 tint = mix(c0,c1,shine*0.36);
  return vec4(tint,fillw(d,0.035));
}`,
});
