import { defineShape } from '../core/define.ts';

const contours = `
float diveOval(vec2 p, vec2 r) {
  return (length(p / r) - 1.0) * min(r.x, r.y);
}
float diveBar(vec2 p, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p-a,v) / dot(v,v),0.0,1.0)) - r;
}
float diveBox(vec2 p, vec2 r, float k) {
  vec2 d = abs(p) - r + k;
  return length(max(d,0.0)) + min(max(d.x,d.y),0.0) - k;
}
`;

const waterline = { wave: 0, swell: 0.035, span: 0.9, xShift: 0, yShift: 0.5 };
const swimmer = contours + `
float submerged(vec2 uv) {
  float x = uv.x*p_span + p_xShift;
  float y = uv.y*p_span + p_yShift;
  return p_swell*(sin(11.0*x+p_wave)+0.43*sin(21.0*x-p_wave))-y;
}
`;

export const diveHood = defineShape({
  name: 'pinch-dive-hood', about: 'A hooded swimmer with a soft nose that narrows between the fingertips.',
  params: { ...waterline, grip: 0 },
  glsl: swimmer + `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x),uv.y);
  float suit = diveOval(q + vec2(0.0,0.61),vec2(0.71,0.275));
  float hood = diveOval(q - vec2(0.0,0.093),vec2(0.56,0.683));
  float ears = diveBox(q - vec2(0.535,0.09),vec2(0.081,0.161),0.072);
  float edge = min(min(hood,ears),suit);
  vec3 col = mix(c1,c0,0.16 + 0.7*fillw(suit + 0.032,0.1));
  float straps = abs(q.x + 0.32*q.y - 0.237) - 0.057;
  col = mix(col,c1,fillw(straps,0.08));
  col = mix(col,c0,fillw(ears+0.029,0.08));
  col = mix(col,c1,fillw(hood,0.25));
  col = mix(col,c0,fillw(hood+0.036,0.21));
  float stripe = abs(q.x - 0.18 + 0.18*(uv.y-0.58)) - 0.041;
  col = mix(col,c1,fillw(max(stripe,0.37-uv.y),0.055));
  float face = diveOval(q - vec2(0.0,0.027),vec2(0.454,0.504));
  col = mix(col,c1,fillw(face-0.032,0.15));
  col = mix(col,mix(c2,c0,0.21+0.29*q.x),fillw(face,0.14));
  float lips = diveOval(q + vec2(0.0,0.3),vec2(0.098,0.04-0.021*p_grip));
  col = mix(col,c1,fillw(lips,0.05));
  vec2 n = vec2(q.x/(1.0-0.48*p_grip),q.y-0.012*p_grip);
  float nose = min(diveOval(n+vec2(0.0,0.044),vec2(0.083,0.155)),
    diveOval(n+vec2(0.0,0.121),vec2(0.148,0.082)));
  col = mix(col,inked(c1,nose-0.021),fillw(nose-0.021,0.08));
  col = mix(col,mix(c0,c2,0.31),fillw(nose,0.08));
  float nostril = diveOval(n-vec2(0.071,-0.147),vec2(0.041,0.029-0.024*p_grip));
  col = mix(col,c1,fillw(nostril,0.034));
  col = mix(col,c2,fillw(diveOval(n-vec2(0.0,-0.086),vec2(0.043,0.019)),0.024));
  edge = max(edge,submerged(uv));
  return vec4(inked(col,edge*2.0),fillw(edge,0.18));
}`,
});

