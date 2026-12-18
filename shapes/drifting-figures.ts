import { defineShape } from '../core/index.ts';

// A shallow, bevelled ice shelf. The broken lines run along the upper face only.
export const winterShelf = defineShape({
  name: 'winter-shelf',
  about: 'A translucent slab of ice with a split rim, polished facets and hairline fractures.',
  params: { depth: 0.23, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float x = abs(q.x);
    float top = max(max(x-0.91, abs(q.y+0.07*q.x)-0.67),
                    max(x+0.47*abs(q.y-0.06*q.x)-1.02, abs(q.y)+0.34*x-0.84));
    float side = max(max(x-0.91, abs(q.y+0.07*q.x+0.26)-0.67),
                     max(x+0.47*abs(q.y+0.26-0.06*q.x)-1.02, abs(q.y+0.26)+0.34*x-0.84));
    float d = min(side,top)*p_depth;
    float planes = step(0.0,sin(q.x*17.0+q.y*1.8)) * 0.29 + 0.12;
    vec3 edge = mix(c1,c0,planes);
    float streak = abs(q.y+0.21*q.x-0.07*sin(6.0*q.x)-0.22);
    float sheen = 1.0-smoothstep(0.0,0.3,abs(q.x-0.18*q.y-p_shine));
    vec3 face = mix(c0,c1,clamp(0.26+q.y*0.47+0.13*sin(q.x*5.0),0.0,1.0));
    face = mix(face,c2,0.13+0.35*sheen+0.34*(1.0-smoothstep(0.0,0.09,streak)));
    float crack = abs(x - 0.61 + 0.17*q.y - 0.12*abs(q.y+0.23) + 0.12*q.x);
    float fork = abs(x - 0.61 + 0.17*q.y + 0.33*abs(q.y+0.23) + 0.12*q.x);
    if(q.y < -0.23) crack = min(crack,fork);
    float line = stroke(crack,0.019)*(1.0-smoothstep(-0.13,0.28,q.y));
    face = mix(face,c2,max(0.85*line,stroke(top*p_depth,0.016)));
    vec3 ice = mix(edge,face,fillw(top*p_depth,0.08));
    return vec4(inked(ice,d*3.5),fillw(d,0.14));
  }`,
});

export const winterVeil = defineShape({
  name: 'winter-veil',
  about: 'A bank of overlapping luminous vapour with a curling, wind-combed fringe.',
  params: { phase: 0, loft: 0.24, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2((uv.x-p_drift)*1.35,uv.y/p_loft);
    float billow = sin(4.2*q.x+p_phase);
    q.y += 0.16*billow;
    float d = length(q*vec2(1.17,1.54))-0.86;
    float left = length((q-vec2(-0.41,0.12))*vec2(1.25,1.06))-0.52;
    float right = length((q-vec2(0.32,0.20+0.08*billow))*vec2(1.32,1.0))-0.62;
    d = min(d,min(left,right));
    d += 0.06*sin(14.0*q.x+3.0*q.y+p_phase)*cos(6.0*q.y-p_phase);
    float lit = clamp(0.52+0.4*q.y+0.23*billow,0.0,1.0);
    vec3 col = mix(c1,c0,lit);
    col = mix(col,c2,0.6*(1.0-smoothstep(0.0,0.53,abs(q.y-0.12+0.1*billow))));
    if(EDGE <= 0.2) return vec4(inked(col,d*0.5),fillw(d+0.16,0.3));
    return vec4(col,halo(max(0.0,d+0.63),0.94)*fillw(d-0.23,0.46));
  }`,
});

export const winterWraith = defineShape({
  name: 'winter-wraith',
  about: 'A bowed head above a mantle with trailing sleeves and a windblown, divided hem.',
  params: { phase: 0, train: 0.3, mirror: 0 },
  glsl: `float sleeve(vec2 q, vec2 a, vec2 b, float w) {
    vec2 v = b-a;
    float t = clamp(dot(q-a,v)/dot(v,v),0.0,1.0);
    return length(q-a-t*v)-w*(1.0-0.65*t);
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv * 1.24;
    if(p_mirror > 0.5) {
      q.y = -q.y;
      q.x += 0.041*sin(37.0*q.y+p_phase);
    }
    float s = sin(p_phase);
    float t = clamp((0.34-q.y)*0.86,0.0,1.0);
    float bend = p_train*t*t*(0.84+0.16*s) + 0.048*sin(5.0*t+p_phase)*t;
    float x = q.x+bend-0.04;
    float radius = 0.137+0.18*t+0.05*cos(7.0*t+p_phase)*t;
    float hem = -0.73+0.10*sin(17.0*x+1.7*s)+0.47*abs(x);
    float cloak = max(abs(x)-radius,max(q.y-0.37+0.54*abs(x),hem-q.y));
    float head = length((q-vec2(0.099,0.565))*vec2(1.1,0.91))-0.185;
    float neck = sleeve(q,vec2(0.068,0.45),vec2(0.03,0.28),0.075);
    float arm = sleeve(q,vec2(0.13,0.22),vec2(0.32,-0.08+0.083*s),0.078);
    arm = min(arm,sleeve(q,vec2(0.315,-0.07+0.083*s),vec2(0.49,0.03+0.14*s),0.041));
    float train = sleeve(q,vec2(-0.06,0.23),vec2(-0.39,0.04-0.08*s),0.096);
    train = min(train,sleeve(q,vec2(-0.38,0.04-0.08*s),vec2(-0.47-p_train*0.63,0.14+0.11*s),0.044));
    float d = min(min(head,neck),min(cloak,min(arm,train)));
    float pleat = smoothstep(-0.03,0.04,x+0.066*sin(q.y*4.7+p_phase));
    vec3 silk = mix(c1,c0,0.35+0.4*pleat+0.19*q.y);
    silk = mix(silk,c2,clamp(0.56+0.6*q.y+0.2*pleat,0.0,1.0));
    silk = mix(silk,c2,0.82*stroke(d,0.046));
    if(p_mirror > 0.5) {
      silk = mix(c1,silk,0.42);
      d = max(d,0.022-abs(fract(q.y*4.1+0.17*s)-0.5)*0.26);
    }
    float a = fillw(d,0.28);
    if(EDGE > 0.2) a = max(a,0.33*halo(max(0.0,d),0.17));
    return vec4(inked(silk,d),a);
  }`,
});
