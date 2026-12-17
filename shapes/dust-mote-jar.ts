import { defineShape } from '../core/index.ts';

export const dustJarGlass = defineShape({
  name: 'dust-jar-glass',
  about: 'A rolled glass foot, curved shoulders and a fluted lid viewed just above the rim.',
  params: { breadth: 1, wall: 0.035, cap: 0.16, plane: 0, crack: 0 },
  glsl: `float jarBox(vec2 v, vec2 halfSize, float corner) {
  vec2 q = abs(v) - halfSize + corner;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - corner;
}
float jarLine(vec2 v, vec2 a, vec2 b) {
  vec2 e = b-a;
  return length(v-a-e*clamp(dot(v-a,e)/dot(e,e),0.0,1.0));
}
vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x / p_breadth, uv.y);
  float x = v.x, y = v.y;
  float w = p_wall;
  float bow = 0.067*x*x;
  float body = jarBox(vec2(x,y+0.107-bow),vec2(0.642,0.738),0.196);
  float neck = jarBox(vec2(x,y-0.622-bow),vec2(0.479,0.109),0.042);
  float shell = min(body, neck);
  if (p_plane < 0.5) {
    float rim = stroke(shell,w);
    float foot = stroke(y+0.756-0.15*x*x,w*0.83)*fillw(body+0.012,0.05);
    float lip = stroke(y-0.656-bow,w*0.72)*fillw(neck,0.045);
    float d = min(abs(shell)-w*0.5,abs(y+0.756-0.15*x*x)-w*0.4);
    vec3 col = mix(c1,c0,smoothstep(-0.55,0.42,y-0.5*x));
    col = mix(col,c2,0.74*foot);
    float light = EDGE > 0.2 ? fillw(shell,0.035)*(0.055+0.21*halo(abs(shell),0.15)) : 0.0;
    return vec4(mix(col,inked(col,d*0.27+min(d,0.0)*2.4),0.18),max(max(rim,foot),max(light,lip)));
  }
  if (p_plane < 1.5) {
    float h = y-0.705-0.14*x*x;
    float lid = jarBox(vec2(x,h-0.5*p_cap),vec2(0.544,0.5*p_cap),0.043);
    float flute = smoothstep(0.3,0.8,cos(56.0*x+28.0*x*x*x))*smoothstep(0.01,0.044,h);
    vec3 col = mix(c1,c0,0.23+0.38*flute+0.22*cos(7.0*x+1.3));
    col = mix(col,c2,smoothstep(p_cap-0.034,p_cap-0.025,h));
    float top = length(vec2(x/0.524,(y-0.729-p_cap)/0.055))-1.0;
    float face = fillw(top*0.055,0.06);
    col = mix(col,mix(c0,c2,0.63*smoothstep(-0.42,0.5,-x)),face);
    return vec4(inked(col,min(lid,top*0.055)),max(fillw(lid,0.14),face));
  }
  float dash = min(jarLine(v,vec2(-0.536,0.12),vec2(-0.536,0.422))-w*0.82,
                   jarLine(v,vec2(-0.536,-0.042),vec2(-0.536,0.014))-w*0.63);
  float gleam = min(dash,jarLine(v,vec2(0.553,-0.55),vec2(0.553,-0.213))-w*0.43);
  float corner = abs(length(v-vec2(-0.441,0.468))-0.115)-w*0.51;
  gleam = min(gleam,max(corner,max(x+0.448,0.46-y)));
  float glint = fillw(gleam,0.044);
  float fracture = min(jarLine(v,vec2(0.446,0.63),vec2(0.194,0.33)),jarLine(v,vec2(0.194,0.33),vec2(0.291,0.199)));
  fracture = min(fracture,jarLine(v,vec2(0.291,0.199),vec2(-0.092,-0.126)));
  fracture = min(fracture,jarLine(v,vec2(-0.092,-0.126),vec2(0.032,-0.235)));
  fracture = min(fracture,jarLine(v,vec2(0.032,-0.235),vec2(-0.247,-0.628)));
  float branch = min(jarLine(v,vec2(0.194,0.33),vec2(-0.062,0.319)),jarLine(v,vec2(-0.062,0.319),vec2(-0.201,0.172)));
  branch = min(branch,jarLine(v,vec2(0.196,0.118),vec2(0.486,0.006)));
  fracture = min(fracture,branch*(1.35+1.7*abs(x-0.194)));
  float split = p_crack > 0.0 ? stroke(fracture,0.041*p_crack) : 0.0;
  float glimmer = EDGE > 0.2 ? halo(fracture,0.09)*p_crack*0.62 : 0.0;
  return vec4(mix(mix(c0,c1,step(0.0,x)),c2,max(split,glimmer)),max(glint,max(split,glimmer)));
}`,
});

export const dustJarOrbit = defineShape({
  name: 'dust-jar-orbit',
  about: 'A strand of suspended grains with a short, curved wake on the near side of each turn.',
  params: { breadth: 1, grain: 0.03, radius: 0.4, pitch: 0.12, phase: 0, travel: 0, count: 8, trail: 1, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(uv.x / p_breadth,uv.y);
  vec3 col = c0;
  float alpha = 0.0;
  for (int i=0; i<8; i++) {
    float j = float(i);
    float activeGrain = step(j+1.0,p_count);
    vec2 key = vec2(p_phase+PLAY,j+1.0);
    float a = hash21(key);
    float b = hash21(key+3.65);
    float height = (j+0.14+0.72*b)/8.0;
    float theta = p_travel + 8.7*height + p_phase + 1.6*a;
    float orbit = p_radius*(0.38+0.62*b);
    float depth = 0.5+0.5*sin(theta);
    float y = -0.59+0.97*height + p_pitch*sin(theta+0.4) + 0.04*cos(2.0*theta+a*6.28);
    vec2 center = vec2(orbit*cos(theta),y);
    vec2 d = v-center;
    float r = max(PIXEL*0.65,p_grain*(0.48+0.76*a)*(0.69+0.57*depth));
    if (EDGE <= 0.2) r = max(r,p_grain*0.82);
    float dist = length(d);
    float speck = fillw(dist-r,r);
    vec2 tangent = vec2(-orbit*sin(theta),p_pitch*cos(theta+0.4)-0.08*sin(2.0*theta+a*6.28));
    // Project the grain onto its curved wake, then taper the stroke to a point.
    float arc = 0.86*p_trail;
    float along = clamp(-dot(d,tangent)/max(dot(tangent,tangent),0.0001),0.0,arc);
    float t = theta-along;
    vec2 past = vec2(orbit*cos(t),y+p_pitch*(sin(t+0.4)-sin(theta+0.4)));
    past.y += 0.04*(cos(2.0*t+a*6.28)-cos(2.0*theta+a*6.28));
    float fade = 1.0-along/(arc+0.001);
    float wake = length(v-past);
    float tail = fillw(wake-r*0.7*fade,r*0.45)*step(0.58,a)*step(0.01,p_trail);
    float glow = EDGE > 0.2 ? halo(dist,r*(2.8+1.8*p_shine))*0.46*p_shine : 0.0;
    float coverage = activeGrain*max(max(speck,tail),glow);
    vec3 tone = mix(c1,c0,depth);
    tone = mix(tone,c2,speck*(0.32+0.66*a));
    col = mix(col,tone,step(alpha,coverage));
    alpha = max(alpha,coverage);
  }
  return vec4(col,alpha);
}`,
});
