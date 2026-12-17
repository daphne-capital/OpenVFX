import { defineShape } from '../core/define.ts';

export const pendantBulb = defineShape({
  name: 'pendant-bulb',
  about: 'Pendant with a threaded socket, glass shoulder, curled filament and optional fluted shade.',
  params: { shade: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float glass = min(length(uv) - .43, max(q.x - .19 - .65 * (.43-q.y), abs(q.y-.34)-.115));
  float lead = max(q.x-.029,abs(q.y-.75)-.216);
  float socket = max(q.x-.205-.016*cos(80.*q.y), abs(q.y-.525)-.12);
  vec2 hood = (q-vec2(0.,.52))/max(.01,p_shade)+vec2(0.,.52);
  float cone = max(hood.x-.48+.8*(hood.y-.46), abs(hood.y-.46)-.235);
  float lip = max(hood.x-.69, abs(hood.y-.225)-.036);
  float shade = min(cone,lip);
  float radius = length(uv);
  vec3 bulb = mix(c0,c1, smoothstep(.21,.42,radius)*.85);
  float wire = max(abs(q.x-.08-.2*(.27-q.y))-.027, abs(q.y-.12)-.18);
  float coil = max(abs(q.y+.045+.028*cos(q.x*44.))-.035,q.x-.168);
  bulb = mix(bulb,c2*.58,fillw(min(wire,coil),.055));
  float shine = max(abs(radius-.345)-.022, length(uv-vec2(-.29,.17))-.13);
  bulb = mix(bulb,c0,fillw(shine,.09));
  vec3 metal = mix(c2,c1,.32+.25*cos(80.*q.y));
  vec3 rgb = mix(bulb,metal,fillw(min(lead,socket),.08));
  float flute = cos(20.*uv.x/max(.14,.9-q.y));
  vec3 cloth = mix(c1,c0,.45+.2*flute);
  rgb = mix(rgb,mix(cloth,c2,fillw(lip,.08)),fillw(shade,.15));
  float d = min(min(glass,shade),min(lead,socket));
  return vec4(inked(rgb,d*1.5),fillw(d,.3));
}`,
});

export const lampRays = defineShape({
  name: 'lamp-rays',
  about: 'Tapered alternating spokes and a pool of diffuse light around a lamp.',
  params: { count: 10, reach: .75 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y,uv.x+.00001)*p_count;
  float r = length(uv);
  float radial = abs(r-.49)-p_reach*(.098+.033*cos(a));
  float spoke = abs(sin(.5*a))*r*2./p_count-max(.021,.098-.12*r);
  float d = max(max(radial,spoke),min(uv.y,-abs(uv.x)+.095));
  float glow = EDGE>.2 ? .5*halo(max(r-.14,0.),.38) : 0.;
  return vec4(mix(c0,c1,fillw(d,.1)),max(glow,fillw(d,.1)));
}`,
});

export const flutterMoth = defineShape({
  name: 'flutter-moth',
  about: 'Paired swept forewings, spotted hindwings and two feelers ahead of the head.',
  params: { spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 w = vec2(q.x/p_spread,q.y);
  float fore = length(vec2((w.x-.42)*.72, w.y-.04-.365*w.x))-.326;
  float hind = length(vec2((w.x-.366)*.92,w.y+.221))-.293;
  float wing = min(fore,hind);
  float abdomen = length(vec2(q.x,q.y*.24))-.122;
  float head = length(q-vec2(0.,.354))-.15;
  float feeler = max(abs(q.x-.07-(q.y-.42)*.63)-max(.026,.6*PIXEL),abs(q.y-.59)-.18);
  float body = min(min(head,abdomen),feeler);
  float d = min(wing,body);
  vec3 pattern = mix(c1,c0,fillw(fore,.11));
  float stripe = abs(w.x-.566-.08*cos(10.*w.y))-.048;
  float eye = length(w-vec2(.4,-.3))-.087;
  pattern = mix(pattern,c2,fillw(min(stripe,eye),.1));
  vec3 rgb = mix(pattern,c1*.42,fillw(body,.15));
  return vec4(inked(rgb,d),fillw(d,.24));
}`,
});
