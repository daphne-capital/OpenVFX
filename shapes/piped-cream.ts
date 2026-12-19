import { defineShape } from '../core/define.ts';

/** Successive turns of a piping bag, seen from a little above the counter. */
export const pipedCream = defineShape({
  name: 'piped-cream',
  about: 'Three fluted folds and a curled tip, with a separate mask for powder caught on their upper lips.',
  params: { dust: 0, coverage: 0, lean: 0.1, spread: 0.7, grain: 1, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float edge = 2.0;
  float lightness = 0.0;
  float lip = 0.0;
  for (int i = 0; i < 3; i++) {
    float j = float(i);
    float w = 0.93 - 0.204*j;
    float x = (uv.x - p_lean*j*0.26)/w;
    float y = (uv.y + 0.54 - 0.405*j - 0.12*x*x - (0.07 - 0.055*j)*x)/(0.34 - 0.025*j);
    float d = (length(vec2(x,y))-1.0)*(0.34-0.025*j);
    float f = smoothstep(-0.01,0.01,edge-d);
    float fold = 0.52 + 0.28*y - 0.16*x + 0.11*sin(8.0*y + 1.5*x);
    lightness = mix(lightness,fold,f);
    lip = mix(lip,smoothstep(-0.36,0.52,y),f);
    edge = min(edge,d);
  }
  float h = clamp((uv.y - 0.32)/0.58,0.0,1.0);
  float curl = uv.x - p_lean - 0.14*sin(4.1*h) + 0.12*h*h;
  float tip = max(abs(curl) - 0.32*pow(1.0-h,1.2),max(0.32-uv.y,uv.y-0.90));
  float tipBlend = smoothstep(0.32,0.56,uv.y)*smoothstep(-0.02,0.03,-tip);
  lightness = mix(lightness,0.68 - curl*1.8 + 0.13*sin(24.0*curl + 3.0*h),tipBlend);
  lip = mix(lip,0.88,tipBlend);
  edge = min(edge,tip);
  if (p_dust > 0.5) {
    vec2 grid = rot2(0.43)*(uv*vec2(20.0,13.0)/p_grain) + PLAY*13.0;
    grid.y += 0.36*sin(grid.x*0.87);
    vec2 cell = floor(grid);
    float order = hash21(cell+3.1);
    vec2 centre = 0.24 + 0.52*vec2(hash21(cell),hash21(cell+18.4));
    float r = length(fract(grid)-centre);
    float band = 1.0-smoothstep(p_spread*0.65,p_spread+0.13,abs(uv.x-p_drift));
    float arrival = order*0.68 + 0.16*(0.9-uv.y);
    float amount = clamp((p_coverage - arrival)*6.0,0.0,1.0)*lip*band;
    float spot = (r - amount*(0.21 + 0.25*hash21(cell+9.0)))*0.065;
    vec3 powder = mix(c0,c1,order)*mix(0.18,0.52,hash21(cell+7.0));
    return vec4(powder,fillw(max(edge,spot),0.022)*smoothstep(0.0,0.1,amount));
  }
  float shade = clamp(lightness,0.0,1.0);
  vec3 icing = mix(mix(c2,c1,smoothstep(0.0,0.55,shade)),c0,smoothstep(0.38,0.90,shade));
  return vec4(inked(icing,edge*1.8),fillw(edge,0.14));
}`,
});
