import { defineShape } from '../core/index.ts';

// Comb several overlapping rows of curved locks outwards from the crown.
export const rainPelt = defineShape({
  name: 'rain-pelt',
  about: 'A bowed ridge of fur with staggered, pointed locks and wet guard hairs.',
  params: { comb: 0.16, depth: 0.7, ripple: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y + 0.28*x*x;
    float side = smoothstep(-0.52,0.52,x);
    float flow = (side*2.0-1.0)*p_comb;
    float ridge = 0.31 - 0.12*x*x;
    float t = (ridge-y)/p_depth;
    float bend = smoothstep(0.0,0.76,t);
    float combed = x - 0.65*flow*bend + (p_ripple*sin(8.0*x+6.28318*U)+0.026*sin(x*14.0+PLAY*5.0))*bend;
    float edge = abs(x) - 0.92 + 0.18*t*t + 0.035*sin(t*24.0+x*8.0);
    float guard = combed*13.0 + 0.7*sin(9.0*x) + PLAY;
    float point = abs(fract(guard)-0.5)*2.0;
    float top = -t - 0.15*point - 0.055*sin(17.0*x);
    float d = max(edge,top);
    vec3 coat = c0;
    float endLock = 0.0;
    for (int i=0;i<3;i++) {
      float row = float(i);
      float key = combed*(8.0+2.4*row)+0.48*row+PLAY+0.28*sin(combed*16.0+row);
      float v = fract(key);
      float tuft = abs(v-0.5)*2.0;
      float grain = hash21(vec2(floor(key),row+PLAY));
      float tip = 0.23+0.24*row+(0.27+0.24*grain)*(1.0-tuft) - 0.19*x*x;
      float line = t-tip;
      float stria = 0.5+0.5*sin(key*18.85 + 2.0*t);
      vec3 fibre = mix(c0,c1,0.13+0.62*grain+0.19*stria);
      fibre = mix(fibre,c2,0.57*smoothstep(0.62,0.96,v));
      fibre *= 0.59+0.37*smoothstep(-0.33,-0.03,line);
      if (i==0) coat = fibre;
      if (i>0) coat = mix(coat,fibre,smoothstep(-0.015,0.03,t-endLock));
      endLock = tip;
    }
    d = max(d,(t-endLock)*p_depth);
    coat = mix(coat,c2,0.76*(1.0-smoothstep(0.0,0.085,abs(top))));
    return vec4(inked(coat,d),fillw(d,0.14));
  }`,
});

export const rainGlint = defineShape({
  name: 'rain-glint',
  about: 'A needle-pointed flash and a smaller pair of diagonal rays at a wet tip.',
  params: { pinch: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = (q.x*q.y-p_pinch*0.18)+0.055*dot(q,q);
    vec2 a = abs(vec2(uv.x+uv.y,uv.y-uv.x))*0.7071;
    float ray = max(a.x*0.16+a.y,a.y*0.16+a.x);
    float fine = min(a.x,a.y) + 0.13*ray - 0.062;
    float edge = min(d,fine);
    return vec4(mix(c0,c1,smoothstep(0.08,0.47,length(q))),fillw(edge,0.05));
  }`,
});
