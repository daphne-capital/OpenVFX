import { defineShape } from '../core/define.ts';

export const rainBark = defineShape({
  name: 'rain-bark',
  about: 'A fluted trunk with a knot in the grain and a spreading foot.',
  params: { lean: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x - p_lean*y - 0.07*sin(4.4*y);
  float width = 0.53 - 0.095*y + 0.26*smoothstep(0.57,0.95,-y);
  float r = length(vec2((x+0.13)*1.7,(y-0.13)*4.3));
  float grain = x + 0.052*sin(y*8.0+3.0*x) + 0.14*sin(6.0*x+0.5)*exp(-2.5*r*r);
  float ridge = sin(grain*23.0+sin(7.0*y+x*5.0));
  float cap = abs(y+0.04*x+0.019*sin(7.0*x)+0.005*ridge)-0.92;
  float d = max(abs(x)-width+0.026*ridge,cap*3.0);
  float lightSide = 1.0-smoothstep(-0.55,0.35,x);
  float lightness = 0.08+0.32*lightSide+0.12*ridge;
  lightness *= 1.0-0.65*stroke(r-0.35,0.09);
  vec3 bark = mix(c0,c1,clamp(lightness,0.0,1.0));
  bark = mix(bark,c2,0.32*lightSide*smoothstep(0.82,1.0,ridge));
  return vec4(inked(bark,d),fillw(d,0.4));
}`,
});

export const rainBlade = defineShape({
  name: 'rain-blade',
  about: 'A folded leaf with curved secondary veins and a sliding reflection on the wet side.',
  params: { side: 1, bend: 0, bow: 0.3, breadth: 0.4, sheen: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x*p_side;
  float t = clamp(0.5+x/1.84,0.0,1.0);
  float arc = 4.0*t*(1.0-t);
  float y = uv.y-p_bend*(t-0.5)-p_bow*arc;
  float w = p_breadth*pow(arc,0.78)*(1.15-0.45*t);
  float d = max(abs(x)-0.92,abs(y)-w);
  float h = abs(y)/max(w,0.02);
  float ribs = abs(fract(4.6*t-0.6*h*h-0.23*h)-0.5);
  float vein = stroke(y,0.027)*(1.0-t) + (1.0-smoothstep(0.014,0.053,ribs))*arc*(1.0-h)*0.47;
  vec3 blade = mix(c1,c0,0.24+0.68*smoothstep(-0.035,0.03,y));
  blade = mix(blade,c2,clamp(0.24*h+0.78*vein,0.0,1.0));
  float shine = length(vec2((t-p_sheen)*4.5,(y-0.54*w)*14.0));
  blade = mix(blade,c2,0.85*(1.0-smoothstep(0.45,1.0,shine)));
  return vec4(inked(blade,d),fillw(d,0.34));
}`,
});
