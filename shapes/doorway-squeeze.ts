import { defineShape } from '../core/index.ts';

// All three layers share the same view of the threshold, including its vanishing point.
const geometry = `
float boxD(vec2 q, vec2 b, float r) {
  vec2 v = abs(q) - b + r;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - r;
}
float linkD(vec2 q, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q-a,v) / max(dot(v,v),0.00001), 0.0, 1.0)) - r;
}
float ovalD(vec2 q, vec2 b) {
  return (length(q/b)-1.0)*min(b.x,b.y);
}
`;

export const squeezeDoor = defineShape({
  name: 'squeeze-door',
  about: 'A recessed pair of sliding doors with bevels, grip slots and a raised threshold.',
  params: { gap: 0.2, jamb: 0.33, strain: 0 },
  glsl: `${geometry}
vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.14,0.0);
  q.x = abs(q.x);
  float g = p_gap + p_strain*0.021*(1.0-smoothstep(0.0,0.72,abs(q.y)));
  float edge = p_gap+p_jamb;
  float wall = boxD(q-vec2(0.0,0.025),vec2(edge,0.745),0.055);
  float sill = boxD(q-vec2(0.0,-0.707),vec2(edge+0.052,0.05),0.023);
  float cap = boxD(q-vec2(0.0,0.763),vec2(edge+0.035,0.072),0.031);
  float d = min(wall,min(sill,cap));
  vec3 col = c1*(0.23+0.25*(q.y+0.7));
  float panel = boxD(q-vec2((edge+g)*0.5,0.015),vec2((edge-g)*0.5,0.686),0.018);
  col = mix(col,c1*0.78,fillw(panel,0.15));
  float inset = boxD(q-vec2((edge+g)*0.5+0.014,0.018),vec2((edge-g)*0.5-0.073,0.615),0.032);
  col = mix(col,c1*0.42,fillw(inset,0.09));
  col = mix(col,mix(c0,c1,0.48)*0.85,fillw(inset+0.021,0.1));
  float rail = boxD(q-vec2(g+0.026,0.014),vec2(0.027,0.687),0.009);
  col = mix(col,mix(c2,c1,0.26),fillw(rail,0.05));
  float latch = boxD(q-vec2(g+0.097,-0.018),vec2(0.041,0.151),0.022);
  col = mix(col,c1*0.26,fillw(latch,0.08));
  col = mix(col,c2,fillw(latch+0.018,0.04));
  col = mix(col,c1*0.82,fillw(min(cap,sill),0.12));
  float lip = min(abs(q.y-0.716),abs(q.y+0.677))-0.013;
  col = mix(col,c0,fillw(max(lip,q.x-edge),0.03));
  float lightBar = boxD(q-vec2(0.0,0.771),vec2(0.118,0.023),0.014);
  col = mix(col,c2,fillw(lightBar,0.05));
  return vec4(inked(col,d*2.4),fillw(d,0.12));
}`,
});

