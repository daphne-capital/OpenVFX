import { defineShape } from '../core/define.ts';

export const sapFlow = defineShape({
  name: 'sap-flow',
  about: 'Viscous rivulets with a convex wet rim and pockets of trapped air.',
  params: { run: 1, width: 0.07, spread: 0.37, bend: 0.058, pool: 0.16, bubbles: 4, phase: 0, progress: 0, power: 0, coat: 1 },
  glsl: `float groove(float y, float phi) {
  return p_bend * (sin(7.3*y + phi) + 0.25*sin(18.0*y - phi));
}
vec4 shape(vec2 uv) {
  float d = 3.0;
  float lightBand = 0.0;
  float glint = 0.0;
  float air = 0.0;
  float still = 1.0 - smoothstep(0.0, 0.32, p_run);
  for (int i=0; i<3; i++) {
    float side = float(i)-1.0;
    float phi = p_phase + 2.3*side;
    float weight = 1.0 - abs(side)*0.18 + 0.06*side;
    float top = (0.65-0.1*abs(side)+0.08*side)*p_run + still*(0.22*side-0.12*cos(phi));
    float t = clamp(p_progress-abs(side)*0.14+side*0.09,0.0,1.0);
    float travel = smoothstep(0.0,1.0,t) + 0.046*sin(12.566*t)*sin(3.14159*t);
    float tip = top - p_run*(1.25-0.29*abs(side)+0.16*side)*travel;
    float y = clamp(uv.y,tip,top);
    float x = uv.x - side*p_spread - groove(y,phi);
    float r = weight*p_width*(1.0+0.18*sin(18.0*y+phi)+0.22*cos(8.0*y-phi))*(1.0-0.31*smoothstep(tip,tip+0.7,y));
    float stem = length(vec2(x,uv.y-y))-r;
    vec2 b = uv - vec2(side*p_spread+groove(tip,phi),tip);
    float radius = p_pool*weight*(0.73+0.23*t+0.16*p_power);
    vec2 q = b * vec2(1.05-0.39*still,0.89+0.23*still);
    float bead = length(q) - radius*(1.0+still*0.13*sin(15.0*b.x+phi)*cos(13.0*b.y));
    float joint = max(0.0,0.085-abs(bead-stem));
    float dist = min(bead,stem)-joint*joint/0.34;
    if (dist < d) {
      d = dist;
      lightBand = smoothstep(-0.4,0.85,(x*0.58+0.42*(y-uv.y))/max(r,0.04));
    }
    if (p_coat > 1.5 && dist <= d) {
      glint = max(fillw(length((q+vec2(0.38,-0.32)*radius)*vec2(1.0,0.59))-0.224*radius,0.05),
        fillw(abs(x+0.5*r)-0.013,0.04)*smoothstep(0.08,0.16,uv.y-tip)*smoothstep(0.1,0.6,sin(y*14.0+phi)));
      air = 0.0;
      for(int j=0;j<7;j++) {
        if (float(j) < floor(p_bubbles+0.5)) {
          float a = float(j)*2.4+phi;
          float h = mix(tip,top,fract(0.37*float(j)+0.05));
          vec2 offset = vec2(side*p_spread+groove(h,phi)+0.42*r*cos(a),h);
          offset = mix(offset,uv-b+vec2(0.8*cos(a),0.48*sin(a))*radius,still);
          air = max(air,stroke(length(uv-offset)-0.018-0.008*sin(a),0.012));
        }
      }
    }
  }
  if (p_coat < 0.5) {
    float glow = EDGE > 0.2 ? halo(max(d,0.0),0.076+0.057*p_power)*(0.42+0.4*p_power) : fillw(d-0.016-0.02*p_power,0.08);
    return vec4(mix(c0,c1,p_power),glow);
  }
  if (p_coat > 1.5) return vec4(mix(c0,c1,0.45*air),max(glint,air)*fillw(d+0.011,0.04));
  vec3 resin = mix(c1,c0,smoothstep(0.014,0.099+0.04*still,-d));
  resin = mix(resin,c2,lightBand*(0.56+0.44*p_power));
  return vec4(inked(resin,d*2.2),fillw(d,0.12));
}`,
});
