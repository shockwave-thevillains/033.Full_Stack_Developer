// Desktop lab: jendela, dock, pencarian aplikasi, terminal, browser, dan panel petunjuk.
// VS Code ada di lab-kode.js, aplikasi lain di lab-app.js, cara kerja komputernya di lab-mesin.js.
{
  const { RUMAH, baca, ikuti, lihat, anak, ujung, catat, prompt, sesiBaru } = Mesin;
  const $ = (id) => document.getElementById(id), meja = $('meja');
  const buat = (tag, teks, kelas) => { const el = document.createElement(tag); if (teks !== undefined) el.textContent = teks; if (kelas) el.className = kelas; return el; };
  const tombol = (teks, kerja, kelas) => { const b = buat('button', teks, kelas); b.type = 'button'; if (kerja) b.addEventListener('click', kerja); return b; };
  const ingatan = { baca(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* lanjut tanpa menyimpan */ } } };
  const sempit = () => matchMedia('(max-width:960px)').matches;

  // ---------- Daftar aplikasi ----------
  const LATAR = (w) => `<rect x="3" y="3" width="42" height="42" rx="10" fill="${w}"/>`;
  const APP = {
    berkas: ['Berkas', 'file folder files nautilus explorer', LATAR('#f4a63a') + '<path d="M11 15h10l4 4h12v16H11z" fill="#fff"/><path d="M11 22h26v13H11z" fill="#ffe3b8"/>'],
    kode: ['VS Code', 'editor code visual studio vscode teks sublime ide', LATAR('#1f6fb5') + '<path d="M19 15l-9 9 9 9M29 15l9 9-9 9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'],
    terminal: ['Terminal', 'bash shell console command line perintah', LATAR('#2b2b2b') + '<path d="M12 17l7 7-7 7M23 32h13" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'],
    browser: ['Browser', 'chrome firefox web internet devtools halaman', LATAR('#fff') + '<circle cx="24" cy="24" r="14" fill="#2f86d6"/><path d="M10 24h28M24 10q-10 14 0 28M24 10q10 14 0 28" fill="none" stroke="#fff" stroke-width="2"/>'],
    mysql: ['MySQL', 'database basis data workbench dbeaver sql phpmyadmin', LATAR('#00758f') + '<ellipse cx="24" cy="15" rx="12" ry="5" fill="#fff"/><path d="M12 19q12 8 24 0v6q-12 8-24 0zM12 29q12 8 24 0v4q-12 8-24 0z" fill="#fff"/>'],
    github: ['GitHub', 'git repo pull request actions ci kolaborasi', LATAR('#24292f') + '<g fill="none" stroke="#fff" stroke-width="3"><circle cx="16" cy="14" r="3.5"/><circle cx="16" cy="34" r="3.5"/><circle cx="32" cy="18" r="3.5"/><path d="M16 18v12M32 22q0 7-13 9"/></g>'],
    api: ['Klien API', 'postman insomnia rest http request json curl', LATAR('#d9480f') + '<path d="M11 19h22l-6-6M37 29H15l6 6" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'],
    docker: ['Docker', 'container kontainer image compose desktop', LATAR('#1d63ed') + '<path d="M12 22h6v6h-6zM20 22h6v6h-6zM28 22h6v6h-6zM20 14h6v6h-6z" fill="#fff"/><path d="M9 30h30q-3 7-15 7T9 30z" fill="#fff"/>'],
    pindai: ['Pemindai', 'zap burp scanner security keamanan dast celah pentest', LATAR('#7a1f2b') + '<circle cx="22" cy="21" r="9" fill="none" stroke="#fff" stroke-width="3.5"/><path d="M29 28l8 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M22 16v6M22 25v1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'],
    pantau: ['Pemantau', 'log monitor waf layanan port grafana sistem', LATAR('#3b7a57') + '<path d="M9 26h7l4-11 7 20 4-9h8" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'],
    desain: ['Desain', 'figma sketch design gambar mockup ui ux warna ukuran', LATAR('#1f8a70') + '<path d="M12 12h11v11H12zM12 27h11v9H12z" fill="#fff"/><path d="M27 12h9v24h-9z" fill="#ffd9c7"/>'],
    domain: ['Domain', 'dns registrar hosting nama alamat https', LATAR('#77216f') + '<path d="M13 10h16l6 6v22H13z" fill="#fff"/><path d="M18 22h12M18 28h12M18 34h7" stroke="#77216f" stroke-width="2.5"/>'],
  };
  
  const PIN = ['berkas', 'kode', 'terminal', 'browser', 'mysql', 'github'];
  const ikon = (app) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = APP[app][2]; return s; };

  // ---------- Keadaan ----------
  let S, aktif = null, tumpuk = 1;
  const U = { editor: null, url: null, halaman: null, teks: '', mysql: { terhubung: false, pengguna: '', sandi: '' }, domainDicari: null, get aktif() { return aktif; } };
  const LAMA = ['html', 'css-js', 'terminal', 'server', 'mysql', 'hubung', 'nginx', 'domain'];
  const selesai = new Set(ingatan.baca('warung-lab-selesai-2') ?? (ingatan.baca('warung-lab-selesai') ?? []).map((n) => LAMA[n - 1]).filter(Boolean));
  const kini = () => S.tab[S.tabAktif], tugas = () => Lab.TUGAS[S.tugas];
  let simpanNanti; const simpanKini = () => { if (S) ingatan.tulis('warung-lab-2', S); };
  const simpanKeadaan = () => { clearTimeout(simpanNanti); simpanNanti = setTimeout(simpanKini, 500); };
  addEventListener('pagehide', simpanKini);

  let notifNanti; const notif = buat('p', '', 'notif'); notif.setAttribute('role', 'status'); notif.hidden = true; $('os').append(notif);
  const beritahu = (t) => { notif.textContent = t; notif.hidden = false; clearTimeout(notifNanti); notifNanti = setTimeout(() => { notif.hidden = true; }, 5000); };

  function tabel(kolom, baris) {
    const t = buat('table'), a = buat('thead'), b = buat('tbody'), r = buat('tr'), d = buat('div', undefined, 'gulir');
    r.append(...kolom.map((k) => buat('th', k))); a.append(r); b.append(...baris.map((x) => { const tr = buat('tr'); tr.append(...x.map((v) => { const td = buat('td'); td.append(v instanceof Node ? v : String(v)); return td; })); return tr; })); t.append(a, b); d.append(t); return d;
  }
  function gambarBeda(potongan) {
    const d = buat('div', undefined, 'beda'); if (!potongan.length) d.append(buat('p', 'Tidak ada perbedaan isi.'));
    for (const p of potongan) { d.append(buat('div', p.kepala, 'beda-kepala')); for (const b of p.baris) { const r = buat('div', undefined, b.j === '+' ? 'tambah' : b.j === '-' ? 'kurang' : ''); r.append(buat('span', b.a ?? ''), buat('span', b.b ?? ''), buat('code', (b.j === ' ' ? '  ' : b.j + ' ') + b.t)); d.append(r); } } return d;
  }
  // Menjalankan perintah shell di balik tombol (Commit di VS Code, Stop di Docker) → { kode, teks }
  async function diam(perintah, cwd = RUMAH, mesin = 'laptop') {
    const t = { ...sesiBaru(0, mesin), cwd }, h = [], cetak = (...b) => h.push(...b.map(String)); const kode = await Mesin.jalankanBaris(S, t, S.mesin[mesin], perintah, { ui: [], cetak, galat: cetak }); return { kode, teks: h.join('\n') };
  }

  const A = { $, U, buat, tombol, tabel, gambarBeda, sempit, diam, beritahu, get S() { return S; }, buka: (a) => buka(a), sorot: () => sorot(), segarkan: () => segarkan(), kunjungi: (...x) => kunjungi(...x), tempatTerminal: (x) => tempatTerminal(x), tabTerminal: () => tabTerminal(), warnai: (t, j) => kode.warnai(t, kode.bahasa(j)[0]) };
  const kode = AplikasiKode(A), mysql = AplikasiMysql(A), github = AplikasiGithub(A);
  const ISI = { kode, mysql, github, api: AplikasiApi(A), docker: AplikasiDocker(A), pindai: AplikasiPindai(A), desain: AplikasiDesain(A), pantau: AplikasiPantau(A), domain: AplikasiDomain(A) };

  // Dipanggil setelah setiap tindakan: gambar ulang yang terlihat, lalu periksa tugas.
  function segarkan() {
    if (!S) return;
    gambarTerminal(); gambarBerkas(); gambarAlat(); for (const [n, x] of Object.entries(ISI)) if (n === 'kode' || !jendela(n).hidden) x.gambar();
    periksa(); tandai(); gambarPanel(); sorot(); simpanKeadaan();
  }
  let segeraNanti = 0; const segera = () => { if (!segeraNanti) segeraNanti = requestAnimationFrame(() => { segeraNanti = 0; segarkan(); }); };
  Mesin.saatBerubah(segera);

  function mulaiTugas(i, bersih) {
    if (bersih) {
      Mesin.matikanSemua(); S = Mesin.baru(); S.tab = [sesiBaru(1)]; S.tabAktif = 0; S.nomorTab = 1; S.kode = { tab: [], aktif: 0, sisi: 'file', panel: null, buka: {} }; aktif = null;
      for (const j of meja.children) { j.hidden = true; j.classList.remove('maks'); } tempatTerminal('terminal'); kosongkanBrowser(); folderKini = RUMAH; tutupLaci();
    }
    S.tugas = i; S.langkah = 0; S.petunjuk = 0; S.nomorUlang = (S.nomorUlang ?? 0) + 1; ujian = { kunci: null, hasil: null }; cocokkanJalur(Lab.TUGAS[i].id); S.jejak = []; S.awal = { jejak: 0 }; if (aktif) catat(S, 'app:' + aktif);
    Lab.siapkan(S, Lab.TUGAS[i].id); if (!S.kode.tab.length) S.kode.sisi = sempit() ? null : 'file';
    if (bersih) for (const x of Object.values(ISI)) x.kosongkan();
    for (const t of S.tab) if (t.mode === 'shell' && t.mesin === 'laptop' && t.cwd === RUMAH && S.cwdAwal) t.cwd = S.cwdAwal;
    $('daftar-tugas').open = false; try { if (bersih || location.hash) history.replaceState(null, '', '#tugas-' + Lab.TUGAS[i].id); } catch { /* alamat tidak bisa diubah di pratinjau */ }
    segarkan();
  }

  // ---------- Jendela ----------
  const UKURAN = { berkas: [5, 6, 50, 66], kode: [2, 2, 84, 90], terminal: [22, 14, 74, 76], browser: [24, 4, 74, 88], mysql: [5, 3, 88, 92], api: [12, 5, 80, 86], github: [8, 3, 80, 92], docker: [10, 6, 78, 82], desain: [6, 3, 86, 92], pindai: [14, 5, 74, 86], pantau: [14, 7, 74, 82], domain: [14, 7, 64, 84] };
  const IKON = { kecil: ['Kecilkan', 'M2 11h10'], besar: ['Besarkan', 'M2 2h10v10H2z'], tutup: ['Tutup', 'M2 2l10 10M12 2L2 12'] };
  const jendela = (app) => $('j-' + app);
  for (const j of meja.children) {
    const app = j.dataset.app, [x, y, w, h] = UKURAN[app], kepala = buat('header'); Object.assign(j.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }); kepala.append(buat('h2', APP[app][0]));
    for (const [aksi, [nama, d]] of Object.entries(IKON)) { const b = tombol(undefined, () => { if (aksi === 'besar') j.classList.toggle('maks'); else { j.hidden = true; aktif = puncak(); segarkan(); } }, aksi); b.setAttribute('aria-label', nama); b.innerHTML = `<svg viewBox="0 0 14 14"><path d="${d}"/></svg>`; kepala.append(b); }
    j.prepend(kepala); kepala.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) j.classList.toggle('maks'); });
    j.addEventListener('pointerdown', () => { if (aktif !== app) { depankan(app); segera(); } }, true);
    kepala.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || j.classList.contains('maks') || sempit()) return; const a = j.getBoundingClientRect(), m = meja.getBoundingClientRect(), dx = e.clientX - a.left, dy = e.clientY - a.top; kepala.setPointerCapture(e.pointerId);
      const geser = (g) => { j.style.left = Math.min(m.width - 90, Math.max(90 - a.width, g.clientX - m.left - dx)) + 'px'; j.style.top = Math.min(m.height - 40, Math.max(0, g.clientY - m.top - dy)) + 'px'; };
      kepala.addEventListener('pointermove', geser); kepala.addEventListener('lostpointercapture', () => kepala.removeEventListener('pointermove', geser), { once: true });
    });
  }
  const puncak = () => [...meja.children].filter((j) => !j.hidden).sort((a, b) => b.style.zIndex - a.style.zIndex)[0]?.dataset.app ?? null;
  let dokTerakhir = '';
  function tandai() {
    const terbuka = Object.keys(APP).filter((a) => !jendela(a).hidden), isi = [...PIN, ...terbuka.filter((a) => !PIN.includes(a))], k = isi.join();
    if (k !== dokTerakhir) { dokTerakhir = k; $('dok-app').replaceChildren(...isi.map((a) => { const b = tombol(undefined, () => { buka(a); if (a === 'terminal') fokusTerminal(); segarkan(); }); b.dataset.buka = a; b.title = APP[a][0]; b.setAttribute('aria-label', APP[a][0]); b.append(ikon(a)); return b; })); }
    for (const b of $('dok-app').children) { b.classList.toggle('buka', terbuka.includes(b.dataset.buka)); b.classList.toggle('depan', b.dataset.buka === aktif); } for (const j of meja.children) j.classList.toggle('depan', j.dataset.app === aktif);
    jendela('kode').querySelector('h2').textContent = U.editor ? `${ujung(U.editor.jalur)} - ${ujung(S.kerja.jalur)} - VS Code` : `${ujung(S.kerja.jalur)} - VS Code`;
  }
  function depankan(app) { jendela(app).style.zIndex = ++tumpuk; aktif = app; catat(S, 'app:' + app); tandai(); }
  function buka(app) { if (app === 'terminal') tempatTerminal('terminal'); tutupLaci(); jendela(app).hidden = false; depankan(app); ISI[app]?.gambar(); if (app === 'terminal') gulirTerminal(); }

  // ---------- Aktivitas: cari aplikasi dan file ----------
  const laci = $('laci'), laciCari = $('laci-cari');
  function bukaLaci() { laci.hidden = false; $('os').classList.add('melihat'); laciCari.value = ''; gambarLaci(); laciCari.focus({ preventScroll: true }); catat(S, 'laci'); sorot(); }
  function tutupLaci() { laci.hidden = true; $('os').classList.remove('melihat'); }
  function gambarLaci() {
    const q = laciCari.value.trim().toLowerCase(), cocok = Object.entries(APP).filter(([, [n, k]]) => !q || n.toLowerCase().includes(q) || k.split(' ').some((x) => x.startsWith(q)));
    $('laci-app').replaceChildren(...cocok.map(([a, [n]]) => { const b = tombol(undefined, () => { if (q) catat(S, 'laci:cari:' + a); buka(a); if (a === 'terminal') fokusTerminal(); segarkan(); }); b.dataset.laci = a; b.append(ikon(a), buat('span', n)); return b; }));
    const f = q.length > 1 ? Object.keys(S.mesin.laptop.berkas).filter((j) => j.startsWith(RUMAH) && S.mesin.laptop.berkas[j].t === 'f' && !/\/(node_modules|\.git)\//.test(j) && ujung(j).toLowerCase().includes(q)).slice(0, 6) : [];
    $('laci-file').replaceChildren(...f.map((j) => { const li = buat('li'), b = tombol(ujung(j), () => { kode.bukaFile({ mesin: 'laptop', jalur: j }); segarkan(); }); b.append(buat('small', j.replace(RUMAH, '~'))); li.append(b); return li; }));
    $('laci-kosong').hidden = cocok.length + f.length > 0; $('laci-kosong').textContent = `Tidak ada aplikasi atau file bernama "${laciCari.value.trim()}".`;
  }
  const gantiLaci = () => (laci.hidden ? bukaLaci() : (tutupLaci(), sorot()));
  $('semua-app').addEventListener('click', gantiLaci); $('aktivitas').addEventListener('click', gantiLaci);
  laciCari.addEventListener('input', () => { gambarLaci(); sorot(); });
  laciCari.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); laci.querySelector('#laci-app button, #laci-file button')?.click(); } });
  laci.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { tutupLaci(); $('semua-app').focus(); sorot(); return; } if (!/^Arrow/.test(e.key)) return; const b = [...laci.querySelectorAll('button')], i = b.indexOf(e.target); if (i < 0 && e.key !== 'ArrowDown') return; e.preventDefault();
    (b[i + ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key])] ?? laciCari).focus();
  });
  laci.addEventListener('click', (e) => { if (e.target === laci) { tutupLaci(); sorot(); } });
  let meta = false; // tombol Super (Windows/Command) ditekan sendirian membuka daftar aplikasi, seperti di Ubuntu
  addEventListener('keydown', (e) => { meta = e.key === 'Meta' && !e.repeat; }); addEventListener('keyup', (e) => { if (e.key === 'Meta' && meta) gantiLaci(); meta = false; }); addEventListener('blur', () => { meta = false; });
  $('penuh').hidden = !document.fullscreenEnabled;
  $('penuh').addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await navigator.keyboard?.lock?.(['MetaLeft', 'MetaRight']); } } catch { beritahu('Browser Anda tidak mengizinkan layar penuh di sini.'); } });
  document.addEventListener('fullscreenchange', () => { $('penuh').textContent = document.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh'; });

  // ---------- Berkas ----------
  let folderKini = RUMAH;
  function gambarBerkas() {
    if (jendela('berkas').hidden) return; const M = S.mesin.laptop; if (ikuti(M, folderKini)?.t !== 'd') folderKini = RUMAH; $('bk-jalur').textContent = folderKini; $('bk-naik').disabled = folderKini === '/';
    const baris = anak(M, folderKini).filter((n) => !n.startsWith('.') || /^\.(env|github|gitignore)/.test(n)).map((n) => { const j = (folderKini === '/' ? '' : folderKini) + '/' + n, li = buat('li'); if (ikuti(M, j)?.t === 'd') li.append(tombol(n + '/', () => { folderKini = j; segarkan(); })); else { li.append(buat('span', n), tombol('Edit', () => { kode.bukaFile({ mesin: 'laptop', jalur: j }); segarkan(); })); if (n.endsWith('.html')) li.append(tombol('Buka di Browser', () => { buka('browser'); kunjungi('file://' + j); })); } return li; });
    $('bk-daftar').replaceChildren(...(baris.length ? baris : [buat('li', 'Folder ini kosong.')]));
  }
  $('bk-naik').addEventListener('click', () => { folderKini = Mesin.induk(folderKini); segarkan(); });

  // ---------- Terminal ----------
  const masukan = $('term-in'); let posisiRiwayat = null;
  const gulirTerminal = () => { $('term').scrollTop = $('term').scrollHeight; }, fokusTerminal = () => masukan.focus({ preventScroll: true });
  const rumahTerminal = () => ($('ks-term').contains($('term-kotak')) ? 'kode' : 'terminal');
  function tempatTerminal(x) { const ke = x === 'kode' ? $('ks-term') : $('term-rumah'); if ($('term-kotak').parentElement !== ke) ke.append($('term-kotak')); if (x === 'kode') jendela('terminal').hidden = true; else if (S?.kode.panel === 'terminal') S.kode.panel = null; gulirTerminal(); }
  function gambarTerminal() {
    const t = kini();
    $('term-out').replaceChildren(...t.keluaran.slice(-400).map((b) => { const d = buat('div', undefined, /^[|+]/.test(b.t) ? 'tabel' : ''); if (b.j === 'masuk') d.append(buat('b', b.p)); d.append(b.t); return d; }));
    $('term-prompt').textContent = prompt(t); $('term-form').hidden = t.mode === 'proses' || t.mode === 'sibuk'; $('term-henti').disabled = t.mode === 'shell'; masukan.classList.toggle('rahasia', t.mode === 'sandi');
    $('term-tab').replaceChildren(...S.tab.map((x, i) => { const b = tombol((x.mesin === 'server' ? 'server' : 'Tab ' + x.id) + ({ proses: ' (server jalan)', mysql: ' (mysql)' }[x.mode] ?? ''), () => { S.tabAktif = i; posisiRiwayat = null; segarkan(); fokusTerminal(); }, i === S.tabAktif ? 'aktif' : ''); b.dataset.mode = x.mode; return b; }));
    $('term-tambah').disabled = S.tab.length >= 4; gulirTerminal();
  }
  async function jalankan(baris) {
    const t = kini(), s = S; posisiRiwayat = null; const janji = Mesin.terminal(S, t, baris); segera(); const ui = await janji; if (s !== S) return; const punyaFokus = document.activeElement === document.body || $('term-kotak').contains(document.activeElement);
    for (const p of ui) {
      if (p.folder) { kode.gantiFolder(p.folder.jalur, p.folder.mesin); S.kode.sisi = 'file'; buka('kode'); } if (p.buka) buka(p.buka);
      if (p.editor) { const d = Mesin.induk(p.editor.jalur); if (!p.editor.sudo && p.editor.mesin === 'laptop' && !p.editor.jalur.startsWith(S.kerja.jalur + '/') && d !== RUMAH && d.startsWith(RUMAH)) kode.gantiFolder(RUMAH + '/' + d.slice(RUMAH.length + 1).split('/')[0]); kode.bukaFile(p.editor); }
      if (p.tutupTab) { if (S.tab.length > 1) { S.tab.splice(S.tab.indexOf(t), 1); S.tabAktif = Math.min(S.tabAktif, S.tab.length - 1); } else if (rumahTerminal() === 'kode') S.kode.panel = null; else jendela('terminal').hidden = true; aktif = puncak(); }
    }
    segarkan(); if (punyaFokus && !ui.length && kini() === t && !sempit()) fokusTerminal();
  }
  function tabTerminal() { if (S.tab.length < 4) { const t = sesiBaru(++S.nomorTab); t.cwd = S.cwdAwal ?? kini().cwd; if (!lihat(S.mesin.laptop, t.cwd)) t.cwd = RUMAH; S.tab.push(t); S.tabAktif = S.tab.length - 1; } segarkan(); fokusTerminal(); }
  const henti = () => { Mesin.hentikan(S, kini()); masukan.value = ''; segarkan(); setTimeout(() => { segarkan(); fokusTerminal(); }, 30); };
  $('term-form').addEventListener('submit', (e) => { e.preventDefault(); const b = masukan.value; masukan.value = ''; jalankan(b); });
  $('term-henti').addEventListener('click', henti); $('term-tambah').addEventListener('click', tabTerminal);
  $('term-kotak').addEventListener('keydown', (e) => { if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'c' && !String(getSelection())) { e.preventDefault(); henti(); } if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); kini().keluaran = []; segarkan(); } });
  masukan.addEventListener('keydown', (e) => {
    const t = kini(), r = t.riwayat; if (e.key === 'Tab' && !e.shiftKey && masukan.value && t.mode === 'shell') { e.preventDefault(); masukan.value = Mesin.lengkapi(S, t, masukan.value); return; }
    if (!/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); if (!r.length) return; posisiRiwayat = Math.min(r.length, Math.max(0, (posisiRiwayat ?? r.length) + (e.key === 'ArrowUp' ? -1 : 1))); masukan.value = r[posisiRiwayat] ?? '';
  });
  // Menempel beberapa baris sekaligus menjalankannya satu per satu, kecuali baris terakhir
  masukan.addEventListener('paste', async (e) => { const b = e.clipboardData.getData('text').split(/\r?\n/); if (b.length < 2) return; e.preventDefault(); const sisa = b.pop(); b[0] = masukan.value + b[0]; masukan.value = ''; for (const x of b) { await jalankan(x); if (['proses', 'sibuk'].includes(kini().mode)) return; } masukan.value = sisa; });
  $('term').addEventListener('click', () => { if (!String(getSelection())) fokusTerminal(); });

  // ---------- Browser ----------
  const bingkai = $('br-halaman'); let muatan = 0, konsol = [], awalHttp = 0, alat = null, pilihHttp = null, viewport = true, pohon = { kunci: null, isi: [], pilih: null, info: null }, audit = null;
  let jaringan = '';
  const LAYAR = { ponsel: [360, 640], tablet: [768, 1024], laptop: [1280, 720] }, asalUrl = (u = U.url) => { try { const x = new URL(u); return x.protocol === 'file:' ? 'file://' : x.origin; } catch { return ''; } };
  // Pengatur layar: lebar asli dulu, lalu diperkecil supaya muat di jendela. Tanpa meta viewport, ponsel memakai lebar 980 seperti aslinya.
  function aturLayar() {
    const L = LAYAR[$('br-layar').value], w = $('br-isi'); bingkai.classList.toggle('berukuran', !!L); if (!L) { bingkai.style.cssText = ''; return; } const [lb, tg] = L, lebar = lb < 1000 && !viewport ? 980 : lb, tinggi = tg * lebar / lb, k = Math.min((w.clientWidth - 24) / lebar, (w.clientHeight - 24) / tinggi, 1);
    bingkai.style.cssText = `width:${lebar}px;height:${tinggi}px;transform:scale(${k});left:${Math.max(12, (w.clientWidth - lebar * k) / 2)}px;top:12px`; $('br-ukuran').textContent = `${lebar} × ${Math.round(tinggi)}, ${Math.round(k * 100)}%`;
  }
  new ResizeObserver(() => aturLayar()).observe($('br-isi'));
  $('br-layar').addEventListener('change', () => { $('br-ukuran').textContent = ''; aturLayar(); catat(S, 'layar:' + $('br-layar').value); segarkan(); });
  const lewat = (url, o = {}) => Mesin.mintaIkuti(S, url, { lewat: Mesin.mintaBrowser, ...o }), penuh = (u, d = U.url) => { try { return new URL(u, d).href; } catch { return u; } };

  const kueUntukJs = (host) => Mesin.kueUntuk(S, host, true);
  function kosongkanBrowser() { muatan++; U.url = U.halaman = null; U.teks = ''; konsol = []; awalHttp = S.nomorHttp; alat = null; pilihHttp = null; audit = null; jaringan = ''; pohon = { kunci: null, isi: [], pilih: null, info: null }; $('br-layar').value = ''; $('br-ukuran').textContent = ''; aturLayar(); $('br-alert').hidden = true; $('br-alamat').value = ''; $('br-aman').textContent = ''; bingkai.hidden = true; bingkai.srcdoc = ''; $('br-pesan').replaceChildren(buat('h3', 'Halaman kosong'), buat('p', 'Ketik alamat di kolom atas, lalu klik Buka. Browser ini hanya mengenal situs yang Anda buat sendiri di lab.')); }
  async function kunjungi(alamat, { diam: senyap, ...o } = {}) {
    alamat = alamat.trim(); if (!alamat) return; const M = ++muatan, s = S; konsol = []; audit = null; awalHttp = S.nomorHttp; pilihHttp = null; $('br-alert').hidden = true;
    const h = await lewat(alamat.startsWith('/') ? 'file://' + alamat : alamat, { ...o, kepala: { accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'upgrade-insecure-requests': '1', ...(o.badan !== undefined ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) } }); if (M !== muatan || s !== S) return; const aman = $('br-aman');
    if (h.gagal) { U.url = alamat; U.halaman = null; U.teks = ''; catat(S, `gagal:${h.gagal}:${alamat}`); aman.textContent = ''; bingkai.hidden = true; $('br-alamat').value = alamat; const k = buat('p'); k.append(buat('code', h.gagal)); $('br-pesan').replaceChildren(buat('h3', 'Halaman tidak bisa dibuka'), buat('p', h.sebab), k); segarkan(); return; }
    U.url = h.url; U.halaman = h.isi; U.teks = ''; $('br-alamat').value = h.url; const skema = h.url.split(':')[0], tipe = h.kepala?.['content-type'] ?? ''; aman.textContent = { https: 'Aman', http: 'Tidak aman', file: 'File' }[skema]; aman.className = skema === 'https' ? 'ya' : skema === 'http' ? 'tidak' : '';
    if (h.status >= 400) konsol.push({ j: 'error', t: `GET ${h.url} ${h.status} (${Mesin.ALASAN[h.status] ?? ''})` }); const ya = /html/.test(tipe), R = await Halaman.rakit(ya ? h.isi : `<meta name=viewport><pre>${h.isi.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre>`, h.url, ya ? h.kepala ?? {} : {}, { M, konsol, kue: kueUntukJs(new URL(h.url).hostname), gudang: S.gudang?.[asalUrl(h.url)] ?? {}, ambil: (u) => lewat(u), bundel: Halaman.pemaket(h.url), catat: (x) => catat(S, x) }); if (M !== muatan || s !== S) return; viewport = R.viewport; aturLayar(); if (R.galat) catat(S, 'vite:galat');
    $('br-pesan').replaceChildren(); bingkai.hidden = false; bingkai.srcdoc = R.dok; catat(S, `muat:${h.status}:${h.url}`); if (!senyap || aktif === 'browser') segarkan(); else segera();
  }
  $('br-form').addEventListener('submit', (e) => { e.preventDefault(); kunjungi($('br-alamat').value); });
  $('br-muat').addEventListener('click', () => kunjungi(U.url ?? $('br-alamat').value));
  $('br-alert-ok').addEventListener('click', () => { $('br-alert').hidden = true; segarkan(); });
  addEventListener('message', async (e) => {
    const d = e.data; if (e.source !== bingkai.contentWindow || d?.lab !== muatan || d.jawab !== undefined) return; const M = muatan, host = (() => { try { return new URL(U.url).hostname; } catch { return ''; } })();
    if (d.id) {
      const url = penuh(d.url); if (jaringan === 'lambat') await new Promise((a) => setTimeout(a, 2500)); const h = jaringan === 'putus' ? { gagal: 'ERR_INTERNET_DISCONNECTED' } : url.startsWith('file:') ? { gagal: 'ERR_FAILED' } : await lewat(url, { metode: d.metode, kepala: d.kepala, badan: d.badan }); if (M !== muatan) return;
      const lain = !h.gagal && !url.startsWith('file:') && new URL(url).origin !== new URL(U.url).origin && !['*', new URL(U.url).origin].includes(h.kepala['access-control-allow-origin']);
      if (lain) { konsol.push({ j: 'error', t: `Access to fetch at '${url}' from origin '${new URL(U.url).origin}' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.` }); catat(S, 'cors'); } else if (h.gagal || h.status >= 400) konsol.push({ j: 'error', t: `${d.metode} ${url} ${h.gagal ? 'net::' + h.gagal : `${h.status} (${Mesin.ALASAN[h.status] ?? ''})`}` });
      bingkai.contentWindow.postMessage(h.gagal || lain ? { lab: M, id: d.id, gagal: true, kue: kueUntukJs(host) } : { lab: M, id: d.id, status: h.status, alasan: Mesin.ALASAN[h.status] ?? '', url: h.url, kepala: Object.fromEntries(Object.entries(h.kepala).filter(([k]) => k !== 'set-cookie').map(([k, v]) => [k, String(v)])), isi: h.isi, kue: kueUntukJs(host) }, '*');
    } else if (d.gudang) { (S.gudang ??= {})[asalUrl()] = d.gudang; catat(S, 'gudang:' + Object.keys(d.gudang).join(',')); } else if (d.tidakSah !== undefined) catat(S, 'tidaksah:' + d.tidakSah); else if (d.tab !== undefined) { catat(S, 'tab:' + d.tab.slice(0, 60)); } else if (d.terpilih !== undefined) { pohon.pilih = d.terpilih; pohon.kunci = null; catat(S, 'dt:pilih'); } else if (d.siap) { if (alat === 'elements') pohon.kunci = null; }
    else if (d.konsol) { konsol.push({ j: d.konsol, t: d.teks }); catat(S, `konsol:${d.konsol}:${d.teks.slice(0, 200)}`); if (konsol.length > 200) konsol.shift(); } else if (d.csp) { konsol.push({ j: 'error', t: `Refused to execute ${d.apa === 'inline' ? 'inline script or event handler' : d.apa} because it violates the following Content Security Policy directive: "${d.csp}".` }); catat(S, 'csp:' + d.csp); } else if (d.kue !== undefined) Mesin.simpanKue(S, host, d.kue);
    else if (d.alert !== undefined) { catat(S, 'alert:' + d.alert.slice(0, 200)); $('br-alert-dari').textContent = `${new URL(U.url).host || 'Halaman ini'} menampilkan:`; $('br-alert-isi').textContent = d.alert || '(kosong)'; $('br-alert').hidden = false; } else if (typeof d.isi === 'string') { if (U.teks === d.isi) return; U.teks = d.isi; } else if (typeof d.klik === 'string') catat(S, 'klik:' + d.klik.slice(0, 60)); else if (typeof d.buka === 'string') { kunjungi(penuh(d.buka), d.metode ? { metode: d.metode, badan: d.badan } : {}); return; }
    segera();
  });
  $('br-alat').addEventListener('click', () => { alat = alat ? null : 'console'; if (alat) catat(S, 'dt:console'); else tanyaHalaman('lepas').catch(() => {}); segarkan(); });
  const tanyaHalaman = (aksi, arg) => Halaman.tanya(bingkai, muatan, aksi, null, arg);
  $('dt-form').addEventListener('submit', async (e) => { e.preventDefault(); const t = $('dt-masuk').value.trim(); if (!t || bingkai.hidden) return; $('dt-masuk').value = ''; konsol.push({ j: 'masuk', t: '> ' + t }); catat(S, 'dt:hitung:' + t); const M = muatan; try { const h = await tanyaHalaman('hitung', t); if (M === muatan) konsol.push({ j: 'hasil', t: h }); } catch (x) { if (M === muatan) konsol.push({ j: 'error', t: x.message }); } segarkan(); });
  // Elements: pohon halaman yang sedang tampil, lengkap dengan kotak margin, border, dan padding
  const HEX = (c) => { const m = c.match(/[\d.]+/g)?.map(Number); return !m ? c : m[3] === 0 ? 'transparan' : '#' + m.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); };
  async function muatPohon() {
    const k = muatan + U.teks; if (pohon.kunci === k || bingkai.hidden) return; pohon.kunci = k; const M = muatan;
    try { const isi = await tanyaHalaman('pohon'); if (M !== muatan) return; pohon.isi = isi; if (pohon.pilih !== null) pohon.info = await tanyaHalaman('simpul', pohon.pilih); if (M === muatan) segera(); } catch { /* halaman berganti di tengah jalan */ }
  }
  async function pilihSimpul(i) { pohon.pilih = i; catat(S, 'dt:elemen'); try { pohon.info = await tanyaHalaman('simpul', i); } catch { pohon.info = null; } segarkan(); }
  function gambarElements(w) {
    muatPohon(); const d = buat('div', undefined, 'dt-pohon'), ul = buat('ul'), pilih = tombol('Pilih di halaman', () => { tanyaHalaman('memilih').catch(() => {}); beritahu('Klik bagian halaman yang ingin diperiksa.'); }); pilih.id = 'dt-pilih';
    ul.append(...pohon.isi.map((x) => { const li = buat('li'), b = tombol(undefined, () => pilihSimpul(x.i), x.i === pohon.pilih ? 'aktif' : ''); b.style.paddingLeft = 6 + x.d * 14 + 'px'; b.append(buat('b', '<' + x.tag), ...Object.entries(x.atr).slice(0, 5).map(([k, v]) => { const s = buat('span', ` ${k}`); if (v) s.append(buat('i', `="${v.slice(0, 40)}"`)); return s; }), buat('b', '>'), x.teks); li.append(b); return li; })); d.append(pilih, ul);
    const k = buat('div', undefined, 'dt-gaya'), n = pohon.info; if (!n) k.append(buat('p', 'Klik satu elemen untuk melihat ukuran dan gayanya.')); else {
      const px = (v) => +parseFloat(v).toFixed(1) || 0, sisi = (p, a = '') => ['Top', 'Right', 'Bottom', 'Left'].map((s) => px(n.g[p + s + a])), kotak = (nama, v, isi) => { const e = buat('div', undefined, 'kotak k-' + nama); e.append(buat('small', nama), ...v.map((y, i) => buat('span', y, 's' + i)), isi); return e; };
      k.append(buat('h4', `${n.tag}${n.atr.class ? '.' + n.atr.class.trim().split(/\s+/).join('.') : ''}`), kotak('margin', sisi('margin'), kotak('border', sisi('border', 'Width'), kotak('padding', sisi('padding'), buat('div', `${px(n.w - px(n.g.paddingLeft) - px(n.g.paddingRight) - px(n.g.borderLeftWidth) - px(n.g.borderRightWidth))} × ${px(n.h - px(n.g.paddingTop) - px(n.g.paddingBottom) - px(n.g.borderTopWidth) - px(n.g.borderBottomWidth))}`, 'kotak-isi')))),
        tabel(['Properti', 'Nilai'], [['width × height', `${px(n.w)} × ${px(n.h)}`], ['display', n.g.display], ...(/flex|grid/.test(n.g.display) ? [['gap', n.g.rowGap === n.g.columnGap ? n.g.rowGap : `${n.g.rowGap} ${n.g.columnGap}`]] : []), ...(/grid/.test(n.g.display) ? [['grid-template-columns', n.g.gridTemplateColumns]] : []), ['box-sizing', n.g.boxSizing], ['color', HEX(n.g.color)], ['background-color', HEX(n.g.backgroundColor)], ['font', `${n.g.fontWeight} ${n.g.fontSize} / ${n.g.lineHeight}`], ['font-family', n.g.fontFamily]]));
    } w.replaceChildren(d, k);
  }
  const DAMPAK = { critical: 'Kritis', serious: 'Serius', moderate: 'Sedang', minor: 'Ringan' };
  async function jalankanAudit() { if (!U.url || audit?.jalan) return; const M = muatan, lb = LAYAR[$('br-layar').value]?.[0] ?? 1024; audit = { jalan: true }; segarkan(); let h; try { h = await Alat.audit(S, U.url, lb); } catch (e) { h = { galat: e.message }; } if (M !== muatan) return; audit = h; if (!h.galat) catat(S, `audit:${h.akses.length}:${h.cepat.length}`); segarkan(); }
  function gambarAudit(w) {
    const b = tombol(audit?.jalan ? 'Memeriksa…' : 'Periksa halaman ini', jalankanAudit, 'utama'); b.id = 'dt-audit'; b.disabled = !!audit?.jalan || bingkai.hidden; const isi = [b];
    if (!audit) isi.push(buat('p', 'Memeriksa apakah halaman bisa dipakai semua orang (memakai axe-core, alat yang juga ada di dalam Lighthouse) dan apa yang membuatnya lambat.')); else if (audit.galat) isi.push(buat('p', audit.galat, 'buruk')); else if (!audit.jalan) isi.push(buat('h4', `Aksesibilitas: ${audit.akses.length ? audit.akses.length + ' temuan' : 'tidak ada temuan'}`), ...audit.akses.map((x) => { const d = buat('details'), s = buat('summary', x.bantuan); d.open = true; s.append(buat('small', ` ${DAMPAK[x.dampak] ?? ''}, ${x.n} elemen`)); d.append(s, ...x.contoh.map((c) => buat('pre', c))); return d; }), buat('h4', `Kecepatan: ${audit.cepat.length ? audit.cepat.length + ' temuan' : 'tidak ada temuan'}`), buat('p', `Ukuran semua gambar: ${(audit.berat / 1000).toFixed(1)} KB`), ...audit.cepat.map(([j, t]) => { const p = buat('p'); p.append(buat('strong', j), buat('br'), t); return p; }), buat('p', 'Alat otomatis hanya menemukan sebagian masalah. Tetap coba sendiri halamannya dengan tombol Tab.'));
    w.replaceChildren(...isi);
  }
  for (const b of $('dt-tab').children) b.addEventListener('click', () => { if (alat === 'elements') tanyaHalaman('lepas').catch(() => {}); alat = b.dataset.dt; if (alat === 'elements') pohon.kunci = null; pilihHttp = null; catat(S, 'dt:' + alat); segarkan(); });
  function gambarAlat() {
    $('dt').hidden = !alat; $('dt-form').hidden = alat !== 'console'; if ($('dt-jaringan')) { $('dt-jaringan').hidden = alat !== 'network'; $('dt-jaringan').value = jaringan; } $('br-alat').classList.toggle('aktif', !!alat); if (!alat || jendela('browser').hidden) return; for (const b of $('dt-tab').querySelectorAll('button')) b.classList.toggle('aktif', b.dataset.dt === alat); const w = $('dt-isi'), bawah = w.scrollTop;
    w.className = 'dt-' + alat; if (alat === 'elements') { gambarElements(w); return; } if (alat === 'audit') { gambarAudit(w); return; }
    if (alat === 'simpanan') { const k = Object.entries(S.gudang?.[asalUrl()] ?? {}); w.replaceChildren(...(k.length ? [tabel(['Key', 'Value', ''], k.map(([n, v]) => [n, v, tombol('Hapus', () => { delete S.gudang[asalUrl()][n]; kunjungi(U.url); })]))] : [buat('p', 'Situs ini belum menyimpan apa pun di localStorage.')])); return; }
    if (alat === 'console') w.replaceChildren(...(konsol.length ? konsol.map((k) => buat('pre', k.t, 'k-' + k.j)) : [buat('p', 'Belum ada pesan. console.log() dan pesan galat akan muncul di sini.')]));
    else if (alat === 'cookies') { const host = (() => { try { return new URL(U.url).hostname; } catch { return ''; } })(), k = Object.entries(S.kue[host] ?? {}); w.replaceChildren(k.length ? tabel(['Name', 'Value', 'HttpOnly', 'Secure', 'SameSite'], k.map(([n, c]) => [n, c.v.length > 60 ? c.v.slice(0, 60) + '…' : c.v, c.http ? '✓' : '', c.aman ? '✓' : '', c.same ?? ''])) : buat('p', 'Situs ini belum menyimpan cookie.')); } else {
      if (!$('dt-jaringan')) { const s = buat('select'); s.id = 'dt-jaringan'; s.setAttribute('aria-label', 'Kecepatan jaringan'); s.append(...[['', 'No throttling'], ['lambat', 'Slow 4G'], ['putus', 'Offline']].map(([v, t]) => { const o = buat('option', t); o.value = v; return o; })); s.addEventListener('change', () => { jaringan = s.value; catat(S, 'jaringan:' + (jaringan || 'normal')); segarkan(); }); $('dt-tab').append(s); }
      const r = S.http.filter((x) => x.asal === 'browser' && x.nomor > awalHttp), p = S.http.find((x) => x.nomor === pilihHttp);
      if (p) { const pr = [buat('h4', 'General'), buat('pre', `Request URL: ${p.url}\nRequest Method: ${p.metode}\nStatus Code: ${p.gagal ?? `${p.status} ${Mesin.ALASAN[p.status] ?? ''}`}`)]; if (p.badan) pr.push(buat('h4', 'Payload'), buat('pre', p.badan)); if (!p.gagal) pr.push(buat('h4', 'Response'), buat('pre', p.isi || '(kosong)'), buat('h4', 'Response Headers'), buat('pre', Mesin.kepalaTeks(p).slice(1).join('\n'))); pr.push(buat('h4', 'Request Headers'), buat('pre', Object.entries(p.kirim).map(([k, v]) => `${k}: ${v}`).join('\n'))); w.replaceChildren(tombol('Kembali ke daftar', () => { pilihHttp = null; segarkan(); }), ...pr); } else w.replaceChildren(r.length ? tabel(['Name', 'Method', 'Status', 'Time'], r.map((x) => { const u = (() => { try { return new URL(x.url); } catch { return { pathname: x.url, search: '' }; } })(), b = tombol(ujung(u.pathname) + u.search || u.pathname, () => { pilihHttp = x.nomor; catat(S, `dt:lihat:${x.status ?? x.gagal}:${x.url}`); segarkan(); $('dt-isi').scrollTop = 0; }, x.gagal || x.status >= 400 ? 'buruk' : ''); b.dataset.http = x.status ?? 'gagal'; return [b, x.metode, x.gagal ? '(failed)' : x.status, x.ms + ' ms']; })) : buat('p', 'Belum ada permintaan. Muat ulang halamannya.'));
    } w.scrollTop = alat === 'console' ? w.scrollHeight : bawah;
  }

  // ---------- Petunjuk ----------
  // `*tebal*` untuk nama tombol, `kode` untuk yang diketik. Dirakit dengan textContent, bukan innerHTML.
  function kaya(el, teks) { for (const b of teks.split(/(\*[^*`]+\*|`[^`]+`)/)) { if (/^\*.+\*$/.test(b)) el.append(buat('strong', b.slice(1, -1))); else if (/^`.+`$/.test(b)) el.append(buat('code', b.slice(1, -1))); else if (b) el.append(b); } return el; }
  const nilai = (v) => (typeof v === 'function' ? v(S, U) : v);

  // Langkah dengan `uji` dan syarat tantangan diperiksa dengan membuka halaman siswa di bingkai tersembunyi dan memakainya.
  let ujian = { kunci: null, hasil: null }, ujiJalan = false;
  const capUji = () => { const d = S.kerja.jalur, M = S.mesin.laptop; let k = `${S.nomorUlang ?? 0}|${tugas().id}|${S.langkah}|${[...Mesin.hidup.keys()].join()}|${S.jejak.filter((x) => /^(gh:|ci:)/.test(x)).length}|`; for (const [j, x] of Object.entries(Mesin.petaFile(M, d))) if (!/\/(node_modules|\.git)\//.test(j)) k += j + '\0' + x + '\0'; return k; };
  const satuUji = async (x, url, lebar) => { let T = null; try { T = Halaman.penguji(S, { lebar }); if (url) await T.buka(url); const h = await x.uji(T, S); return typeof h === 'string' ? h : true; } catch (e) { return e.message; } finally { T?.tutup(); } };
  async function jalankanUji(l) {
    const k = capUji(); if (ujian.kunci === k || ujiJalan) return; ujiJalan = true; const s = S, T = tugas(), url = nilai(l.url ?? T.url), lebar = l.lebar ?? T.lebar; let hasil;
    if (l.kriteria) { hasil = []; for (const x of T.kriteria) hasil.push(await satuUji(x, x.url === null ? null : nilai(x.url ?? url), x.lebar ?? lebar)); } else hasil = await satuUji(l, url, lebar);
    ujiJalan = false; if (s === S) ujian = { kunci: k, hasil }; segera();
  }
  const lulusUji = (l) => { if (ujian.kunci !== capUji()) { jalankanUji(l); return false; } return l.kriteria ? ujian.hasil.every((h) => h === true) : ujian.hasil === true; };
  const sudahSimpan = () => S.jejak.slice(S.awal?.jejak ?? 0).some((j) => /^ed:simpan:/.test(j));

  // Jalur belajar: urutan tugas yang bisa dipilih di daftar tugas
  let jalur = Lab.JALUR[ingatan.baca('warung-lab-jalur')] ? ingatan.baca('warung-lab-jalur') : 'lengkap';
  const urutan = (j = jalur) => Lab.JALUR[j].bagian.flatMap((b) => b[2]), nomorDi = (id) => urutan().indexOf(id) + 1;
  function gantiJalur(j) { jalur = j; ingatan.tulis('warung-lab-jalur', j); panelTerakhir = ''; gambarPanel(); }
  const cocokkanJalur = (id) => { if (!urutan().includes(id)) { jalur = Object.keys(Lab.JALUR).find((j) => urutan(j).includes(id)) ?? jalur; ingatan.tulis('warung-lab-jalur', jalur); } };
  function periksa() {
    const l = tugas().langkah; for (;;) { const x = l[S.langkah]; let ya = false; try { ya = !!x && (x.uji || x.kriteria ? lulusUji(x) : !!x.cek(S, U)); } catch { ya = false; } if (!ya) break; S.langkah++; S.awal = { jejak: S.jejak.length }; } if (S.langkah === l.length && !selesai.has(tugas().id)) { selesai.add(tugas().id); ingatan.tulis('warung-lab-selesai-2', [...selesai]); }
  }
  let panelTerakhir = '';
  function gambarPanel() {
    const T = tugas(), n = T.langkah.length, L = T.langkah[S.langkah], tantang = !!T.kriteria, lolos = tantang && Array.isArray(ujian.hasil) ? ujian.hasil.filter((h) => h === true).length : 0, alasan = L?.uji && typeof ujian.hasil === 'string' && sudahSimpan() ? ujian.hasil : null, k = JSON.stringify([jalur, S.petunjuk, tantang && ujian.hasil, tantang && sudahSimpan(), alasan, S.tugas, S.langkah, S.domain?.nama, [...selesai], L && [nilai(L.t), nilai(L.info), nilai(L.kode)]]); if (k === panelTerakhir) return; panelTerakhir = k;
    $('nomor-tugas').textContent = `Tugas ${nomorDi(T.id)} dari ${urutan().length}${S.langkah >= n ? ', selesai' : tantang ? `, ${lolos} dari ${T.kriteria.length} syarat` : `, langkah ${S.langkah + 1} dari ${n}`}`; $('judul-tugas').textContent = T.judul; document.querySelector('#langkah-bar i').style.width = `${(tantang && S.langkah < n ? lolos / T.kriteria.length : S.langkah / n) * 100}%`;
    const pilihan = buat('div', undefined, 'jalur'); pilihan.setAttribute('role', 'group'); pilihan.setAttribute('aria-label', 'Jalur belajar'); pilihan.append(...Object.entries(Lab.JALUR).map(([j, x]) => { const b = tombol(x.nama, () => gantiJalur(j)); b.dataset.jalur = j; b.setAttribute('aria-pressed', j === jalur); b.append(buat('small', `${urutan(j).filter((id) => selesai.has(id)).length} dari ${urutan(j).length} selesai`)); return b; }));
    $('tugas').replaceChildren(pilihan, ...Lab.JALUR[jalur].bagian.map(([nama, ket, ids]) => { const d = buat('section'), h = buat('h3', nama), ol = buat('ol'), punya = ids.map((id) => { const i = Lab.TUGAS.findIndex((y) => y.id === id); return [Lab.TUGAS[i], i]; }); h.append(buat('small', `${punya.filter(([x]) => selesai.has(x.id)).length} dari ${punya.length} selesai. ${ket}`)); ol.append(...punya.map(([x, i]) => { const li = buat('li'), b = tombol(undefined, () => mulaiTugas(i, true)); b.dataset.tugas = x.id; if (i === S.tugas) b.setAttribute('aria-current', 'true'); b.append(buat('b', nomorDi(x.id)), x.judul, buat('em', selesai.has(x.id) ? 'Selesai' : ''), buat('span', x.ringkas)); li.append(b); return li; })); d.append(h, ol); return d; }));
    if (tantang && S.langkah < n) { gambarTantangan(T); return; }
    const ol = buat('ol'); let elKini = null;
    ol.append(...T.langkah.map((l, i) => {
      const li = buat('li', undefined, i < S.langkah ? 'lewat' : i === S.langkah ? 'kini' : 'nanti'); li.append(kaya(buat('p'), nilai(l.t))); if (i !== S.langkah) return li; elKini = li; li.setAttribute('aria-current', 'step');
      if (l.kode) { const p = buat('pre'); p.tabIndex = 0; p.append(buat('code', nilai(l.kode))); li.append(p); } if (l.info) li.append(kaya(buat('p', undefined, 'info'), nilai(l.info))); if (alasan) li.append(kaya(buat('p', undefined, 'belum'), 'Belum pas: ' + alasan)); if (l.isi) li.append(tombol('Isikan untuk saya', () => isikan(l), 'isikan')); else if (l.kode) li.append(tombol('Salin', () => salin(nilai(l.kode)), 'isikan salin')); return li;
    }));
    const wadah = $('langkah'); wadah.replaceChildren(...(tantang ? [] : [ol])); if (S.langkah < n) { wadah.scrollTop = Math.max(0, elKini.offsetTop - wadah.offsetTop - 60); return; }
    const d = buat('div', undefined, 'selesai'), ul = buat('ul'); ul.append(...T.asli.map((a) => kaya(buat('li'), a))); d.append(buat('h2', 'Tugas selesai'), ...[].concat(T.paham).map((p) => kaya(buat('p'), p)), buat('h3', 'Di dunia nyata'), ul); if (T.jawaban) d.append(contohJawaban(T)); const berikut = urutan()[nomorDi(T.id)], iB = Lab.TUGAS.findIndex((x) => x.id === berikut);
    if (iB >= 0) { const b = tombol(`Lanjut: ${Lab.TUGAS[iB].judul}`, () => mulaiTugas(iB, true), 'utama'); b.id = 'lanjut'; d.append(b); } else d.append(buat('p', 'Semua tugas selesai. Langkah berikutnya: ulangi di komputer sungguhan.')); wadah.prepend(d); wadah.scrollTop = 0;
  }

  function contohJawaban(T) { const d = buat('details', undefined, 'jawaban'); d.append(buat('summary', 'Lihat contoh jawaban'), buat('p', 'Ini salah satu cara. Kode Anda tidak harus sama.'), ...Object.entries(T.jawaban).flatMap(([n, x]) => { const p = buat('pre'); p.tabIndex = 0; p.append(buat('code', x)); return [buat('h4', n), p]; })); return d; }
  function gambarTantangan(T) {
    const wadah = $('langkah'), d = buat('div', undefined, 'tantangan'), ul = buat('ul'), h = Array.isArray(ujian.hasil) ? ujian.hasil : [], simpan = sudahSimpan(), n = S.petunjuk ?? 0, atas = wadah.scrollTop;
    d.append(...[].concat(T.cerita).map((p) => kaya(buat('p'), p)), buat('h3', 'Syarat'));
    ul.append(...T.kriteria.map((x, i) => { const li = buat('li', undefined, h[i] === true ? 'lewat' : 'nanti'); li.append(kaya(buat('p'), x.t)); if (typeof h[i] === 'string' && simpan) li.append(kaya(buat('p', undefined, 'belum'), h[i])); return li; })); d.append(ul, kaya(buat('p', undefined, 'info'), 'Syarat diperiksa otomatis setiap kali Anda menekan *Save*.'));
    for (let i = 0; i < n; i++) d.append(buat('h4', `Petunjuk ${i + 1}`), kaya(buat('p'), T.petunjuk[i])); if (n < T.petunjuk.length) { const b = tombol(`Minta petunjuk (${n + 1} dari ${T.petunjuk.length})`, () => { S.petunjuk = n + 1; segarkan(); }); b.id = 'petunjuk'; d.append(b); } else d.append(contohJawaban(T)); wadah.replaceChildren(d); wadah.scrollTop = atas;
  }

  async function salin(t) {
    try { await navigator.clipboard.writeText(t); } catch { const k = buat('textarea', t); k.style.cssText = 'position:fixed;opacity:0'; document.body.append(k); k.select(); const ya = document.execCommand('copy'); k.remove(); if (!ya) { beritahu('Tidak bisa menyalin. Blok teksnya, lalu tekan Ctrl+C.'); return; } } beritahu('Tersalin. Tempel dengan Ctrl+V.');
  }
  const terlihat = (el) => !!el && el.getClientRects().length > 0;
  const tempat = (app) => (app === 'terminal' && rumahTerminal() === 'kode' && !jendela('kode').hidden && S.kode.panel === 'terminal' ? 'kode' : app);
  // Mengisi kolom atau editor. Tombol terakhir tetap ditekan sendiri.
  function isikan(l) {
    const app = tempat(l.app); if (app !== 'terminal' || l.app !== 'terminal' || jendela('terminal').hidden) buka(app); else depankan(app); const I = l.isi, j = jendela(app);
    if (I.terminal) { const tujuan = I.mesin ?? 'laptop'; if (['proses', 'sibuk'].includes(kini().mode) || (I.mesin && kini().mesin !== tujuan)) { const i = S.tab.findIndex((t) => !['proses', 'sibuk'].includes(t.mode) && t.mesin === tujuan); if (i >= 0) S.tabAktif = i; } gambarTerminal(); masukan.value = nilai(I.terminal); if (kini().mode !== 'proses') fokusTerminal(); }
    if (I.editor) { const { kode: isi, ...f } = nilai(I.editor); if (f.mesin === undefined) f.mesin = 'laptop'; if (U.editor?.jalur !== f.jalur || U.editor.mesin !== f.mesin || (f.sudo && !U.editor.sudo)) kode.bukaFile(f); kode.isikanTeks(typeof isi === 'function' ? isi(U.editor.teks, S) : isi); }
    const form = Object.entries(I.form ?? {}), kolom = form[0] && j.querySelector(form[0][0]); if (I.klik && !terlihat(I.tabel ? $('my-tabel-nama') : kolom)) { const b = j.querySelector(I.klik); if (terlihat(b) && !b.disabled) b.click(); }
    for (const [s, v] of form) { const el = j.querySelector(s); if (!terlihat(el)) break; el.value = nilai(v); el.dispatchEvent(new Event('input', { bubbles: true })); if (el.tagName === 'SELECT') el.dispatchEvent(new Event('change', { bubbles: true })); }
    if (I.tabel && terlihat($('my-tabel-nama'))) { $('my-tabel-nama').value = I.tabel.nama; mysql.siapkanTabel(I.tabel.kolom); } segarkan();
  }
  function sorot() {
    document.querySelectorAll('.sorot').forEach((e) => e.classList.remove('sorot', 'lebar')); const l = tugas().langkah[S.langkah]; if (!l || l.kriteria || !$('bantu').checked) return; const app = tempat(l.app), j = jendela(app);
    if (l.app === 'laci') { ((laci.hidden ? $('semua-app') : $('laci-app').querySelector('button')?.dataset.laci === 'kode' && laciCari.value ? $('laci-app').querySelector('button') : laciCari)).classList.add('sorot'); return; }
    if (j.hidden || aktif !== app || !laci.hidden) { const d = $('dok-app').querySelector(`[data-buka=${app}]`); (!laci.hidden ? $('laci-app').querySelector(`[data-laci=${app}]`) ?? laciCari : d ?? $('semua-app')).classList.add('sorot'); return; }
    if (app === 'browser' && !$('br-alert').hidden) { $('br-alert-ok').classList.add('sorot'); return; }
    // Langkah yang menulis sekaligus menyimpan: setelah ada isinya, arahkan ke Save
    const ke = app === 'kode' && l.app === 'kode' && kode.kotor() && /\*Save\*/.test(nilai(l.t)) ? ['#ks-simpan'] : l.ke ?? [];
    for (const s of ke.map(nilai)) { const el = s && j.querySelector(s); if (!terlihat(el) || el.disabled) continue; el.classList.add('sorot'); if (/^(TEXTAREA|IFRAME)$/.test(el.tagName) || el.id === 'term-in' || el.closest('.dua>ul,#ks-pohon')) el.classList.add('lebar'); return; }
  }
  $('bantu').addEventListener('change', sorot);
  let yakin = false; const batalUlang = () => { yakin = false; $('ulang-tugas').textContent = 'Ulangi tugas ini'; };
  $('ulang-tugas').addEventListener('click', () => { if (!yakin) { yakin = true; $('ulang-tugas').textContent = 'Tekan lagi untuk mengulang'; return; } batalUlang(); panelTerakhir = ''; mulaiTugas(S.tugas, true); }); $('ulang-tugas').addEventListener('blur', batalUlang);
  const detak = () => { $('jam').textContent = new Date().toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }; detak(); setInterval(detak, 10000);

  // ---------- Mulai ----------
  const diminta = () => { const jl = location.hash.slice(1); if (Lab.JALUR[jl]) { jalur = jl; ingatan.tulis('warung-lab-jalur', jl); const id = urutan().find((x) => !selesai.has(x)) ?? urutan()[0]; return Lab.TUGAS.findIndex((t) => t.id === id); } const m = location.hash.match(/^#tugas-([\w-]+)$/)?.[1], i = Lab.TUGAS.findIndex((t) => t.id === (LAMA[m - 1] ?? m)); return i < 0 ? null : i; };
  const lama = ingatan.baca('warung-lab-2'), tujuan = diminta();
  if (lama?.versi === 2 && lama.tab?.length && Lab.TUGAS[lama.tugas] && (tujuan === null || tujuan === lama.tugas)) {
    S = lama; cocokkanJalur(tugas().id); for (const M of Object.values(S.mesin)) if (M.layanan.nginx && lihat(M, '/etc/nginx')) Mesin.muatNginx(M); for (const x of Object.values(ISI)) x.kosongkan(); kosongkanBrowser(); Mesin.pulihkan(S); if (S.kode.panel === 'terminal') S.kode.panel = null; segarkan();
  } else mulaiTugas(tujuan ?? 0, true);
  addEventListener('hashchange', () => { const t = diminta(); if (t !== null && t !== S.tugas) mulaiTugas(t, true); });
  globalThis.LabUji = { get S() { return S; }, U, A, kunjungi };
}
