import { defineShape } from '../core/index.ts';

// The deck and the pool share a projected ellipse. The cone ends on the
// front half of that ellipse even while the beam is leaning sideways.
export const victoryStage = defineShape({
  name: 'victory-stage',
  about: 'A stepped oval rostrum with a crown inlay and a travelling theatrical follow spot.',
  params: { layer: 0, radius: 1.36, depth: 0.42, height: 2.65, spot: 0.95, aim: 0, open: 1, focus: 1, rise: 1, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if ((p_layer < 1.5 && p_rise < 0.001) || (p_layer > 1.5 && p_open < 0.001)) {
    return vec4(c0,0.0);
  }
  vec2 q = uv * 2.4;
  q.y += 0.93;
  float r = p_radius * p_rise;
  float h = p_depth * p_rise;
  float tilt = 0.235;
  if (p_layer < 0.5) {
    // Three stacked drums, the bottom one flared out into a foot.
    float x = q.x / max(0.001, r);
    float arc = sqrt(max(0.0, 1.0-x*x));
    float front = -tilt*r*arc;
    float face = (front-q.y)/max(h,0.001);
    float wall = max(abs(q.x)-r, max(q.y-tilt*r*arc, front-h-q.y));
    float foot = length(vec2(q.x, (q.y+h*0.94)/tilt))-1.075*r;
    float bottom = length(vec2(q.x, (q.y+h*1.18)/tilt))-1.075*r;
    float top = length(vec2(q.x, q.y/tilt))-r;
    float d = min(min(wall, top*tilt), min(foot,bottom)*tilt);
    vec3 paint = mix(c1,c0,0.18+0.2*abs(x));
    paint = mix(paint,c2,fillw(foot*tilt,0.12));
    float side = max(wall, -top*tilt);
    float flute = abs(fract(x*6.0+0.5)-0.5);
    vec3 enamel = mix(c1,c0,0.12+0.26*arc+0.24*step(0.33,flute));
    enamel = mix(enamel,c2,1.0-smoothstep(0.09,0.14,abs(face-0.13)));
    enamel = mix(enamel,c0,1.0-smoothstep(0.025,0.06,abs(face-0.82)));
    paint = mix(paint,enamel,fillw(side,0.15));
    float ring = abs(top+0.13*r)-0.025*r;
    vec3 deck = mix(c1,c0,0.47+0.22*p_focus+0.12*x);
    deck = mix(deck,c2,fillw(ring,0.12));
    deck = mix(deck,c0,smoothstep(-0.065*r,-0.03*r,top));
    paint = mix(paint,deck,fillw(top*tilt,0.15));
    return vec4(inked(paint,d*0.55), fillw(d,0.16));
  }
  if (p_layer < 1.5) {
    // A crown with a detached lower band, flanked by two little diamonds.
    vec2 b = vec2(abs(q.x),q.y+tilt*r+h*0.48)/max(h,0.001);
    float crest = max(0.39-1.32*b.x, 0.06+0.72*(b.x-0.25));
    float crown = max(max(b.x-0.46-0.29*b.y, b.y-crest),-b.y-0.13);
    float bar = max(b.x-0.40,abs(b.y+0.24)-0.048);
    float gem = abs(b.x-0.81)+abs(b.y-0.04)*0.83-0.14;
    float d = min(gem,min(crown,bar))*h;
    return vec4(mix(c0,c1,p_focus),fillw(d,0.055));
  }
  float a = p_aim;
  float w = p_spot*p_open;
  float t = clamp(q.y/p_height,0.0,1.0);
  float axis = mix(a,0.0,t);
  float halfBeam = max(0.0001, w*(1.0-0.89*t));
  float across = (q.x-axis)/halfBeam;
  float radial = length(vec2(q.x-a,q.y/tilt));
  if (p_layer < 2.5) {
    float edge = abs(q.x-axis)-halfBeam;
    float end = max(-q.y, (radial-w)*tilt);
    float beam = max(q.y-p_height,min(max(edge,-q.y),end));
    float rim = abs(across);
    float stripe = abs(across+0.53+0.035*sin(7.0*U));
    float shaft = 1.0-smoothstep(0.025,0.09,stripe);
    float shine = pow(t,4.0);
    vec3 ray = mix(c0,c1,0.23+0.58*rim);
    ray = mix(ray,c2,clamp(shine+0.36*shaft,0.0,1.0));
    float opacity = 0.19+0.24*t+0.18*shine+0.16*shaft+0.16*rim*rim;
    if (p_flat > 0.5) {
      float slit = min(abs(rim-0.82)-0.18, stripe-0.085);
      slit = min(slit,0.70-t);
      beam = max(beam,slit*halfBeam);
      opacity = 1.0;
    }
    float lens = length(vec2(q.x,(q.y-p_height)*2.8))-0.115*w;
    float cap = fillw(lens,0.09);
    return vec4(mix(ray,c2,cap),max(cap,fillw(beam,0.32)*opacity));
  }
  float pool = (radial-w)*tilt;
  float band = abs(radial-w*0.88)-w*0.045;
  vec3 light = mix(c0,c1,smoothstep(0.0,w,radial));
  light = mix(light,c2,fillw(band,0.12));
  float rise = 0.75+0.25*p_focus;
  return vec4(light,fillw(pool,0.17)*rise);
}`,
});
