import { defineShape } from '../core/define.ts';

/** Local x measures distance outwards from the plane the fingers stop at. */
export const waitingPalm = defineShape({
  name: 'waiting-palm',
  about: 'An open hand in three-quarter view, with a bent thumb and a buttoned cuff.',
  params: { side: 1, lean: 0, fan: 0.04 },
  glsl: `float palmBone(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 axis = b-a;
  float t = clamp(dot(q-a, axis)/dot(axis, axis), 0., 1.);
  return length(q-a-axis*t) - mix(r, tip, t);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x*p_side + .5, uv.y);
  q.x -= p_lean * (q.y + .35) + .19 * (.685 - q.y) * (1. - smoothstep(.0,.08,p_lean));
  float indexD = palmBone(q, vec2(.156,.135), vec2(.083,.685), .098,.077);
  float middleD = palmBone(q, vec2(.286,.165), vec2(.247+p_fan,.775), .098,.078);
  float ringD = palmBone(q, vec2(.416,.15), vec2(.413+1.7*p_fan,.692), .094,.073);
  float littleD = palmBone(q, vec2(.533,.09), vec2(.585+2.2*p_fan,.526), .086,.068);
  float fingers = min(min(indexD,middleD), min(ringD,littleD));
  float hand = palmBone(q,vec2(.335,.139),vec2(.411,-.166),.28,.253);
  float wrist = palmBone(q,vec2(.425,-.175),vec2(.618,-.56),.214,.176);
  float base = min(hand,wrist);
  float thumb = min(palmBone(q,vec2(.31,-.196),vec2(.115,.008),.155,.108),
                    palmBone(q,vec2(.115,.008),vec2(.085,.212),.108,.084));
  float skin = min(min(fingers,base),thumb);
  vec2 w = q - vec2(.64,-.615);
  vec2 cuff = vec2(.89*w.x+.456*w.y, .456*w.x-.89*w.y);
  vec2 box = abs(cuff)-vec2(.216,.097);
  float cloth = length(max(box,vec2(0.)))+min(max(box.x,box.y),0.)-.045;
  float d = min(skin,cloth);
  float shadow = smoothstep(.4,.58,q.x-.22*max(q.y,0.));
  vec3 paint = mix(c0,c1,shadow*.78);
  float seams = min(abs(indexD), min(abs(middleD),abs(ringD)));
  paint = mix(paint,c1,fillw(seams-.011,.035)*smoothstep(.19,.34,q.y));
  float edge = fillw(thumb-.024,.14)*smoothstep(-.26,-.075,q.y);
  paint = mix(paint,c1,edge);
  paint = mix(paint,mix(c0,c2,.69),fillw(thumb,.15));
  float gleam = palmBone(q,vec2(.085,.62),vec2(.097,.51),.021,.014);
  gleam = min(gleam,palmBone(q,vec2(.245+p_fan,.707),vec2(.256+p_fan,.637),.022,.013));
  gleam = min(gleam,palmBone(q,vec2(.075,.16),vec2(.085,.077),.025,.017));
  paint = mix(paint,c2,fillw(gleam,.04));
  vec3 fabric = mix(c1,c2,fillw(abs(cuff.y+.067)-.057,.09));
  fabric = mix(fabric,c2,fillw(length(cuff-vec2(.122,.029))-.052,.08));
  paint = mix(paint,fabric,fillw(cloth,.32));
  return vec4(inked(paint,d),fillw(d,.24));
}`,
});
