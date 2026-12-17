import { defineShape } from '../core/index.ts';

// The profile is built in body space. The neck leans from the shoulder,
// so both horns and the muzzle follow the same moving point.
export const grassHerdProfile = defineShape({
  name: 'grass-herd-profile',
  about: 'Long-necked animal in profile, dissolving upwards between blades.',
  params: { root: 0, height: 1, lean: 0, gone: 0, shade: 1, stride: 0 },
  glsl: `float limb(vec2 p, vec2 a, vec2 b, float wa, float wb) {
  vec2 v = b-a;
  float t = clamp(dot(p-a,v)/dot(v,v),0.,1.);
  return length(p-a-t*v)-mix(wa,wb,t);
}
vec4 shape(vec2 uv) {
  vec2 q = (uv-vec2(p_root,-.66))/max(.001,p_height);
  vec2 head = vec2(.303+p_lean,1.306-.13*p_lean);
  vec2 shoulder = vec2(.145,.618);
  float d = limb(q,vec2(-.15,.54),shoulder,.124,.157);
  d = min(d,limb(q,shoulder,head,.115,.045));
  d = min(d,limb(q,head,head+vec2(.162,-.061),.068,.043));
  d = min(d,limb(q,head+vec2(-.008,.017),head+vec2(-.113,.073),.032,.007));
  for(int i=0;i<2;i++) {
    float s = float(i)*2.-1.;
    vec2 tip = head+vec2(.019+.032*s,.127+.009*s);
    d = min(d,limb(q,head+vec2(.02*s,.03),tip,.014,.011));
    d = min(d,length(q-tip)-.019);
    vec2 hip = vec2(-.154+s*.055,.535);
    vec2 hock = vec2(-.19+s*.068,.287);
    d = min(d,limb(q,hip,hock,.064,.026));
    d = min(d,limb(q,hock,vec2(-.16+s*(.079+p_stride),.018),.026,.016));
    d = min(d,limb(q,shoulder+vec2(.051*s,0.),vec2(.139+s*(.076-p_stride),.015),.049,.017));
  }
  d = min(d,limb(q,vec2(-.227,.579),vec2(-.339,.332),.019,.011));
  d = min(d,limb(q,vec2(-.339,.335),vec2(-.36,.242),.026,.009));
  float reeds = .12*sin(39.*q.x+PLAY*5.)+.06*sin(84.*q.x);
  float edge = mix(-.25,1.71,p_gone)+reeds-q.y;
  d = max(d,edge);
  vec3 pigment = mix(c0*p_shade,c1,smoothstep(-.085,0.,edge));
  return vec4(inked(pigment,d*2.5),fillw(d*p_height,.083));
}`,
});

export const grassHerdMeadow = defineShape({
  name: 'grass-herd-meadow',
  about: 'Overlapping tapered blades with bent stems and seed heads.',
  params: { count: 26, height: .55, bend: 0, row: 0, spread: .82, breadth: 1, closeIn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float base = -.705-.057*p_row;
  float x = uv.x / p_spread;
  float y = clamp((uv.y-base)/max(.001,p_height),-.2,1.2);
  float track = (x-.095*y*y*p_bend)*p_count*.5;
  float d = 1.;
  float seed = 1.;
  for(int i=-2;i<=2;i++) {
    float n = floor(track)+float(i);
    float r = hash21(vec2(n+37.,PLAY*7.+p_row));
    float b = hash21(vec2(n+51.,3.+p_row+PLAY));
    float root = (n+.2+.6*r)*2./p_count;
    float h = (.53+.46*b)*(1.-.5*smoothstep(.69,1.,abs(root)));
    float t = y/h;
    float dx = (track-n-.2-.6*r)*2./p_count - (.12*r-.06)*t*t;
    float w = (.031+.023*b)*p_breadth*(1.-t*t);
    float blade = max(abs(dx)-w,max(-y-.024*r,y-h)*p_height);
    if(abs(root)<1.) {
      d = min(d,blade);
      if(b>.69) {
        vec2 ear = vec2(dx,(y-h+.048)*p_height*.36);
        seed = min(seed,length(ear)-.021*p_breadth);
      }
    }
  }
  vec3 rgb = mix(c0,c1,smoothstep(.06,.8,y));
  rgb = mix(rgb,c2,fillw(seed,.034));
  float bladeD = max(min(d,seed),max(abs(x)-1.08*(1.-p_closeIn),max(base-uv.y-.016,uv.y-base-1.1*p_height)));
  return vec4(inked(rgb,bladeD*5.),fillw(bladeD,.045)*step(.025,p_height));
}`,
});

export const grassHerdSun = defineShape({
  name: 'grass-herd-sun',
  about: 'Low disc of sunlight broken into bands near the horizon.',
  params: { radius: .56, level: .1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv-vec2(.055,p_level);
  float d = length(q)-p_radius;
  d = max(d,.019*p_radius-abs(q.y+.34*p_radius));
  d = max(d,.036*p_radius-abs(q.y+.56*p_radius));
  d = max(d,.052*p_radius-abs(q.y+.78*p_radius));
  vec3 rgb = mix(c0,c1,smoothstep(-.98,1.,q.y/max(.05,p_radius)));
  return vec4(inked(rgb,d*2.4),fillw(d,.16)*step(.018,p_radius));
}`,
});
