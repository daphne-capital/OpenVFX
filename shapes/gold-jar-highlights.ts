import { defineShape } from '../core/index.ts';

// All three passes use the same profile, so the glints still fit when the jar is restyled.
export const goldJarHighlights = defineShape({
  name: 'gold-jar-highlights',
  about: 'A rolled lip and chased belly, with curved reflections and independent four-point catches.',
  params: { pass: 0, breadth: 1, mouth: 0.44, sheen: 0.1, rays: 0.16, count: 4, beats: 3, calm: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / p_breadth, uv.y);
    float y = q.y;
    float x = abs(q.x);
    float a = 6.2831853 * (U + PLAY);
    float wave = mix(sin(a * p_beats + 0.55 * sin(a * 2.0)), sin(a) * 0.22, p_calm);
    float belly = 0.635 * sqrt(max(0.001, 1.0 - pow(abs((y + 0.105) / 0.72), 2.0)));
    float neck = p_mouth - 0.055;
    float r = mix(belly, neck, smoothstep(0.27, 0.495, y));
    float body = max(x - r, max(y - 0.565, -0.705 - y + q.x*q.x*0.34));
    float foot = length(vec2(max(x - 0.323, 0.0), y + 0.666 - 0.28*q.x*q.x)) - 0.061;
    float lipY = y - 0.613;
    float lipX = q.x / p_mouth;
    float lip = (length(vec2(lipX, max(abs(lipY) - 0.038, 0.0) / 0.111)) - 1.0) * 0.14;
    float d = min(min(body, foot), lip);
    float u = q.x / max(0.08, r);
    float arch = y - 0.14*q.x*q.x;
    float roll = y - 0.104 * lipX*lipX;
    float band = abs(arch + 0.25);
    float flatArt = 1.0 - step(0.2, EDGE);
    if (p_pass < 0.5) {
      float light = 0.52 - 0.21*u + 0.15*y + 0.14*cos(7.0*u + 1.1) + 0.18*pow(abs(clamp(u,-1.0,1.0)), 6.0);
      light += 0.18 * fillw(abs(u + 0.46) - 0.17, 0.1);
      light -= 0.27 * fillw(abs(arch - 0.427) - 0.043, 0.08);
      float trim = min(abs(band - 0.112), abs(arch - 0.361));
      light = mix(light, 0.25, fillw(band - 0.11, 0.08));
      float facet = abs(fract(asin(clamp(u,-0.99,0.99))*2.6 + 0.5) - 0.5);
      float jewel = facet * 0.19 + band;
      light = mix(light, 0.87 - 0.34*step(arch, -0.25), fillw(jewel - 0.073, 0.054));
      light = mix(light, 0.96, stroke(trim, 0.026));
      if (foot < 0.0) light = 0.48 + 0.29*cos(41.0*(y + 0.666 - 0.28*q.x*q.x)) - q.x*0.45;
      if (lip < 0.0) {
        light = 0.54 - 0.28*lipX + 0.28*cos(43.0*(roll - 0.52));
        float opening = length(vec2(lipX / 0.834, (lipY - 0.051) / 0.066));
        light = mix(light, 1.0, fillw((opening-1.22)*0.09, 0.04));
        light = mix(light, 0.09 + 0.19*smoothstep(0.0, 0.064, lipY), fillw((opening-1.0)*0.09, 0.04));
      }
      light = clamp(light, 0.0, 1.0);
      light = mix(light, floor(light*5.0+0.5)/5.0, flatArt);
      vec3 shade = mix(c0*0.18, c1*0.54, p_tint);
      vec3 sun = mix(c0, c2, 0.16 + p_tint*0.66);
      vec3 paint = mix(shade, c0, smoothstep(0.0,0.73,light));
      paint = mix(paint, sun, smoothstep(0.58,1.0,light));
      return vec4(inked(paint, d), fillw(d, 0.23));
    }
    if (p_pass < 1.5) {
      float shift = 0.072 * wave + 0.05 * sin(a) * (1.0 - p_calm);
      float waist = (y - 0.118) / 0.254;
      float sweep = u + 0.48 - shift + y*0.19 - 0.064*waist*waist;
      float mainLobe = length(vec2(sweep / (p_sheen*(1.03 + 0.27*wave) * clamp(1.0 + 0.38*waist, 0.58, 1.3)), waist));
      float side = length(vec2((u - 0.811 + 0.055*wave) / (p_sheen*0.59), (y + 0.052) / 0.255));
      float lower = length(vec2((u + 0.56 - shift) / p_sheen, (y + 0.477) / 0.091));
      float rim = length(vec2((lipX + 0.31 + 0.28*wave) / (p_sheen*2.35), (roll - 0.536) / 0.035));
      float dist = min(min(mainLobe, side), min(lower, rim));
      float cover = fillw((dist - 1.0)*0.065, 0.06) * fillw(d + 0.012, 0.04);
      vec3 shine = c0 * (1.28 + 0.22*wave) + c1 * 0.24;
      shine = mix(shine, c0*1.72 + c2*0.62, fillw((dist - 0.57)*0.08, 0.05));
      return vec4(shine, cover);
    }
    float star = 0.0;
    float haze = 0.0;
    for (int i = 0; i < 6; ++i) {
      float enabled = 1.0 - step(p_count, float(i));
      vec2 pos = vec2(-0.351,0.247);
      if (i == 1) pos = vec2(0.78*p_mouth, 0.629);
      if (i == 2) pos = vec2(0.504,-0.127);
      if (i == 3) pos = vec2(-0.29,-0.468);
      if (i == 4) pos = vec2(-0.69*p_mouth,0.568);
      if (i == 5) pos = vec2(0.18,-0.649);
      float phase = float(i)*2.4 + a*p_beats + 0.82*sin(a + float(i)*1.7);
      float beat = pow(0.5 + 0.5*cos(phase), 3.0);
      float strength = mix(beat, 0.39 + 0.07*sin(a + float(i)), p_calm);
      float ray = p_rays * (0.13 + 0.87*strength) * (1.0 - 0.065*float(i));
      vec2 t = abs(uv - pos*vec2(p_breadth,1.0));
      t.x *= 1.23;
      float point = sqrt(t.x) + sqrt(t.y);
      star = max(star, enabled * fillw(point*point - ray, 0.06));
      haze = max(haze, enabled * halo(length(t), ray * 1.22)*strength);
    }
    return vec4(mix(c0, c0*1.65 + c2*0.9, star), max(star, haze * (1.0 - flatArt)*0.66));
  }`,
});
