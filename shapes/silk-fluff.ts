import { defineShape } from '../core/define.ts';

/** A lock of silk: crimped filaments pinch together at one end and fan out at the other. */
export const silkLock = defineShape({
  name: 'silk-lock',
  about: 'A soft tuft of brushed fibres with a narrow twist and split, curling tips.',
  params: { fan: 0.36, bend: 0.12, twist: 0, seed: 0, tint: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  // Reserve room for the soft fringe even when the lock turns edge-on and shrinks.
  uv *= 1.32;
  float t = clamp((uv.x + 0.84) / 1.68, 0.0, 1.0);
  float bow = sin(3.141593*t);
  float y = uv.y - p_bend * sin(5.4*t - 0.9) - p_twist * bow;
  float spread = p_fan * (0.12 + 0.62*bow + 0.33*smoothstep(0.12,0.78,t));
  float down = length(vec2(uv.x * 0.54, y * 0.35 / p_fan)) - 0.255;
  float d = down + 0.023*sin(23.0*uv.x + 7.0*y + p_seed);
  float gleam = 0.0;
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    float lane = (j - 3.5) / 3.5;
    float phase = 4.3*j + p_seed;
    float curl = 0.07*sin(9.0*t+phase) + 0.045*sin(15.0*t+phase*1.3);
    float strand = lane*spread + curl*(0.32 + t);
    float start = -0.72 + 0.12*cos(phase);
    float endX = 0.66 + 0.20*sin(phase*1.7);
    float along = clamp((uv.x-start)/(endX-start),0.0,1.0);
    float w = (0.139 - 0.068*abs(lane)) * sin(3.141593*along);
    float line = max(abs(y-strand) - w, max(start-uv.x,uv.x-endX));
    d = min(d,line);
    gleam = max(gleam, fillw(line+0.55*w,0.08) * (0.6 + 0.4*cos(6.0*t+phase)));
  }
  float shade = smoothstep(-0.35,0.32,y + 0.10*sin(9.0*t+p_seed));
  vec3 silk = mix(c1,c0,shade);
  silk = mix(silk,c2,clamp(p_tint + 0.38*gleam + 0.14*bow,0.0,1.0));
  float cover = max(fillw(d,0.20), EDGE*0.33*halo(max(0.0,d),0.105));
  return vec4(inked(silk,2.8*d),cover);
}`,
});
