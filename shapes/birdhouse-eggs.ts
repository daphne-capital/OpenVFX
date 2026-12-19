import { defineShape } from '../core/define.ts';

export const birdBox = defineShape({
  name: 'birdhouse-gable',
  about: 'Planked bird box with a pitched cap, round entrance, foot rail and projecting peg.',
  params: { lit: 0, grain: 1 },
  glsl: `float board(vec2 p, vec2 halfSize) {
    vec2 q = abs(p)-halfSize;
    return length(max(q,0.0))+min(max(q.x,q.y),0.0)-0.024;
  }
  vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y;
    float pitch = y+0.76*x;
    float wall = max(board(uv+vec2(0.0,0.01),vec2(0.558,0.646)), (pitch-0.73)*0.8);
    float roof = max(abs(pitch-0.766)*0.795-0.087,x-0.731);
    float rail = board(uv+vec2(0.0,0.643),vec2(0.62,0.042));
    float post = board(uv+vec2(0.0,0.797),vec2(0.093,0.128));
    float d = min(min(wall,roof),min(rail,post));
    float r = length(uv-vec2(0.0,0.012));
    float plank = fract(uv.x*4.3+0.5);
    float ripple = sin(uv.x*94.0+2.1*sin(y*6.0+p_grain)+p_grain);
    vec3 wood = mix(c1,c0,0.43+0.18*plank+0.045*ripple+0.13*y);
    wood *= 0.63+0.33*p_lit+0.11*y;
    wood *= 1.0-0.29*fillw(min(plank,1.0-plank)*0.23-0.007,0.12);
    wood *= 1.0-0.37*smoothstep(0.565,0.67,pitch);
    wood = mix(wood,c1*0.35,fillw(post,0.3));
    wood = mix(wood,mix(c1,c2,0.46+0.42*p_lit)*(0.67+0.32*smoothstep(-0.665,-0.598,y)),fillw(rail,0.3));
    wood = mix(wood,c1*0.26,fillw(roof-0.026,0.35));
    vec3 trim = mix(c1,c2,0.38+0.55*smoothstep(0.69,0.85,pitch));
    wood = mix(wood,trim*(0.57+0.46*p_lit),fillw(roof,0.45));
    wood = mix(wood,c0*(0.5+0.65*p_lit),fillw(r-0.462,0.5));
    wood = mix(wood,c1*0.18,fillw(r-0.412,0.45));
    float peg = length(uv+vec2(0.0,0.493));
    wood = mix(wood,c1*0.32,fillw(peg-0.08,0.14));
    wood = mix(wood,c2*(0.68+0.32*p_lit),fillw(length(uv+vec2(0.0,0.456))-0.064,0.14));
    return vec4(inked(wood,d*1.6),fillw(d,0.55));
  }`,
});

export const entranceLight = defineShape({
  name: 'birdhouse-entrance', about: 'Light wells up from the bottom of the entrance and catches the inner lip.',
  params: { lit: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float edge = r-0.93;
    float up = smoothstep(-0.87,0.92,uv.y);
    float pool = 1.0-smoothstep(0.1,1.14,length(uv+vec2(0.0,0.44)));
    vec3 col = mix(c1*0.12,mix(c0,c2,pool*0.55),p_lit*(0.95-up*0.72));
    col *= 0.42+0.5*smoothstep(0.4,0.89,r);
    col = mix(col,c0*p_lit,stroke(r-0.875,0.046)*0.8);
    return vec4(col,fill(edge));
  }`,
});

export const clutch = defineShape({
  name: 'birdhouse-clutch', about: 'Intact tapered shells with a travelling reflection, nestled in crossed straw.',
  params: { lit: 1, sweep: 0, beam: 0.32, tilt: 0, fleck: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec3 col = c1;
    float mask = 0.0;
    for (int i=0; i<3; i++) {
      float side = float(i)-1.0;
      vec2 p = uv-vec2(side*0.49,-abs(side)*0.135+0.06);
      float k = side*0.29+p_tilt;
      p = mat2(cos(k),sin(k),-sin(k),cos(k))*p;
      p /= vec2(0.29,0.46)*(1.0-0.09*abs(side));
      p.x *= 1.0+0.173*p.y;
      float d = (length(p)-1.0)*0.29;
      float z = sqrt(max(0.0,1.0-dot(p,p)));
      float shade = clamp(0.22+0.54*z+0.32*p.y-0.17*p.x,0.0,1.0);
      float strip = abs(uv.x-0.28*uv.y+0.1*z-p_sweep);
      float sun = 1.0-smoothstep(p_beam*0.22,p_beam,strip);
      float light = p_lit*(0.49+0.38*shade)+sun*0.16;
      vec3 shell = mix(c1*0.15,mix(c0,c2,shade*0.82),clamp(light,0.0,1.0));
      shell *= 1.0-0.66*smoothstep(-0.045,-0.01,d);
      shell += c0*(0.24*p_lit*shade);
      vec2 grid = p*3.65+vec2(p_fleck,side*4.0);
      float spot = hash21(floor(grid));
      float dotD = length(fract(grid)-vec2(0.31+0.4*spot,0.48))-0.16*spot;
      shell *= 1.0-0.42*fillw(dotD*0.08,0.04)*step(0.58,spot);
      shell += c2*(0.35*sun*shade+0.24*p_lit*fillw((length((p-vec2(-0.32,0.47))*vec2(1.0,0.74))-0.14)*0.27,0.09));
      float a = fillw(d,0.28);
      col = mix(col,inked(shell,d*2.2),a);
      mask = max(mask,a);
    }
    float bowl = uv.y+0.49-0.33*uv.x*uv.x;
    float straw = max(abs(bowl)-0.125*(1.0-uv.x*uv.x),abs(uv.x)-0.84);
    float weave = sin(uv.x*32.0+12.0*bowl+p_fleck);
    vec3 reed = mix(c1,c0,0.48+0.22*weave+0.25*sin(bowl*71.0));
    col = mix(col,inked(reed*(0.47+0.58*p_lit),straw*1.8),fillw(straw,0.22));
    return vec4(col,max(mask,fillw(straw,0.22)));
  }`,
});

export const nestRays = defineShape({
  name: 'birdhouse-rays', about: 'Three flared strokes fanning out above a newly occupied nest.',
  params: { reach: 0.18, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = vec2(abs(uv.x)-0.58,uv.y-0.56);
    float t = dot(p,vec2(0.64,0.768));
    float s = dot(p,vec2(0.768,-0.64));
    float r = length(vec2(s,t-max(0.0,p_phase)));
    float d = max(abs(t-p_phase)-p_reach,abs(s)-0.031);
    float small = max(abs(t-p_phase+0.065)-0.57*p_reach,abs(abs(s)-0.118)-0.018);
    float visible = smoothstep(0.0,0.025,p_reach);
    return vec4(mix(c0,c1,smoothstep(0.0,0.18,r)),visible*fillw(min(d,small),0.09));
  }`,
});
