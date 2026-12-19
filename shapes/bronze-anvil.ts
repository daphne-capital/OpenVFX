import { defineShape } from '../core/define.ts';

/** A wind-sheared cap over a tall updraft. The front bank cuts across the foot of the tower. */
export const bronzeAnvil = defineShape({
  name: 'bronze-anvil',
  about: 'Flat gilded crown and scalloped rain shelf of a towering storm cloud.',
  params: { neck: 0.28, roll: 0, boil: 0, rough: 0.04, shade: 0.37 },
  glsl: `float lobe(vec2 q, vec2 centre, vec2 r) {
  return (length((q-centre)/r)-1.0)*min(r.x,r.y);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  vec2 drift = vec2(p_roll,p_boil);
  float grit = vnoise(uv*vec2(17.0,9.0) + drift + PLAY*8.0)-0.5;
  q.y += p_rough*(grit + 0.48*sin(22.0*q.x+2.0*p_roll));
  q.x += 0.018*p_roll*(q.y+0.55);
  float x = q.x+0.054;
  // Flat table, rounded heel on the left, a long horn blowing out to the right.
  float side = abs(x+0.04)-p_neck-0.42*pow(max(q.y+0.12,0.0),2.0);
  float shelf = 0.20+0.54*smoothstep(p_neck-0.08,1.08,abs(x-0.08));
  float cap = max(q.y-0.74, max(shelf-q.y,abs(q.x)-0.93));
  cap = min(cap,lobe(q,vec2(-0.725,0.589),vec2(0.185,0.175)));
  float shaft = max(side,max(q.y-0.59,-q.y-0.47));
  float tower = min(cap,shaft);
  tower = min(tower,lobe(q,vec2(-0.32,0.31),vec2(0.24,0.31)));
  vec2 left = vec2(-p_neck-0.07,0.012+0.05*p_boil);
  vec2 right = vec2(p_neck-0.09,-0.144-0.045*p_boil);
  float swell = min(lobe(q,left,vec2(0.12,0.209)),lobe(q,right,vec2(0.16,0.245)));
  tower = min(tower,swell);
  tower = min(tower,lobe(q,vec2(-0.23,0.64),vec2(0.28,0.22+0.033*p_boil)));
  tower = min(tower,lobe(q,vec2(0.027,0.59),vec2(0.24,0.21)));
  float bank = lobe(q,vec2(-0.06,-0.494),vec2(0.59,0.244));
  float light = 0.0;
  for (int i=0;i<6;i++) {
    float j=float(i);
    float a=2.7*j+PLAY*4.0;
    float r=0.125+0.084*sin(j*0.63)+0.023*cos(a+p_roll);
    vec2 centre=vec2(-0.552+0.2*j,-0.48+0.092*sin(a)+0.052*p_boil*cos(j));
    vec2 radii=vec2(r,1.52*r);
    float b=lobe(q,centre,radii);
    bank=min(bank,b);
    float face=clamp(0.5+0.45*(q.y-centre.y)/r-0.27*(q.x-centre.x)/r,0.0,1.0);
    light=max(light,face*(1.0-smoothstep(-0.062,0.0,b)));
  }
  float d=min(bank,tower);
  float crest=smoothstep(0.46,0.72,q.y)-0.65*smoothstep(0.72,0.80,q.y);
  float bevel=1.0-smoothstep(0.0,0.082,abs(d+0.045));
  float shine=clamp(0.31+0.43*crest-0.22*q.x+0.15*grit+0.18*bevel,0.0,1.0);
  shine+=0.29*(1.0-smoothstep(-0.08,0.0,swell));
  shine=mix(shine,0.12+0.7*light+0.14*grit,1.0-smoothstep(-0.045,0.0,bank));
  if (EDGE<0.2) shine=floor(shine*5.0+0.5)/5.0;
  vec3 col=mix(p_shade*c1,0.87*c0,smoothstep(0.2,0.54,shine));
  col=mix(col,c2,0.76*smoothstep(0.51,0.88,shine));
  return vec4(inked(col,d),fillw(d,0.32));
}`,
});
