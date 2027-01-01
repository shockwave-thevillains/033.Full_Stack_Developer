// Git dan GitHub tiruan: komit, cabang, penggabungan tiga arah, pull request, Actions, dan peringatan keamanan.
const Git = (() => {
  const acak = (n) => [...crypto.getRandomValues(new Uint8Array(n / 2))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const pendek = (h) => h.slice(0, 7);
  const kunci = (M, d) => `${M.nama}:${d}`;
  const PENDUKUNG = /(^|\/)(package-lock\.json)$/;

  // ---------- Membandingkan dan menggabungkan teks ----------
  const pecah = (s) => (s === '' ? [] : s.replace(/\n$/, '').split('\n'));
  // Pasangan baris yang sama di a dan b (LCS). File lab kecil, jadi tabel biasa sudah cukup.
  function sama(a, b) {
    const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const h = []; let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { h.push([i++, j++]); } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    return h;
  }
  function beda(x, y) { // → [{j:' '|'-'|'+', t, a, b}]
    const a = pecah(x), b = pecah(y), h = []; let i = 0, j = 0;
    for (const [p, q] of [...sama(a, b), [a.length, b.length]]) { while (i < p) h.push({ j: '-', t: a[i], a: ++i }); while (j < q) h.push({ j: '+', t: b[j], b: ++j }); if (i < a.length) h.push({ j: ' ', t: a[i], a: ++i, b: ++j }); }
    return h;
  }
  function potongan(d, sekitar = 3) { // baris beda → potongan @@
    const h = []; let k = null;
    d.forEach((x, i) => { if (!d.slice(Math.max(0, i - sekitar), i + sekitar + 1).some((y) => y.j !== ' ')) { k = null; return; } if (!k) h.push(k = []); k.push(x); });
    return h.map((b) => { const A = b.filter((x) => x.a), B = b.filter((x) => x.b); return { kepala: `@@ -${A[0]?.a ?? 0}${A.length !== 1 ? ',' + A.length : ''} +${B[0]?.b ?? 0}${B.length !== 1 ? ',' + B.length : ''} @@`, baris: b }; });
  }
  const teksBeda = (j, x, y) => [`diff --git a/${j} b/${j}`, ...(x === undefined ? ['new file mode 100644', '--- /dev/null', `+++ b/${j}`] : y === undefined ? ['deleted file mode 100644', `--- a/${j}`, '+++ /dev/null'] : [`--- a/${j}`, `+++ b/${j}`]), ...potongan(beda(x ?? '', y ?? '')).flatMap((p) => [p.kepala, ...p.baris.map((b) => b.j + b.t)])];
  // Penggabungan tiga arah: o = leluhur, a = milik kita, b = milik mereka
  function gabung3(o, a, b, namaB) {
    if (a === b || b === o) return { isi: a, konflik: false }; if (a === o) return { isi: b, konflik: false };
    const O = pecah(o ?? ''), A = pecah(a ?? ''), B = pecah(b ?? ''), sa = new Map(sama(O, A)), sb = new Map(sama(O, B)), h = []; let i = 0, p = 0, q = 0, konflik = false;
    const jangkar = []; for (let k = 0; k < O.length; k++) if (sa.has(k) && sb.has(k)) jangkar.push([k, sa.get(k), sb.get(k)]);
    for (const [k, x, y] of [...jangkar, [O.length, A.length, B.length]]) {
      const o1 = O.slice(i, k).join('\n'), a1 = A.slice(p, x), b1 = B.slice(q, y), at = a1.join('\n'), bt = b1.join('\n');
      if (at === bt || bt === o1 && a1.length + b1.length + k - i) h.push(...a1); else if (at === o1) h.push(...b1); else { konflik = true; h.push('<<<<<<< HEAD', ...a1, '=======', ...b1, `>>>>>>> ${namaB}`); }
      if (k < O.length) h.push(O[k]); i = k + 1; p = x + 1; q = y + 1;
    }
    return { isi: h.length ? h.join('\n') + '\n' : '', konflik };
  }

  // ---------- Repo ----------
  function cari(S, M, cwd) { for (let d = cwd; ; d = Mesin.induk(d)) { if (S.git[kunci(M, d)]) return { R: S.git[kunci(M, d)], d }; if (d === '/') return null; } }
  const kepalaHash = (R) => (R.HEAD.lepas ? R.HEAD.lepas : R.cabang[R.HEAD.nama]);
  const pohon = (R, h) => (h ? R.komit[h].pohon : {});
  function diabaikan(M, d) {
    const pola = (Mesin.baca(M, d + '/.gitignore') ?? '').split('\n').map((b) => b.trim()).filter((b) => b && !b.startsWith('#')).map((b) => ({ bukan: b.startsWith('!'), p: b.replace(/^!/, '').replace(/\/$/, ''), akar: b.replace(/^!/, '').startsWith('/') }));
    const cocok = (p, n) => new RegExp('^' + p.replace(/^\//, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$').test(n);
    return (j) => { let a = false; for (const x of pola) { const b = j.split('/'); if (x.p.replace(/^\//, '').includes('/') || x.akar ? b.some((_, i) => cocok(x.p, b.slice(0, i + 1).join('/'))) : b.some((n) => cocok(x.p, n))) a = !x.bukan; } return a; };
  }
  function kerja(R, M, d) { // isi folder kerja tanpa .git dan yang diabaikan
    const abai = diabaikan(M, d), h = {};
    for (const [j, isi] of Object.entries(Mesin.petaFile(M, d))) { const r = j.slice(d.length + 1); if (!r.startsWith('.git/') && (r in R.indeks || !abai(r))) h[r] = isi; }
    return h;
  }
  const bandingkan = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort().filter((j) => a[j] !== b[j]).map((j) => ({ j, k: !(j in a) ? 'baru' : !(j in b) ? 'hapus' : 'ubah' }));
  function status(S, M, d) {
    const R = S.git[kunci(M, d)]; if (!R) return null; const W = kerja(R, M, d), konflik = R.gabung?.konflik ?? [];
    const siap = bandingkan(pohon(R, kepalaHash(R)), R.indeks).filter((x) => !konflik.includes(x.j)), semua = bandingkan(R.indeks, W).filter((x) => !konflik.includes(x.j));
    return { R, cabang: R.HEAD.nama ?? null, siap, belum: semua.filter((x) => x.k !== 'baru'), asing: semua.filter((x) => x.k === 'baru').map((x) => x.j), konflik };
  }
  function tuang(R, M, d, lama, baru) { // mengubah folder kerja dari satu pohon ke pohon lain
    for (const j of Object.keys(lama)) if (!(j in baru)) delete M.berkas[d + '/' + j];
    for (const [j, isi] of Object.entries(baru)) if (Mesin.baca(M, d + '/' + j) !== isi) Mesin.tulis(M, d + '/' + j, isi);
    R.indeks = { ...baru };
  }
  function tambah(S, M, d, pola) { // pola: daftar jalur relatif, '' berarti semua
    const R = S.git[kunci(M, d)], W = kerja(R, M, d);
    for (const p of pola) { const di = (j) => p === '' || j === p || j.startsWith(p + '/'); for (const [j, isi] of Object.entries(W)) if (di(j)) R.indeks[j] = isi; for (const j of Object.keys(R.indeks)) if (di(j) && !(j in W)) delete R.indeks[j]; if (R.gabung) R.gabung.konflik = R.gabung.konflik.filter((j) => !di(j)); }
  }
  const baruKomit = (R, pohonnya, pesan, induk, penulis) => { const h = acak(40); R.komit[h] = { induk, pohon: { ...pohonnya }, pesan, penulis, waktu: Date.now() }; return h; };
  function komit(S, M, d, pesan) {
    const R = S.git[kunci(M, d)], h0 = kepalaHash(R), h = baruKomit(R, R.indeks, pesan, [h0, R.gabung?.hash].filter(Boolean), S.identitas.name);
    if (R.HEAD.lepas) R.HEAD.lepas = h; else R.cabang[R.HEAD.nama] = h; R.gabung = null; Mesin.catat(S, 'git:commit:' + pesan); return h;
  }
  function leluhur(R, h) { const k = new Set(), s = [h]; while (s.length) { const x = s.pop(); if (!x || k.has(x)) continue; k.add(x); s.push(...(R.komit[x]?.induk ?? [])); } return k; }
  function pangkal(R, a, b) { const A = leluhur(R, a); return [...leluhur(R, b)].filter((h) => A.has(h)).sort((x, y) => leluhur(R, y).size - leluhur(R, x).size)[0]; }
  function gabungPohon(R, a, b, namaB) {
    const o = pohon(R, pangkal(R, a, b)), A = pohon(R, a), B = pohon(R, b), h = {}, konflik = [];
    for (const j of new Set([...Object.keys(o), ...Object.keys(A), ...Object.keys(B)])) {
      if (A[j] === B[j] || B[j] === o[j]) { if (j in A) h[j] = A[j]; continue; } if (A[j] === o[j]) { if (j in B) h[j] = B[j]; continue; }
      if (PENDUKUNG.test(j)) { h[j] = B[j] ?? A[j]; continue; }
      const g = gabung3(o[j] ?? '', A[j] ?? '', B[j] ?? '', namaB); h[j] = g.isi; if (g.konflik) konflik.push(j);
    }
    return { pohon: h, konflik };
  }
  const urutKomit = (R, h) => [...leluhur(R, h)].map((x) => [x, R.komit[x]]).sort((a, b) => b[1].waktu - a[1].waktu || (b[1].induk.includes(a[0]) ? 1 : -1));
  const statKomit = (lama, baru) => { const u = bandingkan(lama, baru); let p = 0, m = 0; for (const { j } of u) for (const b of beda(lama[j] ?? '', baru[j] ?? '')) { if (b.j === '+') p++; if (b.j === '-') m++; } return { u, teks: ` ${u.length} file${u.length !== 1 ? 's' : ''} changed${p ? `, ${p} insertion${p > 1 ? 's' : ''}(+)` : ''}${m ? `, ${m} deletion${m > 1 ? 's' : ''}(-)` : ''}` }; };
  const buatRepo = (S, M, d) => { S.git[kunci(M, d)] = { cabang: {}, HEAD: { nama: 'main' }, komit: {}, indeks: {}, remote: {}, jauh: {}, lacak: {}, gabung: null }; Mesin.tulis(M, d + '/.git/HEAD', 'ref: refs/heads/main\n'); return S.git[kunci(M, d)]; };
  const namaRemote = (url) => url?.match(/github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/)?.[1];
  const salinKomit = (dari, ke, h) => { for (const x of leluhur(dari, h)) ke.komit[x] ??= dari.komit[x]; };

  // ---------- Perintah git ----------
  async function perintah(x, a, salah) {
    const { S, t, M, cetak } = x; const [c, ...b] = a; const opsi = b.filter((y) => y.startsWith('-')), isi = b.filter((y) => !y.startsWith('-'));
    S.identitas ??= {};
    if (!c || c === 'help') return salah('usage: git <command> [<args>]', 'Lab ini mengenal: init, clone, config, status, add, commit, log, show, diff, branch, switch, checkout, merge, restore, rm, remote, fetch, pull, push');
    if (c === '--version' || c === 'version') { cetak('git version 2.43.0'); return false; }
    if (c === 'config') { const k = isi[0]?.replace('user.', ''); if (opsi.includes('--list') || opsi.includes('-l')) { cetak(...Object.entries(S.identitas).map(([n, v]) => `user.${n}=${v}`)); return false; } if (!/^user\.(name|email)$/.test(isi[0] ?? '')) { if (/^init\.defaultBranch$/i.test(isi[0] ?? '')) return false; return salah('Lab ini mengenal: git config --global user.name "Nama" dan user.email'); } if (isi[1] === undefined) { if (S.identitas[k]) cetak(S.identitas[k]); return !S.identitas[k]; } S.identitas[k] = isi[1]; return false; }
    if (c === 'init') { if (S.git[kunci(M, t.cwd)]) { cetak(`Reinitialized existing Git repository in ${t.cwd}/.git/`); return false; } buatRepo(S, M, t.cwd); cetak(`Initialized empty Git repository in ${t.cwd}/.git/`); return false; }
    if (c === 'clone') { const n = namaRemote(isi[0]), G = S.github.repo[n]; if (!G) return salah(`Cloning into '${isi[0]?.split('/').pop().replace('.git', '')}'...`, 'remote: Repository not found.', `fatal: repository '${isi[0]}' not found`); const d = Mesin.rapikan(isi[1] ?? n.split('/')[1], t.cwd); if (Mesin.anak(M, d).length) return salah(`fatal: destination path '${Mesin.ujung(d)}' already exists and is not an empty directory.`); const R = buatRepo(S, M, d); R.remote.origin = isi[0]; cetak(`Cloning into '${Mesin.ujung(d)}'...`); if (G.cabang[G.utama]) { for (const h of Object.values(G.cabang)) salinKomit(G, R, h); R.jauh = { ...G.cabang }; R.HEAD = { nama: G.utama }; R.cabang[G.utama] = G.cabang[G.utama]; R.lacak[G.utama] = G.utama; tuang(R, M, d, {}, pohon(R, G.cabang[G.utama])); cetak('Receiving objects: 100%, done.'); } else cetak('warning: You appear to have cloned an empty repository.'); return false; }
    const k = cari(S, M, t.cwd); if (!k) return salah('fatal: not a git repository (or any of the parent directories): .git');
    const { R, d } = k, rel = (n) => { const j = Mesin.rapikan(n, t.cwd); return j === d ? '' : j.slice(d.length + 1); }, cabangKini = R.HEAD.nama, h0 = kepalaHash(R);
    const tuju = (n) => (n === 'HEAD' ? h0 : /^HEAD~\d*$/.test(n) ? [...Array(Number(n.slice(5) || 1))].reduce((h) => R.komit[h]?.induk[0], h0) : R.cabang[n] ?? (n.startsWith('origin/') ? R.jauh[n.slice(7)] : Object.keys(R.komit).find((h) => n.length >= 4 && h.startsWith(n))));
    const KATA = { baru: 'new file:   ', ubah: 'modified:   ', hapus: 'deleted:    ' };
    const kotor = () => { const s = status(S, M, d); return [...s.siap, ...s.belum].map((y) => y.j); };
    const pindah = (nama, h) => { const mau = pohon(R, h), kini = pohon(R, h0), rusak = kotor().filter((j) => mau[j] !== kini[j]); if (rusak.length) return salah('error: Your local changes to the following files would be overwritten by checkout:', ...rusak.map((j) => '\t' + j), 'Please commit your changes or stash them before you switch branches.', 'Aborting'); const simpan = Object.fromEntries(kotor().map((j) => [j, [Mesin.baca(M, d + '/' + j), R.indeks[j]]])); tuang(R, M, d, { ...kini }, { ...mau }); for (const [j, [w, i]] of Object.entries(simpan)) { if (w === null) delete M.berkas[d + '/' + j]; else Mesin.tulis(M, d + '/' + j, w); if (i === undefined) delete R.indeks[j]; else R.indeks[j] = i; } R.HEAD = { nama }; Mesin.tulis(M, d + '/.git/HEAD', `ref: refs/heads/${nama}\n`); return false; };
    const gabungkan = (h, nama) => {
      if (leluhur(R, h0).has(h)) { cetak('Already up to date.'); return false; }
      if (!h0 || leluhur(R, h).has(h0)) { const u = kotor().filter((j) => pohon(R, h)[j] !== pohon(R, h0)[j]); if (u.length) return salah('error: Your local changes to the following files would be overwritten by merge:', ...u.map((j) => '\t' + j), 'Aborting'); const st = statKomit(pohon(R, h0), pohon(R, h)); cetak(`Updating ${pendek(h0 ?? h)}..${pendek(h)}`, 'Fast-forward', ...st.u.map((y) => ` ${y.j}`), st.teks); R.cabang[cabangKini] = h; tuang(R, M, d, pohon(R, h0), pohon(R, h)); return false; }
      if (kotor().length) return salah('error: Your local changes to the following files would be overwritten by merge:', ...kotor().map((j) => '\t' + j), 'Please commit your changes or stash them before you merge.', 'Aborting');
      if (!S.identitas.name) return salah('fatal: unable to auto-detect email address');
      const g = gabungPohon(R, h0, h, nama); tuang(R, M, d, pohon(R, h0), g.pohon); R.gabung = { hash: h, pesan: `Merge branch '${nama}'`, konflik: g.konflik };
      for (const j of g.konflik) { R.indeks[j] = pohon(R, h0)[j] ?? ''; cetak(`Auto-merging ${j}`, `CONFLICT (content): Merge conflict in ${j}`); }
      if (g.konflik.length) { Mesin.catat(S, 'git:konflik'); cetak('Automatic merge failed; fix conflicts and then commit the result.'); return true; }
      const pesan = R.gabung.pesan; komit(S, M, d, pesan); const st = statKomit(pohon(R, h0), g.pohon); cetak("Merge made by the 'ort' strategy.", ...st.u.map((y) => ` ${y.j}`), st.teks); return false;
    };
    const G = () => S.github.repo[namaRemote(R.remote.origin)];
    const ambil = () => { if (!R.remote.origin) return salah("fatal: 'origin' does not appear to be a git repository"); const g = G(); if (!g) return salah('remote: Repository not found.', `fatal: repository '${R.remote.origin}' not found`); const ganti = Object.entries(g.cabang).filter(([n, h]) => R.jauh[n] !== h); if (ganti.length) cetak(`From ${R.remote.origin.replace(/\.git$/, '')}`, ...ganti.map(([n, h]) => (R.jauh[n] ? `   ${pendek(R.jauh[n])}..${pendek(h)}  ${n} -> origin/${n}` : ` * [new branch]      ${n} -> origin/${n}`))); for (const [n, h] of Object.entries(g.cabang)) { salinKomit(g, R, h); R.jauh[n] = h; } if (opsi.includes('--prune') || opsi.includes('-p')) for (const n of Object.keys(R.jauh)) if (!g.cabang[n]) delete R.jauh[n]; return false; };
    switch (c) {
      case 'status': {
        const s = status(S, M, d); if (opsi.some((y) => /^(-s|--short|--porcelain)$/.test(y))) { const H = { baru: 'A', ubah: 'M', hapus: 'D' }; cetak(...s.siap.map((y) => `${H[y.k]}  ${y.j}`), ...s.belum.map((y) => ` ${H[y.k]} ${y.j}`), ...s.konflik.map((j) => `UU ${j}`), ...s.asing.map((j) => `?? ${j}`)); return false; }
        cetak(cabangKini ? `On branch ${cabangKini}` : `HEAD detached at ${pendek(h0)}`); const L = R.lacak[cabangKini];
        if (L && R.jauh[L]) { const A = leluhur(R, h0), B = leluhur(R, R.jauh[L]), maju = [...A].filter((h) => !B.has(h)).length, mundur = [...B].filter((h) => !A.has(h)).length; cetak(!maju && !mundur ? `Your branch is up to date with 'origin/${L}'.` : maju && mundur ? `Your branch and 'origin/${L}' have diverged,\nand have ${maju} and ${mundur} different commits each, respectively.` : maju ? `Your branch is ahead of 'origin/${L}' by ${maju} commit${maju > 1 ? 's' : ''}.\n  (use "git push" to publish your local commits)` : `Your branch is behind 'origin/${L}' by ${mundur} commit${mundur > 1 ? 's' : ''}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)`, ''); }
        if (!h0) cetak('', 'No commits yet', ''); if (R.gabung) cetak(R.gabung.konflik.length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)', '');
        if (s.siap.length) cetak('Changes to be committed:', '  (use "git restore --staged <file>..." to unstage)', ...s.siap.map((y) => `\t${KATA[y.k]}${y.j}`), ''); if (s.konflik.length) cetak('Unmerged paths:', '  (use "git add <file>..." to mark resolution)', ...s.konflik.map((j) => `\tboth modified:   ${j}`), ''); if (s.belum.length) cetak('Changes not staged for commit:', '  (use "git add <file>..." to update what will be committed)', ...s.belum.map((y) => `\t${KATA[y.k]}${y.j}`), '');
        if (s.asing.length) { const u = [...new Set(s.asing.map((j) => (j.includes('/') && !Object.keys(R.indeks).some((i) => i.startsWith(j.split('/')[0] + '/')) ? j.split('/')[0] + '/' : j)))]; cetak('Untracked files:', '  (use "git add <file>..." to include in what will be committed)', ...u.map((j) => '\t' + j), ''); }
        if (!s.siap.length && !s.konflik.length && !R.gabung) cetak(s.belum.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : s.asing.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : 'nothing to commit, working tree clean'); return false;
      }
      case 'add': { if (!b.length) return salah('Nothing specified, nothing added.'); const W = kerja(R, M, d); for (const n of isi) { const r = rel(n); if (r && !Object.keys({ ...W, ...R.indeks }).some((j) => j === r || j.startsWith(r + '/'))) return Mesin.lihat(M, d + '/' + r) ? salah('The following paths are ignored by one of your .gitignore files:', r, 'hint: Use -f if you really want to add them.') : salah(`fatal: pathspec '${n}' did not match any files`); } const s = status(S, M, d); const sisa = (R.gabung?.konflik ?? []).filter((j) => /^(<<<<<<<|=======|>>>>>>>)/m.test(W[j] ?? '')); tambah(S, M, d, opsi.some((y) => /^(-A|--all)$/.test(y)) ? [''] : isi.map(rel)); if (sisa.length && s) cetak(`Catatan lab: ${sisa.join(', ')} masih berisi tanda <<<<<<< atau >>>>>>>. Rapikan dulu sebelum commit.`); return false; }
      case 'commit': {
        let pesan = null; for (let i = 0; i < b.length; i++) if (/^-\w*m$/.test(b[i]) || b[i] === '--message') pesan = b[i + 1]; const s0 = status(S, M, d);
        if (opsi.some((y) => /^-[a-z]*a/.test(y)) ) tambah(S, M, d, [...s0.belum.map((y) => y.j), ...s0.konflik]);
        if (!S.identitas.name || !S.identitas.email) return salah('Author identity unknown', '', '*** Please tell me who you are.', '', 'Run', '', '  git config --global user.email "you@example.com"', '  git config --global user.name "Your Name"', '', 'fatal: unable to auto-detect email address (got \'siswa@laptop.(none)\')');
        const s = status(S, M, d); if (s.konflik.length) return salah('error: Committing is not possible because you have unmerged files.', `U\t${s.konflik.join('\nU\t')}`, 'fatal: Exiting because of an unresolved conflict.');
        pesan ??= R.gabung?.pesan; if (!pesan) return salah('Tulis pesannya dengan -m, misalnya: git commit -m "Tambah halaman menu"');
        if (!s.siap.length && !R.gabung) { cetak(`On branch ${cabangKini}`); return salah(s.belum.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : s.asing.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : 'nothing to commit, working tree clean'); }
        const gab = R.gabung, h = komit(S, M, d, pesan); cetak(`[${cabangKini ?? 'detached HEAD'}${h0 ? '' : ' (root-commit)'} ${pendek(h)}] ${pesan}`); if (!gab) { const st = statKomit(pohon(R, h0), R.indeks); cetak(st.teks, ...st.u.filter((y) => y.k !== 'ubah').map((y) => ` ${y.k === 'baru' ? 'create' : 'delete'} mode 100644 ${y.j}`)); } return false;
      }
      case 'log': {
        if (!h0) return salah(`fatal: your current branch '${cabangKini}' does not have any commits yet`); const n = Number(b.find((y) => /^-\d+$/.test(y))?.slice(1) ?? (b.includes('-n') ? b[b.indexOf('-n') + 1] : 1e9)), dari = isi.find((y) => tuju(y)), tanda = (h) => { const r = [...(kepalaHash(R) === h ? [R.HEAD.nama ? `HEAD -> ${R.HEAD.nama}` : 'HEAD'] : []), ...Object.entries(R.cabang).filter(([k2, v]) => v === h && k2 !== R.HEAD.nama).map(([k2]) => k2), ...Object.entries(R.jauh).filter(([, v]) => v === h).map(([k2]) => 'origin/' + k2)]; return r.length ? ` (${r.join(', ')})` : ''; };
        const awal = opsi.includes('--all') ? [...Object.values(R.cabang), ...Object.values(R.jauh)] : [tuju(dari ?? 'HEAD')], semua = [...new Map(awal.flatMap((h) => urutKomit(R, h))).entries()].sort((p, q) => q[1].waktu - p[1].waktu).slice(0, n), g = opsi.includes('--graph') ? '* ' : '';
        for (const [h, K] of semua) { if (opsi.includes('--oneline')) cetak(`${g}${pendek(h)}${tanda(h)} ${K.pesan.split('\n')[0]}`); else cetak(`commit ${h}${tanda(h)}`, ...(K.induk.length > 1 ? ['Merge: ' + K.induk.map(pendek).join(' ')] : []), `Author: ${K.penulis} <${S.identitas.email ?? ''}>`, `Date:   ${new Date(K.waktu).toString().slice(0, 33)}`, '', ...K.pesan.split('\n').map((y) => '    ' + y), ''); } return false;
      }
      case 'show': { const h = tuju(isi[0] ?? 'HEAD'); if (!h) return salah(`fatal: ambiguous argument '${isi[0]}': unknown revision or path not in the working tree.`); const K = R.komit[h], l = pohon(R, K.induk[0]); cetak(`commit ${h}`, `Author: ${K.penulis}`, '', '    ' + K.pesan, '', ...bandingkan(l, K.pohon).flatMap(({ j }) => teksBeda(j, l[j], K.pohon[j]))); return false; }
      case 'diff': { const W = kerja(R, M, d), f = isi.filter((y) => !tuju(y)).map(rel), pilih = (y) => !f.length || f.some((p) => y.j === p || y.j.startsWith(p + '/')), r = isi.filter((y) => tuju(y)).map(tuju), [l, n] = r.length === 2 ? r.map((h) => pohon(R, h)) : opsi.includes('--staged') || opsi.includes('--cached') ? [pohon(R, h0), R.indeks] : r.length ? [pohon(R, r[0]), W] : [R.indeks, W]; cetak(...bandingkan(l, n).filter((y) => pilih(y) && (r.length || y.k !== 'baru' || opsi.length)).flatMap(({ j }) => teksBeda(j, l[j], n[j]))); return false; }
      case 'branch': { const hapusnya = opsi.find((y) => /^-[dD]$/.test(y)); if (hapusnya) { const n = isi[0]; if (!R.cabang[n]) return salah(`error: branch '${n}' not found`); if (n === cabangKini) return salah(`error: cannot delete branch '${n}' used by worktree at '${d}'`); if (hapusnya === '-d' && !leluhur(R, h0).has(R.cabang[n])) return salah(`error: the branch '${n}' is not fully merged`, `hint: If you are sure you want to delete it, run 'git branch -D ${n}'`); cetak(`Deleted branch ${n} (was ${pendek(R.cabang[n])}).`); delete R.cabang[n]; return false; } if (opsi.some((y) => /^-[mM]$/.test(y))) { const n = isi.at(-1); if (h0) { R.cabang[n] = h0; if (n !== cabangKini) delete R.cabang[cabangKini]; } R.HEAD = { nama: n }; return false; } if (isi[0]) { if (R.cabang[isi[0]]) return salah(`fatal: a branch named '${isi[0]}' already exists`); if (!h0) return salah(`fatal: not a valid object name: '${cabangKini}'`); R.cabang[isi[0]] = h0; return false; } cetak(...Object.keys(R.cabang).sort().map((n) => (n === cabangKini ? '* ' : '  ') + n), ...(opsi.some((y) => /^(-a|--all|-r)$/.test(y)) ? Object.keys(R.jauh).map((n) => `  remotes/origin/${n}`) : [])); return false; }
      case 'switch': case 'checkout': {
        const buat = opsi.some((y) => /^(-c|-b|--create)$/.test(y)), n = isi[0]; if (!n && !buat) return salah('fatal: missing branch or commit argument'); if (c === 'checkout' && !buat && !R.cabang[n] && !R.jauh[n] && rel(n) in R.indeks) { Mesin.tulis(M, d + '/' + rel(n), R.indeks[rel(n)]); cetak('Updated 1 path from the index'); return false; }
        if (buat) { if (R.cabang[n]) return salah(`fatal: a branch named '${n}' already exists`); if (/[\s~^:?*[\\]/.test(n)) return salah(`fatal: '${n}' is not a valid branch name`); if (h0) R.cabang[n] = h0; R.HEAD = { nama: n }; Mesin.tulis(M, d + '/.git/HEAD', `ref: refs/heads/${n}\n`); cetak(`Switched to a new branch '${n}'`); return false; }
        if (n === cabangKini) { cetak(`Already on '${n}'`); return false; } if (R.gabung) return salah('error: you need to resolve your current index first'); if (!R.cabang[n] && R.jauh[n]) { R.cabang[n] = R.jauh[n]; R.lacak[n] = n; cetak(`branch '${n}' set up to track 'origin/${n}'.`); } if (!R.cabang[n]) return salah(c === 'switch' ? `fatal: invalid reference: ${n}` : `error: pathspec '${n}' did not match any file(s) known to git`); if (pindah(n, R.cabang[n])) return true; cetak(`Switched to branch '${n}'`); return false;
      }
      case 'merge': { if (opsi.includes('--abort')) { if (!R.gabung) return salah('fatal: There is no merge to abort (MERGE_HEAD missing).'); R.gabung = null; tuang(R, M, d, { ...R.indeks }, { ...pohon(R, h0) }); return false; } if (R.gabung) return salah('error: Merging is not possible because you have unmerged files.'); const h = tuju(isi[0] ?? ''); if (!h) return salah(`merge: ${isi[0]} - not something we can merge`); return gabungkan(h, isi[0]); }
      case 'restore': { for (const n of isi) { const r = rel(n); const cocok = Object.keys({ ...R.indeks, ...pohon(R, h0) }).filter((j) => !r || j === r || j.startsWith(r + '/')); if (!cocok.length) return salah(`error: pathspec '${n}' did not match any file(s) known to git`); for (const j of cocok) { if (opsi.includes('--staged')) { const l = pohon(R, h0)[j]; if (l === undefined) delete R.indeks[j]; else R.indeks[j] = l; } else if (j in R.indeks) Mesin.tulis(M, d + '/' + j, R.indeks[j]); } } return false; }
      case 'rm': { for (const n of isi) { const r = rel(n), u = Object.keys(R.indeks).filter((j) => j === r || j.startsWith(r + '/')); if (!u.length) return salah(`fatal: pathspec '${n}' did not match any files`); if (u[0] !== r && !opsi.some((y) => /r/.test(y) && y !== '--cached')) return salah(`fatal: not removing '${n}' recursively without -r`); for (const j of u) { delete R.indeks[j]; if (!opsi.includes('--cached')) delete M.berkas[d + '/' + j]; cetak(`rm '${j}'`); } } return false; }
      case 'remote': { if (isi[0] === 'add') { if (R.remote[isi[1]]) return salah(`error: remote ${isi[1]} already exists.`); if (isi[1] !== 'origin' || !isi[2]) return salah('Di lab ini nama remote-nya origin: git remote add origin ALAMAT'); R.remote.origin = isi[2]; return false; } if (isi[0] === 'set-url') { R.remote.origin = isi[2]; return false; } if (isi[0] === 'remove') { R.remote = {}; R.jauh = {}; return false; } cetak(...Object.entries(R.remote).flatMap(([n, u]) => (opsi.includes('-v') ? [`${n}\t${u} (fetch)`, `${n}\t${u} (push)`] : [n]))); return false; }
      case 'fetch': return ambil();
      case 'pull': { if (!R.lacak[cabangKini] && !isi[1]) return salah('There is no tracking information for the current branch.', 'Please specify which branch you want to merge with.', '', `    git pull origin ${cabangKini}`); if (ambil()) return true; const n = isi[1] ?? R.lacak[cabangKini]; if (!R.jauh[n]) return salah(`fatal: couldn't find remote ref ${n}`); return gabungkan(R.jauh[n], 'origin/' + n); }
      case 'push': {
        if (!R.remote.origin) return salah("fatal: 'origin' does not appear to be a git repository", 'fatal: Could not read from remote repository.'); const g = G(); if (!g) return salah('remote: Repository not found.', `fatal: repository '${R.remote.origin}' not found`); const n = isi[1] ?? cabangKini; if (opsi.includes('--delete')) { delete g.cabang[n]; delete R.jauh[n]; cetak(`To ${R.remote.origin}`, ` - [deleted]         ${n}`); return false; }
        const atur = opsi.some((y) => /^(-u|--set-upstream)$/.test(y)); if (!atur && !R.lacak[n] && !isi[1]) return salah(`fatal: The current branch ${n} has no upstream branch.`, 'To push the current branch and set the remote as upstream, use', '', `    git push --set-upstream origin ${n}`, ''); const h = R.cabang[n]; if (!h) return salah(`error: src refspec ${n} does not match any`, `error: failed to push some refs to '${R.remote.origin}'`); const lama = g.cabang[n];
        if (lama === h) { if (atur) R.lacak[n] = n; cetak('Everything up-to-date'); return false; } const paksa = opsi.some((y) => /^(-f|--force|--force-with-lease)$/.test(y));
        if (g.lindung[n]?.pr) { Mesin.catat(S, 'git:ditolak'); return salah(`remote: error: GH006: Protected branch update failed for refs/heads/${n}.`, 'remote: ', 'remote: - Changes must be made through a pull request.', `To ${R.remote.origin}`, ` ! [remote rejected] ${n} -> ${n} (protected branch hook declined)`, `error: failed to push some refs to '${R.remote.origin}'`); }
        if (lama && !leluhur(R, h).has(lama) && !paksa) return salah(`To ${R.remote.origin}`, ` ! [rejected]        ${n} -> ${n} (fetch first)`, `error: failed to push some refs to '${R.remote.origin}'`, 'hint: Updates were rejected because the remote contains work that you do not', 'hint: have locally. Use \'git pull\' before pushing again.');
        salinKomit(R, g, h); g.cabang[n] = h; if (Object.keys(g.cabang).length === 1) g.utama = n; R.jauh[n] = h; if (atur) R.lacak[n] = n; cetak('Writing objects: 100%, done.', `To ${R.remote.origin}`, lama ? `   ${pendek(lama)}..${pendek(h)}  ${n} -> ${n}` : ` * [new branch]      ${n} -> ${n}`, ...(atur ? [`branch '${n}' set up to track 'origin/${n}'.`] : [])); Mesin.catat(S, 'git:push:' + n); acara(S, g, n); return false;
      }
      default: return salah(`git: '${c}' is not a git command. See 'git --help'.`);
    }
  }

  // ---------- Pencari rahasia ----------
  const entropi = (s) => { const n = {}; for (const c of s) n[c] = (n[c] ?? 0) + 1; return -Object.values(n).reduce((a, k) => a + (k / s.length) * Math.log2(k / s.length), 0); };
  const RAHASIA = /(?:key|api|token|secret|client|passwd|password|auth|access)[\w.-]{0,20}['"]?\s*(?:=|:|=>)\s*['"`]?([\w.=-]{10,150})['"`]?/i;
  function cariRahasia(R, hashes) {
    const h = []; const urut = hashes.map((x) => [x, R.komit[x]]).sort((a, b) => a[1].waktu - b[1].waktu);
    for (const [hash, K] of urut) { const l = pohon(R, K.induk[0]); for (const { j, k } of bandingkan(l, K.pohon)) { if (k === 'hapus' || PENDUKUNG.test(j)) continue; for (const b of beda(l[j] ?? '', K.pohon[j])) { if (b.j !== '+') continue; const m = b.t.match(RAHASIA), e = m && entropi(m[1]); if (m && e >= 3.5 && /\d/.test(m[1])) h.push({ hash, file: j, baris: b.b, teks: b.t, rahasia: m[1], entropi: e, penulis: K.penulis, waktu: K.waktu, sidik: `${hash}:${j}:generic-api-key:${b.b}` }); } } }
    return h;
  }
  function gitleaks(x, a, salah) {
    const { S, t, M, cetak } = x; if (!['detect', 'git', 'protect'].includes(a[0])) return salah('Lab ini mengenal: gitleaks detect -v'); const k = cari(S, M, t.cwd); if (!k) return salah('ERR failed to scan Git repository error="not a git repository"');
    const jam = new Date().toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }).replace(' ', ''), semua = [...new Set(Object.values(k.R.cabang).flatMap((h) => [...leluhur(k.R, h)]))], abai = (Mesin.baca(M, k.d + '/.gitleaksignore') ?? '').split('\n').map((y) => y.trim());
    const h = cariRahasia(k.R, semua).filter((y) => !abai.includes(y.sidik)); cetak('', '    ○', '    │╲', '    │ ○', '    ○ ░', '    ░    gitleaks', '');
    if (a.some((y) => /^(-v|--verbose)$/.test(y))) for (const y of h) cetak(`Finding:     ${y.teks.trim()}`, `Secret:      ${y.rahasia}`, 'RuleID:      generic-api-key', `Entropy:     ${y.entropi.toFixed(6)}`, `File:        ${y.file}`, `Line:        ${y.baris}`, `Commit:      ${y.hash}`, `Author:      ${y.penulis}`, `Date:        ${new Date(y.waktu).toISOString().slice(0, 19)}Z`, `Fingerprint: ${y.sidik}`, '');
    cetak(`${jam} INF ${semua.length} commits scanned.`, `${jam} INF scan completed in 61.6ms`, h.length ? `${jam} WRN leaks found: ${h.length}` : `${jam} INF no leaks found`); if (!t.M) Mesin.catat(S, 'gitleaks:' + h.length); return h.length > 0;
  }

  // ---------- YAML (bagian yang dipakai Compose dan Actions) ----------
  function yaml(teks) {
    const B = teks.split('\n').map((t, i) => ({ no: i + 1, asli: t, ind: t.match(/^ */)[0].length, t: t.replace(/(^|\s)#(?=([^"']*["'][^"']*["'])*[^"']*$).*$/, '').trim() })); let i = 0;
    const galat = (b, p) => { throw new Error(`line ${b?.no ?? B.length}: ${p}`); }; const lewati = () => { while (i < B.length && (!B[i].t || B[i].t === '---')) i++; };
    const nilai = (s, b) => { s = s.trim(); if (/^"(?:[^"\\]|\\.)*"$/.test(s)) return JSON.parse(s); if (/^'.*'$/.test(s)) return s.slice(1, -1).replaceAll("''", "'"); if (/^["']/.test(s)) galat(b, 'found unexpected end of quoted scalar'); if (s.startsWith('[')) { if (!s.endsWith(']')) galat(b, "did not find expected ',' or ']'"); return s.slice(1, -1).split(/,(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/).filter((y) => y.trim()).map((y) => nilai(y, b)); } if (s.startsWith('{') && s.endsWith('}')) return Object.fromEntries(s.slice(1, -1).split(',').filter((y) => y.trim()).map((y) => { const p = y.indexOf(':'); return [y.slice(0, p).trim(), nilai(y.slice(p + 1), b)]; })); if (/^(true|false)$/.test(s)) return s === 'true'; if (s === '' || s === 'null' || s === '~') return null; return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s; };
    const blok = (ind) => {
      lewati(); if (i >= B.length || B[i].ind < ind) return null; const I = B[i].ind;
      if (/^-(\s|$)/.test(B[i].t)) { const h = []; while (lewati(), i < B.length && B[i].ind === I && /^-(\s|$)/.test(B[i].t)) { const b = B[i], sisa = b.t.slice(1).trim(); if (!sisa) { i++; h.push(blok(I + 1)); } else if (/^[\w."'/-]+:(\s|$)/.test(sisa) && !/^["']/.test(sisa)) { const geser = b.t.length - sisa.length; b.ind += geser; b.t = sisa; h.push(blok(b.ind)); } else { i++; h.push(nilai(sisa, b)); } } return h; }
      const h = {}; while (lewati(), i < B.length && B[i].ind === I) { const b = B[i]; if (/\t/.test(b.asli.match(/^\s*/)[0])) galat(b, 'found character that cannot start any token'); const m = b.t.match(/^("[^"]+"|'[^']+'|[^:\s][^:]*?):(?:\s+(.*))?$/); if (!m) galat(b, "could not find expected ':'"); const k = m[1].replace(/^["']|["']$/g, ''), v = m[2] ?? ''; i++; if (k in h) galat(b, `mapping key "${k}" already defined`); if (/^[|>][+-]?$/.test(v)) { const s = []; const di = B.slice(i).find((y) => y.asli.trim())?.ind ?? 0; while (i < B.length && (B[i].ind >= di && di > I || !B[i].asli.trim())) s.push(B[i++].asli.slice(di)); h[k] = s.join(v[0] === '>' ? ' ' : '\n').replace(/\s+$/, '') + '\n'; } else if (v === '') { lewati(); h[k] = i < B.length && (B[i].ind > I || (B[i].ind === I && /^-(\s|$)/.test(B[i].t))) ? blok(B[i].ind) : null; } else h[k] = nilai(v, b); }
      if (i < B.length && B[i].ind > I) galat(B[i], 'mapping values are not allowed in this context'); return h;
    };
    const h = blok(0); lewati(); if (i < B.length) galat(B[i], 'did not find expected key'); return h;
  }

  // ---------- GitHub ----------
  const buatGithub = (S, nama, terbuka) => { const k = 'siswa/' + nama; if (S.github.repo[k]) return null; Mesin.catat(S, 'gh:repo:' + nama); return (S.github.repo[k] = { nama: k, terbuka, cabang: {}, komit: {}, utama: 'main', pr: [], jalan: [], lindung: {}, nomor: 0, dibuat: Date.now(), tutupRahasia: [] }); };
  const prBuka = (g, n) => g.pr.find((p) => p.keadaan === 'buka' && p.dari === n);
  function acara(S, g, cabang) { jalankanAlur(S, g, cabang, 'push'); const p = prBuka(g, cabang); if (p) jalankanAlur(S, g, cabang, 'pull_request', p); }
  function jalankanAlur(S, g, cabang, acaranya, pr) {
    const hash = g.cabang[cabang], P = pohon(g, hash);
    for (const [j, isi] of Object.entries(P)) {
      if (!/^\.github\/workflows\/[^/]+\.ya?ml$/.test(j)) continue; let Y, galat = null; try { Y = yaml(isi); if (!Y?.jobs) galat = 'No jobs defined in `jobs`'; if (Y && !('on' in Y)) galat = 'No event triggers defined in `on`'; } catch (e) { galat = `You have an error in your yaml syntax on ${e.message}`; }
      const on = Y?.on, punya = typeof on === 'string' ? on === acaranya : Array.isArray(on) ? on.includes(acaranya) : on && acaranya in on; if (!galat && !punya) continue; const saring = on?.[acaranya]?.branches; if (!galat && saring && ![].concat(saring).some((n) => n === (pr ? pr.ke : cabang) || n === '**')) continue;
      const r = { id: (g.nomorJalan = (g.nomorJalan ?? 0) + 1), alur: Y?.name ?? j.split('/').pop(), file: j, cabang, hash, pesan: g.komit[hash].pesan, acara: acaranya, pr: pr?.no ?? null, status: galat ? 'gagal' : 'berjalan', galat, mulai: Date.now(), kerja: galat ? [] : Object.entries(Y.jobs).map(([id, K]) => ({ id, nama: K.name ?? id, butuh: [].concat(K.needs ?? []), status: 'antre', langkah: (K.steps ?? []).map((l) => ({ nama: l.name ?? (l.uses ? `Run ${l.uses}` : `Run ${String(l.run).trim().split('\n')[0]}`), uses: l.uses ?? null, run: l.run ?? null, dengan: l.with ?? {}, env: { ...(Y.env ?? {}), ...(K.env ?? {}), ...(l.env ?? {}) }, di: l['working-directory'] ?? null, status: 'antre', log: [] })) })) };
      g.jalan.unshift(r); if (g.jalan.length > 40) g.jalan.pop(); if (!galat) kerjakan(S, g, r);
    }
  }
  async function kerjakan(S, g, r) {
    const satu = async (K) => {
      K.status = 'berjalan'; Mesin.kabari(); const d = `/home/runner/work/${g.nama.split('/')[1]}`, M = { nama: `ci${r.id}${K.id}`, berkas: {}, paket: ['node', 'curl'], layanan: {}, sql: Sql.baru() }, t = { id: M.nama, mesin: 'ci', M, cwd: d, mode: 'shell', keluaran: [], riwayat: [], env: { CI: 'true', HOME: '/home/runner' } }; Mesin.folder(M, d); let gagal = false;
      for (const l of K.langkah) {
        if (gagal) { l.status = 'lewat'; continue; } l.status = 'berjalan'; Mesin.kabari(); await new Promise((f) => setTimeout(f, 120)); const cetak = (...b) => b.forEach((y) => l.log.push(...String(y).split('\n'))); let kode = 0;
        if (l.uses) { const n = l.uses.split('@')[0]; if (n === 'actions/checkout') { for (const [j, isi] of Object.entries(pohon(g, r.hash))) Mesin.tulis(M, `${d}/${j}`, isi); K.penuh = l.dengan['fetch-depth'] === 0; cetak(`Syncing repository: ${g.nama}`, `HEAD is now at ${pendek(r.hash)} ${r.pesan}`); } else if (n === 'actions/setup-node') cetak(`Attempting to download ${l.dengan['node-version'] ?? 22}...`, 'node: v22.24.0', 'npm: 10.9.8'); else if (n === 'gitleaks/gitleaks-action') { const h = cariRahasia(g, K.penuh ? [...leluhur(g, r.hash)] : [r.hash]), abai = (pohon(g, r.hash)['.gitleaksignore'] ?? '').split('\n').map((y) => y.trim()), s = h.filter((y) => !abai.includes(y.sidik)); cetak(...s.map((y) => `${y.file}:${y.baris}  generic-api-key  commit ${pendek(y.hash)}`), s.length ? `leaks found: ${s.length}` : 'no leaks found'); kode = s.length ? 1 : 0; } else { cetak(`Unable to resolve action ${l.uses}. Lab ini menyediakan actions/checkout, actions/setup-node, dan gitleaks/gitleaks-action.`); kode = 1; } } else if (l.run) { t.cwd = l.di ? Mesin.rapikan(l.di, d) : d; Object.assign(t.env, Object.fromEntries(Object.entries(l.env).map(([k, v]) => [k, String(v)]))); for (const b of String(l.run).replace(/\\\n/g, ' ').split('\n').filter((y) => y.trim() && !y.trim().startsWith('#'))) { kode = await Mesin.jalankanBaris(S, t, M, b, { ui: [], cetak, galat: cetak }); if (kode) break; } } else { cetak('Every step must define a `uses` or `run` key'); kode = 1; }
        if (kode) { cetak(`Error: Process completed with exit code ${kode}.`); gagal = true; } l.status = kode ? 'gagal' : 'lulus'; if (l.log.length > 150) l.log.splice(0, l.log.length - 150); Mesin.kabari();
      }
      K.status = gagal ? 'gagal' : 'lulus'; for (const P of [...Mesin.hidup.values()]) if (P.M === M) P.proses.henti();
    };
    let sisa = [...r.kerja]; while (sisa.length) { const bisa = sisa.filter((K) => K.butuh.every((b) => !sisa.some((y) => y.id === b))); if (!bisa.length) { sisa.forEach((K) => { K.status = 'gagal'; }); break; } for (const K of bisa) if (K.butuh.some((b) => r.kerja.find((y) => y.id === b)?.status !== 'lulus')) { K.status = 'lewat'; K.langkah.forEach((l) => { l.status = 'lewat'; }); } await Promise.all(bisa.filter((K) => K.status === 'antre').map(satu)); sisa = sisa.filter((K) => !bisa.includes(K)); }
    r.status = r.kerja.some((K) => K.status === 'gagal') ? 'gagal' : 'lulus'; r.selesai = Date.now(); Mesin.catat(S, `ci:${r.status}:${r.alur}`); Mesin.kabari();
  }
  // Jalan CI yang terputus karena halaman dimuat ulang dimulai lagi dari awal
  const pulihkan = (S) => { for (const g of Object.values(S.github.repo)) for (const r of g.jalan) if (r.status === 'berjalan') { for (const K of r.kerja) { K.status = 'antre'; K.langkah.forEach((l) => { l.status = 'antre'; l.log = []; }); } kerjakan(S, g, r); } };
  const diffCabang = (g, dari, ke) => { const a = g.cabang[dari] ?? null, b = g.cabang[ke] ?? null; if (!a || !b) return []; const o = pohon(g, pangkal(g, b, a)), n = pohon(g, a); return bandingkan(o, n).map(({ j, k }) => ({ j, k, potongan: potongan(beda(o[j] ?? '', n[j] ?? '')) })); };
  const diffPr = (g, p) => { const o = pohon(g, p.keadaan === 'buka' ? pangkal(g, g.cabang[p.ke], g.cabang[p.dari]) : p.pangkal), n = pohon(g, p.keadaan === 'buka' ? g.cabang[p.dari] : p.ujung); return bandingkan(o, n).map(({ j, k }) => ({ j, k, potongan: potongan(beda(o[j] ?? '', n[j] ?? '')) })); };
  const komitCabang = (g, dari, ke) => { if (!g.cabang[dari]) return []; const A = g.cabang[ke] ? leluhur(g, g.cabang[ke]) : new Set(); return urutKomit(g, g.cabang[dari]).filter(([h]) => !A.has(h)); };
  function buatPr(S, g, dari, ke, judul, isi) { const p = { no: ++g.nomor, judul, isi, dari, ke, keadaan: 'buka', waktu: Date.now() }; g.pr.unshift(p); Mesin.catat(S, 'gh:pr:' + dari); jalankanAlur(S, g, dari, 'pull_request', p); return p; }
  const cekPr = (g, p) => { const u = g.cabang[p.dari] ?? p.ujung, h = new Map(); for (const r of g.jalan) if (r.hash === u && r.acara === 'pull_request' || r.hash === u && !g.jalan.some((y) => y.hash === u && y.file === r.file && y.acara === 'pull_request')) { if (r.galat && !h.has(r.alur)) h.set(r.alur, { nama: r.alur, status: 'gagal', r }); for (const K of r.kerja) if (!h.has(K.nama)) h.set(K.nama, { nama: K.nama, status: K.status, r }); } return [...h.values()]; };
  function bisaGabung(g, p) { const konflik = gabungPohon(g, g.cabang[p.ke], g.cabang[p.dari], p.dari).konflik, cek = cekPr(g, p), wajib = g.lindung[p.ke]?.cek ?? [], kurang = wajib.filter((n) => cek.find((c) => c.nama === n)?.status !== 'lulus'); return { konflik, cek, kurang, ya: !konflik.length && !kurang.length }; }
  function gabungPr(S, g, p) { const b = bisaGabung(g, p); if (!b.ya) return false; const a = g.cabang[p.ke], u = g.cabang[p.dari], m = gabungPohon(g, a, u, p.dari); p.pangkal = pangkal(g, a, u); p.ujung = u; const h = baruKomit(g, m.pohon, `Merge pull request #${p.no} from siswa/${p.dari}\n\n${p.judul}`, [a, u], S.identitas?.name ?? 'siswa'); g.cabang[p.ke] = h; p.keadaan = 'gabung'; p.hash = h; Mesin.catat(S, 'gh:gabung:' + p.dari); jalankanAlur(S, g, p.ke, 'push'); return true; }
  const rentan = (g) => { const P = pohon(g, g.cabang[g.utama]); let K; try { K = JSON.parse(P['package-lock.json'] ?? 'null'); } catch { K = null; } if (!K) return []; return Object.entries(K.packages).filter(([n, v]) => n && Mesin.KERENTANAN[n.replace('node_modules/', '')] && v.version).map(([n, v]) => [n.replace('node_modules/', ''), v.version]).filter(([n, v]) => n === 'lodash' && v.split('.').map(Number).reduce((s, y) => s * 1000 + y, 0) <= 4017023).map(([n, v]) => ({ nama: n, versi: v, ...Mesin.KERENTANAN[n] })); };
  const bocor = (g) => cariRahasia(g, [...new Set(Object.values(g.cabang).flatMap((h) => [...leluhur(g, h)]))]).filter((y, i, s) => s.findIndex((z) => z.rahasia === y.rahasia) === i).map((y) => ({ ...y, tutup: g.tutupRahasia.includes(y.rahasia) }));

  // GitHub Pages: melayani isi cabang yang dipilih di Settings, alamatnya https://siswa.github.io/NAMA-REPO/
  function halaman(S, u, tipe) {
    const [, nama, ...sisa] = decodeURIComponent(u.pathname).split('/'), g = S.github?.repo[`siswa/${nama}`], tidak = { status: 404, kepala: { 'content-type': 'text/html; charset=utf-8', server: 'GitHub.com' }, isi: "<!DOCTYPE html><title>Site not found</title><h1>404</h1><p>There isn't a GitHub Pages site here.</p>" };
    if (u.hostname !== 'siswa.github.io' || !g?.pages || !g.cabang[g.pages.cabang]) return tidak; const P = pohon(g, g.cabang[g.pages.cabang]), d = g.pages.dir === '/docs' ? 'docs/' : ''; let j = sisa.join('/'); if (!j || j.endsWith('/')) j += 'index.html'; const isi = P[d + j]; return isi === undefined ? { ...tidak, isi: '<!DOCTYPE html><title>Page not found</title><h1>404</h1><p>File not found</p>' } : { status: 200, kepala: { 'content-type': tipe(j), server: 'GitHub.com' }, isi };
  }

  return { perintah, gitleaks, yaml, status, tambah, komit, cari, buatRepo, kepalaHash, pohon, beda, potongan, pendek, urutKomit, leluhur, kunci, GH: { halaman, buat: buatGithub, buatPr, cekPr, bisaGabung, gabungPr, diffPr, diffCabang, komitCabang, rentan, bocor, pulihkan, jalankanAlur, salinKomit, prBuka } };
})();
