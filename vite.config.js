import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const frontend = resolve(import.meta.dirname, 'frontend');
const catalogSource = resolve(frontend, 'nim/catalog.nim');
const generated = resolve(frontend, 'src/generated');

function compileNimCatalog() {
  return {
    name: 'atlas-nim-catalog',
    buildStart() {
      this.addWatchFile(catalogSource);
      mkdirSync(generated, { recursive: true });
      execFileSync('nim', ['js', '-d:release', '--hints:off',
        `--nimcache:${resolve(generated, 'cache')}`,
        `--out:${resolve(generated, 'catalog.mjs')}`, catalogSource], { stdio: 'inherit' });
    },
  };
}

export default defineConfig({
  root: frontend,
  base: './',
  plugins: [compileNimCatalog()],
  build: { outDir: resolve(import.meta.dirname, 'frontend/dist'), emptyOutDir: true },
});
