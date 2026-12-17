import { defineShape } from '../core/index.ts';

// One cross-section of a rolling bank. The wisps and the lights use the same
// folded coordinates as the gas, so changes in swell never detach the lights.
export const gasFold = defineShape({
  name: 'gas-fold',
  about: 'A rolling bank of gas, its curling front edge or the lights on that edge.',
  params: { phase: 0, fold: 0.12, layer: 0, count: 7, travel: 0, grain: 0.04, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_phase;
  float x = uv.x;
  float s = p_seed + 6.2831853*PLAY;
  float roll = 5.4*x + s + t;
  float crest = p_fold * (sin(roll) + 0.47*sin(11.0*x - t + s));
  float y = uv.y * 1.78 - crest;
  float billow = 0.39 + 0.18*cos(8.5*x - t + s) + 0.085*sin(16.0*x + 2.0*t);
  float envelope = length(vec2(x*0.81, y*1.08)) - 0.67 + 0.11*abs(x) - 0.42*(billow-0.43);
  vec2 flow = vec2(4.7*x + s, 2.8*y) + 0.38*vec2(cos(t),sin(t));
  float smoke = fbm(flow + vec2(0.42*sin(5.0*y + t),0.54*cos(roll)));
  float d = envelope + 0.39*(smoke-0.5);
  if (p_layer < 1.5) {
    float line = y - 0.13*cos(10.0*x - t + s) - 0.08*sin(6.0*x + t);
    float vein = smoke + 0.13*cos(7.0*line + 6.0*smoke);
    float shade = smoothstep(0.31,0.79,vein);
    float rim = smoothstep(0.47,0.74,smoke - 0.18*line);
    if (p_layer > 0.5) {
      float ridge = max(d+0.035,abs(line+0.16+0.55*(smoke-0.5)) - 0.09 + 0.11*cos(9.0*x+t));
      return vec4(mix(c0,c1,shade),fillw(ridge,0.14));
    }
    vec3 gas = mix(mix(c0,c1,shade),c2,0.48*rim);
    if (EDGE < 0.2) {
      gas = mix(mix(c0,c1,step(0.54,vein)),c2,step(0.63,rim));
      return vec4(inked(gas,d),fill(d));
    }
    return vec4(gas,fill(d)*(0.35 + 0.48*shade));
  }
  // Each row has its own direction and spacing. A mark slips out behind the
  // bank at one end of its lane and resurfaces at the other.
  float lane = p_layer - 3.0;
  float drift = p_travel * (lane == 0.0 ? -1.0 : 1.0);
  float q = (x + 0.6)*p_count + drift + 1.7*lane + s;
  float body = 0.0;
  float border = 0.0;
  float light = 0.0;
  for (int i = -1; i <= 1; i++) {
    float cell = floor(q)+float(i);
    float key = hash21(vec2(mod(cell, p_count), lane+3.0+s));
    float dx = (q-cell-0.30-key*0.40)/p_count;
    float a = x-dx;
    float wave = p_fold*(sin(5.4*a+s+t)+0.47*sin(11.0*a-t+s));
    float h = lane*0.32 + 0.19*(key-0.5) + 0.10*sin(7.0*a+t+17.0*key);
    float dy = uv.y - (wave+h)/1.78;
    float pulse = 0.5 + 0.5*cos(2.0*t + 31.0*key);
    float fade = (1.0 - smoothstep(0.44,0.73,abs(a)+0.18*abs(h))) * smoothstep(0.0,0.12,-d);
    float r = p_grain*(0.66 + 0.45*key + 0.38*pulse)*fade / max(1.0,sqrt(p_count/6.0));
    float dist = length(vec2(dx*ASPECT,dy));
    float bead = dist - max(0.67*PIXEL*fade,r);
    body = max(body,fillw(bead,p_grain)*step(0.003,r));
    border = max(border,fillw(bead-max(0.012,0.46*PIXEL)*fade,p_grain)*step(0.003,r));
    light = max(light,halo(dist,2.5*p_grain)*fade);
  }
  if (EDGE < 0.2) return vec4(mix(c0,c1,body),border);
  return vec4(mix(c0,c1,body),max(body,light*0.78));
}`,
});
