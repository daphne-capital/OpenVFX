import { defineShape } from '../core/define.ts';

export const fairRim = defineShape({
  name: 'fair-rim', about: 'A curved section of double wheel rail with a zigzag truss and running lights.',
  params: { bulbs: 15, chase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.95 - vec2(0.0, 3.77);
    float r = length(q);
    float a = atan(q.x, -q.y);
    float cut = (abs(a) - 0.603) * r;
    float rail = abs(r - 3.1) - 0.092;
    float inner = abs(r - 2.69) - 0.05;
    float brace = abs(r - 2.69 - 0.41 * abs(fract(a * 8.4) * 2.0 - 1.0)) * 0.43 - 0.031;
    float d = max(cut, min(min(rail, inner), brace));
    float index = floor((a / 1.2 + 0.5) * p_bulbs);
    float angle = ((index + 0.5) / p_bulbs - 0.5) * 1.2;
    float lamp = length(vec2((a - angle) * 3.1, r - 3.1)) - 0.06;
    vec3 color = mix(c0, c1, fillw(inner, 0.05));
    float lit = 0.5 + 0.5 * cos(10.0 * angle - p_chase);
    color = mix(color, mix(c1,c2,0.4 + 0.6 * lit), fillw(lamp,0.05));
    return vec4(inked(color, d * 2.0), fillw(d,0.065));
  }`,
});

export const carHanger = defineShape({
  name: 'car-hanger', about: 'Twin suspension struts held by a capped wheel bearing.',
  params: { span: 0.94, drop: 0.58, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = mat2(cos(p_tilt),-sin(p_tilt),sin(p_tilt),cos(p_tilt)) * (uv * 1.42 - vec2(0.0,0.67));
    q = vec2(abs(q.x),-q.y);
    vec2 endPoint = vec2(p_span * 0.64, p_drop + 0.16);
    float bar = length(q - endPoint * clamp(dot(q,endPoint)/dot(endPoint,endPoint),0.0,1.0)) - 0.056;
    float pin = length(q);
    float d = min(bar, pin - 0.194);
    vec3 color = mix(c0, c1 * 0.62, fillw(pin - 0.166, 0.1));
    color = mix(color, c2, fillw(pin - 0.094,0.075));
    return vec4(inked(color, d * 1.8), fillw(d,0.09));
  }`,
});

export const fairCar = defineShape({
  name: 'fair-car', about: 'Enamel gondola with a scalloped awning, sash windows and a diamond badge.',
  params: { span: 0.94, drop: 0.58, height: 1.35, panes: 3, gleam: 0, tilt: 0 },
  glsl: `float carBox(vec2 q, vec2 b, float rad) {
    vec2 e = abs(q) - b + rad;
    return length(max(e,vec2(0.0))) + min(max(e.x,e.y),0.0) - rad;
  }
  vec4 shape(vec2 uv) {
    vec2 q = mat2(cos(p_tilt),-sin(p_tilt),sin(p_tilt),cos(p_tilt)) * (uv * 2.35 - vec2(0.0,0.67));
    float x = q.x / p_span;
    float y = (-q.y - p_drop) / p_height;
    float ax = abs(x);
    float body = carBox(vec2(x, y - 0.555), vec2(0.86 - 0.19 * max(y - 0.68,0.0),0.43),0.155);
    float roof = carBox(vec2(x,y - 0.135 - 0.089*x*x),vec2(0.99,0.125),0.09);
    float brim = carBox(vec2(x,y - 0.266),vec2(1.0,0.046),0.044);
    float d = min(body,min(roof,brim));
    vec3 paint = mix(c0,c1,0.18 + 0.36 * smoothstep(0.35,0.86,x));
    paint = mix(paint,c1,fillw(0.698-y,0.045));
    paint = mix(paint,c0,fillw(abs(y-0.811)-0.067,0.05));
    paint = mix(paint,c2,fillw(abs(y-0.688)-0.025,0.04));
    float badge = ax * 0.64 + abs(y - 0.806) - 0.097;
    paint = mix(paint,c2,fillw(badge,0.05));
    paint = mix(paint,c1,fillw(badge+0.05,0.04));
    float pitch = 1.55 / p_panes;
    float sash = (fract((x + 0.775) / pitch) - 0.5) * pitch;
    float glass = max(ax - 0.775, carBox(vec2(sash, y - 0.473),vec2(0.5*pitch - 0.031,0.151),0.048));
    float shine = abs(x + 0.45 * (y - 0.48) + 0.32 - 0.29 * p_gleam);
    vec3 pane = mix(c1 * 0.46,c1,clamp((y-0.32)*2.8,0.0,1.0));
    pane = mix(pane,c2,0.72 * fillw(shine-0.055,0.045));
    pane = mix(pane,c2,0.42 * fillw(abs(shine-0.127)-0.017,0.02));
    paint = mix(paint,pane,fillw(glass,0.048));
    float stripe = cos(15.7 * x / (0.84 + max(y,0.0)));
    vec3 canopy = mix(c0,c2,smoothstep(-0.12,0.12,stripe));
    paint = mix(paint,canopy,fillw(roof,0.08));
    paint = mix(paint,c1,fillw(brim,0.035));
    return vec4(inked(paint,d*1.35),fillw(d,0.07));
  }`,
});

export const swingWake = defineShape({
  name: 'swing-wake', about: 'Two tapered motion strokes trailing a swinging basket.',
  params: { reach: 1.93, drift: 1, arc: 0.36, tilt: 0, box: 2.27 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = mat2(cos(p_tilt),-sin(p_tilt),sin(p_tilt),cos(p_tilt)) * (uv * p_box - vec2(0.0,0.67));
    float a = atan(q.x,-q.y);
    float r = length(q) - p_reach;
    float speed = abs(p_drift);
    float run = 0.06 + (0.11 + 0.36 * p_arc) * speed;
    float along = a + p_drift * (0.09 + p_arc * 0.63);
    float arc1 = length(vec2(along/run,(r-0.13)/max(0.048,1.6*PIXEL))) - 1.0;
    float arc2 = length(vec2((along-0.10*p_drift)/(0.63*run),(r-0.27)/max(0.033,1.3*PIXEL))) - 1.0;
    float d = (min(arc1,arc2) + 1.0 - smoothstep(0.04,0.48,speed)) * 0.03;
    return vec4(mix(c0,c1,fillw(arc2*0.03,0.025)),fillw(d,0.032));
  }`,
});
