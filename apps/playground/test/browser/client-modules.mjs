import { extname } from 'node:path';

// Keep both client optimizations aligned with workspace source resolution.
const extensions = ['js', 'jsx', 'mjs', 'ts', 'tsx', 'mts'];
export const clientModuleGlob = `**/*.{${extensions.join(',')}}`;

export function isClientModule(id) {
  return !id.includes('?') && extensions.includes(extname(id).slice(1));
}
