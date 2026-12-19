import { defineShape } from '../core/define.ts';

/** A closed, asymmetrical double membrane with a line of reflected light. */
export const cellMembrane = defineShape({
  name: 'cell-membrane',
  about: 'A softly lobed cell with a granular cortex and a double refracting edge.',
  params: { phase: 0, rim: 0.055, lobes: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float r = length(uv);
  float bend = 0.046*cos(3.0*a+p_phase) + 0.026*sin(5.0*a-0.4*p_phase) + 0.019*cos(2.0*a);
  float d = r - 0.825 - p_lobes*bend;
  float depth = clamp(-d, 0.0, 1.0);
  float light = clamp(0.5 + dot(uv, vec2(-0.46,0.6)), 0.0, 1.0);
  float grain = vnoise(uv*24.0 + vec2(p_phase));
  float edge = 1.0-smoothstep(0.06,0.35,depth);
  vec3 body = mix(c1*0.48, c0, 0.025 + 0.12*light + 0.3*edge + 0.14*grain);
  float lining = stroke(d+1.65*p_rim,0.028);
  body = mix(body, c2, 0.78*lining);
  vec3 skin = mix(c0,c2,0.35+0.57*light*light);
  float glint = smoothstep(0.84,0.98,light)*stroke(d+0.5*p_rim,0.024);
  body = mix(body, mix(skin,c2,glint), fillw(-d-p_rim,0.06));
  return vec4(inked(body, d*2.0), fillw(d,0.24));
}`,
});

// One batch shares a palette. Each grain and its tapering wake are a single continuous contour.
export const cellCurrent = defineShape({
  name: 'cell-current',
  about: 'Groups of suspended grains following curved tracks around an off-centre nucleus.',
  params: { first: 0, total: 26, phase: 0, grain: 0.052, lobes: 1, settle: 0.64, sweep: 5, calm: 1, spacing: 1, depth: 0.81 },
  glsl: `vec4 shape(vec2 uv) {
  float alpha = 0.0;
  vec3 pigment = c0;
  for (int i = 0; i < 8; i++) {
    float id = p_first + 2.0*float(i);
    if (id < p_total) {
      vec2 seed = vec2(id+1.0,p_phase);
      float lane = (mod(id,3.0)+0.76*hash21(seed))/3.0;
      float start = p_phase + 6.2831853*(id+0.8*hash21(seed+3.0))/p_total;
      float sweep = p_sweep*(0.66+0.31*lane+0.08*hash21(seed+5.0));
      float stop = p_settle*(0.82+0.18*hash21(seed+7.0));
      float speed = max(0.0,1.0-U/stop);
      float a = start + sweep*(1.0-speed*speed);
      float r = 0.337 + lane*0.303 + 0.027*cos(3.0*a+p_phase)*p_lobes;
      float size = p_grain*(0.58+0.57*hash21(seed+9.0));
      vec2 axis = vec2(cos(a),sin(a));
      vec2 v = uv - vec2(-0.115,0.04)*(1.0-lane);
      // Project onto a short arc behind the head. When speed reaches zero this is just a disc.
      float tail = min(0.78,sweep*0.12*p_spacing)*speed;
      float s = clamp(-dot(v,vec2(-axis.y,axis.x))/r,0.0,tail);
      vec2 delta = v-r*vec2(cos(a-s),sin(a-s));
      delta.y *= p_depth;
      float head = length((v-r*axis)*vec2(1.0,p_depth));
      float wake = size*(0.18+0.38*speed*p_calm)*(1.0-s/max(0.001,tail));
      float d = min(head-size,length(delta)-wake);
      float cover = fillw(d,size);
      vec3 paint = mix(c1,c0,smoothstep(0.0,size,head));
      paint = mix(paint,c2,smoothstep(size,1.8*size,head));
      pigment = mix(pigment,inked(paint,d/max(size*2.0,0.01)),step(alpha,cover));
      alpha = max(alpha,cover);
    }
  }
  return vec4(pigment,alpha);
}`,
});

export const cellNucleus = defineShape({
  name: 'cell-nucleus',
  about: 'An oval nucleus with a curled inner boundary, chromatin and two unequal nucleoli.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv*1.35;
  float n = vnoise(q*3.2 + vec2(p_phase));
  float d = length(q) - 0.78 + 0.1*(n-0.5);
  vec3 col = mix(c0,c1,0.12+0.42*n);
  col = mix(col,c1,stroke(d+0.105,0.09));
  float seeds = min(length(q-vec2(-0.21,0.14))-0.245,length(q-vec2(0.27,-0.21))-0.12);
  col = mix(col,c2,fillw(seeds,0.17));
  col = mix(col,c1,fillw(seeds+0.082,0.12));
  return vec4(inked(col,d),fillw(d,0.35));
}`,
});
