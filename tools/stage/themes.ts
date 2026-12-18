import { cinematic } from '../../themes/cinematic.ts';
import { THEMES } from '../../themes/index.ts';

// Explicit previews can opt in before a theme joins the gate, search and generated style sets.
export const previewThemes = [...THEMES, cinematic];
