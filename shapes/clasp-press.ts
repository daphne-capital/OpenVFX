import { defineShape } from '../core/index.ts';

// Coordinates are relative to the strike, at the meeting of the two jaws.
export const claspPress = defineShape({
  name: 'clasp-press',
  about: 'A riveted draw latch and keeper, with an optional fluted bin behind them.',
  params: { gap: 0, depth: 0, shine: 0 },
  glsl: `float plate(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float bin = p_depth;
  vec2 q = uv * 1.32;
  float gap = p_gap;
  vec2 top = q - vec2(0.0, gap);
  float side = abs(q.x);
  float wide = 0.58 + bin * 0.33;
  float h = 0.52 + bin * 0.55;
  float wall = plate(vec2(side + bin * max(0.0,-q.y)*0.13, q.y + h*0.5 + 0.02), vec2(wide,h*0.5),0.08);
  float foot = plate(vec2(q.x,q.y+h), vec2(wide-0.10*bin,0.048),0.03);
  float lid = plate(top-vec2(0.0,0.13),vec2(wide+0.055,0.105),0.05);
  float crown = plate(top-vec2(0.0,0.27),vec2(wide-0.055,0.095),0.075);
  float handle = abs(plate(top-vec2(0.0,0.356),vec2(0.25,0.133),0.09))-0.046;
  float body = min(wall,foot);
  float cap = min(lid,min(crown,handle));
  float d = min(body,cap);
  float gleam = q.x - q.y * 0.24;
  float grain = 0.5+0.5*cos(gleam*11.0+0.9);
  vec3 shade = c1 * 0.35;
  vec3 metal = mix(c1,c0,0.24+0.46*grain);
  vec3 bright = mix(c0,c2,0.64);
  vec3 col = metal;
  if (bin > 0.0) {
    // Stamped ribs narrow with the taper of the bin.
    float rib = abs(fract((q.x/(wide+0.13*bin*q.y))*3.5+0.5)-0.5);
    float grooves = fillw(plate(vec2(rib,q.y+h*0.51),vec2(0.14,h*0.34),0.07),0.1);
    col = mix(col,shade,0.63*bin*grooves);
  }
  col = mix(col,shade,0.8*fillw(q.y+0.10,0.15)*fillw(-q.y-0.15,0.15));
  col = mix(col,bright,fillw(foot,0.07));
  if (cap < body) {
    col = mix(metal,bright,0.28);
    col = mix(col,shade,fillw(lid,0.12));
    col = mix(col,metal,fillw(lid+0.03,0.08));
    col = mix(col,c2,0.85*fillw(abs(top.y-0.178)-0.016,0.04));
  }
  // Two inset screw heads either side of the catch.
  vec2 stud = vec2(side-0.43,q.y+0.22);
  float screw = length(stud)-0.068;
  col = mix(col,shade,fillw(screw,0.08));
  col = mix(col,bright,fillw(screw+0.019,0.055));
  col = mix(col,shade,fillw(max(screw+0.03,abs(stud.x+stud.y)-0.012),0.03));
  float keeper = plate(q+vec2(0.0,0.232),vec2(0.245,0.16),0.065);
  col = mix(col,shade,fillw(keeper,0.2));
  col = mix(col,c1,fillw(keeper+0.034,0.16));
  float studBar = plate(q+vec2(0.0,0.23),vec2(0.165,0.072),0.035);
  col = mix(col,bright,fillw(studBar,0.1));
  // The tongue descends over the keeper. Its slot exposes the crossbar.
  vec2 t = top + vec2(0.0,0.045);
  float slot = plate(t+vec2(0.0,0.185),vec2(0.134,0.059),0.028);
  float strap = max(plate(t,vec2(0.21,0.33),0.058),-slot);
  float hinge = plate(top-vec2(0.0,0.25),vec2(0.32,0.079),0.043);
  float latch = min(hinge,strap);
  d = min(d,latch);
  float band = fillw(abs(gleam-p_shine)-0.058,0.09);
  vec3 face = mix(c0,c2,0.22+0.35*grain+0.38*band);
  face = mix(face,c1,fillw(plate(vec2(side-0.109,top.y-0.039),vec2(0.018,0.084),0.016),0.03));
  if (hinge < 0.0) {
    face = mix(c1,bright,0.35+0.62*fillw(abs(top.y-0.275)-0.021,0.05));
    face = mix(face,shade,fillw(abs(side-0.192)-0.018,0.03));
  }
  col = mix(col,shade,fillw(latch-0.012,0.17));
  col = mix(col,face,fillw(latch+0.021,0.15));
  return vec4(inked(col,d),fillw(d,0.18));
}`,
});
