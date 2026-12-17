import { defineShape } from '../core/index.ts';

// All three passes share the same pivot, so closing the play scales the whole assembly.
export const pouchDew = defineShape({
  name: 'pouch-dew',
  about: 'Gathered woven pouch, tied drawstring and beads of water on the cloth.',
  params: { layer: 0, angle: 0, width: 0.5, flat: 0, braid: 0.027, count: 6, radius: 0.08, ripple: 0, lightTurn: 0 },
  glsl: `float threadDist(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float cs = cos(p_angle), sn = sin(p_angle);
  vec2 q = uv - vec2(0.0, 0.81);
  q = vec2(cs*q.x + sn*q.y, cs*q.y - sn*q.x) + vec2(0.0, 0.81);
  float y = q.y;
  float x = q.x - p_ripple * smoothstep(0.1, 1.6, 0.81-y);
  float w = p_width;
  float f = p_flat;
  if (p_layer < 0.5) {
    // The side seam tightens at the drawstring and rounds out under the load.
    float tuck = smoothstep(-0.24, 0.36, y);
    float neck = 1.0 - 0.64*tuck + 0.25*smoothstep(0.34, 0.56, y);
    float gather = x / (w*neck);
    float top = 0.54 + 0.031*sin(9.5*gather + 0.4) + 0.018*cos(5.0*gather);
    float side = abs(x) - w*neck;
    vec2 edge = vec2(side, -0.73-y);
    float hem = length(max(edge + 0.30, 0.0)) + min(max(edge.x,edge.y)+0.30,0.0) - 0.30;
    float bag = max(hem, y-top);
    vec2 rect = abs(vec2(x,y+0.04)) - vec2(w+0.08,0.62);
    float panel = length(max(rect,0.0)) + min(max(rect.x,rect.y),0.0) - 0.066;
    float d = mix(bag,panel,f);
    float across = mix(gather,x/w,f);
    float pleat = sin(10.5*across + 0.7*sin(y*4.0)) + 0.32*cos(18.0*across);
    float ridge = smoothstep(-0.7,0.85,pleat) * (0.18 + 0.56*tuck);
    float shade = 0.78 - 0.38*across - 0.46*across*across + 0.26*y;
    shade += (ridge-0.28)*(1.0-0.56*f) - 0.26*(1.0-smoothstep(-0.72,-0.57,y));
    float warp = sin(77.0*x + 2.8*y + ridge*2.0);
    float weft = sin(82.0*y - 4.2*x);
    float weave = (warp + weft + 0.8*warp*weft) * (0.05 + 0.049*f);
    vec3 cloth = mix(c1,c0,clamp(shade+weave,0.0,1.0));
    cloth *= 0.62 + 0.26*clamp(shade,0.0,1.0) + weave;
    float seam = mix(hem,panel,f);
    float stitch = abs(seam+0.067) - 0.010;
    float ticks = 0.5 + 0.5*sin(69.0*(abs(x)-y));
    float sewn = fillw(stitch,0.022) * smoothstep(0.24,0.48,ticks) * (1.0-(1.0-f)*smoothstep(0.13,0.29,y));
    cloth = mix(cloth,c2,0.76*sewn);
    cloth = mix(cloth,c2,0.6*fillw(abs(y-top+0.042)-0.012,0.03)*(1.0-f));
    return vec4(inked(cloth,d),fillw(d,0.14));
  }
  if (p_layer < 1.5) {
    float r = p_braid;
    float loopD = abs(length(vec2(x*1.8,y-0.59))-0.22) - r;
    float tie = abs(y - 0.327 - 0.42*x*x) - 1.8*r;
    tie = max(tie,abs(x)-w*0.405-r*0.6);
    vec2 knot = vec2(x-w*0.29,y-0.337);
    float button = length(knot) - 2.3*r;
    vec2 bow = vec2(knot.x*0.86 + knot.y*0.50, knot.y*0.86 - knot.x*0.50);
    float loopBow = abs(length(vec2(bow.x-0.105,bow.y*1.65))-0.102)-r;
    float ends = min(threadDist(knot,vec2(0.0),vec2(0.134,-0.206)),threadDist(knot,vec2(0.0),vec2(0.03,-0.154)))-r*0.79;
    float d = min(min(min(tie,button),min(loopBow,ends)),max(loopD,0.486-y));
    float twist = 0.5 + 0.5*sin(116.0*(x+y*0.63));
    vec3 cord = mix(c0,c1,0.19+0.28*twist);
    cord = mix(cord,c2,0.65*fillw(button,0.05));
    cord = mix(cord,c1,fillw(abs(y-0.327-0.42*x*x)-0.006,0.022)*step(0.0,button)*step(abs(x),w*0.40));
    return vec4(inked(cord,d*2.8),fillw(d,0.045));
  }
  // Irregular spacing leaves room for the largest bead under the gathered shoulder.
  vec2 local = vec2(4.0);
  float best = 10.0;
  float rad = p_radius;
  for (int i=0; i<8; i++) {
    vec2 spot = vec2(-0.24,-0.124);
    float weight = 1.18;
    if (i==1) { spot = vec2(0.39,-0.385); weight = 0.96; }
    if (i==2) { spot = vec2(0.21,0.085); weight = 0.78; }
    if (i==3) { spot = vec2(-0.51,-0.49); weight = 0.65; }
    if (i==4) { spot = vec2(0.63,-0.154); weight = 0.54; }
    if (i==5) { spot = vec2(-0.04,-0.545); weight = 0.44; }
    if (i==6) { spot = vec2(-0.62,-0.298); weight = 0.46; }
    if (i==7) { spot = vec2(-0.32,0.118); weight = 0.52; }
    float a = float(i)*3.71 + PLAY*6.283185;
    vec2 pos = spot.xy + vec2(0.046*sin(a),0.021*cos(a));
    pos *= vec2(w*(1.0+0.29*f),1.0+0.19*f);
    pos.y += 0.132*f;
    float radius = p_radius*weight*(1.0+0.075*sin(a+p_lightTurn));
    vec2 b = (vec2(x,y) - pos) / radius;
    b.y *= 0.88 + 0.07*cos(a);
    b.x *= 1.0 + 0.23*b.y;
    float dist = (length(b)-1.0)*radius;
    if (float(i) < p_count && dist < best) { best = dist; local = b; rad = radius; }
  }
  vec2 b = local;
  float h = length(b);
  float glint = length(b - vec2(-0.29 + p_lightTurn*0.15,0.34));
  float lens = smoothstep(-0.3,0.95,-b.y+0.25*b.x);
  vec3 water = mix(c1*0.46,c0,0.26+0.74*lens);
  water = mix(water,c2,0.88*fillw((abs(h-0.74)-0.116)*rad,0.018)*lens);
  water = mix(water,c2+c0*0.64,fillw((glint-0.29)*rad,0.016));
  water = mix(water,c2,fillw((length(b-vec2(0.14,0.54))-0.102)*rad,0.012));
  water *= 1.0-0.63*smoothstep(0.84,1.0,h);
  return vec4(inked(water,best*4.2),fillw(best,0.04));
}`,
});
