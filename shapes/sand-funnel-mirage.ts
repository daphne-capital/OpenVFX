import { defineShape } from '../core/define.ts';

// Height follows the turning sand, while the centreline bends independently of the spin.
export const duneSpindle = defineShape({
  name: 'dune-spindle',
  about: 'A hollow sand funnel with an elliptical lip and torn, curling strata.',
  params: { turn: 0, bend: 0.1, phase: 0, flare: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp((uv.y + 0.91) / 1.63, 0.0, 1.0);
  float lean = p_bend * h * sin(5.5*h + p_phase);
  float x = uv.x - lean;
  float r = 0.077 + 0.58*h*h + p_flare*0.16*(1.0-h);
  float a = x / r;
  float z = sqrt(max(0.0, 1.0-a*a));
  float y = uv.y + 0.14*z*h - 0.12*x;
  float t = y*20.0 - p_turn + 1.9*a;
  vec2 flow = vec2(a*2.8 - p_turn*0.38, y*9.0 - p_turn*0.42 + a);
  float drift = vnoise(flow + PLAY*8.0);
  float sand = vnoise(flow*4.1);
  float ridge = sin(t + drift*2.6 + 0.32*sin(2.7*t));
  float side = abs(x) - r + (0.046 + 0.05*h)*(drift-0.53) - 0.031*ridge;
  float lip = length(vec2(x/0.666, (uv.y-0.72-0.12*x)/0.164));
  float body = max(max(side, uv.y-0.72-0.12*x), -0.91-uv.y);
  float d = min(body, (lip-1.0)*0.16);
  float split = ridge + 0.75*drift + 0.42*sand;
  d = max(d, min((-0.23-split)*0.071, (0.78-lip)*0.12));
  float band = smoothstep(-0.55,0.65,ridge+0.46*a+0.55*(sand-0.5));
  vec3 col = mix(c1,c0,band);
  col = mix(col,c2,smoothstep(0.67,1.12,ridge+0.55*a+0.33*(sand-0.5)));
  col = mix(col,c1,1.0-smoothstep(0.62,0.83,lip));
  col = mix(col,c2,(1.0-smoothstep(0.03,0.16,abs(lip-0.84)))*smoothstep(-0.1,0.58,h));
  return vec4(inked(col,d*2.2),fillw(d,0.17));
}`,
});
