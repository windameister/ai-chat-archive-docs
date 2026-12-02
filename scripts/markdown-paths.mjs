import { basename, dirname } from 'node:path';

export const isSample = srcPath => srcPath.startsWith('examples/') && basename(srcPath) !== 'README.md';

// Compute the URL path a source file maps to in the built site.
// Examples:
//   index.md                              -> /
//   docs/privacy.md                       -> /docs/privacy/
//   spec/zip-bundle-structure.md          -> /spec/zip-bundle-structure/
//   integrations/obsidian/README.md       -> /integrations/obsidian/
//   examples/README.md                    -> /examples/
export function urlPathFor(srcPath) {
  if (srcPath === 'index.md') return '/';
  if (basename(srcPath) === 'README.md') {
    const dir = dirname(srcPath);
    return dir === '.' ? '/' : '/' + dir + '/';
  }
  return '/' + srcPath.replace(/\.md$/, '/');
}
