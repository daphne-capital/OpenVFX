import { defineShape } from '../core/index.ts';

export const spillway = defineShape({
  name: 'plasma-spillway',
  about: 'Staggered plates with bevelled seams, catching the light below a leaking joint.',
  params: { span: 0.72, height: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv / vec2(p_span, p_height);
    float row = floor((p.y + 1.0) * 2.0);
    vec2 tile = vec2(1.5 * p.x + 0.25 + 0.5 * mod(row, 2.0), 2.0 * (p.y + 1.0));
    vec2 cell = fract(tile);
    vec2 edge = min(cell, 1.0-cell) / vec2(1.5, 2.0);
    float seam = min(edge.x, edge.y);
    float plate = max(abs(p.x) - 1.0, abs(p.y) - 1.0);
    float d = plate;
    float grout = smoothstep(0.006, 0.022, seam);
    float bevel = 1.0 - smoothstep(0.018, 0.05, edge.y);
    float shine = 0.5 + 0.5*cos(9.0*p.x + 0.4*sin(6.2831853*U) + 4.0*PLAY);
    float wash = (1.0 - smoothstep(0.24, 1.0, abs(p.x))) * (0.35 + 0.65*shine);
    vec3 steel = mix(c0, c1, 0.18*wash) * (0.22 + 0.18*wash + 0.04*hash21(floor(tile)));
    steel += c2 * bevel * (0.07 + 0.21*step(0.5,cell.y)) * (0.45 + wash);
    return vec4(inked(steel * (0.36 + 0.64*grout), 3.0*d), fillw(d, 0.09));
  }`,
});

export const plasmaSheet = defineShape({
  name: 'plasma-sheet',
  about: 'A luminous meniscus splitting into merging fingers with hot travelling folds and hanging tips.',
  params: { span: 0.46, height: 0.7, gauge: 0.09, phase: 0, twist: 0.03, reach: 0.65, radiance: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float turn = 6.2831853*p_phase;
    float y = p_height - uv.y;
    float run = y / (2.0*p_height);
    float x = uv.x;
    float lip = length(vec2(max(abs(x)-p_span,0.0), y-0.03-0.012*sin(x*19.0+turn))) - 0.058;
    float d = lip;
    float hot = 0.0;
    float folded = 0.0;
    for(int i=0; i<5; i++) {
      float n = float(i);
      float seed = hash21(vec2(n+0.1, PLAY*7.0));
      float a = 6.2831853*seed + n*2.4;
      float flow = 13.0*run - 2.0*turn + a;
      float inner = 1.0 - step(1.6, abs(n-2.0));
      float depth = mix(p_reach*(0.72+0.19*sin(a+turn)+0.12*seed), 1.0, inner);
      if(i==1) depth = 0.76 + 0.18*sin(turn+a);
      float z = clamp(run, 0.0, depth);
      float axis = (n-2.0)*p_span*0.46 + p_twist*(sin(z*9.0+a) + 0.45*sin(flow));
      float r = p_gauge*(0.64 + 0.44*seed + 0.24*inner + 0.17*sin(flow) + 0.09*cos(flow*2.0+a));
      r *= 0.72 + 0.72*exp(-z*8.0) + 0.34*smoothstep(depth-0.09,depth,z);
      float local = x-axis;
      float strand = length(vec2(local, y-2.0*p_height*z)) - r;
      float join = max(0.055 - abs(strand-d),0.0);
      d = min(d,strand) - join*join/0.22;
      float f = local/max(0.01,r) + 0.32*sin(flow+local*13.0);
      float mask = 1.0-smoothstep(-0.018,0.004,strand);
      float vein = 1.0-smoothstep(0.08,0.48,abs(f+0.18));
      hot = max(hot,mask*vein*(0.6+0.4*sin(flow + 1.8*cos(f*3.0))));
      folded = max(folded,mask*(0.5+0.5*sin(5.0*f + flow + sin(1.7*f+a))));
    }
    float rim = 1.0-smoothstep(0.004,0.033,abs(d));
    vec3 col = mix(c0,c1,0.18+0.72*folded);
    col = mix(col,c2, max(hot,0.75*rim));
    float body = fillw(d,0.15);
    float aura = p_radiance*halo(max(d,0.0),0.12);
    return vec4(mix(c0,inked(col, d*3.4),body),max(body,aura));
  }`,
});

export const plasmaFoam = defineShape({
  name: 'plasma-foam',
  about: 'Short curling crests where the two main rivulets meet the pool.',
  params: { span: 0.46, height: 0.7, phase: 0, spray: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 1.0;
    for(int i=0; i<6; i++) {
      float n = float(i);
      float side = mod(n,2.0)*2.0-1.0;
      float age = fract(p_phase*2.0 + n*0.382 + PLAY);
      float crest = sin(3.14159265*age);
      float h = p_spray * (0.72 + 0.28*sin(n*7.0));
      vec2 root = vec2(p_span*(0.23 + 0.23*side),-p_height);
      vec2 q = uv - root;
      q.x -= side * (0.05 + 0.18*age + 0.025*n);
      q.x += side*0.7*(h*crest-q.y);
      q.y -= h*crest;
      float bead = length(vec2(q.x,0.64*q.y)) - 0.045*crest;
      d = min(d, max(bead,0.01-crest));
    }
    return vec4(mix(c0,c1,smoothstep(-0.03,0.0,d)),fillw(d,0.04));
  }`,
});

export const plasmaBasin = defineShape({
  name: 'plasma-basin',
  about: 'A shallow spreading footprint with successive wave fronts under the falling sheet.',
  params: { span: 0.55, height: 0.7, phase: 0, radiance: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float t = p_phase*6.2831853;
    vec2 p = vec2(uv.x/p_span, (uv.y+p_height)*9.0);
    p.y += 0.09*sin(p.x*11.0-t) + 0.07*sin(21.0*p.x+t);
    float r = length(p);
    float d = (r - 1.0 - 0.045*cos(15.0*p.x+t))*0.11;
    float ripple = smoothstep(0.15,0.92,cos(15.0*r-2.0*t+sin(6.0*p.x)));
    vec3 col = mix(c0,c1,0.25+0.7*ripple);
    col = mix(col,c2,1.0-smoothstep(0.1,0.75,r));
    float body = fillw(d,0.12);
    return vec4(mix(c0,inked(col,d*3.0),body),max(body,p_radiance*halo(max(d,0.0),0.07)));
  }`,
});
