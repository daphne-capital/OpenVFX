import { defineShape } from '../core/define.ts';

// Work in the oblique plane of the front lip. A step is the sweep of a
// vertical rectangle along the depth vector (run, back), not a stack of bars.
export const focusStep = defineShape({
  name: 'focus-step',
  about: 'A defocused stair block with a bevel, an inset lozenge and a travelling reflection.',
  params: { half: 1, run: 0.5, back: 0.25, rise: 0.36, tilt: 0.15, blur: 0.2, focus: 1, layer: 0, shine: 0, fleck: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 box = vec2(p_half + p_run * 0.5, max(p_rise,p_back) + p_tilt*p_half) + 1.7*p_blur;
    vec2 q = uv * box;
    float x = q.x + 0.5 * p_run;
    float y = q.y + p_tilt * x;
    float h = p_back + p_tilt * p_run;
    float f = p_focus;
    float blur = p_blur * (1.0 - f);
    float w = p_half;
    float z = clamp(y / h, 0.0, 1.0);
    float across = x - p_run * z;
    float side = (x - w) * h / p_run;
    float d = max(max(-x-w, x-w-p_run), max(-p_rise-y, y-h));
    d = max(d, max(y-(x+w)*h/p_run, side-p_rise-y));
    float unit = max(box.x, box.y);
    float face = fillw(y/unit, 0.11);
    float right = fillw((w-x)/unit, 0.1) * fillw((y-side)/unit, 0.1);
    float lip = max(abs(x)-w, abs(y)-0.028);
    if (p_layer < 0.5) {
      float a = fillw(d/unit, 0.12);
      float mist = 1.0 - smoothstep(-1.6*blur-0.01, 1.6*blur+0.01, d);
      float fringe = smoothstep(-blur-0.01,0.44*blur+0.01,d);
      if (EDGE < 0.2) mist = fillw((d-0.38*blur)/unit, 0.1);
      float reflect = smoothstep(-0.42, 0.42, (across/w + p_fleck - z*0.32));
      vec3 top = mix(c0,c2,0.22 + 0.42*reflect + 0.18*(1.0-z));
      vec3 front = mix(c1,c0,0.12+0.38*clamp(-y/p_rise,0.0,1.0));
      vec3 rgb = mix(mix(top,front,face),c1*0.66,right);
      rgb = mix(rgb,c2,0.8*fillw(lip/unit,0.065));
      vec3 haze = mix(c1,c0,0.36+0.23*smoothstep(-p_rise,h,y));
      if (EDGE < 0.2) haze = mix(haze,c1*0.67,0.85*fringe);
      float inset = abs(abs(across)-0.82*w) - 0.038;
      float rails = max(inset,max(0.04-y,y-h+0.04));
      float diamond = abs(x)*0.47 + abs(y+p_rise*0.52) - p_rise*0.31;
      float trim = max(abs(y+p_rise*0.52)-0.018, max(abs(x)-0.72*w,0.29-abs(x)));
      float detail = PIXEL > 0.0 ? diamond : min(rails,min(diamond,trim));
      rgb = mix(rgb,mix(c2,c1,step(0.0,y)),fillw(detail/unit,0.05));
      return vec4(mix(haze,inked(rgb,d*2.6/unit),f),mix(mist,a,f));
    }
    if (p_shine < 0.001) return vec4(c0,0.0);
    float pin = abs(x-w*p_fleck);
    float star = min(max(pin*0.23,abs(y)),max(pin,abs(y)*0.34));
    float edge = max(abs(x)-w*p_shine,abs(y)-0.056*p_shine);
    float glint = p_layer < 1.5 ? edge : star-0.067*p_shine;
    float a = max(fillw(glint/unit,0.06),EDGE*0.62*halo(max(0.0,glint),0.11));
    return vec4(mix(c0,c1,smoothstep(0.0,w,pin)),a);
  }`,
});
