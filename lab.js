// Tampilan lab: jendela, aplikasi, dan panel petunjuk. Cara kerja komputernya ada di lab-mesin.js.
{
  const { PROYEK, RUMAH, baca, tulis, lihat, ikuti, anak, catat, prompt, sesiBaru } = Mesin;
  const $ = (id) => document.getElementById(id);
  const meja = $('meja');

  const buat = (tag, teks, kelas) => {
    const el = document.createElement(tag);
    if (teks !== undefined) el.textContent = teks;
    if (kelas) el.className = kelas;
    return el;
  };
  const ingatan = {
    baca(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* lanjut tanpa menyimpan */ } },
  };

  // ---------- Keadaan ----------
  let S;
  let selesai = new Set(ingatan.baca('warung-lab-selesai') ?? []);
  // Keadaan tampilan yang ikut diperiksa oleh tugas
  const U = { editor: null, url: null, halaman: null, mysql: { terhubung: false, pengguna: '', sandi: '' }, domainDicari: null };
  const kini = () => S.tab[S.tabAktif];
  const tugas = () => Lab.TUGAS[S.tugas];

  function mulaiTugas(i, bersih) {
    if (bersih) {
      S = Mesin.baru();
      S.tab = [sesiBaru(1)]; S.tabAktif = 0; S.nomorTab = 1;
      tutupEditor(); putusMysql(); kosongkanBrowser();
      U.domainDicari = null;
      for (const j of meja.children) j.hidden = true;
    }
    if (bersih) { aktif = null; tandai(); }
    S.tugas = i; S.langkah = 0; S.jejak = [];
    if (aktif) catat(S, 'app:' + aktif);
    Lab.siapkan(S, i + 1);
    $('daftar-tugas').open = false;
    if (bersih) gambarDomain();
    segarkan();
  }

  let simpanNanti;
  function simpanKeadaan() {
    clearTimeout(simpanNanti);
    simpanNanti = setTimeout(() => ingatan.tulis('warung-lab-1', S), 300);
  }

  addEventListener('pagehide', () => ingatan.tulis('warung-lab-1', S));

  // Dipanggil setelah setiap tindakan: gambar ulang yang berubah, lalu periksa tugas.
  function segarkan() {
    gambarTerminal(); gambarBerkas(); gambarDaftarEditor(); gambarPohon();
    periksa();
    gambarPanel(); sorot(); simpanKeadaan();
  }

  // ---------- Jendela ----------
  const UKURAN = { berkas: [5, 6, 56, 70], editor: [3, 3, 72, 82], terminal: [20, 12, 76, 80], browser: [26, 5, 72, 86], mysql: [6, 4, 88, 90], domain: [14, 7, 66, 84] };
  const IKON = { kecil: ['Kecilkan', 'M2 11h10'], besar: ['Besarkan', 'M2 2h10v10H2z'], tutup: ['Tutup', 'M2 2l10 10M12 2L2 12'] };
  let tumpuk = 1, aktif = null;
  const jendela = (app) => $('j-' + app);

  for (const j of [...meja.children]) {
    const [x, y, w, h] = UKURAN[j.dataset.app];
    Object.assign(j.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' });
    const kepala = j.querySelector('header');
    for (const [aksi, [nama, d]] of Object.entries(IKON)) {
      const b = buat('button', undefined, aksi);
      b.type = 'button'; b.setAttribute('aria-label', nama);
      b.innerHTML = `<svg viewBox="0 0 14 14"><path d="${d}"/></svg>`;
      b.addEventListener('click', () => {
        if (aksi === 'besar') j.classList.toggle('maks');
        else { j.hidden = true; aktif = puncak(); tandai(); sorot(); }
      });
      kepala.append(b);
    }
    j.addEventListener('pointerdown', () => { if (aktif !== j.dataset.app) { depankan(j.dataset.app); segarkan(); } }, true);
    kepala.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || j.classList.contains('maks') || matchMedia('(max-width:960px)').matches) return;
      const a = j.getBoundingClientRect(), m = meja.getBoundingClientRect();
      const dx = e.clientX - a.left, dy = e.clientY - a.top;
      kepala.setPointerCapture(e.pointerId);
      const geser = (g) => {
        j.style.left = Math.min(m.width - 90, Math.max(90 - a.width, g.clientX - m.left - dx)) + 'px';
        j.style.top = Math.min(m.height - 40, Math.max(0, g.clientY - m.top - dy)) + 'px';
      };
      kepala.addEventListener('pointermove', geser);
      kepala.addEventListener('lostpointercapture', () => kepala.removeEventListener('pointermove', geser), { once: true });
    });
  }
  const puncak = () => [...meja.children].filter((j) => !j.hidden).sort((a, b) => b.style.zIndex - a.style.zIndex)[0]?.dataset.app ?? null;
  function tandai() {
    for (const j of meja.children) {
      j.classList.toggle('depan', j.dataset.app === aktif);
      document.querySelector(`[data-buka=${j.dataset.app}]`).classList.toggle('buka', !j.hidden);
    }
  }
  function depankan(app) { jendela(app).style.zIndex = ++tumpuk; aktif = app; catat(S, 'app:' + app); tandai(); }
  function buka(app) {
    jendela(app).hidden = false;
    depankan(app);
    if (app === 'terminal') gulirTerminal();
  }
  $('dok').addEventListener('click', (e) => {
    const b = e.target.closest('[data-buka]');
    if (!b) return;
    buka(b.dataset.buka);
    if (b.dataset.buka === 'terminal') $('term-in').focus({ preventScroll: true });
    segarkan();
  });

  // ---------- Berkas ----------
  let folderKini = RUMAH;
  function gambarBerkas() {
    const M = S.mesin.laptop;
    if (ikuti(M, folderKini)?.t !== 'd') folderKini = RUMAH;
    $('bk-jalur').textContent = folderKini;
    $('bk-naik').disabled = folderKini === '/';
    const baris = anak(M, folderKini).filter((n) => !n.startsWith('.') || n === '.env').map((n) => {
      const j = (folderKini === '/' ? '' : folderKini) + '/' + n;
      const li = buat('li');
      const tombol = (teks, kerja) => { const b = buat('button', teks); b.type = 'button'; b.addEventListener('click', kerja); return b; };
      if (ikuti(M, j)?.t === 'd') li.append(tombol(n + '/', () => { folderKini = j; segarkan(); }));
      else {
        li.append(buat('span', n), tombol('Edit', () => { bukaFile({ mesin: 'laptop', jalur: j, sudo: false }); segarkan(); }));
        if (n.endsWith('.html')) li.append(tombol('Buka di Browser', () => { buka('browser'); kunjungi('file://' + j); segarkan(); }));
      }
      return li;
    });
    $('bk-daftar').replaceChildren(...(baris.length ? baris : [buat('li', 'Folder ini kosong.')]));
  }
  $('bk-naik').addEventListener('click', () => { folderKini = Mesin.induk(folderKini); segarkan(); });

  // ---------- Editor ----------
  const draf = new Map(); // tulisan yang belum disimpan, per file
  const kunciFile = (f) => f.mesin + ':' + f.jalur;
  const isiEditor = $('ed-isi');

  function tutupEditor() { U.editor = null; draf.clear(); }
  function statusEditor(teks) {
    const f = U.editor;
    $('ed-status').textContent = teks ?? (!f ? 'Belum ada file yang dibuka' : `${f.mesin === 'server' ? 'server:' : ''}${f.jalur}${f.sudo ? ' (administrator)' : ''}${draf.has(kunciFile(f)) ? ', belum disimpan' : ''}`);
  }
  function bukaFile(f) {
    U.editor = { ...f, teks: draf.get(kunciFile(f)) ?? baca(S.mesin[f.mesin], f.jalur) ?? '' };
    isiEditor.value = U.editor.teks;
    isiEditor.scrollTop = 0;
    catat(S, 'ed:buka:' + f.jalur);
    buka('editor');
    statusEditor();
  }
  function gantiTeks(teks) {
    U.editor.teks = teks;
    if (teks === (baca(S.mesin[U.editor.mesin], U.editor.jalur) ?? '')) draf.delete(kunciFile(U.editor)); else draf.set(kunciFile(U.editor), teks);
    statusEditor();
  }
  function simpanFile() {
    const f = U.editor;
    if (!f) return statusEditor('Buka atau buat file dulu.');
    if (Mesin.milikSistem(f.jalur) && !f.sudo) return statusEditor('Izin ditolak. File sistem harus dibuka dengan sudo nano.');
    tulis(S.mesin[f.mesin], f.jalur, f.teks);
    draf.delete(kunciFile(f));
    catat(S, 'ed:simpan:' + f.jalur);
    segarkan();
    statusEditor('Tersimpan: ' + f.jalur);
  }
  function gambarDaftarEditor() {
    const M = S.mesin.laptop;
    const semua = Object.keys(M.berkas).filter((j) => j.startsWith(PROYEK + '/') && M.berkas[j].t === 'f' && !j.includes('/node_modules/')).sort();
    const f = U.editor;
    // File bisa dipindah atau dihapus lewat terminal
    if (f && !draf.has(kunciFile(f)) && baca(S.mesin[f.mesin], f.jalur) === null && pernahAda.has(kunciFile(f))) { U.editor = null; }
    if (U.editor && baca(S.mesin[U.editor.mesin], U.editor.jalur) !== null) pernahAda.add(kunciFile(U.editor));
    isiEditor.disabled = !U.editor;
    if (!U.editor) isiEditor.value = '';
    $('ed-simpan').disabled = !U.editor;
    $('ed-daftar').replaceChildren(...semua.map((j) => {
      const li = buat('li'), b = buat('button', j.slice(PROYEK.length + 1) + (draf.has('laptop:' + j) ? ' *' : ''), U.editor?.jalur === j && U.editor.mesin === 'laptop' ? 'aktif' : '');
      b.type = 'button'; b.dataset.file = j;
      b.addEventListener('click', () => { bukaFile({ mesin: 'laptop', jalur: j, sudo: false }); segarkan(); });
      li.append(b);
      return li;
    }));
    if (!/^Tersimpan/.test($('ed-status').textContent)) statusEditor();
  }
  const pernahAda = new Set();

  isiEditor.addEventListener('input', () => { gantiTeks(isiEditor.value); segarkan(); });
  isiEditor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); simpanFile(); }
  });
  $('ed-simpan').addEventListener('click', simpanFile);
  $('ed-baru').addEventListener('click', () => { $('ed-form').hidden = !$('ed-form').hidden; if (!$('ed-form').hidden) $('ed-nama').focus({ preventScroll: true }); sorot(); });
  $('ed-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = $('ed-nama').value.trim();
    if (!/^[\w.-]+(\/[\w.-]+)*$/.test(nama)) return statusEditor('Nama file hanya boleh huruf, angka, titik, strip, dan garis bawah.');
    const jalur = `${PROYEK}/${nama}`;
    if (!lihat(S.mesin.laptop, jalur)) tulis(S.mesin.laptop, jalur, '');
    $('ed-nama').value = ''; $('ed-form').hidden = true;
    bukaFile({ mesin: 'laptop', jalur, sudo: false });
    segarkan();
  });

  // ---------- Terminal ----------
  const masukan = $('term-in');
  let posisiRiwayat = null;
  const gulirTerminal = () => { $('term').scrollTop = $('term').scrollHeight; };

  function gambarTerminal() {
    const t = kini();
    $('term-out').replaceChildren(...t.keluaran.map((b) => {
      const d = buat('div', undefined, /^[|+]/.test(b.t) ? 'tabel' : '');
      if (b.j === 'masuk') d.append(buat('b', b.p));
      d.append(b.t);
      return d;
    }));
    $('term-prompt').textContent = prompt(t);
    $('term-form').hidden = t.mode === 'proses';
    $('term-henti').disabled = t.mode === 'shell';
    masukan.classList.toggle('rahasia', t.mode === 'sandi');
    $('term-tab').replaceChildren(...S.tab.map((x, i) => {
      const b = buat('button', (x.mesin === 'server' ? 'server' : 'Tab ' + x.id) + (x.mode === 'proses' ? ' (server jalan)' : x.mode === 'mysql' ? ' (mysql)' : ''), i === S.tabAktif ? 'aktif' : '');
      b.type = 'button'; b.dataset.mode = x.mode;
      b.addEventListener('click', () => { S.tabAktif = i; posisiRiwayat = null; segarkan(); });
      return b;
    }));
    $('term-tambah').disabled = S.tab.length >= 4;
    gulirTerminal();
  }

  function jalankan(baris) {
    const t = kini();
    for (const p of Mesin.terminal(S, t, baris)) {
      if (p.editor) bukaFile(p.editor);
      if (p.tutupTab) {
        if (S.tab.length > 1) { S.tab.splice(S.tabAktif, 1); S.tabAktif = Math.max(0, S.tabAktif - 1); } else jendela('terminal').hidden = true;
        aktif = puncak(); tandai();
      }
    }
    posisiRiwayat = null;
    segarkan();
  }

  $('term-form').addEventListener('submit', (e) => { e.preventDefault(); const b = masukan.value; masukan.value = ''; jalankan(b); });
  const henti = () => { Mesin.hentikan(S, kini()); masukan.value = ''; segarkan(); };
  $('term-henti').addEventListener('click', henti);
  $('term-tambah').addEventListener('click', () => { S.tab.push(sesiBaru(++S.nomorTab)); S.tabAktif = S.tab.length - 1; segarkan(); masukan.focus({ preventScroll: true }); });
  jendela('terminal').addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'c' && !String(getSelection())) { e.preventDefault(); henti(); }
  });
  masukan.addEventListener('keydown', (e) => {
    const t = kini();
    if (e.key === 'Tab' && !e.shiftKey && masukan.value && t.mode === 'shell') { e.preventDefault(); masukan.value = Mesin.lengkapi(S, t, masukan.value); return; }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const r = t.riwayat;
    if (!r.length) return;
    posisiRiwayat = Math.min(r.length, Math.max(0, (posisiRiwayat ?? r.length) + (e.key === 'ArrowUp' ? -1 : 1)));
    masukan.value = r[posisiRiwayat] ?? '';
  });
  $('term').addEventListener('click', () => { if (!String(getSelection())) masukan.focus({ preventScroll: true }); });

  // ---------- Browser ----------
  const bingkai = $('br-halaman');

  // Disisipkan ke halaman latihan: fetch() dan tautan dialihkan ke server tiruan.
  const JEMBATAN = `(()=>{let n=0;const t={};
addEventListener('message',e=>{if(e.source!==parent)return;const d=e.data,p=t[d.id];if(!p)return;delete t[d.id];d.gagal?p[1](new TypeError('Failed to fetch')):p[0](new Response(d.isi,{status:d.status,headers:{'Content-Type':d.tipe}}))});
window.fetch=(u,o={})=>new Promise((a,b)=>{const id=++n;t[id]=[a,b];parent.postMessage({lab:1,id,url:String(u),metode:o.method||'GET',badan:o.body},'*')});
addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;parent.postMessage({lab:1,klik:b.id||b.textContent.trim()},'*');if(b.tagName==='A'&&b.getAttribute('href')&&!e.defaultPrevented){e.preventDefault();parent.postMessage({lab:1,buka:b.getAttribute('href')},'*')}});
addEventListener('submit',e=>{if(!e.defaultPrevented){e.preventDefault();parent.postMessage({lab:1,buka:e.target.getAttribute('action')||''},'*')}});
})()`;

  const mintaAman = (...a) => { try { return Mesin.minta(S, ...a); } catch { return { gagal: 'ERR_INVALID_URL', sebab: 'Alamatnya tidak bisa dibaca. Periksa ejaannya.' }; } };

  // Menyatukan CSS dan JavaScript ke dalam halaman, karena server tiruan tidak punya alamat sungguhan.
  function rakit(html, url) {
    const d = new DOMParser().parseFromString(html, 'text/html');
    const ambil = (alamat) => { try { const h = mintaAman(new URL(alamat, url).href); return h.gagal || h.status !== 200 || typeof h.isi !== 'string' ? null : h.isi; } catch { return null; } };
    for (const l of d.querySelectorAll('link[rel=stylesheet][href]')) { const s = d.createElement('style'); s.textContent = (ambil(l.getAttribute('href')) ?? '').replaceAll('</style', '<\\/style'); l.replaceWith(s); }
    for (const s of d.querySelectorAll('script[src]')) { const x = d.createElement('script'); x.textContent = (ambil(s.getAttribute('src')) ?? '').replaceAll('</script', '<\\/script'); s.replaceWith(x); }
    const j = d.createElement('script'); j.textContent = JEMBATAN;
    d.head.prepend(j);
    return '<!DOCTYPE html>' + d.documentElement.outerHTML;
  }

  function kosongkanBrowser() {
    U.url = U.halaman = null;
    $('br-alamat').value = ''; $('br-aman').textContent = '';
    bingkai.hidden = true; bingkai.srcdoc = '';
    $('br-pesan').replaceChildren(buat('h3', 'Halaman kosong'), buat('p', 'Ketik alamat di kolom atas, lalu klik Buka. Browser ini hanya mengenal situs yang Anda buat sendiri di lab.'));
  }

  function kunjungi(alamat) {
    alamat = alamat.trim();
    if (!alamat) return;
    const h = mintaAman(alamat.startsWith('/') ? 'file://' + alamat : alamat);
    const aman = $('br-aman');
    if (h.gagal) {
      U.url = alamat; U.halaman = null;
      catat(S, `gagal:${h.gagal}:${alamat}`);
      aman.textContent = ''; bingkai.hidden = true;
      $('br-alamat').value = alamat;
      const kode = buat('p'); kode.append(buat('code', h.gagal));
      $('br-pesan').replaceChildren(buat('h3', 'Halaman tidak bisa dibuka'), buat('p', h.sebab), kode);
      return;
    }
    U.url = h.url;
    U.halaman = typeof h.isi === 'string' ? h.isi : JSON.stringify(h.isi, null, 2);
    catat(S, `muat:${h.status}:${h.url}`);
    $('br-alamat').value = h.url;
    const skema = h.url.split(':')[0];
    aman.textContent = { https: 'Aman', http: 'Tidak aman', file: 'File' }[skema];
    aman.className = skema === 'https' ? 'ya' : skema === 'http' ? 'tidak' : '';
    $('br-pesan').replaceChildren();
    bingkai.hidden = false;
    const teks = h.tipe !== 'html';
    if (teks) { const p = buat('pre', U.halaman); bingkai.srcdoc = p.outerHTML; } else bingkai.srcdoc = rakit(U.halaman, h.url);
  }

  $('br-form').addEventListener('submit', (e) => { e.preventDefault(); kunjungi($('br-alamat').value); segarkan(); });
  $('br-muat').addEventListener('click', () => { kunjungi(U.url ?? $('br-alamat').value); segarkan(); });
  addEventListener('message', (e) => {
    if (e.source !== bingkai.contentWindow || !e.data?.lab) return;
    const d = e.data;
    const penuh = (u) => { try { return new URL(u, U.url).href; } catch { return u; } };
    if (d.id) {
      const url = penuh(d.url);
      let badan; try { badan = JSON.parse(d.badan); } catch { /* badan bukan JSON */ }
      const h = url.startsWith('file:') ? { gagal: 'ERR_FAILED' } : mintaAman(url, { metode: String(d.metode).toUpperCase(), badan });
      if (h.log && S.proses) S.tab.find((t) => t.id === S.proses.sesi)?.keluaran.push({ j: 'biasa', t: h.log });
      bingkai.contentWindow.postMessage(h.gagal ? { id: d.id, gagal: true } : { id: d.id, status: h.status, tipe: h.tipe === 'json' ? 'application/json' : 'text/html', isi: typeof h.isi === 'string' ? h.isi : JSON.stringify(h.isi) }, '*');
    } else if (typeof d.klik === 'string') catat(S, 'klik:' + d.klik.slice(0, 60));
    else if (typeof d.buka === 'string') kunjungi(penuh(d.buka));
    segarkan();
  });

  // ---------- MySQL ----------
  let sesiSql = null, tabelKini = null;
  const LAYAR = ['my-kosong', 'my-db-form', 'my-tabel-form', 'my-data', 'my-sql-form'];
  const layar = (id) => { for (const l of LAYAR) $(l).hidden = l !== id; $('my-galat').textContent = ''; };
  const halamanMysql = (id) => { for (const l of ['my-awal', 'my-form', 'my-kerja']) $(l).hidden = l !== id; };

  function putusMysql() {
    sesiSql = null; tabelKini = null; U.mysql = { terhubung: false, pengguna: '', sandi: '' };
    halamanMysql('my-awal'); layar('my-kosong');
    $('my-log-isi').textContent = 'Belum ada.';
  }
  function bacaForm() { return { nama: 'Laptop', host: $('my-host').value.trim(), port: $('my-port').value.trim(), pengguna: $('my-pengguna').value.trim(), sandi: $('my-sandi').value }; }
  function tes(k) {
    if (!['127.0.0.1', 'localhost'].includes(k.host)) return `Tidak bisa menghubungi ${k.host}. Di lab ini MySQL ada di 127.0.0.1.`;
    if (k.port !== '3306') return `Tidak ada MySQL di port ${k.port}. Port bawaannya 3306.`;
    if (!S.mesin.laptop.layanan.mysql) return 'MySQL belum terpasang atau sedang mati. Periksa dengan systemctl status mysql di Terminal.';
    return Mesin.masukMysql(S, k.pengguna, k.sandi);
  }
  function statusMysql(galat) {
    $('my-status').textContent = galat ?? 'Koneksi berhasil.';
    $('my-status').className = galat ? 'buruk' : 'baik';
  }
  function hubungkan(k) {
    const g = tes(k);
    if (g) {
      for (const n of ['host', 'port', 'pengguna', 'sandi']) $('my-' + n).value = k[n];
      halamanMysql('my-form'); statusMysql(g); return;
    }
    S.koneksi = k;
    sesiSql = { pengguna: k.pengguna, basis: null };
    Object.assign(U.mysql, { terhubung: true });
    catat(S, 'gui:hubung');
    halamanMysql('my-kerja'); layar('my-kosong');
  }
  // Semua klik di aplikasi ini lewat sini, supaya perintah SQL-nya selalu terlihat.
  function kirimSql(q) {
    const log = $('my-log-isi');
    log.textContent = (log.textContent === 'Belum ada.' ? '' : log.textContent + '\n') + q;
    $('my-log').scrollTop = $('my-log').scrollHeight;
    const h = S.mesin.laptop.layanan.mysql ? Mesin.sql(S, sesiSql, q) : { galat: 'ERROR 2013 (HY000): Lost connection to MySQL server' };
    $('my-galat').textContent = h.galat ?? '';
    return h;
  }
  function tabelHtml(h) {
    if (!h.baris.length) return buat('p', 'Belum ada baris.');
    const t = buat('table'), a = buat('thead'), b = buat('tbody'), r = buat('tr');
    r.append(...h.kolom.map((k) => buat('th', k))); a.append(r);
    b.append(...h.baris.map((x) => { const tr = buat('tr'); tr.append(...x.map((v) => buat('td', v === null ? 'NULL' : v))); return tr; }));
    t.append(a, b);
    return t;
  }
  function gambarPohon() {
    const simpanan = $('my-tersimpan');
    if (S.koneksi) {
      const b = buat('button', S.koneksi.nama); b.type = 'button'; b.dataset.koneksi = '';
      b.append(buat('small', `${S.koneksi.pengguna} di ${S.koneksi.host}:${S.koneksi.port}`));
      b.addEventListener('click', () => { hubungkan(S.koneksi); segarkan(); });
      simpanan.replaceChildren(b);
    } else simpanan.replaceChildren();
    if (!sesiSql) return;
    const punya = S.mysql.pengguna[sesiSql.pengguna]?.hak ?? [];
    $('my-pohon').replaceChildren(...Object.entries(S.mysql.basis).filter(([n]) => punya.includes(n) || punya.includes('*')).map(([n, tabel]) => {
      const li = buat('li'), b = buat('button', n, sesiSql.basis === n ? 'aktif' : ''), ul = buat('ul');
      b.type = 'button'; b.dataset.basis = n;
      b.addEventListener('click', () => { kirimSql(`USE ${n};`); segarkan(); });
      ul.append(...Object.keys(tabel).map((t) => {
        const l = buat('li'), k = buat('button', t, tabelKini === t && sesiSql.basis === n ? 'aktif' : '');
        k.type = 'button'; k.dataset.tabel = t;
        k.addEventListener('click', () => { if (sesiSql.basis !== n) kirimSql(`USE ${n};`); bukaTabel(t); segarkan(); });
        l.append(k); return l;
      }));
      li.append(b, ul);
      return li;
    }));
    if (!$('my-pohon').children.length) $('my-pohon').append(buat('li', 'Belum ada database'));
    $('my-tabel-baru').disabled = !sesiSql.basis;
  }
  function bukaTabel(t) {
    tabelKini = t;
    layar('my-data');
    $('my-baris-form').hidden = true;
    $('my-judul').textContent = `${sesiSql.basis}.${t}`;
    const h = kirimSql(`SELECT * FROM ${t};`);
    $('my-tabel').replaceChildren(...(h.galat ? [] : [tabelHtml(h)]));
    if (!h.galat) catat(S, `gui:lihat:${t}:${h.baris.length}`);
  }
  function barisKolom(nama = '', tipe = 'VARCHAR(100)', wajib = true) {
    const tr = buat('tr'), sel = (el) => { const td = buat('td'); td.append(el); return td; };
    const n = buat('input'); n.value = nama; n.setAttribute('aria-label', 'Nama kolom'); n.autocomplete = 'off'; n.autocapitalize = 'off'; n.spellcheck = false;
    const s = buat('select'); s.setAttribute('aria-label', 'Tipe kolom');
    s.append(...['VARCHAR(100)', 'INT', 'TEXT', 'DATE', 'DATETIME'].map((x) => buat('option', x))); s.value = tipe;
    const c = buat('input'); c.type = 'checkbox'; c.checked = wajib; c.setAttribute('aria-label', 'Wajib diisi');
    tr.append(sel(n), sel(s), sel(c));
    return tr;
  }
  function siapkanTabel(kolom = [['', 'VARCHAR(100)'], ['', 'VARCHAR(100)']]) {
    const tetap = buat('tr', undefined, 'tetap');
    tetap.append(buat('td', 'id'), buat('td', 'INT, kunci utama, otomatis'), buat('td', 'Ya'));
    $('my-kolom').replaceChildren(tetap, ...kolom.map((k) => barisKolom(...k)));
  }

  $('my-baru').addEventListener('click', () => { halamanMysql('my-form'); $('my-status').textContent = ''; sorot(); });
  $('my-batal').addEventListener('click', () => { halamanMysql('my-awal'); sorot(); });
  $('my-form').addEventListener('input', () => { Object.assign(U.mysql, { pengguna: $('my-pengguna').value.trim(), sandi: $('my-sandi').value }); $('my-status').textContent = ''; segarkan(); });
  $('my-tes').addEventListener('click', () => statusMysql(tes(bacaForm())));
  $('my-form').addEventListener('submit', (e) => { e.preventDefault(); hubungkan(bacaForm()); segarkan(); });
  $('my-putus').addEventListener('click', () => { putusMysql(); segarkan(); });
  $('my-db-baru').addEventListener('click', () => { layar('my-db-form'); $('my-db-nama').focus({ preventScroll: true }); sorot(); });
  $('my-db-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = $('my-db-nama').value.trim();
    if (!/^\w+$/.test(n)) { $('my-galat').textContent = 'Nama database hanya boleh huruf, angka, dan garis bawah.'; return; }
    const h = kirimSql(`CREATE DATABASE ${n};`);
    if (!h.galat) { kirimSql(`USE ${n};`); $('my-db-nama').value = ''; layar('my-kosong'); }
    segarkan();
  });
  $('my-tabel-baru').addEventListener('click', () => { layar('my-tabel-form'); siapkanTabel(); $('my-tabel-nama').focus({ preventScroll: true }); sorot(); });
  $('my-kolom-tambah').addEventListener('click', () => $('my-kolom').append(barisKolom()));
  $('my-tabel-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = $('my-tabel-nama').value.trim();
    const kolom = [...$('my-kolom').children].slice(1).map((tr) => { const [n, t, w] = tr.querySelectorAll('input,select'); return { n: n.value.trim(), t: t.value, w: w.checked }; }).filter((k) => k.n);
    const galat = !/^\w+$/.test(nama) ? 'Isi nama tabel dulu, tanpa spasi.' : !kolom.length ? 'Isi minimal satu nama kolom.' : kolom.some((k) => !/^\w+$/.test(k.n)) ? 'Nama kolom tidak boleh memakai spasi.' : new Set(['id', ...kolom.map((k) => k.n.toLowerCase())]).size <= kolom.length ? 'Ada nama kolom yang sama.' : '';
    if (galat) { $('my-galat').textContent = galat; return; }
    const h = kirimSql(`CREATE TABLE ${nama} (id INT AUTO_INCREMENT PRIMARY KEY, ${kolom.map((k) => `${k.n} ${k.t}${k.w ? ' NOT NULL' : ''}`).join(', ')});`);
    if (!h.galat) { $('my-tabel-nama').value = ''; bukaTabel(nama); }
    segarkan();
  });
  $('my-baris-baru').addEventListener('click', () => {
    const k = S.mysql.basis[sesiSql.basis]?.[tabelKini]?.kolom.filter((x) => !x.otomatis) ?? [];
    $('my-isian').replaceChildren(...k.flatMap((x) => {
      const l = buat('label', x.nama), i = buat('input');
      i.id = 'isian-' + x.nama; i.dataset.isian = x.nama; i.autocomplete = 'off'; l.htmlFor = i.id;
      if (/int/.test(x.tipe)) i.inputMode = 'numeric';
      return [l, i];
    }));
    $('my-baris-form').hidden = false; sorot();
  });
  $('my-baris-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const isian = [...$('my-isian').querySelectorAll('input')].filter((i) => i.value !== '');
    const h = kirimSql(`INSERT INTO ${tabelKini} (${isian.map((i) => i.dataset.isian).join(', ')}) VALUES (${isian.map((i) => (/^\d+$/.test(i.value) ? i.value : `'${i.value.replaceAll("'", "''")}'`)).join(', ')});`);
    if (!h.galat) bukaTabel(tabelKini);
    segarkan();
  });
  $('my-segar').addEventListener('click', () => { bukaTabel(tabelKini); segarkan(); });
  $('my-tab-sql').addEventListener('click', () => { layar('my-sql-form'); $('my-sql').focus({ preventScroll: true }); sorot(); });
  $('my-sql-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('my-sql').value.trim();
    if (!q) return;
    const h = kirimSql(q);
    $('my-hasil').replaceChildren(...(h.galat ? [] : [h.kolom ? tabelHtml(h) : buat('p', h.ok)]));
    if (!h.galat) catat(S, 'gui:sql:' + q.replace(/\s+/g, ' '));
    segarkan();
  });

  // ---------- Domain ----------
  function gambarDomain() {
    const D = S.domain;
    $('dm-form').hidden = !!D; $('dm-punya').hidden = !D;
    $('dm-ambil').hidden = !!D || !U.domainDicari;
    $('dm-hasil').textContent = !D && U.domainDicari ? `${U.domainDicari} masih tersedia.` : '';
    if (!D) return;
    $('dm-nama-punya').textContent = `${D.nama} milik Anda`;
    $('dm-catatan').replaceChildren(...(D.catatan.length ? D.catatan.map((c, i) => {
      const tr = buat('tr'), b = buat('button', 'Hapus'), td = buat('td'); b.type = 'button';
      b.addEventListener('click', () => { D.catatan.splice(i, 1); gambarDomain(); segarkan(); });
      td.append(b); tr.append(buat('td', c.tipe), buat('td', c.nama), buat('td', c.nilai), td);
      return tr;
    }) : [(() => { const tr = buat('tr'), td = buat('td', 'Belum ada catatan. Domain ini belum menunjuk ke mana pun.'); td.colSpan = 4; tr.append(td); return tr; })()]));
  }
  $('dm-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = $('dm-cari').value.trim().toLowerCase().replace(/\.example$/, '');
    U.domainDicari = /^[a-z0-9]([a-z0-9-]{1,40}[a-z0-9])$/.test(n) ? n + '.example' : null;
    gambarDomain();
    if (!U.domainDicari) $('dm-hasil').textContent = 'Pakai huruf, angka, atau strip, minimal tiga karakter dan tanpa spasi.';
    segarkan();
  });
  $('dm-ambil').addEventListener('click', () => { S.domain = { nama: U.domainDicari, catatan: [] }; gambarDomain(); segarkan(); });
  $('dm-catat').addEventListener('submit', (e) => {
    e.preventDefault();
    const c = { tipe: $('dm-tipe').value, nama: $('dm-nama').value.trim() || '@', nilai: $('dm-nilai').value.trim() };
    const ip = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
    $('dm-galat').textContent = !c.nilai ? 'Isi nilainya dulu.' : c.tipe === 'A' && !ip.test(c.nilai) ? 'Catatan A harus berisi alamat IP, misalnya 203.0.113.10.' : '';
    if ($('dm-galat').textContent) return;
    S.domain.catatan = [...S.domain.catatan.filter((x) => !(x.tipe === c.tipe && x.nama === c.nama)), c];
    $('dm-nilai').value = '';
    gambarDomain(); segarkan();
  });

  // ---------- Panel petunjuk ----------
  const teks = (t) => (typeof t === 'function' ? t(S) : t);
  // *tebal* dan `kode` menjadi elemen. Tidak memakai innerHTML.
  function kaya(el, sumber) {
    for (const b of sumber.split(/(`[^`]+`|(?<![\w`])\*[^*`]+\*(?!\w))/)) {
      if (/^`.+`$/s.test(b)) el.append(buat('code', b.slice(1, -1)));
      else if (/^\*.+\*$/s.test(b)) el.append(buat('strong', b.slice(1, -1)));
      else if (b) el.append(b);
    }
    return el;
  }

  function periksa() {
    const l = tugas().langkah;
    while (S.langkah < l.length && l[S.langkah].cek(S, U)) S.langkah++;
    if (S.langkah === l.length && !selesai.has(S.tugas + 1)) { selesai.add(S.tugas + 1); ingatan.tulis('warung-lab-selesai', [...selesai]); }
  }

  let panelTerakhir = '';
  function gambarPanel() {
    const kunci = `${S.tugas}-${S.langkah}-${S.domain?.nama}-${[...selesai]}`;
    if (kunci === panelTerakhir) return;
    panelTerakhir = kunci;
    const T = tugas(), n = T.langkah.length;
    $('nomor-tugas').textContent = `Tugas ${S.tugas + 1} dari ${Lab.TUGAS.length}${S.langkah < n ? `, langkah ${S.langkah + 1} dari ${n}` : ', selesai'}`;
    $('judul-tugas').textContent = T.judul;
    document.querySelector('#langkah-bar i').style.width = `${S.langkah / n * 100}%`;
    $('tugas').replaceChildren(...Lab.TUGAS.map((x, i) => {
      const li = buat('li'), b = buat('button');
      b.type = 'button';
      if (i === S.tugas) b.setAttribute('aria-current', 'true');
      b.append(buat('b', i + 1), x.judul, buat('em', selesai.has(i + 1) ? 'Selesai' : ''), buat('span', x.ringkas));
      b.addEventListener('click', () => mulaiTugas(i, true));
      li.append(b);
      return li;
    }));

    const ol = buat('ol');
    let elKini = null;
    ol.append(...T.langkah.map((l, i) => {
      const li = buat('li', undefined, i < S.langkah ? 'lewat' : i === S.langkah ? 'kini' : 'nanti');
      li.append(kaya(buat('p'), teks(l.t)));
      if (i !== S.langkah) return li;
      elKini = li; li.setAttribute('aria-current', 'step');
      if (l.kode) { const p = buat('pre'); p.tabIndex = 0; p.append(buat('code', l.kode)); li.append(p); }
      if (l.info) li.append(buat('p', l.info, 'info'));
      if (l.isi) { const b = buat('button', 'Isikan untuk saya', 'isikan'); b.type = 'button'; b.addEventListener('click', () => isikan(l)); li.append(b); }
      return li;
    }));
    const wadah = $('langkah');
    wadah.replaceChildren(ol);
    if (S.langkah === n) {
      const d = buat('div', undefined, 'selesai');
      d.append(buat('h2', 'Tugas selesai'), buat('p', T.paham), buat('h3', 'Di Linux sungguhan'));
      const ul = buat('ul');
      ul.append(...T.asli.map((a) => kaya(buat('li'), a)));
      d.append(ul);
      if (S.tugas < Lab.TUGAS.length - 1) {
        const b = buat('button', `Lanjut: ${Lab.TUGAS[S.tugas + 1].judul}`); b.type = 'button'; b.id = 'lanjut';
        b.addEventListener('click', () => mulaiTugas(S.tugas + 1, false));
        d.append(b);
      } else d.append(buat('p', 'Semua tugas selesai. Langkah berikutnya: ulangi di komputer sungguhan.'));
      wadah.prepend(d);
      wadah.scrollTop = 0;
    } else wadah.scrollTop = Math.max(0, elKini.offsetTop - wadah.offsetTop - 60);
  }

  // Mengisi kolom atau editor. Tombol terakhir tetap ditekan sendiri.
  function isikan(l) {
    buka(l.app);
    const nilai = (v) => (typeof v === 'function' ? v(S) : v);
    if (l.isi.terminal) {
      if (kini().mode === 'proses') { const i = S.tab.findIndex((t) => t.mode !== 'proses'); if (i >= 0) { S.tabAktif = i; gambarTerminal(); } }
      masukan.value = nilai(l.isi.terminal);
      if (kini().mode === 'proses') sorot(); else masukan.focus({ preventScroll: true });
    }
    if (l.isi.editor) {
      const { kode, ...f } = l.isi.editor;
      if (U.editor?.jalur !== f.jalur || U.editor.mesin !== f.mesin || (f.sudo && !U.editor.sudo)) bukaFile({ sudo: false, ...f });
      isiEditor.value = kode(U.editor.teks, S);
      gantiTeks(isiEditor.value);
    }
    const form = Object.entries(l.isi.form ?? {});
    const kolom = form[0] && jendela(l.app).querySelector(form[0][0]);
    const terlihat = (el) => el && el.getClientRects().length > 0;
    if (l.isi.klik && !terlihat(l.isi.tabel ? $('my-tabel-nama') : kolom)) { const b = jendela(l.app).querySelector(l.isi.klik); if (terlihat(b) && !b.disabled) b.click(); }
    for (const [s, v] of form) {
      const el = jendela(l.app).querySelector(s);
      if (!terlihat(el)) break;
      el.value = nilai(v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (l.isi.tabel && terlihat($('my-tabel-nama'))) { $('my-tabel-nama').value = l.isi.tabel.nama; siapkanTabel(l.isi.tabel.kolom); }
    segarkan();
  }

  function sorot() {
    document.querySelectorAll('.sorot').forEach((e) => e.classList.remove('sorot', 'lebar'));
    const l = tugas().langkah[S.langkah];
    if (!l || !$('bantu').checked) return;
    const j = jendela(l.app);
    const dok = document.querySelector(`[data-buka=${l.app}]`);
    if (j.hidden || aktif !== l.app) return dok.classList.add('sorot');
    // Langkah yang menulis sekaligus menyimpan: setelah ada isinya, arahkan ke Simpan
    const ke = l.app === 'editor' && /\*Simpan\*/.test(teks(l.t)) && U.editor && draf.has(kunciFile(U.editor)) ? ['#ed-simpan'] : l.ke;
    for (const s of ke) {
      const el = j.querySelector(s);
      if (!el?.getClientRects().length || el.disabled) continue;
      el.classList.add('sorot');
      if (/^(TEXTAREA|IFRAME)$/.test(el.tagName) || el.id === 'term-in' || el.closest('.dua>ul')) el.classList.add('lebar');
      return;
    }
  }
  $('bantu').addEventListener('change', sorot);
  let yakin = false;
  const batalUlang = () => { yakin = false; $('ulang-tugas').textContent = 'Ulangi tugas ini'; };
  $('ulang-tugas').addEventListener('click', () => {
    if (!yakin) { yakin = true; $('ulang-tugas').textContent = 'Tekan lagi untuk mengulang'; return; }
    batalUlang(); panelTerakhir = ''; mulaiTugas(S.tugas, true);
  });
  $('ulang-tugas').addEventListener('blur', batalUlang);

  const detak = () => { $('jam').textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
  detak(); setInterval(detak, 10000);

  // ---------- Mulai ----------
  const diminta = () => { const m = location.hash.match(/^#tugas-(\d)$/); return m && Lab.TUGAS[m[1] - 1] ? m[1] - 1 : null; };
  const lama = ingatan.baca('warung-lab-1');
  const tujuan = diminta();
  if (lama?.tab?.length && Lab.TUGAS[lama.tugas] && (tujuan === null || tujuan === lama.tugas)) {
    S = lama;
    putusMysql(); kosongkanBrowser(); gambarDomain(); segarkan();
  } else mulaiTugas(tujuan ?? 0, true);
  addEventListener('hashchange', () => { const t = diminta(); if (t !== null && t !== S.tugas) mulaiTugas(t, true); });
}
