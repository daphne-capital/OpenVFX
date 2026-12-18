import { defineShape } from '../core/define.ts';

// Side elevation, with the front standard turned toward the viewer. The optical
// axis is y=0; the lens comes to rest at the play origin when focused.
export const cameraBed = defineShape({
  name: 'bellows-camera-bed',
  about: 'Plate holder, carrying handle, rack and splayed tripod with brass fittings.',
  params: { travel: 0, height: 0.78 },
  glsl: `float boxBed(vec2 p, vec2 b, float r) {
    vec2 q = abs(p)-b+r;
    return length(max(q,vec2(0.0)))+min(max(q.x,q.y),0.0)-r;
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv*1.65-vec2(0.92,0.0);
    float h = p_height;
    float foot = q.y+h+0.04;
    float x = abs(q.x+1.04);
    float legs = max(min(abs(x+foot*0.79)-0.069,x-0.052),abs(foot+0.33)-0.33);
    float hub = boxBed(vec2(x,foot+0.073),vec2(0.225,0.128),0.05);
    float bed = boxBed(vec2(q.x+0.98-p_travel*0.5,foot-0.065),vec2(1.15+p_travel*0.5,0.084),0.035);
    float rack = boxBed(vec2(q.x+1.91,q.y),vec2(0.27,h+0.015),0.055);
    float cap = boxBed(vec2(q.x+1.91,abs(q.y)-h+0.05),vec2(0.31,0.085),0.032);
    float grip = max(abs(boxBed(q-vec2(-1.91,h+0.066),vec2(0.218,0.14),0.078))-0.038,h-q.y);
    float screw = length(vec2(q.x+0.30-p_travel,foot-0.05))-0.114;
    float d = min(min(min(legs,hub),min(bed,rack)),min(min(cap,grip),screw));
    vec3 col = mix(c0*0.47,c0*0.93,smoothstep(-0.065,0.035,x+0.79*foot));
    if (hub<0.0) col=mix(c0*0.72,c1*0.36,step(x,0.08));
    if (bed<0.0) col=mix(c1*0.26,c0,step(0.062,foot));
    if (rack<0.0) {
      float panel = boxBed(q-vec2(-1.93,0.0),vec2(0.155,h-0.115),0.04);
      col=mix(c0*(0.65+0.24*sin(23.0*q.x)),c1*0.86,fillw(panel,0.15));
      col=mix(col,c2,fillw(abs(panel)-0.014,0.06));
    }
    if (grip<0.0 || cap<0.0) col=c0*(0.8+0.19*sin(31.0*q.y));
    if (screw<0.0) col=mix(c1*0.22,c0,step(-0.065,screw));
    return vec4(inked(col,d*0.85),fillw(d*0.61,0.18));
  }`,
});

export const cameraPleats = defineShape({
  name: 'bellows-camera-pleats',
  about: 'Tapered concertina with alternating lit folds and a creased top plane.',
  params: { travel: 0, height: 0.78, folds: 7, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv*1.05-vec2(0.98,0.0);
    float span = 1.49+p_travel;
    float t = (q.x+1.74)/span;
    float h = mix(p_height-0.055,0.466,clamp(t,0.0,1.0));
    float lid = q.y-h+0.225;
    float f = (t-0.74*max(0.0,lid)/span)*p_folds;
    float a = fract(f);
    float face = abs(2.0*a-1.0);
    float d = max(abs(q.y)-h+0.091*face,max(-1.71-q.x,q.x+0.25-p_travel));
    vec3 col = mix(c1*0.26,c0*(1.0-0.24*face),a<0.5?1.0:0.36);
    col=mix(col,c2*(0.68+0.31*p_shine),1.0-smoothstep(0.04,0.20,face));
    if (lid>0.0) col=mix(col,c2,0.17+0.28*step(0.5,a));
    return vec4(inked(col,d),fillw(d,0.1));
  }`,
});

export const cameraLens = defineShape({
  name: 'bellows-camera-lens',
  about: 'Front standard and foreshortened brass barrel with a six-leaf iris and glass reflections.',
  params: { glass: 0.36, aperture: 0, sheen: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q=uv*1.08;
    vec2 b=abs(q+vec2(0.29,0.0))-vec2(0.245,0.476);
    float board=length(max(b,vec2(0.0)))+min(max(b.x,b.y),0.0)-0.055;
    float stand=max(abs(q.x+0.35)-0.072,abs(q.y+0.58)-0.253);
    float nut=length(q-vec2(-0.34,0.562))-0.079;
    float r=p_glass;
    vec2 p=vec2(q.x*1.21,q.y);
    float l=length(p);
    float barrel=length(vec2(max(0.0,abs(p.x+0.115)-0.115),p.y))-r-0.03;
    float d=min(min(board,stand),min(nut,barrel));
    vec3 col=mix(c1*0.25,c0,step(-0.067,board));
    if (stand<0.0 || nut<0.0) col=c0*0.74;
    if (barrel<0.0) col=c0*(0.51+0.42*cos(9.0*q.y-1.4));
    vec2 z=p/r;
    float rad=l/r;
    if (rad<1.055) {
      float angle=atan(z.y,z.x+0.00001);
      float metal=0.74+0.22*cos(angle-1.12)+0.09*cos(34.0*angle);
      col=mix(c0*metal,c1*0.2,fillw(rad-0.855,0.12));
      col=mix(col,c0,fillw(abs(rad-0.72)-0.045,0.09));
      if (rad<0.665) {
        float blades=fract(angle*0.95493+rad*0.44+p_aperture*0.32);
        col=mix(c1*0.17,c2*0.63,blades*rad);
        float iris=rad*cos((fract(angle*0.95493+0.5)-0.5)*1.0472);
        col=mix(col,mix(c1*0.13,c0,p_aperture),fillw(iris-0.22-0.27*p_aperture,0.14));
        vec2 glint=(z-vec2(-0.26+0.11*p_sheen,0.32))*vec2(0.74,1.2);
        col=mix(col,c2,fillw(length(glint)-0.126,0.1));
        col=mix(col,c2,fillw(length(z-vec2(0.31,-0.22))-0.072,0.08));
      }
    }
    return vec4(inked(col,d*1.16),fillw(d*1.16,0.19));
  }`,
});

export const plateExposure = defineShape({
  name: 'bellows-camera-exposure',
  about: 'A hot optical star with a soft amber penumbra and fine diagonal points.',
  params: { flat: 0, flare: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r=length(uv);
    vec2 q=abs(uv);
    float crossRay=min(q.x,q.y)+0.19*max(q.x,q.y)-0.177;
    float diag=abs(q.x-q.y)*0.71+0.23*r-0.135;
    float d=min(min(crossRay,diag),r-0.25*p_flare);
    float star=fillw(d,0.12);
    float haze=(1.0-smoothstep(0.04,0.93,r))*(1.0-p_flat);
    vec3 col=mix(c0,c1,1.0-smoothstep(0.08,0.39,r));
    return vec4(mix(c2,col,star),max(star,haze*0.7));
  }`,
});
