import { defineShape } from '../core/index.ts';

// Shallow cabinet projection: each tread has a bright top, a cut end and a recessed riser.
export const stairFlight = defineShape({
  name: 'pebble-stair-flight',
  about: 'Five descending stone steps with bevelled edges and cut ends.',
  params: { span: 2.6, run: 0.88, rise: 0.48, depth: 0.32, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pt = uv * p_span;
    float along = pt.x + p_depth*0.5;
    float slope = pt.y + 0.18 + p_depth*0.27 + along*p_rise/p_run;
    float beam = max(abs(along)-2.32*p_run, abs(slope+0.92*p_rise)-0.43*p_rise*p_reveal);
    beam = max(beam,-3.0*p_rise-0.18-p_depth*0.27-pt.y);
    vec4 paint = vec4(inked(c1*0.64,beam/p_span),fillw(beam/p_span,0.15));
    for (int i = 0; i < 5; i++) {
      float n = float(i) - 2.0;
      vec2 q = pt - vec2(n * p_run, -n * p_rise - 0.18);
      float h = p_rise * p_reveal;
      float w = 0.5 * p_run * p_reveal;
      float z = p_depth * p_reveal;
      float v = clamp((q.x-w)/max(z,0.001), -0.5, 0.5);
      float a = clamp(q.y/max(z*0.54,0.001), -0.5, 0.5);
      float top = max(abs(q.x-z*a)-w, abs(q.y)-z*0.27);
      float side = max(abs(q.x-w)-z*0.5, abs(q.y+h*0.5-v*z*0.54)-h*0.5);
      float face = max(abs(q.x+z*0.5)-w, abs(q.y+h*0.5+z*0.27)-h*0.5);
      float d = min(top,min(side,face));
      float lip = q.y+z*0.27;
      vec3 col = mix(c1,c0,0.16 + 0.26*(1.0+lip/max(h,0.001)));
      if (side < face) col = c1*0.56;
      if (lip > -0.055 && face < side) col = mix(c0,c2,0.36);
      if (top <= 0.0) col = mix(c0,c2,0.34 + 0.22*a);
      if (abs(lip) < 0.012 && face <= 0.0) col = c2;
      float chip = abs(q.x+z*0.5+w*0.44+lip*0.45+0.065*sin(7.0*n));
      if (face < 0.0 && chip < 0.018 && lip > -0.15) col *= 0.58;
      float mask = fillw(d/p_span,0.1);
      paint.rgb = mix(paint.rgb,inked(col,d*2.2/p_span),mask);
      paint.a = max(paint.a,mask);
    }
    return paint;
  }`,
});

export const skippingPebbles = defineShape({
  name: 'skipping-pebbles',
  about: 'Faceted tumbling stones or round luminous balls with staggered hops and a final short rebound.',
  params: { span: 2.6, run: 0.88, rise: 0.48, radius: 0.12, count: 5, jump: 0.62, phase: 0, delay: 2, roundness: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pt = uv * p_span;
    vec4 paint = vec4(0.0);
    for (int i = 0; i < 8; i++) {
      float j = float(i);
      float enabled = 1.0-step(p_count,j);
      float lane = j/max(1.0,p_count-1.0);
      float r = fract(PLAY*2.37 + j*0.618 + 0.14);
      float time = p_phase - lane*p_delay;
      enabled *= step(-0.849,time);
      float hop = min(4.0,floor(time));
      float t = clamp(time-hop,0.0,1.0);
      float arc = 4.0*t*(1.0-t);
      float end = clamp(time-4.0,0.0,1.0);
      float travel = clamp(time,0.0,4.0);
      float x = (travel-2.0)*p_run + (j < 0.5 ? 0.0 : (r-0.5)*p_run*0.48);
      x += p_run*0.3*min(time,0.0);
      float rest = p_count < 1.5 ? 0.16 : (0.5-lane)*0.74;
      x = mix(x,(2.0+rest)*p_run,end);
      float height = p_jump*(0.8+0.4*r);
      float y = (2.0-travel)*p_rise-0.18;
      y += time < 0.0 ? height*(1.0-t*t) : height*arc*(hop < 4.0 ? 1.0 : 0.26);
      if (p_calm > 0.5) {
        float seat = mod(j+2.0,5.0)-2.0;
        x = seat*p_run+(r-0.5)*0.3;
        y = -seat*p_rise-0.18+arc*height*0.09;
      }
      float rad = p_radius*mix(0.72+0.48*r,1.0,p_roundness)*smoothstep(-0.85,-0.58,time);
      vec2 q = (pt-vec2(x,y+rad))/max(rad,0.001);
      enabled *= 1.0-step(10.0,dot(q,q));
      float spin = (r*6.28 - (travel+end*0.23)*4.0)*(1.0-p_calm);
      vec2 f = rot2(spin)*q;
      float cut = max(max(abs(f.x+0.16*f.y)-0.95,abs(f.y)-0.8),max(abs(f.x+f.y)-1.25,abs(f.x-f.y)-1.18));
      float d = mix(cut,length(q)-1.0,p_roundness);
      float facet = step(0.12, f.x*0.65-f.y);
      vec3 rock = mix(mix(c0,c1,0.22+0.44*r),c1,facet);
      if (f.y+f.x*0.36>0.29) rock = c2;
      if (q.y-q.x>0.74) rock = mix(rock,c2,0.72);
      vec3 ball = mix(c2,c0,smoothstep(0.0,1.26,length(q+vec2(0.27,-0.27))));
      vec3 col = mix(rock,ball,p_roundness);
      float body = fillw(d*rad/p_span,rad/p_span);
      float aura = p_roundness*0.55*halo(max(0.0,d),1.7);
      float coverage = enabled*max(body,aura);
      paint.rgb = mix(paint.rgb,mix(c0,inked(col,d*0.42),body),coverage);
      paint.a = max(paint.a,coverage);
    }
    return paint;
  }`,
});
