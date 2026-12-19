import { defineShape } from '../core/define.ts';

// In flat art the light wipes on and off the surface instead of scaling the window.
const reveal = `float glassLight(vec2 uv) {
  if (EDGE > 0.2) return 1.0;
  float across = uv.x - 0.28*uv.y;
  float limit = 2.55*min(U/0.15,(0.96-U)/0.19) - 1.27;
  return fillw((U < 0.5 ? across : -across) - limit,0.08);
}`;

export const paneBevel = defineShape({
  name: 'passing-face-bevel', about: 'A stationary glass edge with a fine inner reflection and tinted corners.',
  params: { rim: 0.022 },
  glsl: `${reveal}
  vec4 shape(vec2 uv) {
    vec2 edge = abs(uv) - vec2(0.95, 0.73);
    float d = max(edge.x, edge.y);
    float bevel = stroke(d, p_rim);
    float inside = stroke(d + 1.65*p_rim, 0.34*p_rim);
    float shine = smoothstep(0.3, 0.94, abs(uv.x + uv.y*0.55));
    vec3 rim = mix(c0, c1, 0.28 + 0.65*shine);
    vec3 paint = mix(rim, c2, inside * 0.78);
    float a = max(bevel, inside*shine);
    if (EDGE > 0.2) {
      a = max(0.53*a, fillw(d, 0.16)*(0.045 + 0.13*shine));
    } else {
      a = max(bevel, inside*step(0.53, shine));
    }
    return vec4(paint, a*glassLight(uv));
  }`,
});

export const sidePortrait = defineShape({
  name: 'passing-face-profile', about: 'Reflected profile with swept hair, cutout eye and a second contour on the far glass.',
  params: { offset: 0, level: 0, tilt: 0, portrait: 0.54, back: 0, rim: 0.022 },
  glsl: `float oval(vec2 q, vec2 r) {
    return (length(q/r)-1.0)*min(r.x,r.y);
  }
  float lobe(float y, float center, float width) {
    float t = (y-center)/width;
    return exp(-t*t);
  }
  ${reveal}
  vec4 shape(vec2 uv) {
    float crop = max(abs(uv.x)-0.95, abs(uv.y)-0.73) + 1.25*p_rim;
    vec2 q = rot2(p_tilt) * ((uv - vec2(p_offset, p_level))/p_portrait);
    float x = q.x, y = q.y;
    // A single continuous silhouette from forehead to chin; the bridge falls into a short nose tip.
    float front = 0.47 + 0.07*smoothstep(0.08, 0.32, y) - 0.10*smoothstep(0.37, 0.8, y);
    front += 0.19*smoothstep(-0.23, 0.12, -y)*smoothstep(-0.20, -0.12, y);
    front += 0.082*lobe(y,-0.285,0.048) + 0.065*lobe(y,-0.37,0.05) + 0.055*lobe(y,-0.54,0.09);
    float skull = oval(q-vec2(-0.07,0.18), vec2(0.73,0.84));
    float jaw = oval(q-vec2(0.21,-0.20), vec2(0.49,0.50));
    float cheek = min(skull, jaw);
    float head = max(cheek, (x-front)*0.83);
    float neck = max(abs(x+0.22-0.21*(y+0.6))-0.28, y+0.31);
    float shoulder = oval(vec2(x+0.36,max(0.0,y+1.76)),vec2(1.09,0.76));
    float body = min(head,min(neck,shoulder));
    float hairline = 0.57 - 0.23*(x-0.38)*(x-0.38) - 0.46*(1.0-smoothstep(-0.11,0.26,x));
    float temple = x + 0.09 - 0.12*smoothstep(-0.15,0.19,y);
    float hair = smoothstep(-0.018,0.03,max(y-hairline,-temple)) * smoothstep(-0.64,-0.41,y);
    float ear = oval(q-vec2(-0.15,-0.095),vec2(0.115,0.176));
    hair *= smoothstep(-0.013,0.014,ear);
    float lock = abs(oval(q-vec2(-0.26,0.78),vec2(0.44,0.67))) - 0.017;
    float brow = abs(y-0.226+2.4*(x-0.335)*(x-0.335));
    float eyebrow = max(brow-0.031, abs(x-0.312)-0.131);
    float eye = abs(y-0.103+0.17*(x-0.34)) - 0.39*(x-0.192);
    eye = max(eye, x-0.423);
    float lip = max(abs(y+0.327+0.075*(x-0.43))-0.022, abs(x-0.454)-0.102);
    float nostril = oval(q-vec2(0.528,-0.144),vec2(0.052,0.023));
    float cuts = min(min(eye,eyebrow),min(lip,nostril));
    float cutout = fillw(cuts*p_portrait,0.04);
    float edge = stroke(body*p_portrait,0.021);
    float contour = max(edge,stroke(ear*p_portrait,0.012));
    float face = fillw(body*p_portrait,0.24);
    float crest = fillw(lock*p_portrait,0.042)*hair;
    float cheekLight = lobe(y,-0.106,0.21)*smoothstep(0.04,0.42,x);
    vec3 tone = mix(c0,c1,hair*0.92);
    tone = mix(tone,c2,0.38*cheekLight + 0.44*crest);
    float a = max(face*(0.54 - 0.27*hair + 0.17*cheekLight + 0.39*crest),contour*0.96);
    if (EDGE < 0.2) {
      a = max(contour, face * max(1.0-step(0.5,hair),crest));
    }
    if (p_back > 0.5) {
      a = edge * smoothstep(-0.82,0.1,-x);
      tone = c0;
    }
    a *= (1.0-cutout)*fillw(crop,0.04);
    return vec4(tone,a*glassLight(uv));
  }`,
});

export const paneStripes = defineShape({
  name: 'passing-face-sheen', about: 'Two pairs of angled sky reflections on the front of the glass.',
  params: { center: 0.54, slant: 0.4, streak: 0.066, rim: 0.022 },
  glsl: `${reveal}
  vec4 shape(vec2 uv) {
    float crop = max(abs(uv.x)-0.95, abs(uv.y)-0.73) + 1.8*p_rim;
    float x = uv.x - uv.y*p_slant - p_center;
    float d = min(abs(x),abs(x+1.21));
    float line = min(abs(x-1.08*p_streak),abs(x+1.21-1.08*p_streak));
    float shine = smoothstep(-0.18,0.66,uv.y*sign(x+0.6));
    float fine = stroke(line,0.27*p_streak);
    float wide = stroke(d,p_streak*(0.28 + 0.78*shine));
    float a = max(wide*0.76,fine) * (0.23 + 0.77*shine);
    if (EDGE < 0.2) a = max(wide,fine)*step(0.39,shine);
    return vec4(mix(c0,c1,fine),a*fillw(crop,0.046)*glassLight(uv));
  }`,
});
