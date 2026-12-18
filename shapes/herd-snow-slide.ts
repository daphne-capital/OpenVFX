import { defineShape } from '../core/index.ts';

// A front-facing musk ox. The lower edge of the coat breaks into hanging locks.
export const snowMuskOx = defineShape({
  name: 'snow-musk-ox',
  about: 'A bundled musk ox with turned horns, a shaggy mantle and a broad nose.',
  params: { tilt: 0, nod: 0 },
  glsl: `float oxOval(vec2 q, vec2 r) {
    return (length(q/r)-1.0)*min(r.x,r.y);
  }
  vec4 shape(vec2 uv) {
    vec2 a = vec2(abs(uv.x),uv.y);
    float foot = oxOval(a-vec2(.37,-.60),vec2(.145,.21));
    float coat = oxOval(uv-vec2(0.,.01),vec2(.79,.69));
    float locks = .045*cos(24.*uv.x)+.025*sin(41.*uv.x);
    coat += smoothstep(.05,.55,-uv.y)*locks;
    float d = min(coat, foot);
    vec3 wool = mix(c1*.48,c1,.38+.62*smoothstep(-.52,.34,uv.y));
    wool = mix(wool, c0, .48*fillw(coat+.07,.14)*smoothstep(.33,.65,uv.y+.42*a.x));
    wool *= 1.-.25*smoothstep(.1,.52,-uv.y)*smoothstep(-.025,.025,locks);
    vec3 col = mix(c1*.35,wool,fillw(coat,.3));
    vec2 v = uv-vec2(p_tilt,.055+p_nod);
    vec2 q = vec2(abs(v.x),v.y);
    float horn = max(oxOval(q-vec2(.53,.41),vec2(.34,.32)),
                     -oxOval(q-vec2(.59,.56),vec2(.27,.31)));
    float ear = oxOval(vec2(q.x-.56,q.y-.04-.38*(q.x-.56)),vec2(.19,.105));
    col = mix(col,c1*.38,fillw(ear,.16));
    col = mix(col,mix(c0,c2,smoothstep(.10,.37,q.y)),fillw(horn,.23));
    d = min(d,min(horn,ear));
    float face = oxOval(v,vec2(.45,.49));
    col = mix(col,c1*.32,fillw(face,.4));
    float brow = oxOval(vec2(q.x,q.y-.25+.055*cos(21.*q.x)),vec2(.45,.19));
    col = mix(col,mix(c1,c0,.55),fillw(brow,.25));
    float eye = length(q-vec2(.235,.015));
    col = mix(col,c2,fillw(eye-.075,.12));
    col = mix(col,c1*.12,fillw(length(q-vec2(.224,.009))-.045,.08));
    float nose = oxOval(v+vec2(0.,.265),vec2(.325,.18));
    col = mix(col,c0*.88,fillw(nose,.27));
    col = mix(col,c1*.18,fillw(oxOval(q-vec2(.125,-.27),vec2(.052,.065)),.1));
    return vec4(inked(col,d),fillw(d,.48));
  }`,
});

export const oxSnowpack = defineShape({
  name: 'ox-snowpack',
  about: 'A scalloped shelf of snow with a compressed blue lip and a soft ridged crown.',
  params: { lean: 0, depth: 1, settle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x,(uv.y+p_lean*uv.x)/p_depth);
    float ridge = .04*cos(12.*q.x+SEED*4.)+.025*cos(21.*q.x);
    float base = .05*sin(15.*q.x+SEED*6.)+.025*cos(27.*q.x);
    float y = q.y - .13 + .42*q.x*q.x;
    float d = max(length(vec2(q.x,y*1.36))-.82,max(y-.22-ridge,-y-.18+base));
    float mound = max(length(vec2(q.x,(q.y+.1-ridge)*1.9))-.84,-q.y-.12+.32*base);
    d = mix(d,mound,p_settle);
    float cap = smoothstep(-.12,.04,mix(y-base*.65,q.y-base*.32,p_settle));
    vec3 snow = mix(c1,c0,cap);
    snow = mix(snow,c2,.72*smoothstep(.07,.18,y-ridge));
    return vec4(inked(snow,d),fillw(d,.26));
  }`,
});
