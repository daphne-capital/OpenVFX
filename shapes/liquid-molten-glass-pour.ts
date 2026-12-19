import { defineShape } from '../core/define.ts';

// A curved sheet drawn from the lip down to the narrow point of separation.
export const glassFeed = defineShape({
  name: 'glass-feed',
  about: 'A curling pour with a folded lip, travelling reflections and a contracting neck.',
  params: { bend: 0.6, breadth: 0.24, phase: 0, tilt: 0, pinch: 1, heat: 1, feed: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((0.87 - uv.y) / 1.73, 0.0, 1.0);
  float q = 1.0 - t;
  float axis = p_bend * (0.5 - q*q*(1.55 - 0.55*q)) + p_tilt * q;
  float wave = sin(12.0*t - 6.283185*p_phase);
  float neck = smoothstep(0.72, 0.99, t);
  float w = p_breadth * (0.43 + 0.57*q*q + 0.05*wave) * mix(1.0,p_pinch,neck);
  float x = (uv.x - axis) / max(0.001, w);
  float sides = abs(uv.x-axis) - w;
  float cap = max(uv.y + 0.86 - 1.73*p_feed + 0.048*x*x, -uv.y - 0.86);
  float d = min(max(sides,cap),0.0) + length(max(vec2(sides,cap),vec2(0.0)));
  float stripe = x + 0.39 + 0.085*wave;
  vec3 body = mix(c1,c0,1.0-smoothstep(0.48,1.0,abs(x+0.09)));
  body = mix(body,c2,0.68*(1.0-smoothstep(0.04,0.53,abs(x-0.29+wave*0.08))));
  body = mix(body,c2,1.0-smoothstep(0.055,0.15,abs(stripe)));
  body = mix(body,c2,0.8*(1.0-smoothstep(0.0,0.036,abs(uv.y-0.825+0.045*x*x))));
  float a = max(fillw(d,0.32),EDGE*0.42*p_heat*halo(max(d,0.0),0.105));
  return vec4(inked(body,d*2.8),a);
}`,
});

export const pourPearl = defineShape({
  name: 'pour-pearl',
  about: 'A glass drop with a pulled tip, reflected window and a bright lower caustic.',
  params: { pull: 0, shine: 1, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * 1.32;
  p.x *= 1.0 + p_pull * max(0.0,p.y+0.15);
  float r = length(p);
  float d = r - 0.78;
  float shade = smoothstep(0.26,0.79,length(p+vec2(0.12,0.14)));
  vec3 col = mix(c0,c1,shade);
  float crescent = abs(length(p-vec2(0.08,-0.12))-0.52);
  float lens = (1.0-smoothstep(0.01,0.115,crescent))*smoothstep(0.02,0.46,p.x-p.y);
  vec2 h = rot2(-0.61)*(p-vec2(-0.29,0.36));
  float glint = 1.0-smoothstep(0.095,0.17,length(h*vec2(0.63,1.25)));
  float dotLight = 1.0-smoothstep(0.038,0.085,length(p-vec2(0.08,0.49)));
  col = mix(col,c2,clamp((0.75*lens+glint+dotLight)*p_shine,0.0,1.0));
  float a = max(fillw(d,0.55),EDGE*0.55*p_heat*halo(max(d,0.0),0.19));
  return vec4(inked(col,d),a);
}`,
});
