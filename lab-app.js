// Aplikasi lain di desktop tiruan. Tiap fungsi menerima A (peralatan dari lab.js) dan mengembalikan gambar() dan kosongkan().

// ---------- MySQL ----------
const AplikasiMysql = (A) => {
  const { $, U, buat, tombol } = A, { catat } = Mesin;
  let sesi = null, tabelKini = null;
  const LAYAR = ['my-kosong', 'my-db-form', 'my-tabel-form', 'my-data', 'my-sql-form'], D = () => A.S.mesin.laptop.sql;
  const layar = (id) => { for (const l of LAYAR) $(l).hidden = l !== id; $('my-galat').textContent = ''; };
  const halaman = (id) => { for (const l of ['my-awal', 'my-form', 'my-kerja']) $(l).hidden = l !== id; };
  function putus() { sesi = null; tabelKini = null; U.mysql = { terhubung: false, pengguna: '', sandi: '' }; halaman('my-awal'); layar('my-kosong'); $('my-log-isi').textContent = 'Belum ada.'; }
  const bacaForm = () => ({ nama: 'Laptop', host: $('my-host').value.trim(), port: $('my-port').value.trim(), pengguna: $('my-pengguna').value.trim(), sandi: $('my-sandi').value });
  function tes(k) {
    if (!['127.0.0.1', 'localhost'].includes(k.host)) return `Tidak bisa menghubungi ${k.host}. Di lab ini MySQL ada di 127.0.0.1.`;
    if (k.port !== '3306') return `Tidak ada MySQL di port ${k.port}. Port bawaannya 3306.`;
    if (!A.S.mesin.laptop.layanan.mysql) return 'MySQL belum terpasang atau sedang mati. Periksa dengan systemctl status mysql di Terminal.';
    return Mesin.masukMysql(A.S, k.pengguna, k.sandi);
  }
  const status = (g) => { $('my-status').textContent = g ?? 'Koneksi berhasil.'; $('my-status').className = g ? 'buruk' : 'baik'; };
  function hubungkan(k) {
    const g = tes(k); if (g) { for (const n of ['host', 'port', 'pengguna', 'sandi']) $('my-' + n).value = k[n]; halaman('my-form'); status(g); return; }
    A.S.koneksi = k; sesi = { pengguna: k.pengguna, basis: null }; U.mysql.terhubung = true; catat(A.S, 'gui:hubung'); halaman('my-kerja'); layar('my-kosong');
  }
  // Semua klik di aplikasi ini lewat sini, supaya perintah SQL-nya selalu terlihat.
  function kirim(q) {
    const log = $('my-log-isi'); log.textContent = (log.textContent === 'Belum ada.' ? '' : log.textContent + '\n') + q; $('my-log').scrollTop = $('my-log').scrollHeight;
    const h = A.S.mesin.laptop.layanan.mysql ? Sql.jalankan(D(), sesi, q.replace(/;\s*$/, '')) : { galat: 'ERROR 2013 (HY000): Lost connection to MySQL server' };
    $('my-galat').textContent = h.galat ?? ''; return h;
  }
  const tabelHtml = (h) => (h.baris.length ? A.tabel(h.kolom, h.baris.map((b) => b.map((v) => (v === null ? 'NULL' : v)))) : buat('p', 'Tidak ada baris.'));
  function gambar() {
    const w = $('my-tersimpan'), S = A.S;
    if (S.koneksi) { const b = tombol(S.koneksi.nama, () => { hubungkan(S.koneksi); A.segarkan(); }); b.dataset.koneksi = ''; b.append(buat('small', `${S.koneksi.pengguna} di ${S.koneksi.host}:${S.koneksi.port}`)); w.replaceChildren(b); } else w.replaceChildren();
    if (!sesi) return; const hak = D().pengguna[sesi.pengguna]?.hak ?? {};
    $('my-pohon').replaceChildren(...Object.entries(D().basis).filter(([n]) => hak[n] || hak['*']).map(([n, tabel]) => {
      const li = buat('li'), ul = buat('ul'), b = tombol(n, () => { kirim(`USE ${n};`); A.segarkan(); }, sesi.basis === n ? 'aktif' : ''); b.dataset.basis = n;
      ul.append(...Object.keys(tabel).map((t) => { const l = buat('li'), k = tombol(t, () => { if (sesi.basis !== n) kirim(`USE ${n};`); bukaTabel(t); A.segarkan(); }, tabelKini === t && sesi.basis === n ? 'aktif' : ''); k.dataset.tabel = t; l.append(k); return l; })); li.append(b, ul); return li;
    }));
    if (!$('my-pohon').children.length) $('my-pohon').append(buat('li', 'Belum ada database')); $('my-tabel-baru').disabled = !sesi.basis;
  }
  function bukaTabel(t) { tabelKini = t; layar('my-data'); $('my-baris-form').hidden = true; $('my-judul').textContent = `${sesi.basis}.${t}`; const h = kirim(`SELECT * FROM ${t};`); $('my-tabel').replaceChildren(...(h.galat ? [] : [tabelHtml(h)])); if (!h.galat) catat(A.S, `gui:lihat:${t}:${h.baris.length}`); }
  function barisKolom(nama = '', tipe = 'VARCHAR(100)', wajib = true) {
    const tr = buat('tr'), sel = (el) => { const td = buat('td'); td.append(el); return td; }, n = buat('input'); n.value = nama; n.setAttribute('aria-label', 'Nama kolom'); n.autocomplete = 'off'; n.autocapitalize = 'off'; n.spellcheck = false;
    const s = buat('select'); s.setAttribute('aria-label', 'Tipe kolom'); s.append(...['VARCHAR(100)', 'INT', 'TEXT', 'DATE', 'DATETIME'].map((x) => buat('option', x))); s.value = tipe; const c = buat('input'); c.type = 'checkbox'; c.checked = wajib; c.setAttribute('aria-label', 'Wajib diisi'); tr.append(sel(n), sel(s), sel(c)); return tr;
  }
  function siapkanTabel(kolom = [['', 'VARCHAR(100)'], ['', 'VARCHAR(100)']]) { const tetap = buat('tr', undefined, 'tetap'); tetap.append(buat('td', 'id'), buat('td', 'INT, kunci utama, otomatis'), buat('td', 'Ya')); $('my-kolom').replaceChildren(tetap, ...kolom.map((k) => barisKolom(...k))); }
  const kirimForm = (id, f) => $(id).addEventListener('submit', (e) => { e.preventDefault(); f(); A.segarkan(); });
  $('my-baru').addEventListener('click', () => { halaman('my-form'); $('my-status').textContent = ''; A.sorot(); });
  $('my-batal').addEventListener('click', () => { halaman('my-awal'); A.sorot(); });
  $('my-form').addEventListener('input', () => { Object.assign(U.mysql, { pengguna: $('my-pengguna').value.trim(), sandi: $('my-sandi').value }); $('my-status').textContent = ''; A.segarkan(); });
  $('my-tes').addEventListener('click', () => status(tes(bacaForm())));
  kirimForm('my-form', () => hubungkan(bacaForm()));
  $('my-putus').addEventListener('click', () => { putus(); A.segarkan(); });
  $('my-db-baru').addEventListener('click', () => { layar('my-db-form'); $('my-db-nama').focus({ preventScroll: true }); A.sorot(); });
  kirimForm('my-db-form', () => { const n = $('my-db-nama').value.trim(); if (!/^\w+$/.test(n)) { $('my-galat').textContent = 'Nama database hanya boleh huruf, angka, dan garis bawah.'; return; } const h = kirim(`CREATE DATABASE ${n};`); if (!h.galat) { kirim(`USE ${n};`); $('my-db-nama').value = ''; layar('my-kosong'); } });
  $('my-tabel-baru').addEventListener('click', () => { layar('my-tabel-form'); siapkanTabel(); $('my-tabel-nama').focus({ preventScroll: true }); A.sorot(); });
  $('my-kolom-tambah').addEventListener('click', () => $('my-kolom').append(barisKolom()));
  kirimForm('my-tabel-form', () => {
    const nama = $('my-tabel-nama').value.trim(), kolom = [...$('my-kolom').children].slice(1).map((tr) => { const [n, t, w] = tr.querySelectorAll('input,select'); return { n: n.value.trim(), t: t.value, w: w.checked }; }).filter((k) => k.n);
    const galat = !/^\w+$/.test(nama) ? 'Isi nama tabel dulu, tanpa spasi.' : !kolom.length ? 'Isi minimal satu nama kolom.' : kolom.some((k) => !/^\w+$/.test(k.n)) ? 'Nama kolom tidak boleh memakai spasi.' : new Set(['id', ...kolom.map((k) => k.n.toLowerCase())]).size <= kolom.length ? 'Ada nama kolom yang sama.' : ''; if (galat) { $('my-galat').textContent = galat; return; }
    const h = kirim(`CREATE TABLE ${nama} (id INT AUTO_INCREMENT PRIMARY KEY, ${kolom.map((k) => `${k.n} ${k.t}${k.w ? ' NOT NULL' : ''}`).join(', ')});`); if (!h.galat) { $('my-tabel-nama').value = ''; bukaTabel(nama); }
  });
  $('my-baris-baru').addEventListener('click', () => {
    const k = D().basis[sesi.basis]?.[tabelKini]?.kolom.filter((x) => !x.otomatis) ?? [];
    $('my-isian').replaceChildren(...k.flatMap((x) => { const l = buat('label', x.nama), i = buat('input'); i.id = 'isian-' + x.nama; i.dataset.isian = x.nama; i.autocomplete = 'off'; l.htmlFor = i.id; if (/int/i.test(x.tipe)) i.inputMode = 'numeric'; return [l, i]; })); $('my-baris-form').hidden = false; A.sorot();
  });
  kirimForm('my-baris-form', () => { const i = [...$('my-isian').querySelectorAll('input')].filter((x) => x.value !== ''), h = kirim(`INSERT INTO ${tabelKini} (${i.map((x) => x.dataset.isian).join(', ')}) VALUES (${i.map((x) => (/^\d+$/.test(x.value) ? x.value : `'${x.value.replaceAll('\\', '\\\\').replaceAll("'", "''")}'`)).join(', ')});`); if (!h.galat) bukaTabel(tabelKini); });
  $('my-segar').addEventListener('click', () => { bukaTabel(tabelKini); A.segarkan(); });
  $('my-tab-sql').addEventListener('click', () => { layar('my-sql-form'); $('my-sql').focus({ preventScroll: true }); A.sorot(); });
  kirimForm('my-sql-form', () => {
    const p = Sql.pecah($('my-sql').value), semua = [...p.perintah, p.sisa].map((q) => q.trim()).filter((q) => q.replace(/^(--\s.*|#.*)$/gm, '').trim()), hasil = []; if (!semua.length) return;
    for (const q of semua) { const h = kirim(q + ';'); if (h.galat) break; catat(A.S, 'gui:sql:' + q.replace(/\s+/g, ' ')); hasil.push(h.kolom ? tabelHtml(h) : buat('p', h.ok)); } $('my-hasil').replaceChildren(...hasil);
  });
  return { gambar, kosongkan: putus, siapkanTabel };
};

// ---------- Klien API ----------
const AplikasiApi = (A) => {
  const { $, buat, tombol } = A;
  function hasil(h, r) {
    const w = $('ap-hasil'); if (h.gagal) { w.replaceChildren(buat('p', h.gagal, 'buruk'), buat('p', h.sebab)); return; }
    let isi = h.isi; try { isi = JSON.stringify(JSON.parse(h.isi), null, 2); } catch { /* bukan JSON */ } const p = buat('p'), d = buat('details'), pre = buat('pre', isi || '(kosong)'); p.append(buat('strong', `${h.status} ${Mesin.ALASAN[h.status] ?? ''}`, h.status < 400 ? 'baik' : 'buruk'), ` dalam ${h.ms} ms`); d.append(buat('summary', 'Header jawaban'), buat('pre', Mesin.kepalaTeks(h).slice(1).join('\n'))); w.replaceChildren(p, pre, d); void r;
  }
  $('ap-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const r = { metode: $('ap-metode').value, url: $('ap-url').value.trim(), badan: $('ap-badan').value, kepala: $('ap-kepala').value }, kepala = Object.fromEntries(r.kepala.split('\n').map((b) => b.match(/^\s*([\w-]+)\s*:\s*(.*)$/)).filter(Boolean).map((m) => [m[1].toLowerCase(), m[2]]));
    const badan = r.metode !== 'GET' && r.badan.trim() ? r.badan : undefined; if (badan) kepala['content-type'] ??= 'application/json';
    $('ap-kirim').disabled = true; const h = await Mesin.mintaBrowser(A.S, r.url, { metode: r.metode, badan, kepala, asal: 'klien', toples: 'klien:' }); $('ap-kirim').disabled = false;
    A.S.klien = [{ ...r, status: h.status ?? 'gagal' }, ...(A.S.klien ?? []).filter((x) => x.url !== r.url || x.metode !== r.metode || x.badan !== r.badan)].slice(0, 15); hasil(h, r); A.segarkan();
  });
  const isi = (r) => { $('ap-metode').value = r.metode; $('ap-url').value = r.url; $('ap-badan').value = r.badan; $('ap-kepala').value = r.kepala ?? ''; };
  return {
    gambar() { const d = A.S.klien ?? []; $('ap-riwayat').replaceChildren(...(d.length ? d.map((r) => { const li = buat('li'), b = tombol(r.url.replace(/^https?:\/\//, ''), () => isi(r)); b.prepend(buat('small', `${r.metode} ${r.status}`)); li.append(b); return li; }) : [buat('li', 'Riwayat permintaan Anda akan muncul di sini.')])); },
    kosongkan() { isi({ metode: 'GET', url: 'http://localhost:3000/', badan: '' }); $('ap-hasil').replaceChildren(buat('p', 'Jawaban dari server akan muncul di sini.')); },
  };
};

// ---------- GitHub ----------
const AplikasiGithub = (A) => {
  const { $, buat, tombol } = A, GH = Git.GH; let L = { h: 'daftar' };
  const g = () => A.S.github.repo[L.repo], buka = (x) => { L = { ...L, file: null, pr: null, run: null, ...x }; A.segarkan(); $('gh').scrollTop = 0; };
  const TANDA = { lulus: ['✓', 'baik', 'Passed'], gagal: ['✕', 'buruk', 'Failed'], berjalan: ['●', 'jalan', 'Running'], antre: ['○', '', 'Queued'], lewat: ['–', '', 'Skipped'] };
  const tanda = (s) => { const x = buat('span', TANDA[s][0], 'gh-tanda ' + TANDA[s][1]); x.title = TANDA[s][2]; return x; };
  const lalu = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} minute${m > 1 ? 's' : ''} ago` : m < 1440 ? `${Math.floor(m / 60)} hours ago` : `${Math.floor(m / 1440)} days ago`; };
  const kolom = (label, el, id) => { el.id = id; const l = buat('label', label); l.htmlFor = id; return [l, el]; }, masukan = (v = '') => { const i = buat('input'); i.value = v; i.autocomplete = 'off'; i.autocapitalize = 'off'; i.spellcheck = false; return i; };
  const pilih = (n, v) => { const s = buat('select'); s.append(...n.map((x) => buat('option', x))); s.value = v; return s; };
  const kotak = (...x) => { const d = buat('div', undefined, 'gh-kotak'); d.append(...x); return d; }, baris = (...x) => { const d = buat('div', undefined, 'gh-baris'); d.append(...x); return d; };
  const berId = (el, id) => { el.id = id; return el; };
  const potong = (s) => s.split('\n')[0];

  const H = {
    daftar() { const r = Object.values(A.S.github.repo); return [buat('h3', 'Repositories'), berId(tombol('New repository', () => buka({ h: 'baru' }), 'utama'), 'gh-baru'), ...(r.length ? [kotak(...r.map((x) => { const b = tombol(x.nama, () => buka({ h: 'kode', repo: x.nama, cabang: x.utama }), 'gh-tautan'); b.dataset.repo = x.nama; return baris(b, buat('small', x.terbuka ? 'Public' : 'Private')); }))] : [buat('p', 'Belum ada repositori. Buat yang pertama.')])]; },
    baru() {
      const f = buat('form'), n = masukan(), p = pilih(['Public', 'Private'], 'Private'), galat = buat('p', '', 'buruk'), k = buat('button', 'Create repository', 'utama'); k.id = 'gh-buat'; f.append(...kolom('Repository name', n, 'gh-nama'), ...kolom('Visibility', p, 'gh-lihat'), buat('p', 'Biarkan kosong tanpa README, karena proyeknya sudah ada di komputer Anda.'), galat, k);
      f.addEventListener('submit', (e) => { e.preventDefault(); const v = n.value.trim(); if (!/^[\w.-]+$/.test(v)) { galat.textContent = 'Nama repositori hanya boleh huruf, angka, titik, strip, dan garis bawah.'; return; } if (!GH.buat(A.S, v, p.value === 'Public')) { galat.textContent = `The repository ${v} already exists on this account.`; return; } buka({ h: 'kode', repo: 'siswa/' + v, cabang: 'main' }); }); return [buat('h3', 'Create a new repository'), f];
    },
    kode() {
      const G = g(), url = `https://github.com/${G.nama}.git`; if (!Object.keys(G.cabang).length) return [buat('h4', 'Push an existing repository from the command line'), buat('pre', `git remote add origin ${url}\ngit branch -M main\ngit push -u origin main`), buat('p', 'Repositori ini masih kosong. Jalankan tiga perintah itu di folder proyek Anda.')];
      const c = G.cabang[L.cabang] ? L.cabang : G.utama, hash = G.cabang[c], P = Git.pohon(G, hash), K = G.komit[hash], s = pilih(Object.keys(G.cabang), c); s.setAttribute('aria-label', 'Branch'); s.addEventListener('change', () => buka({ h: 'kode', cabang: s.value }));
      const baru = Object.keys(G.cabang).filter((n) => n !== G.utama && !GH.prBuka(G, n) && GH.komitCabang(G, n, G.utama).length);
      if (L.file && P[L.file] !== undefined) { const pre = buat('pre', undefined, 'gh-kode'); pre.innerHTML = A.warnai(P[L.file], L.file); return [baris(tombol(G.nama.split('/')[1], () => buka({ h: 'kode', cabang: c }), 'gh-tautan'), buat('strong', L.file)), pre]; }
      const d = L.dir ?? '', isi = [...new Set(Object.keys(P).filter((j) => j.startsWith(d)).map((j) => { const r = j.slice(d.length).split('/'); return r.length > 1 ? r[0] + '/' : r[0]; }))].sort((a, b) => b.endsWith('/') - a.endsWith('/') || a.localeCompare(b)), baca = P[d + 'README.md'];
      return [...baru.map((n) => { const b = baris(buat('span', `${n} had recent pushes`), tombol('Compare & pull request', () => buka({ h: 'banding', dari: n, ke: G.utama }), 'utama')); b.classList.add('gh-info'); b.lastChild.dataset.banding = n; return b; }), baris(s, buat('small', `${Object.keys(G.cabang).length} branches`)), kotak(baris(buat('strong', K.penulis), buat('span', potong(K.pesan)), buat('small', `${Git.pendek(hash)}, ${lalu(K.waktu)}`)), ...(d ? [baris(tombol('..', () => buka({ h: 'kode', dir: d.replace(/[^/]+\/$/, '') }), 'gh-tautan'))] : []), ...isi.map((n) => { const b = tombol(n, () => buka(n.endsWith('/') ? { h: 'kode', dir: d + n } : { h: 'kode', file: d + n }), 'gh-tautan'); b.dataset.ghFile = d + n; return baris(b); })), ...(baca ? [kotak(buat('strong', 'README.md'), ...baca.split('\n').filter((x) => x.trim()).map((x) => (x.startsWith('#') ? buat('h4', x.replace(/^#+ /, '')) : buat('p', x))))] : [])];
    },
    komit() { const G = g(), c = G.cabang[L.cabang] ? L.cabang : G.utama; return [buat('h3', 'Commits'), kotak(...Git.urutKomit(G, G.cabang[c]).slice(0, 40).map(([h, K]) => { const r = G.jalan.find((x) => x.hash === h); return baris(...(r ? [tanda(r.status)] : []), buat('span', potong(K.pesan)), buat('small', `${K.penulis}, ${Git.pendek(h)}, ${lalu(K.waktu)}`)); }))]; },
    pr() { const G = g(), lain = Object.keys(G.cabang).filter((n) => n !== G.utama), x = L.semua ? G.pr : G.pr.filter((p) => p.keadaan === 'buka'); return [baris(buat('h3', 'Pull requests'), berId(tombol('New pull request', () => buka({ h: 'banding', dari: lain[0] ?? G.utama, ke: G.utama }), 'utama'), 'gh-pr-baru')), baris(tombol(`${G.pr.filter((p) => p.keadaan === 'buka').length} Open`, () => buka({ h: 'pr', semua: false }), L.semua ? '' : 'aktif'), tombol('All', () => buka({ h: 'pr', semua: true }), L.semua ? 'aktif' : '')), x.length ? kotak(...x.map((p) => { const b = tombol(p.judul, () => buka({ h: 'satu', pr: p.no }), 'gh-tautan'); b.dataset.pr = p.dari; return baris(b, buat('small', `#${p.no}, ${{ buka: 'open', gabung: 'merged', tutup: 'closed' }[p.keadaan]}, ${p.dari}`)); })) : buat('p', 'Tidak ada pull request yang terbuka.')]; },
    banding() {
      const G = g(), n = Object.keys(G.cabang), ke = pilih(n, L.ke), dari = pilih(n, L.dari); ke.setAttribute('aria-label', 'base'); dari.setAttribute('aria-label', 'compare'); for (const s of [ke, dari]) s.addEventListener('change', () => buka({ h: 'banding', dari: dari.value, ke: ke.value }));
      const k = GH.komitCabang(G, L.dari, L.ke), d = GH.diffCabang(G, L.dari, L.ke), at = [buat('h3', 'Comparing changes'), baris('base:', ke, 'compare:', dari)]; if (!k.length) return [...at, buat('p', `There isn't anything to compare. ${L.ke} is up to date with all commits from ${L.dari}.`)]; const ada = GH.prBuka(G, L.dari); if (ada) return [...at, baris(buat('span', 'Cabang ini sudah punya pull request.'), tombol('View pull request', () => buka({ h: 'satu', pr: ada.no })))];
      const f = buat('form'), j = masukan(potong(k[0][1].pesan)), i = buat('textarea'), b = buat('button', 'Create pull request', 'utama'); i.rows = 3; b.id = 'gh-pr-buat'; f.append(...kolom('Title', j, 'gh-pr-judul'), ...kolom('Description', i, 'gh-pr-isi'), b); f.addEventListener('submit', (e) => { e.preventDefault(); const p = GH.buatPr(A.S, G, L.dari, L.ke, j.value.trim() || potong(k[0][1].pesan), i.value); buka({ h: 'satu', pr: p.no }); }); return [...at, f, ...diff(d)];
    },
    satu() {
      const G = g(), p = G.pr.find((x) => x.no === L.pr), T = [berId(buat('h3', `${p.judul} #${p.no}`), 'gh-pr-nama'), baris(buat('span', { buka: 'Open', gabung: 'Merged', tutup: 'Closed' }[p.keadaan], 'gh-lencana ' + p.keadaan), buat('small', `${p.dari} → ${p.ke}`))]; if (p.isi) T.push(buat('p', p.isi)); const C = [];
      if (p.keadaan === 'buka') {
        const b = GH.bisaGabung(G, p), semua = b.cek.every((c) => c.status === 'lulus'), jalan = b.cek.some((c) => ['berjalan', 'antre'].includes(c.status));
        if (b.cek.length) C.push(buat('strong', jalan ? 'Some checks haven’t completed yet' : semua ? 'All checks have passed' : 'Some checks were not successful'), ...b.cek.map((c) => baris(tanda(c.status), buat('span', c.nama), tombol('Details', () => buka({ h: 'jalan', run: c.r.id }), 'gh-tautan'))));
        for (const n of b.kurang.filter((x) => !b.cek.some((c) => c.nama === x))) C.push(baris(tanda('antre'), buat('span', `${n}: Expected, waiting for status to be reported`)));
        const m = berId(tombol('Merge pull request', () => { GH.gabungPr(A.S, G, p); A.segarkan(); }, 'utama'), 'gh-gabung'); m.disabled = !b.ya; C.push(b.konflik.length ? buat('p', `This branch has conflicts that must be resolved: ${b.konflik.join(', ')}. Gabungkan ${p.ke} ke ${p.dari} di komputer Anda, bereskan, lalu push.`, 'buruk') : buat('p', b.ya ? 'This branch has no conflicts with the base branch.' : 'Merging is blocked. Required status checks must pass.'), m, berId(tombol('Close pull request', () => { p.keadaan = 'tutup'; p.pangkal = G.cabang[p.ke]; p.ujung = G.cabang[p.dari]; A.segarkan(); }), 'gh-tutup'));
      } else if (p.keadaan === 'gabung') { C.push(buat('p', `Merged as ${Git.pendek(p.hash)}.`)); if (G.cabang[p.dari]) C.push(berId(tombol('Delete branch', () => { delete G.cabang[p.dari]; Mesin.catat(A.S, 'gh:hapus-cabang:' + p.dari); A.segarkan(); }), 'gh-hapus-cabang')); }
      return [...T, kotak(...(C.length ? C : [buat('p', 'Closed with unmerged commits.')])), buat('h4', 'Files changed'), ...diff(GH.diffPr(G, p))];
    },
    aksi() { const G = g(); return [buat('h3', 'Actions'), G.jalan.length ? kotak(...G.jalan.map((r) => { const b = tombol(potong(r.pesan), () => buka({ h: 'jalan', run: r.id }), 'gh-tautan'); b.dataset.jalan = r.id; return baris(tanda(r.status), b, buat('small', `${r.alur}, ${r.cabang}, ${r.acara}`)); })) : buat('p', 'Belum ada alur kerja. Tambahkan file .yml di folder .github/workflows, lalu push.')]; },
    jalan() { const r = g().jalan.find((x) => x.id === L.run); if (!r) return H.aksi(); return [buat('h3', potong(r.pesan)), baris(tanda(r.status), buat('small', `${r.alur}, ${r.cabang}, ${Git.pendek(r.hash)}`)), ...(r.galat ? [buat('p', r.galat, 'buruk')] : r.kerja.map((K) => kotak(baris(tanda(K.status), buat('strong', K.nama)), ...K.langkah.map((l) => { const d = buat('details'), s = buat('summary'); s.append(tanda(l.status), l.nama); d.open = l.status === 'gagal'; d.append(s, buat('pre', l.log.join('\n') || '(tanpa keluaran)')); return d; }))))]; },
    aman() {
      const G = g(), R = GH.rentan(G), B = GH.bocor(G), isi = [buat('h3', 'Security'), buat('h4', `Dependabot alerts (${R.length})`)]; isi.push(R.length ? kotak(...R.map((x) => { const d = buat('div'); d.append(baris(buat('span', x.tingkat, 'gh-lencana tutup'), buat('strong', x.isi[0][0])), buat('p', `${x.nama} ${x.versi}, rentan pada versi ${x.rentang}. Perbaiki dengan memperbarui paketnya.`)); return d; })) : buat('p', 'Tidak ada paket rentan di cabang utama.'));
      isi.push(buat('h4', `Secret scanning alerts (${B.filter((b) => !b.tutup).length})`), B.length ? kotak(...B.map((b) => { const d = buat('div'); d.append(baris(buat('strong', b.tutup ? 'Closed: generic API key' : 'Generic API key'), buat('small', `${b.file}:${b.baris}, commit ${Git.pendek(b.hash)}`)), buat('p', b.rahasia.slice(0, 5) + '…')); if (!b.tutup) { const t = tombol('Close as: Revoked', () => { G.tutupRahasia.push(b.rahasia); Mesin.catat(A.S, 'gh:rahasia-tutup'); A.segarkan(); }); t.dataset.tutupRahasia = ''; d.append(t); } return d; })) : buat('p', 'Tidak ada kunci rahasia yang ditemukan di riwayat commit.')); return isi;
    },
    atur() {
      const G = g(), A0 = G.lindung[G.utama] ?? {}, f = buat('form'), c = buat('input'), semua = [...new Set(G.jalan.flatMap((r) => r.kerja.map((k) => k.nama)))]; c.type = 'checkbox'; c.checked = !!A0.pr; const cek = semua.map((n) => { const x = buat('input'); x.type = 'checkbox'; x.value = n; x.checked = (A0.cek ?? []).includes(n); x.dataset.cek = n; return x; }), label = (x, t) => { const l = buat('label', undefined, 'gh-centang'); l.append(x, t); return l; }; c.id = 'gh-wajib-pr';
      f.append(buat('h4', `Branch protection: ${G.utama}`), label(c, 'Require a pull request before merging'), buat('p', 'Require status checks to pass before merging:'), ...(cek.length ? cek.map((x) => label(x, x.value)) : [buat('p', 'Belum ada pemeriksaan yang pernah berjalan di repositori ini.')]), berId(buat('button', 'Save changes', 'utama'), 'gh-lindungi')); f.addEventListener('submit', (e) => { e.preventDefault(); G.lindung[G.utama] = { pr: c.checked, cek: cek.filter((x) => x.checked).map((x) => x.value) }; Mesin.catat(A.S, 'gh:lindungi'); A.segarkan(); });
      const p = buat('form'), s = buat('select'), alamat = `https://siswa.github.io/${G.nama.split('/')[1]}/`; p.id = 'gh-pages'; s.id = 'gh-pages-cabang'; s.setAttribute('aria-label', 'Branch'); s.append(...['None', ...Object.keys(G.cabang)].map((n) => { const o = buat('option', n); o.value = n === 'None' ? '' : n; return o; })); s.value = G.pages?.cabang ?? ''; const tanda2 = buat('p', G.pages ? 'Your site is live at ' : 'GitHub Pages is currently disabled. Select a source below to enable it.'); if (G.pages) { const b = tombol(alamat, () => { A.buka('browser'); A.kunjungi(alamat); }, 'gh-tautan'); b.id = 'gh-pages-buka'; tanda2.append(b); }
      p.append(buat('h4', 'GitHub Pages'), tanda2, buat('p', 'Source: Deploy from a branch, folder / (root)'), s, berId(buat('button', 'Save', 'utama'), 'gh-pages-simpan')); p.addEventListener('submit', (e) => { e.preventDefault(); G.pages = s.value ? { cabang: s.value, dir: '/' } : null; Mesin.catat(A.S, 'gh:pages:' + (s.value || 'mati')); sebelum = ''; document.activeElement?.blur(); A.segarkan(); }); return [buat('h3', 'Settings'), p, f];
    },
  };
  const diff = (d) => d.map((x) => { const e = buat('details'); e.open = d.length < 4 && !x.j.endsWith('package-lock.json'); const s = buat('summary', x.j); s.append(buat('small', ` ${x.k === 'baru' ? 'added' : x.k === 'hapus' ? 'deleted' : 'modified'}`)); e.append(s, A.gambarBeda(x.potongan)); return e; });
  let sebelum = '', fokusLama = null;
  function gambar() {
    if (L.h !== 'daftar' && L.h !== 'baru' && !g()) L = { h: 'daftar' }; const w = $('gh'), kini = JSON.stringify(L), samaHalaman = kini === sebelum; sebelum = kini;
    if (samaHalaman && ['baru', 'banding', 'atur'].includes(L.h) && w.contains(document.activeElement)) return; if (samaHalaman && ['baru', 'atur'].includes(L.h) && w.children.length && !gantiAtur()) return;
    const terbuka = samaHalaman ? [...w.querySelectorAll('details')].map((d) => d.open) : null, gulir = w.scrollTop, kepala = baris(tombol('GitHub', () => buka({ h: 'daftar' }), 'gh-tautan'), buat('small', 'tiruan, tidak terhubung ke github.com')); kepala.classList.add('gh-kepala'); const isi = [kepala];
    if (L.repo && !['daftar', 'baru'].includes(L.h)) { const G = g(), n = (G.pr.filter((p) => p.keadaan === 'buka').length), s = GH.rentan(G).length + GH.bocor(G).filter((b) => !b.tutup).length, tab = buat('div', undefined, 'gh-tab'); for (const [h, t] of [['kode', 'Code'], ['komit', 'Commits'], ['pr', `Pull requests${n ? ` ${n}` : ''}`], ['aksi', 'Actions'], ['aman', `Security${s ? ` ${s}` : ''}`], ['atur', 'Settings']]) { const aktif = L.h === h || (h === 'pr' && ['banding', 'satu'].includes(L.h)) || (h === 'aksi' && L.h === 'jalan'), b = tombol(t, () => { Mesin.catat(A.S, 'gh:tab:' + h); buka({ h, dir: '', cabang: L.cabang ?? G.utama }); }, aktif ? 'aktif' : ''); b.dataset.ghTab = h; tab.append(b); } isi.push(buat('h2', G.nama), tab); }
    isi.push(...H[L.h]()); w.replaceChildren(...isi); if (terbuka) [...w.querySelectorAll('details')].forEach((d, i) => { if (terbuka[i] !== undefined && !(d.open && !terbuka[i])) d.open = terbuka[i]; }); if (samaHalaman) w.scrollTop = gulir;
  }
  let jumlahCek = -1; const gantiAtur = () => { if (L.h !== 'atur') return false; const n = g().jalan.flatMap((r) => r.kerja).length; if (n === jumlahCek) return false; jumlahCek = n; return true; };
  return { gambar, kosongkan() { L = { h: 'daftar' }; sebelum = ''; void fokusLama; }, tujuan: (x) => { L = { h: 'daftar', ...x }; } };
};

// ---------- Docker ----------
const AplikasiDocker = (A) => {
  const { $, buat, tombol } = A; let log = null;
  const jalankan = async (c) => { const h = await A.diam(c); if (h.kode) A.beritahu(h.teks.split('\n')[0]); A.segarkan(); };
  return {
    gambar() {
      const S = A.S, w = $('dk'); if (!S.mesin.laptop.paket.includes('docker')) { w.replaceChildren(buat('h3', 'Docker belum terpasang'), buat('p', 'Pasang lewat Terminal:'), buat('pre', 'sudo apt install docker.io docker-compose-v2')); return; }
      const K = S.docker.kontainer, I = Object.entries(S.docker.image), L = K.find((k) => k.id === log);
      w.replaceChildren(buat('h3', 'Containers'), K.length ? A.tabel(['Nama', 'Image', 'Status', 'Port', ''], K.map((k) => { const d = buat('span', undefined, 'tombol'), b = tombol('Logs', () => { log = log === k.id ? null : k.id; Mesin.catat(S, 'dk:log:' + k.nama); A.segarkan(); }); b.dataset.log = k.layanan ?? k.nama; d.append(tombol(k.M.jalan ? 'Stop' : 'Start', () => jalankan(`sudo docker ${k.M.jalan ? 'stop' : 'start'} ${k.nama}`)), b); return [k.nama, k.image, k.M.jalan ? 'Running' : 'Exited', k.port.map((p) => `${p[0]}:${p[1]}`).join(', ') || '-', d]; })) : buat('p', 'Belum ada kontainer.'), ...(L ? [buat('h4', 'Logs: ' + L.nama), buat('pre', L.M.log.join('\n') || '(kosong)')] : []), buat('h3', 'Images'), I.length ? A.tabel(['Nama', 'Dasar', 'Ukuran', 'Pengguna'], I.map(([n, x]) => [n, x.dasar, x.mb + ' MB', x.pengguna])) : buat('p', 'Belum ada image.'));
    }, kosongkan() { log = null; },
  };
};

// ---------- Pemindai keamanan ----------
const AplikasiPindai = (A) => {
  const { $, buat } = A; let hasil = null, sibuk = false; const terbuka = new Set();
  const RISIKO = ['Tinggi', 'Sedang', 'Rendah'];
  const PERIKSA = {
    sqli: [0, 'SQL Injection', 'Masukan pengunjung ikut menjadi perintah SQL.', 'Kirim nilai lewat parameter (tanda tanya), jangan disambung ke teks SQL.'],
    xss: [0, 'Cross Site Scripting (Reflected)', 'Halaman menampilkan kembali masukan pengunjung sebagai HTML.', 'Ubah karakter khusus sebelum menampilkan, atau pakai textContent.'],
    file: [1, 'Hidden File Found', 'File yang seharusnya rahasia bisa diunduh siapa saja.', 'Taruh file rahasia di luar folder public.'],
    csp: [1, 'Content Security Policy (CSP) Header Not Set', 'Browser tidak diberi tahu skrip mana yang boleh jalan.', 'Pasang header Content-Security-Policy, misalnya lewat helmet.'],
    bingkai: [1, 'Missing Anti-clickjacking Header', 'Situs lain bisa menempelkan halaman ini di dalam bingkai tak terlihat.', 'Pasang X-Frame-Options atau frame-ancestors di CSP.'],
    galat: [2, 'Application Error Disclosure', 'Pesan galat menampilkan isi dapur aplikasi.', 'Tangkap galat di server, lalu kirim pesan umum.'],
    nosniff: [2, 'X-Content-Type-Options Header Missing', 'Browser boleh menebak jenis file, yang kadang berbahaya.', 'Pasang X-Content-Type-Options: nosniff.'],
    powered: [2, 'Server Leaks Information via "X-Powered-By" HTTP Response Header Field(s)', 'Penyerang tahu kerangka kerja yang dipakai.', "Matikan dengan app.disable('x-powered-by') atau helmet."],
    versi: [2, 'Server Leaks Version Information via "Server" HTTP Response Header Field', 'Nomor versi Nginx terlihat.', 'Tambahkan server_tokens off; di Nginx.'],
    httponly: [2, 'Cookie No HttpOnly Flag', 'Cookie bisa dibaca JavaScript, termasuk skrip penyerang.', 'Tambahkan httpOnly: true.'],
    samesite: [2, 'Cookie without SameSite Attribute', 'Cookie ikut terkirim saat situs lain memanggil situs ini.', "Tambahkan sameSite: 'lax'."],
  };
  async function pindai(target) {
    const h = new Map(), tambah = (id, url, bukti) => { if (!h.has(id)) h.set(id, { id, url, bukti }); }, minta = (u, o = {}) => Mesin.mintaIkuti(A.S, u, { asal: 'pindai', kepala: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) LabPindai', ...(o.badan ? { 'content-type': 'application/json' } : {}) }, ...o });
    const awal = await minta(target); if (awal.gagal) return { gagal: awal.sebab }; const dasar = new URL(awal.url), antre = [dasar.href], lihat = new Set(), titik = new Set(), kirim = new Map(); let jumlah = 1;
    while (antre.length && lihat.size < 25) {
      const u = antre.shift(); if (lihat.has(u)) continue; lihat.add(u); const r = await minta(u); jumlah++; if (r.gagal) continue; const k = r.kepala, tipe = k['content-type'] ?? '';
      if (r.status < 400 && /html/.test(tipe)) { if (!k['content-security-policy']) tambah('csp', u, 'Header tidak ada'); if (!k['x-frame-options'] && !/frame-ancestors/.test(k['content-security-policy'] ?? '')) tambah('bingkai', u, 'Header tidak ada'); }
      if (r.status < 400 && !k['x-content-type-options']) tambah('nosniff', u, 'Header tidak ada'); if (k['x-powered-by']) tambah('powered', u, 'X-Powered-By: ' + k['x-powered-by']); if (/\d/.test(k.server ?? '')) tambah('versi', u, 'Server: ' + k.server);
      for (const c of [].concat(k['set-cookie'] ?? [])) { if (!/httponly/i.test(c)) tambah('httponly', u, c); if (!/samesite/i.test(c)) tambah('samesite', u, c); }
      if (/html/.test(tipe)) for (const m of r.isi.matchAll(/(?:href|src|action)=["']([^"'#]+)["']/g)) { const x = new URL(m[1], u); if (x.origin === dasar.origin) { if (x.search) titik.add(x.pathname + x.search.replace(/=[^&]*/g, '=')); antre.push(x.origin + x.pathname); } }
      if (/html|javascript/.test(tipe)) { for (const m of r.isi.matchAll(/["'`](\/[\w/-]*\?[\w-]+=)/g)) titik.add(m[1]); for (const m of r.isi.matchAll(/fetch\(\s*["'`](\/[\w/-]+)["'`]\s*,\s*\{[\s\S]{0,200}?method:\s*["'](\w+)["'][\s\S]{0,300}?JSON\.stringify\(\s*(?:\{([^}]*)\})?/g)) kirim.set(m[1], [...(m[3] ?? '').matchAll(/(\w+)\s*(?=[:,}]|$)/g)].map((y) => y[1])); for (const m of r.isi.matchAll(/fetch\(\s*["'`](\/[\w/-]+)["'`]\s*\)/g)) antre.push(dasar.origin + m[1]); }
    }
    for (const t of titik) { const u = new URL(t, dasar), nama = [...u.searchParams.keys()][0], coba = async (v) => { jumlah++; const x = new URL(u.pathname, dasar); x.searchParams.set(nama, v); return minta(x.href); }; const petik = await coba("'"), biasa = await coba('zzz'), selalu = await coba("zzz' OR '1'='1"); if (/SQL syntax/i.test(petik.isi ?? '') || (selalu.status === 200 && biasa.status === 200 && selalu.isi.length > biasa.isi.length + 20 && !selalu.isi.includes("OR '1'") && !selalu.isi.includes('OR &#39;1'))) tambah('sqli', u.pathname + '?' + nama + '=', "zzz' OR '1'='1"); if (/\bat (?:async )?[\w.]+ \(file:|SQL syntax/.test(petik.isi ?? '')) tambah('galat', u.pathname, petik.isi.match(/Error: [^<\n]{0,90}/)?.[0] ?? ''); const x = await coba('<script>lab()</script>'); if (/html/.test(x.kepala?.['content-type'] ?? '') && x.isi.includes('<script>lab()</script>')) tambah('xss', u.pathname + '?' + nama + '=', '<script>lab()</script>'); }
    for (const [t, n] of kirim) { const medan = n.length ? n : ['nama', 'isi', 'sandi'], isi = (v) => JSON.stringify(Object.fromEntries(medan.map((y) => [y, v]))); jumlah++; const r = await minta(dasar.origin + t, { metode: 'POST', badan: isi("'") }); if (/SQL syntax/i.test(r.isi ?? '')) { tambah('sqli', 'POST ' + t, r.isi.match(/You have an error[^<\n"]{0,60}/)?.[0] ?? ''); tambah('galat', 'POST ' + t, 'Pesan dari MySQL ikut terkirim'); } for (const c of [].concat(r.kepala?.['set-cookie'] ?? [])) { if (!/httponly/i.test(c)) tambah('httponly', 'POST ' + t, c.split(';')[0]); if (!/samesite/i.test(c)) tambah('samesite', 'POST ' + t, c.split(';')[0]); } }
    for (const f of ['/.env', '/.git/HEAD', '/package.json', '/server.js', '/backup.sql']) { jumlah++; const r = await minta(dasar.origin + f); if (r.status === 200 && !/text\/html/.test(r.kepala['content-type'] ?? '')) tambah('file', f, r.isi.split('\n')[0].slice(0, 60)); }
    return { target: dasar.href, jumlah, temuan: [...h.values()].sort((a, b) => PERIKSA[a.id][0] - PERIKSA[b.id][0]) };
  }
  function gambar() {
    $('pi-mulai').disabled = sibuk; if (sibuk) { $('pi-isi').replaceChildren(buat('p', 'Memindai…')); return; } if (!hasil) return; if (hasil.gagal) { $('pi-isi').replaceChildren(buat('p', 'Target tidak bisa dibuka.', 'buruk'), buat('p', hasil.gagal)); return; }
    $('pi-isi').replaceChildren(buat('h3', hasil.temuan.length ? `${hasil.temuan.length} peringatan` : 'Tidak ada peringatan'), buat('p', `${hasil.jumlah} permintaan dikirim ke ${hasil.target}`), ...hasil.temuan.map((t) => { const [r, n, a, c] = PERIKSA[t.id], d = buat('details', undefined, 'pi-temuan'), s = buat('summary'); d.dataset.temuan = t.id; d.open = terbuka.has(t.id); d.addEventListener('toggle', () => { if (d.open === terbuka.has(t.id)) return; if (d.open) { terbuka.add(t.id); Mesin.catat(A.S, 'pindai:baca:' + t.id); A.segarkan(); } else terbuka.delete(t.id); }); s.append(buat('span', RISIKO[r], 'risiko r' + r), n); d.append(s, buat('p', a), buat('p', 'Di: ' + t.url), ...(t.bukti ? [buat('pre', t.bukti)] : []), buat('p', 'Perbaikan: ' + c)); return d; }));
  }
  $('pi-form').addEventListener('submit', async (e) => { e.preventDefault(); sibuk = true; terbuka.clear(); gambar(); hasil = await pindai($('pi-url').value.trim()); sibuk = false; if (!hasil.gagal) { A.S.pindai = { target: hasil.target, temuan: hasil.temuan.map((t) => t.id) }; Mesin.catat(A.S, `pindai:${hasil.target}:${hasil.temuan.map((t) => t.id).join(',')}`); } A.segarkan(); });
  return { gambar, kosongkan() { hasil = null; $('pi-url').value = 'http://localhost:3000/'; $('pi-isi').replaceChildren(buat('p', 'Pemindai membuka situs Anda seperti penyerang: mengikuti tautan, mencoba masukan aneh, lalu melaporkan celahnya. Ia hanya bisa menjangkau situs di dalam lab ini.')); } };
};

// ---------- Pemantau ----------
const AplikasiPantau = (A) => {
  const { $, buat } = A; let tab = 'layanan';
  for (const b of $('pt-tab').children) b.addEventListener('click', () => { tab = b.dataset.pt; Mesin.catat(A.S, 'pt:' + tab); A.segarkan(); });
  return {
    gambar() {
      const M = A.S.mesin.laptop, w = $('pt-isi'); for (const b of $('pt-tab').children) b.classList.toggle('aktif', b.dataset.pt === tab);
      if (tab === 'layanan') { const r = [['mysql', 'MySQL', '3306'], ['nginx', 'Nginx', '80'], ['docker', 'Docker', '-']].map(([k, n, p]) => [n, k in M.layanan ? (M.layanan[k] ? 'Jalan' : 'Mati') : 'Belum terpasang', M.layanan[k] ? p : '-']); for (const [k, P] of Mesin.hidup) if (P.M === M && P.port) r.push([Mesin.ujung(P.jalur), 'Jalan', k.split(':')[1]]); if (A.S.liveServer) r.push(['Live Server', 'Jalan', '5500']); w.replaceChildren(A.tabel(['Program', 'Keadaan', 'Port'], r)); } else if (tab === 'akses') { const b = (Mesin.baca(M, '/var/log/nginx/access.log') ?? '').trim().split('\n').filter(Boolean).slice(-40).reverse(); w.replaceChildren(b.length ? A.tabel(['Waktu', 'Permintaan', 'Status'], b.map((x) => { const m = x.match(/\[[^:]+:([\d:]+)[^\]]*\] "(.*?) HTTP[^"]*" (\d+)/); return m ? [m[1], m[2], m[3]] : [x, '', '']; })) : buat('p', 'Belum ada catatan. Nginx mencatat setiap permintaan yang lewat di sini.')); } else { const b = Waf.bacaLog(Mesin.baca(M, '/var/log/nginx/modsec_audit.log')).slice(0, 30); w.replaceChildren(...(b.length ? b.map((x) => { const d = buat('details', undefined, 'pi-temuan'), s = buat('summary'); d.dataset.waf = x.blokir ? 'blokir' : 'catat'; s.append(buat('span', x.blokir ? 'Diblokir' : 'Dicatat', 'risiko r' + (x.blokir ? 0 : 2)), x.baris); d.append(s, ...(x.badan ? [buat('pre', x.badan)] : []), A.tabel(['Aturan', 'Pesan'], x.aturan.map((a) => [a.id, a.pesan]))); return d; }) : [buat('p', M.paket.includes('modsecurity') ? 'WAF belum mencatat serangan.' : 'WAF belum terpasang.')])); }
    }, kosongkan() { tab = 'layanan'; },
  };
};

// ---------- Domain ----------
const AplikasiDomain = (A) => {
  const { $, U, buat, tombol } = A;
  function gambar() {
    const D = A.S.domain; $('dm-form').hidden = !!D; $('dm-punya').hidden = !D; $('dm-ambil').hidden = !!D || !U.domainDicari; if (D || U.domainDicari) $('dm-hasil').textContent = D ? '' : `${U.domainDicari} masih tersedia.`; if (!D) return; $('dm-nama-punya').textContent = `${D.nama} milik Anda`;
    $('dm-catatan').replaceChildren(...(D.catatan.length ? D.catatan.map((c, i) => { const tr = buat('tr'), td = buat('td'); td.append(tombol('Hapus', () => { D.catatan.splice(i, 1); A.segarkan(); })); tr.append(buat('td', c.tipe), buat('td', c.nama), buat('td', c.nilai), td); return tr; }) : [(() => { const tr = buat('tr'), td = buat('td', 'Belum ada catatan. Domain ini belum menunjuk ke mana pun.'); td.colSpan = 4; tr.append(td); return tr; })()]));
  }
  $('dm-form').addEventListener('submit', (e) => { e.preventDefault(); const n = $('dm-cari').value.trim().toLowerCase().replace(/\.example$/, ''); U.domainDicari = /^[a-z0-9]([a-z0-9-]{1,40}[a-z0-9])$/.test(n) ? n + '.example' : null; if (!U.domainDicari) $('dm-hasil').textContent = 'Pakai huruf, angka, atau strip, minimal tiga karakter dan tanpa spasi.'; A.segarkan(); });
  $('dm-ambil').addEventListener('click', () => { A.S.domain = { nama: U.domainDicari, catatan: [] }; A.segarkan(); });
  $('dm-catat').addEventListener('submit', (e) => {
    e.preventDefault(); const c = { tipe: $('dm-tipe').value, nama: $('dm-nama').value.trim() || '@', nilai: $('dm-nilai').value.trim() }, ip = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/; $('dm-galat').textContent = !c.nilai ? 'Isi nilainya dulu.' : c.tipe === 'A' && !ip.test(c.nilai) ? 'Catatan A harus berisi alamat IP, misalnya 203.0.113.10.' : ''; if ($('dm-galat').textContent) return;
    A.S.domain.catatan = [...A.S.domain.catatan.filter((x) => !(x.tipe === c.tipe && x.nama === c.nama)), c]; $('dm-nilai').value = ''; A.segarkan();
  });
  return { gambar, kosongkan() { U.domainDicari = null; $('dm-hasil').textContent = ''; } };
};