export const diveGoggles = defineShape({
  name: 'pinch-dive-goggles', about: 'Twin sealed lenses with a bridge, glints and eyes that squeeze shut.',
  params: { ...waterline, lens: 1, blink: 0, glint: 0 },
  glsl: swimmer + `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x),uv.y);
  vec2 v = q - vec2(0.26,0.209);
  v.y = (v.y-0.12*v.x) / p_lens;
  float glass = diveBox(v,vec2(0.239,0.192),0.123);
  float bridge = diveBox(q-vec2(0.0,0.274),vec2(0.158,0.079),0.05);
  float band = diveBox(q-vec2(0.505,0.217),vec2(0.118,0.068),0.038);
  float edge = min(min(glass,bridge),band);
  vec3 col = mix(c1,c0,fillw(edge+0.022,0.082));
  col = mix(col,c1,fillw(glass+0.053,0.13));
  col = mix(col,mix(c1,c2,0.55+0.9*v.y),fillw(glass+0.076,0.08));
  float eye = diveOval(v+vec2(0.026,0.019),vec2(0.046,0.075-0.062*p_blink));
  float lid = diveBar(v,vec2(-0.093,-0.014),vec2(0.049,0.008),0.016);
  float eyeLine = mix(eye,lid,p_blink);
  col = mix(col,inked(c1,eyeLine),fillw(eyeLine,0.044));
  float shine = diveBar(v,vec2(0.038+p_glint,0.08),vec2(0.087+p_glint,0.029),0.015);
  col = mix(col,c2,fillw(shine,0.027));
  edge = max(edge,submerged(uv));
  return vec4(inked(col,edge*2.6),fillw(edge,0.11));
}`,
});

export const pinchGlove = defineShape({
  name: 'pinch-dive-glove', about: 'An articulated thumb and index finger closing from opposite sides of the nose.',
  params: { ...waterline, grip: 0, away: 1, opening: 0.21 },
  glsl: swimmer + `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.49*p_away,-0.14*p_away);
  float gap = mix(p_opening,0.082,p_grip);
  vec2 thumb = vec2(-gap,-0.129+0.012*p_grip);
  vec2 tip = vec2(gap,-0.112+0.014*p_grip);
  vec2 joint = vec2(-gap+0.037,-0.273);
  vec2 knuckle = vec2(gap+0.084,-0.228);
  vec2 palm = vec2(0.091,-0.403);
  vec2 wrist = vec2(0.241,-0.522);
  float sleeve = diveBar(q,wrist,vec2(0.58-0.28*p_away,-0.704+0.28*p_away),0.127);
  float cuff = diveBar(q,wrist+vec2(-0.074,-0.118),wrist+vec2(0.082,0.114),0.052);
  float base = min(diveOval(q-palm,vec2(0.194,0.142)),diveBar(q,palm,wrist,0.111));
  float left = min(diveBar(q,thumb,joint,0.065),diveBar(q,joint,palm,0.075));
  float right = min(diveBar(q,tip,knuckle,0.059),diveBar(q,knuckle,palm,0.069));
  float hand = min(min(left,right),base);
  float edge = min(min(sleeve,cuff),hand);
  vec3 col = mix(c1,c2,fillw(cuff+0.013,0.044));
  col = mix(col,c1,fillw(hand-0.02,0.07));
  col = mix(col,c0,fillw(hand,0.076));
  for (int i=0;i<3;i++) {
    vec2 a = vec2(0.106+0.056*float(i),-0.304-0.043*float(i));
    float fold = diveBar(q,a,a+vec2(-0.064,-0.075),0.044);
    col = mix(col,c1,fillw(fold-0.014,0.037));
    col = mix(col,c0,fillw(fold,0.041));
    edge = min(edge,fold);
  }
  float pad = min(diveBar(q,thumb,thumb+vec2(0.012,-0.042),0.025),
    diveBar(q,tip,tip+vec2(0.026,-0.031),0.022));
  col = mix(col,mix(c0,c2,0.73),fillw(pad,0.034));
  edge = max(edge,submerged(uv));
  return vec4(inked(col,edge*2.7),fillw(edge,0.085));
}`,
});

export const diveSurface = defineShape({
  name: 'pinch-dive-surface', about: 'An oval patch of water with a rolling lip and a broken wake.',
  params: { wave: 0, swell: 0.033, dive: 0 },
  glsl: contours + `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_swell*(sin(11.0*x+p_wave)+0.43*sin(21.0*x-p_wave));
  float pool = diveOval(vec2(x,y+0.066),vec2(0.83+0.09*p_dive,0.165));
  float lip = y-0.045;
  float d = max(pool,lip);
  float crest = max(abs(lip+0.022)-0.019,abs(x)-0.706);
  float wake = max(abs(y+0.154-0.122*x*x)-0.015,abs(abs(x)-0.431)-0.159);
  vec3 col = mix(c1,c0,fillw(-y-0.123,0.082));
  col = mix(col,c2,fillw(min(crest,wake),0.031));
  return vec4(inked(col,d*3.2),fillw(d,0.082));
}`,
});
