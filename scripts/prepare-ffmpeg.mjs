#!/usr/bin/env node
// Copies the single-thread ffmpeg.wasm core from node_modules into public/ffmpeg/
// so the site never talks to a CDN. Cloudflare static assets are limited to
// 25 MiB per file and ffmpeg-core.wasm is ~31 MiB, so any file larger than
// PART_SIZE is split into numbered parts. A small manifest.json describes the
// files; the engine loader (src/engine/loader.ts) fetches the parts, verifies
// them and joins them into a Blob URL.
//
// File names carry a content hash, so they can be cached forever; only
// manifest.json must be revalidated.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PART_SIZE = 16 * 1024 * 1024; // < 20 MiB, comfortably below the 25 MiB limit
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'ffmpeg');
const corePkgPath = join(root, 'node_modules', '@ffmpeg', 'core', 'package.json');
const corePkg = JSON.parse(readFileSync(corePkgPath, 'utf8'));
const coreDist = join(dirname(corePkgPath), 'dist', 'esm');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const js = readFileSync(join(coreDist, 'ffmpeg-core.js'));
const wasm = readFileSync(join(coreDist, 'ffmpeg-core.wasm'));
const jsHash = sha256(js);
const wasmHash = sha256(wasm);
const tag = `${corePkg.version}-${wasmHash.slice(0, 10)}`;

const manifestPath = join(outDir, 'manifest.json');
if (existsSync(manifestPath)) {
  try {
    const old = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const allPresent = [old.core.path, ...old.wasm.parts.map((p) => p.path)].every((p) =>
      existsSync(join(outDir, p)),
    );
    if (old.tag === tag && old.core.sha256 === jsHash && allPresent) {
      console.log(`prepare-ffmpeg: up to date (@ffmpeg/core ${corePkg.version})`);
      process.exit(0);
    }
  } catch {
    /* rebuild */
  }
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const coreName = `ffmpeg-core.${jsHash.slice(0, 10)}.js`;
writeFileSync(join(outDir, coreName), js);

const parts = [];
for (let offset = 0, i = 0; offset < wasm.length; offset += PART_SIZE, i++) {
  const chunk = wasm.subarray(offset, Math.min(offset + PART_SIZE, wasm.length));
  const name = `ffmpeg-core.${wasmHash.slice(0, 10)}.wasm.${String(i).padStart(2, '0')}`;
  writeFileSync(join(outDir, name), chunk);
  parts.push({ path: name, size: chunk.length, sha256: sha256(chunk) });
}

const manifest = {
  tag,
  coreVersion: corePkg.version,
  core: { path: coreName, size: js.length, sha256: jsHash },
  wasm: { size: wasm.length, sha256: wasmHash, parts },
};
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

// Keep the license next to the binaries we redistribute.
for (const f of readdirSync(dirname(corePkgPath))) {
  if (/^(license|copying)/i.test(f)) writeFileSync(join(outDir, 'LICENSE-ffmpeg-core.txt'), readFileSync(join(dirname(corePkgPath), f)));
}

console.log(
  `prepare-ffmpeg: @ffmpeg/core ${corePkg.version} -> public/ffmpeg (${parts.length} wasm parts, ${(wasm.length / 1048576).toFixed(1)} MiB)`,
);
