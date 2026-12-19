import { defineShape } from '../core/define.ts';

// The embroidery is sampled backwards through the same pressure field on all three fabrics.
export const paddedRosette = defineShape({
  name: 'padded-rosette',
  about: 'Woven backing, satin petals and knotted floss displaced by a pressing fingertip.',
  params: { pass: 0, phase: 0, lean: 0.5, depth: 0.72, pad: 0.17, load: 0, approach: 0, petals: 7, stitches: 10, travel: 0.46 },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  vec2 axis = normalize(vec2(p_lean, 1.0));
  float reach = p_travel*(1.0-p_approach);
  vec2 tip = axis * (reach + p_pad*0.85 - 0.135*p_load);
  vec2 delta = uv - tip;
  if (p_pass > 2.5) {
    float entry = smoothstep(0.12,0.98,p_approach);
    float w = p_pad * (1.0+0.11*p_load);
    vec2 f = vec2(dot(delta,vec2(axis.y,-axis.x)),dot(delta,axis))/max(0.01,entry);
    float shaft = max(0.0,0.94-w*1.08-p_pad*0.85+0.135*p_load-reach);
    float edge = length(vec2(f.x, f.y-clamp(f.y,0.0,shaft))) - w*(0.94+0.08*smoothstep(0.08,0.4,f.y));
    float roll = clamp(0.82-0.31*f.x/w-0.32*pow(abs(f.x/w),2.0),0.0,1.0);
    vec3 skin = mix(c1,c0,roll);
    float crease = abs(f.y-w*2.05+0.16*f.x*f.x/w)-0.008;
    skin *= 1.0-0.29*fillw(crease,0.05)*(1.0-smoothstep(0.4,0.88,abs(f.x/w)));
    vec2 n = f/w-vec2(-0.04,0.34);
    float nail = length(max(abs(n)-vec2(0.24,0.37),vec2(0.0)))-0.39;
    vec3 enamel = mix(c0,c2,0.55+0.25*smoothstep(-0.4,0.4,-n.y));
    enamel = mix(enamel,c2,fillw((length((n-vec2(-0.29,-0.2))*vec2(2.5,1.0))-0.28)*w,0.07));
    skin = mix(skin, c1*0.65, fillw(nail*w-0.012,0.12));
    skin = mix(skin, enamel, fillw(nail*w,0.12));
    return vec4(inked(skin,edge),fillw(edge,0.21)*smoothstep(0.01,0.08,entry));
  }

  vec2 q = uv/vec2(1.0,p_depth);
  float r = length(q);
  float a = atan(q.y,q.x+0.00001);
  float zone = 1.0-smoothstep(0.0,0.78,r);
  float crest = (r-1.7*p_pad)/0.15;
  float bulge = exp(-crest*crest)*p_load;
  float dent = (1.0-smoothstep(0.02,p_pad*1.5,r))*p_load;
  float shade = 1.0 - 0.68*dent + bulge*(0.24+0.35*cos(a-2.3)) - 0.43*bulge*crest;
  float contact = (1.0-smoothstep(0.65*p_pad,1.65*p_pad,length(delta+vec2(0.0,0.06))))*p_approach;
  shade *= 1.0-0.62*contact;
  q.y += 0.1*dent - 0.095*bulge;
  q *= 1.0-0.61*zone*p_load;
  r = length(q);
  a = atan(q.y,q.x+0.00001) + p_phase;
  if (p_pass < 0.5) {
    float hem = r-0.895;
    vec2 loom = cos(q*vec2(137.0,126.0));
    float weave = 0.52 + 0.055*(loom.x+loom.y) + 0.05*loom.x*loom.y;
    vec3 cloth = mix(c0,c1,0.11)*weave;
    float seam = abs(r-0.799)-0.022;
    float run = abs(fract(a*32.0/tau)-0.5)-0.34;
    cloth = mix(cloth,c2,fillw(max(seam,run*0.15),0.055));
    float binding = 0.73+0.21*cos(64.0*a+28.0*r);
    cloth = mix(cloth,c1*binding,fillw(0.851-r,0.06));
    return vec4(inked(cloth*shade,hem),fillw(hem,0.22));
  }
  if (p_pass < 1.5) {
    // Fold each sector along its own grain; the stitches run across the petal.
    float sector = tau/p_petals;
    float local = mod(a+sector*0.5,sector)-sector*0.5;
    vec2 xy = vec2(cos(local),sin(local))*r;
    float x = (xy.x-0.422)/0.301;
    float breadth = sin(sector*0.5)*(0.38+0.17*x);
    float y = xy.y/max(0.065,breadth);
    float edge = (length(vec2(x,y))-1.0)*0.16;
    float thread = (x+0.13*y*y)*p_stitches*0.5;
    float cord = 0.5+0.5*cos(tau*thread);
    float dome = max(0.0,1.0-x*x-y*y);
    float silk = 0.36+0.42*sqrt(dome)+0.22*cord;
    vec3 floss = mix(c1*0.42,c0,silk);
    floss = mix(floss,c2,0.38*cord*exp(-8.0*(y+0.23)*(y+0.23)));
    floss *= 0.66+0.34*sqrt(cord);
    return vec4(inked(floss*shade,edge*2.5),fillw(edge,0.12));
  }
  float edge = r-0.184-0.012*cos(13.0*a);
  float looped = 0.5+0.5*cos(13.0*a+21.0*r);
  vec3 knot = mix(c1*0.45,c0,0.54+0.46*looped);
  knot = mix(knot,c2,0.5*looped*smoothstep(0.04,0.16,r));
  knot *= 0.7+0.3*smoothstep(0.01,0.09,r);
  return vec4(inked(knot*shade,edge*2.0),fillw(edge,0.15));
}`,
});
