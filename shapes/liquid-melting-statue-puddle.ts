import { defineShape } from '../core/define.ts';

// The bust is cut from the bottom up. Sample the same displaced stone coordinates
// for the relief and silhouette, so the carved features run with the marble.
export const statue = defineShape({
  name: 'liquid-statue-relief',
  about: 'A profile bust with carved curls, gathered robes and a stepped plinth that softens from below.',
  params: { melt: 0, flute: 5, sag: 0.25, tint: 0, phase: 0 },
  glsl: `float oval(vec2 q, vec2 c, vec2 r) {
    return (length((q-c)/r)-1.0)*min(r.x,r.y);
  }
  float block(vec2 q, vec2 c, vec2 r) {
    vec2 b=abs(q-c)-r;
    return length(max(b,vec2(0.0)))+min(max(b.x,b.y),0.0)-0.012;
  }
  float cut(vec2 q, vec2 a, vec2 b) {
    vec2 v=b-a;
    return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
  }
  vec4 shape(vec2 uv) {
    float m=p_melt;
    vec2 q=vec2(uv.x,(uv.y+1.0)*(1.0-m));
    float lift=q.y;
    float soft=sin(m*3.141593);
    q.x+=soft*(0.09*lift-0.075*sin(4.0*lift+p_phase));
    float flutes=0.5+0.5*cos(q.x*(7.0+p_flute*2.16)+p_phase+0.42*sin(5.0*q.y));
    float pull=p_sag*soft*(1.0-0.88*smoothstep(0.23,0.76,m));
    q.y+=1.91*m+pull*(flutes-0.3)*(1.0-smoothstep(0.18,1.28,lift));
    float foot=block(q,vec2(0.0,0.07),vec2(0.47,0.052));
    float lip=block(q,vec2(0.0,0.17),vec2(0.41,0.038));
    float stem=block(q,vec2(0.0,0.27),vec2(0.29+0.55*abs(q.y-0.26),0.077));
    float base=min(foot,min(lip,stem));
    float shoulders=oval(q,vec2(0.0,0.64),vec2(0.637,0.345));
    shoulders=max(shoulders,abs(q.x)-0.36-0.94*(q.y-0.33));
    float neck=block(q,vec2(0.061,1.01),vec2(0.161+0.5*max(0.0,1.07-q.y),0.25));
    float face=oval(q,vec2(-0.053,1.445),vec2(0.298,0.38));
    float jaw=cut(q,vec2(-0.232,1.165),vec2(0.034,1.264))-0.099;
    face=min(face,min(jaw,oval(q,vec2(-0.234,1.263),vec2(0.116,0.17))));
    float nose=max(abs(q.y-1.411)-0.086,max(-q.x-0.442+0.58*(q.y-1.325),q.x+0.24))-0.012;
    float mouth=oval(q,vec2(-0.337,1.233),vec2(0.044,0.047));
    face=min(face,min(nose,mouth));
    float hair=oval(q,vec2(0.058,1.6),vec2(0.352,0.257));
    hair=min(hair,oval(q,vec2(0.265,1.447),vec2(0.151,0.268)));
    float carving=1.0;
    for(int i=0;i<7;i++) {
      float a=2.93-float(i)*0.535;
      vec2 curl=q-vec2(0.027,1.545)-vec2(0.317*cos(a),0.243*sin(a));
      float r=length(curl);
      hair=min(hair,r-0.116);
      carving=min(carving,abs(length(curl+vec2(0.017,0.01))-0.066)+max(0.0,curl.x+curl.y-0.036));
    }
    float ear=oval(q,vec2(0.107,1.379),vec2(0.068,0.102));
    float d=min(min(base,min(shoulders,neck)),min(face,min(hair,ear)));
    d=max(d,0.022-lift);
    vec3 marble=mix(vec3(max(c0.r,max(c0.g,c0.b))),c0,0.18+0.82*p_tint);
    vec3 white=mix(marble,c1,0.04+0.53*p_tint);
    vec3 halfTone=mix(marble,mix(c1,c2,0.75*p_tint),0.23+0.65*p_tint)*0.77;
    vec3 deep=mix(marble,c2,0.42+0.57*p_tint)*0.41;
    vec3 color=mix(white,halfTone,smoothstep(-0.12,0.31,q.x));
    if(base<0.0) {
      float bevel=min(abs(q.y-0.121),abs(q.y-0.204));
      color=mix(color,deep,1.0-smoothstep(0.009,0.022,bevel));
      if(q.y>0.213) color=mix(halfTone,white,0.5+0.5*cos(41.0*q.x));
    } else if(shoulders<0.0 && q.y<0.91+0.09*q.x) {
      float fold=q.y-0.74*q.x*q.x-0.32*q.x;
      float crease=sin(34.0*fold+1.45*sin(6.0*q.x));
      color=mix(halfTone,white,smoothstep(-0.64,0.74,crease));
      color=mix(color,deep,0.7*(1.0-smoothstep(-1.0,-0.69,crease)));
    } else if(face>0.0 && hair>0.0) {
      color=mix(halfTone,deep,smoothstep(0.81,1.23,q.y));
      color=mix(color,white,1.0-smoothstep(0.0,0.046,abs(q.x-0.48*(q.y-1.16)-0.045)));
    }
    if(hair<0.0 && ear>0.0) {
      color=mix(white,halfTone,smoothstep(0.0,0.064,carving));
      color=mix(color,deep,1.0-smoothstep(0.007,0.018,carving));
    }
    float brow=cut(q,vec2(-0.329,1.494),vec2(-0.154,1.515));
    float lid=cut(q,vec2(-0.307,1.442),vec2(-0.191,1.46));
    float detail=min(min(brow-0.014,lid-0.012),cut(q,vec2(-0.385,1.232),vec2(-0.281,1.24))-0.01);
    detail=min(detail,cut(q,vec2(-0.364,1.327),vec2(-0.318,1.334))-0.011);
    detail=min(detail,abs(ear+0.026)-0.01);
    color=mix(color,deep,fillw(detail,0.034));
    color=mix(color,halfTone,0.52*fillw(oval(q,vec2(-0.241,1.472),vec2(0.082,0.022)),0.04));
    color=mix(color,deep,0.75*(1.0-smoothstep(0.006,0.029,-d)));
    return vec4(inked(color,1.9*d),fillw(d,0.14));
  }`,
});

