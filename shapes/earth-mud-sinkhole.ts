import { defineShape } from '../core/define.ts';

/** The banks sit still while successive folds of mud travel into the vent. */
export const mudFolds = defineShape({
  name: 'mud-folds',
  about: 'Uneven banks and wet, contracting folds around a sinking pool.',
  params: { phase: 0, mouth: 0.28, twist: 0.4, roughness: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 6.2831853 * p_phase;
    float a = atan(uv.y, uv.x + 0.00001);
    float r = length(uv);
    float seed = PLAY * 6.2831853;
    float bank = 0.86 + p_roughness * (0.037*sin(5.0*a+seed) + 0.023*cos(9.0*a-seed) + 0.012*sin(14.0*a+t));
    float d = r-bank;
    float bend = a + p_twist*(1.0-r)*2.5;
    float h = r + (0.035*sin(3.0*bend+seed) + 0.021*cos(5.0*bend-t))*smoothstep(0.1,0.45,r);
    float fold = 18.0*(h-p_mouth) + t + 0.48*sin(2.0*bend + t);
    float rise = smoothstep(-0.6,0.95,sin(fold));
    float lip = smoothstep(0.68,0.98,sin(fold+0.56)) * smoothstep(-0.6,0.7,sin(bend*3.0+seed));
    vec3 mud = mix(c1*0.52,c0,0.26+0.66*rise);
    mud = mix(mud,c2,0.84*lip);
    mud *= 0.56 + 0.44*smoothstep(p_mouth-0.05,0.65,h);
    float rim = smoothstep(-0.13,-0.07,d);
    vec3 bankColor = mix(c1*0.52,c0,0.55+0.32*uv.y);
    bankColor = mix(bankColor,c2,0.78*fillw(abs(d+0.065)-0.019,0.09)*smoothstep(-0.3,0.6,sin(6.0*a+seed)));
    mud = mix(mud,bankColor,rim);
    return vec4(inked(mud,d),fillw(d,0.3));
  }`,
});

export const mudThroat = defineShape({
  name: 'mud-throat',
  about: 'A deep off-centre hollow with clay slipping down its back wall.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = p_phase*6.2831853;
    float a = atan(uv.y,uv.x+0.00001);
    float r = length(uv);
    float d = r-0.81 + 0.052*sin(3.0*a+t) + 0.029*cos(5.0*a-t);
    float depth = length(uv + vec2(0.065*sin(t),0.16));
    float wall = smoothstep(0.34,0.94,depth);
    vec3 clay = mix(c0*0.18,c1*0.84,wall*wall);
    float crest = fillw(abs(d+0.075)-0.047,0.15)*smoothstep(-0.5,0.48,-uv.y+0.35*sin(4.0*a+t));
    return vec4(inked(mix(clay,c2,crest),d),fillw(d,0.32));
  }`,
});

export const mudBlister = defineShape({
  name: 'mud-blister',
  about: 'A thick liquid dome with a curved reflection and a split that widens into a ripple.',
  params: { split: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = max(r-0.82,p_split*0.85-0.04-r);
    float shine = length(uv-vec2(0.13,-0.12));
    float glint = fillw(abs(shine-0.64)-0.07,0.25)*smoothstep(0.26,0.69,uv.y-uv.x);
    float highlight = fillw(length(uv-vec2(0.25,0.45))-0.085,0.14);
    vec3 body = mix(c1*0.52,c0,smoothstep(-0.7,0.46,uv.y+0.22-0.3*r));
    body = mix(body,c2,max(glint,highlight));
    return vec4(inked(body,d),fillw(d,0.42));
  }`,
});
