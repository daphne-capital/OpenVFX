import { defineShape } from '../core/define.ts';

// Shallow perspective: the short ends carry the warp threads past the binding.
export const tuftedRug = defineShape({
  name: 'tufted-rug',
  about: 'A short-pile rug with woven lozenges, a selvedge and loose end tassels.',
  params: { nap: 0.05, yarn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float v = uv.y / 0.82;
  float x = (uv.x - 0.067*v) / (0.805 - 0.073*v);
  vec2 q = vec2(x, v);
  vec2 a = abs(q);
  float seed = p_yarn * 8.0;
  float fibre = hash21(floor(vec2(x*74.0-v*1.6, v*15.0)) + seed);
  float tips = p_nap*(fibre-0.5);
  float rim = max(a.x-1.0, (a.y-1.0-tips)*0.48);
  float row = v*8.0;
  float id = floor(row+0.5);
  float lengthwise = a.x-1.0;
  float twist = hash21(vec2(id+seed,sign(x)));
  float strand = abs(row-id+lengthwise*(twist-0.5)*4.0);
  float tassel = max(max(lengthwise-0.124-0.053*twist, -lengthwise-0.04),
                     max((strand-0.29)*0.057, (abs(id)-7.5)*0.06));
  float d = min(rim,tassel);
  float band = min(1.0-a.x,(1.0-a.y)*0.48);
  float stripe = 1.0-smoothstep(0.012,0.022,abs(band-0.062));
  float hem = 1.0-smoothstep(0.008,0.014,abs(band-0.112));
  vec2 loom = vec2(x*3.0, v*1.54);
  float diam = abs(fract(loom.x+0.5)-0.5)*2.0+abs(loom.y);
  float motif = (1.0-smoothstep(0.68,0.73,diam)) + (1.0-smoothstep(0.037,0.08,abs(diam-0.89)));
  vec3 base = mix(c1,c0,0.16+0.13*fibre);
  vec3 thread = mix(c0,c2,0.27+0.32*fibre);
  vec3 cloth = mix(base,thread,clamp(motif,0.0,1.0)*step(0.125,band));
  if (diam < 0.37 && band > 0.125) cloth = mix(c1,c2,0.2);
  cloth = mix(cloth,c2,max(stripe,hem));
  if (lengthwise > 0.0) cloth = mix(c0,c2,0.35+0.4*twist);
  float weave = sin(91.0*v+sin(x*205.0))*0.05;
  cloth *= 0.48+0.17*fibre+weave;
  return vec4(inked(cloth,d*3.8),fillw(d,0.045));
}`,
});
