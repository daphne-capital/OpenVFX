import { defineShape } from '../core/define.ts';

// All four passes share the same waterline, cut planes and light paths. In the
// mirror pass the height of each halo becomes a foreshortened depth on the ice.
export const floeHalos = defineShape({
  name: 'ice-floe-halos', about: 'A broken prism of ice, its waterline, and paired real and mirrored ellipses.',
  params: { layer: 0, thickness: 0.24, lift: 0.34, span: 0.52, width: 0.034, polish: 0.86,
    count: 2, sweep: 1, wave: 0, turn: 0, roll: 0, cut: 0 },
  glsl: `float iceLine(vec2 a, vec2 b, vec2 q) {
  vec2 ab = b-a;
  return length(q-a-ab*clamp(dot(q-a,ab)/dot(ab,ab),0.0,1.0));
}
vec4 shape(vec2 uv) {
  // Reserve a margin for the foreshortened wake and the bloom of the upper ring.
  uv *= 1.18;
  vec2 q = uv - vec2(0.042*p_turn, -0.095+p_wave);
  q.y -= q.x*(0.043*p_roll+0.03*p_cut);
  float x = q.x;
  float ax = abs(x);
  float rim = min(0.262-abs(x+0.12)*0.105, min(0.452-0.56*abs(x-0.045), 1.26-1.63*ax));
  float lip = max(-0.298+0.16*abs(x-0.13-p_cut*0.14), max(-0.488+0.57*abs(x+0.02),-1.14+1.45*ax));
  float top = max(q.y-rim, lip-q.y);
  float base = lip-p_thickness*(0.93+0.11*cos(x*9.0+p_cut));
  float body = max(max(q.y-rim,base-q.y),ax-0.737-0.12*min(q.y,0.0));
  if (p_layer < 0.5) {
    vec2 water = uv - vec2(0.02*p_turn,-0.13-p_thickness*0.93);
    water.y += 0.012*sin(water.x*18.0+3.0*p_turn);
    float r = length(water*vec2(1.0,3.55));
    float gap = abs(sin(water.x*8.0+water.y*6.0+p_roll));
    float line = min(abs(r-0.81-0.037*p_roll),abs(r-0.933-0.024*p_turn)+0.013);
    float a = stroke(line,0.052)*smoothstep(0.17,0.32,gap);
    vec3 tint = mix(c1,c0,smoothstep(-0.1,0.18,water.y+0.15*p_roll));
    return vec4(mix(tint,c2,0.54*pow(gap,8.0)),a);
  }
  if (p_layer < 1.5) {
    float depth = clamp((lip-q.y)/p_thickness,0.0,1.0);
    float slope = x+depth*0.07;
    float cut = step(0.0,slope+0.52)*0.26+step(-0.24,slope)*0.35-step(0.15,slope)*0.47+step(0.55,slope)*0.32;
    float frost = step(0.8,fract(6.0*x+0.18*depth+p_cut))*0.17;
    float facet = step(0.52,fract(slope*3.0+0.33*depth+p_cut));
    vec3 wall = mix(c1,c0,clamp(cut+frost+0.32+0.22*facet-0.38*depth,0.0,1.0));
    wall = mix(wall,c2,0.42*fillw(abs(q.y-base)-0.014,0.06));
    float pane = 0.17+0.18*step(0.1,q.y+0.5*x)+0.14*step(0.05,q.y-0.32*x);
    vec3 face = mix(c0,c2,pane+0.22*(1.0-smoothstep(0.01,0.09,abs(x-q.y*0.68-p_turn*0.42))));
    float crack = min(iceLine(vec2(-0.62,-0.15),vec2(-0.37,-0.085),q),iceLine(vec2(-0.37,-0.085),vec2(-0.24,0.032),q));
    crack = min(crack,iceLine(vec2(-0.37,-0.085),vec2(-0.415,0.03),q));
    crack = min(crack,iceLine(vec2(0.24,0.068),vec2(0.49,0.21),q));
    face = mix(face,c1,0.62*stroke(crack,0.012));
    vec3 ice = mix(wall,face,fillw(top,0.12));
    ice = mix(ice,c2,0.91*stroke(top,0.029));
    return vec4(inked(ice,body*2.6),fillw(body,0.16));
  }
  bool mirror = p_layer < 2.5;
  float alpha = 0.0;
  vec3 color = c0;
  for (int i=0;i<3;i++) {
    float n = float(i);
    if (n < p_count) {
      float radius = p_span*(1.0-0.245*n)*(1.0+0.045*p_roll);
      float height = p_lift+0.232*n+0.03*p_turn-0.55*p_wave;
      vec2 h = q-vec2(0.045*p_roll, height);
      float tilt = 0.19;
      if (mirror) {
        h = q-vec2(0.045*p_roll,0.14-0.38*height+0.85*p_wave);
        h.y += 0.014*sin(18.0*h.x+3.0*p_roll)+0.025*abs(h.x+0.19);
        tilt = 0.265;
      }
      vec2 v = vec2(h.x,h.y/tilt);
      vec2 dir = v/max(0.001,length(v));
      float d = abs(length(v)-radius)/max(1.0,length(vec2(dir.x,dir.y/tilt)));
      float w = p_width*(1.0-0.12*n)*(mirror ? 0.74 : 1.0);
      float angle = n*2.3+p_sweep*2.1*p_turn+0.5;
      float sheen = pow(abs(dot(dir,vec2(cos(angle),sin(angle)))),12.0);
      float band = stroke(d,w*(1.0+0.6*sheen));
      float light = max(band,0.52*EDGE*halo(d,w*2.7));
      vec3 tint = mix(c0,c1,0.27+0.25*dir.x);
      tint = mix(tint,c2,clamp(sheen+0.45*stroke(d,w*0.36),0.0,1.0));
      if (mirror) {
        light *= fillw(max(body,top)+0.013,0.08)*(EDGE > 0.2 ? p_polish : 1.0);
        tint = mix(c1,mix(c0,tint,0.48),EDGE > 0.2 ? 1.0 : p_polish);
      }
      color = mix(color,tint,step(alpha,light));
      alpha = max(alpha,light);
    }
  }
  return vec4(color,alpha);
}`,
});
