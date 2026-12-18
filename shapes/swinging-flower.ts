import { defineShape } from '../core/index.ts';

// The root is fixed. The head and its echoes share the tip of this bent stalk.
export const swingingStem = defineShape({
  name: 'swinging-stem',
  about: 'A flexible stalk with two folded lance-shaped leaves.',
  params: { bend: 0, height: 0.25, width: 0.03, leaf: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 2.3;
    float t = clamp((q.y + 1.48) / (1.48 + p_height), 0., 1.);
    float x = p_bend*t*t + .085*sin(6.283185*t);
    float shaft = abs(q.x-x) - p_width*(1.22-.52*t);
    float d = max(shaft, max(-1.48-q.y, q.y-p_height));
    vec3 col = mix(c1, c0, smoothstep(-p_width,p_width,q.x-x));
    for (int j=0; j<2; j++) {
      float side = j==0 ? -1. : 1.;
      float h = .18 + float(j)*.19;
      vec2 joint = vec2(p_bend*h*h + .085*sin(6.283185*h), -1.48+(1.48+p_height)*h);
      vec2 v = (q-joint)/p_leaf;
      v.x *= side;
      float a = .56 + side*p_bend*.28 + .08*float(j);
      vec2 dir = vec2(cos(a),sin(a));
      float s = dot(v,dir);
      float across = dot(v, vec2(-dir.y,dir.x)) - .103*sin(s*3.141593);
      float edge = abs(across) - .207*sin(3.141593*clamp(s,0.,1.));
      float leafD = max(edge, max(-s,s-1.))*p_leaf;
      if (leafD < d) {
        col = mix(c1,c0,smoothstep(-.04,.04,across));
        col = mix(col,c2,.76*(1.-smoothstep(.006,.028,abs(across))));
      }
      d = min(d,leafD);
    }
    return vec4(inked(col,d*3.5),fillw(d/2.3,.07));
  }`,
});

export const swingingPetals = defineShape({
  name: 'swinging-petals',
  about: 'Scalloped petals with shaded folds and a pulse travelling through the veins.',
  params: { bend: 0, height: 0.25, radius: 0.7, count: 6, beat: 0.5, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv*2.3 - vec2(p_bend,p_height))/p_radius;
    float a = atan(q.y,q.x+.00001) - p_turn - PLAY*.42;
    float r = length(q);
    float stepA = 6.2831853/p_count;
    float f = mod(a+.5*stepA,stepA)-.5*stepA;
    vec2 local = r*vec2(cos(f),sin(f));
    float w = sin(.49*stepA)*(.49+.46*local.x);
    float side = local.y/w;
    float along = (local.x-.53)/.45;
    float ellipse = length(vec2(along,side))-1.;
    float d = min(r-.33,ellipse*.36+.043*exp(-side*side*22.)*smoothstep(.67,.94,r));
    float fold = smoothstep(-.83,.52,side) * (.32+.68*smoothstep(.2,.96,r));
    vec3 col = mix(c1,c0,clamp(fold+.38*r,0.,1.));
    float vein = 1.-smoothstep(.018,.095,abs(side-.11*sin(4.*r)));
    float band = 1.-smoothstep(.02,.17,abs(r-.26-.51*p_beat));
    col = mix(col,c2, (.19+.61*p_beat)*vein*(1.-smoothstep(.56,.88,r)) + band*.24*p_beat);
    col = mix(col,c2,(1.-smoothstep(.014,.055,abs(d+.052)))*.48*smoothstep(.48,.89,r));
    return vec4(inked(col,d*1.35),fillw(d*p_radius/2.3,.18));
  }`,
});

export const swingingHeart = defineShape({
  name: 'swinging-heart',
  about: 'A pulsing seed pearl surrounded by a necklace of pollen beads.',
  params: { bend: 0, height: 0.25, radius: 0.2, beat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv*2.3 - vec2(p_bend,p_height))/p_radius;
    float r = length(q);
    float a = atan(q.y,q.x+.00001)+PLAY;
    float f = mod(a+.314159,.628318)-.314159;
    float bead = length(r*vec2(cos(f),sin(f))-vec2(.94,0.))-.145;
    float d = min(bead,r-.76);
    vec3 col = mix(c0,c1,smoothstep(.16,.77,r));
    col = mix(col,c2,1.-smoothstep(.09,.22,length(q-vec2(-.19,.24))));
    if (bead < r-.76) col = mix(c1,c2,.32+.68*p_beat);
    return vec4(inked(col,d*1.4),fillw(d*p_radius/2.3,.06));
  }`,
});

export const swingingEcho = defineShape({
  name: 'swinging-echo',
  about: 'A polished ripple with a brushed edge and travelling points of reflection.',
  params: { bend: 0, height: 0.25, radius: 1, width: 0.05, phase: 0, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv*2.3 - vec2(p_bend,p_height);
    float r = length(q);
    float a = atan(q.y,q.x+.00001) + p_phase + PLAY;
    float shine = .5+.5*cos(a*3.);
    float delta = r-p_radius;
    float w = p_width*(.66+.55*shine);
    float rim = .012*(1.-smoothstep(.2,.8,EDGE));
    float line = stroke(delta/2.3,(w+2.*rim)/2.3);
    float bevel = smoothstep(-.38,.32,delta/w);
    vec3 col = mix(c1,c0,.27+.53*shine+.2*bevel);
    col = mix(col,c2,pow(shine,5.)*.86);
    float gray = (col.r + col.g + col.b) / 3.;
    col = mix(col,vec3(gray),p_silver);
    float f = mod(a+1.04719755,2.0943951)-1.04719755;
    vec2 v = abs(r*vec2(cos(f),sin(f))-vec2(p_radius,0.))/p_width;
    float star = pow(sqrt(v.x)+sqrt(v.y),2.)-2.45;
    float sparkle = fillw(star*p_width/2.3,.05);
    float mist = halo(abs(delta)/2.3,3.8*p_width/2.3)*.32*smoothstep(.2,.8,EDGE);
    col = mix(col,inked(col,(abs(delta)-.5*w-rim)*4.2),.72);
    return vec4(mix(col,c2,sparkle),max(max(line,sparkle),mist));
  }`,
});
