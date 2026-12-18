/** Rows are particles, columns are samples including both endpoints. RGB hold low bytes;
 * A holds the upper two bits of X, Y and Z, in that order from the low end. No colour conversion. */
export const FIELD_PATH_NAMES = ['debris', 'sparks', 'vortex', 'fountain'] as const;
export type FieldPathName = typeof FIELD_PATH_NAMES[number];
export interface FieldPath {
  readonly name: FieldPathName;
  readonly samples: number;
  readonly particles: number;
  readonly takes: number;
  readonly bytes: Uint8Array;
}
export type FieldPaths = Partial<Record<FieldPathName, FieldPath>>;

export function decodeFieldPath(name: FieldPathName, description: unknown, bytes: Uint8Array): FieldPath {
  const m = description as Partial<FieldPath> & { format?: string } | null;
  const valid = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 2048;
  if (!FIELD_PATH_NAMES.includes(name) || m?.format !== 'openvfx-path-rgb10-v1' || m.name !== name
    || !valid(m.samples) || m.samples < 2 || !valid(m.particles) || !valid(m.takes) || m.particles * m.takes > 2048
    || bytes.length !== m.samples * m.particles * m.takes * 4) throw new Error(`Invalid field path: ${name}`);
  return { name, samples: m.samples, particles: m.particles, takes: m.takes, bytes };
}

/** Request only the named pairs, once per name. Pass the result as VfxOptions.fieldPaths. */
export async function loadFieldPaths(names: readonly FieldPathName[], directory = 'paths'): Promise<FieldPaths> {
  const result: FieldPaths = {};
  for (const name of new Set(names)) {
    if (!FIELD_PATH_NAMES.includes(name)) throw new Error('Unknown field path');
    const base = `${directory.replace(/\/$/, '')}/${name}`;
    const [meta, data] = await Promise.all([fetch(`${base}.json`), fetch(`${base}.bin`)]);
    if (!meta.ok || !data.ok) throw new Error(`Cannot load field path: ${name}`);
    result[name] = decodeFieldPath(name, await meta.json(), new Uint8Array(await data.arrayBuffer()));
  }
  return result;
}
