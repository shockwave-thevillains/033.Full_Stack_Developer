// Alat frontend di terminal: create-vite, vite, tsc, playwright, dan svgo.
// Pemeriksa TypeScript dan React-nya asli (folder pustaka/). Vite, Playwright, dan SVGO ditulis ulang seperlunya.
const Alat = (() => {
  const { baca, tulis, folder, hapus, petaFile, rapikan, versiDi, catat, lihat, ikuti } = Mesin;
  const TIPE = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', jsx: 'text/javascript; charset=utf-8', ts: 'text/javascript; charset=utf-8', tsx: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', json: 'application/json; charset=utf-8' };
  const tipe = (j) => TIPE[j.split('.').pop()] ?? 'text/plain; charset=utf-8', rel = (j, d) => j.slice(d.length + 1);
  const terpasang = (M, d) => ['react', 'react-dom'].filter((n) => versiDi(M, d, n));

  // ---------- npm create vite ----------
  const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M4 8h40L24 44z" fill="#7a5cff"/><path d="M26 4L16 25h8l-2 14 12-20h-8z" fill="#ffc83d"/></svg>\n';
  const JSON_RAPI = (o) => JSON.stringify(o, null, 2) + '\n';
  function kerangka(nama, ts) {
    const x = ts ? 'tsx' : 'jsx';
    return {
      '.gitignore': '# Logs\nlogs\n*.log\n\nnode_modules\ndist\ndist-ssr\n*.local\n',
      'README.md': `# React${ts ? ' + TypeScript' : ''} + Vite\n\nTemplate minimal untuk memakai React di Vite.\n`,
      'package.json': JSON_RAPI({ name: nama, private: true, version: '0.0.0', type: 'module', scripts: { dev: 'vite', build: ts ? 'tsc -b && vite build' : 'vite build', preview: 'vite preview' }, dependencies: { react: '^' + Mesin.KATALOG.react[0], 'react-dom': '^' + Mesin.KATALOG['react-dom'][0] }, devDependencies: Object.fromEntries(['@types/react', '@types/react-dom', '@vitejs/plugin-react', ...(ts ? ['typescript'] : []), 'vite'].map((n) => [n, (n === 'typescript' ? '~' : '^') + Mesin.KATALOG[n][0]])) }),
      'index.html': `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${nama}</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.${x}"></script>\n  </body>\n</html>\n`,
      [`vite.config.${ts ? 'ts' : 'js'}`]: "import react from '@vitejs/plugin-react'\nimport { defineConfig } from 'vite'\n\n// https://vite.dev/config/\nexport default defineConfig({\n  plugins: [react()],\n})\n",
      'public/favicon.svg': LOGO,
      [`src/main.${x}`]: `import { StrictMode } from 'react'\nimport { createRoot } from 'react-dom/client'\nimport './index.css'\nimport App from './App.${x}'\n\ncreateRoot(document.getElementById('root')${ts ? '!' : ''}).render(\n  <StrictMode>\n    <App />\n  </StrictMode>,\n)\n`,
      [`src/App.${x}`]: `import { useState } from 'react'\nimport viteLogo from './assets/vite.svg'\nimport './App.css'\n\nfunction App() {\n  const [count, setCount] = useState(0)\n\n  return (\n    <section id="center">\n      <img src={viteLogo} className="logo" alt="Vite logo" />\n      <h1>Get started</h1>\n      <p>\n        Edit <code>src/App.${x}</code> and save to test <code>HMR</code>\n      </p>\n      <button onClick={() => setCount((count) => count + 1)}>\n        Count is {count}\n      </button>\n    </section>\n  )\n}\n\nexport default App\n`,
      'src/App.css': '#center {\n  text-align: center;\n  padding: 48px 16px;\n}\n\n.logo {\n  width: 96px;\n}\n',
      'src/index.css': ':root {\n  font-family: system-ui, sans-serif;\n  color: #213547;\n  background: #ffffff;\n}\n\nbody {\n  margin: 0;\n}\n',
      'src/assets/vite.svg': LOGO,
      ...(ts ? {
        'tsconfig.json': '{\n  "files": [],\n  "references": [{ "path": "./tsconfig.app.json" }]\n}\n',
        'tsconfig.app.json': JSON_RAPI({ compilerOptions: { target: 'es2023', lib: ['ES2023', 'DOM'], module: 'esnext', types: ['vite/client'], skipLibCheck: true, strict: true, moduleResolution: 'bundler', allowImportingTsExtensions: true, verbatimModuleSyntax: true, moduleDetection: 'force', noEmit: true, jsx: 'react-jsx', noUnusedLocals: true, noUnusedParameters: true, erasableSyntaxOnly: true, noFallthroughCasesInSwitch: true }, include: ['src'] }),
      } : {}),
    };
  }
  function buat(x, a, salah) {
    const { t, M, cetak } = x, sisa = a.filter((y) => y !== '--'), i = sisa.indexOf('--template'), templat = i >= 0 ? sisa[i + 1] : null, nama = sisa.slice(1).find((y, k) => !y.startsWith('-') && k + 1 !== i + 1);
    if (!/^vite(@latest)?$/.test(sisa[0] ?? '')) return salah('Lab ini hanya mengenal: npm create vite@latest NAMA -- --template react');
    if (!nama || !templat) return salah('Vite asli akan bertanya di sini. Di lab, tulis lengkap: npm create vite@latest warung-react -- --template react');
    if (!['react', 'react-ts'].includes(templat)) return salah(`Lab ini hanya menyediakan template react dan react-ts, bukan ${templat}.`);
    const d = rapikan(nama, t.cwd); if (lihat(M, d) && Mesin.anak(M, d).length) return salah(`Target directory "${nama}" is not empty. Please choose another name.`);
    folder(M, d); for (const [n, isi] of Object.entries(kerangka(nama, templat === 'react-ts'))) tulis(M, `${d}/${n}`, isi);
    cetak('', `> npx`, `> create-vite ${nama} --template ${templat}`, '', '│', `◇  Scaffolding project in ${d}...`, '│', '└  Done. Now run:', '', `  cd ${nama}`, '  npm install', '  npm run dev', ''); return false;
  }

  // ---------- vite ----------
  const gz = async (s) => (await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()).byteLength;
  const kb = (n) => (n / 1000).toFixed(2), KB_REACT = [190000, 60000]; // ukuran React versi jadi, yang di lab disimpan terpisah
  async function vite(x, a, salah) {
    const { S, t, M, cetak, galat } = x, d = t.cwd, mode = a.find((y) => !y.startsWith('-')) ?? 'dev';
    if (!versiDi(M, d, 'vite')) return salah('sh: 1: vite: not found'), 127;
    if (mode === 'build') {
      if (baca(M, d + '/index.html') === null) return salah('Could not resolve entry module "index.html".');
      cetak(`vite v${versiDi(M, d, 'vite')} building client environment for production...`, 'transforming...'); const html = baca(M, d + '/index.html'), src = html.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)?.[1]; let b;
      try { b = await Halaman.bundel(src, (j) => baca(M, d + j) ?? baca(M, `${d}/public${j}`), { paket: terpasang(M, d), produksi: true }); } catch (e) { galat(`✗ Build failed`, `error during build:`, `${e.file ? `${e.file.slice(1)}:${e.baris}:${e.kolom || 1}: ` : ''}${e.message}`, ...(e.potongan ? [e.potongan] : [])); return true; }
      const id = (s) => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n.toString(36).padStart(8, 'x').slice(0, 8); }, css = b.gaya.join('\n'), js = b.kode, jJs = `assets/index-${id(js)}.js`, jCss = `assets/index-${id(css)}.css`;
      hapus(M, d + '/dist'); for (const [j, isi] of Object.entries(petaFile(M, d + '/public'))) tulis(M, d + '/dist' + j.slice(d.length + 7), isi);
      const jadi = html.replace(/\s*<script[^>]*type="module"[^>]*src="[^"]+"[^>]*><\/script>/, '').replace('</head>', `  <script type="module" crossorigin src="/${jJs}"></script>\n  </head>`); tulis(M, d + '/dist/index.html', jadi); tulis(M, `${d}/dist/${jJs}`, js); if (css) tulis(M, `${d}/dist/${jCss}`, css);
      const r = [['dist/index.html', jadi.length, await gz(jadi)], ...(css ? [['dist/' + jCss, css.length, await gz(css)]] : []), ['dist/' + jJs, js.length + (b.react ? KB_REACT[0] : 0), await gz(js) + (b.react ? KB_REACT[1] : 0)]], l = Math.max(...r.map((y) => y[0].length));
      cetak(`✓ ${b.jumlah} modules transformed.`, 'rendering chunks...', 'computing gzip size...', ...r.map(([n, u, g]) => `${n.padEnd(l)}  ${kb(u).padStart(7)} kB │ gzip: ${kb(g).padStart(6)} kB`), '', '✓ built in 143ms'); if (!t.M) catat(S, 'vite:build'); return false;
    }
    if (!['dev', 'serve', 'preview'].includes(mode)) return salah('Lab ini mengenal: vite, vite build, vite preview.');
    const tinjau = mode === 'preview'; if (tinjau && baca(M, d + '/dist/index.html') === null) return salah('The directory "dist" does not exist. Did you build your project?');
    let port = tinjau ? 4173 : 5173; while (Mesin.hidup.has(`${M.nama}:${port}`)) { cetak(`Port ${port} is in use, trying another one...`); port++; }
    let beres; const akar = tinjau ? d + '/dist' : d, P = { M, dir: d, cwd: d, jalur: d + '/node_modules/vite/bin/vite.js', port, vite: !tinjau, akhir: new Promise((ya) => { beres = ya; }) };
    const isi = (j) => baca(M, akar + j) ?? (tinjau ? null : baca(M, `${akar}/public${j}`));
    if (!tinjau) P.bundel = async (src) => { try { const h = await Halaman.bundel(src.split('?')[0], isi, { paket: terpasang(M, d) }); P.galat = null; return h; } catch (e) { if (e instanceof Halaman.GalatRakit && P.galat !== e.message + e.baris) { P.galat = e.message + e.baris; galat(`[vite] Internal server error: ${e.message}`, `  Plugin: vite:react`, `  File: ${d}${e.file ?? ''}:${e.baris}:${e.kolom || 1}`, e.potongan); Mesin.kabari(); } throw e; } };
    P.proses = { mendengar: Promise.resolve(true), henti: () => beres(130), permintaan: async (r) => {
      const j = decodeURIComponent(r.url.split('?')[0]), ada = j === '/' ? null : isi(j);
      if (ada !== null) { let b = ada; if (!tinjau && /\.[jt]sx?$/.test(j) && !j.startsWith('/public')) { try { await Halaman.pustaka('sucrase'); b = Sucrase.transform(ada, { transforms: [...(j.endsWith('.ts') ? [] : ['jsx']), ...(/\.tsx?$/.test(j) ? ['typescript'] : [])], jsxRuntime: 'automatic', production: true }).code; } catch { return { status: 500, kepala: { 'content-type': 'text/plain' }, isi: 'Internal Server Error' }; } } return { status: 200, kepala: { 'content-type': tipe(j) }, isi: b }; }
      const h = isi('/index.html'); if (h !== null && (j === '/' || /html/.test(r.kepala?.accept ?? ''))) return { status: 200, kepala: { 'content-type': TIPE.html }, isi: h }; return { status: 404, kepala: { 'content-type': 'text/plain' }, isi: '' };
    } };
    cetak('', ...(tinjau ? [] : [`  VITE v${versiDi(M, d, 'vite')}  ready in 221 ms`, '']), `  ➜  Local:   http://localhost:${port}/`, '  ➜  Network: use --host to expose', ...(tinjau ? [] : ['  ➜  press h + enter to show help']));
    return Mesin.prosesPanjang(x, P, ['@vite', mode]);
  }

  // ---------- TypeScript ----------
  const TIPE_VITE = "interface ImportMetaEnv { readonly MODE: string; readonly BASE_URL: string; readonly DEV: boolean; readonly PROD: boolean; readonly [k: string]: any }\ninterface ImportMeta { readonly env: ImportMetaEnv }\ndeclare module '*.svg' { const src: string; export default src }\ndeclare module '*.png' { const src: string; export default src }\ndeclare module '*.css' {}\n";
  const uraian = new Map(); let programLama = null;
  // → [{ jalur, baris, kolom, kode, pesan, teks }] memakai pemeriksa TypeScript yang asli
  async function periksaTs(M, d) {
    await Halaman.pustaka('typescript'); const konf = [d + '/tsconfig.app.json', d + '/tsconfig.json'].find((j) => baca(M, j) !== null); if (!konf) return [];
    const PK = '/node_modules/', pkt = (j) => { const k = j.startsWith(d + PK) ? j.slice(d.length) : null; if (!k) return null; if (k === '/node_modules/vite/client.d.ts') return versiDi(M, d, 'vite') ? TIPE_VITE : null; const n = k.match(/^\/node_modules\/(@[^/]+\/[^/]+|[^/]+)/)[1]; return (n === 'csstype' ? versiDi(M, d, '@types/react') : versiDi(M, d, n)) ? PUSTAKA_TS[k] ?? null : null; };
    const isi = (j) => (j.startsWith('/lib/') ? PUSTAKA_TS[j.slice(5)] ?? null : pkt(j) ?? baca(M, j)), semua = [...Object.keys(petaFile(M, d)), ...Object.keys(PUSTAKA_TS).filter((k) => k[0] === '/').map((k) => d + k)];
    const sis = { fileExists: (j) => isi(j) !== null, readFile: (j) => isi(j) ?? undefined, useCaseSensitiveFileNames: true, readDirectory: (akar, eks, _ex, inc) => semua.filter((j) => j.startsWith(akar + '/') && !j.includes('/node_modules/') && eks.some((e) => j.endsWith(e)) && (inc ?? []).some((i) => j.startsWith(`${akar}/${i.replace(/\/?\*.*$/, '')}`))) };
    const baku = ts.readConfigFile(konf, sis.readFile); if (baku.error) return [ubah(baku.error)]; const C = ts.parseJsonConfigFileContent(baku.config, sis, d, undefined, konf);
    const host = { getSourceFile: (j, v) => { const s = isi(j); if (s === null) return undefined; const u = uraian.get(j); if (u?.s === s) return u.f; const f = ts.createSourceFile(j, s, v, true); uraian.set(j, { s, f }); return f; }, getDefaultLibFileName: () => '/lib/lib.es2023.d.ts', getDefaultLibLocation: () => '/lib', writeFile() {}, getCurrentDirectory: () => d, getCanonicalFileName: (j) => j, useCaseSensitiveFileNames: () => true, getNewLine: () => '\n', fileExists: sis.fileExists, readFile: sis.readFile, directoryExists: (j) => { const k = j.replace(/\/$/, ''); return semua.some((x) => x.startsWith(k + '/')) || !!ikuti(M, k); }, getDirectories: (j) => [...new Set(semua.filter((k) => k.startsWith(j + '/')).map((k) => k.slice(j.length + 1).split('/')).filter((k) => k.length > 1).map((k) => k[0]))] };
    const pr = programLama = ts.createProgram({ rootNames: C.fileNames, options: C.options, host, oldProgram: programLama ?? undefined });
    function ubah(g) { const p = g.file ? g.file.getLineAndCharacterOfPosition(g.start) : { line: 0, character: 0 }, pesan = ts.flattenDiagnosticMessageText(g.messageText, '\n'); return { jalur: g.file?.fileName ?? konf, baris: p.line + 1, kolom: p.character + 1, kode: g.code, pesan, teks: ts.formatDiagnosticsWithColorAndContext([g], { getCurrentDirectory: () => d, getCanonicalFileName: (j) => j, getNewLine: () => '\n' }).replace(/\u001b\[[\d;]*m/g, '').trimEnd() }; }
    return [...C.errors, ...ts.getPreEmitDiagnostics(pr)].map(ubah);
  }
  async function tsc(x, a, salah) {
    const { S, t, M, cetak, galat } = x; if (!versiDi(M, t.cwd, 'typescript')) return salah('sh: 1: tsc: not found'), 127; if (a.includes('--version') || a.includes('-v')) { cetak('Version ' + versiDi(M, t.cwd, 'typescript')); return false; }
    let h; try { h = await periksaTs(M, t.cwd); } catch (e) { return salah(e.message); } if (!t.M) catat(S, 'tsc:' + h.length); if (!h.length) return false; for (const g of h) galat(...g.teks.split('\n'), ''); const f = [...new Set(h.map((g) => g.jalur))];
    galat('', h.length === 1 ? `Found 1 error in ${rel(h[0].jalur, t.cwd)}:${h[0].baris}` : f.length === 1 ? `Found ${h.length} errors in the same file, starting at: ${rel(f[0], t.cwd)}:${h[0].baris}` : `Found ${h.length} errors in ${f.length} files.`, ''); return 2;
  }

  // ---------- svgo ----------
  const ramping = (s) => s.replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[^>]*>|<!--[\s\S]*?-->/g, '').replace(/<(metadata|title|desc|sodipodi:namedview|inkscape:[\w-]+)\b[^>]*(?:\/>|>[\s\S]*?<\/\1>)/g, '').replace(/\s(?:xmlns:)?(?:inkscape|sodipodi|sketch|dc|cc|rdf)(?::[\w-]+)?="[^"]*"/g, '').replace(/-?\d+\.\d+/g, (n) => String(+(+n).toFixed(2))).replace(/<(defs|g)\b[^>]*(?:\/>|>\s*<\/\1>)/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').replace(/\s*\/>/g, '/>').trim();
  function svgo(x, a, salah) {
    const { S, t, M, cetak } = x, minta = a.filter((y) => !y.startsWith('-')); if (!minta.length) return salah('Tulis nama folder atau filenya, misalnya: npx svgo gambar'); const file = []; let dir = null;
    for (const n of minta) { const j = rapikan(n, t.cwd); if (baca(M, j) !== null) file.push(j); else if (ikuti(M, j)?.t === 'd') { dir = n; file.push(...Object.keys(petaFile(M, j)).filter((k) => k.endsWith('.svg') && !k.slice(j.length + 1).includes('/'))); } else return salah(`Error: no such file or directory '${n}'`); }
    if (dir) cetak(`Processing directory '${dir}':`, ''); for (const j of file) { const s = baca(M, j), r = ramping(s); tulis(M, j, r); const n = (v) => (v / 1024).toFixed(3); cetak('', `${Mesin.ujung(j)}:`, 'Done in 3 ms!', `${n(s.length)} KiB - ${((1 - r.length / s.length) * 100).toFixed(1)}% = ${n(r.length)} KiB`); } if (!t.M) catat(S, 'svgo:' + file.length); return false;
  }

  // ---------- playwright ----------
  async function playwright(x, a, salah) {
    const { S, t, M, cetak } = x, d = t.cwd; if (!versiDi(M, d, '@playwright/test')) return salah('Error: Cannot find module \'@playwright/test\'', 'Pasang dulu: npm install -D @playwright/test');
    if (a[0] === 'install') { catat(S, 'pw:pasang'); M.berkas['/home/siswa/.cache'] ??= { t: 'd' }; tulis(M, '/home/siswa/.cache/ms-playwright/chromium', ''); cetak('Downloading Chrome Headless Shell from https://cdn.playwright.dev', '|■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■| 100% of 104.3 MiB', 'Chrome Headless Shell downloaded to /home/siswa/.cache/ms-playwright'); return false; }
    if (a[0] !== 'test') return salah('Lab ini mengenal: npx playwright install, npx playwright test');
    const k = baca(M, d + '/playwright.config.js') ?? baca(M, d + '/playwright.config.ts') ?? '', dir = rapikan(k.match(/testDir:\s*['"]([^'"]+)/)?.[1] ?? '.', d), dasar = k.match(/baseURL:\s*['"]([^'"]+)/)?.[1] ?? null, pilih = a.slice(1).filter((y) => !y.startsWith('-'));
    const file = Object.keys(petaFile(M, dir)).filter((j) => /\.(spec|test)\.[cm]?js$/.test(j) && !j.includes('/node_modules/') && (!pilih.length || pilih.some((p) => j.includes(p)))).sort(); if (!file.length) return salah('Error: No tests found');
    if (baca(M, '/home/siswa/.cache/ms-playwright/chromium') === null) return salah("Error: browserType.launch: Executable doesn't exist at /home/siswa/.cache/ms-playwright/chromium", 'Looks like Playwright was just installed or updated.', 'Please run the following command to download new browsers:', '', '    npx playwright install');
    const semua = [], mulai = performance.now();
    for (const jalur of file) {
      let h = null, H = null; const log = [];
      const halaman = async (m) => { try { if (m.a === 'baru') { H?.tutup(); H = Halaman.penguji(S, { lebar: 1280, tinggi: 720 }); return {}; } if (m.a === 'goto') { let u = m.v; try { u = new URL(m.v, dasar ?? undefined).href; } catch { return { galat: `page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL` }; } const r = await Mesin.mintaIkuti(S, u, { asal: 'uji' }); if (r.gagal) return { galat: `page.goto: net::${r.gagal} at ${u}` }; await H.buka(u); return {}; } if (m.a === 'muatUlang') { await H.muatUlang(); return {}; } if (m.a === 'url') return { hasil: H.url }; if (m.a === 'layar') { await H.lebar(m.v.width, m.v.height); return {}; } const r = await H.mentah(m.a, m.c ?? null, m.v); if (['klik', 'tekan'].includes(m.a)) await H.tidur(30); return { hasil: r }; } catch (e) { return { galat: e.message }; } };
      const P = Mesin.jalankanNode(S, { M, cwd: d, jalur, env: { NODE_ENV: 'test' }, argv: [], mode: 'uji', cetak: (s) => log.push(s), uji: (m) => { h = m; }, halaman }); const kode = await Mesin.sambilJalan(t, P); H?.tutup(); if (kode === 130) return 130;
      if (!h) { cetak(...log); return true; } if (log.length) cetak(...log); semua.push(...h.hasil.map((y) => ({ ...y, file: jalur })));
    }
    const n = semua.length, ms = (v) => (v < 1000 ? `${Math.round(v)}ms` : `${(v / 1000).toFixed(1)}s`), nama = (y) => `${rel(y.file, d)}:${y.di?.[0] ?? 1}:${y.di?.[1] ?? 1} › ${y.nama}`, garis = (s) => `${s} ${'─'.repeat(Math.max(3, 96 - s.length))}`;
    cetak('', `Running ${n} test${n > 1 ? 's' : ''} using 1 worker`, '', ...semua.map((y, i) => `  ${y.lewat ? '-' : y.galat ? '✘' : '✓'}  ${i + 1} ${nama(y)}${y.lewat ? '' : ` (${ms(y.ms)})`}`), ''); const g = semua.filter((y) => y.galat), lulus = semua.filter((y) => !y.galat && !y.lewat).length;
    g.forEach((y, i) => { const s = baca(M, y.file).split('\n'), [b, c] = y.pw?.di ?? []; cetak('', garis(`  ${i + 1}) ${nama(y)}`), '', ...`Error: ${y.pw?.pesan ?? y.galat}`.split('\n').map((z) => '    ' + z)); if (b) cetak('', ...s.slice(Math.max(0, b - 3), b + 2).flatMap((z, k2) => { const no = Math.max(0, b - 3) + k2 + 1; return [`    ${no === b ? '>' : ' '} ${String(no).padStart(2)} | ${z}`, ...(no === b ? [`         | ${' '.repeat(c - 1)}^`] : [])]; }), `        at ${y.file}:${b}:${c}`); });
    cetak('', ...(g.length ? [`  ${g.length} failed`, ...g.map((y) => '    ' + nama(y))] : []), `  ${lulus} passed (${ms(performance.now() - mulai)})`); if (!t.M) catat(S, `pw:${lulus}:${g.length}`); return g.length > 0;
  }

  // ---------- Audit: aksesibilitas (axe-core asli) dan kecepatan ----------
  async function audit(S, url, lebar = 1024) {
    const T = Halaman.penguji(S, { lebar }); try {
      await T.buka(url); const a = await T.axe(), img = await T.semua('img'), c = [], dok = await T.dok(), asal = new URL(url), html = new DOMParser().parseFromString(T.html, 'text/html'), ukur = async (s) => { const h = await Mesin.mintaIkuti(S, new URL(s, asal).href, { asal: 'uji' }); return h.gagal || h.status >= 400 ? 0 : new Blob([h.isi]).size; };
      if (!dok.viewport) c.push(['Tidak ada meta viewport', 'Ponsel akan menampilkan halaman selebar 980 piksel lalu mengecilkannya. Tambahkan <meta name="viewport"> di head.']);
      for (const s of html.querySelectorAll('head script[src]:not([defer]):not([async]):not([type=module])')) c.push([`${s.getAttribute('src')} menahan tampilan`, 'Browser berhenti membaca halaman sampai skrip ini selesai. Tambahkan defer.']);
      let berat = 0; for (const i of img) { const s = i.atr.src ?? ''; if (!i.atr.width || !i.atr.height) c.push([`${s} tanpa width dan height`, 'Isi halaman akan melompat saat gambarnya selesai dimuat.']); const b = /^(data|https?):/.test(s) ? 0 : await ukur(s); berat += b; if (b > 20000) c.push([`${s} berukuran ${Math.round(b / 1000)} KB`, 'Terlalu besar untuk gambar sesederhana ini. Rampingkan dengan SVGO.']); if (i.y > 1400 && i.atr.loading !== 'lazy') c.push([`${s} jauh di bawah layar`, 'Tambahkan loading="lazy" supaya dimuat saat dibutuhkan.']); }
      return { akses: a, cepat: c, berat };
    } finally { T.tutup(); }
  }
  Object.assign(Mesin.alat, { vite, tsc, playwright, svgo, 'create-vite': buat });
  return { audit, periksaTs, kerangka, ramping };
})();
