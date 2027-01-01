// Tugas lab tingkat Pemula dan Menengah, beserta pembantunya. Tingkat Mahir ada di lab-mahir.js.
//
// Satu langkah:
//   t      petunjuk. *tebal* untuk nama tombol, `kode` untuk ketikan. Boleh fungsi (S, U) => teks.
//   info   alasan singkat kenapa langkah ini ada
//   app    aplikasi yang dipakai ('laci' = daftar aplikasi)
//   ke     tombol atau kolom yang disorot, yang paling dalam ditulis lebih dulu. Boleh fungsi (S, U) => pemilih.
//   isi    bahan tombol "Isikan untuk saya": { terminal } atau { editor } atau { form, klik } atau { tabel }
//   kode   contoh kode yang ditampilkan di panel
//   cek    (S, U) => true bila langkah selesai. S = keadaan komputer, U = keadaan tampilan
const Lab = (() => {
  const { RUMAH, PROYEK, IP_SERVER, baca, tulis, folder, lihat, pernah } = Mesin, C = Contoh;
  const SITUS = '/etc/nginx/sites-available/warung';

  // ---------- Menyiapkan komputer untuk tiap tugas ----------
  const L = (S) => S.mesin.laptop;
  const paketJson = (nama, dep = {}, lain = {}) => JSON.stringify({ name: nama, version: '1.0.0', type: 'module', main: 'server.js', ...lain, ...(Object.keys(dep).length ? { dependencies: dep } : {}) }, null, 2) + '\n';
  function pasang(M, d, nama, { dev = [], versi = {}, lain } = {}) {
    const v = (n) => versi[n] ?? Mesin.KATALOG[n][0], dep = Object.fromEntries(nama.map((n) => [n, '^' + v(n)])), devDep = Object.fromEntries(dev.map((n) => [n, '^' + v(n)]));
    tulis(M, d + '/package.json', paketJson(Mesin.ujung(d), dep, { ...lain, ...(dev.length ? { devDependencies: devDep } : {}) }));
    for (const n of [...nama, ...dev]) Mesin.pasangPaket(M, d, n, v(n)); Mesin.kunciPaket(M, d, Mesin.bacaPaket(M, d));
  }
  const file = (M, d, isi) => { for (const [n, x] of Object.entries(isi)) tulis(M, `${d}/${n}`, x); };
  function pasangMysql(M, basis, skema) {
    if (!M.paket.includes('mysql')) M.paket.push('mysql'); M.layanan.mysql = true; const a = { pengguna: 'root', basis: null }, j = (q) => { const h = Sql.jalankan(M.sql, a, q); if (h.galat) throw new Error(h.galat); };
    if (!M.sql.pengguna.siswa) j("CREATE USER 'siswa'@'localhost' IDENTIFIED BY 'latihan123'"); j('CREATE DATABASE ' + basis); j(`GRANT ALL PRIVILEGES ON ${basis}.* TO 'siswa'@'localhost'`); j('USE ' + basis); const p = Sql.pecah(skema); for (const q of [...p.perintah, p.sisa]) if (q.trim()) j(q);
  }
  const KONEKSI = { nama: 'Laptop', host: '127.0.0.1', port: '3306', pengguna: 'siswa', sandi: 'latihan123' };
  const diFolder = (S, d) => { S.kerja = { mesin: 'laptop', jalur: d }; S.cwdAwal = d; };
  // Aplikasi warung yang utuh: halaman, server Express, dan MySQL
  function aplikasi(S, M = L(S)) { file(M, PROYEK, { 'public/index.html': C.HTML_FORM, 'public/style.css': C.CSS, 'public/script.js': C.JS_FORM, 'server.js': C.SERVER_DB, '.env': C.ENV, 'skema.sql': C.SKEMA }); pasang(M, PROYEK, ['express', 'mysql2']); pasangMysql(M, 'warung', C.SKEMA); S.koneksi = { ...KONEKSI }; }
  function repo(S, d, pesan) { S.identitas = { name: 'Siswa', email: 'siswa@warung.test' }; const M = L(S); if (!S.git['laptop:' + d] && !Git.cari(S, M, d)) Git.buatRepo(S, M, d); Git.tambah(S, M, d, ['']); return Git.komit(S, M, d, pesan); }
  function naikkan(S, d, nama) { const { R } = Git.cari(S, L(S), d), g = Git.GH.buat(S, nama, true), h = Git.kepalaHash(R); R.remote.origin = `https://github.com/siswa/${nama}.git`; Git.GH.salinKomit(R, g, h); g.cabang.main = h; g.utama = 'main'; R.jauh.main = h; R.lacak.main = 'main'; return g; }
  const ABAIKAN = 'node_modules/\n.env\n';
  const host = (S, nama) => tulis(L(S), '/etc/hosts', baca(L(S), '/etc/hosts') + `127.0.0.1 ${nama}\n`);
  function situs(M, isi) { Mesin.pasangNginx(M); if (!M.paket.includes('nginx')) M.paket.push('nginx'); delete M.berkas['/etc/nginx/sites-enabled/default']; tulis(M, SITUS, isi); M.berkas['/etc/nginx/sites-enabled/warung'] = { t: 'l', ke: SITUS }; Mesin.muatNginx(M); }
  function siapkan(S, id) {
    const M = L(S); folder(M, PROYEK); if (!M.paket.includes('dig')) M.paket.push('dig'); S.cwdAwal = null;
    tulis(M, RUMAH + '/catatan.txt', 'Selamat datang di komputer latihan.\nDi sini Anda bebas mencoba. Tidak ada yang bisa rusak.\n'); tulis(M, '/etc/hosts', '127.0.0.1 localhost\n127.0.1.1 laptop\n');
    TUGAS.find((t) => t.id === id).siap?.(S);
  }

  // ---------- Pembantu langkah ----------
  const sudah = (pola) => (S) => pernah(S, pola);
  const sejak = (S, pola) => S.jejak.slice(S.awal?.jejak ?? 0).some((j) => pola.test(j)); // sejak langkah ini dimulai
  const baru = (pola) => (S) => sejak(S, pola);
  const diketik = (S, pola) => S.tab.some((t) => t.riwayat.some((r) => pola.test(r)) && t.mode !== 'sibuk'); // termasuk perintah yang gagal
  const isiFile = (j, pola) => (S) => { const x = baca(L(S), j) ?? ''; return typeof pola === 'function' ? pola(x, S) : pola.test(x); };
  const jalan = (port = 3000) => Mesin.hidup.has('laptop:' + port);
  const db = (S, basis = 'warung') => L(S).sql.basis[basis];
  const gh = (S, nama = 'warung') => S.github.repo['siswa/' + nama];
  const aman = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const perintah = (cmd) => sudah(new RegExp('^cmd@\\w+:' + aman(cmd.split(' && ').pop().replace(/["']/g, ''))));
  const dom = (S) => S.domain?.nama ?? 'domain-anda.example';
  const diTerminal = ['#term-in', '[data-mode=shell]', '#term-tambah'];
  const diFile = (j, mesin = 'laptop') => [(S, U) => (U.editor?.jalur === j && U.editor.mesin === mesin ? '#ks-isi' : `[data-file="${j}"]`), '[data-sisi=file]'];

  const bukaApp = (app, nama, info, cari) => ({ t: cari ? `Klik *Tampilkan Aplikasi* (ikon sembilan titik di dock), ketik \`${cari}\`, lalu klik *${nama}*.` : `Klik ikon *${nama}* di dock.`, info, app, ke: [], cek: sudah(new RegExp('^app:' + app)) });
  const ketik = (cmd, t, info, cek, lain) => ({ t, info, app: 'terminal', ke: diTerminal, isi: { terminal: cmd }, cek: cek ?? perintah(typeof cmd === 'string' ? cmd : ''), ...lain });
  const kunjungi = (url, t, info, cek) => ({ t, info, app: 'browser', ke: ['#br-alamat'], isi: { form: { '#br-alamat': url } }, cek });
  const buatFile = (j, info) => { const n = j.replace(/^\/home\/siswa\/[^/]+\//, ''); return { t: `Di *VS Code*, klik *New File*, ketik \`${n}\`, lalu tekan Enter.`, info, app: 'kode', ke: ['#ks-nama', '#ks-baru', '[data-sisi=file]'], isi: { form: { '#ks-nama': n }, klik: '#ks-baru' }, cek: (S) => !!lihat(L(S), j) }; };
  const bukaFile = (j, t, info) => ({ t, info, app: 'kode', ke: [`[data-file="${j}"]`, '[data-sisi=file]'], cek: (S, U) => U.editor?.jalur === j || pernah(S, new RegExp('^ed:buka:' + aman(j))) });
  // Menulis lalu menyimpan satu file. `ubah` menerima isi lama dan mengembalikan isi baru; tanpa itu, seluruh isi diganti `kode`.
  const tulisFile = (j, t, info, kode, pola, ubah, lain = {}) => ({ t, info, kode, app: 'kode', ke: diFile(j, lain.mesin), isi: { editor: { mesin: lain.mesin ?? 'laptop', jalur: j, sudo: lain.sudo, kode: ubah ?? (() => kode) } }, cek: lain.cek ?? isiFile(j, pola) });
  const sqlGui = (q, t, info, pola) => ({ t, info, kode: q, app: 'mysql', ke: ['#my-jalankan', '#my-tab-sql', '[data-koneksi]'], isi: { klik: '#my-tab-sql', form: { '#my-sql': q } }, cek: sudah(pola) });
  const api = (metode, url, badan, t, info, cek) => ({ t, info, kode: badan, app: 'api', ke: ['#ap-kirim'], isi: { form: { '#ap-metode': metode, '#ap-url': url, '#ap-badan': badan ?? '' } }, cek });
  const muatUlang = (t, info, cek) => ({ t, info, app: 'browser', ke: ['#br-muat'], cek });
  const matikan = (t, info, cek) => ({ t, info, app: 'terminal', ke: ['#term-henti', '[data-mode=proses]'], cek: cek ?? baru(/^node:henti/) });
  const klikGh = (t, ke, info, cek, form) => ({ t, info, app: 'github', ke, cek, ...(form ? { isi: { form } } : {}) });
  const P = (n) => `${PROYEK}/${n}`;
  const h1 = (x) => (x ?? '').match(/<h1>([\s\S]*?)<\/h1>/i)?.[1].trim();
  const SERVER_JALAN = 'node --env-file=.env server.js', SERVER_AWASI = 'node --watch --env-file=.env server.js';

  const TUGAS = [
    // ==================== PEMULA ====================
    {
      id: 'html', tingkat: 'Pemula', judul: 'HTML dasar', ringkas: 'Membuat halaman pertama di VS Code dan membukanya di browser',
      siap: (S) => diFolder(S, PROYEK),
      langkah: [
        { t: 'Klik *Tampilkan Aplikasi*, ikon sembilan titik di dock. Ketik `code`, lalu klik *VS Code*.', info: 'Di Ubuntu asli, tombol Super (berlogo Windows) membuka layar yang sama. VS Code adalah tempat menulis kode, dan paling banyak dipakai developer.', app: 'laci', ke: [], cek: sudah(/^app:kode/) },
        buatFile(P('index.html'), 'Nama index.html punya arti khusus: itu halaman yang dicari pertama kali saat sebuah situs dibuka.'),
        tulisFile(P('index.html'), 'Tulis kode ini, lalu klik *Save* (atau Ctrl+S). Mengetik sendiri membuat Anda lebih cepat ingat, tetapi boleh juga diisikan.', 'Tag dibuka <h1> dan ditutup </h1>. Isi di antaranya yang tampil di layar.', C.HTML_AWAL, /<h1>[\s\S]+<\/h1>[\s\S]*<li>/i),
        bukaApp('browser', 'Browser'),
        kunjungi(`file://${P('index.html')}`, `Di kolom alamat, ketik \`file://${P('index.html')}\` lalu klik *Buka*.`, 'Awalan file:// berarti browser membaca file langsung dari komputer ini. Belum ada server.', (S, U) => /index\.html$/.test(U.url ?? '') && /<h1>/i.test(U.halaman ?? '')),
        { t: 'Kembali ke *VS Code*, ganti `Warung Bu Sari` dengan nama warung Anda sendiri, lalu *Save*.', info: 'Perubahan belum terlihat di browser sampai halamannya dimuat ulang.', app: 'kode', ke: diFile(P('index.html')), cek: isiFile(P('index.html'), (x) => !!h1(x) && h1(x) !== 'Warung Bu Sari') },
        muatUlang('Buka *Browser*, lalu klik *Muat ulang*.', 'Ubah, simpan, muat ulang. Putaran ini akan Anda ulang ribuan kali.', (S, U) => !!h1(U.halaman) && h1(U.halaman) !== 'Warung Bu Sari'),
      ],
      paham: 'Halaman web hanyalah file teks. HTML memberi tahu browser mana judul, mana daftar, dan seterusnya.',
      asli: ['Unduh VS Code dari code.visualstudio.com. Tombol dan pintasannya sama dengan yang Anda pakai di sini.', 'Di komputer Anda, `siswa` diganti nama pengguna Anda. Cara termudah membuka filenya: klik dua kali di pengelola berkas.'],
    },
    {
      id: 'css-js', tingkat: 'Pemula', judul: 'CSS, JavaScript, dan Live Server', ringkas: 'Memberi tampilan, membuat tombol bereaksi, dan melihat hasilnya langsung',
      siap: (S) => { diFolder(S, PROYEK); file(L(S), PROYEK, { 'index.html': C.HTML_AWAL }); },
      langkah: [
        bukaFile(P('index.html'), 'Buka *VS Code*, lalu klik `index.html` di daftar file.'),
        { t: 'Klik ikon *Extensions* di sisi kiri VS Code, lalu klik *Install* pada *Live Server*.', info: 'Ekstensi menambah kemampuan VS Code. Yang ini memuat ulang browser setiap kali Anda menyimpan.', app: 'kode', ke: ['[data-ekstensi=live]', '[data-sisi=ekstensi]'], cek: (S) => S.ekstensi.includes('live') },
        { t: 'Klik *Go Live* di pojok kanan bawah VS Code. Browser akan terbuka sendiri.', info: 'Alamatnya 127.0.0.1:5500, artinya program nomor 5500 di komputer ini sendiri.', app: 'kode', ke: ['#ks-live'], cek: (S) => !!S.liveServer && pernah(S, /^muat:200:http:\/\/127\.0\.0\.1:5500/) },
        tulisFile(P('index.html'), 'Kembali ke `index.html`. Tambahkan baris ini tepat di atas `</head>`, lalu *Save*.', 'Baris ini menghubungkan halaman dengan file CSS. Filenya kita buat setelah ini.', C.TAUTAN_CSS.trim(), /<link[^>]+style\.css/, C.tambahCss),
        buatFile(P('style.css'), 'Tampilan dipisah dari isi supaya satu file CSS bisa dipakai banyak halaman.'),
        tulisFile(P('style.css'), 'Tulis aturan CSS ini, lalu *Save*.', 'Polanya selalu sama: pilih elemen, lalu sebutkan sifat dan nilainya.', C.CSS, /h1\s*\{[^}]*color/),
        { ...bukaApp('browser', 'Browser'), t: 'Lihat *Browser*. Judulnya sudah berwarna tanpa dimuat ulang.', cek: (S, U) => U.aktif === 'browser' && /style\.css/.test(U.halaman ?? '') },
        tulisFile(P('index.html'), 'Di `index.html`, tambahkan tiga baris ini tepat di atas `</body>`, lalu *Save*.', 'id memberi nama pada elemen, supaya JavaScript bisa menemukannya.', C.TOMBOL.replace(/^ {2}/gm, ''), /<script[^>]+script\.js/, C.tambahTombol),
        buatFile(P('script.js')),
        tulisFile(P('script.js'), 'Tulis kode JavaScript ini, lalu *Save*.', 'addEventListener berarti: kalau tombol diklik, jalankan fungsi ini.', C.JS_AWAL, /addEventListener/),
        { t: 'Di *Browser*, klik tombol *Pesan* beberapa kali.', info: 'Setelah itu klik Muat ulang, dan hitungannya kembali nol. Data di JavaScript hilang bersama halamannya. Itu sebabnya kita perlu database.', app: 'browser', ke: ['#br-halaman'], cek: (S, U) => /Jumlah pesanan: [1-9]/.test(U.teks) },
      ],
      paham: 'HTML untuk isi, CSS untuk tampilan, JavaScript untuk perilaku. Ketiganya file terpisah yang saling menyebut nama.',
      asli: ['Live Server di VS Code asli bernama "Live Server" buatan Ritwick Dey.', 'Kalau CSS atau JavaScript tidak berpengaruh, tekan F12 dan lihat tab Console. Penyebab tersering adalah nama file yang salah ketik.'],
    },
    {
      id: 'terminal', tingkat: 'Pemula', judul: 'Terminal Linux', ringkas: 'Menjelajah, memindahkan, dan mencari file lewat perintah',
      siap: (S) => { S.kerja = { mesin: 'laptop', jalur: PROYEK }; file(L(S), PROYEK, { 'index.html': C.tambahTombol(C.tambahCss(C.HTML_AWAL)), 'style.css': C.CSS, 'script.js': C.JS_AWAL }); },
      langkah: [
        bukaApp('terminal', 'Terminal', 'Terminal melakukan hal yang sama seperti mengklik folder, hanya lewat tulisan. Server di internet biasanya hanya bisa diatur dengan cara ini.'),
        ketik('pwd', 'Ketik `pwd` lalu tekan Enter.', 'Singkatan dari print working directory: "saya sedang di folder mana?"'),
        ketik('ls', 'Ketik `ls` untuk melihat isi folder.'),
        ketik('cat catatan.txt', 'Baca isi file tanpa editor: `cat catatan.txt`.', 'Tekan tombol Tab saat mengetik nama file, dan terminal akan melengkapinya.'),
        ketik('cd warung', 'Masuk ke folder proyek dengan `cd warung`.', 'Perhatikan tulisan sebelum tanda $ ikut berubah. Tanda ~ berarti folder rumah Anda.', (S) => S.tab.some((t) => t.cwd === PROYEK)),
        ketik('mkdir public', 'Buat folder baru dengan `mkdir public`.', 'Folder public akan berisi semua yang boleh dilihat pengunjung. Kode server disimpan di luarnya.', (S) => !!lihat(L(S), P('public'))),
        ketik('mv index.html style.css script.js public/', 'Pindahkan tiga file dengan `mv index.html style.css script.js public/`.', 'Kalau berhasil, mv tidak berkata apa-apa. Di Linux, diam biasanya berarti beres.', (S) => ['index.html', 'style.css', 'script.js'].every((n) => lihat(L(S), P('public/' + n)))),
        ketik('ls public', 'Periksa hasilnya dengan `ls public`.'),
        ketik('grep -rn tombol public', 'Cari sebuah kata di semua file: `grep -rn tombol public`.', 'Hasilnya nama file, nomor baris, lalu isinya. Sangat berguna saat proyek sudah besar.', sudah(/^cmd@laptop:grep .*tombol/)),
        ketik('cp public/index.html cadangan.html', 'Salin satu file: `cp public/index.html cadangan.html`.', null, (S) => !!lihat(L(S), P('cadangan.html'))),
        ketik('rm cadangan.html', 'Lalu hapus salinannya: `rm cadangan.html`.', 'File yang dihapus lewat terminal tidak masuk tempat sampah. Baca dua kali sebelum menekan Enter.', (S) => pernah(S, /^cmd@laptop:rm/) && !lihat(L(S), P('cadangan.html'))),
      ],
      paham: 'Anda sudah memakai perintah yang paling sering dipakai: pwd, ls, cat, cd, mkdir, mv, grep, cp, rm, dan Tab untuk melengkapi.',
      asli: ['Di Ubuntu, buka terminal dengan Ctrl+Alt+T.', 'Di Windows, pasang WSL supaya bisa memakai terminal Ubuntu yang sama.'],
    },
    {
      id: 'server', tingkat: 'Pemula', judul: 'Server dan localhost', ringkas: 'Menjalankan server sendiri, membukanya, dan mengenali errornya',
      siap: (S) => { diFolder(S, PROYEK); S.cwdAwal = null; file(L(S), PROYEK, { 'public/index.html': C.tambahTombol(C.tambahCss(C.HTML_AWAL)), 'public/style.css': C.CSS, 'public/script.js': C.JS_AWAL, 'server.js': C.SERVER_AWAL, 'package.json': paketJson('warung') }); },
      langkah: [
        ketik('cd ~/warung', 'Di *Terminal*, masuk ke folder proyek: `cd ~/warung`.', 'Di sana sudah ada server.js dan package.json.', (S) => S.tab.some((t) => t.cwd === PROYEK)),
        bukaFile(P('server.js'), 'Buka *VS Code* dan klik `server.js`. Baca sebentar, cari angka `3000`.', 'Angka 3000 adalah port, semacam nomor pintu. Satu komputer bisa menjalankan banyak server asalkan nomor pintunya berbeda.'),
        ketik('npm install express', 'Kembali ke *Terminal*. Pasang Express: `npm install express`.', 'Express adalah kode buatan orang lain yang memudahkan membuat server. npm mengunduhnya ke folder node_modules.', (S) => !!Mesin.versiDi(L(S), PROYEK, 'express')),
        ketik('node server.js', 'Jalankan server: `node server.js`.', 'Terminal akan diam dan tidak bisa dipakai mengetik. Itu normal: server sedang menunggu tamu.', () => jalan()),
        kunjungi('http://localhost:3000', 'Buka *Browser*, ketik `http://localhost:3000`, lalu klik *Buka*.', 'localhost berarti "komputer ini sendiri". Halamannya sama seperti tadi, tetapi sekarang dikirim oleh server, bukan dibaca dari file.', sudah(/^muat:200:http:\/\/(localhost|127\.0\.0\.1):3000/)),
        { t: 'Klik *DevTools*, lalu tab *Network*.', info: 'Di sinilah Anda melihat semua yang diminta browser dari server: halaman, CSS, dan JavaScript. Status 200 berarti berhasil.', app: 'browser', ke: ['[data-dt=network]', '#br-alat'], cek: sudah(/^dt:network/) },
        matikan('Sekarang matikan servernya. Di *Terminal*, klik *Hentikan (Ctrl+C)*.', 'Kita sengaja membuat masalah supaya Anda mengenali pesannya nanti.'),
        muatUlang('Di *Browser*, klik *Muat ulang*. Lihat pesan errornya.', 'ERR_CONNECTION_REFUSED hampir selalu berarti: servernya lupa dijalankan, atau nomor port-nya salah.', baru(/^gagal:ERR_CONNECTION_REFUSED/)),
        ketik('node server.js', 'Nyalakan lagi: `node server.js`. Tekan panah atas untuk memunculkan perintah terakhir.', null, () => jalan()),
        muatUlang('Di *Browser*, klik *Muat ulang* sekali lagi.', null, baru(/^muat:200:/)),
      ],
      paham: 'localhost hanya bisa dibuka dari komputer Anda sendiri. Orang lain yang mengetik localhost akan membuka komputer mereka.',
      asli: ['Pasang Node.js versi LTS dari nodejs.org. Versi di apt Ubuntu 24.04 adalah 18, terlalu lama untuk tugas-tugas berikutnya.', 'Setelah mengubah server.js, hentikan dan jalankan ulang servernya. Perubahan HTML cukup dimuat ulang.'],
    },
    {
      id: 'mysql', tingkat: 'Pemula', judul: 'Setting database MySQL', ringkas: 'Memasang MySQL, membuat pengguna, database, dan tabel',
      siap: (S) => diFolder(S, PROYEK),
      langkah: [
        ketik('sudo apt install mysql-server', 'Buka *Terminal*, lalu ketik `sudo apt install mysql-server`.', 'sudo berarti "jalankan sebagai administrator". Memasang program memang butuh izin itu.', (S) => L(S).paket.includes('mysql')),
        ketik('systemctl status mysql', 'Pastikan MySQL hidup: `systemctl status mysql`.', 'Cari tulisan active (running). MySQL berjalan terus di latar belakang.'),
        ketik('sudo mysql', 'Masuk ke MySQL sebagai administrator: `sudo mysql`.', 'Tulisan di depan berubah menjadi mysql>. Mulai sekarang Anda berbicara dengan MySQL, bukan dengan Linux.', (S) => S.tab.some((t) => t.mode === 'mysql')),
        ketik("CREATE USER 'siswa'@'localhost' IDENTIFIED BY 'latihan123';", "Buat pengguna baru: `CREATE USER 'siswa'@'localhost' IDENTIFIED BY 'latihan123';`", 'Jangan lupa titik koma di akhir. Di Ubuntu, pengguna root tidak bisa masuk dengan kata sandi, jadi aplikasi kita perlu pengguna sendiri.', (S) => !!L(S).sql.pengguna.siswa),
        ketik("GRANT ALL PRIVILEGES ON warung.* TO 'siswa'@'localhost';", "Beri izin: `GRANT ALL PRIVILEGES ON warung.* TO 'siswa'@'localhost';`", 'Izinnya hanya untuk database warung. Kalau kata sandinya bocor, database lain tetap aman.', (S) => Object.keys(L(S).sql.pengguna.siswa?.hak ?? {}).length > 0),
        ketik('exit', 'Keluar dari MySQL: `exit`.', null, (S) => S.tab.every((t) => t.mode !== 'mysql')),
        bukaApp('mysql', 'MySQL', 'Aplikasi ini mengerjakan hal yang sama dengan klik. Setiap klik tetap berubah menjadi perintah SQL, dan Anda bisa melihatnya di bagian bawah.'),
        { t: 'Klik *Koneksi baru*. Isi pengguna `siswa` dan kata sandi `latihan123`. Biarkan Host dan Port apa adanya.', info: 'Host 127.0.0.1 sama dengan localhost. 3306 adalah port bawaan MySQL.', app: 'mysql', ke: ['#my-sandi', '#my-baru'], isi: { klik: '#my-baru', form: { '#my-pengguna': 'siswa', '#my-sandi': 'latihan123' } }, cek: (S, U) => U.mysql.terhubung || (U.mysql.pengguna === 'siswa' && U.mysql.sandi === 'latihan123') },
        { t: 'Klik *Tes koneksi*, lalu klik *Hubungkan*.', info: 'Kalau ditolak, cocokkan lagi nama dan kata sandinya dengan yang Anda buat di terminal.', app: 'mysql', ke: ['#my-hubung', '[data-koneksi]'], cek: (S, U) => U.mysql.terhubung },
        { t: 'Klik *Database baru*, ketik `warung`, lalu klik *Buat*.', info: 'Satu aplikasi biasanya memakai satu database.', app: 'mysql', ke: ['#my-db-nama', '#my-db-baru', '[data-koneksi]'], isi: { klik: '#my-db-baru', form: { '#my-db-nama': 'warung' } }, cek: (S) => !!db(S) },
        { t: 'Klik *Tabel baru*. Nama tabelnya `pesanan`. Isi kolom kedua `menu` dengan tipe VARCHAR(100), dan kolom ketiga `jumlah` dengan tipe INT. Centang *Wajib* untuk keduanya, lalu klik *Buat tabel*.', info: 'Kolom id sudah disiapkan. MySQL akan mengisinya otomatis supaya tiap pesanan punya nomor sendiri.', app: 'mysql', ke: ['#my-tabel-buat', '#my-tabel-baru', '[data-basis=warung]', '[data-koneksi]'], isi: { klik: '#my-tabel-baru', tabel: { nama: 'pesanan', kolom: [['menu', 'VARCHAR(100)'], ['jumlah', 'INT']] } }, cek: (S) => { const k = db(S)?.pesanan?.kolom.map((x) => x.nama) ?? []; return k.includes('menu') && k.includes('jumlah'); } },
        { t: 'Klik *Tambah baris*. Isi menu `Nasi goreng` dan jumlah `1`, lalu klik *Simpan baris*.', info: 'Kolom id dikosongkan saja.', app: 'mysql', ke: ['#my-baris-simpan', '#my-baris-baru', '[data-tabel="pesanan"]', '[data-koneksi]'], isi: { klik: '#my-baris-baru', form: { '[data-isian="menu"]': 'Nasi goreng', '[data-isian="jumlah"]': '1' } }, cek: (S) => !!db(S)?.pesanan?.baris.length },
        { t: 'Klik tab *SQL*, ketik `SELECT * FROM pesanan;` lalu klik *Jalankan*.', info: 'Bacanya: ambil semua kolom dari tabel pesanan. Ini perintah yang paling sering dipakai.', app: 'mysql', ke: ['#my-jalankan', '#my-tab-sql', '[data-koneksi]'], isi: { klik: '#my-tab-sql', form: { '#my-sql': 'SELECT * FROM pesanan;' } }, cek: sudah(/^gui:sql:select .*from .*pesanan/i) },
      ],
      paham: 'Urutannya selalu sama: pasang MySQL, buat pengguna, buat database, buat tabel, baru isi datanya.',
      asli: ['Aplikasi klik-kliknya: MySQL Workbench atau DBeaver. Nama tombolnya sedikit berbeda, misalnya "Create Schema" untuk Database baru.', 'sudo akan meminta kata sandi komputer Anda. Ketikannya tidak terlihat sama sekali, dan itu normal.', 'Pakai kata sandi yang kuat di komputer sungguhan. `latihan123` hanya untuk latihan.'],
    },
    {
      id: 'sql', tingkat: 'Pemula', judul: 'Bertanya pada data dengan SQL', ringkas: 'Menyaring, mengurutkan, menggabungkan tabel, dan menjumlahkan',
      siap: (S) => { diFolder(S, PROYEK); tulis(L(S), P('latihan.sql'), C.LATIHAN_SQL); pasangMysql(L(S), 'warung', C.SKEMA); S.koneksi = { ...KONEKSI }; },
      langkah: [
        bukaFile(P('latihan.sql'), 'Di *VS Code*, klik `latihan.sql`. Isinya dua tabel: `menu` dan `penjualan`.', 'Kolom menu_id di tabel penjualan menunjuk ke id di tabel menu. Jadi nama menu cukup ditulis sekali.'),
        { ...ketik('mysql -u siswa -p warung < latihan.sql', 'Di *Terminal*, masukkan file itu ke database: `mysql -u siswa -p warung < latihan.sql`. Saat ditanya kata sandi, ketik `latihan123` lalu Enter.', 'Ketikan kata sandi memang tidak terlihat. Tanda < berarti: bacakan isi file ini ke MySQL.', (S) => !!db(S)?.penjualan), isi: { terminal: (S) => (S.tab[S.tabAktif].mode === 'sandi' ? 'latihan123' : 'mysql -u siswa -p warung < latihan.sql') } },
        { t: 'Buka *MySQL*, klik koneksi *Laptop*, lalu klik tabel `menu`.', app: 'mysql', ke: ['[data-tabel="menu"]', '[data-koneksi]'], cek: sudah(/^gui:lihat:menu/) },
        sqlGui('SELECT nama, harga FROM menu;', 'Klik *SQL*. Ambil dua kolom saja, lalu klik *Jalankan*.', 'Sebutkan kolom yang Anda perlukan. Lebih jelas dibaca dan lebih ringan daripada tanda bintang.', /^gui:sql:select\s+nama\s*,\s*harga\s+from\s+menu/i),
        sqlGui('SELECT nama, harga FROM menu WHERE harga < 10000;', 'Saring yang harganya di bawah sepuluh ribu.', 'WHERE memilih baris. Tanpa WHERE, semua baris ikut.', /^gui:sql:select .*from menu .*where .*harga\s*</i),
        sqlGui("SELECT nama FROM menu WHERE nama LIKE '%goreng%';", 'Cari semua yang mengandung kata goreng.', 'Tanda % berarti "apa saja". Fitur pencarian di banyak situs memakai pola ini.', /^gui:sql:select .*from menu .*like/i),
        sqlGui('SELECT nama, harga FROM menu ORDER BY harga DESC LIMIT 3;', 'Tampilkan tiga menu termahal.', 'DESC berarti dari besar ke kecil.', /^gui:sql:select .*from menu .*order by .*limit 3/i),
        sqlGui('SELECT penjualan.tanggal, menu.nama, penjualan.jumlah\nFROM penjualan\nJOIN menu ON menu.id = penjualan.menu_id;', 'Gabungkan dua tabel dengan JOIN.', 'Tabel penjualan hanya menyimpan nomor menu. JOIN mengambilkan namanya.', /^gui:sql:select .*join/i),
        sqlGui('SELECT menu.nama, SUM(penjualan.jumlah) AS terjual\nFROM penjualan\nJOIN menu ON menu.id = penjualan.menu_id\nGROUP BY menu.nama\nORDER BY terjual DESC;', 'Hitung jumlah terjual per menu.', 'GROUP BY mengumpulkan baris dengan nama yang sama, lalu SUM menjumlahkan isinya.', /^gui:sql:select .*sum\(.*group by/i),
        { t: 'Tantangan: berapa total uang yang masuk? Petunjuk: jumlahkan `menu.harga * penjualan.jumlah`. Kalau mentok, klik *Isikan untuk saya*.', info: 'Kalau benar, hasilnya 810000.', app: 'mysql', ke: ['#my-jalankan', '#my-tab-sql', '[data-koneksi]'], isi: { klik: '#my-tab-sql', form: { '#my-sql': 'SELECT SUM(menu.harga * penjualan.jumlah) AS pemasukan\nFROM penjualan\nJOIN menu ON menu.id = penjualan.menu_id;' } }, cek: sudah(/^gui:sql:select\s+sum\([^)]*\*/i) },
        sqlGui("UPDATE menu SET harga = 6000 WHERE nama = 'Es teh';", 'Naikkan harga es teh.', 'Jangan pernah lupa WHERE di UPDATE dan DELETE. Tanpa itu, semua menu akan berharga 6000.', /^gui:sql:update menu .*where/i),
      ],
      paham: 'SELECT memilih kolom, WHERE memilih baris, JOIN menggabungkan tabel, GROUP BY meringkas. Hampir semua laporan di aplikasi dibuat dari empat hal itu.',
      asli: ['Sebelum menjalankan DELETE atau UPDATE di data sungguhan, jalankan dulu SELECT dengan WHERE yang sama untuk melihat baris mana yang akan kena.'],
    },

    // ==================== MENENGAH ====================
    {
      id: 'hubung', tingkat: 'Menengah', judul: 'Menghubungkan frontend, backend, dan database', ringkas: 'Pesanan dari halaman tersimpan di MySQL',
      siap: (S) => { diFolder(S, PROYEK); const M = L(S); file(M, PROYEK, { 'public/index.html': C.tambahTombol(C.tambahCss(C.HTML_AWAL)), 'public/style.css': C.CSS, 'public/script.js': C.JS_AWAL, 'server.js': C.SERVER_AWAL }); pasang(M, PROYEK, ['express']); pasangMysql(M, 'warung', C.SKEMA); S.koneksi = { ...KONEKSI }; },
      langkah: [
        ketik('npm install mysql2', 'Di *Terminal*, pasang penghubung MySQL: `npm install mysql2`.', 'Node.js tidak bisa berbicara dengan MySQL sendiri. Paket mysql2 yang menerjemahkan.', (S) => !!Mesin.versiDi(L(S), PROYEK, 'mysql2')),
        buatFile(P('.env'), 'File ini menyimpan kata sandi, terpisah dari kode.'),
        tulisFile(P('.env'), 'Isi dengan data koneksi MySQL ini, lalu *Save*.', 'Tanpa spasi di sekitar tanda sama dengan. File .env tidak boleh ikut ke GitHub.', C.ENV, /DB_USER=\w+[\s\S]*DB_NAME=\w+/),
        tulisFile(P('server.js'), 'Buka `server.js` dan ganti isinya dengan versi yang memakai MySQL, lalu *Save*. Kodenya panjang, jadi isikan saja lalu baca pelan-pelan.', 'Cari dua bagian: app.get untuk mengambil pesanan, dan app.post untuk menyimpannya. Keduanya adalah API Anda.', null, /mysql\.createPool[\s\S]*\/api\/pesanan/, () => C.SERVER_DB),
        tulisFile(P('public/index.html'), 'Buka `public/index.html`, ganti dengan versi berformulir, lalu *Save*.', null, null, /id="form"/, () => C.HTML_FORM),
        tulisFile(P('public/script.js'), 'Buka `public/script.js`, ganti dengan versi yang memanggil API, lalu *Save*.', 'Cari kata fetch. Di situlah frontend dan backend bertemu.', null, /fetch\('\/api\/pesanan'/, () => C.JS_FORM),
        ketik(SERVER_JALAN, `Di *Terminal*, jalankan: \`${SERVER_JALAN}\`.`, 'Kalau muncul Access denied, berarti isi .env tidak cocok dengan pengguna MySQL.', () => jalan()),
        kunjungi('http://localhost:3000', 'Buka `http://localhost:3000` di *Browser*. Pesanan Nasi goreng dari database seharusnya sudah tampil.', null, (S, U) => /Nasi goreng/.test(U.teks) && /^http:/.test(U.url ?? '')),
        { t: 'Isi formulir di halaman itu dengan menu apa saja, lalu klik *Pesan*.', info: 'Satu klik ini melewati frontend, API, backend, dan database, lalu kembali lagi.', app: 'browser', ke: ['#br-halaman'], cek: sudah(/^http:browser:POST:.*\/api\/pesanan:201/) },
        { t: 'Buktikan datanya tersimpan: buka *MySQL*, klik koneksi *Laptop*, lalu klik tabel `pesanan`.', info: 'Baris yang Anda pesan lewat halaman sekarang ada di tabel.', app: 'mysql', ke: ['[data-tabel="pesanan"]', '[data-koneksi]'], cek: baru(/^gui:lihat:pesanan/) },
      ],
      paham: 'Inilah aplikasi full-stack yang utuh. Toko online dan media sosial memakai pola yang sama, hanya dengan lebih banyak tabel dan halaman.',
      asli: ['Kode di tugas ini sudah diuji dengan Node.js, Express 5, dan MySQL 8 sungguhan. Anda bisa menyalinnya ke komputer sendiri.'],
    },
    {
      id: 'git', tingkat: 'Menengah', judul: 'Git: riwayat dan cabang', ringkas: 'Menyimpan versi, bekerja di cabang, dan membereskan konflik',
      siap: (S) => { diFolder(S, PROYEK); aplikasi(S); },
      langkah: [
        ketik('git config --global user.name "Siswa"', 'Di *Terminal*, perkenalkan diri: `git config --global user.name "Siswa"`.', 'Git mencatat siapa yang membuat setiap perubahan.', (S) => !!S.identitas.name),
        ketik('git config --global user.email siswa@warung.test', 'Lalu emailnya: `git config --global user.email siswa@warung.test`.', null, (S) => !!S.identitas.email),
        ketik('git init', 'Mulai melacak folder ini: `git init`.', null, (S) => !!Git.cari(S, L(S), PROYEK)),
        buatFile(P('.gitignore'), 'Daftar yang tidak boleh dilacak. File .env berisi kata sandi, dan node_modules bisa dipasang ulang kapan saja.'),
        tulisFile(P('.gitignore'), 'Tulis dua baris ini, lalu *Save*.', null, ABAIKAN, (x) => /^\.env$/m.test(x) && /node_modules/.test(x)),
        ketik('git status', 'Lihat keadaannya: `git status`.', 'Pastikan .env tidak ada di daftar. Kalau kata sandi sudah terlanjur ikut commit, menghapus filenya saja tidak cukup.', baru(/^cmd@laptop:git status/)),
        ketik('git add .', 'Siapkan semua file: `git add .`', null, (S) => Object.keys(Git.cari(S, L(S), PROYEK)?.R.indeks ?? {}).length > 3),
        ketik('git commit -m "Versi pertama warung"', 'Simpan versinya: `git commit -m "Versi pertama warung"`.', 'Commit adalah foto proyek pada satu saat. Anda bisa kembali ke foto mana pun.', sudah(/^git:commit/)),
        ketik('git switch -c promo', 'Buat cabang baru: `git switch -c promo`.', 'Cabang adalah salinan kerja. Apa pun yang terjadi di sini tidak menyentuh main.', (S) => !!Git.cari(S, L(S), PROYEK)?.R.cabang.promo),
        tulisFile(P('public/index.html'), 'Di *VS Code*, buka `public/index.html`. Ubah judulnya, lalu *Save*.', null, '<h1>Warung Bu Sari, diskon 10%</h1>', /<h1>.*diskon/i, (x) => x.replace(/<h1>.*<\/h1>/, '<h1>Warung Bu Sari, diskon 10%</h1>'), { cek: (S) => /diskon/i.test(h1(baca(L(S), P('public/index.html')))) || pernah(S, /^git:commit:.*(promo|diskon)/i) }),
        { t: 'Klik ikon *Source Control*, tulis pesan `Tambah promo`, lalu klik *Commit*.', info: 'Ini cara klik untuk git add dan git commit. Klik nama file untuk melihat baris mana yang berubah.', app: 'kode', ke: ['#ks-git-commit', '[data-sisi=git]'], isi: { klik: '[data-sisi=git]', form: { '#ks-git-pesan': 'Tambah promo' } }, cek: (S) => baru(/^git:commit/)(S) },
        ketik('git switch main', 'Kembali ke cabang utama: `git switch main`. Judul di VS Code ikut kembali seperti semula.', null, baru(/^cmd@laptop:git (switch|checkout) main/)),
        tulisFile(P('public/index.html'), 'Sekarang ubah baris yang sama dengan cara lain, lalu *Save*. Kita sengaja memancing konflik.', 'Ini yang terjadi saat dua orang mengubah baris yang sama.', '<h1>Warung Bu Sari, buka 24 jam</h1>', /<h1>.*24 jam/i, (x) => x.replace(/<h1>.*<\/h1>/, '<h1>Warung Bu Sari, buka 24 jam</h1>')),
        ketik('git commit -am "Ubah jam buka"', 'Commit dari *Terminal*: `git commit -am "Ubah jam buka"`.', 'Huruf a berarti: sertakan semua file yang sudah dilacak dan berubah.', baru(/^git:commit/)),
        ketik('git merge promo', 'Gabungkan cabang promo: `git merge promo`.', 'Git berhenti dan berkata CONFLICT. Ia tidak mau menebak versi mana yang benar.', sudah(/^git:konflik/)),
        { t: 'Di *VS Code*, buka `public/index.html`. Pilih *Accept Both Changes*, rapikan menjadi satu judul, lalu *Save*.', info: 'Yang di atas ======= milik Anda, yang di bawah milik cabang promo. Hasil akhirnya terserah Anda.', kode: '<h1>Warung Bu Sari, buka 24 jam, diskon 10%</h1>', app: 'kode', ke: diFile(P('public/index.html')), isi: { editor: { mesin: 'laptop', jalur: P('public/index.html'), kode: (x) => x.replace(/<<<<<<<[\s\S]*?>>>>>>>[^\n]*\n/, '  <h1>Warung Bu Sari, buka 24 jam, diskon 10%</h1>\n').replace(/( *<h1>.*<\/h1>\n){2}/, '  <h1>Warung Bu Sari, buka 24 jam, diskon 10%</h1>\n') } }, cek: isiFile(P('public/index.html'), (x) => !/<<<<<<<|=======|>>>>>>>/.test(x) && (x.match(/<h1>/g) ?? []).length === 1) },
        ketik('git commit -am "Gabungkan promo"', 'Selesaikan penggabungan: `git commit -am "Gabungkan promo"`.', null, (S) => baru(/^git:commit/)(S) && !Git.cari(S, L(S), PROYEK).R.gabung),
        ketik('git log --oneline --graph', 'Lihat riwayatnya: `git log --oneline --graph`.', 'Garisnya bercabang lalu bertemu lagi. Itulah yang baru saja Anda lakukan.', baru(/^cmd@laptop:git log/)),
      ],
      paham: 'Commit menyimpan versi, cabang memisahkan pekerjaan, merge menyatukannya. Konflik itu biasa, dan selalu bisa dibereskan dengan membaca kedua versi.',
      asli: ['Pasang dengan `sudo apt install git`.', 'Commit kecil dengan pesan yang jelas lebih mudah dibatalkan daripada satu commit besar di akhir hari.'],
    },
    {
      id: 'github', tingkat: 'Menengah', judul: 'GitHub dan pull request', ringkas: 'Mengirim kode, membuka pull request, dan menggabungkannya',
      siap: (S) => { diFolder(S, PROYEK); aplikasi(S); tulis(L(S), P('.gitignore'), ABAIKAN); tulis(L(S), P('README.md'), '# Warung Bu Sari\n\nAplikasi pemesanan dengan Express dan MySQL.\n'); repo(S, PROYEK, 'Versi pertama warung'); },
      langkah: [
        bukaApp('github', 'GitHub', 'Git menyimpan riwayat di komputer Anda. GitHub menyimpan salinannya di internet, supaya aman dan bisa dikerjakan bersama.'),
        klikGh('Klik *New repository*.', ['#gh-baru'], null, (S) => !!gh(S) || !!document.getElementById('gh-nama')),
        klikGh('Ketik nama `warung`, lalu klik *Create repository*.', ['#gh-buat'], 'Private berarti hanya Anda yang bisa melihat.', (S) => !!gh(S), { '#gh-nama': 'warung' }),
        ketik('git remote add origin https://github.com/siswa/warung.git', 'Di *Terminal*, beri tahu Git alamatnya: `git remote add origin https://github.com/siswa/warung.git`.', 'origin hanyalah nama panggilan untuk alamat itu.', (S) => !!Git.cari(S, L(S), PROYEK)?.R.remote.origin),
        ketik('git push -u origin main', 'Kirim: `git push -u origin main`.', null, sudah(/^git:push:main/)),
        klikGh('Buka *GitHub* dan lihat tab *Code*. File Anda sudah di sana, kecuali .env.', ['[data-gh-tab=kode]', '[data-repo]'], null, (S, U) => U.aktif === 'github' && !!gh(S)?.cabang.main),
        ketik('git switch -c jam-buka', 'Buat cabang untuk fitur baru: `git switch -c jam-buka`.', 'Di tim, tidak ada yang mengubah main langsung. Semua lewat cabang.', (S) => !!Git.cari(S, L(S), PROYEK)?.R.cabang['jam-buka']),
        tulisFile(P('public/index.html'), 'Di *VS Code*, buka `public/index.html`. Tambahkan baris ini di bawah judul, lalu *Save*.', null, '<p>Buka setiap hari, 07.00 sampai 21.00.</p>', /<p>Buka/i, (x) => (/<p>Buka/.test(x) ? x : x.replace('</h1>\n', '</h1>\n  <p>Buka setiap hari, 07.00 sampai 21.00.</p>\n'))),
        ketik('git commit -am "Tampilkan jam buka" && git push -u origin jam-buka', 'Commit dan kirim cabangnya: `git commit -am "Tampilkan jam buka" && git push -u origin jam-buka`.', null, sudah(/^git:push:jam-buka/)),
        klikGh('Di *GitHub*, klik *Compare & pull request*.', ['[data-banding="jam-buka"]', '[data-gh-tab=kode]', '[data-repo]'], 'Pull request berarti: "tolong periksa perubahan saya sebelum digabungkan".', (S) => !!document.getElementById('gh-pr-buat') || !!gh(S)?.pr.length),
        klikGh('Periksa perbedaannya di bagian bawah, lalu klik *Create pull request*.', ['#gh-pr-buat'], 'Hijau berarti baris baru, merah berarti baris yang dihapus. Biasakan membaca ulang perubahan sendiri.', sudah(/^gh:pr:jam-buka/)),
        klikGh('Klik *Merge pull request*.', ['#gh-gabung', '[data-pr="jam-buka"]', '[data-gh-tab=pr]', '[data-repo]'], null, sudah(/^gh:gabung:jam-buka/)),
        klikGh('Klik *Delete branch*. Cabangnya sudah tidak diperlukan.', ['#gh-hapus-cabang', '[data-pr="jam-buka"]', '[data-gh-tab=pr]'], null, sudah(/^gh:hapus-cabang/)),
        ketik('git switch main && git pull', 'Ambil hasilnya ke komputer: `git switch main && git pull`.', null, (S) => { const R = Git.cari(S, L(S), PROYEK)?.R; return !!R && R.HEAD.nama === 'main' && R.cabang.main === gh(S)?.cabang.main && pernah(S, /^gh:gabung/); }),
      ],
      paham: 'Cabang, commit, push, pull request, merge, pull. Hampir semua tim di dunia bekerja dengan urutan ini.',
      asli: ['GitHub asli tidak menerima kata sandi akun saat push. Cara termudah: pasang GitHub CLI, lalu jalankan `gh auth login`.', 'GitHub di lab ini tiruan. Tidak ada yang terkirim ke internet.'],
    },
    {
      id: 'api', tingkat: 'Menengah', judul: 'API lengkap dan Klien API', ringkas: 'GET, POST, PATCH, DELETE, dan arti kode statusnya',
      siap: (S) => { diFolder(S, PROYEK); aplikasi(S); },
      langkah: [
        ketik(SERVER_AWASI, `Di *Terminal*, jalankan server dengan pengawas: \`${SERVER_AWASI}\`.`, 'Dengan --watch, server memulai ulang sendiri setiap kali Anda menyimpan kode.', () => jalan()),
        bukaApp('api', 'Klien API', 'Klien API mengirim permintaan tanpa perlu membuat halaman. Yang terkenal adalah Postman dan Insomnia.', 'postman'),
        api('GET', 'http://localhost:3000/api/pesanan', '', 'Pilih metode `GET`, isi alamat `http://localhost:3000/api/pesanan`, lalu klik *Kirim*.', 'GET untuk mengambil. Jawabannya 200 beserta data JSON.', sudah(/^http:klien:GET:.*\/api\/pesanan:200/)),
        api('POST', 'http://localhost:3000/api/pesanan', '{"menu": "Es teh", "jumlah": 2}', 'Ganti menjadi `POST`, isi JSON ini, lalu klik *Kirim*.', 'POST untuk membuat yang baru. Status 201 artinya Created.', sudah(/^http:klien:POST:.*:201/)),
        api('POST', 'http://localhost:3000/api/pesanan', '{"menu": "", "jumlah": 0}', 'Kirim data yang salah. Server harus menolaknya.', 'Status 400 artinya permintaannya keliru. Angka 4xx salah pengirim, angka 5xx salah server.', sudah(/^http:klien:POST:.*:400/)),
        { t: 'Pesanan perlu status. Buka *MySQL*, klik koneksi *Laptop*, klik tabel `pesanan`, lalu jalankan SQL ini.', info: 'Pesanan lama otomatis mendapat nilai bawaannya, yaitu baru.', kode: "ALTER TABLE pesanan ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'baru';", app: 'mysql', ke: [(S) => (pernah(S, /^gui:lihat:pesanan/) ? '#my-jalankan' : '[data-tabel="pesanan"]'), '#my-tab-sql', '[data-koneksi]'], isi: { klik: '#my-tab-sql', form: { '#my-sql': "ALTER TABLE pesanan ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'baru';" } }, cek: (S) => !!db(S).pesanan.kolom.some((k) => k.nama === 'status') },
        tulisFile(P('server.js'), "Di *VS Code*, buka `server.js`. Tambahkan dua alamat baru ini di atas `await db.query('SELECT 1');`, lalu *Save*.", ':id adalah bagian alamat yang berubah-ubah. Nilainya dibaca lewat req.params.id.', C.API_TAMBAHAN, /app\.patch\([\s\S]*app\.delete\(/, C.tambahApi),
        api('PATCH', 'http://localhost:3000/api/pesanan/1', '{"status": "siap"}', 'Di *Klien API*, kirim `PATCH` ke `http://localhost:3000/api/pesanan/1`.', 'PATCH mengubah sebagian data. Angka 1 di ujung adalah id pesanannya.', sudah(/^http:klien:PATCH:.*:200/)),
        api('DELETE', 'http://localhost:3000/api/pesanan/1', '', 'Sekarang `DELETE` ke alamat yang sama.', 'Status 204 artinya berhasil dan tidak ada yang perlu dikirim kembali.', sudah(/^http:klien:DELETE:.*:204/)),
        api('DELETE', 'http://localhost:3000/api/pesanan/1', '', 'Kirim `DELETE` sekali lagi.', 'Kali ini 404, karena pesanannya sudah tidak ada.', sudah(/^http:klien:DELETE:.*:404/)),
      ],
      paham: 'Satu alamat, empat metode: GET membaca, POST membuat, PATCH mengubah, DELETE menghapus. Pola ini disebut REST.',
      asli: ['Dari terminal, hal yang sama bisa dilakukan dengan `curl`.', 'Saat ini siapa pun bisa menghapus pesanan. Di tingkat Mahir, kita menambahkan login.'],
    },
    {
      id: 'debug', tingkat: 'Menengah', judul: 'Mencari dan memperbaiki bug', ringkas: 'Tiga bug di tiga tempat: halaman, alamat API, dan SQL',
      siap: (S) => {
        const d = RUMAH + '/warung-rusak', M = L(S); aplikasi(S); Mesin.hapus(M, PROYEK); diFolder(S, d); pasang(M, d, ['express', 'mysql2']);
        file(M, d, { 'public/index.html': C.HTML_FORM, 'public/style.css': C.CSS, 'public/script.js': C.JS_FORM.replace("getElementById('form')", "getElementById('formulir')").replace("await fetch('/api/pesanan');", "await fetch('/api/pesan');"), 'server.js': C.SERVER_DB.replace('INSERT INTO pesanan (menu, jumlah)', 'INSERT INTO pesanan (menu, jumlh)'), '.env': C.ENV });
      },
      langkah: (() => {
        const d = RUMAH + '/warung-rusak', js = d + '/public/script.js', sv = d + '/server.js';
        return [
          ketik(SERVER_AWASI, `Proyek ini sengaja dirusak. Jalankan: \`${SERVER_AWASI}\`.`, null, () => jalan()),
          kunjungi('http://localhost:3000', 'Buka `http://localhost:3000`. Daftar pesanannya kosong, dan tombol Pesan tidak berfungsi.', null, sudah(/^muat:200:/)),
          { t: 'Klik *DevTools* dan baca tab *Console*.', info: 'Pesan "Cannot read properties of null" berarti sebuah elemen tidak ditemukan, lalu kode tetap mencoba memakainya.', app: 'browser', ke: ['[data-dt=console]', '#br-alat'], cek: sudah(/^dt:console/) },
          bukaFile(js, 'Di *VS Code*, buka `public/script.js`. Bandingkan nama di baris pertama dengan `id` formulir di `public/index.html`.'),
          tulisFile(js, 'Betulkan baris pertama, lalu *Save*.', 'Nama di getElementById harus persis sama dengan id di HTML.', "const form = document.getElementById('form');", /getElementById\('form'\)/, (x) => x.replace("getElementById('formulir')", "getElementById('form')")),
          muatUlang('Di *Browser*, klik *Muat ulang*. Console sekarang menampilkan galat lain.', 'Begini rasanya debugging: satu galat hilang, galat berikutnya terlihat.', baru(/^http:browser:GET:.*:404/)),
          { t: 'Buka tab *Network*, lalu klik baris yang berstatus 404.', info: 'Status 404 berarti alamatnya tidak ada di server. Perhatikan URL yang diminta.', app: 'browser', ke: ['[data-http="404"]', '[data-dt=network]', '#br-alat'], cek: sudah(/^dt:lihat:404/) },
          tulisFile(js, 'Di `public/script.js`, betulkan alamat di fungsi `muat`, lalu *Save*.', 'Cocokkan dengan app.get di server.js.', "const jawaban = await fetch('/api/pesanan');", (x) => !/\/api\/pesan'/.test(x) && /fetch\('\/api\/pesanan'\)/.test(x), (x) => x.replace("fetch('/api/pesan')", "fetch('/api/pesanan')")),
          muatUlang('Klik *Muat ulang*. Nasi goreng sudah tampil.', null, (S, U) => /Nasi goreng/.test(U.teks)),
          { t: 'Isi formulirnya, lalu klik *Pesan*.', info: 'Muncul "Pesanan belum tersimpan". Status 500 berarti masalahnya di server, jadi Console browser tidak akan cukup.', app: 'browser', ke: ['#br-halaman'], cek: sudah(/^http:browser:POST:.*:500/) },
          bukaApp('terminal', 'Terminal', 'Galat server muncul di terminal tempat server berjalan. Cari tulisan Unknown column.'),
          tulisFile(sv, 'Di *VS Code*, buka `server.js`, betulkan nama kolomnya, lalu *Save*.', 'Ctrl+F di editor asli, atau ikon Search di VS Code, membantu menemukan kata jumlh.', "'INSERT INTO pesanan (menu, jumlah) VALUES (?, ?)',", (x) => /\(menu, jumlah\) VALUES/.test(x) && !/jumlh/.test(x), (x) => x.replace('jumlh', 'jumlah')),
          { t: 'Kembali ke *Browser* dan pesan sekali lagi.', app: 'browser', ke: ['#br-halaman'], cek: baru(/^http:browser:POST:.*:201/) },
        ].map((l) => (l.app === 'terminal' && !l.isi ? { ...l, cek: baru(/^app:terminal/) } : l));
      })(),
      paham: 'Cari dulu letaknya, baru perbaiki. Console untuk galat di halaman, Network untuk hubungan ke server, terminal untuk galat di server.',
      asli: ['Baca pesan galat dari baris pertama. Nama file dan nomor barisnya hampir selalu disebutkan.', 'Kalau buntu, salin pesan galatnya ke mesin pencari tanpa nama file Anda.'],
    },
    {
      id: 'docker', tingkat: 'Menengah', judul: 'Docker', ringkas: 'Membungkus aplikasi dan databasenya supaya jalan di komputer mana pun',
      siap: (S) => { diFolder(S, PROYEK); aplikasi(S); },
      langkah: [
        ketik('sudo apt install docker.io docker-compose-v2', 'Di *Terminal*, pasang Docker: `sudo apt install docker.io docker-compose-v2`.', 'Docker membungkus aplikasi beserta semua yang dibutuhkannya. Tidak ada lagi "di komputer saya bisa, kok".', (S) => !!L(S).layanan.docker),
        buatFile(P('Dockerfile'), 'Dockerfile adalah resep untuk membuat bungkusannya.'),
        tulisFile(P('Dockerfile'), 'Tulis resep ini, lalu *Save*.', 'package.json disalin lebih dulu supaya npm ci tidak diulang setiap kali kode berubah. USER node berarti aplikasi tidak berjalan sebagai administrator.', C.DOCKERFILE, /FROM node[\s\S]*CMD/),
        buatFile(P('.dockerignore')),
        tulisFile(P('.dockerignore'), 'Tulis yang tidak boleh ikut terbungkus, lalu *Save*.', 'Image sering dibagikan. Kata sandi di .env tidak boleh ada di dalamnya.', 'node_modules\n.git\n.env\n', (x) => /^\.env$/m.test(x) && /node_modules/.test(x)),
        ketik('sudo docker build -t warung .', 'Buat image: `sudo docker build -t warung .`', 'Titik di akhir berarti "pakai folder ini". Jangan sampai terlewat.', sudah(/^docker:build:warung/)),
        buatFile(P('compose.yaml'), 'Aplikasi kita butuh dua hal: server dan database. Compose menjalankan keduanya sekaligus.'),
        tulisFile(P('compose.yaml'), 'Tulis pengaturan ini, lalu *Save*. Isikan saja, lalu baca pelan-pelan.', 'web menghubungi database lewat nama db, bukan localhost. Setiap kontainer punya localhost sendiri.', C.COMPOSE, /services:[\s\S]*db:[\s\S]*image: mysql/),
        ketik('sudo docker compose up -d', 'Nyalakan semuanya: `sudo docker compose up -d`.', 'Huruf d berarti berjalan di latar belakang.', sudah(/^docker:up/)),
        kunjungi('http://localhost:8080', 'Buka `http://localhost:8080` di *Browser*.', 'Tulisan "8080:3000" di compose.yaml berarti: pintu 8080 di laptop diteruskan ke pintu 3000 di dalam kontainer.', (S, U) => /:8080/.test(U.url ?? '') && /Nasi goreng/.test(U.teks)),
        { t: 'Klik *Tampilkan Aplikasi*, buka *Docker*, lalu klik *Logs* pada kontainer web.', app: 'docker', ke: ['[data-log=web]'], cek: sudah(/^dk:log/) },
        ketik('sudo docker compose down', 'Matikan dan bersihkan: `sudo docker compose down`.', 'Datanya tetap tersimpan di volume bernama data.', sudah(/^docker:down/)),
      ],
      paham: 'Image adalah bungkusan, kontainer adalah bungkusan yang sedang berjalan, dan Compose mengatur beberapa kontainer sekaligus.',
      asli: ['MySQL di kontainer butuh beberapa detik untuk siap. Karena itu web menunggu healthcheck lewat service_healthy.', 'Di Windows dan Mac, pasang Docker Desktop.', 'File skema.sql hanya dijalankan saat volume masih kosong.'],
    },
    {
      id: 'nginx', tingkat: 'Menengah', judul: 'Domain lokal dengan Nginx', ringkas: 'Membuka warung.test tanpa menulis nomor port',
      siap: (S) => { diFolder(S, PROYEK); aplikasi(S); },
      langkah: [
        ketik(SERVER_JALAN, `Jalankan aplikasinya: \`${SERVER_JALAN}\`.`, null, () => jalan()),
        { t: 'Server memakai terminal itu. Klik *+* di Terminal untuk membuka tab baru.', app: 'terminal', ke: ['#term-tambah'], cek: (S) => S.tab.some((t) => t.mode === 'shell') },
        ketik('sudo nano /etc/hosts', 'Buka daftar nama milik komputer ini: `sudo nano /etc/hosts`.', 'Sebelum bertanya ke internet, komputer membaca file ini dulu untuk mencari alamat sebuah nama.', (S, U) => (U.editor?.jalur === '/etc/hosts' && U.editor.sudo) || /warung\.test/.test(baca(L(S), '/etc/hosts'))),
        tulisFile('/etc/hosts', 'Tambahkan baris `127.0.0.1 warung.test` di bagian bawah, lalu *Save*.', 'Akhiran .test memang disediakan untuk latihan dan tidak akan pernah bentrok dengan situs sungguhan.', null, /^\s*127\.0\.0\.1\s.*\bwarung\.test\b/m, (x) => (/warung\.test/.test(x) ? x : x.replace(/\n?$/, '\n127.0.0.1 warung.test\n')), { sudo: true }),
        kunjungi('http://warung.test:3000', 'Buka `http://warung.test:3000` di *Browser*.', 'Nama sudah jalan, tetapi nomor port masih harus ditulis. Browser memakai port 80 kalau tidak disebutkan.', sudah(/^muat:200:http:\/\/warung\.test:3000/)),
        ketik('sudo apt install nginx', 'Di tab Terminal yang kosong, pasang Nginx: `sudo apt install nginx`.', 'Nginx menjaga port 80, lalu meneruskan tamu ke aplikasi Anda di port 3000. Ini disebut reverse proxy.', (S) => L(S).paket.includes('nginx')),
        kunjungi('http://warung.test', 'Buka `http://warung.test` tanpa port. Yang muncul masih halaman bawaan Nginx.', 'Nginx sudah menjawab, hanya belum tahu harus meneruskan ke mana.', sudah(/^muat:\d+:http:\/\/warung\.test\/$/)),
        ketik(`sudo nano ${SITUS}`, `Buat pengaturan situs: \`sudo nano ${SITUS}\`.`, null, (S, U) => U.editor?.jalur === SITUS || !!lihat(L(S), SITUS)),
        tulisFile(SITUS, 'Tulis pengaturan ini, lalu *Save*.', 'server_name adalah nama yang dilayani, dan proxy_pass adalah tujuan terusannya. Setiap baris diakhiri titik koma.', C.nginxUntuk('warung.test'), /server_name\s+.*warung\.test/, null, { sudo: true }),
        ketik(`sudo ln -s ${SITUS} /etc/nginx/sites-enabled/`, `Aktifkan: \`sudo ln -s ${SITUS} /etc/nginx/sites-enabled/\`.`, 'ln -s membuat pintasan. Menghapus pintasannya mematikan situs tanpa menghapus pengaturannya.', (S) => !!lihat(L(S), '/etc/nginx/sites-enabled/warung')),
        ketik('sudo nginx -t', 'Periksa dulu: `sudo nginx -t`.', 'Kebiasaan baik: satu titik koma yang hilang bisa membuat semua situs di server itu tidak bisa dibuka.'),
        ketik('sudo systemctl reload nginx', 'Terapkan: `sudo systemctl reload nginx`.'),
        kunjungi('http://warung.test', 'Buka lagi `http://warung.test`. Sekarang aplikasi Anda yang tampil.', null, (S, U) => /^http:\/\/warung\.test\/$/.test(U.url ?? '') && /id="form"/.test(U.halaman ?? '')),
      ],
      paham: 'Nama diterjemahkan menjadi alamat IP, port memilih programnya, dan Nginx mengatur lalu lintasnya. Domain sungguhan memakai tiga hal yang sama.',
      asli: ['Nano asli berjalan di dalam terminal: Ctrl+O lalu Enter untuk menyimpan, Ctrl+X untuk keluar. Di lab ini, filenya terbuka di VS Code.', 'File hosts hanya berlaku di komputer itu sendiri. Ponsel Anda tidak akan mengenal warung.test.'],
    },
    {
      id: 'domain', tingkat: 'Menengah', judul: 'Domain sungguhan dan HTTPS', ringkas: 'Membuat aplikasi bisa dibuka dari internet',
      siap: (S) => {
        const M = S.mesin.server; aplikasi(S, M); S.koneksi = null; tulis(M, '/etc/hosts', '127.0.0.1 localhost\n'); situs(M, C.nginxUntuk('_')); M.otomatis = { cwd: PROYEK, jalur: PROYEK + '/server.js', env: Mesin.bacaEnv(C.ENV), port: 3000 };
      },
      langkah: [
        bukaApp('domain', 'Domain', 'Ini tiruan toko domain. Tidak ada pembayaran, dan akhiran .example memang khusus untuk contoh.', 'domain'),
        { t: 'Ketik nama yang Anda mau, misalnya `warungku`, lalu klik *Cari*.', app: 'domain', ke: [() => (document.getElementById('dm-cari')?.value ? '#dm-cek' : '#dm-cari')], isi: { form: { '#dm-cari': 'warungku' } }, cek: (S, U) => !!S.domain || !!U.domainDicari },
        { t: 'Klik *Ambil domain ini*.', info: 'Domain sebenarnya disewa per tahun, bukan dibeli selamanya.', app: 'domain', ke: ['#dm-ambil'], cek: (S) => !!S.domain },
        { t: `Tambahkan catatan DNS: tipe \`A\`, nama \`@\`, nilai \`${IP_SERVER}\`, lalu klik *Simpan catatan*.`, info: 'Catatan A menghubungkan nama dengan alamat IP. Tanda @ berarti domain itu sendiri, tanpa awalan. IP tersebut adalah server sewaan Anda di lab ini.', app: 'domain', ke: ['#dm-nilai', '#dm-simpan'], isi: { form: { '#dm-nama': '@', '#dm-nilai': IP_SERVER } }, cek: (S) => !!S.domain && Mesin.tanyaDns(S, S.domain.nama) === IP_SERVER },
        ketik((S) => `dig +short ${dom(S)}`, (S) => `Periksa dari *Terminal*: \`dig +short ${dom(S)}\`.`, 'dig bertanya ke DNS: nama ini alamatnya berapa? Jawabannya harus IP server Anda.', sudah(/^cmd@laptop:dig /)),
        ketik(`ssh siswa@${IP_SERVER}`, `Masuk ke server: \`ssh siswa@${IP_SERVER}\`.`, 'Perhatikan tulisan siswa@laptop berubah menjadi siswa@server. Semua perintah berikutnya dijalankan di sana. Aplikasi warung sudah terpasang di server itu.', (S) => S.tab.some((t) => t.mesin === 'server')),
        { ...ketik(`sudo nano ${SITUS}`, `Buka pengaturan Nginx di server: \`sudo nano ${SITUS}\`.`, null, (S, U) => (U.editor?.mesin === 'server' && U.editor.jalur === SITUS) || baca(S.mesin.server, SITUS).includes(dom(S))), isi: { terminal: `sudo nano ${SITUS}`, mesin: 'server' } },
        tulisFile(SITUS, (S) => `Ganti \`server_name _;\` menjadi \`server_name ${dom(S)};\` lalu *Save*.`, null, null, null, (x, S) => x.replace(/server_name[^;]*;/, `server_name ${dom(S)};`), { mesin: 'server', sudo: true, cek: (S) => new RegExp(`server_name[^;]*\\b${aman(dom(S))}`).test(baca(S.mesin.server, SITUS)) }),
        ketik('sudo nginx -t && sudo systemctl reload nginx', 'Periksa dan terapkan sekaligus: `sudo nginx -t && sudo systemctl reload nginx`.', 'Tanda && berarti perintah kedua hanya jalan kalau yang pertama berhasil.', (S) => (S.mesin.server.nginx ?? []).some((b) => b.nama.includes(S.domain?.nama)), { isi: { terminal: 'sudo nginx -t && sudo systemctl reload nginx', mesin: 'server' } }),
        ketik("sudo ufw allow 'Nginx Full'", "Buka firewall: `sudo ufw allow 'Nginx Full'`.", 'Ini membuka port 80 dan 443 saja. Port 3000 dan 3306 tetap tertutup, sehingga database tidak bisa disentuh dari internet.', (S) => S.firewall.some((f) => /nginx full/i.test(f)), { isi: { terminal: "sudo ufw allow 'Nginx Full'", mesin: 'server' } }),
        kunjungi((S) => `http://${dom(S)}`, (S) => `Buka \`http://${dom(S)}\` di *Browser*. Aplikasi Anda sudah online, tetapi belum aman.`, null, (S) => S.jejak.some((j) => /^muat:200:https?:/.test(j) && j.includes(dom(S)))),
        ketik((S) => `sudo certbot --nginx -d ${dom(S)}`, (S) => `Kembali ke terminal server, pasang HTTPS: \`sudo certbot --nginx -d ${dom(S)}\`.`, "Certbot meminta sertifikat gratis dari Let's Encrypt. Tanpa HTTPS, kata sandi pengunjung bisa dibaca orang di jaringan yang sama.", (S) => (S.mesin.server.nginx ?? []).some((b) => b.listen.some((l) => l.port === 443)), { isi: { terminal: (S) => `sudo certbot --nginx -d ${dom(S)}`, mesin: 'server' } }),
        kunjungi((S) => `https://${dom(S)}`, (S) => `Terakhir, buka \`https://${dom(S)}\`. Perhatikan tanda aman di sebelah alamat.`, null, sudah(/^muat:200:https:/)),
      ],
      paham: 'Domain menunjuk ke IP, IP menuju server, Nginx meneruskan ke aplikasi, dan HTTPS mengamankan jalannya.',
      asli: ['Anda perlu dua hal yang berbayar: domain (sewa tahunan) dan server atau VPS (biasanya sewa bulanan).', 'Perubahan DNS bisa butuh beberapa menit sampai beberapa jam sebelum terasa di semua tempat.', 'Di server baru, izinkan `OpenSSH` di ufw sebelum menyalakannya. Kalau terlewat, Anda terkunci di luar.', 'Kalau halamannya hanya HTML, CSS, dan JavaScript, GitHub Pages lebih mudah dan gratis.'],
    },
  ];

  const TINGKAT = [['Pemula', 'Dasar-dasar: halaman, terminal, server, database.'], ['Menengah', 'Menyatukan semuanya dan bekerja seperti di tim.'], ['Mahir', 'Uji otomatis dan keamanan, dari kode sampai WAF.']];
  const alat = { RUMAH, SITUS, L, C, paketJson, pasang, file, pasangMysql, KONEKSI, diFolder, aplikasi, repo, naikkan, ABAIKAN, host, situs, sudah, sejak, baru, diketik, isiFile, jalan, db, gh, diFile, diTerminal, bukaApp, ketik, kunjungi, buatFile, bukaFile, tulisFile, sqlGui, api, muatUlang, matikan, klikGh, P, SERVER_JALAN, SERVER_AWASI };
  return { TUGAS, TINGKAT, siapkan, alat };
})();
