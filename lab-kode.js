// Aplikasi VS Code tiruan. Menerima A, peralatan bersama dari lab.js, dan mengembalikan gambar() dan kosongkan().
const AplikasiKode = (A) => {
  const { $, U, buat, tombol } = A, { baca, tulis, lihat, ikuti, anak, ujung, induk, catat } = Mesin;
  const draf = new Map(), isi = $('ks-isi'), kunci = (f) => f.mesin + ':' + f.jalur;
  const K = () => A.S.kode, mesin = () => A.S.mesin[A.S.kerja.mesin], akar = () => A.S.kerja.jalur;
  const pesan = (t) => { $('ks-pesan').textContent = t ?? ''; };
  let formFolder = false, bedaKini = null, paletMode = 'file', lepasTab = false;
  const bar = buat('div', undefined, 'bilah'); bar.id = 'ks-konflik'; bar.hidden = true; $('ks-editor').before(bar);

  // ---------- Pewarnaan ----------
  const KATA_JS = 'const|let|var|function|return|if|else|for|while|of|in|new|import|from|export|default|async|await|try|catch|throw|class|extends|null|undefined|true|false|typeof|this|break|continue|switch|case';
  const KATA_SQL = 'select|from|where|insert|into|values|update|set|delete|create|table|database|drop|alter|add|column|primary|key|foreign|references|not|null|auto_increment|default|order|by|group|having|join|left|inner|on|as|and|or|in|like|limit|desc|asc|use|unique|int|varchar|text|date|datetime|enum|count|sum|avg|max|min|exists|if|grant|to|identified|user|all|privileges|between|is|timestamp|current_timestamp|check';
  const POLA = {
    js: [['k', '\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/'], ['s', '\'(?:[^\'\\\\\\n]|\\\\.)*\'|"(?:[^"\\\\\\n]|\\\\.)*"|`(?:[^`\\\\]|\\\\.)*`'], ['w', `\\b(?:${KATA_JS})\\b`], ['n', '\\b\\d[\\d_.]*\\b'], ['f', '[\\w$]+(?=\\()']],
    html: [['k', '<!--[\\s\\S]*?-->'], ['w', '<\\/?[\\w!-]+|\\/?>'], ['a', '\\s[\\w-]+(?==)'], ['s', '"[^"]*"|\'[^\'\\n]*\'']],
    css: [['k', '\\/\\*[\\s\\S]*?\\*\\/'], ['a', '[\\w-]+(?=\\s*:[^{]*;)'], ['n', '#[\\da-f]{3,8}\\b|\\b\\d[\\w.%]*'], ['s', '"[^"]*"|\'[^\']*\''], ['f', '[\\w-]+(?=\\()']],
    json: [['a', '"(?:[^"\\\\]|\\\\.)*"(?=\\s*:)'], ['s', '"(?:[^"\\\\]|\\\\.)*"'], ['n', '\\b\\d[\\d.]*\\b'], ['w', '\\b(?:true|false|null)\\b']],
    yaml: [['k', '(?<=^|\\s)#.*'], ['a', '^[ \\t-]*[\\w.-]+(?=:)'], ['s', '"[^"\\n]*"|\'[^\'\\n]*\''], ['n', '\\b\\d+\\b'], ['f', '\\$\\{[^}]*\\}']],
    sql: [['k', '--\\s.*|#.*'], ['s', '\'(?:[^\'\\\\]|\\\\.)*\'|"[^"]*"'], ['w', `\\b(?:${KATA_SQL})\\b`], ['n', '\\b\\d+\\b']],
    conf: [['k', '^\\s*#.*'], ['s', '"[^"\\n]*"|\'[^\'\\n]*\''], ['f', '\\$\\w+|\\$\\{[^}]*\\}'], ['w', '^\\s*[\\w./*-]+'], ['n', '\\b\\d[\\d.]*\\b']],
    md: [['w', '^#{1,6} .*'], ['s', '`[^`]*`'], ['a', '^\\s*(?:[-*]|\\d+\\.) '], ['f', '\\*\\*[^*]+\\*\\*']],
  };
  POLA.jsx = [...POLA.js.slice(0, 2), ['a', '<\\/?[A-Za-z][\\w.]*|\\/>|<\\/?>'], ['w', `\\b(?:${KATA_JS}|type|interface|string|number|boolean|void)\\b`], ...POLA.js.slice(3)];
  const BAHASA = { jsx: ['jsx', 'JavaScript JSX'], tsx: ['jsx', 'TypeScript JSX'], ts: ['jsx', 'TypeScript'], svg: ['html', 'SVG'], js: ['js', 'JavaScript'], mjs: ['js', 'JavaScript'], html: ['html', 'HTML'], css: ['css', 'CSS'], json: ['json', 'JSON'], yml: ['yaml', 'YAML'], yaml: ['yaml', 'YAML'], sql: ['sql', 'SQL'], md: ['md', 'Markdown'] };
  const bahasa = (j) => BAHASA[ujung(j).split('.').pop()] ?? (ujung(j) === 'Dockerfile' ? ['conf', 'Dockerfile'] : ['conf', 'Plain Text']);
  const aman = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const siapPola = {};
  function warnai(teks, b) { // hasilnya selalu lewat aman(), jadi isi file tidak pernah menjadi HTML
    const P = POLA[b], r = (siapPola[b] ??= new RegExp(P.map(([, p]) => `(${p})`).join('|'), b === 'sql' ? 'gim' : 'gm')); let h = '', i = 0;
    for (const m of teks.matchAll(r)) { if (!m[0]) continue; h += aman(teks.slice(i, m.index)) + `<i class="w-${P[m.slice(1).findIndex((x) => x !== undefined)][0]}">${aman(m[0])}</i>`; i = m.index + m[0].length; }
    return h + aman(teks.slice(i));
  }

  // ---------- Masalah ----------
  const ingatMasalah = new Map(), ts = { kunci: null, m: [], jalan: false };
  // File .ts dan .tsx diperiksa oleh TypeScript asli, di belakang layar, setelah siswa berhenti mengetik sebentar
  function masalahTs(M, d, file) {
    if (!file.length || !Mesin.versiDi(M, d, 'typescript')) return []; const k = file.map(([j, x]) => j + '\0' + x).join('\0'); if (ts.kunci !== k && !ts.jalan) { ts.jalan = true; setTimeout(async () => { let m = []; try { m = await Alat.periksaTs(M, d); } catch { /* pustaka belum termuat */ } ts.jalan = false; ts.kunci = k; ts.m = m.map((g) => ({ jalur: g.jalur, baris: g.baris, pesan: g.pesan, dari: `ts(${g.kode})` })); Mesin.kabari(); }, 350); } return ts.m.filter((m) => m.jalur.startsWith(d + '/'));
  }
  function masalah() {
    const M = mesin(), d = akar(), h = [], lint = A.S.ekstensi.includes('eslint') && Mesin.versiDi(M, d, 'eslint') && baca(M, d + '/eslint.config.js') !== null;
    for (const [j, x] of Object.entries(Mesin.petaFile(M, d))) {
      if (/\/(node_modules|\.git)\//.test(j) || !/\.(m?js|jsx|json|ya?ml)$/.test(j) || /package-lock\.json$|\/dist\//.test(j)) continue;
      let s = ingatMasalah.get(j); if (s?.isi !== x) { s = { isi: x, m: [] }; if (/\.m?js$/.test(j)) { const r = s; NodeTiruan.periksa(j, x).then((g) => { if (g && ingatMasalah.get(j) === r) { r.m.push({ baris: g.baris ?? 1, pesan: g.pesan, dari: 'js' }); Mesin.kabari(); } }); } else if (j.endsWith('.jsx')) { const r = s; Halaman.pustaka('sucrase').then(() => { try { Sucrase.transform(x, { transforms: ['jsx', 'imports'], jsxRuntime: 'automatic', production: true }); } catch (e) { if (ingatMasalah.get(j) !== r) return; r.m.push({ baris: Number(e.message.match(/\((\d+):/)?.[1] ?? 1), pesan: e.message.replace(/^Error transforming [^:]*: | \(\d+:\d+\)$/g, ''), dari: 'jsx' }); Mesin.kabari(); } }).catch(() => {}); } else if (j.endsWith('.json')) { try { if (x.trim()) JSON.parse(x); } catch (e) { const p = Number(e.message.match(/position (\d+)/)?.[1] ?? 0); s.m.push({ baris: x.slice(0, p).split('\n').length, pesan: e.message.replace(/ in JSON.*/, ''), dari: 'json' }); } } else { try { Git.yaml(x); } catch (e) { s.m.push({ baris: Number(e.message.match(/line (\d+)/)?.[1] ?? 1), pesan: e.message.replace(/^line \d+: /, ''), dari: 'yaml' }); } } ingatMasalah.set(j, s); }
      h.push(...s.m.map((m) => ({ ...m, jalur: j })));
    }
    h.push(...masalahTs(M, d, Object.entries(Mesin.petaFile(M, d)).filter(([j]) => /\.tsx?$/.test(j) && !/\/(node_modules|dist)\//.test(j))));
    if (lint) { const l = Mesin.lint(M, d); if (!l.galat) h.push(...l.map((m) => ({ jalur: m.jalur, baris: m.baris, pesan: m.pesan, dari: `eslint(${m.aturan})` }))); }
    return h;
  }

  // ---------- File dan tab ----------
  const isiSimpan = (f) => baca(A.S.mesin[f.mesin], f.jalur);
  const isiKini = (f) => draf.get(kunci(f)) ?? isiSimpan(f) ?? '';
  function bukaFile(f, baris) {
    const T = K().tab; let i = T.findIndex((x) => kunci(x) === kunci(f)); if (i < 0) { T.push({ mesin: f.mesin, jalur: f.jalur, sudo: !!f.sudo }); i = T.length - 1; } else if (f.sudo) T[i].sudo = true;
    if (T.length > 8) { const k = T.findIndex((x, n) => n !== i && !draf.has(kunci(x))); if (k >= 0) { T.splice(k, 1); if (k < i) i--; } }
    bedaKini = null; pilih(i); catat(A.S, 'ed:buka:' + f.jalur); A.buka('kode'); pesan('');
    if (baris) ke(baris); if (A.sempit()) K().sisi = null;
  }
  function pilih(i) { K().aktif = i; const f = K().tab[i]; U.editor = f ? { ...f, teks: isiKini(f) } : null; if (f) { isi.value = U.editor.teks; isi.scrollTop = isi.scrollLeft = 0; isi.setSelectionRange(0, 0); } gambarIsi(); }
  function ke(baris) { const s = isi.value.split('\n'), p = s.slice(0, baris - 1).join('\n').length + (baris > 1 ? 1 : 0); isi.focus({ preventScroll: true }); isi.setSelectionRange(p, p + (s[baris - 1]?.length ?? 0)); isi.scrollTop = Math.max(0, (baris - 5) * 20); gulir(); }
  function tutup(i) { const f = K().tab[i]; draf.delete(kunci(f)); K().tab.splice(i, 1); if (i <= K().aktif) K().aktif = Math.max(0, K().aktif - 1); pilih(Math.min(K().aktif, K().tab.length - 1)); A.segarkan(); }
  function gantiTeks(teks) { U.editor.teks = teks; if (teks === (isiSimpan(U.editor) ?? '')) draf.delete(kunci(U.editor)); else draf.set(kunci(U.editor), teks); pesan(''); gambarIsi(); }
  function isikanTeks(teks) { isi.value = teks; gantiTeks(teks); }
  function simpan() {
    const f = U.editor; if (!f) return pesan('Buka file dulu.'); if (Mesin.milikSistem(f.jalur) && !f.sudo) return pesan('Izin ditolak. File sistem harus dibuka dengan sudo nano.');
    tulis(A.S.mesin[f.mesin], f.jalur, f.teks); draf.delete(kunci(f)); catat(A.S, 'ed:simpan:' + f.jalur);
    if (A.S.liveServer && f.jalur.startsWith(A.S.liveServer) && /^http:\/\/(127\.0\.0\.1|localhost):5500\//.test(U.url ?? '')) A.kunjungi(U.url, { diam: true }); else { const P = U.url && Mesin.hidup.get('laptop:' + (U.url.match(/^http:\/\/localhost:(\d+)/)?.[1] ?? '')); if (P?.vite && f.jalur.startsWith(P.dir + '/')) A.kunjungi(U.url, { diam: true }); }
    A.segarkan(); pesan('Tersimpan: ' + ujung(f.jalur));
  }
  function gambarIsi() {
    const f = U.editor; $('ks-editor').hidden = !f || !!bedaKini; $('ks-beda').hidden = !bedaKini; $('ks-sambut').hidden = !!f || !!bedaKini; $('ks-simpan').disabled = !f; bar.hidden = true; if (!f) { isi.value = ''; $('ks-bahasa').textContent = ''; $('ks-pos').textContent = ''; return; }
    const [b, nama] = bahasa(f.jalur); $('ks-warna').innerHTML = warnai(f.teks, b) + '\n'; $('ks-bahasa').textContent = nama;
    const salah = new Set(daftarMasalah.filter((m) => m.jalur === f.jalur && f.mesin === A.S.kerja.mesin).map((m) => m.baris)), n = f.teks.split('\n').length;
    $('ks-nomor').replaceChildren(...Array.from({ length: n }, (_, i) => buat('span', i + 1, salah.has(i + 1) ? 'salah' : undefined))); posisi(); gulir();
    if (/^<<<<<<< [\s\S]*?^=======$[\s\S]*?^>>>>>>> /m.test(f.teks) && !bedaKini) { const ambil = (cara) => () => { isikanTeks(f.teks.replace(/^<<<<<<< [^\n]*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> [^\n]*\n?/m, (_, a, c) => (cara === 'a' ? a : cara === 'b' ? c : a + c))); A.segarkan(); }; bar.replaceChildren(buat('p', 'Merge conflict'), tombol('Accept Current Change', ambil('a')), tombol('Accept Incoming Change', ambil('b')), tombol('Accept Both Changes', ambil('ab'))); bar.hidden = false; }
  }
  const gulir = () => { $('ks-warna').style.transform = `translate(${-isi.scrollLeft}px,${-isi.scrollTop}px)`; $('ks-nomor').style.transform = `translateY(${-isi.scrollTop}px)`; };
  const posisi = () => { const s = isi.value.slice(0, isi.selectionStart).split('\n'); $('ks-pos').textContent = U.editor ? `Ln ${s.length}, Col ${s.at(-1).length + 1}` : ''; };
  isi.addEventListener('scroll', gulir); isi.addEventListener('keyup', posisi); isi.addEventListener('click', posisi);
  isi.addEventListener('input', () => { gantiTeks(isi.value); A.segarkan(); });
  const sisip = (t) => { if (!document.execCommand('insertText', false, t)) { isi.setRangeText(t, isi.selectionStart, isi.selectionEnd, 'end'); isi.dispatchEvent(new Event('input')); } };
  isi.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { lepasTab = true; return; }
    if (e.key === 'Tab' && !e.shiftKey && !lepasTab) { e.preventDefault(); sisip('  '); } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { const s = isi.value.slice(0, isi.selectionStart).split('\n').at(-1).match(/^\s*/)[0]; if (s) { e.preventDefault(); sisip('\n' + s); } }
    if (e.key !== 'Shift') lepasTab = false;
  });
  $('ks-simpan').addEventListener('click', simpan);

  // ---------- Pohon file ----------
  function gambarPohon() {
    const M = mesin(), d = akar(), B = K().buka, wadah = [];
    const pilihan = [...new Set([d, ...anak(M, Mesin.RUMAH).map((n) => Mesin.RUMAH + '/' + n).filter((j) => lihat(M, j)?.t === 'd' && !ujung(j).startsWith('.'))])];
    $('ks-folder').replaceChildren(...pilihan.map((j) => { const o = buat('option', ujung(j)); o.value = j; return o; })); $('ks-folder').value = d;
    const isiDir = (j, dalam) => { const n = anak(M, j).filter((x) => x !== '.git').map((x) => [x, j + '/' + x]), dir = ([, p]) => ikuti(M, p)?.t === 'd'; for (const [x, p] of [...n.filter(dir), ...n.filter((y) => !dir(y))]) { const li = buat('li'), folder = dir([x, p]), r = p.slice(d.length + 1), terbuka = B[r] ?? !['node_modules', 'dist'].includes(x), b = buat('button', x); b.type = 'button'; b.style.paddingLeft = 8 + dalam * 12 + 'px'; const ubah = statusGit.get(r); if (ubah) { b.classList.add('git-' + ubah); b.append(buat('small', { baru: 'U', ubah: 'M', siap: 'A', konflik: '!' }[ubah])); }
      if (folder) { b.classList.add('folder'); b.setAttribute('aria-expanded', terbuka); b.addEventListener('click', () => { B[r] = !terbuka; A.segarkan(); }); } else { b.dataset.file = p; b.dataset.jenis = ujung(p).split('.').pop(); if (draf.has(A.S.kerja.mesin + ':' + p)) b.classList.add('kotor'); if (U.editor?.jalur === p && U.editor.mesin === A.S.kerja.mesin) b.classList.add('aktif'); b.addEventListener('click', () => { bukaFile({ mesin: A.S.kerja.mesin, jalur: p }); A.segarkan(); }); } li.append(b); wadah.push(li); if (folder && terbuka) isiDir(p, dalam + 1); } };
    if (ikuti(M, d)?.t === 'd') isiDir(d, 0); $('ks-pohon').replaceChildren(...(wadah.length ? wadah : [buat('li', 'Folder ini masih kosong.')]));
  }
  function gantiFolder(jalur, m = 'laptop') { A.S.kerja = { mesin: m, jalur }; K().tab = K().tab.filter((f) => f.mesin === m && f.jalur.startsWith(jalur + '/')); K().aktif = 0; bedaKini = null; K().buka = {}; pilih(K().tab.length ? 0 : -1); catat(A.S, 'ed:folder:' + jalur); }
  $('ks-folder').addEventListener('change', () => { gantiFolder($('ks-folder').value, A.S.kerja.mesin); A.segarkan(); });
  const bukaForm = (f) => { formFolder = f; $('ks-form').hidden = false; $('ks-nama').setAttribute('aria-label', f ? 'Nama folder baru' : 'Nama file baru'); $('ks-nama').focus({ preventScroll: true }); A.sorot(); };
  $('ks-baru').addEventListener('click', () => bukaForm(false)); $('ks-baru-folder').addEventListener('click', () => bukaForm(true));
  $('ks-form').addEventListener('submit', (e) => {
    e.preventDefault(); const n = $('ks-nama').value.trim().replace(/\/$/, ''); if (!/^[\w.-]+(\/[\w.-]+)*$/.test(n)) return pesan('Nama hanya boleh huruf, angka, titik, strip, dan garis bawah.');
    const j = `${akar()}/${n}`; $('ks-nama').value = ''; $('ks-form').hidden = true; if (formFolder) Mesin.folder(mesin(), j); else { if (!lihat(mesin(), j)) tulis(mesin(), j, ''); bukaFile({ mesin: A.S.kerja.mesin, jalur: j }); } A.segarkan();
  });

  // ---------- Panel samping ----------
  for (const b of $('ks-batang').querySelectorAll('[data-sisi]')) b.addEventListener('click', () => { K().sisi = K().sisi === b.dataset.sisi ? null : b.dataset.sisi; catat(A.S, 'ks:sisi:' + K().sisi); if (K().sisi === 'cari') setTimeout(() => $('ks-cari').focus({ preventScroll: true })); A.segarkan(); });
  function gambarCari() {
    const q = $('ks-cari').value, h = []; if (q.length > 1) for (const [j, x] of Object.entries(Mesin.petaFile(mesin(), akar()))) { if (/\/(node_modules|\.git)\//.test(j) || j.endsWith('package-lock.json')) continue; x.split('\n').forEach((b, i) => { if (h.length < 60 && b.toLowerCase().includes(q.toLowerCase())) h.push([j, i + 1, b.trim()]); }); }
    $('ks-temu').replaceChildren(buat('p', q.length > 1 ? `${h.length} hasil` : 'Mencari di semua file proyek.'), ...h.map(([j, n, b]) => { const t = tombol(b.slice(0, 80), () => { bukaFile({ mesin: A.S.kerja.mesin, jalur: j }, n); A.segarkan(); }); t.prepend(buat('small', `${j.slice(akar().length + 1)}:${n}`)); return t; }));
  }
  $('ks-cari').addEventListener('input', () => { gambarCari(); if ($('ks-cari').value.length > 1) { catat(A.S, 'ks:cari:' + $('ks-cari').value); A.segarkan(); } });
  const EKSTENSI = [['eslint', 'ESLint', 'Menandai pola kode yang berbahaya atau keliru saat Anda mengetik.'], ['live', 'Live Server', 'Menjalankan server kecil untuk halaman HTML dan memuat ulang browser setiap kali Anda menyimpan.']];
  function gambarEkstensi() { $('ks-ekstensi').replaceChildren(...EKSTENSI.map(([id, n, k]) => { const ada = A.S.ekstensi.includes(id), li = buat('li'), b = tombol(ada ? 'Uninstall' : 'Install', () => { if (ada) { A.S.ekstensi = A.S.ekstensi.filter((x) => x !== id); if (id === 'live') A.S.liveServer = null; } else A.S.ekstensi.push(id); A.segarkan(); }); b.dataset.ekstensi = id; li.append(buat('strong', n), buat('p', k), b); return li; })); }

  const statusGit = new Map();
  function bacaGit() { statusGit.clear(); const s = Git.status(A.S, mesin(), akar()); if (s) { for (const x of s.siap) statusGit.set(x.j, 'siap'); for (const x of s.belum) statusGit.set(x.j, 'ubah'); for (const j of s.asing) statusGit.set(j, 'baru'); for (const j of s.konflik) statusGit.set(j, 'konflik'); } return s; }
  const git = async (c) => { const h = await A.diam(c, akar(), A.S.kerja.mesin); A.segarkan(); const b = h.teks.split('\n').filter((x) => x.trim()); pesan(h.kode ? b.find((x) => /^(fatal|error|remote: error)| ! /.test(x)) ?? b[0] : ''); return h; };
  const petik = (s) => "'" + s.replaceAll("'", `'"'"'`) + "'";
  function gambarGit(s) {
    const w = $('ks-git'), lama = $('ks-git-pesan')?.value ?? '', fokus = document.activeElement?.id === 'ks-git-pesan'; if (!s) { const b = tombol('Initialize Repository', () => git('git init')); b.id = 'ks-git-init'; w.replaceChildren(buat('p', 'Folder ini belum dilacak Git.'), b); return; }
    const p = buat('textarea'); p.id = 'ks-git-pesan'; p.rows = 2; p.placeholder = 'Message'; p.setAttribute('aria-label', 'Pesan commit'); p.value = lama; const c = tombol('Commit', async () => { if (!p.value.trim()) { pesan('Tulis pesan commit dulu.'); return; } if (!s.siap.length && !s.R.gabung) await git('git add .'); const h = await git(`git commit -m ${petik(p.value.trim())}`); if (!h.kode) { $('ks-git-pesan').value = ''; } }, 'utama'); c.id = 'ks-git-commit';
    const daftar = (judul, x, aksi, tanda, nama) => (x.length ? [buat('h4', `${judul} (${x.length})`), ...x.map(({ j, k }) => { const d = buat('div', undefined, 'ks-ubah'), b = tombol(ujung(j), () => { bukaBeda(j, judul.startsWith('Staged')); A.segarkan(); }); b.title = j; b.append(buat('small', { baru: 'U', ubah: 'M', hapus: 'D', konflik: '!' }[k])); const t = tombol(tanda, () => git(`git ${aksi} ${petik(j)}`)); t.setAttribute('aria-label', `${nama} ${j}`); d.append(b, t); return d; })] : []);
    const ubah = [...s.konflik.map((j) => ({ j, k: 'konflik' })), ...s.belum, ...s.asing.map((j) => ({ j, k: 'baru' }))], R = s.R, L = R.lacak[s.cabang], h = Git.kepalaHash(R), sinkron = R.remote.origin && h ? (!L ? ['Publish Branch', `git push -u origin ${s.cabang}`] : R.jauh[L] !== h ? ['Sync Changes', 'git pull && git push'] : null) : null;
    w.replaceChildren(p, c, ...(sinkron ? [Object.assign(tombol(sinkron[0], () => git(sinkron[1])), { id: 'ks-git-sinkron' })] : []), ...daftar('Staged Changes', s.siap, 'restore --staged', '−', 'Unstage'), ...daftar('Changes', ubah, 'add', '+', 'Stage'), ...(ubah.length || s.siap.length ? [] : [buat('p', 'Tidak ada perubahan.')])); if (fokus) p.focus({ preventScroll: true });
  }
  function bukaBeda(j, siap) { bedaKini = { j, siap }; if (A.sempit()) K().sisi = null; }
  function gambarBeda(s) { if (!bedaKini || !s) { bedaKini = null; return; } const { j, siap } = bedaKini, lama = siap ? Git.pohon(s.R, Git.kepalaHash(s.R))[j] : s.R.indeks[j], baru = siap ? s.R.indeks[j] : baca(mesin(), akar() + '/' + j); $('ks-beda').replaceChildren(buat('p', `${j} (${siap ? 'Index' : 'Working Tree'})`), A.gambarBeda(Git.potongan(Git.beda(lama ?? '', baru ?? '')))); }

  // ---------- Panel bawah dan status ----------
  let daftarMasalah = [];
  function panel(p) { K().panel = K().panel === p ? null : p; if (K().panel === 'terminal') { A.tempatTerminal('kode'); catat(A.S, 'app:terminal'); setTimeout(() => $('term-in').focus({ preventScroll: true })); } A.segarkan(); }
  for (const b of $('ks-panel-tab').querySelectorAll('[data-panel]')) b.addEventListener('click', () => { if (K().panel !== b.dataset.panel) panel(b.dataset.panel); });
  $('ks-panel-tutup').addEventListener('click', () => panel(K().panel)); $('ks-hitung').addEventListener('click', () => panel('masalah')); $('ks-buka-term').addEventListener('click', () => panel('terminal'));
  $('ks-live').addEventListener('click', hidupkanLive);
  function hidupkanLive() { const S = A.S; if (S.liveServer) { S.liveServer = null; A.segarkan(); return; } S.liveServer = akar(); catat(S, 'live:jalan'); const f = U.editor?.jalur, r = f?.endsWith('.html') && f.startsWith(akar() + '/') ? f.slice(akar().length + 1) : lihat(mesin(), akar() + '/index.html') ? 'index.html' : lihat(mesin(), akar() + '/public/index.html') ? 'public/index.html' : ''; A.buka('browser'); A.kunjungi(`http://127.0.0.1:5500/${r}`); A.segarkan(); }

  // ---------- Palet perintah ----------
  const perintah = () => [['File: Save', simpan], ['Terminal: Create New Terminal', () => { if (K().panel !== 'terminal') panel('terminal'); A.tabTerminal(); }], ['View: Toggle Terminal', () => panel('terminal')], ['View: Problems', () => panel('masalah')], ['Git: Initialize Repository', () => git('git init')], ['Git: Stage All Changes', () => git('git add .')], ['Git: Push', () => git('git push')], ['Git: Pull', () => git('git pull')], ['Git: Create Branch...', () => palet('cabang')], ['Git: Checkout to...', () => palet('pindah')], ...(A.S.ekstensi.includes('live') ? [['Live Server: Open with Live Server', hidupkanLive]] : []), ['File: Delete Active File', () => { if (!U.editor || Mesin.milikSistem(U.editor.jalur)) return; const f = U.editor; delete A.S.mesin[f.mesin].berkas[f.jalur]; tutup(K().aktif); }]];
  function palet(m) { paletMode = m; $('ks-palet').hidden = false; const i = $('ks-palet-in'); i.value = m === 'perintah' ? '>' : ''; i.placeholder = { file: 'Search files by name', cabang: 'Branch name', pindah: 'Select a branch' }[m] ?? ''; gambarPalet(); i.focus({ preventScroll: true }); }
  const tutupPalet = () => { $('ks-palet').hidden = true; };
  function gambarPalet() {
    const v = $('ks-palet-in').value, cocok = (n, q) => n.toLowerCase().includes(q.trim().toLowerCase()); let h;
    if (v.startsWith('>')) h = perintah().filter(([n]) => cocok(n, v.slice(1))); else if (paletMode === 'cabang') h = v.trim() ? [[`Create branch "${v.trim()}"`, () => git(`git switch -c ${petik(v.trim())}`)]] : []; else if (paletMode === 'pindah') { const s = bacaGit(); h = Object.keys({ ...s?.R.jauh, ...s?.R.cabang }).filter((n) => cocok(n, v)).map((n) => [n, () => git(`git switch ${n}`)]); h.push(['+ Create new branch...', () => palet('cabang')]); } else h = Object.keys(Mesin.petaFile(mesin(), akar())).filter((j) => !/\/(node_modules|\.git)\//.test(j) && cocok(j.slice(akar().length + 1), v)).map((j) => [j.slice(akar().length + 1), () => bukaFile({ mesin: A.S.kerja.mesin, jalur: j })]);
    $('ks-palet-isi').replaceChildren(...h.slice(0, 12).map(([n, f]) => { const li = buat('li'); li.append(tombol(n, () => { tutupPalet(); f(); A.segarkan(); })); return li; }));
  }
  $('ks-palet-in').addEventListener('input', gambarPalet);
  $('ks-palet-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('ks-palet-isi').querySelector('button')?.click(); } if (e.key === 'Escape') { tutupPalet(); isi.focus({ preventScroll: true }); } if (e.key === 'ArrowDown') { e.preventDefault(); $('ks-palet-isi').querySelector('button')?.focus(); } });
  $('ks-palet').addEventListener('keydown', (e) => { if (e.key === 'Escape') tutupPalet(); if (e.target.tagName === 'BUTTON' && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const b = [...$('ks-palet-isi').querySelectorAll('button')]; (b[b.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1)] ?? $('ks-palet-in')).focus(); } });
  $('ks-palet').addEventListener('focusout', (e) => { if (e.relatedTarget && !$('ks-palet').contains(e.relatedTarget)) tutupPalet(); });
  $('ks-cabang').addEventListener('click', () => palet('pindah'));
  $('j-kode').addEventListener('keydown', (e) => { if (!(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); const f = k === 's' ? simpan : k === 'p' ? () => palet(e.shiftKey ? 'perintah' : 'file') : k === 'b' ? () => { K().sisi = K().sisi ? null : 'file'; A.segarkan(); } : k === '`' ? () => panel('terminal') : null; if (f) { e.preventDefault(); f(); } });

  function gambar() {
    const T = K().tab; for (let i = T.length - 1; i >= 0; i--) if (isiSimpan(T[i]) === null && !draf.has(kunci(T[i])) && T[i].ada) { T.splice(i, 1); if (K().aktif >= i) pilih(Math.max(0, K().aktif - 1)); } for (const f of T) if (isiSimpan(f) !== null) f.ada = true;
    const f = U.editor; if (f && !draf.has(kunci(f)) && isiSimpan(f) !== null && isiSimpan(f) !== f.teks) { f.teks = isiSimpan(f); isi.value = f.teks; }
    daftarMasalah = masalah(); const s = bacaGit(), sisi = K().sisi; $('ks-sisi').hidden = !sisi; for (const n of ['file', 'cari', 'git', 'ekstensi']) $('ks-s-' + n).hidden = sisi !== n; for (const b of $('ks-batang').children) b.classList.toggle('aktif', b.dataset.sisi === sisi);
    if (sisi === 'file') gambarPohon(); if (sisi === 'cari') gambarCari(); if (sisi === 'git') gambarGit(s); if (sisi === 'ekstensi') gambarEkstensi(); const ubah = s ? s.siap.length + s.belum.length + s.asing.length + s.konflik.length : 0; $('ks-lencana').hidden = !ubah; $('ks-lencana').textContent = ubah;
    $('ks-tab-isi').replaceChildren(...T.map((x, i) => { const d = buat('div', undefined, i === K().aktif && !bedaKini ? 'aktif' : ''), b = tombol((x.mesin === 'server' ? 'server: ' : '') + ujung(x.jalur) + (draf.has(kunci(x)) ? ' ●' : ''), () => { bedaKini = null; pilih(i); A.segarkan(); }), t = tombol('×', () => tutup(i)); b.title = x.jalur; t.setAttribute('aria-label', 'Tutup ' + ujung(x.jalur)); d.append(b, t); return d; }));
    gambarBeda(s); gambarIsi(); $('ks-cabang').hidden = !s; $('ks-cabang').textContent = s ? (s.cabang ?? 'detached') + (ubah ? '*' : '') : ''; $('ks-hitung').textContent = `${daftarMasalah.length} masalah`; $('ks-hitung').classList.toggle('ada', daftarMasalah.length > 0); $('ks-live').hidden = !A.S.ekstensi.includes('live'); $('ks-live').textContent = A.S.liveServer ? 'Port: 5500' : 'Go Live';
    $('ks-panel').hidden = !K().panel; $('ks-masalah').hidden = K().panel !== 'masalah'; $('ks-term').hidden = K().panel !== 'terminal'; for (const b of $('ks-panel-tab').querySelectorAll('[data-panel]')) b.classList.toggle('aktif', b.dataset.panel === K().panel);
    $('ks-masalah').replaceChildren(...(daftarMasalah.length ? daftarMasalah.slice(0, 40).map((m) => { const li = buat('li'), b = tombol(m.pesan, () => { bukaFile({ mesin: A.S.kerja.mesin, jalur: m.jalur }, m.baris); A.segarkan(); }); b.append(buat('small', `${m.dari}  ${m.jalur.slice(akar().length + 1)}:${m.baris}`)); li.append(b); return li; }) : [buat('li', 'Tidak ada masalah yang ditemukan.')]));
  }
  const kosongkan = () => { draf.clear(); ingatMasalah.clear(); bedaKini = null; $('ks-form').hidden = true; $('ks-cari').value = ''; tutupPalet(); pesan(''); pilih(K().tab.length ? K().aktif : -1); };
  return { gambar, kosongkan, bukaFile, gantiFolder, isikanTeks, warnai, bahasa, kotor: () => U.editor && draf.has(kunci(U.editor)) };
};
