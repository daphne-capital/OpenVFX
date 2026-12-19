import { defineShape } from '../core/define.ts';

export const harvestLantern = defineShape({
  name: 'harvest-lantern',
  about: 'A fluted squash with a crooked stalk, bevelled eye holes and a notched crescent grin.',
  params: { lip: -0.8, grin: 1, light: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    float x = abs(q.x);
    float y = q.y;
    // Overlapping lobes leave a scalloped crown and a dimple under the stalk.
    float side = length(vec2((x-0.50)*1.26,y+0.04))-0.51;
    float mid = length(vec2((x-0.30)*1.58,y+0.02))-0.61;
    float heart = length(vec2(x*1.85,y+0.055))-0.60;
    float rind = min(side,min(mid,heart));
    float h = clamp((y-0.47)/0.40,0.0,1.0);
    float stemX = q.x-0.19*h*h+0.05*h;
    float stalk = max(abs(stemX)-0.123+0.054*h,abs(y-0.66)-0.20);
    float edge = max(min(rind,stalk),p_lip-y);
    float rib = min(abs(side-mid),abs(mid-heart));
    float shade = clamp(0.68 + y*0.58 - q.x*0.23 - 0.33*smoothstep(0.57,0.9,x),0.0,1.0);
    shade *= 0.56 + 0.44*smoothstep(0.0,0.087,rib);
    vec3 skin = mix(c1*0.52,c0,shade);
    float gleam = length(vec2((q.x+0.36)*1.75,(y-0.395)*3.4))-0.133;
    skin = mix(skin,c2,0.52*fillw(gleam,0.09));
    vec3 wood = mix(c1*0.27,c0*0.61,0.35+0.55*fillw(abs(stemX+0.033)-0.019,0.04));
    skin = mix(wood,skin,fillw(rind,0.24));
    // Each opening has a dark, angled cut wall in front of the candle.
    float eye = max(0.045-y,abs(x-0.349-0.18*y)+0.60*y-0.213);
    float nose = max(-0.102-y,x+0.57*y-0.048);
    float a = x/p_grin;
    float top = -0.242+0.39*a*a;
    float bottom = -0.455+0.96*a*a;
    float smile = max(y-top,bottom-y);
    smile = max(smile,-max(abs(a-0.223)-0.061,-y-0.319));
    smile = max(smile,-max(a-0.071,y+0.364));
    float cut = min(eye,min(nose,smile));
    vec3 flame = mix(c0,c2,p_light*(0.90-0.16*x));
    vec3 cavity = mix(c1*0.10,flame,fillw(cut+0.024,0.09));
    vec3 paint = mix(skin,cavity,fillw(cut-0.023,0.095));
    return vec4(inked(paint,edge),fillw(edge,0.38));
  }`,
});

export const mapleDrift = defineShape({
  name: 'maple-drift',
  about: 'A shingle of overlapping maple leaves with folded blades and exposed veins.',
  params: { rustle: 0, arch: 0.2, blade: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec3 col = c0;
    float cover = 0.0;
    for (int i=0; i<7; i++) {
      float s = (float(i)-3.0)/3.0;
      float r = hash21(vec2(float(i),p_phase));
      float k = hash21(vec2(p_phase,float(i)+3.5));
      float tilt = -s*0.87 + (r-0.5)*1.58 + p_rustle*(k-0.50)*1.75;
      vec2 center = vec2(s*0.717+0.04*(k-0.5),p_arch*(0.5-s*s)+0.19*(k-0.5));
      vec2 p = (uv-center)*vec2(4.25,1.62);
      p = rot2(-tilt)*p/(p_blade*(0.88+0.18*r));
      float a = abs(p.x);
      float y = p.y;
      // The central spear and two pairs of swept points meet at the petiole.
      float tip = max(a+0.34*y-0.306,-y-0.34);
      float wing = abs(y+0.205-0.82*a) + 0.38*a - 0.31;
      float base = abs(y+0.328-0.12*a) + 0.36*a - 0.252;
      float d = max(min(tip,min(wing,base)),-y-0.52+0.27*a);
      float stem = max(a-0.034,abs(y+0.51)-0.26);
      d = min(d,stem);
      float vein = min(a,abs(y+0.31-a*0.87)+max(0.0,a-0.43));
      vec3 leaf = mix(c0,c1,step(0.48,k));
      leaf = mix(leaf,c2,0.29*step(0.62,r));
      leaf *= 0.62+0.26*smoothstep(-0.035,0.035,p.x)+0.12*y;
      leaf = mix(leaf,c2,0.62*fillw(vein-0.026,0.05));
      float alpha = fillw(d,0.23);
      col = mix(col,inked(leaf,d*0.68),alpha);
      cover = max(cover,alpha);
    }
    return vec4(col,cover);
  }`,
});
