import { at } from './curve.ts';
import type { ShapeItem, Standing, Styled } from './frame.ts';
import type { Layer, Run } from './layers.ts';
import type { Material } from './materials.ts';
import type { Curve, ShapeDef, ShapeSpec, Vec3 } from './types.ts';

/** The fallback owns the clock and the projected half extents. No independent second set of transforms. */
export interface VolumeSpec extends Omit<ShapeSpec, 'space' | 'sheet' | 'color'> {
  name: string;
  material: Material;
  color?: ShapeSpec['color'];
  fallback: ShapeDef;
  /** Half depth as a multiple of half width. */
  thickness?: Curve;
  density?: Curve;
  turbulence?: Curve;
  /** Vertical noise transport in box radii per local second. */
  flow?: Curve;
  /** Optional key for the host's lazy sequence loader. */
  sequence?: string;
}

export interface VolumeItem extends Styled, Standing {
  kind: 'volume';
  fallback: ShapeItem;
  /** Local unit box to world: three half axes, then the centre. */
  box: Float32Array;
  density: number;
  turbulence: number;
  flow: number;
  sequence?: string;
}

// Express the fallback's in-plane transform in a fixed upright basis. In a flat view keep its normal plane.
function upright(run: Run, v: Vec3, offset: boolean): Vec3 {
  const { right, up, groundX, groundN } = run.view;
  const x = v[0] - (offset ? run.ox : 0), y = v[1] - (offset ? run.oy : 0), z = v[2] - (offset ? run.oz : 0);
  const a = x * right[0] + y * right[1] + z * right[2];
  const b = x * up[0] + y * up[1] + z * up[2];
  return [a * groundX[0] + b * groundN[0], a * groundX[1] + b * groundN[1], a * groundX[2] + b * groundN[2]];
}

export function volumeLayer(spec: VolumeSpec, flat: Layer): Layer {
  const box = new Float32Array(16);
  return { particles: flat.particles, draw(run) {
    const f = run.frame, index = f.items.length;
    flat.draw(run);
    const shape = f.items[index];
    // Picture and mark overrides are already the requested replacement.
    if (shape?.kind !== 'shape') return;
    const u = shape.t[1];
    const density = Math.max(0, at(spec.density, u, 1));
    if (!density) { f.items.pop(); return; }
    shape.t[3] *= Math.min(1, density);
    const { groundN, groundY, normal } = run.view;
    const floor = groundN[0] !== normal[0] || groundN[1] !== normal[1] || groundN[2] !== normal[2];
    if (floor) {
      const p = upright(run, shape.pos, true);
      shape.pos[0] = run.ox + p[0]; shape.pos[1] = run.oy + p[1]; shape.pos[2] = run.oz + p[2];
    }
    // Unsupported styling stays on the fully styled fallback, including clip masks.
    if (!f.volumeSlots || f.clip || f.blend) return;
    if (shape.clip) delete shape.clip;
    if (f.art) shape.art = f.art; else delete shape.art;
    const depth = Math.hypot(...shape.u) * at(spec.thickness, u, 1);
    if (!(depth > 0)) return;
    box.set(floor ? upright(run, shape.u, false) : shape.u);
    box.set(floor ? upright(run, shape.v, false) : shape.v, 4);
    for (let i = 0; i < 3; i++) box[8 + i] = depth * (floor ? -groundY[i]! : normal[i]!);
    box.set(shape.pos, 12); box[15] = 1;
    f.volumeSlots--;
    f.items[index] = f.stamp<VolumeItem>({ kind: 'volume', fallback: shape, box, density,
      turbulence: at(spec.turbulence, u, 1), flow: at(spec.flow, u, 0.45) + run.look.lift, sequence: spec.sequence });
  } };
}
