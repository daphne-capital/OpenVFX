import { defineShape } from '../core/define.ts';

export const burntSnag = defineShape({
  name: 'burnt-snag',
  about: 'A splintered crown, a split charcoal trunk and a fan of exposed roots.',
  params: { girth: 1, lean: 0, mirror: 1, heat: 0, tint: 0 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float base, float tip) {
    vec2 v = b-a;
    float t = clamp(dot(q-a,v)/dot(v,v),0.,1.);
    return length(q-a-v*t)-max(mix(base,tip,t)*p_girth,max(.012,.54*PIXEL));
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2((uv.x-p_lean*(uv.y+.86))*p_mirror,uv.y);
    vec2 root = vec2(.0,-.79), knee = vec2(-.055,-.44), fork = vec2(.055,-.06);
    vec2 bend = vec2(-.06,.29), split = vec2(.065,.51);
    float d = limb(q,root,knee,.133,.086);
    d = min(d,limb(q,root,vec2(-.41,-.87),.104,.004));
    d = min(d,limb(q,root,vec2(.32,-.86),.108,.007));
    d = min(d,limb(q,knee,fork,.091,.068));
    d = min(d,limb(q,fork,bend,.071,.047));
    d = min(d,limb(q,bend,split,.047,.032));
    d = min(d,limb(q,split,vec2(.025,.83),.032,.012));
    d = min(d,limb(q,split,vec2(.34,.72),.024,.004));
    d = min(d,limb(q,vec2(.04,.67),vec2(-.14,.78),.018,.003));
    vec2 l = vec2(-.39,.055), r = vec2(.43,.13), spur = vec2(-.35,.44);
    d = min(d,limb(q,vec2(.01,-.2),l,.064,.031));
    d = min(d,limb(q,l,vec2(-.52,.36),.034,.005));
    d = min(d,limb(q,l,vec2(-.79,.16),.031,.005));
    d = min(d,limb(q,vec2(-.62,.12),vec2(-.71,.29),.019,.004));
    d = min(d,limb(q,bend,spur,.042,.022));
    d = min(d,limb(q,spur,vec2(-.39,.68),.022,.004));
    d = min(d,limb(q,spur,vec2(-.61,.53),.019,.004));
    d = min(d,limb(q,fork,r,.061,.032));
    d = min(d,limb(q,r,vec2(.55,.54),.033,.005));
    d = min(d,limb(q,r,vec2(.74,.23),.027,.006));
    d = min(d,limb(q,vec2(.49,.33),vec2(.73,.45),.02,.004));
    d = min(d,limb(q,vec2(-.035,-.39),vec2(.25,-.25),.046,.019));
    float grain = vnoise(vec2(34.*q.x+2.*sin(9.*q.y),8.*q.y)+SEED*9.);
    d += (grain-.5)*.015*p_girth;
    float ash = (c0.r+c0.g+c0.b)/3.;
    vec3 soot = mix(vec3(ash),c0,.32+.68*p_tint);
    vec3 wood = soot*(.21+.46*grain+.31*p_tint);
    float rim = smoothstep(-.033*p_girth,-.006*p_girth,d);
    wood = mix(wood,c1,(.48+.28*grain)*rim);
    float crack = abs(q.x+.035+.036*sin(q.y*10.)+.028*sin(q.y*23.));
    float ember = (1.-smoothstep(.003,.015,crack))*(1.-smoothstep(-.44,-.2,q.y));
    wood = mix(wood,c2,p_heat*max(ember,smoothstep(.76,.9,grain)));
    return vec4(inked(wood,d*4.),fillw(d,.075));
  }`,
});

export const ashBlossom = defineShape({
  name: 'ash-blossom',
  about: 'Five cupped petals unfurl around a seed eye, with two pointed sepals behind.',
  params: { widthScale: 1, heightScale: 1, lean: 0, mirror: 1, radius: .2, climb: .9, count: 10, group: 0, phase: 0 },
  glsl: `vec2 budSite(int i) {
    if(i==0) return vec2(-.79,.16);
    if(i==1) return vec2(.55,.54);
    if(i==2) return vec2(.025,.83);
    if(i==3) return vec2(-.39,.68);
    if(i==4) return vec2(.74,.23);
    if(i==5) return vec2(-.52,.36);
    if(i==6) return vec2(.34,.72);
    if(i==7) return vec2(.73,.45);
    if(i==8) return vec2(-.61,.53);
    if(i==9) return vec2(-.14,.78);
    if(i==10) return vec2(-.71,.29);
    if(i==11) return vec2(.43,.13);
    if(i==12) return vec2(-.35,.44);
    return vec2(.065,.51);
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv*SIZE;
    float best = 10.;
    vec3 rgb = c0;
    for(int j=0;j<7;j++) {
      int i = j+int(p_group)*7;
      if(float(i)<p_count) {
        vec2 b = budSite(i);
        vec2 point = vec2((b.x*p_mirror+p_lean*(b.y+.86))*p_widthScale,(b.y-.48)*p_heightScale);
        float seed = hash21(vec2(float(i)+.3,SEED*16.));
        float start = p_phase+(b.y-.12)*p_climb/.72+.14*seed;
        float age = T-start;
        float unfurl = smoothstep(0.,.45,age)*(1.-smoothstep(1.71+seed*.19,2.25,T));
        float radius = p_radius*(.83+.35*seed)*unfurl;
        vec2 offset = q-point;
        if(radius>.0001 && dot(offset,offset)<1.4*radius*radius) {
          vec2 v = rot2(1.7*seed-.8+.45*unfurl)*offset/radius;
          vec2 leaf = vec2(abs(v.x),v.y);
          float blade = length(vec2((leaf.x-.49)*.49,leaf.y+.36+.43*(leaf.x-.49)))-.204;
          float a = atan(v.y,v.x+.00001);
          float r = length(v);
          float angle = mod(a+.62832,1.25664)-.62832;
          vec2 petal = r*vec2(cos(angle),sin(angle));
          petal.x -= .21+.225*unfurl;
          float flower = length(petal*vec2(.86,1.12))-(.19+.145*unfurl);
          float d = min(blade,flower);
          if(d<best) {
            best = d;
            vec3 silk = mix(c0,c2,.45*smoothstep(.55,.87,r));
            silk = mix(silk,c1,1.-smoothstep(.21,.29,r));
            silk = mix(silk,c2,1.-smoothstep(.045,.105,length(v-vec2(-.04,.04))));
            rgb = mix(c1,silk,1.-smoothstep(-.075,.0,flower));
          }
        }
      }
    }
    return vec4(inked(rgb,best),fillw(best,.6));
  }`,
});
