// Empty in a checkout. The installer fills this module with just the installed definitions' role maps.
import type { EffectDef } from './types.ts';

export const roleData: Readonly<Record<string, EffectDef['roles']>> = {};