export const squeezeWalker = defineShape({
  name: 'squeeze-walker',
  about: 'A little suited traveller with planted mitts, a compressible helmet and stepping boots.',
  params: { gap: 0.2, pinch: 0, breadth: 0.33, lean: 0, step: 0, brace: 0, cross: 0, depth: 1 },
  glsl: `${geometry}
vec4 shape(vec2 uv) {
  vec2 q = (uv-vec2(p_cross-0.14,-0.62+0.61*p_depth))/p_depth;
  float h = p_pinch;
  float w = mix(p_breadth,p_gap*0.91,h);
  float y = 0.254 + 0.044*h;
  float allD = 1.0;
  vec3 col = c1;
  for(int i=0; i<2; ++i) {
    float s = i==0 ? -1.0 : 1.0;
    vec2 f = vec2(s*w*0.48+0.042*p_step,-0.531+0.115*max(0.0,s*p_step));
    float leg = linkD(q,vec2(s*w*0.33,-0.22),f,0.077);
    float shoe = boxD(q-f-vec2(0.024*s,-0.008),vec2(min(0.116,0.48*w+0.02),0.079),0.055);
    float limb = min(leg,shoe);
    allD = min(allD,limb);
    col = mix(col,c1*0.37,fillw(limb,0.11));
    col = mix(col,mix(c1,c0,0.46),fillw(leg+0.021,0.07));
    col = mix(col,c2,fillw(shoe+0.021,0.08));
    vec2 wrist = vec2(s*mix(w*1.03,p_gap+0.05,p_brace),mix(-0.23,0.02+s*0.069,p_brace)+s*0.067*p_step);
    vec2 elbow = vec2(s*(w*0.98+0.05*p_brace),wrist.y*0.4-0.155);
    float arm = min(linkD(q,vec2(s*w*0.51,-0.032),elbow,0.076),linkD(q,elbow,wrist,0.066));
    allD = min(allD,arm);
    col = mix(col,c1*0.44,fillw(arm,0.09));
    col = mix(col,c0*0.83,fillw(arm+0.023,0.07));
  }
  vec2 b = q-vec2(-0.017*p_lean,-0.144);
  float coat = boxD(b,vec2(0.79*w,0.223+h*0.041),0.108);
  allD = min(allD,coat);
  col = mix(col,c1*0.36,fillw(coat,0.13));
  col = mix(col,c0*(0.83+0.16*b.y),fillw(coat+0.022,0.13));
  float belt = max(abs(b.y+0.111)-0.035,coat+0.016);
  col = mix(col,c1*0.45,fillw(belt,0.055));
  col = mix(col,c2,fillw(boxD(b+vec2(0.0,0.111),vec2(0.051,0.042),0.011),0.07));
  vec2 a = q-vec2(p_lean*w*0.25,y);
  a.y += p_lean*a.x*0.18;
  vec2 shell = vec2(w,0.26+0.054*h);
  float hood = boxD(a,shell,min(w*0.85,0.21));
  allD = min(allD,hood);
  col = mix(col,c1*0.32,fillw(hood,0.16));
  col = mix(col,c0,fillw(hood+0.024,0.13));
  float mask = boxD(a-vec2(0.0,-0.017),vec2(w*0.81,0.157+0.015*h),min(w*0.6,0.131));
  col = mix(col,c1*0.22,fillw(mask,0.13));
  vec2 eye = vec2(abs(a.x-0.013*p_lean)-w*0.396,a.y+0.011);
  float blink = mix(ovalD(eye,vec2(0.033,0.066)),abs(abs(eye.y)-0.57*eye.x-0.02)-0.016,smoothstep(0.45,0.89,h));
  col = mix(col,c2,fillw(max(blink,abs(eye.x)-0.044),0.035));
  float glint = linkD(a,vec2(-w*0.37,0.184+0.035*h),vec2(-w*0.06,0.198+0.035*h),0.015);
  col = mix(col,c2,fillw(glint,0.032));
  for(int i=0; i<2; ++i) {
    float s = i==0 ? -1.0 : 1.0;
    vec2 wrist = vec2(s*mix(w*1.03,p_gap+0.05,p_brace),mix(-0.23,0.02+s*0.069,p_brace)+s*0.067*p_step);
    vec2 m = q-wrist;
    float mitt = min(boxD(m,vec2(0.074,0.092),0.061),length(m+vec2(s*0.056,0.015))-0.042);
    allD = min(allD,mitt);
    col = mix(col,c1*0.29,fillw(mitt,0.08));
    col = mix(col,c2,fillw(mitt+0.019,0.07));
  }
  return vec4(inked(col,allD*3.0),fillw(allD,0.10));
}`,
});

export const squeezeStress = defineShape({
  name: 'squeeze-stress',
  about: 'Paired tapered pressure marks radiate from the two points of contact.',
  params: { gap: 0.2, reach: 0.18, force: 1, rays: 3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x+0.14)-p_gap-0.096,uv.y-0.188);
  float d = 1.0;
  for(int i=0;i<5;++i) {
    float a = (float(i)/max(1.0,p_rays-1.0)-0.5)*1.83+0.26+(PLAY-0.5)*0.32;
    vec2 dir = vec2(cos(a),sin(a));
    float t = dot(q,dir);
    float len = p_reach*p_force*(0.86+0.14*cos(3.14*float(i)));
    float dist = abs(dot(q,vec2(-dir.y,dir.x)))-0.028*p_force*(1.0-t/max(0.001,len));
    if(float(i)<p_rays) d=min(d,max(dist,max(-t,t-len)));
  }
  float edge = d-0.009*p_force;
  vec3 paint = mix(c1,c0,smoothstep(0.0,0.21,length(q)));
  return vec4(inked(paint,edge*3.8),fillw(edge,0.036)*smoothstep(0.02,0.15,p_force));
}`,
});
