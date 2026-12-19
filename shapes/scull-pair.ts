import { defineShape } from '../core/define.ts';

/** One exposure of a double scull, viewed from above the near gunwale. */
export const scullPair = defineShape({
  name: 'scull-pair',
  about: 'Two sliding seats, bent knees and feathering oars driven by a common stroke.',
  params: { drive: 0, lift: 0, reach: 1, lean: 1, blade: 1, weight: 1 },
  glsl: `float scullLine(vec2 z, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(z - a - v * clamp(dot(z-a,v) / dot(v,v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.62);
  float d = p_drive;
  float w = p_weight;
  vec2 hip = vec2(0.069*d, 0.025);
  vec2 knee = vec2(-0.165+0.035*d, 0.117-0.073*d);
  vec2 shoulder = hip + vec2(0.125*d*p_lean, 0.253-0.028*d*d);
  vec2 head = shoulder + vec2(-0.027+0.024*d, 0.118);
  vec2 fist = vec2(-0.191+0.194*d*p_reach, 0.168-0.042*p_lift);
  vec2 elbow = mix(shoulder, fist, 0.46) + vec2(0.066*(1.0+d), -0.074-0.024*d);
  vec2 tip = vec2(-0.191-0.421*d*p_reach, -0.352+0.105*p_lift);
  float singlets = 2.0;
  float limbs = 2.0;
  float trim = 2.0;
  float oars = 2.0;
  float paddles = 2.0;
  for (int i = 0; i < 2; i++) {
    vec2 z = q - vec2((float(i)-0.5)*0.652, 0.0);
    float legs = min(scullLine(z,hip,knee)-0.043*w, scullLine(z,knee,vec2(-0.313,0.006))-0.029*w);
    float body = scullLine(z,hip,shoulder) - (0.059+0.064*clamp(z.y,0.0,0.27))*w;
    singlets = min(singlets, body);
    float cap = scullLine(z,head+vec2(-0.103,0.031),head+vec2(0.048,0.048))-0.016*w;
    float face = length((z-head)*vec2(1.0,0.92))-0.076*w;
    float arms = min(scullLine(z,shoulder,elbow), scullLine(z,elbow,fist))-0.026*w;
    limbs = min(limbs, min(legs,min(face,arms)));
    trim = min(trim,min(cap,max(body,abs(z.y-0.115)-0.016*w)));
    float shaft = scullLine(z,fist,tip)-max(0.023*w,0.54*PIXEL);
    float blade = scullLine(z,mix(fist,tip,0.75),tip)-0.053*p_blade*w;
    oars = min(oars,shaft);
    paddles = min(paddles,blade);
  }
  float dist = min(min(singlets,limbs),min(trim,min(oars,paddles)));
  vec3 paint = mix(c0,c1,fillw(limbs,0.06));
  paint = mix(paint,c2,fillw(min(trim,oars),0.028));
  paint = mix(paint,mix(c0,c2,0.38),fillw(paddles,0.068));
  return vec4(inked(paint,dist*4.5),fillw(dist,0.07));
}`,
});
