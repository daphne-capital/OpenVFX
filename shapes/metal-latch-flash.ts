import { defineShape } from '../core/index.ts';

// Distances are measured in units of the mounting plate's half span.
export const latchHardware = defineShape({
  name: 'latch-hardware',
  about: 'Slotted mounting plates, a sliding barrel with a hanging grip and two rolled straps.',
  params: { height: 0.34, radius: 0.09, grip: 0.4, slide: 0, shine: 0, sweep: 0, band: 0.18 },
  glsl: `
float latchBox(vec2 pt, vec2 halfSize, float corner) {
  vec2 d = abs(pt) - halfSize + corner;
  return length(max(d, vec2(0.0))) + min(max(d.x,d.y),0.0) - corner;
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0,0.04);
  float h = p_height;
  float r = p_radius;
  float plate = min(latchBox(q+vec2(0.215,0.0),vec2(0.705,h),0.055),
                    latchBox(q-vec2(0.74,0.0),vec2(0.18,h),0.048));
  float rim = fillw(plate+0.038,0.06);
  float reflection = q.x - 0.38*q.y;
  float wash = 1.0 - smoothstep(0.0,p_band,abs(reflection-p_sweep));
  vec3 shade = c1*0.43;
  vec3 face = mix(c1,c0,0.24+0.14*q.y/h+0.08*cos(reflection*14.0));
  vec3 metal = mix(mix(shade,c2,step(0.0,q.y)*0.65),face,rim);
  // Recesses and two pairs of slotted screw heads.
  vec2 screw = vec2(min(abs(q.x+0.815),min(abs(q.x-0.388),abs(q.x-0.74))),abs(q.y)-h+0.087);
  float cap = length(screw);
  metal = mix(metal,shade,fillw(cap-0.058,0.08));
  vec3 screwFace = mix(c0,c2,smoothstep(-0.04,0.04,screw.y));
  metal = mix(metal,screwFace,fillw(cap-0.041,0.06));
  metal = mix(metal,shade,fillw(max(cap-0.032,abs(screw.y-0.5*screw.x)-0.009),0.025));
  float slot = latchBox(q+vec2(0.18,0.065),vec2(0.315,0.09),0.068);
  metal = mix(metal,shade,fillw(slot,0.10));
  float bolt = latchBox(q-vec2(0.083-p_slide,0.0),vec2(0.741,r),0.031);
  float belly = q.y/r;
  vec3 steel = mix(c1,c0,smoothstep(-0.95,0.45,belly));
  steel = mix(steel,c2,0.93*fillw(abs(belly-0.39)*r-0.019,0.04));
  steel = mix(steel,c0,0.6*fillw(abs(belly+0.76)*r-0.008,0.03));
  metal = mix(metal,shade,fillw(bolt-0.017,0.06));
  metal = mix(metal,steel,fillw(bolt,0.07));
  // The right-hand strap receives the nose; the centre stays open for the grip.
  float strapX = min(abs(q.x+0.616),min(abs(q.x-0.213),abs(q.x-0.74)));
  float strap = latchBox(vec2(strapX,q.y),vec2(0.091,r+0.068),0.023);
  vec3 rolled = mix(c1,c0,smoothstep(-r,r,q.y));
  rolled = mix(rolled,c2,0.85*fillw(abs(q.y-0.065)-0.022,0.05));
  rolled = mix(rolled,c2,0.58*fillw(abs(strapX-0.067)-0.009,0.022));
  metal = mix(metal,shade,fillw(strap-0.019,0.05));
  metal = mix(metal,rolled,fillw(strap,0.07));
  vec2 hand = q+vec2(0.08+p_slide,0.0);
  float stem = latchBox(hand+vec2(0.0,p_grip*0.5),vec2(0.044,p_grip*0.5+0.025),0.023);
  vec2 knob = hand+vec2(0.0,p_grip);
  float handle = min(stem,min(length(knob)-0.109,length(hand)-0.076));
  vec3 handleMetal = mix(c1,c0,0.86*fillw(abs(hand.x+0.012)-0.029,0.05));
  handleMetal = mix(handleMetal,mix(c1,c0,fillw(length(knob-vec2(-0.018,0.026))-0.085,0.08)),fillw(length(knob)-0.115,0.10));
  handleMetal = mix(handleMetal,c2,fillw(min(length(knob-vec2(-0.034,0.045)),length(hand-vec2(-0.014,0.027)))-0.028,0.05));
  metal = mix(metal,shade,fillw(handle-0.018,0.04));
  metal = mix(metal,handleMetal,fillw(handle,0.055));
  float d = min(plate,min(bolt-0.012,handle-0.016));
  float gleam = p_shine*(0.2+0.73*wash+0.30*fillw(bolt,0.13));
  metal = mix(metal*(0.69+0.31*p_shine),c2,min(1.0,gleam));
  return vec4(inked(metal,d),fillw(d,0.14));
}`,
});

export const latchGlint = defineShape({
  name: 'latch-glint',
  about: 'Four polished points with a narrow cross reflection and a luminous centre.',
  params: { breadth: 0.12, tilt: 0.1, reach: 0.4, centerX: 0.74, centerY: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
  float jitter = (SEED-0.5)*0.15*U*step(0.3,p_breadth);
  vec2 local = (uv - vec2(p_centerX+jitter,p_centerY-jitter*0.6))/max(p_reach,0.001);
  vec2 q = abs(vec2(local.x+p_tilt*local.y,local.y-p_tilt*local.x));
  float a = max(q.x,q.y);
  float b = min(q.x,q.y);
  float ray = max(a-0.91,b-p_breadth*pow(max(0.0,1.0-a/0.91),2.8)-0.016);
  float distanceToTip = min(ray,length(q)-p_breadth*0.61);
  vec3 tint = mix(c0,c1,fillw(distanceToTip+0.024,0.055));
  return vec4(tint,fillw(distanceToTip,0.085));
}`,
});
