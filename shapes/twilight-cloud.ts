import { defineShape } from '../core/index.ts';

// The three passes share a silhouette so that the light also works without the cloud.
export const twilightCloud = defineShape({
  name: 'twilight-cloud',
  about: 'A bank of overlapping billows with a moving backlight on its upper edge.',
  params: { paint: 0, pass: 0, breadth: 0.8, height: 1, thickness: 0.04, reach: 0.14, phase: 0.5, drift: 0.02, folds: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / p_breadth, uv.y / p_height);
    float breeze = sin(PLAY * 6.283 + U * 3.2);
    q.x -= p_drift * breeze;
    float h = p_folds * sin(17.0*q.x + 3.0*q.y + 4.0*PLAY + U*2.0);
    q.y += h * (0.55 + 0.45*cos(9.0*q.x - U*3.0));
    float crown = length(q - vec2(-0.14,0.065 + 0.018*breeze)) - 0.365;
    float shoulder = length(q - vec2(0.29,0.008)) - 0.28;
    float left = length(q - vec2(-0.52,-0.055)) - 0.235;
    float right = length(q - vec2(0.60,-0.095)) - 0.185;
    float tips = min(length(q - vec2(-0.76,-0.17))-0.14, length(q - vec2(0.79,-0.185))-0.118);
    float bank = length((q - vec2(0.0,-0.195))*vec2(0.23,1.0))-0.175;
    float d = min(min(min(crown,shoulder),min(left,right)),min(tips,bank));
    float top = smoothstep(-0.25,-0.04,q.y);
    float front = smoothstep(-0.19,0.19, p_phase*2.6 - 1.30 - q.x);
    vec3 ray = mix(c0,c1,front);
    float arc = 0.66 + 0.34*cos(9.0*q.x - U*5.3 + 3.0*PLAY);
    float band = p_thickness * (0.62 + 0.72*arc) * top;
    if (p_pass < 0.5) {
      float mist = halo(max(0.0,d),p_reach) * top * (0.42+0.48*arc);
      float beam = 0.5 + 0.5*cos(22.0*atan(q.x,q.y+0.45) + U*2.8 + PLAY*4.0);
      mist *= (0.60 + 0.40*beam) * (1.0 - smoothstep(0.77,0.98,abs(q.x)));
      float outside = smoothstep(-0.018,0.01,d);
      if (EDGE < 0.2) mist = step(0.32,mist);
      return vec4(ray, mist * outside);
    }
    if (p_pass < 1.5) {
      float apron = min(length(q-vec2(-0.39,-0.23))-0.24, length(q-vec2(0.02,-0.29))-0.33);
      apron = min(apron,length(q-vec2(0.39,-0.23))-0.20);
      float shade = 0.20 + 0.36*smoothstep(-0.25,0.39,q.y) + 0.30*smoothstep(-0.03,0.09,apron);
      shade += 0.12*halo(abs(apron),0.04) + 0.06*cos(14.0*q.x + 4.0*q.y);
      if (EDGE < 0.2) shade = floor(shade*4.0+0.5)*0.25;
      vec3 vapor = mix(c0,c1,shade*0.76) * (0.22+0.32*shade);
      vapor = mix(vapor,c2,0.16*top*halo(abs(d),0.10));
      if (p_paint > 0.5) {
        vec3 crest = mix(c1,c2,front);
        vapor = mix(c0,crest,smoothstep(0.38,0.85,shade)) * (0.52+0.28*shade);
      }
      return vec4(inked(vapor,d),fillw(d,0.2));
    }
    float line = abs(d+0.18*band)-0.54*band;
    float hot = halo(abs(d),max(0.005,band*0.33)) * arc;
    float edge = fillw(line,0.055)*smoothstep(0.02,0.24,top);
    return vec4(mix(ray,c2,hot*0.65),edge);
  }`,
});
