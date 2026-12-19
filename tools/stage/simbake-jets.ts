// Finite jets in normalised cell coordinates. Integrate the launch velocities analytically
// so changing the sampling rate doesn't change the trajectory. No canvas in the data path.
export type JetPlan = {
  preset: string; frames: number; cell: number;
  solver: { noiseSeed: number; jets: number; spread: number; overlap: 0 } & (
    { model: 'splash'; gravity: number } | { model: 'front'; drag: number }
  );
};

import { lobes, shrink, type Lobes } from './simbake-light.ts';

export function jets({ solver: s, preset, cell, frames }: JetPlan, lighting?: Lobes[],
  captureDust?: (frame: number, x: number, y: number, z: number, radius: number, tilt: number, opacity: number) => void) {
  let seed = s.noiseSeed;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const streams = Array.from({ length: s.jets }, (_, i) => {
    const a = 2 * Math.PI * (i + .55 * rnd()) / s.jets;
    return { x: Math.cos(a), z: Math.sin(a), speed: rnd(), size: rnd(), lift: rnd(), phase: rnd() * 6.28 };
  });
  return Array.from({ length: frames }, (_, frame) => {
    const index = frame;
    const pixels = new Uint8Array(cell * cell * 4);
    const panels = lighting && lobes(cell);
    if (!index || index === frames - 1) {
      if (panels) lighting!.push(shrink(panels, cell));
      return pixels;
    }
    const t = index / (frames - 1), fade = Math.min(1, t * 14, (1 - t) * 3);
    // Project each fluid parcel as an oriented ellipsoid; its upper rim catches the sky.
    function drop(x: number, y: number, r: number, stretch: number, tilt: number, density: number, heat: number, soft = false) {
      x *= cell; y *= cell; r *= cell;
      const extent = r * Math.max(1, stretch), c = Math.cos(tilt), b = Math.sin(tilt);
      const x0 = Math.max(0, Math.floor(x - extent)), x1 = Math.min(cell, Math.ceil(x + extent));
      const y0 = Math.max(0, Math.floor(y - extent)), y1 = Math.min(cell, Math.ceil(y + extent));
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        const u = (i + .5 - x) / r, v = (j + .5 - y) / r;
        const d = 1 - (u*c + v*b)**2 - ((v*c - u*b) / stretch)**2;
        if (d <= 0) continue;
        const k = 4 * (j * cell + i);
        const a = Math.min(1, density * (soft ? d*d : Math.min(1, d*r*.78))) * fade;
        const top = Math.max(0, Math.min(1, .62 - v*.38));
        const light = soft ? top : Math.min(1, .35*top + .65*(1-d)**2 + .44*top**4);
        const old = pixels[k]! / 255 * (1 - a);
        const sum = a + old;
        if (sum < .5 / 255) continue;
        if (panels) {
          // Normal of the tilted ellipsoid, with image y down. Composite over
          // previous drops in the exact order (and coverage) of the colour bake.
          const along = u*c + v*b, across = (v*c - u*b)/(stretch*stretch);
          const nx = along*c - across*b, ny = -along*b - across*c, nz = Math.sqrt(d);
          const gain = .5 / Math.hypot(nx, ny, nz);
          for (let side = 0; side < 2; side++) {
            const dst = panels[side]!;
            dst[k+3] = Math.round(255*sum);
            for (let axis = 0; axis < 3; axis++) {
              const n = axis === 0 ? nx : axis === 1 ? ny : nz;
              dst[k+axis] = Math.round((old*dst[k+axis]! + a*255*(.5 + (side ? -gain : gain)*n))/sum);
            }
          }
        }
        pixels[k] = pixels[k+3] = Math.round(255 * sum);
        pixels[k+1] = Math.round((old*pixels[k+1]! + a*255*Math.min(1, heat + (soft ? 0 : .44*light))) / sum);
        pixels[k+2] = Math.round((old*pixels[k+2]! + a*255*light) / sum);
      }
    }
    for (const [index, p] of streams.entries()) {
      if (s.model === 'front') {
        const dust = preset === 'dust-ring';
        const wave = s.spread * (1 - Math.exp(-s.drag*t)) / (1 - Math.exp(-s.drag));
        const radius = wave * (dust ? .87 + .2*p.speed : .997 + .006*p.speed);
        const x = .5 + radius*p.x, y = .5 + radius*p.z*(dust ? .36 : 1);
        if (dust) {
          for (let h = 0; h < 4; h++) {
            const spin = p.phase + t*6 + h*1.6;
            const r = (.025 + .055*t) * (.66 + p.size*.67);
            const dx = x + Math.sin(spin)*r*.46, dy = y - p.lift*t*.13 + Math.cos(spin)*r*.55;
            const opacity = (.54 - .37*t)*(.6 + p.lift);
            captureDust?.(frame, dx, dy, .5 + radius*p.z, r, spin, opacity*fade);
            drop(dx, dy, r, .84, spin, opacity, .17 + .08*p.size, true);
          }
        } else {
          const angle = Math.atan2(p.z, p.x);
          drop(x, y, .014 - .006*t, 1.85, angle, .95 - .48*t, .55 + .22*p.lift);
          drop(.5 + .94*radius*p.x, .5 + .94*radius*p.z, .034, 1.25, angle, .28*(1-t), .34, true);
        }
        continue;
      }
      if (preset === 'droplets') {
        const vx = p.x * s.spread * (.45 + .55*p.speed), vy = .7 + 1.04*p.lift;
        const y = .72 - t*(vy - s.gravity*t);
        if (y < .95) drop(.5 + t*vx, y, .008 + .015*p.size, 1 + Math.abs(vy - 2*s.gravity*t)*.67,
          Math.atan2(vx, vy - 2*s.gravity*t), .93, .43);
        continue;
      }
      // An annular sheet rises from the impact. Tension draws it into fingers,
      // then the fast tips pinch free while the slower curtain falls back.
      const radius = .09 + s.spread*t*(.69 + .31*p.speed);
      const base = .75 + p.z*radius*.32;
      const height = t*(1.12 + .52*p.lift - s.gravity*t);
      const x = .5 + radius*p.x;
      const next = streams[(index + 1) % streams.length]!;
      const root = .085 + t*.14;
      for (let k = 0; k < 8; k++) {
        const f = k/8, u = p.x + f*(next.x-p.x), v = p.z + f*(next.z-p.z);
        const brim = t*Math.max(0, 1.08 - 1.37*t) * (1 - .52*Math.sin(f*Math.PI));
        drop(.5 + root*u, .75 + v*root*.32, .024, 1.8, Math.PI/2, .46, .49);
        for (let j = 0; j < 10; j++) {
          const q = j/10;
          drop(.5 + (root + q*q*t*.057)*u, .75 + v*root*.32 - q*brim,
            .021, 1.5, u*.45, .25*(1-t), .35 + q*.15);
        }
      }
      for (let j = 0; j < 30; j++) {
        const q = j / 30;
        if (q > 1 - t*.65 || q*height < 0) break;
        const r = (.041 - .035*q) * (1 - .5*t);
        drop(.5 + p.x*(root + (radius-root)*q*q), .75 + p.z*(root+(radius-root)*q)*.32 - q*height,
          r, 1.5, p.x*.55, .38*(1-t), .37 + q*.19);
      }
      if (height > 0) {
        drop(x, base-height, .014 + p.size*.009, 1.27, p.x*.45, .97, .54);
        drop(x + .045*t*p.x, base-height*(1.11 + .13*p.speed), .008 + .003*p.lift, 1.35, p.x*.42, .86, .65);
      }
    }
    if (panels) lighting!.push(shrink(panels, cell));
    return pixels;
  });
}
