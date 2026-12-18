import { loadFieldPaths } from '../../core/field-paths.ts';
import type { FieldPathName, FieldPaths } from '../../core/field-paths.ts';

export const fieldPaths: FieldPaths = {};
export async function loadPaths(names: FieldPathName[], url: string): Promise<void> {
  Object.assign(fieldPaths, await loadFieldPaths(names.filter(name => !fieldPaths[name]), url));
}
