import { defineShape } from '../core/define.ts';

// The two passes share the same key cuts. The light can also sit on a game's own keyboard.
export const pianoKeys = defineShape({
  name: 'piano-key-flash',
  about: 'Seven bevelled naturals with raised accidentals, or just their struck faces.',
  params: { sharps: 0.56, lights: 0, a: 0, b: 0, c: 0, d: 0, e: 0, sheen: 0.5 },
  glsl: `float pianoBox(vec2 q, vec2 halfSize, float r) {
  vec2 v = abs(q) - halfSize + r;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  // Distances across the keyboard are in white-key widths.
  float x = uv.x * 4.12;
  float y = uv.y * 1.12;
  float k = floor(x + 0.5);
  float localX = x - k;
  float note = p_a;
  if (k == -2.0) note = p_b;
  else if (k == 2.0) note = p_c;
  else if (k == -1.0) note = p_d;
  else if (k == 1.0) note = p_e;
  else if (k != 0.0) note = 0.0;
  float front = -0.78 - 0.09 * note;
  float bed = pianoBox(vec2(x,y), vec2(3.69,0.96), 0.10);
  float halfKey = 0.5 - clamp(PIXEL * 2.0, 0.026, 0.11);
  float face = max(abs(k)-3.1, pianoBox(vec2(localX, y-(0.77+front)*0.5), vec2(halfKey,(0.77-front)*0.5), 0.054));
  float gap = floor(x);
  float bx = x - gap - 0.5;
  float black = pianoBox(vec2(bx, y-0.8+p_sharps*0.8),vec2(0.295,p_sharps*0.8),0.047);
  if (gap == -1.0 || gap < -3.0 || gap > 2.0) black = 2.0;
  if (p_lights > 0.5) {
    float pool = clamp(1.0 - length(vec2(localX*1.9,(y+0.47)*1.25)), 0.0, 1.0);
    float band = 1.0-smoothstep(0.0,0.14,abs(y-front-0.13));
    vec3 lit = mix(c0,c1,clamp(0.48+0.5*y,0.0,1.0));
    lit = mix(lit,c2,clamp(pool*pool+band*0.7,0.0,1.0));
    float cut = max(face,-black+0.012);
    if (EDGE < 0.2) cut = max(cut, y-front-1.9*sqrt(note));
    float opacity = EDGE < 0.2 ? step(0.015,note) : note;
    return vec4(lit,fillw(cut,0.12)*opacity);
  }
  vec3 lacquer = c1 * 0.19;
  vec3 body = mix(lacquer,c1,0.23+0.19*y);
  body = mix(body,c2,0.85*stroke(y-0.83,0.041));
  body = mix(body,c1,0.45*stroke(y+0.90,0.032));
  float shine = 1.0-smoothstep(0.025,0.19,abs(y-0.18*x+p_sheen));
  vec3 ivory = mix(c0,c2,0.09+0.27*smoothstep(-0.6,0.79,y));
  ivory = mix(ivory,c1,0.47*(1.0-smoothstep(0.07,0.105,y-front)));
  ivory *= 0.92+0.08*shine-0.28*halo(max(black,0.0),0.11);
  body = mix(body,ivory,fillw(face,0.11));
  float lip = smoothstep(0.025,0.08,y-0.8+p_sharps*1.6);
  float bevel = 1.0-smoothstep(0.018,0.065,abs(bx+0.21));
  vec3 ebony = mix(lacquer,c1,lip*(0.15+0.2*shine));
  ebony = mix(ebony,c2,0.31*bevel*lip);
  body = mix(body,ebony,fillw(black,0.1));
  return vec4(inked(body,bed*1.6),fillw(bed,0.28));
}`,
});
