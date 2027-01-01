// Node.js tiruan. Kode siswa benar-benar dijalankan oleh browser, di dalam iframe terisolasi
// (sandbox tanpa akses ke halaman ini). Express, mysql2, helmet, dan kawan-kawan ditulis ulang
// seperlunya di lingkungan(); database dan jaringan tetap lewat lab-mesin.js.
const NodeTiruan = (() => {
  // ====== Semua di dalam fungsi ini berjalan di dalam iframe ======
  function lingkungan() {
    const induk = window.parent, dok = document;
    const kirim = (m) => induk.postMessage({ node: 1, ...m }, '*');
    let P = null, no = 0;
    const tunggu = new Map();
    const panggil = (j, m) => new Promise((a, b) => { tunggu.set(++no, [a, b]); kirim({ j, n: no, ...m }); });
    const setT = window.setTimeout.bind(window), setI = window.setInterval.bind(window), hapusT = window.clearTimeout.bind(window);
    const pewaktu = new Set(); let mendengar = false, tamat = false, utamaSelesai = false, menunggu = 0;
    const cekTamat = () => setT(() => { if (utamaSelesai && !mendengar && !pewaktu.size && !tunggu.size && !menunggu && !tamat && P.mode !== 'uji') keluar(0); }, 0);
    const setTimeoutN = (f, ms, ...a) => { const t = setT(() => { pewaktu.delete(t); try { f(...a); } catch (e) { jatuh(e); } cekTamat(); }, ms); pewaktu.add(t); return t; };
    const setIntervalN = (f, ms, ...a) => { const t = setI(() => { try { f(...a); } catch (e) { jatuh(e); } }, ms); pewaktu.add(t); return t; };
    const clearN = (t) => { hapusT(t); pewaktu.delete(t); cekTamat(); };

    // ---------- Jalur ----------
    const rapikan = (j, cwd) => { const h = []; for (const b of (j.startsWith('/') ? j : cwd + '/' + j).split('/')) { if (b === '..') h.pop(); else if (b && b !== '.') h.push(b); } return '/' + h.join('/'); };
    const dir = (j) => j.replace(/\/[^/]*$/, '') || '/';

    // ---------- console.log ----------
    const jejakRapi = (e) => { const s = String(e.stack ?? ''); const baris = s.split('\n').filter((b) => /^\s+at /.test(b) && /file:\/\//.test(b)).slice(0, 6); return `${e.name}${e.code && e.code.startsWith?.('ERR_') ? ` [${e.code}]` : ''}: ${e.message}${baris.length ? '\n' + baris.join('\n') : ''}`; };
    function lukis(v, d = 0, lihat = new Set()) {
      if (typeof v === 'string') return d ? `'${v.replaceAll("'", "\\'").replaceAll('\n', '\\n')}'` : v;
      if (typeof v === 'function') return `[${/^class/.test(Function.prototype.toString.call(v)) ? 'class' : 'Function'}${v.name ? ': ' + v.name : ' (anonymous)'}]`;
      if (typeof v !== 'object' || v === null) return typeof v === 'bigint' ? v + 'n' : Object.is(v, -0) ? '-0' : String(v);
      if (v instanceof Error) {
        const lain = Object.entries(v).filter(([k]) => !['status', 'statusCode', 'expose', 'type'].includes(k) || v.type);
        return jejakRapi(v) + (lain.length ? ` {\n${lain.map(([k, x]) => `  ${k}: ${lukis(x, 1)}`).join(',\n')}\n}` : '');
      }
      if (v instanceof Date) return v.toISOString();
      if (v instanceof RegExp) return String(v);
      if (lihat.has(v)) return '[Circular *1]';
      if (d > 2) return Array.isArray(v) ? '[Array]' : '[Object]';
      const l2 = new Set(lihat).add(v); let isi, [a, b] = ['{', '}'], awal = '';
      if (Array.isArray(v)) { [a, b] = ['[', ']']; isi = v.slice(0, 100).map((x) => lukis(x, d + 1, l2)); if (v.length > 100) isi.push(`... ${v.length - 100} more items`); } else if (v instanceof Map) { awal = `Map(${v.size}) `; isi = [...v].map(([k, x]) => `${lukis(k, d + 1, l2)} => ${lukis(x, d + 1, l2)}`); } else if (v instanceof Set) { awal = `Set(${v.size}) `; isi = [...v].map((x) => lukis(x, d + 1, l2)); } else { const n = v.constructor?.name; if (Object.getPrototypeOf(v) === null) awal = '[Object: null prototype] '; else if (n && n !== 'Object') awal = n + ' '; isi = Object.entries(v).map(([k, x]) => `${/^[\w$]+$/.test(k) ? k : `'${k}'`}: ${lukis(x, d + 1, l2)}`); }
      if (!isi.length) return awal + a + b;
      const satu = `${awal}${a} ${isi.join(', ')} ${b}`;
      return satu.length <= 74 && !satu.includes('\n') ? satu : `${awal}${a}\n${isi.map((x) => '  ' + x.replaceAll('\n', '\n  ')).join(',\n')}\n${b}`;
    }
    const susun = (a) => { if (typeof a[0] === 'string' && /%[sdoOj]/.test(a[0])) { let i = 1; const t = a[0].replace(/%[sdoOj]/g, (m) => (i < a.length ? (m === '%j' ? JSON.stringify(a[i++]) : lukis(a[i++], m === '%s' ? 0 : 1)) : m)); return [t, ...a.slice(i).map((x) => lukis(x))].join(' '); } return a.map((x) => lukis(x)).join(' '); };
    const cetak = (...a) => kirim({ j: 'log', t: susun(a) });
    const cetakGalat = (...a) => kirim({ j: 'log', t: susun(a), galat: true });
    function tabel(d) {
      const br = Object.entries(d ?? {}); if (!br.length) return cetak(d);
      const kol = [...new Set(br.flatMap(([, r]) => (typeof r === 'object' && r ? Object.keys(r) : ['Values'])))];
      const isi = [['(index)', ...kol], ...br.map(([k, r]) => [k, ...kol.map((c) => (typeof r === 'object' && r ? (c in r ? lukis(r[c], 1) : '') : lukis(r, 1)))])];
      const l = isi[0].map((_, i) => Math.max(...isi.map((r) => String(r[i]).length)) + 2);
      const g = (x, y, z) => x + l.map((n) => '─'.repeat(n)).join(y) + z;
      return cetak([g('┌', '┬', '┐'), '│' + isi[0].map((c, i) => ' ' + c.padEnd(l[i] - 1)).join('│') + '│', g('├', '┼', '┤'), ...isi.slice(1).map((r) => '│' + r.map((c, i) => ' ' + String(c).padEnd(l[i] - 1)).join('│') + '│'), g('└', '┴', '┘')].join('\n'));
    }
    const consoleN = { log: cetak, info: cetak, debug: cetak, warn: cetakGalat, error: cetakGalat, table: tabel, trace: cetakGalat, time() {}, timeEnd() {}, group: cetak, groupEnd() {} };

    class Berhenti extends Error {}
    function keluar(kode) { if (tamat) return; tamat = true; kirim({ j: 'selesai', kode }); }
    function jatuh(e) {
      if (e instanceof Berhenti || tamat) return;
      const m = e instanceof Error && String(e.stack).match(/(file:\/\/[^\s)]+?):(\d+):\d+/);
      kirim({ j: 'log', galat: true, t: `${m ? `${m[1]}:${m[2]}\n${(P.berkas[decodeURI(m[1]).slice(7)] ?? '').split('\n')[m[2] - 1]?.trim() ?? ''}\n\n` : ''}${e instanceof Error ? lukis(e) : 'Uncaught ' + lukis(e, 1)}\n\nNode.js v22.24.0` });
      keluar(1);
    }
    window.addEventListener('unhandledrejection', (e) => { e.preventDefault(); jatuh(e.reason); });

    // ---------- Pemuat modul ----------
    const kutipN = (n) => n.trim().replace(/\s+as\s+/, ': ');
    function ubah(src) {
      const impor = [], nama = []; const jagaBaris = (m, ganti) => ganti + '\n'.repeat(m.split('\n').length - 1);
      let k = src.replace(/^[ \t]*import\s+(?:([\w$]+)\s*(,)?\s*)?(?:\{([^}]*)\}\s*|\*\s+as\s+([\w$]+)\s*)?(from\s*)?(['"])([^'"\n]+)\6[ \t]*;?/gm, (m, d, _k, n, s, dari, _q, spek) => {
        if ((d || n !== undefined || s) && !dari) return m;
        impor.push(spek); const q = JSON.stringify(spek); const isi = (n ?? '').split(',').map((x) => x.trim()).filter(Boolean);
        return jagaBaris(m, [d && `const ${d} = __im(${q}, ['default']).default;`, isi.length && `const { ${isi.map(kutipN).join(', ')} } = __im(${q}, ${JSON.stringify(isi.map((x) => x.split(/\s+as\s+/)[0]))});`, s && `const ${s} = __im(${q});`, !d && !isi.length && !s && `__im(${q});`].filter(Boolean).join(' '));
      });
      for (const m of src.matchAll(/\brequire\(\s*(['"])([^'"]+)\1\s*\)/g)) impor.push(m[2]);
      k = k.replace(/^([ \t]*)export\s+default\s+/gm, '$1__ex.default = ')
        .replace(/^([ \t]*)export\s+((?:async\s+)?function\s*\*?|class|const|let|var)\s+([\w$]+)/gm, (m, s, j, n) => { nama.push(n); return `${s}${j} ${n}`; })
        .replace(/^([ \t]*)export\s*\{([^}]*)\}\s*;?/gm, (m, s, isi) => { isi.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => { const [a, b] = x.split(/\s+as\s+/); nama.push(b ? `${b}: ${a}` : a); }); return jagaBaris(m, s); })
        .replace(/\bimport\.meta\b/g, '__meta').replace(/\bimport\s*\(/g, '__dinamis(');
      return { kode: k, impor, nama };
    }
    const definisi = {}; window.__def = (j, f) => { definisi[j] = f; };
    function susunSkrip(jalur, src) {
      const u = ubah(src);
      let galat = null;
      const tangkap = (e) => { galat = e; e.preventDefault(); e.stopImmediatePropagation(); };
      window.addEventListener('error', tangkap, true);
      const s = dok.createElement('script');
      s.textContent = `__def(${JSON.stringify(jalur)}, async function (__im, __ex, __meta, __dinamis, require, module, exports, __dirname, __filename, process, console, setTimeout, setInterval, clearTimeout, clearInterval, fetch, Buffer, window, document, self, parent, top, localStorage, location, alert, postMessage) { 'use strict'; ${u.kode.replaceAll('</script', '<\\/script')}\n;Object.assign(__ex, { ${u.nama.join(', ')} }); });\n//# sourceURL=file://${encodeURI(jalur)}`;
      delete definisi[jalur];
      dok.head.append(s); s.remove();
      window.removeEventListener('error', tangkap, true);
      if (galat || !definisi[jalur]) return { galat: { baris: galat?.lineno ?? 1, pesan: (galat?.message ?? 'SyntaxError').replace(/^Uncaught /, '').replace(/Failed to execute '\w+' on '\w+': /, '') } };
      return { f: definisi[jalur], impor: u.impor };
    }
    const modul = new Map();
    function galatModul(pesan, kode) { const e = new Error(pesan); e.code = kode; e.stack = ''; return e; }
    function cari(spek, dariJalur) {
      if (spek.startsWith('.') || spek.startsWith('/')) {
        const j = rapikan(spek, dir(dariJalur));
        for (const k of [j, ...(/\.\w+$/.test(j) ? [] : P.cjs ? [j + '.js', j + '/index.js'] : [])]) if (k in P.berkas) return { jalur: k };
        throw galatModul(`Cannot find module '${j}' imported from ${dariJalur}`, 'ERR_MODULE_NOT_FOUND');
      }
      const inti = spek.replace(/^node:/, '');
      if (INTI[inti]) return { ada: INTI[inti] };
      const paket = spek.startsWith('@') ? spek.split('/').slice(0, 2).join('/') : spek.split('/')[0];
      if (!P.paket.includes(paket) || !PAKET[spek]) throw galatModul(`Cannot find package '${paket}' imported from ${dariJalur}`, 'ERR_MODULE_NOT_FOUND');
      return { ada: PAKET[spek] };
    }
    const simpananPaket = new Map();
    const bungkus = (buatP) => { if (!simpananPaket.has(buatP)) simpananPaket.set(buatP, buatP()); return simpananPaket.get(buatP); };
    async function muat(jalur) {
      if (modul.has(jalur)) return modul.get(jalur).ex;
      const catatan = { ex: {}, mod: { exports: {} } }; modul.set(jalur, catatan);
      const src = P.berkas[jalur];
      if (jalur.endsWith('.json')) { catatan.ex.default = catatan.mod.exports = JSON.parse(src); return catatan.ex; }
      const h = susunSkrip(jalur, src);
      if (h.galat) { kirim({ j: 'log', galat: true, t: `file://${jalur}:${h.galat.baris}\n${src.split('\n')[h.galat.baris - 1] ?? ''}\n\n${h.galat.pesan}\n\nNode.js v22.24.0` }); keluar(1); throw new Berhenti(); }
      for (const s of h.impor) { const c = cari(s, jalur); if (c.jalur) await muat(c.jalur); }
      const im = (spek, minta) => {
        const c = cari(spek, jalur); let x;
        if (c.ada) x = bungkus(c.ada); else { const m = modul.get(c.jalur); x = Object.keys(m.ex).length ? m.ex : { default: m.mod.exports, ...m.mod.exports }; }
        for (const n of minta ?? []) if (!(n in x)) { const e = new SyntaxError(`The requested module '${spek}' does not provide an export named '${n}'`); e.stack = ''; throw e; }
        return x;
      };
      const req = (spek) => { const c = cari(spek, jalur); if (c.ada) { const x = bungkus(c.ada); return x.default ?? x; } const m = modul.get(c.jalur); return 'default' in m.ex ? m.ex.default : Object.keys(m.ex).length ? m.ex : m.mod.exports; };
      await h.f(im, catatan.ex, { url: 'file://' + jalur, filename: jalur, dirname: dir(jalur) }, async (s) => { const c = cari(s, jalur); return c.ada ? bungkus(c.ada) : muat(c.jalur); }, req, catatan.mod, catatan.mod.exports, dir(jalur), jalur, prosesN, consoleN, setTimeoutN, setIntervalN, clearN, clearN, fetchN, BufferN);
      return catatan.ex;
    }

    // ---------- Global Node ----------
    const pendengar = {};
    const prosesN = { get env() { return P.env; }, get argv() { return ['/usr/bin/node', P.jalur, ...P.argv]; }, cwd: () => P.cwd, exit: (k = 0) => { keluar(k); throw new Berhenti(); }, on: (n, f) => { (pendengar[n] ??= []).push(f); return prosesN; }, version: 'v22.24.0', versions: { node: '22.24.0' }, platform: 'linux', pid: 4021, uptime: () => performance.now() / 1000, memoryUsage: () => ({ rss: 61e6, heapUsed: 12e6 }), stdout: { write: (t) => cetak(String(t).replace(/\n$/, '')) }, nextTick: (f, ...a) => queueMicrotask(() => f(...a)), exitCode: undefined };
    const keTeks = (b, e = 'utf8') => (e === 'hex' ? [...b].map((x) => x.toString(16).padStart(2, '0')).join('') : /^base64/.test(e) ? (() => { const t = btoa(String.fromCharCode(...b)); return e === 'base64url' ? t.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') : t; })() : new TextDecoder().decode(b));
    class BufferN extends Uint8Array { toString(e) { return keTeks(this, e); } static from(x, e) { return typeof x !== 'string' ? new BufferN(x) : e === 'hex' ? new BufferN(x.match(/../g)?.map((h) => parseInt(h, 16)) ?? []) : /^base64/.test(e ?? '') ? new BufferN([...atob(x.replaceAll('-', '+').replaceAll('_', '/'))].map((c) => c.charCodeAt(0))) : new BufferN(new TextEncoder().encode(x)); } static byteLength(x) { return new TextEncoder().encode(x).length; } }
    const fetchN = async (u, o = {}) => {
      const h = await panggil('minta', { url: String(u), metode: (o.method ?? 'GET').toUpperCase(), kepala: Object.fromEntries(Object.entries(o.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)])), badan: o.body });
      if (h.gagal) { const e = new TypeError('fetch failed'); e.cause = new Error(h.sebab); throw e; }
      return new Response([204, 304].includes(h.status) ? null : h.isi, { status: h.status, headers: h.kepala });
    };

    // SHA-256 (FIPS 180-4), dipakai crypto dan tiruan bcrypt
    const K256 = [], H256 = []; for (let n = 2, c = 0; c < 64; n++) { let prima = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { prima = false; break; } if (!prima) continue; if (c < 8) H256[c] = (Math.sqrt(n) % 1 * 2 ** 32) | 0; K256[c++] = (Math.cbrt(n) % 1 * 2 ** 32) | 0; }
    function sha256(b) {
      const d = typeof b === 'string' ? new TextEncoder().encode(b) : b, l = d.length, n = ((l + 8) >> 6) + 1, w = new Uint8Array(n * 64); w.set(d); w[l] = 128; new DataView(w.buffer).setUint32(n * 64 - 4, l * 8);
      const h = [...H256], v = new DataView(w.buffer), r = (x, k) => (x >>> k) | (x << (32 - k));
      for (let i = 0; i < n; i++) { const W = []; for (let t = 0; t < 64; t++) W[t] = t < 16 ? v.getInt32(i * 64 + t * 4) : ((r(W[t - 2], 17) ^ r(W[t - 2], 19) ^ (W[t - 2] >>> 10)) + W[t - 7] + (r(W[t - 15], 7) ^ r(W[t - 15], 18) ^ (W[t - 15] >>> 3)) + W[t - 16]) | 0; let [a, b2, c, e0, e, f, g, k] = h; for (let t = 0; t < 64; t++) { const t1 = (k + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K256[t] + W[t]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) | 0; k = g; g = f; f = e; e = (e0 + t1) | 0; e0 = c; c = b2; b2 = a; a = (t1 + t2) | 0; } [a, b2, c, e0, e, f, g, k].forEach((x, j) => { h[j] = (h[j] + x) | 0; }); }
      const o = new BufferN(32); h.forEach((x, i) => new DataView(o.buffer).setInt32(i * 4, x)); return o;
    }
    const acak = (n) => crypto.getRandomValues(new BufferN(n));

    // ---------- HTTP dan Express ----------
    const MIME = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml' };
    const ALASAN = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 413: 'Payload Too Large', 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' };
    const aman = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    let penangan = null;
    function dengar(app, a) {
      const cb = a.find((x) => typeof x === 'function'), port = Number(a[0] ?? 3000), s = { close: (f) => { mendengar = false; kirim({ j: 'tutup' }); f?.(); cekTamat(); }, on: (n, f) => { (s.p[n] ??= []).push(f); return s; }, once: (n, f) => s.on(n, f), address: () => ({ port }), p: {} };
      panggil('dengar', { port }).then((h) => {
        if (h.galat) { const e = new Error(`listen EADDRINUSE: address already in use :::${port}`); Object.assign(e, { code: 'EADDRINUSE', errno: -98, syscall: 'listen', address: '::', port }); if (s.p.error) s.p.error.forEach((f) => f(e)); else if (cb && app.ekspres) cb(e); else throw e; return; }
        mendengar = true; penangan = app; cb?.call(s); s.p.listening?.forEach((f) => f());
      }).catch(jatuh);
      return s;
    }
    function buatRes(req, balas) {
      const res = { statusCode: 200, kepala: {}, headersSent: false, writableEnded: false, locals: {}, req, isi: '', sebelum: [], p: {} };
      const jaga = () => { if (res.headersSent) { const e = new Error('Cannot set headers after they are sent to the client'); e.code = 'ERR_HTTP_HEADERS_SENT'; throw e; } };
      Object.assign(res, {
        setHeader: (k, v) => { jaga(); res.kepala[k.toLowerCase()] = Array.isArray(v) ? v.map(String) : String(v); return res; }, getHeader: (k) => res.kepala[k.toLowerCase()], removeHeader: (k) => { delete res.kepala[k.toLowerCase()]; },
        writeHead: (s, k) => { res.statusCode = s; Object.entries(typeof k === 'object' && k ? k : {}).forEach(([a, b]) => res.setHeader(a, b)); return res; },
        write: (t) => { res.isi += t; return true; },
        end: (t) => { if (res.writableEnded) return res; if (t !== undefined) res.isi += t; res.sebelum.forEach((f) => f()); res.headersSent = res.writableEnded = true; balas({ status: res.statusCode, kepala: res.kepala, isi: req.method === 'HEAD' || res.statusCode === 204 ? '' : String(res.isi) }); res.p.finish?.forEach((f) => f()); return res; },
        on: (n, f) => { (res.p[n] ??= []).push(f); return res; },
        status: (s) => { res.statusCode = s; return res; }, get: (k) => res.getHeader(k), type: (t) => res.setHeader('content-type', MIME[t] ?? t),
        json: (o) => { jaga(); if (!res.kepala['content-type']) res.setHeader('content-type', MIME.json); return res.end(JSON.stringify(o)); },
        send: (b) => { jaga(); if (typeof b === 'object' && b !== null && !(b instanceof Uint8Array)) return res.json(b); if (!res.kepala['content-type']) res.setHeader('content-type', MIME.html); return res.end(b === undefined || b === null ? '' : String(b)); },
        sendStatus: (s) => { res.statusCode = s; res.type('txt'); return res.end(ALASAN[s] ?? String(s)); },
        redirect: (a, b) => { const [s, u] = typeof a === 'number' ? [a, b] : [302, a]; res.statusCode = s; res.setHeader('location', u); res.type('txt'); return res.end(`${ALASAN[s]}. Redirecting to ${u}`); },
        cookie: (n, v, o = {}) => { jaga(); const k = `${n}=${encodeURIComponent(typeof v === 'object' ? 'j:' + JSON.stringify(v) : v)}${o.maxAge !== undefined ? `; Max-Age=${Math.floor(o.maxAge / 1000)}` : ''}; Path=${o.path ?? '/'}${o.expires ? `; Expires=${new Date(o.expires).toUTCString()}` : ''}${o.httpOnly ? '; HttpOnly' : ''}${o.secure ? '; Secure' : ''}${o.sameSite ? `; SameSite=${o.sameSite === true ? 'Strict' : o.sameSite[0].toUpperCase() + o.sameSite.slice(1)}` : ''}`; res.kepala['set-cookie'] = [...(res.kepala['set-cookie'] ?? []), k]; return res; },
        clearCookie: (n, o = {}) => res.cookie(n, '', { ...o, maxAge: undefined, expires: 1 }),
      });
      res.set = res.header = (k, v) => { if (typeof k === 'object') Object.entries(k).forEach(([a, b]) => res.setHeader(a, b)); else res.setHeader(k, v); return res; };
      return res;
    }
    function buatReq(m) {
      const u = new URL('http://x' + m.url);
      const req = { method: m.metode, url: m.url, originalUrl: m.url, baseUrl: '', headers: m.kepala, params: {}, ip: m.ip, socket: { remoteAddress: m.ip }, httpVersion: '1.1', mentah: m.badan ?? '', body: undefined, protocol: 'http' };
      const q = Object.create(null); for (const [k, v] of u.searchParams) q[k] = k in q ? [].concat(q[k], v) : v; req.query = q;
      Object.defineProperty(req, 'path', { get: () => req.url.split('?')[0] });
      req.hostname = (m.kepala.host ?? '').split(':')[0]; req.get = req.header = (k) => req.headers[k.toLowerCase()];
      req.is = (t) => (req.headers['content-type'] ?? '').includes(t); req.p = {};
      req.on = (n, f) => { if (n === 'data') setT(() => req.mentah && f(req.mentah), 0); if (n === 'end') setT(f, 1); return req; };
      return req;
    }
    const galatHttp = (s, pesan, tipe, Jenis = Error, nama) => { const e = new Jenis(pesan); if (nama) e.name = nama; return Object.assign(e, { expose: true, statusCode: s, status: s, type: tipe }); };
    const ukuran = (v) => (typeof v === 'number' ? v : (([, n, u]) => n * { b: 1, kb: 1024, mb: 1048576 }[u || 'b'])(String(v).toLowerCase().match(/^([\d.]+)\s*(kb|mb|b)?$/)));
    const EXPRESS = () => {
      function susunPola(j, ujung) {
        if (j instanceof RegExp) return { uji: j, nama: [] };
        const nama = []; let r = '';
        for (const m of j.matchAll(/[:*](\w+)|\{([^}]*)\}|([^:*{]+|[:*{])/g)) { if (m[1]) { nama.push(m[1]); r += m[0][0] === '*' ? '(.+)' : '([^/]+?)'; } else r += (m[3] ?? '').replace(/[.+?^${}()|[\]\\]/g, '\\$&'); }
        r = r.replace(/\/$/, ''); return { uji: new RegExp(`^${r}${ujung ? '/?$' : '(?=/|$)'}`, 'i'), nama };
      }
      function buatRouter() {
        const lapis = [];
        const r = (req, res, next) => tangani(req, res, next);
        const datar = (f) => f.flat(Infinity).map((x) => { if (typeof x !== 'function') throw new TypeError(`argument handler must be a function`); return x; });
        r.use = (...a) => { const j = typeof a[0] === 'string' || a[0] instanceof RegExp ? a.shift() : '/'; for (const f of datar(a)) lapis.push({ jenis: 'use', ...susunPola(j, false), f: f.ekspres ? (q, s, n) => f.tangani(q, s, n) : f }); return r; };
        const rute = (m) => (j, ...a) => { if (m === 'get' && !a.length) return r.setelan?.[j]; for (const jj of [].concat(j)) for (const f of datar(a)) lapis.push({ jenis: m, ...susunPola(jj, true), f }); return r; };
        for (const m of ['get', 'post', 'put', 'patch', 'delete', 'all', 'head', 'options']) r[m] = rute(m);
        r.route = (j) => { const o = {}; for (const m of ['get', 'post', 'put', 'patch', 'delete', 'all']) o[m] = (...a) => { r[m](j, ...a); return o; }; return o; };
        function tangani(req, res, akhir) {
          let i = 0; const urlAwal = req.url, dasar = req.baseUrl;
          const next = (galat) => {
            req.url = urlAwal; req.baseUrl = dasar;
            if (galat === 'route' || galat === 'router') galat = undefined;
            while (i < lapis.length) {
              const l = lapis[i++]; const jalur = req.url.split('?')[0]; const m = l.uji.exec(jalur);
              if (!m || (l.jenis !== 'use' && l.jenis !== 'all' && l.jenis !== req.method.toLowerCase() && !(l.jenis === 'get' && req.method === 'HEAD'))) continue;
              if ((l.f.length === 4) !== !!galat) continue;
              if (l.jenis !== 'use' || l.nama.length) { req.params = Object.create(null); try { l.nama.forEach((n, x) => { req.params[n] = decodeURIComponent(m[x + 1]); }); } catch { return next(galatHttp(400, `Failed to decode param '${m[1]}'`, undefined, URIError)); } }
              if (l.jenis === 'use' && m[0]) { req.baseUrl = dasar + m[0]; req.url = req.url.slice(m[0].length) || '/'; if (!req.url.startsWith('/')) req.url = '/' + req.url; }
              try { const p = galat ? l.f(galat, req, res, next) : l.f(req, res, next); if (typeof p?.then === 'function') p.then(undefined, (e) => (e instanceof Berhenti ? 0 : next(e ?? new Error('Rejected promise')))); } catch (e) { if (!(e instanceof Berhenti)) next(e); }
              return undefined;
            }
            return akhir(galat);
          };
          next();
        }
        r.tangani = tangani; return r;
      }
      const express = () => {
        const app = buatRouter(); app.ekspres = true; app.setelan = { 'x-powered-by': true }; app.locals = {};
        app.set = (k, v) => { app.setelan[k] = v; return app; }; app.disable = (k) => app.set(k, false); app.enable = (k) => app.set(k, true); app.disabled = (k) => !app.setelan[k];
        app.listen = (...a) => dengar(app, a);
        app.masuk = (req, res) => {
          req.app = app; if (app.setelan['x-powered-by']) res.setHeader('x-powered-by', 'Express');
          if (app.setelan['trust proxy']) { const x = req.headers['x-forwarded-for']; if (x) req.ip = app.setelan['trust proxy'] === true ? x.split(',')[0].trim() : x.split(',').at(-1).trim(); if (req.headers['x-forwarded-proto']) req.protocol = req.headers['x-forwarded-proto']; }
          req.secure = req.protocol === 'https';
          app.tangani(req, res, (e) => {
            if (e && P.env.NODE_ENV !== 'test') cetakGalat(e);
            if (res.writableEnded) return;
            const s = e ? (e.status >= 400 && e.status < 600 ? e.status : 500) : 404;
            const isi = !e ? `Cannot ${req.method} ${aman(encodeURI(decodeURI(req.originalUrl.split('?')[0])))}` : P.env.NODE_ENV === 'production' ? ALASAN[s] : aman(e instanceof Error ? jejakRapi(e) : String(e)).replaceAll('\n', '<br>').replaceAll('  ', ' &nbsp;');
            res.statusCode = s; res.kepala['content-security-policy'] = "default-src 'none'"; res.kepala['x-content-type-options'] = 'nosniff'; res.kepala['content-type'] = MIME.html;
            res.end(`<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n</head>\n<body>\n<pre>${isi}</pre>\n</body>\n</html>\n`);
          });
        };
        return app;
      };
      express.Router = buatRouter;
      express.json = (o = {}) => function jsonParser(req, res, next) {
        if (!req.mentah || !/\bjson\b/.test(req.headers['content-type'] ?? '') || req.body !== undefined) return next();
        if (BufferN.byteLength(req.mentah) > ukuran(o.limit ?? '100kb')) return next(galatHttp(413, 'request entity too large', 'entity.too.large', Error, 'PayloadTooLargeError'));
        try { const t = req.mentah.trimStart(); if (!/^[[{]/.test(t)) JSON.parse(t + '#'); req.body = JSON.parse(req.mentah); } catch (e) { return next(galatHttp(400, e.message, 'entity.parse.failed', SyntaxError)); }
        return next();
      };
      express.urlencoded = () => function urlencodedParser(req, res, next) { if (/urlencoded/.test(req.headers['content-type'] ?? '') && req.mentah) req.body = Object.fromEntries(new URLSearchParams(req.mentah)); next(); };
      express.text = () => (req, res, next) => { if (/^text\//.test(req.headers['content-type'] ?? '')) req.body = req.mentah; next(); };
      express.static = (d) => { const akar = rapikan(d, P.cwd); return function serveStatic(req, res, next) {
        if (!['GET', 'HEAD'].includes(req.method)) return next();
        let j; try { j = rapikan(decodeURIComponent(req.path), akar + '/').replace(/^\//, '/'); } catch { return next(galatHttp(400, 'Failed to decode path')); }
        j = rapikan('.' + decodeURIComponent(req.path), akar); if (j !== akar && !j.startsWith(akar + '/')) return next();
        if (j.slice(akar.length).split('/').some((x) => x.startsWith('.'))) return next();
        const f = j in P.berkas ? j : j + '/index.html' in P.berkas ? j + '/index.html' : null; if (!f) return next();
        res.setHeader('content-type', MIME[f.split('.').pop()] ?? 'application/octet-stream'); res.setHeader('cache-control', 'public, max-age=0'); return res.end(P.berkas[f]);
      }; };
      return { default: express, Router: buatRouter, json: express.json, static: express.static, urlencoded: express.urlencoded };
    };

    // ---------- Paket lain ----------
    function galatSql(h, q) { const e = new Error(h.teks); e.stack = new Error().stack; return Object.assign(e, { code: h.kode, errno: h.no, sql: q, sqlState: h.status, sqlMessage: h.teks }); }
    const MYSQL = () => {
      let ke = 0;
      const lolos = (v) => { if (v === null || v === undefined) return 'NULL'; if (typeof v === 'boolean') return String(v); if (typeof v === 'number') return String(v); if (Array.isArray(v)) return v.map(lolos).join(', '); if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace('T', ' ')}'`; if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `\`${k}\` = ${lolos(x)}`).join(', '); return `'${String(v).replace(/[\0\n\r\t\\'"]/g, (c) => ({ '\0': '\\0', '\n': '\\n', '\r': '\\r', '\t': '\\t' })[c] ?? '\\' + c)}'`; };
      const format = (q, v) => { if (v === undefined) return q; const a = [].concat(v); let i = 0; return q.replace(/\?\??/g, (m) => (i >= a.length ? m : m === '??' ? `\`${String(a[i++]).replaceAll('`', '``')}\`` : lolos(a[i++]))); };
      function koneksi(cfg, id) {
        if (typeof cfg === 'string') { const u = new URL(cfg); cfg = { host: u.hostname, user: u.username, password: decodeURIComponent(u.password), database: u.pathname.slice(1) }; }
        const kirimSql = async (q, isian) => {
          const h = await panggil('sql', { id, cfg: { host: cfg.host ?? 'localhost', port: cfg.port ?? 3306, pengguna: cfg.user ?? '', sandi: cfg.password ?? '', basis: cfg.database ?? null }, q, isian });
          if (h.teks !== undefined) throw galatSql(h, q);
          if (!h.kolom) return [{ fieldCount: 0, affectedRows: h.cocok ?? h.kena, insertId: h.idMasuk ?? 0, info: h.info ?? '', serverStatus: 2, warningStatus: 0, ...(h.cocok !== undefined ? { changedRows: h.kena } : {}) }, undefined];
          return [cfg.rowsAsArray ? h.baris : h.baris.map((b) => Object.fromEntries(h.kolom.map((k, i) => [k, b[i]]))), h.kolom.map((k) => ({ name: k }))];
        };
        const k = {
          query: async (q, v) => { const o = typeof q === 'object' ? q : { sql: q, values: v }; return kirimSql(format(o.sql, v ?? o.values)); },
          execute: async (q, v) => { const o = typeof q === 'object' ? q : { sql: q, values: v }; const a = v ?? o.values ?? []; if ([].concat(a).includes(undefined)) throw new TypeError('Bind parameters must not contain undefined. To pass SQL NULL specify JS null'); return kirimSql(o.sql, [].concat(a).map((x) => (typeof x === 'object' && x !== null && !(x instanceof Date) ? JSON.stringify(x) : x instanceof Date ? x.toISOString().slice(0, 19).replace('T', ' ') : x))); },
          beginTransaction: () => kirimSql('START TRANSACTION'), commit: () => kirimSql('COMMIT'), rollback: () => kirimSql('ROLLBACK'), ping: () => kirimSql('SELECT 1'), end: async () => {}, release() {}, destroy() {}, on() { return k; }, escape: lolos, format,
        };
        return k;
      }
      const createConnection = async (c) => { const k = koneksi(c, 'k' + ++ke); await k.query('SELECT 1'); return k; };
      const createPool = (c) => { const p = koneksi(c, 'p' + ++ke); p.getConnection = async () => { const k = koneksi(c, 'k' + ++ke); await k.query('SELECT 1'); return k; }; return p; };
      return { default: { createConnection, createPool, escape: lolos, format }, createConnection, createPool, escape: lolos, format };
    };
    const HELMET = () => {
      const BAWAAN = { 'default-src': ["'self'"], 'base-uri': ["'self'"], 'font-src': ["'self'", 'https:', 'data:'], 'form-action': ["'self'"], 'frame-ancestors': ["'self'"], 'img-src': ["'self'", 'data:'], 'object-src': ["'none'"], 'script-src': ["'self'"], 'script-src-attr': ["'none'"], 'style-src': ["'self'", 'https:', "'unsafe-inline'"], 'upgrade-insecure-requests': [] };
      const garis = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
      const csp = (o = {}) => { const d = o.useDefaults === false ? {} : { ...BAWAAN }; for (const [k, v] of Object.entries(o.directives ?? {})) { if (v === null) delete d[garis(k)]; else d[garis(k)] = [].concat(v).filter((x) => typeof x === 'string'); } return Object.entries(d).map(([k, v]) => [k, ...v].join(' ')).join(';'); };
      const helmet = (o = {}) => {
        const k = { 'content-security-policy': o.contentSecurityPolicy === false ? null : csp(o.contentSecurityPolicy || {}), 'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin', 'origin-agent-cluster': '?1', 'referrer-policy': 'no-referrer', 'strict-transport-security': o.hsts === false || o.strictTransportSecurity === false ? null : 'max-age=31536000; includeSubDomains', 'x-content-type-options': 'nosniff', 'x-dns-prefetch-control': 'off', 'x-download-options': 'noopen', 'x-frame-options': o.frameguard?.action === 'deny' || o.xFrameOptions?.action === 'deny' ? 'DENY' : 'SAMEORIGIN', 'x-permitted-cross-domain-policies': 'none', 'x-xss-protection': '0' };
        return function helmetMiddleware(req, res, next) { Object.entries(k).forEach(([a, b]) => b && res.setHeader(a, b)); res.removeHeader('x-powered-by'); next(); };
      };
      helmet.contentSecurityPolicy = (o) => (req, res, next) => { res.setHeader('content-security-policy', csp(o)); next(); };
      return { default: helmet, helmet, contentSecurityPolicy: helmet.contentSecurityPolicy };
    };
    const BATAS = () => {
      const rateLimit = (o = {}) => {
        const jendela = o.windowMs ?? 60000, batas = o.limit ?? o.max ?? 5, hit = new Map();
        return async function rateLimiter(req, res, next) {
          const k = o.keyGenerator ? await o.keyGenerator(req, res) : req.ip, t = Date.now(); let c = hit.get(k);
          if (!c || c.habis <= t) hit.set(k, c = { n: 0, habis: t + jendela });
          const maks = typeof batas === 'function' ? await batas(req, res) : batas; c.n++;
          const detik = Math.ceil((c.habis - t) / 1000);
          if (o.legacyHeaders !== false) { res.setHeader('x-ratelimit-limit', maks); res.setHeader('x-ratelimit-remaining', Math.max(0, maks - c.n)); res.setHeader('x-ratelimit-reset', Math.ceil(c.habis / 1000)); }
          if (o.standardHeaders) { res.setHeader('ratelimit-policy', `${maks};w=${jendela / 1000}`); res.setHeader('ratelimit-limit', maks); res.setHeader('ratelimit-remaining', Math.max(0, maks - c.n)); res.setHeader('ratelimit-reset', detik); }
          if (o.skipSuccessfulRequests) res.on('finish', () => { if (res.statusCode < 400) c.n--; });
          if (c.n > maks) { res.setHeader('retry-after', detik); if (o.handler) return o.handler(req, res, next, o); return res.status(o.statusCode ?? 429).send(o.message ?? 'Too many requests, please try again later.'); }
          return next();
        };
      };
      return { default: rateLimit, rateLimit, ipKeyGenerator: (ip) => ip };
    };
    const BCRYPT = () => {
      const A = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; const sandi64 = (b, n) => [...b].map((x) => A[x % 64]).join('').slice(0, n);
      const garam = (c = 10) => `$2b$${String(c).padStart(2, '0')}$${sandi64(acak(22), 22)}`;
      const inti = (s, asal) => { const g = asal.slice(0, 29); let h = sha256(g + s); for (let i = 0; i < 2 ** Math.min(+g.slice(4, 6), 9); i++) h = sha256(h); return g + sandi64(h, 31); };
      const hashSync = (s, c = 10) => { if (typeof s !== 'string') throw new Error(`Illegal arguments: ${typeof s}, ${typeof c}`); return inti(s, typeof c === 'string' ? c : garam(c)); };
      const compareSync = (s, h) => { if (typeof s !== 'string' || typeof h !== 'string') throw new Error(`Illegal arguments: ${typeof s}, ${typeof h}`); return /^\$2[aby]\$\d\d\$.{53}$/.test(h) && inti(s, h) === h; };
      const x = { hashSync, compareSync, hash: async (s, c) => hashSync(s, c), compare: async (s, h) => compareSync(s, h), genSaltSync: garam, genSalt: async (c) => garam(c) };
      return { default: x, ...x };
    };
    const SESI = () => {
      const session = (o = {}) => {
        if (!o.secret) { const f = (req, res, next) => next(new Error('secret option required for sessions')); return f; }
        const gudang = new Map(), nama = o.name ?? 'connect.sid', kue = { httpOnly: true, path: '/', ...o.cookie }; const tanda = (id) => keTeks(sha256(id + [].concat(o.secret)[0]), 'base64').replace(/=+$/, '');
        return function session(req, res, next) {
          const m = (req.headers.cookie ?? '').split(/;\s*/).find((c) => c.startsWith(nama + '=')); const [, id, sig] = (m ? decodeURIComponent(m.slice(nama.length + 1)) : '').match(/^s:([^.]+)\.(.+)$/) ?? [];
          let sid = id && sig === tanda(id) && gudang.has(id) ? id : null, asal = sid ? gudang.get(sid) : null;
          const pasang = (data) => { const s = { ...data }; for (const [k, f] of Object.entries({ regenerate: (cb) => { if (sid) gudang.delete(sid); sid = null; asal = null; pasang({}); cb?.(); }, destroy: (cb) => { if (sid) gudang.delete(sid); sid = null; req.session = undefined; cb?.(); }, save: (cb) => { simpan(); cb?.(); }, reload: (cb) => cb?.(), touch() {} })) Object.defineProperty(s, k, { value: f, enumerable: false }); Object.defineProperty(s, 'cookie', { value: { ...kue }, enumerable: false }); Object.defineProperty(s, 'id', { get: () => sid, enumerable: false }); req.session = s; };
          const simpan = () => { if (!req.session) return; const j = JSON.stringify(req.session); if (!sid) { if (j === '{}' && o.saveUninitialized === false) return; sid = keTeks(acak(24), 'base64url'); asal = null; } const baru = asal === null; gudang.set(sid, j); asal = j; req.sessionID = sid; if (baru && !res.headersSent && !(kue.secure === true && !req.secure)) res.cookie(nama, `s:${sid}.${tanda(sid)}`, kue); };
          pasang(asal ? JSON.parse(asal) : {}); res.sebelum.push(simpan); next();
        };
      };
      return { default: session };
    };
    const SANITASI = () => {
      const TAG = 'address article aside footer header h1 h2 h3 h4 h5 h6 hgroup main nav section blockquote dd div dl dt figcaption figure hr li menu ol p pre ul a abbr b bdi bdo br cite code data dfn em i kbd mark q rb rp rt rtc ruby s samp small span strong sub sup time u var wbr caption col colgroup table tbody td tfoot th thead tr'.split(' ');
      const s = (html, o = {}) => {
        const boleh = o.allowedTags === false ? null : o.allowedTags ?? TAG, attr = o.allowedAttributes ?? { a: ['href', 'name', 'target'], img: ['src', 'srcset', 'alt', 'title', 'width', 'height', 'loading'] };
        const teksAman = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
        const jalan = (n) => [...n.childNodes].map((c) => {
          if (c.nodeType === 3) return teksAman(c.data); if (c.nodeType !== 1) return '';
          const t = c.localName; if (['script', 'style', 'textarea', 'option', 'noscript'].includes(t) && !boleh?.includes(t)) return '';
          const isi = jalan(c); if (boleh && !boleh.includes(t)) return isi;
          const a = [...c.attributes].filter((x) => (attr === false || [...(attr['*'] ?? []), ...(attr[t] ?? [])].includes(x.name)) && !(/^(href|src)$/.test(x.name) && /^\s*[a-z][a-z\d+.-]*:/i.test(x.value) && !/^\s*(https?|ftp|mailto|tel):/i.test(x.value))).map((x) => ` ${x.name}="${teksAman(x.value).replaceAll('"', '&quot;')}"`).join('');
          return ['br', 'hr', 'img', 'wbr', 'col'].includes(t) ? `<${t}${a} />` : `<${t}${a}>${isi}</${t}>`;
        }).join('');
        return jalan(new DOMParser().parseFromString(`<body>${html ?? ''}</body>`, 'text/html').body);
      };
      s.defaults = { allowedTags: TAG }; return { default: s };
    };
    const CORS = () => { const cors = (o = {}) => (req, res, next) => { res.setHeader('access-control-allow-origin', o.origin ?? '*'); if (req.method === 'OPTIONS') { res.setHeader('access-control-allow-methods', 'GET,HEAD,PUT,PATCH,POST,DELETE'); return res.status(204).end(); } return next(); }; return { default: cors }; };
    const LODASH = () => { const _ = { capitalize: (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(), sum: (a) => a.reduce((x, y) => x + y, 0), sumBy: (a, f) => a.reduce((x, y) => x + (typeof f === 'function' ? f(y) : y[f]), 0), groupBy: (a, f) => Object.groupBy(a, typeof f === 'function' ? f : (x) => x[f]), sortBy: (a, f) => [...a].sort((x, y) => (x[f] > y[f] ? 1 : -1)), uniq: (a) => [...new Set(a)], chunk: (a, n) => a.reduce((h, x, i) => { if (i % n) h.at(-1).push(x); else h.push([x]); return h; }, []), cloneDeep: (x) => structuredClone(x), isEmpty: (x) => !x || !Object.keys(x).length, pick: (o, k) => Object.fromEntries(k.filter((x) => x in o).map((x) => [x, o[x]])) }; return { default: _ }; };
    const PAKET = { '@playwright/test': () => PLAYWRIGHT(), express: EXPRESS, 'mysql2/promise': MYSQL, mysql2: MYSQL, helmet: HELMET, 'express-rate-limit': BATAS, bcryptjs: BCRYPT, 'express-session': SESI, 'sanitize-html': SANITASI, cors: CORS, lodash: LODASH };

    // ---------- Modul bawaan Node ----------
    const sama = (a, b) => { if (Object.is(a, b)) return true; if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false; const x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every((k) => Object.hasOwn(b, k) && sama(a[k], b[k])); };
    const ASSERT = () => {
      const gagal = (pesan, a, b, op, khusus) => { if (khusus instanceof Error) throw khusus; const e = new Error(khusus ?? pesan); e.name = 'AssertionError'; Object.assign(e, { code: 'ERR_ASSERTION', actual: a, expected: b, operator: op }); throw e; };
      const ok = (v, m) => { if (!v) gagal('The expression evaluated to a falsy value', v, true, '==', m); };
      const strictEqual = (a, b, m) => { if (!Object.is(a, b)) gagal(`Expected values to be strictly equal:\n\n${lukis(a, 1)} !== ${lukis(b, 1)}\n`, a, b, 'strictEqual', m); };
      const deepStrictEqual = (a, b, m) => { if (!sama(a, b)) gagal(`Expected values to be strictly deep-equal:\n+ actual - expected\n\n+ ${lukis(a, 1).replaceAll('\n', '\n+ ')}\n- ${lukis(b, 1).replaceAll('\n', '\n- ')}\n`, a, b, 'deepStrictEqual', m); };
      const notStrictEqual = (a, b, m) => { if (Object.is(a, b)) gagal(`Expected "actual" to be strictly unequal to: ${lukis(b, 1)}`, a, b, 'notStrictEqual', m); };
      const cocok = (e, h) => { if (!h) return; if (h instanceof RegExp) { if (!h.test(String(e))) gagal(`The input did not match the regular expression ${h}. Input:\n\n'${e}'\n`, e, h, 'throws'); } else if (typeof h === 'function') { if (h.prototype !== undefined && e instanceof h) return; if (h === Error || Error.isPrototypeOf(h)) throw e; if (h(e) !== true) throw e; } else for (const k of Object.keys(h)) if (h[k] instanceof RegExp ? !h[k].test(e[k]) : !sama(e[k], h[k])) gagal(`Expected values to be strictly deep-equal:\n${k}: ${lukis(e[k], 1)} !== ${lukis(h[k], 1)}`, e, h, 'throws'); };
      const throws = (f, h, m) => { let e; try { f(); } catch (x) { e = x; } if (e === undefined) gagal('Missing expected exception.', undefined, h, 'throws', typeof h === 'string' ? h : m); cocok(e, typeof h === 'string' ? null : h); };
      const rejects = async (p, h, m) => { let e; try { await (typeof p === 'function' ? p() : p); } catch (x) { e = x; } if (e === undefined) gagal('Missing expected rejection.', undefined, h, 'rejects', typeof h === 'string' ? h : m); cocok(e, typeof h === 'string' ? null : h); };
      const match = (s, r, m) => { if (!r.test(s)) gagal(`The input did not match the regular expression ${r}. Input:\n\n${lukis(s, 1)}\n`, s, r, 'match', m); };
      const doesNotMatch = (s, r, m) => { if (r.test(s)) gagal(`The input was expected to not match the regular expression ${r}. Input:\n\n${lukis(s, 1)}\n`, s, r, 'doesNotMatch', m); };
      const assert = Object.assign((v, m) => ok(v, m), { ok, equal: strictEqual, notEqual: notStrictEqual, strictEqual, notStrictEqual, deepEqual: deepStrictEqual, deepStrictEqual, throws, rejects, match, doesNotMatch, doesNotThrow: (f) => f(), fail: (m) => gagal('Failed', undefined, undefined, 'fail', m) }); assert.strict = assert;
      return { default: assert, ...Object.fromEntries(Object.entries(assert)) };
    };
    const antrean = [], kait = { sebelum: [], sesudah: [], tiapSebelum: [], tiapSesudah: [] }; let suite = 0;
    const TES = () => {
      let awalan = '';
      const test = (n, o, f) => { if (typeof n === 'function') [n, f] = [n.name || '<anonymous>', n]; else if (typeof o === 'function') f = o; const t = { nama: awalan + n, f, lewat: o?.skip }; antrean.push(t); return Promise.resolve(); };
      const describe = (n, f) => { suite++; const l = awalan; awalan += n + ' > '; f(); awalan = l; };
      test.skip = (n) => test(n, { skip: true }, () => {}); test.todo = test.skip; const h = (k) => (f) => { kait[k].push(f); };
      const x = { test, it: test, describe, suite: describe, before: h('sebelum'), after: h('sesudah'), beforeEach: h('tiapSebelum'), afterEach: h('tiapSesudah') }; Object.assign(test, x); return { default: test, ...x };
    };
    // ---------- @playwright/test ----------
    // Kode tes berjalan di sini; halamannya dibuka oleh Halaman.penguji() di lab-halaman.js.
    const PLAYWRIGHT = () => {
      const BATAS_PW = 5000, tidur = (ms) => new Promise((a) => setT(a, ms)), posisi = () => { const m = (new Error().stack ?? '').split('\n').find((b) => /file:\/\//.test(b))?.match(/:(\d+):(\d+)\)?$/); return m ? [Number(m[1]), Number(m[2])] : null; };
      const hal = async (a, c, v) => { const h = await panggil('halaman', { a, c, v }); if (h?.galat) throw new Error(h.galat); return h?.hasil; };
      const jatuhPw = (pesan, di) => { const e = new Error(pesan); e.pw = { pesan, di }; return e; }, re = (x) => (x instanceof RegExp ? { r: x.source, f: x.flags } : x), tulis = (v) => (v instanceof RegExp ? String(v) : typeof v === 'string' ? `'${v}'` : JSON.stringify(v));
      const peroleh = (c, s) => {
        const turun = (l, n) => peroleh([...c, l], s ? `${s}.${n}` : n), o = {
          _c: c, _s: s, locator: (q) => turun({ css: q }, `locator(${tulis(q)})`), getByRole: (p, k = {}) => turun({ peran: p, nama: re(k.name), tepat: k.exact, tingkat: k.level }, `getByRole('${p}'${k.name === undefined ? '' : `, { name: ${tulis(k.name)} }`})`), getByLabel: (t, k = {}) => turun({ label: re(t), tepat: k.exact }, `getByLabel(${tulis(t)})`), getByText: (t, k = {}) => turun({ teks: re(t), tepat: k.exact }, `getByText(${tulis(t)})`), getByPlaceholder: (t, k = {}) => turun({ tempat: re(t), tepat: k.exact }, `getByPlaceholder(${tulis(t)})`), getByTestId: (t) => turun({ uji: t }, `getByTestId('${t}')`) };
        if (!c.length) return o; const aksi = (nama, a, ubah) => async (v) => { const di = posisi(), akhir = performance.now() + BATAS_PW; for (;;) { try { const u = (await hal('ukur', c)); if (u.length === 1 && u[0].mati && a === 'klik') throw new Error('element is not enabled'); return await hal(a, c, ubah ? ubah(v) : v); } catch (e) { if (/strict mode/.test(e.message) || performance.now() > akhir) throw jatuhPw(`locator.${nama}: ${/strict/.test(e.message) ? e.message : `Timeout ${BATAS_PW}ms exceeded.\nCall log:\n  - waiting for ${s}\n  - ${e.message}`}`, di); await tidur(60); } } }, baca = (f) => async () => { const akhir = performance.now() + BATAS_PW; for (;;) { const u = await hal('ukur', c); if (u[0]) return f(u[0]); if (performance.now() > akhir) throw jatuhPw(`waiting for ${s}: element(s) not found`, null); await tidur(60); } };
        return Object.assign(o, { first: () => turun({ ke: 0 }, 'first()'), last: () => turun({ ke: -1 }, 'last()'), nth: (i) => turun({ ke: i }, `nth(${i})`), filter: (k) => turun({ saring: re(k.hasText) }, `filter({ hasText: ${tulis(k.hasText)} })`), click: aksi('click', 'klik'), fill: aksi('fill', 'isi', String), press: aksi('press', 'tekan'), check: aksi('check', 'centang', () => true), uncheck: aksi('uncheck', 'centang', () => false), selectOption: aksi('selectOption', 'pilih', (v) => v?.label ?? v?.value ?? v), focus: aksi('focus', 'tekan', () => ''), count: async () => (await hal('ukur', c)).length, textContent: baca((u) => u.teks), innerText: baca((u) => u.teks), inputValue: baca((u) => u.nilai), isVisible: async () => !!(await hal('ukur', c))[0]?.tampak, isDisabled: baca((u) => u.mati), getAttribute: (n) => baca((u) => u.atr[n] ?? null)(), boundingBox: baca((u) => ({ x: u.x, y: u.y, width: u.w, height: u.h })), allTextContents: async () => (await hal('ukur', c)).map((u) => u.teks) });
      };
      const page = { ...peroleh([], ''), goto: async (u) => { const di = posisi(); try { await hal('goto', null, u); } catch (e) { throw jatuhPw(e.message, di); } }, reload: () => hal('muatUlang'), title: async () => (await hal('dok')).judul, setViewportSize: (v) => hal('layar', null, v), evaluate: async (f, a) => { const t = await hal('hitung', null, typeof f === 'string' ? f : `(${f})(${JSON.stringify(a) ?? ''})`); try { return JSON.parse(t); } catch { return t === 'undefined' ? undefined : t; } }, keyboard: { press: (k) => hal('tekan', null, k), type: async () => {} }, waitForTimeout: tidur, url: () => page._url }; page._halaman = true;
      const sepadan = (h, k) => (k instanceof RegExp ? k.test(h) : h === String(k).replace(/\s+/g, ' ').trim());
      const COCOK = { toBeVisible: [(u) => !!u[0]?.tampak, 'visible'], toBeHidden: [(u) => !u[0]?.tampak, 'hidden'], toBeAttached: [(u) => u.length > 0, 'attached'], toBeDisabled: [(u) => !!u[0]?.mati, 'disabled', () => 'enabled'], toBeEnabled: [(u) => !!u[0] && !u[0].mati, 'enabled', () => 'disabled'], toBeChecked: [(u) => !!u[0]?.centang, 'checked', () => 'unchecked'], toBeFocused: [(u) => !!u[0]?.fokus, 'focused', () => 'inactive'], toHaveText: [(u, k) => (Array.isArray(k) ? u.length === k.length && k.every((x, i) => sepadan(u[i].teks, x)) : u.length > 0 && sepadan(u[0].teks, k)), null, (u, k) => (Array.isArray(k) ? u.map((x) => x.teks) : u[0].teks)], toContainText: [(u, k) => !!u[0] && (k instanceof RegExp ? k.test(u[0].teks) : u[0].teks.includes(k)), null, (u) => u[0].teks], toHaveValue: [(u, k) => !!u[0] && sepadan(u[0].nilai ?? '', k), null, (u) => u[0].nilai], toHaveCount: [(u, k) => u.length === k, null, (u) => u.length], toHaveAttribute: [(u, n, v) => !!u[0] && n in u[0].atr && (v === undefined || (v instanceof RegExp ? v.test(u[0].atr[n]) : u[0].atr[n] === v)), null, (u, n) => u[0].atr[n]] };
      const nilaiCocok = { toBe: (a, b) => Object.is(a, b), toEqual: sama, toStrictEqual: sama, toBeTruthy: (a) => !!a, toBeFalsy: (a) => !a, toBeNull: (a) => a === null, toBeDefined: (a) => a !== undefined, toBeGreaterThan: (a, b) => a > b, toBeGreaterThanOrEqual: (a, b) => a >= b, toBeLessThan: (a, b) => a < b, toBeLessThanOrEqual: (a, b) => a <= b, toContain: (a, b) => a.includes(b), toHaveLength: (a, b) => a.length === b, toMatch: (a, b) => (b instanceof RegExp ? b.test(a) : a.includes(b)) };
      const expect = (x) => { const bagi = (tidak) => {
        const t = tidak ? 'not.' : ''; if (x?._halaman) { const cek = (n, ambil) => async (k) => { const di = posisi(), akhir = performance.now() + BATAS_PW; for (;;) { const h = await ambil(); if (sepadan(h, k) !== tidak) return; if (performance.now() > akhir) throw jatuhPw(`expect(page).${t}${n}(expected) failed\n\nExpected: ${tidak ? 'not ' : ''}${tulis(k).replaceAll("'", '"')}\nReceived: "${h}"\nTimeout:  ${BATAS_PW}ms`, di); await tidur(60); } }; return { toHaveTitle: cek('toHaveTitle', async () => (await hal('dok')).judul), toHaveURL: cek('toHaveURL', () => hal('url')) }; }
        if (x?._c) return Object.fromEntries(Object.entries(COCOK).map(([n, [uji, harap, dapat]]) => [n, async (...k) => { const di = posisi(), akhir = performance.now() + BATAS_PW; let u = []; for (;;) { u = await hal('ukur', x._c); if (u.length > 1 && !/Count|Hidden|Attached/.test(n) && !Array.isArray(k[0])) throw jatuhPw(`expect(locator).${t}${n}(${harap ? '' : 'expected'}) failed\n\nLocator: ${x._s}\nError: strict mode violation: ${x._s} resolved to ${u.length} elements`, di); if (uji(u, ...k) !== tidak) return; if (performance.now() > akhir) break; await tidur(60); } const kosong = !u.length && n !== 'toHaveCount'; throw jatuhPw(`expect(locator).${t}${n}(${harap ? '' : 'expected'}) failed\n\nLocator:  ${x._s}\nExpected: ${tidak ? 'not ' : ''}${harap ?? JSON.stringify(k[k.length - 1] instanceof RegExp ? String(k[k.length - 1]) : k[k.length - 1])}${kosong ? '' : `\nReceived: ${dapat ? (harap ? dapat(u, ...k) : JSON.stringify(dapat(u, ...k))) : n === 'toBeVisible' ? 'hidden' : 'visible'}`}\nTimeout:  ${BATAS_PW}ms${kosong ? '\nError: element(s) not found' : ''}`, di); }]));
        return Object.fromEntries(Object.entries(nilaiCocok).map(([n, f]) => [n, (k) => { if (!!f(x, k) === tidak) throw jatuhPw(`expect(received).${t}${n}(expected)\n\nExpected: ${tidak ? 'not ' : ''}${lukis(k, 1)}\nReceived: ${lukis(x, 1)}`, posisi()); }])); }; return { ...bagi(false), not: bagi(true) }; };
      let awalan = ''; const daftar = (lewat) => (n, o, f) => { if (typeof o === 'function') f = o; antrean.push({ nama: awalan + n, f, lewat, di: posisi(), bekal: async () => { await hal('baru'); return { page, context: {}, browserName: 'chromium' }; } }); };
      const test = Object.assign(daftar(false), { skip: daftar(true), describe: (n, f) => { const l = awalan; awalan += n + ' › '; f(); awalan = l; }, beforeEach: (f) => kait.tiapSebelum.push(f), afterEach: (f) => kait.tiapSesudah.push(f), beforeAll: (f) => kait.sebelum.push(f), afterAll: (f) => kait.sesudah.push(f), step: (n, f) => f(), use: () => {} });
      return { test, expect, defineConfig: (x) => x, devices: {}, default: test };
    };
    const BERKAS = () => {
      const baca = (j) => { const k = rapikan(String(j).replace(/^file:\/\//, ''), P.cwd); if (!(k in P.berkas)) { const e = new Error(`ENOENT: no such file or directory, open '${j}'`); Object.assign(e, { errno: -2, code: 'ENOENT', syscall: 'open', path: String(j) }); throw e; } return P.berkas[k]; };
      const readFileSync = (j, o) => { const t = baca(j); return o ? t : BufferN.from(t); }; const writeFileSync = (j, t) => { const k = rapikan(String(j), P.cwd); P.berkas[k] = String(t); kirim({ j: 'tulis', jalur: k, isi: String(t) }); };
      const existsSync = (j) => { const k = rapikan(String(j), P.cwd); return k in P.berkas || Object.keys(P.berkas).some((x) => x.startsWith(k + '/')); }; const readdirSync = (j) => { const k = rapikan(String(j), P.cwd) + '/'; return [...new Set(Object.keys(P.berkas).filter((x) => x.startsWith(k)).map((x) => x.slice(k.length).split('/')[0]))].sort(); };
      const promises = { readFile: async (...a) => readFileSync(...a), writeFile: async (...a) => writeFileSync(...a), appendFile: async (j, t) => writeFileSync(j, (existsSync(j) ? baca(j) : '') + t), readdir: async (j) => readdirSync(j) };
      const x = { readFileSync, writeFileSync, existsSync, readdirSync, appendFileSync: (j, t) => writeFileSync(j, (existsSync(j) ? baca(j) : '') + t), promises }; return { default: x, ...x };
    };
    const INTI = {
      test: TES, assert: ASSERT, 'assert/strict': ASSERT, fs: BERKAS, 'fs/promises': () => { const p = BERKAS().promises; return { default: p, ...p }; },
      path: () => { const x = { join: (...a) => { const j = a.filter(Boolean).join('/'); return j.startsWith('/') ? rapikan(j, '/') : rapikan(j, '/').slice(1); }, resolve: (...a) => a.reduce((c, b) => rapikan(b, c), P.cwd), dirname: dir, basename: (j, e) => { const b = j.split('/').pop(); return e && b.endsWith(e) ? b.slice(0, -e.length) : b; }, extname: (j) => j.match(/\.[^./]*$/)?.[0] ?? '', sep: '/' }; return { default: x, ...x }; },
      url: () => { const x = { fileURLToPath: (u) => decodeURIComponent(String(u).replace(/^file:\/\//, '')), URL }; return { default: x, ...x }; },
      os: () => { const x = { hostname: () => 'laptop', platform: () => 'linux', EOL: '\n' }; return { default: x, ...x }; },
      util: () => { const x = { inspect: (v) => lukis(v, 1), promisify: (f) => (...a) => new Promise((y, z) => f(...a, (e, r) => (e ? z(e) : y(r)))) }; return { default: x, ...x }; },
      process: () => ({ default: prosesN, env: P.env }),
      crypto: () => { const x = { randomBytes: acak, randomUUID: () => keTeks(acak(16), 'hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})/, '$1-$2-4$3-a$4-'), randomInt: (a, b) => (b === undefined ? Math.floor(Math.random() * a) : a + Math.floor(Math.random() * (b - a))), createHash: (n) => { if (n !== 'sha256') throw new Error('Lab ini hanya menyediakan sha256'); let t = ''; const o = { update: (s) => { t += s; return o; }, digest: (e) => (e ? sha256(t).toString(e) : sha256(t)) }; return o; }, timingSafeEqual: (a, b) => { if (a.length !== b.length) throw new RangeError('Input buffers must have the same byte length'); return a.every((v, i) => v === b[i]); } }; return { default: x, ...x }; },
      http: () => { const createServer = (f) => { const s = { masuk: (q, r) => f(q, r) }; s.listen = (...a) => Object.assign(s, dengar(s, a)); return s; }; return { default: { createServer, STATUS_CODES: ALASAN }, createServer }; },
    };

    // ---------- Pesan dari halaman lab ----------
    async function jalankanUji() {
      const hasil = [];
      for (const k of kait.sebelum) await k();
      for (const t of antrean) {
        const m = performance.now(); let g = null, pw = null;
        if (!t.lewat) { try { const bekal = await t.bekal?.(); for (const k of kait.tiapSebelum) await k(bekal); await t.f?.(bekal ?? { name: t.nama, test: async (n, f) => f() , diagnostic() {} }); for (const k of kait.tiapSesudah) await k(); } catch (e) { g = e instanceof Error ? jejakRapi(e) : String(e); pw = e.pw ?? null; } }
        hasil.push({ di: t.di, pw, nama: t.nama, galat: g, lewat: !!t.lewat, ms: performance.now() - m });
      }
      for (const k of kait.sesudah) await k();
      kirim({ j: 'uji', hasil, suite }); keluar(hasil.some((h) => h.galat) ? 1 : 0);
    }
    window.addEventListener('message', async (e) => {
      if (e.source !== induk) return; const m = e.data;
      if (m.j === 'mulai') {
        P = m.P;
        try { if (!(P.jalur in P.berkas)) { const g = galatModul(`Cannot find module '${P.jalur}'`, 'MODULE_NOT_FOUND'); throw g; } await muat(P.jalur); utamaSelesai = true; if (P.mode === 'uji') await jalankanUji(); else cekTamat(); } catch (x) { jatuh(x); }
      } else if (m.j === 'jawab') { const t = tunggu.get(m.n); tunggu.delete(m.n); t?.[0](m.h); cekTamat(); } else if (m.j === 'permintaan') {
        if (m.berkas) P.berkas = m.berkas;
        menunggu++; const req = buatReq(m.r); const res = buatRes(req, (h) => { menunggu--; kirim({ j: 'balas', n: m.n, h }); });
        try { await penangan.masuk(req, res); } catch (x) { jatuh(x); }
      } else if (m.j === 'sinyal') { if (pendengar[m.s]) pendengar[m.s].forEach((f) => f(m.s)); } else if (m.j === 'periksa') { P ??= { berkas: {} }; const h = susunSkrip(m.jalur, m.isi); kirim({ j: 'periksa', n: m.n, galat: h.galat ?? null }); }
    });
    kirim({ j: 'siap' });
  }
  // ====== Akhir bagian iframe ======

  const HALAMAN = () => `<!DOCTYPE html><meta charset="utf-8"><head></head><script>(${lingkungan.toString().replaceAll('</script', '<\\/script')})()</script>`;
  const semua = new Set();
  function bingkai(saat) {
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts'); f.title = 'Proses Node.js'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;width:1px;height:1px;left:-9px;top:0;border:0;opacity:0;pointer-events:none';
    const dengar = (e) => { if (e.source === f.contentWindow && e.data?.node) saat(e.data, (m) => f.contentWindow?.postMessage(m, '*')); };
    addEventListener('message', dengar);
    f.srcdoc = HALAMAN(); document.body.append(f);
    const b = { kirim: (m) => f.contentWindow?.postMessage(m, '*'), buang: () => { removeEventListener('message', dengar); f.remove(); semua.delete(b); } };
    semua.add(b); return b;
  }

  // o = { jalur, cwd, env, argv, mode, berkas(), paket(), log(t, galat), sql(m), minta(m), dengar(port), tutup(), tulis(j, isi), uji(h) }
  function jalankan(o) {
    let n = 0; const antre = new Map(); let beres; const akhir = new Promise((a) => { beres = a; });
    let siap; const mendengar = new Promise((a) => { siap = a; });
    const mati = (kode) => { b.buang(); for (const f of antre.values()) f(null); antre.clear(); siap(false); beres(kode); };
    const b = bingkai(async (m, balas) => {
      const jawab = (h) => balas({ j: 'jawab', n: m.n, h });
      if (m.j === 'siap') balas({ j: 'mulai', P: { jalur: o.jalur, cwd: o.cwd, env: o.env ?? {}, argv: o.argv ?? [], mode: o.mode ?? 'biasa', berkas: o.berkas(), paket: o.paket() } });
      else if (m.j === 'log') o.log(m.t, m.galat);
      else if (m.j === 'sql') jawab(await o.sql(m));
      else if (m.j === 'minta') jawab(await o.minta(m));
      else if (m.j === 'dengar') { const h = o.dengar(m.port); jawab(h); if (!h.galat) setTimeout(() => siap(true), 20); } else if (m.j === 'tutup') o.tutup?.();
      else if (m.j === 'tulis') o.tulis?.(m.jalur, m.isi);
      else if (m.j === 'halaman') jawab(await o.halaman(m));
      else if (m.j === 'uji') o.uji?.(m);
      else if (m.j === 'balas') { antre.get(m.n)?.(m.h); antre.delete(m.n); } else if (m.j === 'selesai') mati(m.kode);
    });
    return {
      akhir, mendengar, henti: () => mati(130),
      permintaan: (r) => new Promise((a) => { const k = ++n; const t = setTimeout(() => { antre.delete(k); a(undefined); }, 15000); antre.set(k, (h) => { clearTimeout(t); a(h); }); b.kirim({ j: 'permintaan', n: k, r, berkas: o.berkas() }); }),
    };
  }

  let pemeriksa = null;
  // Memeriksa penulisan JavaScript tanpa menjalankannya → { baris, pesan } atau null
  function periksa(jalur, isi) {
    pemeriksa ??= (() => { const t = new Map(); let n = 0, siap; const s = new Promise((a) => { siap = a; }); const b = bingkai((m) => { if (m.j === 'siap') siap(); if (m.j === 'periksa') { t.get(m.n)?.(m.galat); t.delete(m.n); } }); return { async tanya(j, i) { await s; return new Promise((a) => { t.set(++n, a); b.kirim({ j: 'periksa', n, jalur: j, isi: i }); }); } }; })();
    return pemeriksa.tanya(jalur, isi);
  }
  return { jalankan, periksa };
})();
