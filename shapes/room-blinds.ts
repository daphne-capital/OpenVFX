import { defineShape } from '../core/index.ts';

// The same surface coordinates clip the shade and bend it over raised edges.
export const roomBlinds = defineShape({
  name: 'room-blinds',
  about: 'Window shadows projected onto a quilt and pillows or rows of book spines.',
  params: { layer: 0, shelves: 0, bars: 4, width: 0.4, tilt: 0.42, depth: 0.76, shift: 0 },
  glsl: `float roomBox(vec2 q, vec2 b, float r) {
  vec2 v = abs(q) - b + r;
  return length(max(v, 0.0)) + min(max(v.x,v.y),0.0) - r;
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float ax = abs(x);
  float frame;
  float cloth;
  float relief;
  vec3 wood;
  vec3 fabric;
  if (p_shelves < 0.5) {
    float board = roomBox(uv - vec2(0.0,0.525), vec2(0.64,0.312), 0.105);
    float post = roomBox(vec2(ax-0.615,y-0.51),vec2(0.058,0.35),0.028);
    float finial = length(vec2(ax-0.615,y-0.855))-0.079;
    float foot = roomBox(vec2(ax-0.714,y+0.735),vec2(0.074,0.13),0.024);
    float rail = roomBox(uv+vec2(0.0,0.635),vec2(0.834,0.11),0.043);
    frame = min(min(board,min(post,finial)),min(foot,rail));
    float panel = roomBox(uv-vec2(0.0,0.52),vec2(0.51,0.228),0.07);
    wood = mix(c0*0.56,c0,fillw(panel,0.33));
    wood = mix(wood,c1,fillw(min(finial,abs(panel)-0.017),0.14));
    wood = mix(wood,c2,fillw(abs(y+0.658)-0.016,0.12)*fillw(rail,0.2));
    float side = 0.69 - y*0.235;
    float s = x/side;
    float a = abs(s);
    float seam = 0.154 + 0.038*s*s - 0.016*sin(5.0*x);
    float roll = smoothstep(0.83,1.0,a);
    float drape = 0.018*cos(16.0*s) * smoothstep(0.38,0.61,-y);
    float bottom = y + 0.598 + drape;
    float mattress = roomBox(vec2(s*0.71,y+0.018-drape),vec2(0.71,0.583),0.082);
    vec2 pillow = vec2(ax-0.285,y-0.385+(ax-0.285)*0.11);
    pillow.y += 0.026*cos(pillow.x*13.0);
    pillow.x *= 1.0+0.075*cos(19.0*pillow.y);
    float piping = roomBox(pillow,vec2(0.256,0.176),0.06);
    cloth = min(mattress,piping);
    float fold = y-seam;
    float cuff = fillw(abs(fold+0.065)-0.072,0.23);
    float hem = fillw(abs(bottom-0.078)-0.016,0.18);
    float tuft = abs(fract((s+y*2.3)*1.5)-0.5);
    float crossTuft = abs(fract((s-y*2.3)*1.5)-0.5);
    float stitch = fillw(min(tuft,crossTuft)*0.25-0.011,0.075);
    fabric = mix(c0,c2,0.31*stitch+0.08*smoothstep(-0.5,0.08,y));
    fabric = mix(fabric,c2,max(hem,cuff));
    fabric = mix(fabric,c1,0.65*fillw(abs(fold+0.106)-0.012,0.11));
    fabric *= 1.0 - 0.31*roll - 0.23*smoothstep(0.414,0.48,-y);
    fabric = mix(fabric,0.6*c0,fillw(-fold,0.21));
    vec3 linen = mix(c1,c0,0.48*smoothstep(-0.105,-0.008,piping));
    linen = mix(linen,c2,0.6*fillw(abs(piping+0.028)-0.009,0.08));
    fabric = mix(fabric,linen,fillw(piping,0.15));
    relief = 0.045*smoothstep(0.0,0.12,-mattress) + 0.068*smoothstep(0.0,0.12,-piping)
      + 0.025*cuff - 0.05*roll - 0.078*smoothstep(0.38,0.6,-y);
  } else {
    float caseBox = roomBox(uv,vec2(0.784,0.812),0.027);
    float ledge = roomBox(vec2(x,abs(y)-0.808),vec2(0.849,0.055),0.018);
    frame = min(caseBox,ledge);
    float row = clamp(floor((y+0.75)/0.5),0.0,2.0);
    float h = y+0.75-0.5*row;
    float bay = roomBox(vec2(x,h-0.25),vec2(0.698,0.212),0.012);
    wood = mix(c0,c0*0.26,fillw(bay,0.21));
    wood = mix(wood,c1,fillw(min(ledge,abs(h-0.019)-0.011),0.12));
    float index = floor((x+0.682)/0.124);
    float pick = hash21(vec2(index,row));
    float bx = x + 0.62 - index*0.124;
    float height = 0.25+pick*0.154;
    float by = h-0.04;
    cloth = max(bay,roomBox(vec2(bx,by-height*0.5),vec2(0.058,height*0.5),0.012));
    fabric = mix(c0,c2,step(0.48,pick));
    fabric = mix(fabric,c1,0.76*fillw(min(abs(by-0.05),abs(by-height+0.06))-0.014,0.075));
    fabric *= 1.0 - 0.27*smoothstep(0.025,0.057,abs(bx));
    relief = 0.073*fillw(bay,0.15) - 0.045*fillw(cloth,0.11);
  }
  if (p_layer < 0.5) return vec4(inked(wood,frame),fillw(frame,0.38));
  if (p_layer < 1.5) return vec4(inked(fabric,cloth),fillw(cloth,0.25));
  float projection = y-p_tilt*x+relief;
  float phase = projection*p_bars*0.5 - p_shift - PLAY*0.6;
  float d = (abs(fract(phase+0.5)-0.5)-0.5*p_width)*2.0/p_bars;
  if (p_bars < 1.5) {
    d = abs(projection-0.88*tanh(2.2*p_shift)-(PLAY-0.5)*0.14)-p_width;
  }
  float silhouette = min(frame,cloth);
  float shade = max(d,silhouette);
  vec3 surface = mix(wood,fabric,fillw(cloth,0.18));
  vec3 tint = mix(surface,c0,0.36+0.16*smoothstep(-0.9,0.9,x));
  tint = mix(tint,c2,0.12*smoothstep(-0.07,0.0,d));
  float strength = EDGE < 0.2 ? 1.0 : 0.5+0.5*p_depth;
  return vec4(tint*(1.0-0.74*p_depth),fillw(shade,0.33)*strength);
}`,
});
