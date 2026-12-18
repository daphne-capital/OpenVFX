import { defineShape } from '../core/index.ts';

// Invert the same drape for the dyed cloth, its satin glints and its sewn border.
export const breathingCloth = defineShape({
  name: 'breathing-cloth',
  about: 'A suspended length of cloth gathering over a slow swell between two corners.',
  params: { layer: 0, folds: 4, lift: 0.22, lag: 1, trim: 0.09, shine: 0.5, phase: 0, inhale: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    float time = 6.2831853 * U;
    float cycle = time + p_inhale * (1.0 - cos(time));
    float x = uv.x / 0.88;
    float span = max(0.0, 1.0 - x*x);
    float delay = p_lag * (0.86*x*x + 0.42*(0.5 - uv.y));
    float breath = -cos(cycle - delay);
    float swell = p_lift * breath;
    float gather = sin(3.7*x + p_phase);
    float middle = span * (0.94*swell - 0.045 + 0.035*gather);
    float v = (uv.y - middle) / (0.54 + 0.035*x + 0.035*span);
    float row = clamp(v,-0.94,0.94);
    float reach = 0.97 - 0.055*(1.0-row*row) + 0.025*sin(4.0*row + p_phase) + 0.08*swell;
    float s = x / reach;
    float warp = s + span * (0.09*row + 0.065*sin(3.8*s - 1.7*row + p_phase) - 0.41*swell*s);
    float angle = 3.141593*p_folds*warp + p_phase + 0.36*sin(3.8*row + x);
    float crease = sin(angle) + 0.12*sin(2.0*angle + row);
    float hanging = clamp(0.5 - 0.5*v, 0.0, 1.0);
    v += (0.065 + 0.068*hanging)*crease + 0.06*span*(1.0-2.0*hanging);
    vec2 edges = (abs(vec2(s,v)) - 1.0)*vec2(0.83,0.54);
    float d = max(edges.x,edges.y);
    float body = fillw(d,0.14);
    float facing = 0.5 + 0.38*cos(angle) + 0.12*cos(2.0*angle + v);
    float ridge = smoothstep(0.12,0.95,facing + 0.16*span + 0.1*v);
    float band = 0.5 + 0.5*cos(4.2*v - 2.5*s + 2.6*swell);
    float light = clamp(0.09 + 0.83*ridge + 0.12*band,0.0,1.0);
    if (EDGE <= 0.2) light = floor(light*4.0 + 0.5)*0.25;
    if (p_layer < 0.5) {
      vec3 dye = mix(c1,c0,light);
      dye = mix(dye,c2,0.32*band*ridge);
      return vec4(inked(dye*(0.60 + 0.40*light),d),body);
    }
    if (p_layer < 1.5) {
      float glint = 0.85 - facing + 0.12*(1.0-band) - 0.24*p_shine;
      float mask = fillw(max(d + 0.035,glint*0.16),0.08);
      if (EDGE > 0.2) mask *= 0.42 + 0.55*smoothstep(0.0,0.21,-glint);
      vec3 silk = mix(c0,c1,smoothstep(0.8,1.0,facing)*band*p_shine);
      return vec4(silk,mask);
    }
    float border = stroke(d + p_trim,0.031) + stroke(d + p_trim*0.52,0.014);
    float stitch = sin(59.0*s + 3.0*v);
    float sewn = stroke(edges.y + p_trim*1.45,0.016)*smoothstep(-0.3,0.2,stitch);
    vec3 thread = mix(c0,c1,0.56 + 0.38*ridge);
    return vec4(thread,body*min(1.0,border + sewn));
  }`,
});
