import { defineShape } from '../core/index.ts';

// All cuts share one coordinate system. The cast silhouette uses the same profile
// as the portrait, viewed along an increasingly shallow ray from the left.
export const stoneEffigy = defineShape({
  name: 'stone-effigy',
  about: 'A hewn guardian bust with a stepped foot, sliding stone lids and a raking shadow.',
  params: { layer: 0, open: 1, span: 1, base: 1, reach: 0.5, wear: 1, gaze: 0, field: 1 },
  glsl: `
float cutBlock(vec2 q, vec2 b, float bevel) {
  vec2 e = abs(q) - b;
  return max(max(e.x,e.y), (e.x+e.y+bevel)*0.7071);
}
float effigyHead(vec2 q) {
  float x = abs(q.x);
  float cap = cutBlock(q-vec2(0.,.638), vec2(.462,.212), .131);
  float face = max(max(x-.423, -.236-q.y), max(q.y-.625, (x*.81-q.y*.59)-.257));
  float ear = cutBlock(vec2(x-.394,q.y-.202),vec2(.095,.126),.039);
  return min(min(cap, face),ear);
}
float effigyBust(vec2 q) {
  float x=abs(q.x);
  float neck=cutBlock(q+vec2(0.,.238), vec2(.245,.208),.027);
  float cape=max(max(x-.618,-.594-q.y),max(q.y+.25, q.y+.166+x*.419));
  return min(neck, max(cape,x+q.y*.72-.326));
}
float effigyFoot(vec2 q) {
  vec2 v=vec2(q.x/p_base,q.y+.658);
  float steps=min(cutBlock(v,vec2(.453,.109),.021),cutBlock(v+vec2(0.,.104),vec2(.585,.05),.034));
  return min(steps,cutBlock(v-vec2(0.,.098),vec2(.543,.043),.024));
}
float chisel(vec2 v, vec2 a, vec2 b) {
  vec2 t=b-a;
  return length(v-a-t*clamp(dot(v-a,t)/dot(t,t),0.,1.));
}
vec4 shape(vec2 uv) {
  vec2 q=uv;
  if(p_layer<.5) {
    // Inverse projection makes the end of the shade a foreshortened head.
    q*=p_field;
    float t=(q.x-.24*p_base)/p_reach;
    vec2 r=vec2((q.y+.758-t*.16)/(.21+.105*p_reach),t*1.662-.812);
    float d=min(effigyBust(r),effigyHead(r));
    float contact=length((q+vec2(0.,.793))/vec2(.715*p_base,.077))-1.;
    d=min(max(d*.22,-.823-q.y),contact*.077);
    return vec4(mix(c0,c1,.17+.21*clamp(t,0.,1.))*.44,fillw(d,.17));
  }
  float x=abs(q.x);
  float fleck=hash21(floor((q+vec2(PLAY,0.))*82.));
  float grain=(fleck-.5)*.12*p_wear;
  float stoneLight=clamp(.54+.29*q.y-.57*q.x+grain,.08,1.);
  vec3 lit=mix(c0,c1,.43);
  vec3 shade=mix(c1,c2,.5)*.50;
  vec3 rock=mix(shade,lit,stoneLight);
  if(p_layer<1.5) {
    float d=effigyFoot(q);
    float bevel=step(-.543,q.y)+step(-.744,q.y)*step(q.y,-.714);
    rock=mix(rock,shade,step(-.606,q.y)*step(q.y,-.581)*.92);
    rock=mix(rock,shade,step(.352*p_base,x)*.68);
    rock=mix(rock,lit,bevel*.83);
    float seal=abs(x+abs(q.y+.655)*1.65-.067)-.013;
    rock=mix(rock,c2,fillw(seal,.07));
    return vec4(inked(rock,d),fillw(d,.27));
  }
  if(p_layer<2.5) {
    float d=effigyBust(q);
    float folds=abs(q.y+.482-x*.49);
    rock=mix(rock,mix(lit,c2,.48),step(.226,x)*.69);
    rock=mix(rock,c2,fillw(folds-.031,.1)*.94);
    rock=mix(rock,shade,fillw(abs(q.y+.402-x*.41)-.016,.1));
    rock=mix(rock,shade,step(-.266,q.y)*.77);
    return vec4(inked(rock,d),fillw(d,.39));
  }
  vec2 eye=vec2((x-.223)/p_span,q.y-.264);
  float a=eye.x/.159;
  float arch=1.-a*a;
  float seam=eye.y-.021*a+.042*arch;
  if(p_layer<3.5) {
    float d=effigyHead(q);
    // Flat planes of the jaw, temples and overhanging headdress.
    rock=mix(rock,shade,step(.332,x+.22*max(.0,.24-q.y))*.79);
    rock=mix(rock,shade,step(q.y,-.102+x*.64)*step(.122,x)*.60);
    rock=mix(rock,lit,step(q.x,0.)*step(.135,x)*step(.01,q.y)*step(q.y,.132)*.43);
    float crown=q.y-.516-.118*x;
    if(crown>0.) {
      float flutes=fract((x+.025)*10.);
      rock=mix(rock,shade,.57+.23*step(.65,flutes));
      rock=mix(rock,c2,fillw(abs(crown-.048)-.022,.12));
      rock=mix(rock,c2,fillw(abs(x+abs(q.y-.66)*.61-.073)-.021,.1));
    }
    float brow=eye.y-.132-.13*eye.x+.045*abs(a);
    float ridge=max(abs(brow)-.036,abs(eye.x)-.177);
    rock=mix(rock,shade*.5,fillw(ridge,.12));
    rock=mix(rock,lit,fillw(max(abs(brow-.042)-.018,abs(eye.x)-.173),.09));
    float nose=max(x-.066+.105*q.y,max(-.038-q.y,q.y-.354));
    rock=mix(rock,mix(lit,shade,step(.003,q.x)),fillw(nose,.1));
    rock=mix(rock,shade*.51,fillw(max(x-.085,abs(q.y+.042-x*.20)-.016),.08));
    float mouth=max(x-.124,abs(q.y+.114-x*.077)-.014);
    rock=mix(rock,shade*.36,fillw(mouth,.08));
    rock=mix(rock,lit,fillw(max(x-.089,abs(q.y+.148)-.011),.06));
    // An irregular fork cut into the stone, not into the moving lid.
    vec2 v=q+vec2((PLAY-.5)*.085,0.);
    float crack=min(chisel(v,vec2(-.26,.83),vec2(-.19,.67)),chisel(v,vec2(-.19,.67),vec2(-.24,.612)));
    crack=min(crack,chisel(v,vec2(-.24,.612),vec2(-.139,.431)));
    crack=min(crack,chisel(v,vec2(-.24,.612),vec2(-.386,.553)));
    crack=min(crack,chisel(v,vec2(.334,.031),vec2(.219,.021)));
    crack=min(crack,chisel(v,vec2(.219,.021),vec2(.247,-.097)));
    rock=mix(rock,shade*.36,fillw(crack-.009*p_wear,.055));
    rock*=1.-.18*step(.965,fleck)*p_wear;
    return vec4(inked(rock,d),fillw(d,.44));
  }
  // The top edge sweeps across a stationary iris; it never squashes the pupil.
  float socket=max(abs(a)-1.13,abs(eye.y-.018*a)-.119+.066*a*a);
  float lidTop=.157*arch*p_open;
  float aperture=max(-seam,seam-lidTop);
  float iris=length(vec2(eye.x*sign(q.x)-p_gaze,eye.y-.016));
  vec3 inside=mix(c0,c2,fillw(iris-.069,.11));
  inside=mix(inside,c1*.23,fillw(iris-.035,.08));
  vec3 lid=mix(c1,c2,.32)*(.53+.36*step(.01,eye.y));
  lid=mix(lid,c0,fillw(abs(seam-lidTop-.039)-.011,.05)*.53);
  lid=mix(lid,c1*.18,fillw(aperture-.017,.1));
  lid=mix(lid,inside,fillw(aperture,.13)*smoothstep(.0,.12,p_open));
  return vec4(lid,fillw(socket,.12));
}`,
});
