import { defineShape } from '../core/define.ts';

// Both passes use the same chipped silhouette and fault lines. The second pass
// carries only light, so the cracks still travel over a game's own artwork.
export const sentinelStone = defineShape({
  name: 'sentinel-stone',
  about: 'Carved stone planes and the light spreading out of two broken sockets.',
  params: { veins: 0, reach: 0, split: 0.018, spacing: 0.33, fault: 0, heat: 0, mute: 0 },
  glsl: `float groove(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b-a;
  return length(v-a-ab*clamp(dot(v-a,ab)/dot(ab,ab),0.0,1.0));
}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float side = sign(uv.x);
  vec2 v = vec2(x,y);
  float face = max(max(x-0.72, y-0.86), -y-0.88);
  face = max(face, max(x+y-1.32, x-y-1.14)*0.71);
  face = max(face, x-0.68+max(-y,0.0)*0.24);
  float crown = max(max(x-0.78,abs(y-0.61)-0.135), x+y-1.415);
  float ear = max(abs(x-0.67)-0.145,abs(y+0.06)-0.32);
  ear = max(ear,x-y*0.32-0.85);
  float edge = min(min(face,crown),ear);
  float notch = abs(y-0.59*side-0.035)-0.94*(x-0.63);
  edge = max(edge,-notch);
  vec2 eye = vec2(p_spacing,0.085);
  vec2 e = v-eye;
  float h = e.y-0.26*e.x;
  float socket = max(abs(e.x)-0.245,abs(h)+abs(e.x)*0.34-0.165);
  float skew = side*(0.065+p_fault*0.62);
  vec2 a = vec2(0.39+skew,0.30-0.035*side);
  vec2 b = vec2(0.32+skew,0.40+skew);
  vec2 c = vec2(0.49+skew,0.59+0.055*side);
  vec2 d = vec2(0.41+skew*2.0,0.9);
  vec2 f = vec2(0.45-skew,-0.155);
  vec2 g = vec2(0.31-skew,-0.32);
  vec2 j = vec2(0.405-skew,-0.46+skew);
  float top = min(groove(v,eye,a),groove(v,a,b));
  top = min(top,min(groove(v,b,c),groove(v,c,d)));
  top = min(top,groove(v,c,vec2(0.74,0.51+skew))+0.006);
  float lower = min(groove(v,eye,f),groove(v,f,g));
  lower = min(lower,min(groove(v,g,j),groove(v,j,vec2(0.21-skew,-0.86))));
  lower = min(lower,groove(v,f,vec2(0.68,-0.24+skew))+0.005);
  float dist = length(e);
  float crack = min(top,lower)-max(0.52*PIXEL,p_split*(1.45-dist));
  if (p_veins > 0.5) {
    float front = p_reach-dist;
    float vein = max(max(crack+0.12*p_split,-front),max(edge+0.012,-socket-0.046));
    float fire = fillw(vein,0.045);
    vec3 light = mix(c0,c1,smoothstep(0.0,0.55,front));
    light = mix(light,c2,1.0-smoothstep(0.0,0.105,abs(front)));
    return vec4(light,max(fire,EDGE*0.45*halo(max(vein,0.0),0.044)));
  }
  // A hewn cheek and lower jaw, lit from above the left temple.
  float grain = vnoise(uv*34.0+PLAY*7.0)-0.5;
  float plane = 0.68-0.16*side+grain*0.13;
  if (x > 0.53+0.19*y) plane *= 0.54;
  if (y < -0.12-abs(x-0.36)*0.84) plane *= 0.67;
  if (y < -0.72+x*0.18) plane *= 0.66;
  if (ear < 0.0 && x > 0.59+0.12*y) plane = 0.28+0.24*step(x,0.74);
  if (crown < 0.0) plane = 0.59+0.29*step(0.66,y)-0.23*step(y,0.52);
  if (abs(y-0.635) < 0.021 && x > 0.18) plane *= 0.28;
  float jewel = x+0.76*abs(y-0.61);
  if (jewel < 0.172) plane = 0.17;
  if (jewel < 0.133) plane = 0.83-0.23*side+0.16*sign(y-0.61);
  if (abs(h-0.205)<0.071 && x<0.61) plane = 0.92-0.13*side;
  if (socket < 0.025) plane = 0.36;
  if (socket < 0.0) plane = 0.075;
  if (x < 0.086-0.19*y && y > -0.345+0.54*x && y < 0.25) {
    plane = 0.74-0.38*side;
    if (y < -0.19-0.45*x) plane = 0.22;
  }
  float lip = y+0.46+0.17*x;
  if (x < 0.235 && abs(lip)<0.076-0.12*x) plane = lip>0.0 ? 0.51 : 0.85;
  if (x < 0.25 && abs(lip)<0.018) plane = 0.07;
  if (abs(x-0.25+y*0.03)<0.018 && y < -0.50) plane *= 0.52;
  // Keep broad shadow planes in the secondary hue, with the chisel bevels
  // carrying the accent. Only mute the colour on an unstyled carving.
  vec3 stone = mix(c0,c1,smoothstep(0.48,0.76,plane));
  stone = mix(stone,c2,0.51*step(0.82,plane));
  float grey = stone.r*0.25+stone.g*0.6+stone.b*0.15;
  stone = mix(stone,vec3(grey),p_mute)*min(1.0,plane*1.22);
  stone *= 1.0-0.88*fillw(crack,0.05);
  stone += c2*p_heat*0.44*halo(max(socket,0.0),0.155);
  return vec4(inked(stone,edge),fillw(edge,0.28));
}`,
});

export const sentinelGaze = defineShape({
  name: 'sentinel-gaze',
  about: 'Twin tapered eyes that kindle from pinpoints and cast a horizontal flare.',
  params: { spacing: 0.33, opening: 1, height: 1, flare: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x)-p_spacing;
  float y = uv.y-0.085-0.26*x;
  float w = 0.218*p_opening;
  float h = 0.107*p_opening*p_height;
  float d = max(abs(x)-w,abs(y)+0.37*abs(x)*p_height-h);
  float heart = length(vec2(x,y*1.72));
  float hot = 1.0-smoothstep(0.02,0.19,heart);
  vec3 flame = mix(c0,c1,hot);
  flame = mix(flame,c2,fillw(d+0.041,0.08));
  float streak = abs(uv.y-0.085)+0.078*abs(x)-0.041*p_flare;
  float ray = fillw(streak,0.032)*p_flare;
  float spill = EDGE*halo(max(d,0.0),0.13+0.073*p_flare)*p_opening;
  float a = max(max(fillw(d,0.1),ray),spill*0.85);
  return vec4(mix(flame,c2,ray),a);
}`,
});
