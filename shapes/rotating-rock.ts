import { defineShape } from '../core/index.ts';

// Orthographic rays through a chipped block. Each clipping plane shortens one
// end of the ray; the nearest cut supplies the normal of the visible face.
export const rotatingRock = defineShape({
  name: 'rotating-rock',
  about: 'Faceted stone seen from the camera or projected along the sunlight onto a floor.',
  params: { angle: 0, height: 0.8, depth: 0.7, cast: 0.6, lift: 0.6, squash: 0.44, pass: 0, tone: 1 },
  glsl: `
vec4 cutRock(vec4 span, vec3 pos, vec3 ray, vec3 plane, float h, vec3 sun) {
  float d = dot(plane, ray);
  float t = (h - dot(plane, pos)) / max(abs(d), 0.0001);
  if (d > 0.0 && t < span.x) {
    span.x = t;
    span.z = dot(normalize(plane), sun);
    span.w = normalize(plane).y;
  }
  if (d <= 0.0) span.y = max(span.y, -t);
  return span;
}
vec4 shape(vec2 uv) {
  float cs = cos(p_angle), sn = sin(p_angle);
  mat3 spin = mat3(cs,0.0,sn, 0.0,1.0,0.0, -sn,0.0,cs);
  vec3 lightDir = normalize(vec3(-p_cast, 1.0, 0.36));
  vec3 pos, ray;
  if (p_pass < 1.5) {
    // In floor space, trace back to the stone from the shadow receiver.
    vec2 floorPt = (uv + vec2(0.16,0.56)) / vec2(0.455, -0.455*p_squash);
    pos = vec3(floorPt.x, -p_lift, floorPt.y);
    ray = lightDir;
    if (p_pass < 0.5) pos.xz = (pos.xz - p_lift*vec2(p_cast,-0.36))*0.88 + p_lift*vec2(p_cast,-0.36);
  } else {
    pos = vec3((uv.x + 0.16)/0.455, (uv.y + 0.56)/0.455 - p_lift - 0.56*p_height, 0.0);
    float pitch = asin(p_squash)*0.7;
    pos.yz = rot2(pitch) * pos.yz;
    ray = vec3(0.0,rot2(pitch)*vec2(0.0,1.0));
  }
  vec3 invScale = vec3(1.0,1.0/p_height,1.0/p_depth);
  pos = (spin * pos) * invScale;
  ray = (spin * ray) * invScale;
  vec3 sun = spin * lightDir;
  vec4 span = vec4(50.0,-50.0,0.0,0.0);
  // Stagger the two broken rims relative to the long side faces.
  for (int i=0; i<6; i++) {
    float a = float(i)*1.04719755 + 0.16;
    vec2 v = vec2(cos(a),sin(a));
    vec2 w = rot2(0.48)*v;
    float chip = 0.09*sin(float(i)*3.74 + PLAY*6.283);
    span = cutRock(span,pos,ray,vec3(v.x,0.13*v.y,v.y),0.9+chip,sun);
    span = cutRock(span,pos,ray,vec3(w.x,0.92+0.3*w.x,w.y),1.14-chip,sun);
    span = cutRock(span,pos,ray,vec3(w.x,-0.86+0.25*w.y,w.y),1.12+chip,sun);
  }
  span = cutRock(span,pos,ray,vec3(0.18,1.0,-0.11),0.84,sun);
  span = cutRock(span,pos,ray,vec3(-0.12,-1.0,0.14),0.82,sun);
  float dist = (span.y-span.x)*0.095;
  if (p_pass < 1.5) {
    float edge = p_pass < 0.5 ? 0.48 : 0.19;
    float value = (c0.r + 2.0*c0.g + c0.b)*0.25;
    vec3 shade = mix(vec3(value), c0, p_tone);
    float density = p_pass < 0.5 ? 0.42 : 0.14;
    return vec4(shade * density * (0.82 + p_tone),fillw(dist,edge));
  }
  vec3 hit = pos + ray*span.x;
  vec2 strata = vec2(hit.x + hit.z*0.73, hit.y + hit.x*0.26 - hit.z*0.17);
  float grain = vnoise(strata*12.0) + 0.5*vnoise(strata*39.0);
  float seam = abs(strata.y - 0.18 + 0.16*vnoise(strata*4.0));
  float light = clamp(0.34 + 0.63*span.z + 0.15*span.w + 0.13*hit.y, 0.0, 1.0);
  vec3 rock = mix(c1*(0.58 + 0.27*p_tone), c0*0.81, smoothstep(0.33,0.59,light));
  rock = mix(rock, c2, smoothstep(0.6,1.0,light));
  rock *= 0.78 + 0.23*grain;
  rock *= 1.0 - 0.48*fillw(seam-0.024,0.1);
  rock += c2*(0.15+0.24*light)*fillw(abs(seam-0.062)-0.015,0.08);
  rock = mix(vec3((rock.r + 2.0*rock.g + rock.b)*0.25),rock,p_tone);
  return vec4(inked(rock,dist), fillw(dist,0.22));
}`,
});
