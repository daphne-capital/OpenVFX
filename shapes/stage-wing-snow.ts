import { defineShape } from '../core/define.ts';

/** Both layers use the same stage coordinates, so the snow stays flush with its support. */
export const snowSupport = defineShape({
  name: 'snow-support',
  about: 'Pleated stage wing with a scalloped teaser and footlights, or two mortised fence rails.',
  params: { fence: 0, edge: 0.43 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  if (p_fence > 0.5) {
    float postX = abs(x)-0.68;
    float railY = abs(y+0.155)-0.245;
    float post = max(abs(postX)-0.077,abs(y+0.14)-0.59);
    float rail = max(abs(x)-0.9,abs(railY)-0.069);
    float d = min(post,rail);
    float along = post < rail ? y : x;
    float crossGrain = post < rail ? postX : railY;
    float grain = sin(132.0*crossGrain+1.8*sin(along*8.0)+PLAY);
    vec3 wood = mix(c1,c0,0.44+0.23*grain+crossGrain*3.0);
    wood = mix(wood,c2,0.58*smoothstep(0.043,0.067,crossGrain));
    float peg = length(vec2(postX,railY));
    wood = mix(wood,c1,fillw(peg-0.026,0.03));
    wood = mix(wood,c2,fillw(peg-0.012,0.015));
    return vec4(inked(wood,d*3.5),fillw(d,0.13));
  }
  // The vertical selvage stays straight below the tie, against the packed snow.
  float tie = exp(-22.0*(y-0.19)*(y-0.19));
  float left = p_edge+0.104*tie;
  float right = 0.91-0.08*tie;
  float s = (x-left)/(right-left);
  float folds = 0.5+0.5*cos(24.0*s+0.55*y);
  float wing = max(max(left-x,x-right),max(y-0.865,-0.717-y+0.016*folds));
  float swag = abs(fract((x+0.9)/0.69)-0.5)*2.0;
  float scallop = y-(0.595+0.137*swag*swag);
  float header = max(abs(x)-0.9,max(y-0.864,-scallop));
  float deck = max(abs(x)-0.924,abs(y+0.766)-0.064);
  float d = min(wing,min(header,deck));
  float silk = header < wing ? 0.5+0.5*cos(29.0*swag+11.0*y) : folds;
  vec3 cloth = mix(c1,header < wing ? c2 : c0,0.1+0.86*silk);
  cloth *= 0.72+0.28*silk;
  float piping = header < wing ? abs(scallop-0.037) : abs(x-left-0.031);
  cloth = mix(cloth,c2,fillw(piping-0.012,0.022));
  float band = abs(y-0.19+0.16*(x-0.68));
  cloth = mix(cloth,c2,fillw(band-0.035,0.04));
  if (deck < min(wing,header)) {
    float bulb = length(vec2((fract(x/0.185+0.5)-0.5)*0.185,y+0.772));
    cloth = mix(c1*0.4,c0,smoothstep(-0.768,-0.703,y));
    cloth = mix(cloth,c2,fillw(bulb-0.023,0.026));
  }
  return vec4(inked(cloth,d*2.7),fillw(d,0.17));
}`,
});

export const packedSnow = defineShape({
  name: 'packed-snow',
  about: 'Shelves of fresh powder that grow up a vertical edge or build caps on exposed timber.',
  params: { fence: 0, edge: 0.43, depth: 0.9, reach: 1.25, load: 0.5, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float a = p_phase;
  float wave = 0.044*sin(12.0*x+a)+0.028*sin(23.0*x-a)+0.017*sin(51.0*x+a);
  float h = p_depth*p_load;
  float d;
  float below;
  float thickness;
  if (p_fence > 0.5) {
    // Use local coordinates above each beam, and a separate rounded crown above each post.
    float base = y > 0.38 ? 0.45 : (y > -0.125 ? 0.159 : -0.331);
    float side = base > 0.4 ? abs(abs(x)-0.68)-0.094 : abs(x)-0.909;
    float ripple = base < 0.0 ? 0.055*sin(15.0*x-a)+0.024*cos(35.0*x+a) : wave;
    float cap = h*(base > 0.4 ? 0.181 : 0.154)*(1.0+ripple*2.1);
    float r = min(0.048,cap*0.48);
    vec2 q = vec2(side,abs(y-base-0.38*cap)-0.62*cap)+r;
    d = length(max(q,vec2(0.0)))+min(max(q.x,q.y),0.0)-r;
    below = base+cap-y;
    thickness = cap;
  } else {
    float w = p_reach*(0.4+0.6*sqrt(p_load));
    float hem = p_edge+0.104*exp(-22.0*(y-0.19)*(y-0.19));
    float s = clamp((p_edge-x)/w,0.0,1.0);
    float ridge = 1.0-smoothstep(0.025,0.9,s);
    float crest = 0.13*exp(-65.0*(s-0.61)*(s-0.61));
    float top = h*(0.105+0.865*ridge+crest+wave*0.52)*sqrt(max(0.0,1.0-s*s));
    float foot = -0.707-0.014*p_load*(1.0+sin(9.0*x+a));
    below = foot+top-y;
    thickness = top;
    d = max(max(x-hem-0.018,p_edge-w-x),max(foot-y,-below*0.8));
  }
  float z = below/max(0.001,thickness);
  float shelf = z+wave*1.4+0.07*sin(12.0*x+8.0*y+a);
  vec3 snow = mix(c0,c1,smoothstep(0.19,0.26,shelf)*0.68);
  snow = mix(snow,c2,smoothstep(0.59,0.78,shelf)*0.73);
  snow = mix(snow,c0,0.59*fillw(abs(shelf-0.52)-0.023,0.03));
  return vec4(inked(snow,d*3.0),fillw(d,0.12));
}`,
});
