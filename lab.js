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
  const ISI = { kode, mysql, github, api: AplikasiApi(A), docker: AplikasiDocker(A), pindai: AplikasiPindai(A), pantau: AplikasiPantau(A), domain: AplikasiDomain(A) };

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
    S.tugas = i; S.langkah = 0; S.jejak = []; S.awal = { jejak: 0 }; if (aktif) catat(S, 'app:' + aktif);
    Lab.siapkan(S, Lab.TUGAS[i].id); if (!S.kode.tab.length) S.kode.sisi = sempit() ? null : 'file';
    if (bersih) for (const x of Object.values(ISI)) x.kosongkan();
    for (const t of S.tab) if (t.mode === 'shell' && t.mesin === 'laptop' && t.cwd === RUMAH && S.cwdAwal) t.cwd = S.cwdAwal;
    $('daftar-tugas').open = false; try { if (bersih || location.hash) history.replaceState(null, '', '#tugas-' + Lab.TUGAS[i].id); } catch { /* alamat tidak bisa diubah di pratinjau */ }
    segarkan();
  }

  // ---------- Jendela ----------
  const UKURAN = { berkas: [5, 6, 50, 66], kode: [2, 2, 84, 90], terminal: [22, 14, 74, 76], browser: [24, 4, 74, 88], mysql: [5, 3, 88, 92], api: [12, 5, 80, 86], github: [8, 3, 80, 92], docker: [10, 6, 78, 82], pindai: [14, 5, 74, 86], pantau: [14, 7, 74, 82], domain: [14, 7, 64, 84] };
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
  const bingkai = $('br-halaman'); let muatan = 0, konsol = [], awalHttp = 0, alat = null, pilihHttp = null;
  // Disisipkan ke halaman latihan: fetch, cookie, alert, dan tautan dialihkan ke jaringan tiruan.
  const JEMBATAN = function (M, kue) {
    const P = parent, kirim = (d) => P.postMessage({ lab: M, ...d }, '*'), tunggu = {}; let n = 0, simpan = {};
    const teks = (x) => { if (typeof x === 'string') return x; if (x instanceof Error) return x.name + ': ' + x.message; try { return JSON.stringify(x) ?? String(x); } catch { return String(x); } };
    for (const j of ['log', 'info', 'warn', 'error']) { const asli = console[j]; console[j] = (...a) => { kirim({ konsol: j, teks: a.map(teks).join(' ').slice(0, 2000) }); asli.apply(console, a); }; }
    addEventListener('error', (e) => { if (e.message) kirim({ konsol: 'error', teks: 'Uncaught ' + e.message }); });
    addEventListener('unhandledrejection', (e) => kirim({ konsol: 'error', teks: 'Uncaught (in promise) ' + teks(e.reason) }));
    document.addEventListener('securitypolicyviolation', (e) => kirim({ csp: e.effectiveDirective, apa: e.blockedURI, kebijakan: e.originalPolicy }));
    addEventListener('message', (e) => { if (e.source !== P || e.data.lab !== M) return; const d = e.data; if (d.kue !== undefined) kue = d.kue; const p = tunggu[d.id]; if (!p) return; delete tunggu[d.id]; if (d.gagal) p[1](new TypeError('Failed to fetch')); else { const r = new Response([204, 304].includes(d.status) ? null : d.isi, { status: d.status, statusText: d.alasan, headers: d.kepala }); Object.defineProperty(r, 'url', { value: d.url }); p[0](r); } });
    window.fetch = async (u, o = {}) => { const k = {}; new Headers(o.headers ?? u.headers).forEach((v, a) => { k[a] = v; }); let b = o.body; if (b instanceof URLSearchParams) { k['content-type'] ??= 'application/x-www-form-urlencoded'; b = String(b); } else if (b instanceof FormData) { k['content-type'] = 'application/x-www-form-urlencoded'; b = String(new URLSearchParams(b)); } else if (typeof b === 'string') k['content-type'] ??= 'text/plain;charset=UTF-8'; return new Promise((a, c) => { const id = ++n; tunggu[id] = [a, c]; kirim({ id, url: String(u.url ?? u), metode: (o.method ?? 'GET').toUpperCase(), kepala: k, badan: b }); }); };
    Object.defineProperty(document, 'cookie', { get: () => kue, set: (v) => { kirim({ kue: String(v) }); const [nv] = String(v).split(';'), nama = nv.split('=')[0].trim(); kue = [...kue.split('; ').filter((x) => x && !x.startsWith(nama + '=')), nv.trim()].join('; '); } });
    const gudang = { getItem: (k) => simpan[k] ?? null, setItem: (k, v) => { simpan[k] = String(v); }, removeItem: (k) => { delete simpan[k]; }, clear: () => { simpan = {}; }, get length() { return Object.keys(simpan).length; }, key: (i) => Object.keys(simpan)[i] ?? null };
    for (const g of ['localStorage', 'sessionStorage']) Object.defineProperty(window, g, { value: gudang });
    window.alert = (x) => kirim({ alert: String(x) }); window.confirm = (x) => { kirim({ alert: String(x) }); return true; }; window.prompt = () => null;
    addEventListener('click', (e) => { const b = e.target.closest?.('button,a'); if (!b) return; kirim({ klik: b.id || b.textContent.trim() }); const h = b.tagName === 'A' && b.getAttribute('href'); if (!h || e.defaultPrevented) return; if (h.startsWith('#')) return; e.preventDefault(); if (/^javascript:/i.test(h)) (0, eval)(decodeURIComponent(h.slice(11))); else kirim({ buka: h }); });
    addEventListener('submit', (e) => { if (e.defaultPrevented) return; e.preventDefault(); const f = e.target, d = new URLSearchParams(new FormData(f, e.submitter)), m = (f.getAttribute('method') ?? 'GET').toUpperCase(), a = f.getAttribute('action') ?? ''; if (m === 'GET') kirim({ buka: a.split('?')[0] + '?' + d }); else kirim({ buka: a, metode: 'POST', badan: String(d) }); });
    let nanti; const lapor = () => { clearTimeout(nanti); nanti = setTimeout(() => kirim({ isi: document.body?.innerText.slice(0, 20000) ?? '' }), 40); };
    addEventListener('load', lapor); document.addEventListener('DOMContentLoaded', () => { lapor(); new MutationObserver(lapor).observe(document.body, { childList: true, subtree: true, characterData: true }); });
  };
  const lewat = (url, o = {}) => Mesin.mintaIkuti(S, url, { lewat: Mesin.mintaBrowser, ...o }), penuh = (u, d = U.url) => { try { return new URL(u, d).href; } catch { return u; } };

  // Menyatukan CSS dan JavaScript ke dalam halaman, sambil tetap menghormati Content-Security-Policy dari server.
  async function rakit(html, url, kepala, M) {
    const d = new DOMParser().parseFromString(html, 'text/html'), host = new URL(url).hostname, K = (kepala['content-security-policy'] ?? d.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content ?? '').split(';').map((x) => x.trim().split(/\s+/)).filter((x) => x[0]), P = new Map(K.map(([n, ...v]) => [n.toLowerCase(), v])), nonce = Math.random().toString(36).slice(2);
    const aturan = (n) => P.get(n + '-elem') ?? P.get(n) ?? P.get('default-src'), boleh = (n, u) => { const a = aturan(n); return !a || a.some((x) => x === '*' || (x === "'self'" && new URL(u).origin === new URL(url).origin) || u.startsWith(x) || (/^https?:$/.test(x) && u.startsWith(x))); };
    const ambil = async (sumber, jenis) => { const u = penuh(sumber, url); if (!boleh(jenis, u)) { konsol.push({ j: 'error', t: `Refused to load '${u}' because it violates the following Content Security Policy directive: "${jenis} ${aturan(jenis).join(' ')}".` }); catat(S, 'csp:' + jenis); return null; } const h = u.startsWith('file:') || u.startsWith('http') ? await lewat(u) : { gagal: 1 }; if (h.gagal || h.status >= 400) { konsol.push({ j: 'error', t: `GET ${u} ${h.gagal ? 'net::' + h.gagal : `${h.status} (${Mesin.ALASAN[h.status]})`}` }); return null; } return h.isi; };
    for (const l of d.querySelectorAll('link[rel=stylesheet][href]')) { const x = await ambil(l.getAttribute('href'), 'style-src'), s = d.createElement('style'); s.textContent = (x ?? '').replaceAll('</style', '<\\/style'); s.setAttribute('nonce', nonce); l.replaceWith(s); }
    for (const s of d.querySelectorAll('script[src]')) { const x = await ambil(s.getAttribute('src'), 'script-src'), b = d.createElement('script'); for (const a of ['type', 'id']) if (s.hasAttribute(a)) b.setAttribute(a, s.getAttribute(a)); b.textContent = (x ?? '').replaceAll('</script', '<\\/script'); b.setAttribute('nonce', nonce); if (s.defer || s.hasAttribute('defer')) b.type = 'module'; s.replaceWith(b); }
    d.querySelectorAll('meta[http-equiv]').forEach((x) => x.remove());
    const j = d.createElement('script'); j.textContent = `(${JEMBATAN})(${M},${JSON.stringify(kueUntukJs(host)).replaceAll('<', '\\u003c')})`; j.setAttribute('nonce', nonce); d.head.prepend(j);
    if (P.size) { const m = d.createElement('meta'); m.httpEquiv = 'Content-Security-Policy'; if (!P.has('script-src') && P.has('default-src')) P.set('script-src', P.get('default-src')); if (!P.has('style-src') && P.has('default-src')) P.set('style-src', P.get('default-src')); for (const n of ['script-src', 'style-src', 'script-src-elem', 'style-src-elem']) { const v = P.get(n); if (v && !v.includes("'unsafe-inline'")) P.set(n, [...v.filter((x) => x !== "'none'"), `'nonce-${nonce}'`]); } m.content = [...P].filter(([n]) => !/^(frame-ancestors|report-uri|report-to|sandbox|upgrade-insecure-requests|connect-src|form-action|base-uri)$/.test(n)).map(([n, v]) => [n, ...v].join(' ')).join('; '); d.head.prepend(m); }
    return '<!DOCTYPE html>' + d.documentElement.outerHTML;
  }
  const kueUntukJs = (host) => Mesin.kueUntuk(S, host, true);
  function kosongkanBrowser() { muatan++; U.url = U.halaman = null; U.teks = ''; konsol = []; awalHttp = S.nomorHttp; alat = null; pilihHttp = null; $('br-alert').hidden = true; $('br-alamat').value = ''; $('br-aman').textContent = ''; bingkai.hidden = true; bingkai.srcdoc = ''; $('br-pesan').replaceChildren(buat('h3', 'Halaman kosong'), buat('p', 'Ketik alamat di kolom atas, lalu klik Buka. Browser ini hanya mengenal situs yang Anda buat sendiri di lab.')); }
  async function kunjungi(alamat, { diam: senyap, ...o } = {}) {
    alamat = alamat.trim(); if (!alamat) return; const M = ++muatan, s = S; konsol = []; awalHttp = S.nomorHttp; pilihHttp = null; $('br-alert').hidden = true;
    const h = await lewat(alamat.startsWith('/') ? 'file://' + alamat : alamat, { ...o, kepala: { accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'upgrade-insecure-requests': '1', ...(o.badan !== undefined ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) } }); if (M !== muatan || s !== S) return; const aman = $('br-aman');
    if (h.gagal) { U.url = alamat; U.halaman = null; U.teks = ''; catat(S, `gagal:${h.gagal}:${alamat}`); aman.textContent = ''; bingkai.hidden = true; $('br-alamat').value = alamat; const k = buat('p'); k.append(buat('code', h.gagal)); $('br-pesan').replaceChildren(buat('h3', 'Halaman tidak bisa dibuka'), buat('p', h.sebab), k); segarkan(); return; }
    U.url = h.url; U.halaman = h.isi; U.teks = ''; $('br-alamat').value = h.url; const skema = h.url.split(':')[0], tipe = h.kepala?.['content-type'] ?? ''; aman.textContent = { https: 'Aman', http: 'Tidak aman', file: 'File' }[skema]; aman.className = skema === 'https' ? 'ya' : skema === 'http' ? 'tidak' : '';
    if (h.status >= 400) konsol.push({ j: 'error', t: `GET ${h.url} ${h.status} (${Mesin.ALASAN[h.status] ?? ''})` }); const dok = /html/.test(tipe) ? await rakit(h.isi, h.url, h.kepala ?? {}, M) : await rakit(`<pre>${h.isi.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre>`, h.url, {}, M); if (M !== muatan || s !== S) return;
    $('br-pesan').replaceChildren(); bingkai.hidden = false; bingkai.srcdoc = dok; catat(S, `muat:${h.status}:${h.url}`); if (!senyap || aktif === 'browser') segarkan(); else segera();
  }
  $('br-form').addEventListener('submit', (e) => { e.preventDefault(); kunjungi($('br-alamat').value); });
  $('br-muat').addEventListener('click', () => kunjungi(U.url ?? $('br-alamat').value));
  $('br-alert-ok').addEventListener('click', () => { $('br-alert').hidden = true; segarkan(); });
  addEventListener('message', async (e) => {
    const d = e.data; if (e.source !== bingkai.contentWindow || d?.lab !== muatan) return; const M = muatan, host = (() => { try { return new URL(U.url).hostname; } catch { return ''; } })();
    if (d.id) {
      const url = penuh(d.url), h = url.startsWith('file:') ? { gagal: 'ERR_FAILED' } : await lewat(url, { metode: d.metode, kepala: d.kepala, badan: d.badan }); if (M !== muatan) return;
      const lain = !h.gagal && new URL(url).origin !== new URL(U.url).origin && !['*', new URL(U.url).origin].includes(h.kepala['access-control-allow-origin']);
      if (lain) { konsol.push({ j: 'error', t: `Access to fetch at '${url}' from origin '${new URL(U.url).origin}' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.` }); catat(S, 'cors'); } else if (h.gagal || h.status >= 400) konsol.push({ j: 'error', t: `${d.metode} ${url} ${h.gagal ? 'net::' + h.gagal : `${h.status} (${Mesin.ALASAN[h.status] ?? ''})`}` });
      bingkai.contentWindow.postMessage(h.gagal || lain ? { lab: M, id: d.id, gagal: true, kue: kueUntukJs(host) } : { lab: M, id: d.id, status: h.status, alasan: Mesin.ALASAN[h.status] ?? '', url: h.url, kepala: Object.fromEntries(Object.entries(h.kepala).filter(([k]) => k !== 'set-cookie').map(([k, v]) => [k, String(v)])), isi: h.isi, kue: kueUntukJs(host) }, '*');
    } else if (d.konsol) { konsol.push({ j: d.konsol, t: d.teks }); catat(S, `konsol:${d.konsol}:${d.teks.slice(0, 200)}`); if (konsol.length > 200) konsol.shift(); } else if (d.csp) { konsol.push({ j: 'error', t: `Refused to execute ${d.apa === 'inline' ? 'inline script or event handler' : d.apa} because it violates the following Content Security Policy directive: "${d.csp}".` }); catat(S, 'csp:' + d.csp); } else if (d.kue !== undefined) Mesin.simpanKue(S, host, d.kue);
    else if (d.alert !== undefined) { catat(S, 'alert:' + d.alert.slice(0, 200)); $('br-alert-dari').textContent = `${new URL(U.url).host || 'Halaman ini'} menampilkan:`; $('br-alert-isi').textContent = d.alert || '(kosong)'; $('br-alert').hidden = false; } else if (typeof d.isi === 'string') { if (U.teks === d.isi) return; U.teks = d.isi; } else if (typeof d.klik === 'string') catat(S, 'klik:' + d.klik.slice(0, 60)); else if (typeof d.buka === 'string') { kunjungi(penuh(d.buka), d.metode ? { metode: d.metode, badan: d.badan } : {}); return; }
    segera();
  });
  $('br-alat').addEventListener('click', () => { alat = alat ? null : 'console'; if (alat) catat(S, 'dt:console'); segarkan(); });
  for (const b of $('dt-tab').children) b.addEventListener('click', () => { alat = b.dataset.dt; pilihHttp = null; catat(S, 'dt:' + alat); segarkan(); });
  function gambarAlat() {
    $('dt').hidden = !alat; $('br-alat').classList.toggle('aktif', !!alat); if (!alat || jendela('browser').hidden) return; for (const b of $('dt-tab').children) b.classList.toggle('aktif', b.dataset.dt === alat); const w = $('dt-isi'), bawah = w.scrollTop;
    if (alat === 'console') w.replaceChildren(...(konsol.length ? konsol.map((k) => buat('pre', k.t, 'k-' + k.j)) : [buat('p', 'Belum ada pesan. console.log() dan pesan galat akan muncul di sini.')]));
    else if (alat === 'cookies') { const host = (() => { try { return new URL(U.url).hostname; } catch { return ''; } })(), k = Object.entries(S.kue[host] ?? {}); w.replaceChildren(k.length ? tabel(['Name', 'Value', 'HttpOnly', 'Secure', 'SameSite'], k.map(([n, c]) => [n, c.v.length > 60 ? c.v.slice(0, 60) + '…' : c.v, c.http ? '✓' : '', c.aman ? '✓' : '', c.same ?? ''])) : buat('p', 'Situs ini belum menyimpan cookie.')); } else {
      const r = S.http.filter((x) => x.asal === 'browser' && x.nomor > awalHttp), p = S.http.find((x) => x.nomor === pilihHttp);
      if (p) { const pr = [buat('h4', 'General'), buat('pre', `Request URL: ${p.url}\nRequest Method: ${p.metode}\nStatus Code: ${p.gagal ?? `${p.status} ${Mesin.ALASAN[p.status] ?? ''}`}`)]; if (p.badan) pr.push(buat('h4', 'Payload'), buat('pre', p.badan)); if (!p.gagal) pr.push(buat('h4', 'Response'), buat('pre', p.isi || '(kosong)'), buat('h4', 'Response Headers'), buat('pre', Mesin.kepalaTeks(p).slice(1).join('\n'))); pr.push(buat('h4', 'Request Headers'), buat('pre', Object.entries(p.kirim).map(([k, v]) => `${k}: ${v}`).join('\n'))); w.replaceChildren(tombol('Kembali ke daftar', () => { pilihHttp = null; segarkan(); }), ...pr); } else w.replaceChildren(r.length ? tabel(['Name', 'Method', 'Status', 'Time'], r.map((x) => { const u = (() => { try { return new URL(x.url); } catch { return { pathname: x.url, search: '' }; } })(), b = tombol(ujung(u.pathname) + u.search || u.pathname, () => { pilihHttp = x.nomor; catat(S, `dt:lihat:${x.status ?? x.gagal}:${x.url}`); segarkan(); $('dt-isi').scrollTop = 0; }, x.gagal || x.status >= 400 ? 'buruk' : ''); b.dataset.http = x.status ?? 'gagal'; return [b, x.metode, x.gagal ? '(failed)' : x.status, x.ms + ' ms']; })) : buat('p', 'Belum ada permintaan. Muat ulang halamannya.'));
    } w.scrollTop = alat === 'console' ? w.scrollHeight : bawah;
  }

  // ---------- Petunjuk ----------
  // `*tebal*` untuk nama tombol, `kode` untuk yang diketik. Dirakit dengan textContent, bukan innerHTML.
  function kaya(el, teks) { for (const b of teks.split(/(\*[^*`]+\*|`[^`]+`)/)) { if (/^\*.+\*$/.test(b)) el.append(buat('strong', b.slice(1, -1))); else if (/^`.+`$/.test(b)) el.append(buat('code', b.slice(1, -1))); else if (b) el.append(b); } return el; }
  const nilai = (v) => (typeof v === 'function' ? v(S, U) : v);
  function periksa() {
    const l = tugas().langkah; for (;;) { const x = l[S.langkah]; let ya = false; try { ya = !!x?.cek(S, U); } catch { ya = false; } if (!ya) break; S.langkah++; S.awal = { jejak: S.jejak.length }; } if (S.langkah === l.length && !selesai.has(tugas().id)) { selesai.add(tugas().id); ingatan.tulis('warung-lab-selesai-2', [...selesai]); }
  }
  let panelTerakhir = '';
  function gambarPanel() {
    const T = tugas(), n = T.langkah.length, L = T.langkah[S.langkah], k = JSON.stringify([S.tugas, S.langkah, S.domain?.nama, [...selesai], L && [nilai(L.t), nilai(L.info), nilai(L.kode)]]); if (k === panelTerakhir) return; panelTerakhir = k;
    $('nomor-tugas').textContent = `${T.tingkat}, tugas ${S.tugas + 1} dari ${Lab.TUGAS.length}${S.langkah < n ? `, langkah ${S.langkah + 1} dari ${n}` : ', selesai'}`; $('judul-tugas').textContent = T.judul; document.querySelector('#langkah-bar i').style.width = `${S.langkah / n * 100}%`;
    $('tugas').replaceChildren(...Lab.TINGKAT.map(([nama, ket]) => { const d = buat('section'), h = buat('h3', nama), ol = buat('ol'), punya = Lab.TUGAS.map((x, i) => [x, i]).filter(([x]) => x.tingkat === nama); h.append(buat('small', `${punya.filter(([x]) => selesai.has(x.id)).length} dari ${punya.length} selesai. ${ket}`)); ol.append(...punya.map(([x, i]) => { const li = buat('li'), b = tombol(undefined, () => mulaiTugas(i, true)); b.dataset.tugas = x.id; if (i === S.tugas) b.setAttribute('aria-current', 'true'); b.append(buat('b', i + 1), x.judul, buat('em', selesai.has(x.id) ? 'Selesai' : ''), buat('span', x.ringkas)); li.append(b); return li; })); d.append(h, ol); return d; }));
    const ol = buat('ol'); let elKini = null;
    ol.append(...T.langkah.map((l, i) => {
      const li = buat('li', undefined, i < S.langkah ? 'lewat' : i === S.langkah ? 'kini' : 'nanti'); li.append(kaya(buat('p'), nilai(l.t))); if (i !== S.langkah) return li; elKini = li; li.setAttribute('aria-current', 'step');
      if (l.kode) { const p = buat('pre'); p.tabIndex = 0; p.append(buat('code', nilai(l.kode))); li.append(p); } if (l.info) li.append(kaya(buat('p', undefined, 'info'), nilai(l.info))); if (l.isi) li.append(tombol('Isikan untuk saya', () => isikan(l), 'isikan')); else if (l.kode) li.append(tombol('Salin', () => salin(nilai(l.kode)), 'isikan salin')); return li;
    }));
    const wadah = $('langkah'); wadah.replaceChildren(ol); if (S.langkah < n) { wadah.scrollTop = Math.max(0, elKini.offsetTop - wadah.offsetTop - 60); return; }
    const d = buat('div', undefined, 'selesai'), ul = buat('ul'); ul.append(...T.asli.map((a) => kaya(buat('li'), a))); d.append(buat('h2', 'Tugas selesai'), ...[].concat(T.paham).map((p) => kaya(buat('p'), p)), buat('h3', 'Di dunia nyata'), ul);
    if (S.tugas < Lab.TUGAS.length - 1) { const b = tombol(`Lanjut: ${Lab.TUGAS[S.tugas + 1].judul}`, () => mulaiTugas(S.tugas + 1, true), 'utama'); b.id = 'lanjut'; d.append(b); } else d.append(buat('p', 'Semua tugas selesai. Langkah berikutnya: ulangi di komputer sungguhan.')); wadah.prepend(d); wadah.scrollTop = 0;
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
    document.querySelectorAll('.sorot').forEach((e) => e.classList.remove('sorot', 'lebar')); const l = tugas().langkah[S.langkah]; if (!l || !$('bantu').checked) return; const app = tempat(l.app), j = jendela(app);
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
  const diminta = () => { const m = location.hash.match(/^#tugas-([\w-]+)$/)?.[1], i = Lab.TUGAS.findIndex((t) => t.id === (LAMA[m - 1] ?? m)); return i < 0 ? null : i; };
  const lama = ingatan.baca('warung-lab-2'), tujuan = diminta();
  if (lama?.versi === 2 && lama.tab?.length && Lab.TUGAS[lama.tugas] && (tujuan === null || tujuan === lama.tugas)) {
    S = lama; for (const M of Object.values(S.mesin)) if (M.layanan.nginx && lihat(M, '/etc/nginx')) Mesin.muatNginx(M); for (const x of Object.values(ISI)) x.kosongkan(); kosongkanBrowser(); Mesin.pulihkan(S); if (S.kode.panel === 'terminal') S.kode.panel = null; segarkan();
  } else mulaiTugas(tujuan ?? 0, true);
  addEventListener('hashchange', () => { const t = diminta(); if (t !== null && t !== S.tugas) mulaiTugas(t, true); });
  globalThis.LabUji = { get S() { return S; }, U, A, kunjungi };
}
