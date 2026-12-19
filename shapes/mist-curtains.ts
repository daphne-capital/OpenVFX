import { defineShape } from '../core/define.ts';

// Work from the head of the fabric down. Its inner edge travels farther than
// the selvedge as the folds gather, then the free end fans back out.
export const curtainPanel = defineShape({
  name: 'mist-curtain-panel',
  about: 'A gathered panel with travelling pleats and a double stitched hem.',
  params: { phase: 0, offset: 1, folds: 5, gather: 0.65, breeze: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  float phase = p_phase + sign(uv.x)*p_offset;
  float t = clamp((0.82 - uv.y) / 1.6, 0.0, 1.0);
  float gather = p_gather * smoothstep(0.0, 0.65, t) * (1.0 - smoothstep(0.65, 1.08, t));
  float wave = sin(phase - 5.8*t) + 0.27*sin(2.0*phase - 10.0*t);
  float drift = p_breeze * t * wave;
  float w = 0.565 - 0.48*gather + 0.04*t;
  float centre = -0.18 + 0.72*gather + 0.2*t + drift;
  float x = (abs(uv.x)*1.90 - 0.86 - centre) / w;
  float pleat = (x+1.0)*3.141593*p_folds + 0.5*sin(x*4.3 + t*3.1) + 1.9*drift;
  float ridge = cos(pleat);
  float top = 0.82 + 0.017*ridge;
  float hem = -0.76 - 0.034*ridge + 0.27*sin(x*3.2 + phase)*p_breeze + 0.044*x;
  float edge = (abs(x)-1.0)*w;
  float d = max(edge, max(uv.y-top, hem-uv.y));
  float light = 0.46 + 0.38*ridge + 0.13*sin(pleat*2.0) - 0.13*x + 0.09*sin(4.0*t);
  float shine = smoothstep(0.62, 1.06, light);
  if (EDGE < 0.2) {
    shine = step(0.78, light)*0.74;
    light = 0.12 + 0.75*step(0.36, light);
  }
  vec3 silk = mix(mix(c1, c0, clamp(light, 0.0, 1.0)), c2, shine);
  float border = min(abs(uv.y-hem-0.048), abs(edge+0.046));
  float trim = max(stroke(border, 0.019), stroke(uv.y-hem-0.083, 0.009));
  silk = mix(silk, c2, trim*0.88);
  float belt = abs(uv.y + 0.21 - x*0.035);
  silk = mix(silk, mix(c2, c1, smoothstep(0.012,0.049,belt)), fillw(belt-0.051, 0.08));
  float alpha = EDGE < 0.2 ? 1.0 : 0.79 + 0.16*ridge + 0.05*trim;
  return vec4(inked(silk, d*1.75), fillw(d, 0.26)*alpha);
}`,
});

export const curtainSwag = defineShape({
  name: 'mist-curtain-swag',
  about: 'A shallow cascade of folded fabric slung between the two upper corners.',
  params: { sag: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.92;
  float dip = max(0.0, 1.0-x*x);
  float top = 0.72 - 0.15*dip;
  float bottom = 0.29 - p_sag*dip;
  float y = (uv.y-0.68)*4.0;
  float t = (top - y) / (top-bottom);
  float d = max(abs(uv.x)-0.92, max(y-top,bottom-y)*0.25);
  float ridge = 0.5+0.5*cos(16.0*t + x*x*1.6);
  if (EDGE < 0.2) ridge = step(0.46, ridge);
  vec3 velvet = mix(c1,c0,0.15+0.83*ridge);
  velvet = mix(velvet,c2,max(stroke(t-0.9,0.08),stroke(t-0.12,0.05)));
  return vec4(inked(velvet,d*1.9),fillw(d,0.22));
}`,
});

export const curtainMist = defineShape({
  name: 'mist-curtain-fog',
  about: 'An elongated fog bank with turbulent wisps peeled off by a cross breeze.',
  params: { phase: 0, curl: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 turn = vec2(cos(p_phase),sin(p_phase));
  vec2 q = vec2(uv.x*4.6,uv.y*1.5) + turn*0.76;
  float n = fbm(q + 0.48*vec2(sin(q.y*3.0),cos(q.x*2.0)));
  float roll = sin(uv.x*8.0+p_phase) + 0.48*sin(uv.x*17.0-p_phase);
  float y = uv.y + p_curl*(n-0.5)*0.58 + 0.12*roll;
  float d = length(vec2(uv.x*0.83,y*0.87)) - 0.55 + 0.18*(0.5-n);
  float mist = 1.0-smoothstep(-0.48,0.22,d);
  vec3 fog = mix(c0,c1,smoothstep(0.22,0.74,n));
  fog = mix(fog,c2,smoothstep(0.46,0.87,n+0.18*y));
  if (EDGE < 0.2) {
    float bank = length(vec2(uv.x*0.72, (uv.y+0.12*roll)*0.92)) - 0.41;
    bank += p_curl*0.13*sin(uv.x*21.0+p_phase+uv.y*2.0);
    vec3 crest = mix(c1,c2,step(0.07,y+0.1*sin(uv.x*13.0-p_phase)));
    return vec4(inked(crest,bank*2.0),fillw(bank,0.24));
  }
  return vec4(fog,mist*(0.28+0.7*n));
}`,
});
