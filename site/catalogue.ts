// The self-contained preview has every definition already. The web build replaces this module
// with the same catalogue metadata and a dynamic import for each small group of definitions.
export { EFFECTS } from '../effects/index.ts';
import type { EffectDef } from '../core/types.ts';
export async function fullEffect(def: EffectDef): Promise<EffectDef> { return def; }
