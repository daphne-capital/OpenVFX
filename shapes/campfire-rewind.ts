import { defineShape } from '../core/index.ts';

// Each billet has a cut face toward the viewer. The char line retreats from
// both ends toward the hot centre, uncovering the grain beneath it.
export const rewindWood = defineShape({
  name: 'rewind-wood',
  about: 'A scorched split log with end grain, or a single tipped match.',
  params: { heat: 1, match: 0, index: 0, span: 1, thickness: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    float i = p_index;
    float side = mod(i, 2.0) * 2.0 - 1.0;
    float tier = floor(i * 0.5);
    float r = 0.113 * p_thickness;
    float l = (0.61 - tier * 0.115 - p_heat * 0.125) * p_span;
    vec2 a = vec2(q.x * side - (0.055 + 0.055 * tier), q.y - (tier - 0.5) * r * 1.53);
    float angle = 0.23 + tier * 0.12 + 0.055 * side;
    vec2 b = vec2(a.x*cos(angle)-a.y*sin(angle), a.x*sin(angle)+a.y*cos(angle));
    if (p_match > 0.5) {
      r = 0.038 * p_thickness;
      l = 0.31 * p_span;
      b = vec2(q.y + l - 0.08, q.x);
    }
    float x = b.x / l;
    float y = b.y / r;
    float cap = length(vec2((b.x-l) * 1.55, b.y)) - r;
    float d = length(vec2(max(abs(b.x)-l, 0.0) * 1.55, b.y)) - r;
    float grain = sin(10.0*y + 0.8*sin(6.0*x + i) + 1.4*sin(3.0*x + 7.0*y));
    float lit = smoothstep(-0.8, 1.2, y + 0.16*grain);
    vec3 bark = mix(c1 * 0.68, mix(c0,c2,0.36), 0.08 + 0.65*lit);
    bark *= 0.74 + 0.26*smoothstep(-0.92,-0.53,grain);
    float front = abs(x + 0.08*sin(6.0*y+i)) + 0.08*grain - p_heat*1.38 + 0.14;
    if (p_match > 0.5) {
      front = 1.06-x-p_heat*0.87+0.04*grain;
      bark = mix(c2, c0, 0.22 + 0.17*y);
    }
    vec3 coal = mix(c1*0.15, c1*0.45, lit);
    float seams = abs(sin(x*10.0 + sin(3.0*y+i)));
    coal = mix(coal,c0,0.8 * (1.0-smoothstep(0.02,0.14,seams)) * lit);
    vec3 col = mix(coal,bark,smoothstep(-0.02,0.02,front));
    col = mix(col,c2, (1.0-smoothstep(0.0,0.055,abs(front))) * smoothstep(0.0,0.15,p_heat));
    float dist = (cap+r)/r;
    vec3 face = mix(c2, c0, 0.36+0.21*sin(17.0*dist+0.65*y));
    face *= 0.88-0.52*smoothstep(0.58,0.67,dist);
    if (p_match > 0.5) {
      cap = length(vec2((b.x-l)*0.76,b.y)) - r*2.0;
      d = min(d,cap);
      face = mix(c1, c0, 0.24 + 0.54*smoothstep(-1.0,1.0,y));
      face = mix(face,coal,smoothstep(0.04,0.36,p_heat));
    }
    col = mix(col, face, fillw(cap, r));
    return vec4(inked(col,d*3.2),fillw(d,r));
  }`,
});

export const rewindFlame = defineShape({
  name: 'rewind-flame',
  about: 'Nested tongues of fire curling down toward a shrinking bed of coals.',
  params: { heat: 1, height: 1, width: 1, sway: 1, phase: 0, root: 0, wick: 0, inner: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = max(0.001,p_height*p_heat);
    float w = max(0.001,p_width*sqrt(p_heat));
    float t = p_phase;
    float v = (uv.y-p_root)/h;
    float x = uv.x/w;
    float bend = p_sway*(0.19*sin(7.0*v+t) + 0.11*sin(12.0*v+t*1.31));
    x -= (0.15+v)*bend;
    float d = 1000.0;
    for(int j=0;j<3;j++) {
      float s = float(j)-1.0;
      float f = 1.0 - abs(s)*(0.39+0.11*s) + 0.065*sin(t*1.37+s*2.0);
      float y = v / f;
      float shift = s*(0.59+0.23*y) + p_sway*0.12*sin(5.0*y+t+s*3.0);
      float breadth = (0.62-0.21*abs(s)) * (1.0-0.78*clamp(y,0.0,1.0));
      float z = length(vec2((x-shift)/breadth, (y-0.42)/0.56))-1.0;
      if (j==1 || p_wick<0.5) { d = min(d,z); }
    }
    float edge = d * min(0.26*h,0.36*w);
    vec3 col = mix(c0,c1,smoothstep(-0.9,-0.09,d+0.2*v));
    col = mix(col,c2,(1.0-smoothstep(0.01,0.57,v))*0.75);
    float haze = halo(max(0.0,edge),0.155*min(w,h)) * 0.35 * EDGE;
    return vec4(inked(col,edge*3.0),max(fillw(edge,min(h,w)*0.31),haze));
  }`,
});
