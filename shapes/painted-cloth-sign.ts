import { defineShape } from '../core/index.ts';

// The hanging cloth and its painted face share one inverse warp, right down to the hem.
export const paintedClothSign = defineShape({
  name: 'painted-cloth-sign',
  about: 'A tab-hung canvas with a moving weave and a worn sun painted over a pair of hills.',
  params: { layer: 0, drop: 1, breeze: 1, folds: 3, sag: 0.1, flicker: 1, crest: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 6.2831853 * U + p_phase;
    float x = uv.x;
    float y = uv.y;
    if (p_layer < 0.5) {
      float shaft = length(vec2(max(abs(x)-0.838,0.0),y-0.59))-0.039;
      float knob = length(vec2(abs(x)-0.855,y-0.59))-0.069;
      float tab = max(abs(abs(x)-0.57)-0.069,abs(y-0.542)-0.112);
      float d = min(min(shaft,knob),tab);
      vec3 wood = mix(c1,c0,smoothstep(0.55,0.62,y));
      wood = mix(wood,c2,fillw(knob+0.02,0.06));
      wood = mix(wood,c0,fillw(tab,0.1));
      return vec4(inked(wood,d),fillw(d,0.1));
    }
    float v = clamp((0.48-y)/p_drop,0.0,1.12);
    float gust = sin(t-2.6*v)+0.35*sin(2.0*t-4.8*v+0.8);
    x -= p_breeze*v*(0.082*gust+0.023*sin(5.0*y+t));
    float rest = 3.141593*p_folds*x/0.73 + p_phase;
    float a = rest + 0.45*sin(3.6*v+t) - 6.2831853*U;
    float motion = smoothstep(0.0,0.75,p_breeze);
    float pleat = mix(sin(rest),sin(a)+0.32*sin(2.0*a+0.6),motion);
    float bow = p_sag*(1.0-pow(min(1.0,abs(x)/0.59),2.0));
    float curl = p_breeze * min(1.0,3.0/p_folds);
    y += bow*(1.0-0.48*v)+v*(0.04*curl*pleat+0.028*p_breeze*sin(t*2.0+4.8*x));
    x += 0.014*curl*v*cos(a);
    vec2 q = vec2(x/0.73, (y-0.48)*2.0/p_drop+1.0);
    float tear = 0.033*smoothstep(0.65,1.0,-q.y)*vnoise(vec2(80.0*x,PLAY));
    float edge = max((abs(q.x)-1.0)*0.73,(abs(q.y)-1.0)*p_drop*0.5+tear);
    float shade = 0.76+0.16*pleat+0.065*motion*cos(2.0*a+0.9);
    float dip = smoothstep(0.53,0.99,cos(3.0*t+0.7*sin(t)+0.45*q.x));
    float lamp = 1.0-p_flicker*(0.66*dip+0.25*max(0.0,sin(2.0*t-1.0)));
    if (p_layer < 1.5) {
      float weave = sin(198.0*x)*sin(174.0*y);
      vec3 cloth = mix(c1,c0,0.34+0.16*pleat+0.13*lamp);
      float hem = abs(edge+0.065)-0.022;
      cloth = mix(cloth,c2,fillw(hem,0.045));
      cloth *= (0.79+0.21*lamp)*(shade+0.035*weave);
      return vec4(inked(cloth,edge),fillw(edge,0.18));
    }
    vec2 z = vec2(q.x*1.26,q.y)/p_crest;
    float dry = vnoise(vec2(18.0*z.x,97.0*z.y)+PLAY*3.0);
    float scuff = 0.048*(dry-0.46);
    vec2 sun = z-vec2(0.08,0.12);
    float disk = length(sun)-0.31;
    float angle = atan(sun.y,sun.x+0.00001);
    float rays = max(abs(length(sun)-0.47)-0.102,0.078*(abs(sin(6.0*angle))-0.41));
    float peaks = min(abs(z.x+0.34)*0.84+z.y-0.14,abs(z.x-0.39)*0.98+z.y-0.02);
    float ridge = max(-z.y-0.39,peaks);
    float cut = peaks-0.08;
    float sky = max(min(disk,rays),-cut);
    float brush = max(abs(z.y+0.52-0.047*z.x)-0.051,abs(z.x+0.09)-0.76);
    float paint = min(sky,min(ridge,brush))+scuff;
    vec3 pigment = mix(c0,c1,fillw(sky,0.08));
    float trim = max(abs(peaks+0.042+scuff)-0.043,ridge);
    pigment = mix(pigment,c2,fillw(min(brush,trim),0.07));
    pigment *= (0.81+0.19*shade)*(0.42+0.58*lamp);
    return vec4(pigment,fillw(max(paint,edge+0.115),0.075));
  }`,
});
