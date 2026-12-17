import { defineShape } from '../core/define.ts';

export const trunkGrain = defineShape({
  name: 'trunk-grain',
  about: 'Elongated broken scales of bark with a travelling circular disturbance.',
  params: { ridges: 6, ripple: 0, radius: 0 },
  glsl: `
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float r = length(q*vec2(ASPECT,1.));
  float wave = r-p_radius;
  float band = p_ripple*exp(-15.*abs(wave));
  q += q/max(r,.1)*band*.14*sin(27.*wave);
  float rough = vnoise(q*vec2(9.,7.)+PLAY*9.);
  float rim = max(abs(uv.x)-.81,abs(uv.y)-.84)+.12*(rough-.5);
  float bend = vnoise(q*vec2(3.,2.)+PLAY*5.);
  float x = (q.x+.18*bend+.065*rough)*p_ridges*.6;
  float y = q.y*1.65+hash21(vec2(floor(x),PLAY))*7.;
  float cut = abs(fract(y)-.5);
  float edge = fract(x);
  float slit = min(edge,1.-edge)-.045-.13*rough-.18*smoothstep(.34,.5,cut);
  float depth = hash21(vec2(floor(x),floor(y)));
  vec3 wood = mix(c1,c0,.36+.38*depth+.24*edge);
  wood *= .74+.23*rough;
  wood = mix(wood,c2,.62*smoothstep(.44,.75,edge)*(.7+.3*depth));
  wood = mix(mix(c1,c0,.21)*.62,wood,smoothstep(-.025,.025,slit));
  wood *= .89+.11*sin(x*32.+rough*6.);
  wood = mix(wood,c2,band);
  return vec4(inked(wood,rim),fillw(rim,.13));
}`,
});

export const climbingAnt = defineShape({
  name: 'climbing-ant',
  about: 'A worker with jointed legs in alternating tripods and two probing feelers.',
  params: { stepPhase: 0 },
  glsl: `
float limb(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.,1.));
}
vec4 shape(vec2 uv) {
  float stride = p_stepPhase*sign(uv.x);
  vec2 q = vec2(abs(uv.x),uv.y);
  float leg = 1.;
  for (int i=0;i<3;i++){
    float k = float(i)-1.;
    float sweep = stride*(1.-2.*abs(k));
    vec2 a = vec2(.08,.035+.105*k);
    vec2 b = vec2(.45,.04+.22*k+.09*sweep);
    vec2 c = vec2(.78-.18*abs(k),-.06+.47*k+.135*sweep);
    leg = min(leg,min(limb(q,a,b),limb(q,b,c)));
  }
  vec2 elbow = vec2(.32+.045*stride,.68);
  float antenna = min(limb(q,vec2(.1,.46),elbow),limb(q,elbow,vec2(.48,.78+.08*stride)));
  float abdomen = length((uv+vec2(0.,.45))*vec2(1.,.81))-.265;
  float head = length(uv-vec2(0.,.385))-.216;
  float thorax = length((uv-vec2(0.,.05))*vec2(1.,.77))-.172;
  float body = min(min(head,thorax),abdomen);
  float d = min(body,min(leg-.057,antenna-.042));
  vec3 shell = mix(c0*.035,c0*.4,smoothstep(.01,.12,-body)*(.6-uv.x));
  shell = mix(shell,c1,.77*step(.035,-body)*step(.14,uv.x));
  float spot = min(length(uv-vec2(-.08,.45)),length(uv-vec2(-.09,-.34)));
  shell = mix(shell,c2,1.-smoothstep(.04,.085,spot));
  return vec4(inked(shell,d),fillw(d,.12));
}`,
});
