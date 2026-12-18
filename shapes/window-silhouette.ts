import { defineShape } from '../core/define.ts';

export const roomGlass = defineShape({
  name: 'passing-room-glass',
  about: 'A frosted pane lit from inside, with a moving penumbra and slant reflections.',
  params: { lamp: 0.23, across: 0, shine: 0.14, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 edge = abs(uv) - vec2(0.77, 0.65);
  float d = max(edge.x, edge.y);
  float pool = length((uv - vec2(p_lamp, 0.14)) * vec2(0.82, 0.95));
  float hot = 1.0 - smoothstep(0.07, 0.91, pool);
  float seam = uv.x - 0.34*uv.y + 0.47;
  float gloss = fillw(abs(seam)-p_shine*0.5, 0.12) + fillw(abs(seam-p_shine*0.86)-p_shine*0.14, 0.05);
  float shadow = 1.0 - smoothstep(0.05,0.42,abs(uv.x-p_across));
  float lip = smoothstep(-0.14,0.0,d);
  vec3 col = mix(c0,c1,0.18+0.65*smoothstep(-0.6,0.7,uv.y));
  col = mix(col,c2,0.68*hot + 0.21*gloss);
  col *= p_power * (1.0 - 0.29*lip - 0.24*shadow*(0.74-uv.y));
  return vec4(inked(col,d),fillw(d,0.12));
}`,
});

export const passingProfile = defineShape({
  name: 'passing-room-profile',
  about: 'Side profile in a high collared coat, clipped by the reveals as the arms and knees swing.',
  params: { across: 0, stride: 0, bounce: 0, height: 1, breadth: 1, lean: 0.08, ratio: 1, tone: 0.12 },
  glsl: `float limb(vec2 v, vec2 a, vec2 b, float ra, float rb) {
  vec2 span = b-a;
  float h = clamp(dot(v-a,span)/dot(span,span),0.0,1.0);
  return length(v-a-h*span) - mix(ra,rb,h);
}
float sleeve(vec2 v, float stepX) {
  vec2 shoulder = vec2(-0.025, 0.032);
  vec2 elbow = vec2(-0.063+0.137*stepX,-0.218+0.034*stepX*stepX);
  vec2 cuff = elbow+vec2(0.088+0.137*stepX, -0.206+0.114*stepX);
  float upper = limb(v,shoulder,elbow,0.096,0.067);
  float lower = limb(v,elbow,cuff,0.067,0.051);
  vec2 hand = cuff+vec2(0.021+0.025*stepX,-0.076);
  return min(min(upper,lower),limb(v,cuff,hand,0.032,0.039));
}
vec4 shape(vec2 uv) {
  vec2 clipEdge = abs(uv)-vec2(0.766,0.646);
  vec2 q = vec2((uv.x-p_across)*p_ratio,uv.y+0.64-p_bounce)/p_height;
  q.y -= 0.64;
  q.x = q.x/p_breadth - p_lean*(q.y+0.36);
  vec2 h = q-vec2(0.04,0.318);
  float head = length(h*vec2(1.12,0.94))-0.137;
  float jaw = limb(h,vec2(0.013,-0.046),vec2(0.064,-0.126),0.091,0.044);
  float nose = limb(h,vec2(0.10,0.001),vec2(0.153,-0.063),0.026,0.009);
  float hair = limb(h,vec2(-0.032,0.051),vec2(0.104,0.088),0.111,0.035);
  float nape = limb(h,vec2(-0.074,0.027),vec2(-0.104,-0.118),0.058,0.017);
  float face = min(min(head,jaw),min(nose,min(hair,nape)));
  float neck = limb(q,vec2(0.006,0.257),vec2(-0.017,0.095),0.081,0.103);
  float collar = limb(q,vec2(-0.113,0.156),vec2(0.093,0.102),0.042,0.049);
  float chest = limb(q,vec2(-0.006,-0.015),vec2(0.008,-0.324),0.16,0.131);
  float hem = max(abs(q.x+0.024)-0.147+0.22*(q.y+0.31),abs(q.y+0.364)-0.142);
  float coat = min(min(collar,chest),hem);
  float nearArm = sleeve(q,p_stride);
  float farArm = sleeve(q,-p_stride);
  float legs = min(limb(q,vec2(0.0,-0.394),vec2(-0.24*p_stride,-0.83),0.109,0.078),
                   limb(q,vec2(0.0,-0.394),vec2(0.24*p_stride,-0.83),0.109,0.078));
  float body = min(min(face,neck),min(coat,legs));
  float d = min(body,min(nearArm,farArm));
  float rim = 1.0-smoothstep(0.0,0.028,-d);
  vec3 shade = c0*(p_tone+0.055*fillw(nearArm,0.18));
  shade += c1*rim*(0.10+0.09*q.y);
  return vec4(inked(shade,d),fillw(max(max(clipEdge.x,clipEdge.y),d),0.24));
}`,
});

export const raisedBlind = defineShape({
  name: 'passing-room-blind',
  about: 'A rolled-up blind with a hanging pull at the jamb.',
  params: { drop: 0.1, cord: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float y = 0.643-uv.y;
  float cloth = max(abs(uv.x)-0.762,abs(y-0.5*p_drop)-0.5*p_drop);
  float fold = 0.5+0.5*cos(y*12.56637/p_drop);
  float string = max(abs(uv.x-0.635)-max(0.008,0.48*PIXEL),abs(y-p_cord*0.5)-p_cord*0.5);
  float pull = length(vec2(uv.x-0.635,(y-p_cord)*0.65))-0.03;
  float d = min(cloth,min(string,pull));
  vec3 fabric = mix(c0*0.26,c1*0.53,fold);
  vec3 col = mix(c0*0.36,fabric,fillw(cloth,0.12));
  col = mix(col,c2,fillw(pull+0.014,0.038));
  return vec4(inked(col,4.0*d),fillw(d,0.08));
}`,
});

export const windowJoinery = defineShape({
  name: 'passing-room-joinery',
  about: 'Recessed casing with bevelled inner edges and an overhanging sill.',
  params: { trim: 0.085, grooves: 2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 inset = abs(uv)-vec2(0.755,0.635);
  float r = max(inset.x,inset.y);
  float casing = max(-r,r-p_trim);
  vec2 shelf = abs(uv-vec2(0.0,-0.667-p_trim))-vec2(0.824+p_trim,0.047);
  float sill = max(shelf.x,shelf.y);
  float d = min(casing,sill);
  float bevel = 1.0-smoothstep(0.0,p_trim*0.45,r);
  float flute = 0.5+0.5*cos(6.283185*p_grooves*r/p_trim);
  vec3 wood = c0*(0.25+0.18*flute);
  wood = mix(wood,c1,0.78*bevel);
  float top = smoothstep(-0.02,0.012,uv.y+0.667+p_trim);
  vec3 ledge = mix(c0*0.24,c2*(1.0-0.6*abs(uv.x)),top);
  return vec4(inked(mix(wood,ledge,fillw(sill,0.1)),d*2.8),fillw(d,0.15));
}`,
});
