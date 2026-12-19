import { defineShape } from '../core/define.ts';

export const loomRails = defineShape({
  name: 'shell-loom-rails', about: 'Turned loom rollers with stepped shoulders, inset side rails and round tenons.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float post = length(max(abs(vec2(q.x-.81,uv.y))-vec2(.031,.747),0.0))-.028;
    float cap = abs(q.x-.91);
    float h = .065 + .028*(1.0-smoothstep(.028,.037,cap));
    float bar = length(max(vec2(q.x-.94,abs(q.y-.645)-h+.024),0.0))-.024;
    float d = min(post,bar);
    float v = (q.y-.645)*sign(uv.y)/h;
    float side = (q.x-.81)*sign(uv.x)/.06;
    float t = mix(side,v,step(bar,post));
    float groove = smoothstep(.67,.99,cos(28.0*t+sin(13.0*uv.x)));
    vec3 wood = mix(c0,c1,.18+.25*(1.0-abs(t-.26))+.1*groove);
    wood = mix(wood,c2,.42*(1.0-smoothstep(.06,.19,abs(t-.49))));
    wood = mix(wood,c2,.74*(1.0-smoothstep(.006,.014,abs(cap-.025)))*step(bar,post));
    float pin = length(q-vec2(.81,.645));
    wood = mix(wood,c0,fillw(pin-.047,.05));
    wood = mix(wood,c2,fillw(pin-.029,.03));
    return vec4(inked(wood,4.0*d),fillw(d,.12));
  }`,
});

export const loomWeave = defineShape({
  name: 'shell-loom-weave', about: 'Warp loops wrap both rollers and cross paired woven selvedges and a bowed strand.',
  params: { n: 5, thread: .012, dip: .18 },
  glsl: `vec4 shape(vec2 uv) {
    float stepX = 1.36/p_n;
    float s = (uv.x+.68)/stepX;
    float a = abs(uv.y);
    float x = clamp(floor(s+.5),0.0,p_n);
    float dx = (s-x)*stepX;
    float knot = smoothstep(.55,.6,a);
    float w = max(p_thread,.54*PIXEL);
    float warp = max(abs(dx)-w*(1.0+.72*knot),a-.717);
    float row = clamp(floor((a-.39)/.041+.5),0.0,3.0);
    float dy = a-.39-row*.041;
    float weft = max(abs(dy)-w*1.22,abs(uv.x)-.7);
    float band = abs(uv.y-p_dip*(pow(abs(uv.x)/.68,2.0)-.52));
    float line = max(band-1.35*w,abs(uv.x)-.69);
    float d = min(warp,min(weft,line));
    float under = step(.5,mod(x+row,2.0))*step(warp,0.0);
    vec3 thread = mix(c0,c2,.35+.28*sin(uv.y*95.0+dx*110.0));
    vec3 yarn = mix(c1,c2,step(.5,mod(row,2.0)));
    vec3 col = mix(thread,yarn,step(weft,0.0)*(1.0-under));
    col = mix(col,c0,step(line,0.0));
    return vec4(col,fillw(d,.036));
  }`,
});

// Each cell contains one shell. Both the polished lip and its reflected star follow the same light.
const layout = `
    float x = (i+.5)*pitch-.68;
    float y = p_dip*(x*x/.4624-.52);
    float turn = .13*sin(p_phase+4.6*i)+.8*x*p_dip;
    float r = pitch*.5*p_bead;
    vec2 q = rot2(turn)*(uv-vec2(x,y))/r;
    q.y /= 1.39+.08*cos(p_phase+i*2.3);
    float dt = 2.0*fract(U-(i+.5)/p_n+.5+.027*sin(i*3.3+p_phase))-1.0;
    float sun = exp(-4.0*dt*dt/(p_linger*p_linger));
    float gleam = mix(sun,.23+.055*cos(6.283185*U),p_calm);
`;
const shellParams = { n: 5, bead: .86, dip: .18, phase: 0, linger: .36, calm: 0 };

export const loomCowries = defineShape({
  name: 'shell-loom-cowries', about: 'Domed cowrie beads with a toothed opening and a sliding ribbon of nacre.',
  params: shellParams,
  glsl: `vec4 shape(vec2 uv) {
    float pitch = 1.36/p_n;
    float i = clamp(floor((uv.x+.68)/pitch),0.0,p_n-1.0);
    ${layout}
    q.x *= 1.0+.13*q.y;
    float rim = length(q);
    float d = (rim-.98)*r;
    float seam = q.x+.12*sin(3.5*q.y+i*.62);
    float tooth = cos(34.0*q.y+2.5*abs(seam));
    float slit = length(vec2(seam*(5.7+.94*tooth),q.y))-.82;
    float light = clamp(.64-.42*q.x+.25*q.y-.4*rim*rim,0.0,1.0);
    float lip = 1.0-smoothstep(.02,.25,abs(abs(seam)-.24));
    float stria = (.5+.5*tooth)*lip;
    vec3 shell = mix(c1,c0,.18+.8*light);
    shell = mix(shell,c2,clamp(light*.71+.38*stria+.15*lip,0.0,1.0));
    shell = mix(shell,c1*.33,fillw(slit*r*.22,r*.2));
    float shine = 1.0-smoothstep(.0,.26,abs(q.x+.49-.24*q.y-.31*sin(3.14159265*dt)*(1.0-p_calm)));
    shell = mix(shell,c2,(.23+.69*gleam)*shine*(1.0-smoothstep(.6,.94,rim)));
    return vec4(inked(shell,4.0*d),fillw(d,r));
  }`,
});

export const loomGlints = defineShape({
  name: 'shell-loom-glints', about: 'Four-point caustics glance off successive polished shells.',
  params: { ...shellParams, glint: 1.45 },
  glsl: `vec4 shape(vec2 uv) {
    float pitch = 1.36/p_n;
    float nearCell = floor((uv.x+.68)/pitch);
    float best = 0.0;
    vec3 color = c0;
    for (int k=0; k<3; ++k) {
      float i = clamp(nearCell+float(k)-1.0,0.0,p_n-1.0);
      ${layout}
      vec2 v = abs(rot2(.21)*(q-vec2(-.4,.35)));
      v.x *= 1.17;
      float reach = p_glint*(.12+1.08*gleam)/(1.0+1.95*max(0.0,r-.1));
      float star = v.x+v.y+5.2*v.x*v.y/reach;
      float d = (star-reach)*r;
      float spot = length(v)*r;
      float haze = EDGE*.64*gleam*halo(spot,.8*reach*r);
      float a = max(fillw(d,.18*r),haze);
      vec3 col = mix(c2,c1,smoothstep(.34,.94,star/reach));
      col = mix(col,c0,smoothstep(.94,1.5,star/reach));
      col = mix(col,c2*2.6+c1*.65,1.0-smoothstep(.1,.48,star/reach));
      color = mix(color,col,step(best,a));
      best = max(best,a);
    }
    return vec4(color,best);
  }`,
});
