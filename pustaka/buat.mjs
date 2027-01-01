// Membuat ulang isi folder pustaka/. Jalankan di folder lain yang sudah memasang paketnya:
//   npm i react@19 react-dom@19 sucrase typescript@5.9.3 axe-core @types/react@19 @types/react-dom@19 esbuild
//   node /jalur/ke/repo/pustaka/buat.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
const perlu = createRequire(process.cwd() + '/x.js'), esbuild = perlu('esbuild');
const keluar = import.meta.dirname, versi = (n) => JSON.parse(readFileSync(`node_modules/${n}/package.json`, 'utf8')).version;
const rakit = async (isi, lain = {}) => (await esbuild.build({ stdin: { contents: isi, resolveDir: process.cwd() }, bundle: true, minify: true, write: false, format: 'iife', platform: 'browser', legalComments: 'none', ...lain })).outputFiles[0].text;
const tulis = (n, isi) => { writeFileSync(join(keluar, n), isi); console.log(n, Math.round(Buffer.byteLength(isi) / 1024) + ' KB'); };

// React versi pengembangan, supaya peringatannya (key, hook) tetap muncul. Disimpan sebagai teks karena dijalankan di dalam bingkai halaman siswa.
const react = await rakit(`import * as R from 'react'; import * as D from 'react-dom'; import * as C from 'react-dom/client'; import * as J from 'react/jsx-runtime';
window.__paket = { react: R, 'react-dom': D, 'react-dom/client': C, 'react/jsx-runtime': J };`, { define: { 'process.env.NODE_ENV': '"development"' } });
tulis('react.js', `/*! react ${versi('react')}, react-dom ${versi('react-dom')}. MIT, (c) Meta Platforms, Inc. and affiliates. */\nglobalThis.SUMBER_REACT = ${JSON.stringify(react).replaceAll('</', '<\\/')};\n`);
tulis('sucrase.js', `/*! sucrase ${versi('sucrase')}. MIT, (c) Sucrase contributors. */\n${await rakit(`import { transform } from 'sucrase'; globalThis.Sucrase = { transform };`)}`);
tulis('axe.js', `/*! axe-core ${versi('axe-core')}. MPL-2.0, (c) Deque Systems, Inc. https://github.com/dequelabs/axe-core */\nglobalThis.SUMBER_AXE = ${JSON.stringify(readFileSync('node_modules/axe-core/axe.min.js', 'utf8')).replaceAll('</', '<\\/')};\n`);

const ts = (await esbuild.transform(readFileSync('node_modules/typescript/lib/typescript.js', 'utf8'), { minify: true, legalComments: 'none' })).code;
const dts = {}, polos = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/(?!\/).*$/gm, '').replace(/\n\s*\n+/g, '\n').replace(/^[ \t]+/gm, '');
const ambil = (n) => { const j = `lib.${n}.d.ts`; if (dts[j]) return; const t = readFileSync('node_modules/typescript/lib/' + j, 'utf8'); dts[j] = polos(t); for (const m of t.matchAll(/reference lib="([^"]+)"/g)) ambil(m[1]); };
ambil('es2023'); ambil('dom');
for (const p of ['react', 'react-dom']) for (const f of readdirSync(`node_modules/@types/${p}`)) if (/^(index|global|jsx-runtime|client)\.d\.ts$/.test(f)) dts[`/node_modules/@types/${p}/${f}`] = polos(readFileSync(`node_modules/@types/${p}/${f}`, 'utf8'));
const cs = dirname(perlu.resolve('csstype/package.json')); dts['/node_modules/csstype/index.d.ts'] = polos(readFileSync(cs + '/index.d.ts', 'utf8'));
tulis('typescript.js', `/*! typescript ${versi('typescript')}. Apache-2.0, (c) Microsoft Corporation. @types/react ${versi('@types/react')}, csstype ${versi('csstype')}: MIT. */\n${ts}\nglobalThis.PUSTAKA_TS = ${JSON.stringify(dts)};\n`);