export const waxPool = defineShape({
  name: 'liquid-statue-pool',
  about: 'Scalloped liquid with a rolled edge, travelling wave and broken reflections.',
  params: { phase: 0, wave: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a=atan(uv.y,uv.x+0.00001);
    float r=length(uv);
    float rim=0.795+0.076*sin(5.0*a+p_phase+1.3*p_wave)+0.043*sin(8.0*a-2.4*p_wave);
    float d=r-rim;
    vec3 marble=mix(vec3(max(c0.r,max(c0.g,c0.b))),c0,0.18+0.82*p_tint);
    vec3 body=mix(marble,c1,0.11+0.69*p_tint);
    vec3 shade=mix(marble,c2,0.36+0.61*p_tint)*0.52;
    vec3 col=mix(body,shade,clamp(smoothstep(-0.38,-0.025,d)-0.28*min(uv.y,0.0),0.0,1.0));
    float crest=abs(r-0.6*p_wave+0.026*sin(3.0*a))-0.036;
    float arc=abs(d+0.135)-0.039;
    float gleam=max(fillw(crest,0.07)*(1.0-smoothstep(0.68,1.0,p_wave)),fillw(arc,0.07)*smoothstep(-0.1,0.4,sin(3.0*a+0.4)));
    col=mix(col,c0,gleam);
    return vec4(inked(col,d*1.35),fillw(d,0.19));
  }`,
});

export const waxRun = defineShape({
  name: 'liquid-statue-runnel',
  about: 'A thread of softened marble stretching into a rounded drop.',
  params: { tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float bead=length(vec2(uv.x,(uv.y+0.67)*3.4))-0.78;
    float line=abs(uv.x)-0.29-0.33*smoothstep(0.08,0.79,uv.y);
    float d=min(bead,max(line,max(-0.66-uv.y,uv.y-0.8)*3.4));
    vec3 col=mix(c0,c1,0.17+0.57*p_tint);
    col=mix(col,c2,0.55*smoothstep(0.0,0.65,uv.x));
    col=mix(col,c0,1.0-smoothstep(0.0,0.19,abs(uv.x+0.2)));
    return vec4(inked(col,d),fillw(d,0.33));
  }`,
});
