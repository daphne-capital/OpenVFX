import { defineShape } from '../core/define.ts';

export const stallHorse = defineShape({
  name: 'stall-horse',
  about: 'A horse looking over the cross braces of a stable door, its nostril at the right edge of the muzzle.',
  params: { flare: 0 },
  glsl: `float beam(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 v = b - a;
  float h = clamp(dot(p-a,v)/dot(v,v),0.,1.);
  return length(p-a-h*v) - mix(ra,rb,h);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= .05*p_flare*smoothstep(-.18,.37,q.x)*(1.-smoothstep(.42,.78,q.x));
  float jaw = beam(q,vec2(.13,.34),vec2(.69,-.04),.27,.155);
  float brow = beam(q,vec2(.19,.43),vec2(.73,.016),.182,.12);
  float ear = beam(vec2(abs(q.x-.09),q.y),vec2(.085,.52),vec2(.2,.88),.091,.012);
  float neck = beam(q,vec2(-.36,-.21),vec2(-.09,.27),.41,.263);
  float crest = beam(q,vec2(-.54,-.15),vec2(-.18,.39),.222,.13);
  float mane = crest + .024*sin(q.y*42.);
  float hide = min(min(neck,mane),min(ear,min(brow,jaw)));
  float rail = max(abs(q.x+.21)-.71,abs(q.y+.57)-.34);
  float post = max(abs(abs(q.x+.21)-.64)-.067,abs(q.y+.47)-.45);
  float door = min(post,rail);
  float d = min(door,hide);
  vec3 coat = mix(c1,c0,smoothstep(-.39,.72,q.y+.54*q.x));
  if (mane < neck || ear < 0.) coat = c1*.64;
  if (jaw < 0. || brow < 0.) {
    coat = mix(c0,c2,.46*smoothstep(.38,.66,q.y+.68*q.x));
    float blaze = abs(q.y+.8*q.x-.665)-.046;
    if (blaze < 0.) coat = c2;
    if (q.x-.65*q.y > .545) coat = c1*.68;
    if (abs(q.x-.65*q.y-.53)<.026) coat = c2;
    if (length((q-vec2(.293,.347))*vec2(.8,1.15))<.057) coat = c1*.23;
    if (length(q-vec2(.313,.365))<.02) coat = c2;
    if (length((q-vec2(.75,0.))*vec2(1.,1.4))<.055+.015*p_flare) coat = c1*.16;
    if (beam(q,vec2(.69,-.115),vec2(.82,-.085),.013,.008)<0.) coat = c1*.17;
  }
  if (door <= 0.) {
    vec2 a = abs(q+vec2(.21,.57));
    float plank = abs(fract((q.x+.21)*5.)-.5);
    coat = c1*(plank < .055 ? .32 : .57);
    if (abs(a.x*.49-a.y)<.04 || post<0. || a.y>.272) coat = mix(c1,c2,.54);
    if (abs(a.x*.49-a.y+.032)<.008 || abs(q.y+.25)<.016) coat = c2;
    if (length(a-vec2(.64,.24))<.025) coat = c1*.24;
  }
  return vec4(inked(coat,d*3.),fillw(d,.075));
}`,
});
