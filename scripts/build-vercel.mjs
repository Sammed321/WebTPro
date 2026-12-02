import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const outDir = path.join(root, '.vercel', 'output');
const staticDir = path.join(outDir, 'static');
const funcDir = path.join(outDir, 'functions', 'api', 'index.func');

console.log('1. Building frontend with Vite...');
execSync('npm run build', { stdio: 'inherit' });

console.log('2. Preparing .vercel/output...');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(staticDir, { recursive: true });
fs.mkdirSync(funcDir, { recursive: true });

fs.cpSync(path.join(root, 'dist'), staticDir, { recursive: true });

console.log('3. Bundling Express API for Vercel Node 22 runtime...');
execSync(
  `npx esbuild api/index.js --bundle --platform=node --target=node22 --format=cjs --external:node:sqlite --outfile="${path.join(funcDir, 'index.cjs')}"`,
  { stdio: 'inherit' }
);

fs.writeFileSync(
  path.join(outDir, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '/api/(.*)', dest: '/api/index' },
        { handle: 'filesystem' },
        { src: '/(.*)', dest: '/index.html' },
      ],
    },
    null,
    2
  )
);

fs.writeFileSync(
  path.join(funcDir, '.vc-config.json'),
  JSON.stringify(
    {
      runtime: 'nodejs22.x',
      handler: 'index.cjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: true,
    },
    null,
    2
  )
);

fs.writeFileSync(path.join(funcDir, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2));

console.log('Prebuilt Vercel Output API v3 bundle ready at .vercel/output');
