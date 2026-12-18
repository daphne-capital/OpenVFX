import { defineShape } from '../core/define.ts';

export const streetPool = defineShape({
  name: 'street-pool',
  about: 'Scalloped wet pavement with broken slivers of light and two offset rain impacts.',
  params: { rings: 0, phase: 0, rough: 1, radius: 0.3, motion: 1, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase * 6.2831853;
  vec2 q = uv + vec2(0.047*sin(uv.y*6.0+PLAY*5.0), 0.052*sin(uv.x*8.0+PLAY*4.0));
  float bank = length(q * vec2(1.0,1.06)) - 0.865;
  bank += p_rough * (0.082*(vnoise(uv*vec2(6.0,10.0)+PLAY*8.0)-0.5)
                  + 0.051*(vnoise(uv*vec2(12.0,28.0))-0.5));
  float water = fillw(bank,0.22);
  if (p_rings > 0.5) {
    float arcs = 0.0;
    for (int i=0; i<2; i++) {
      vec2 site = i==0 ? vec2(-0.33+p_drift,-0.39) : vec2(0.35-p_drift,0.37);
      vec2 v = (uv-site)*vec2(1.0,1.53);
      float age = fract(p_phase+float(i)*0.47);
      float r = p_radius*(1.0-(1.0-age)*(1.0-age));
      float w = max(0.024,PIXEL*0.74)*smoothstep(0.0,0.08,age)*(1.0-smoothstep(0.54,1.0,age));
      float dist = length(v);
      float d = min(abs(dist-r),abs(dist-r*0.71)+0.005);
      float line = fillw(d-w,0.035)*smoothstep(0.0,0.005,w);
      arcs = max(arcs,line*smoothstep(0.13,0.45,abs(v.y)/max(dist,0.001)));
    }
    return vec4(mix(c0,c1,smoothstep(-0.1,0.6,uv.y)),arcs*water);
  }
  float y = uv.y + 0.024*sin(7.0*uv.x+uv.y*15.0+t)*p_motion;
  float streak = vnoise(vec2(uv.x*4.0+PLAY*7.0, y*24.0));
  float fringe = smoothstep(0.32,0.66,abs(uv.y));
  float bands = 0.5+0.5*cos(uv.x*18.0+streak*1.8+sin(t)*0.4*p_motion);
  float rim = (1.0-smoothstep(0.012,0.047,abs(bank+0.027))) * smoothstep(0.25,0.7,streak);
  float shine = max(rim,smoothstep(0.62,0.83,streak)*fringe);
  vec3 base = c0*(0.24+0.39*streak)+c1*(0.06+0.22*bands)*(1.0-fringe);
  vec3 col = mix(base,mix(c1,c2,bands),shine);
  return vec4(inked(col,bank*2.4),water);
}`,
});

export const wetLetters = defineShape({
  name: 'wet-letters',
  about: 'Upside-down neon tubes with uneven horizontal displacement across successive wave crests.',
  params: { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0, h: 0, count: 4, bend: 1, weight: 1, height: 1, phase: 0, frequency: 1 },
  glsl: `float tube(vec2 v, vec2 a, vec2 b, float mask, float bit) {
  vec2 ab = b-a;
  float u = clamp(dot(v-a,ab)/dot(ab,ab),0.0,1.0);
  return length(v-a-u*ab) + 3.0*(1.0-mod(floor(mask/bit),2.0));
}
vec4 shape(vec2 uv) {
  float t = 6.2831853*p_phase+PLAY*6.0;
  float wave = uv.y*15.0*p_frequency+uv.x*2.4;
  float crest = sin(wave-t)+0.47*sin(wave*2.37+t*2.0)+0.24*sin(wave*4.7-t*3.0);
  float pitch = min(0.334,1.34/p_count);
  vec2 q = uv + p_bend*vec2(0.078*pitch*crest,0.014*sin(uv.x*14.0+wave-t));
  float cell = q.x/pitch+p_count*0.5;
  float ix = clamp(floor(cell),0.0,p_count-1.0);
  float mask = ix<4.0 ? (ix<2.0 ? (ix<1.0?p_a:p_b) : (ix<3.0?p_c:p_d))
                      : (ix<6.0 ? (ix<5.0?p_e:p_f) : (ix<7.0?p_g:p_h));
  vec2 v = vec2(cell-ix-0.5, q.y/(0.58*p_height*sqrt(pitch/0.334)));
  vec2 tl=vec2(-0.30,-0.50), tr=vec2(0.30,-0.50), ml=vec2(-0.30,0.0), mr=vec2(0.30,0.0);
  vec2 bl=vec2(-0.30,0.50), br=vec2(0.30,0.50), mid=vec2(0.0);
  float d = tube(v,tl,tr,mask,1.0);
  d = min(d,tube(v,tr,mr,mask,2.0));
  d = min(d,tube(v,mr,br,mask,4.0));
  d = min(d,tube(v,bl,br,mask,8.0));
  d = min(d,tube(v,ml,bl,mask,16.0));
  d = min(d,tube(v,tl,ml,mask,32.0));
  d = min(d,tube(v,ml,mr,mask,64.0));
  d = min(d,tube(v,tl,mid,mask,128.0));
  d = min(d,tube(v,vec2(0.0,-0.5),mid,mask,256.0));
  d = min(d,tube(v,tr,mid,mask,512.0));
  d = min(d,tube(v,bl,mid,mask,1024.0));
  d = min(d,tube(v,vec2(0.0,0.5),mid,mask,2048.0));
  d = min(d,tube(v,br,mid,mask,4096.0));
  d = min(d,tube(vec2(abs(v.x),v.y),tr,vec2(0.0,0.5),mask,8192.0));
  float thick = max(0.094*p_weight,PIXEL*1.1);
  float body = fillw(d-thick,0.19);
  float light = EDGE*0.78*halo(max(0.0,d-thick),0.22);
  float split = smoothstep(0.65,1.22,crest)*min(p_bend,1.0);
  vec3 glass = mix(c0,c2,0.22+0.72*split);
  float luminance = 0.21*c1.r + 0.72*c1.g + 0.07*c1.b;
  vec3 hot = mix(1.65*c2+0.75*c0,c1,smoothstep(0.38,0.8,luminance));
  vec3 col = mix(glass,hot,1.0-smoothstep(0.04,thick,d));
  return vec4(col,max(body,light));
}`,
});
