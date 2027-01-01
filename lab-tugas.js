// Isi semua tugas lab. Ubah teks atau tambah langkah di sini tanpa menyentuh lab.js.
//
// Satu langkah:
//   t      petunjuk. *tebal* untuk nama tombol, `kode` untuk ketikan. Boleh fungsi (S) => teks.
//   info   alasan singkat kenapa langkah ini ada
//   app    aplikasi yang dipakai
//   ke     tombol atau kolom yang disorot, yang paling dalam ditulis lebih dulu
//   isi    bahan tombol "Isikan untuk saya": { terminal } atau { editor } atau { form }
//   kode   contoh kode yang ditampilkan di panel
//   cek    (S, U) => true bila langkah selesai. S = keadaan komputer, U = keadaan tampilan
const Lab = (() => {
  const { PROYEK, IP_SERVER, baca, tulis, folder, lihat, pernah } = Mesin;
  const SITUS = '/etc/nginx/sites-available/warung';

  // ---------- Kode contoh ----------
  const HTML_AWAL = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>Warung</title>
</head>
<body>
  <h1>Warung Bu Sari</h1>
  <ul>
    <li>Nasi goreng</li>
    <li>Es teh</li>
  </ul>
</body>
</html>
`;
  const CSS = `body {
  font-family: sans-serif;
  max-width: 480px;
  margin: 24px auto;
  padding: 0 16px;
}

h1 {
  color: #0d6b68;
}

button {
  background: #d92d20;
  color: white;
  border: 0;
  border-radius: 8px;
  padding: 12px 20px;
}
`;
  const JS_AWAL = `const tombol = document.getElementById('tombol');
const info = document.getElementById('info');
let jumlah = 0;

tombol.addEventListener('click', () => {
  jumlah = jumlah + 1;
  info.textContent = 'Jumlah pesanan: ' + jumlah;
});
`;
  const TAUTAN_CSS = '  <link rel="stylesheet" href="style.css">\n';
  const TOMBOL = '  <button id="tombol">Pesan</button>\n  <p id="info"></p>\n  <script src="script.js"></script>\n';
  const tambahCss = (h) => (/style\.css/.test(h) ? h : h.replace('</head>', TAUTAN_CSS + '</head>'));
  const tambahTombol = (h) => (/script\.js/.test(h) ? h : h.replace('</body>', TOMBOL + '</body>'));

  const SERVER_AWAL = `import express from 'express';

const app = express();
app.use(express.static('public'));

app.listen(3000, (err) => {
  if (err) throw err;
  console.log('Server jalan di http://localhost:3000');
});
`;
  const SERVER_DB = `import express from 'express';
import mysql from 'mysql2/promise';

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true, // aman karena MySQL ada di komputer yang sama
});

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.get('/api/pesanan', async (req, res) => {
  const [baris] = await db.query('SELECT * FROM pesanan ORDER BY id');
  res.json(baris);
});

app.post('/api/pesanan', async (req, res) => {
  const menu = String(req.body.menu ?? '').trim();
  const jumlah = Number(req.body.jumlah);

  if (!menu || !Number.isInteger(jumlah) || jumlah < 1) {
    return res.status(400).json({ pesan: 'Menu dan jumlah wajib diisi.' });
  }

  try {
    const [hasil] = await db.execute(
      'INSERT INTO pesanan (menu, jumlah) VALUES (?, ?)',
      [menu, jumlah]
    );
    res.status(201).json({ id: hasil.insertId, menu, jumlah });
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Pesanan belum tersimpan. Coba lagi.' });
  }
});

await db.query('SELECT 1');
console.log('Terhubung ke database');

app.listen(3000, (err) => {
  if (err) throw err;
  console.log('Server jalan di http://localhost:3000');
});
`;
  const ENV = 'DB_HOST=localhost\nDB_USER=siswa\nDB_PASSWORD=latihan123\nDB_NAME=warung\n';
  const HTML_FORM = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>Warung</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Warung Bu Sari</h1>

  <form id="form">
    <p><label>Menu <input name="menu" required></label></p>
    <p><label>Jumlah <input name="jumlah" type="number" min="1" value="1"></label></p>
    <button>Pesan</button>
  </form>
  <p id="info"></p>

  <h2>Pesanan masuk</h2>
  <ul id="daftar"></ul>

  <script src="script.js"></script>
</body>
</html>
`;
  const JS_FORM = `const form = document.getElementById('form');
const info = document.getElementById('info');
const daftar = document.getElementById('daftar');

function tampilkan(pesanan) {
  const li = document.createElement('li');
  li.textContent = pesanan.jumlah + ' × ' + pesanan.menu;
  daftar.append(li);
}

async function muat() {
  const jawaban = await fetch('/api/pesanan');
  const semua = await jawaban.json();
  semua.forEach(tampilkan);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = {
    menu: form.menu.value,
    jumlah: Number(form.jumlah.value),
  };

  try {
    const jawaban = await fetch('/api/pesanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const hasil = await jawaban.json();
    if (!jawaban.ok) {
      info.textContent = hasil.pesan;
      return;
    }
    info.textContent = 'Pesanan tersimpan.';
    tampilkan(hasil);
    form.reset();
  } catch {
    info.textContent = 'Warung tidak bisa dihubungi. Coba lagi.';
  }
});

muat();
`;
  const nginxUntuk = (nama) => `server {
    listen 80;
    server_name ${nama};

    location / {
        proxy_pass http://localhost:3000;
    }
}
`;
  const PAKET_JSON = '{\n  "name": "warung",\n  "version": "1.0.0",\n  "type": "module",\n  "main": "server.js"\n}\n';

  // ---------- Keadaan awal dan hasil tiap tugas ----------
  const L = (S) => S.mesin.laptop;
  const kalauBelum = (M, j, isi) => { if (!lihat(M, j)) tulis(M, j, isi); };

  function dasar(S) {
    const laptop = L(S), server = S.mesin.server;
    folder(laptop, PROYEK);
    if (!laptop.paket.includes('dig')) laptop.paket.push('dig');
    kalauBelum(laptop, '/home/siswa/catatan.txt', 'Selamat datang di komputer latihan.\nDi sini Anda bebas mencoba. Tidak ada yang bisa rusak.\n');
    kalauBelum(laptop, '/etc/hosts', '127.0.0.1 localhost\n127.0.1.1 laptop\n');
    if (!lihat(server, PROYEK)) {
      for (const [n, isi] of Object.entries({ 'public/index.html': HTML_FORM, 'public/style.css': CSS, 'public/script.js': JS_FORM, 'server.js': SERVER_DB, 'package.json': PAKET_JSON })) tulis(server, `${PROYEK}/${n}`, isi);
      tulis(server, '/etc/hosts', '127.0.0.1 localhost\n');
      Mesin.pasangNginx(server);
      delete server.berkas['/etc/nginx/sites-enabled/default'];
      tulis(server, SITUS, nginxUntuk('_'));
      server.berkas['/etc/nginx/sites-enabled/warung'] = { t: 'l', ke: SITUS };
      Mesin.muatNginx(server);
    }
  }

  // hasil[n] membuat keadaan "tugas n sudah selesai" tanpa menimpa pekerjaan yang sudah ada.
  const hasil = {
    1: (S) => { if (!lihat(L(S), `${PROYEK}/public/index.html`)) kalauBelum(L(S), `${PROYEK}/index.html`, HTML_AWAL); },
    2: (S) => {
      const M = L(S), d = lihat(M, `${PROYEK}/public/index.html`) ? `${PROYEK}/public` : PROYEK;
      tulis(M, `${d}/index.html`, tambahTombol(tambahCss(baca(M, `${d}/index.html`))));
      kalauBelum(M, `${d}/style.css`, CSS); kalauBelum(M, `${d}/script.js`, JS_AWAL);
    },
    3: (S) => {
      const M = L(S);
      folder(M, `${PROYEK}/public`);
      for (const n of ['index.html', 'style.css', 'script.js']) {
        const dari = `${PROYEK}/${n}`;
        if (M.berkas[dari]) { kalauBelum(M, `${PROYEK}/public/${n}`, baca(M, dari)); delete M.berkas[dari]; }
      }
    },
    4: (S) => { kalauBelum(L(S), `${PROYEK}/package.json`, PAKET_JSON); kalauBelum(L(S), `${PROYEK}/server.js`, SERVER_AWAL); folder(L(S), `${PROYEK}/node_modules/express`); },
    5: (S) => {
      const M = L(S), akar = { pengguna: 'root', basis: null };
      if (!M.paket.includes('mysql')) M.paket.push('mysql');
      M.layanan.mysql = true;
      S.mysql.pengguna.siswa ??= { sandi: 'latihan123', hak: [] };
      if (!S.mysql.pengguna.siswa.hak.some((h) => h === '*' || h === 'warung')) S.mysql.pengguna.siswa.hak.push('warung');
      S.koneksi ??= { nama: 'Laptop', host: '127.0.0.1', port: '3306', pengguna: 'siswa', sandi: 'latihan123' };
      if (!S.mysql.basis.warung?.pesanan) {
        for (const q of ['CREATE DATABASE IF NOT EXISTS warung', 'USE warung', 'CREATE TABLE pesanan (id INT AUTO_INCREMENT PRIMARY KEY, menu VARCHAR(100) NOT NULL, jumlah INT NOT NULL)', "INSERT INTO pesanan (menu, jumlah) VALUES ('Nasi goreng', 1)"]) Mesin.sql(S, akar, q);
      }
    },
    6: (S) => {
      const M = L(S);
      folder(M, `${PROYEK}/node_modules/mysql2`);
      kalauBelum(M, `${PROYEK}/.env`, ENV);
      if (!/mysql/.test(baca(M, `${PROYEK}/server.js`))) tulis(M, `${PROYEK}/server.js`, SERVER_DB);
      if (!/id="form"/.test(baca(M, `${PROYEK}/public/index.html`))) { tulis(M, `${PROYEK}/public/index.html`, HTML_FORM); tulis(M, `${PROYEK}/public/script.js`, JS_FORM); }
    },
    7: () => {},
  };

  function siapkan(S, nomor) {
    dasar(S);
    for (let i = 1; i < nomor; i++) hasil[i]?.(S);
    if (nomor === 4) { kalauBelum(L(S), `${PROYEK}/package.json`, PAKET_JSON); kalauBelum(L(S), `${PROYEK}/server.js`, SERVER_AWAL); }
  }

  // ---------- Pembantu pemeriksaan ----------
  const berkas = (nama, pola) => (S) => pola.test(baca(L(S), `${PROYEK}/${nama}`) ?? '');
  const diEditor = (jalur, pola) => (S, U) => (U.editor?.jalur === jalur && pola.test(U.editor.teks)) || pola.test(baca(S.mesin[U.editor?.mesin ?? 'laptop'], jalur) ?? '');
  const sudah = (pola) => (S) => pernah(S, pola);
  const perintah = (p) => sudah(new RegExp('^cmd@\\w+:' + p));
  const setelah = (S, a, b) => { const i = S.jejak.findLastIndex((j) => a.test(j)); return i >= 0 && S.jejak.slice(i).some((j) => b.test(j)); };
  const dom = (S) => S.domain?.nama ?? 'domain-anda.example';

  const bukaApp = (app, nama, info) => ({ t: `Klik ikon *${nama}* di bilah bawah.`, info, app, ke: [], cek: sudah(new RegExp('^app:' + app)) });
  const ketik = (cmd, t, info, cek) => ({ t, info, app: 'terminal', ke: ['#term-in', '[data-mode=shell]', '#term-tambah'], isi: { terminal: cmd }, cek: cek ?? perintah(cmd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
  const kunjungi = (url, t, info, cek) => ({ t, info, app: 'browser', ke: ['#br-alamat'], isi: { form: { '#br-alamat': url } }, cek });
  const buatFile = (nama, info) => ({
    t: `Klik *File baru*, ketik nama \`${nama}\`, lalu klik *Buat*.`, info, app: 'editor', ke: ['#ed-nama', '#ed-baru'],
    isi: { form: { '#ed-nama': nama }, klik: '#ed-baru' }, cek: (S) => !!lihat(L(S), `${PROYEK}/${nama}`),
  });
  const tulisKode = (nama, t, info, kode, pola, ubah) => ({
    t, info, kode, app: 'editor', ke: ['#ed-isi'], isi: { editor: { mesin: 'laptop', jalur: `${PROYEK}/${nama}`, kode: ubah ?? (() => kode) } },
    cek: diEditor(`${PROYEK}/${nama}`, pola),
  });
  const simpan = (nama, pola, info) => ({ t: 'Klik *Simpan*, atau tekan Ctrl+S.', info, app: 'editor', ke: ['#ed-simpan'], cek: berkas(nama, pola) });

  // ---------- Delapan tugas ----------
  const TUGAS = [
    {
      judul: 'HTML dasar', ringkas: 'Membuat halaman pertama dan membukanya di browser',
      langkah: [
        bukaApp('editor', 'Editor', 'Editor adalah tempat menulis kode. Isinya teks biasa, tanpa huruf tebal atau ukuran huruf.'),
        buatFile('index.html', 'Nama index.html punya arti khusus: itu halaman yang dicari pertama kali saat sebuah situs dibuka.'),
        tulisKode('index.html', 'Tulis kode ini di area editor. Mengetik sendiri lebih cepat membuat Anda ingat, tetapi boleh juga diisikan.', 'Tag dibuka <h1> dan ditutup </h1>. Isi di antaranya yang tampil di layar.', HTML_AWAL, /<h1>[\s\S]+<\/h1>[\s\S]*<li>/i),
        simpan('index.html', /<h1>[\s\S]+<\/h1>/i, 'Browser hanya melihat isi yang sudah disimpan.'),
        bukaApp('browser', 'Browser'),
        kunjungi(`file://${PROYEK}/index.html`, `Di kolom alamat, ketik \`file://${PROYEK}/index.html\` lalu klik *Buka*.`, 'Awalan file:// berarti browser membaca file langsung dari komputer ini. Belum ada server.', (S, U) => /index\.html$/.test(U.url ?? '') && /<h1>/i.test(U.halaman ?? '')),
        { t: 'Kembali ke *Editor*, ganti `Warung Bu Sari` dengan nama warung Anda sendiri, lalu *Simpan*.', info: 'Perubahan belum terlihat di browser sampai halamannya dimuat ulang.', app: 'editor', ke: ['#ed-isi'],
          cek: (S) => { const h = (baca(L(S), `${PROYEK}/index.html`) ?? '').match(/<h1>([\s\S]*?)<\/h1>/i)?.[1].trim(); return !!h && h !== 'Warung Bu Sari'; } },
        { t: 'Buka *Browser*, lalu klik *Muat ulang*.', info: 'Ubah, simpan, muat ulang. Putaran ini akan Anda ulang ribuan kali.', app: 'browser', ke: ['#br-muat'],
          cek: (S, U) => { const h = (U.halaman ?? '').match(/<h1>([\s\S]*?)<\/h1>/i)?.[1].trim(); return !!h && h !== 'Warung Bu Sari'; } },
      ],
      paham: 'Halaman web hanyalah file teks. HTML memberi tahu browser mana judul, mana daftar, dan seterusnya.',
      asli: ['Editor yang umum dipakai adalah VS Code. Tombolnya mirip: New File, lalu Ctrl+S.', 'Di komputer Anda, `siswa` diganti nama pengguna Anda. Cara termudah membuka filenya: klik dua kali di pengelola berkas.'],
    },
    {
      judul: 'CSS dan JavaScript', ringkas: 'Memberi tampilan dan membuat tombol bereaksi',
      langkah: [
        { t: 'Buka *Editor*, lalu klik `index.html` di daftar file.', app: 'editor', ke: [`[data-file="${PROYEK}/index.html"]`], cek: (S, U) => U.editor?.jalur === `${PROYEK}/index.html` || pernah(S, /^ed:buka:.*index\.html/) },
        tulisKode('index.html', 'Tambahkan baris ini tepat di atas `</head>`.', 'Baris ini menghubungkan halaman dengan file CSS. Filenya kita buat setelah ini.', TAUTAN_CSS.trim(), /<link[^>]+style\.css/, tambahCss),
        simpan('index.html', /<link[^>]+style\.css/),
        buatFile('style.css', 'Tampilan dipisah dari isi supaya satu file CSS bisa dipakai banyak halaman.'),
        tulisKode('style.css', 'Tulis aturan CSS ini.', 'Polanya selalu sama: pilih elemen, lalu sebutkan sifat dan nilainya.', CSS, /h1\s*\{[^}]*color/),
        simpan('style.css', /h1\s*\{[^}]*color/),
        kunjungi(`file://${PROYEK}/index.html`, `Lihat hasilnya: buka \`file://${PROYEK}/index.html\` di *Browser*, atau klik *Muat ulang*. Judulnya kini berwarna.`, null, (S, U) => /style\.css/.test(U.halaman ?? '')),
        tulisKode('index.html', 'Kembali ke `index.html`. Tambahkan tiga baris ini tepat di atas `</body>`.', 'id memberi nama pada elemen, supaya JavaScript bisa menemukannya.', TOMBOL.replace(/^ {2}/gm, ''), /<script[^>]+script\.js/, tambahTombol),
        simpan('index.html', /<script[^>]+script\.js/),
        buatFile('script.js'),
        tulisKode('script.js', 'Tulis kode JavaScript ini.', 'addEventListener berarti: kalau tombol diklik, jalankan fungsi ini.', JS_AWAL, /addEventListener/),
        simpan('script.js', /addEventListener/),
        { t: 'Buka *Browser*, klik *Muat ulang*, lalu klik tombol *Pesan* di halaman Anda beberapa kali.', info: 'Muat ulang sekali lagi, dan hitungannya kembali nol. Data di JavaScript hilang bersama halamannya. Itu sebabnya kita perlu database.', app: 'browser', ke: ['#br-muat'], cek: sudah(/^klik:tombol/) },
      ],
      paham: 'HTML untuk isi, CSS untuk tampilan, JavaScript untuk perilaku. Ketiganya file terpisah yang saling menyebut nama.',
      asli: ['Kalau CSS atau JavaScript tidak berpengaruh, tekan F12 dan lihat tab Console. Penyebab tersering adalah nama file yang salah ketik.'],
    },
    {
      judul: 'Terminal Linux', ringkas: 'Menjelajah dan merapikan folder lewat perintah',
      langkah: [
        bukaApp('terminal', 'Terminal', 'Terminal melakukan hal yang sama seperti mengklik folder, hanya lewat tulisan. Server di internet biasanya hanya bisa diatur dengan cara ini.'),
        ketik('pwd', 'Ketik `pwd` lalu tekan Enter.', 'Singkatan dari print working directory: "saya sedang di folder mana?"'),
        ketik('ls', 'Ketik `ls` untuk melihat isi folder.', 'Nama yang diakhiri garis miring adalah folder.'),
        ketik('cd warung', 'Masuk ke folder proyek dengan `cd warung`.', 'Perhatikan tulisan sebelum tanda $ ikut berubah. Tanda ~ berarti folder rumah Anda.', (S) => S.tab.some((t) => t.cwd === PROYEK) && pernah(S, /^cmd@laptop:cd/)),
        ketik('mkdir public', 'Buat folder baru dengan `mkdir public`.', 'Folder public akan berisi semua yang boleh dilihat pengunjung. Kode server disimpan di luarnya.', (S) => !!lihat(L(S), `${PROYEK}/public`)),
        ketik('mv index.html style.css script.js public/', 'Pindahkan tiga file tadi dengan `mv index.html style.css script.js public/`.', 'Tekan tombol Tab saat mengetik nama file, dan terminal akan melengkapinya.', (S) => ['index.html', 'style.css', 'script.js'].every((n) => lihat(L(S), `${PROYEK}/public/${n}`))),
        ketik('ls public', 'Periksa hasilnya dengan `ls public`.', 'Kalau berhasil, mv tidak berkata apa-apa. Di Linux, diam biasanya berarti beres.'),
        ketik('cat public/index.html', 'Baca isi file tanpa editor: `cat public/index.html`.'),
      ],
      paham: 'Anda sudah memakai tujuh perintah yang paling sering dipakai: pwd, ls, cd, mkdir, mv, cat, dan Tab untuk melengkapi.',
      asli: ['Di Ubuntu, buka terminal dengan Ctrl+Alt+T.', 'Hati-hati dengan `rm`: file yang dihapus lewat terminal tidak masuk tempat sampah.'],
    },
    {
      judul: 'Server dan localhost', ringkas: 'Menjalankan server sendiri dan membukanya di browser',
      langkah: [
        ketik('cd ~/warung', 'Di *Terminal*, masuk ke folder proyek: `cd ~/warung`.', 'Saya sudah menaruh server.js dan package.json di sana.', (S) => pernah(S, /^cmd@laptop:cd/) && S.tab.some((t) => t.cwd === PROYEK)),
        { t: 'Buka *Editor* dan klik `server.js`. Baca sebentar, cari angka `3000`.', info: 'Angka 3000 adalah port, semacam nomor pintu. Satu komputer bisa menjalankan banyak server asalkan nomor pintunya berbeda.', app: 'editor', ke: [`[data-file="${PROYEK}/server.js"]`], cek: sudah(/^ed:buka:.*server\.js/) },
        ketik('npm install express', 'Kembali ke *Terminal*. Pasang Express: `npm install express`.', 'Express adalah kode buatan orang lain yang memudahkan membuat server. npm mengunduhnya ke folder node_modules.', (S) => !!lihat(L(S), `${PROYEK}/node_modules/express`)),
        ketik('node server.js', 'Jalankan server: `node server.js`.', 'Terminal akan diam dan tidak bisa dipakai mengetik. Itu normal: server sedang menunggu tamu.', (S) => !!S.proses),
        kunjungi('http://localhost:3000', 'Buka *Browser*, ketik `http://localhost:3000`, lalu klik *Buka*.', 'localhost berarti "komputer ini sendiri". Halamannya sama seperti tadi, tetapi sekarang dikirim oleh server, bukan dibaca dari file.', sudah(/^muat:200:http:\/\/(localhost|127\.0\.0\.1):3000/)),
        { t: 'Sekarang matikan servernya. Di *Terminal*, klik *Hentikan (Ctrl+C)*.', info: 'Kita sengaja membuat masalah supaya Anda mengenali pesannya nanti.', app: 'terminal', ke: ['#term-henti', '[data-mode=proses]'], cek: sudah(/^node:henti/) },
        { t: 'Di *Browser*, klik *Muat ulang*. Lihat pesan errornya.', info: 'ERR_CONNECTION_REFUSED hampir selalu berarti: servernya lupa dijalankan, atau nomor port-nya salah.', app: 'browser', ke: ['#br-muat'], cek: (S) => setelah(S, /^node:henti/, /^gagal:ERR_CONNECTION_REFUSED/) },
        ketik('node server.js', 'Nyalakan lagi: `node server.js`. Tekan panah atas untuk memunculkan perintah terakhir.', null, (S) => !!S.proses),
        { t: 'Di *Browser*, klik *Muat ulang* sekali lagi.', app: 'browser', ke: ['#br-muat'], cek: (S) => setelah(S, /^gagal:ERR_CONNECTION_REFUSED/, /^muat:200:/) },
      ],
      paham: 'localhost hanya bisa dibuka dari komputer Anda sendiri. Orang lain yang mengetik localhost akan membuka komputer mereka.',
      asli: ['Pasang Node.js versi LTS dari nodejs.org. Versi di apt Ubuntu 24.04 adalah 18, terlalu lama untuk Tugas 6.', 'Setelah mengubah server.js, hentikan dan jalankan ulang servernya. Perubahan HTML cukup dimuat ulang.'],
    },
    {
      judul: 'Setting database MySQL', ringkas: 'Memasang MySQL, membuat pengguna, database, dan tabel',
      langkah: [
        ketik('sudo apt install mysql-server', 'Buka *Terminal*, lalu ketik `sudo apt install mysql-server`. Kalau servernya masih jalan, klik *+* untuk membuka tab baru.', 'sudo berarti "jalankan sebagai administrator". Memasang program memang butuh izin itu.', (S) => L(S).paket.includes('mysql')),
        ketik('systemctl status mysql', 'Pastikan MySQL hidup: `systemctl status mysql`.', 'Cari tulisan active (running). MySQL berjalan terus di latar belakang, tidak seperti server Node tadi.'),
        ketik('sudo mysql', 'Masuk ke MySQL sebagai administrator: `sudo mysql`.', 'Tulisan di depan berubah menjadi mysql>. Mulai sekarang Anda berbicara dengan MySQL, bukan dengan Linux.', (S) => S.tab.some((t) => t.mode === 'mysql')),
        ketik("CREATE USER 'siswa'@'localhost' IDENTIFIED BY 'latihan123';", "Buat pengguna baru: `CREATE USER 'siswa'@'localhost' IDENTIFIED BY 'latihan123';`", 'Jangan lupa titik koma di akhir. Di Ubuntu, pengguna root tidak bisa masuk dengan kata sandi, jadi aplikasi kita perlu pengguna sendiri.', (S) => !!S.mysql.pengguna.siswa),
        ketik("GRANT ALL PRIVILEGES ON warung.* TO 'siswa'@'localhost';", "Beri izin: `GRANT ALL PRIVILEGES ON warung.* TO 'siswa'@'localhost';`", 'Izinnya hanya untuk database warung. Kalau kata sandinya bocor, database lain tetap aman.', (S) => !!S.mysql.pengguna.siswa?.hak.length),
        ketik('exit', 'Keluar dari MySQL: `exit`.', null, (S) => S.tab.every((t) => t.mode !== 'mysql')),
        bukaApp('mysql', 'MySQL', 'Aplikasi ini mengerjakan hal yang sama dengan klik. Setiap klik tetap berubah menjadi perintah SQL, dan Anda bisa melihatnya di bagian bawah.'),
        { t: 'Klik *Koneksi baru*. Isi pengguna `siswa` dan kata sandi `latihan123`. Biarkan Host dan Port apa adanya.', info: 'Host 127.0.0.1 sama dengan localhost. 3306 adalah port bawaan MySQL.', app: 'mysql', ke: ['#my-sandi', '#my-baru'], isi: { klik: '#my-baru', form: { '#my-pengguna': 'siswa', '#my-sandi': 'latihan123' } }, cek: (S, U) => U.mysql.terhubung || (U.mysql.pengguna === 'siswa' && U.mysql.sandi === 'latihan123') },
        { t: 'Klik *Tes koneksi*, lalu klik *Hubungkan*.', info: 'Kalau ditolak, cocokkan lagi nama dan kata sandinya dengan yang Anda buat di terminal.', app: 'mysql', ke: ['#my-hubung', '[data-koneksi]'], cek: (S, U) => U.mysql.terhubung },
        { t: 'Klik *Database baru*, ketik `warung`, lalu klik *Buat*.', info: 'Satu aplikasi biasanya memakai satu database.', app: 'mysql', ke: ['#my-db-nama', '#my-db-baru', '[data-koneksi]'], isi: { klik: '#my-db-baru', form: { '#my-db-nama': 'warung' } }, cek: (S) => !!S.mysql.basis.warung },
        { t: 'Klik *Tabel baru*. Nama tabelnya `pesanan`. Isi kolom kedua `menu` dengan tipe VARCHAR(100), dan kolom ketiga `jumlah` dengan tipe INT. Centang *Wajib* untuk keduanya, lalu klik *Buat tabel*.', info: 'Kolom id sudah disiapkan. MySQL akan mengisinya otomatis supaya tiap pesanan punya nomor sendiri.', app: 'mysql', ke: ['#my-tabel-buat', '#my-tabel-baru', '[data-koneksi]'], isi: { klik: '#my-tabel-baru', tabel: { nama: 'pesanan', kolom: [['menu', 'VARCHAR(100)'], ['jumlah', 'INT']] } }, cek: (S) => { const k = S.mysql.basis.warung?.pesanan?.kolom.map((x) => x.nama) ?? []; return k.includes('menu') && k.includes('jumlah'); } },
        { t: 'Klik *Tambah baris*. Isi menu `Nasi goreng` dan jumlah `1`, lalu klik *Simpan baris*.', info: 'Kolom id dikosongkan saja.', app: 'mysql', ke: ['#my-baris-simpan', '#my-baris-baru', '[data-tabel="pesanan"]', '[data-koneksi]'], isi: { klik: '#my-baris-baru', form: { '[data-isian="menu"]': 'Nasi goreng', '[data-isian="jumlah"]': '1' } }, cek: (S) => !!S.mysql.basis.warung?.pesanan?.baris.length },
        { t: 'Klik tab *SQL*, ketik `SELECT * FROM pesanan;` lalu klik *Jalankan*.', info: 'Bacanya: ambil semua kolom dari tabel pesanan. Ini perintah yang paling sering dipakai.', app: 'mysql', ke: ['#my-jalankan', '#my-tab-sql', '[data-koneksi]'], isi: { klik: '#my-tab-sql', form: { '#my-sql': 'SELECT * FROM pesanan;' } }, cek: sudah(/^gui:sql:select .*from .*pesanan/i) },
      ],
      paham: 'Urutannya selalu sama: pasang MySQL, buat pengguna, buat database, buat tabel, baru isi datanya.',
      asli: ['Aplikasi klik-kliknya: MySQL Workbench atau DBeaver. Nama tombolnya sedikit berbeda, misalnya "Create Schema" untuk Database baru.', 'sudo akan meminta kata sandi komputer Anda. Ketikannya tidak terlihat sama sekali, dan itu normal.', 'Pakai kata sandi yang kuat di komputer sungguhan. `latihan123` hanya untuk latihan.'],
    },
    {
      judul: 'Menghubungkan frontend, backend, dan database', ringkas: 'Pesanan dari halaman tersimpan di MySQL',
      langkah: [
        { t: 'Kalau server masih berjalan, klik *Hentikan (Ctrl+C)* di *Terminal*.', info: 'Kita akan mengganti kodenya, jadi server perlu dijalankan ulang nanti.', app: 'terminal', ke: ['#term-henti', '[data-mode=proses]'], cek: (S) => !S.proses },
        ketik('cd ~/warung && npm install mysql2', 'Pasang penghubung MySQL: `cd ~/warung && npm install mysql2`.', 'Node.js tidak bisa berbicara dengan MySQL sendiri. Paket mysql2 yang menerjemahkan.', (S) => !!lihat(L(S), `${PROYEK}/node_modules/mysql2`)),
        { ...buatFile('.env', 'File ini menyimpan kata sandi, terpisah dari kode.'), app: 'editor' },
        tulisKode('.env', 'Isi dengan data koneksi yang Anda buat di Tugas 5.', 'Tanpa spasi di sekitar tanda sama dengan. File .env tidak boleh ikut ke GitHub.', ENV, /DB_USER=\w+[\s\S]*DB_NAME=\w+/),
        simpan('.env', /DB_USER=\w+[\s\S]*DB_NAME=\w+/),
        tulisKode('server.js', 'Buka `server.js` dan ganti isinya dengan versi yang memakai MySQL. Kodenya panjang, jadi isikan saja lalu baca pelan-pelan.', 'Cari dua bagian: app.get untuk mengambil pesanan, dan app.post untuk menyimpannya. Keduanya adalah API Anda.', null, /mysql\.createPool[\s\S]*\/api\/pesanan/, () => SERVER_DB),
        simpan('server.js', /mysql\.createPool/),
        tulisKode('public/index.html', 'Buka `public/index.html` dan ganti dengan versi berformulir.', null, null, /id="form"/, () => HTML_FORM),
        simpan('public/index.html', /id="form"/),
        tulisKode('public/script.js', 'Buka `public/script.js` dan ganti dengan versi yang memanggil API.', 'Cari kata fetch. Di situlah frontend dan backend bertemu.', null, /fetch\('\/api\/pesanan'/, () => JS_FORM),
        simpan('public/script.js', /fetch\(/),
        ketik('node --env-file=.env server.js', 'Di *Terminal*, jalankan: `node --env-file=.env server.js`.', 'Kalau muncul Access denied, berarti isi .env tidak cocok dengan pengguna MySQL.', (S) => !!S.proses?.db),
        kunjungi('http://localhost:3000', 'Buka `http://localhost:3000` di *Browser*. Pesanan Nasi goreng dari database seharusnya sudah tampil.', null, (S, U) => /id="form"/.test(U.halaman ?? '') && /^http:/.test(U.url ?? '')),
        { t: 'Isi formulir di halaman itu dengan menu apa saja, lalu klik *Pesan*.', info: 'Satu klik ini melewati frontend, API, backend, dan database, lalu kembali lagi.', app: 'browser', ke: ['#br-halaman'], cek: sudah(/^api:simpan/) },
        { t: 'Buktikan datanya tersimpan: buka *MySQL*, klik tabel `pesanan`, lalu klik *Segarkan*.', info: 'Baris yang Anda pesan lewat halaman sekarang ada di tabel.', app: 'mysql', ke: ['#my-segar', '[data-tabel="pesanan"]', '[data-koneksi]'], cek: (S) => setelah(S, /^api:simpan/, /^gui:lihat:pesanan/) },
      ],
      paham: 'Inilah aplikasi full-stack yang utuh. Toko online dan media sosial memakai pola yang sama, hanya dengan lebih banyak tabel dan halaman.',
      asli: ['Kode di tugas ini sudah diuji dengan Node.js, Express 5, dan MySQL 8 sungguhan. Anda bisa menyalinnya ke komputer sendiri.', 'Buat file `.gitignore` berisi `.env` dan `node_modules` sebelum mengirim proyek ke GitHub.'],
    },
    {
      judul: 'Domain lokal dengan Nginx', ringkas: 'Membuka warung.test tanpa menulis nomor port',
      langkah: [
        ketik('cd ~/warung && node --env-file=.env server.js', 'Pastikan server berjalan. Kalau belum: `cd ~/warung && node --env-file=.env server.js`.', null, (S) => !!S.proses),
        { t: 'Server memakai terminal itu. Klik *+* di Terminal untuk membuka tab baru.', app: 'terminal', ke: ['#term-tambah'], cek: (S) => S.tab.some((t) => t.mode === 'shell') },
        ketik('sudo nano /etc/hosts', 'Buka daftar nama milik komputer ini: `sudo nano /etc/hosts`.', 'Sebelum bertanya ke internet, komputer membaca file ini dulu untuk mencari alamat sebuah nama.', (S, U) => U.editor?.jalur === '/etc/hosts' || !!S.mesin.laptop.berkas['/etc/hosts'].isi.match(/warung\.test/)),
        { t: 'Tambahkan baris `127.0.0.1 warung.test` di bagian bawah, lalu *Simpan*.', info: 'Akhiran .test memang disediakan untuk latihan dan tidak akan pernah bentrok dengan situs sungguhan.', app: 'editor', ke: ['#ed-simpan'], isi: { editor: { mesin: 'laptop', jalur: '/etc/hosts', sudo: true, kode: (x) => (/warung\.test/.test(x) ? x : x.replace(/\n?$/, '\n127.0.0.1 warung.test\n')) } }, cek: (S) => /^\s*127\.0\.0\.1\s.*\bwarung\.test\b/m.test(baca(L(S), '/etc/hosts')) },
        kunjungi('http://warung.test:3000', 'Buka `http://warung.test:3000` di *Browser*.', 'Nama sudah jalan, tetapi nomor port masih harus ditulis. Browser memakai port 80 kalau tidak disebutkan.', sudah(/^muat:200:http:\/\/warung\.test:3000/)),
        ketik('sudo apt install nginx', 'Di tab Terminal yang kosong, pasang Nginx: `sudo apt install nginx`.', 'Nginx menjaga port 80, lalu meneruskan tamu ke aplikasi Anda di port 3000. Ini disebut reverse proxy.', (S) => L(S).paket.includes('nginx')),
        kunjungi('http://warung.test', 'Buka `http://warung.test` tanpa port. Yang muncul masih halaman bawaan Nginx.', 'Nginx sudah menjawab, hanya belum tahu harus meneruskan ke mana.', sudah(/^muat:\d+:http:\/\/warung\.test\/$/)),
        ketik(`sudo nano ${SITUS}`, `Buat pengaturan situs: \`sudo nano ${SITUS}\`.`, null, (S, U) => U.editor?.jalur === SITUS || !!lihat(L(S), SITUS)),
        { t: 'Tulis pengaturan ini, lalu *Simpan*.', info: 'server_name adalah nama yang dilayani, dan proxy_pass adalah tujuan terusannya. Setiap baris diakhiri titik koma.', kode: nginxUntuk('warung.test'), app: 'editor', ke: ['#ed-isi'], isi: { editor: { mesin: 'laptop', jalur: SITUS, sudo: true, kode: () => nginxUntuk('warung.test') } }, cek: (S) => /server_name\s+.*warung\.test/.test(baca(L(S), SITUS) ?? '') },
        ketik(`sudo ln -s ${SITUS} /etc/nginx/sites-enabled/`, `Aktifkan: \`sudo ln -s ${SITUS} /etc/nginx/sites-enabled/\`.`, 'ln -s membuat pintasan. Menghapus pintasannya mematikan situs tanpa menghapus pengaturannya.', (S) => !!lihat(L(S), '/etc/nginx/sites-enabled/warung')),
        ketik('sudo nginx -t', 'Periksa dulu: `sudo nginx -t`.', 'Kebiasaan baik: satu titik koma yang hilang bisa membuat semua situs di server itu tidak bisa dibuka.'),
        ketik('sudo systemctl reload nginx', 'Terapkan: `sudo systemctl reload nginx`.'),
        { ...kunjungi('http://warung.test', 'Buka lagi `http://warung.test`. Sekarang aplikasi Anda yang tampil.', null, (S, U) => /^http:\/\/warung\.test\/$/.test(U.url ?? '') && /id="form"/.test(U.halaman ?? '')), },
      ],
      paham: 'Nama diterjemahkan menjadi alamat IP, port memilih programnya, dan Nginx mengatur lalu lintasnya. Domain sungguhan memakai tiga hal yang sama.',
      asli: ['Nano asli berjalan di dalam terminal: Ctrl+O lalu Enter untuk menyimpan, Ctrl+X untuk keluar.', 'File hosts hanya berlaku di komputer itu sendiri. Ponsel Anda tidak akan mengenal warung.test.'],
    },
    {
      judul: 'Domain sungguhan dan HTTPS', ringkas: 'Membuat aplikasi bisa dibuka dari internet',
      langkah: [
        bukaApp('domain', 'Domain', 'Ini tiruan toko domain. Tidak ada pembayaran, dan akhiran .example memang khusus untuk contoh.'),
        { t: 'Ketik nama yang Anda mau, misalnya `warungku`, lalu klik *Cari*.', app: 'domain', ke: ['#dm-cari', '#dm-cek'], isi: { form: { '#dm-cari': 'warungku' } }, cek: (S, U) => !!S.domain || !!U.domainDicari },
        { t: 'Klik *Ambil domain ini*.', info: 'Domain sebenarnya disewa per tahun, bukan dibeli selamanya.', app: 'domain', ke: ['#dm-ambil'], cek: (S) => !!S.domain },
        { t: `Tambahkan catatan DNS: tipe \`A\`, nama \`@\`, nilai \`${IP_SERVER}\`, lalu klik *Simpan catatan*.`, info: 'Catatan A menghubungkan nama dengan alamat IP. Tanda @ berarti domain itu sendiri, tanpa awalan. IP tersebut adalah server sewaan Anda di lab ini.', app: 'domain', ke: ['#dm-nilai', '#dm-simpan'], isi: { form: { '#dm-nama': '@', '#dm-nilai': IP_SERVER } }, cek: (S) => !!S.domain && Mesin.tanyaDns(S, S.domain.nama) === IP_SERVER },
        { t: (S) => `Periksa dari *Terminal*: \`dig +short ${dom(S)}\`. Kalau server Node masih berjalan di sana, pakai tab baru.`, info: 'dig bertanya ke DNS: nama ini alamatnya berapa? Jawabannya harus IP server Anda.', app: 'terminal', ke: ['#term-in', '[data-mode=shell]', '#term-tambah'], isi: { terminal: (S) => `dig +short ${dom(S)}` }, cek: perintah('dig ') },
        ketik(`ssh siswa@${IP_SERVER}`, `Masuk ke server: \`ssh siswa@${IP_SERVER}\`.`, 'Perhatikan tulisan siswa@laptop berubah menjadi siswa@server. Semua perintah berikutnya dijalankan di sana. Aplikasi warung sudah terpasang di server itu.', (S) => S.tab.some((t) => t.mesin === 'server')),
        { ...ketik(`sudo nano ${SITUS}`, `Buka pengaturan Nginx di server: \`sudo nano ${SITUS}\`.`), cek: (S, U) => (U.editor?.mesin === 'server' && U.editor.jalur === SITUS) || baca(S.mesin.server, SITUS).includes(dom(S)) },
        { t: (S) => `Ganti \`server_name _;\` menjadi \`server_name ${dom(S)};\` lalu *Simpan*.`, app: 'editor', ke: ['#ed-isi'], isi: { editor: { mesin: 'server', jalur: SITUS, sudo: true, kode: (x, S) => x.replace(/server_name[^;]*;/, `server_name ${dom(S)};`) } }, cek: (S) => new RegExp(`server_name[^;]*\\b${dom(S).replaceAll('.', '\\.')}`).test(baca(S.mesin.server, SITUS)) },
        ketik('sudo nginx -t && sudo systemctl reload nginx', 'Periksa dan terapkan sekaligus: `sudo nginx -t && sudo systemctl reload nginx`.', 'Tanda && berarti perintah kedua hanya jalan kalau yang pertama berhasil.', (S) => S.mesin.server.nginx.some((b) => b.nama.includes(S.domain?.nama))),
        ketik("sudo ufw allow 'Nginx Full'", "Buka firewall: `sudo ufw allow 'Nginx Full'`.", 'Ini membuka port 80 dan 443 saja. Port 3000 dan 3306 tetap tertutup, sehingga database tidak bisa disentuh dari internet.', (S) => S.firewall.some((f) => /nginx full/i.test(f))),
        { t: (S) => `Buka \`http://${dom(S)}\` di *Browser*. Aplikasi Anda sudah online, tetapi belum aman.`, app: 'browser', ke: ['#br-alamat'], isi: { form: { '#br-alamat': (S) => `http://${dom(S)}` } }, cek: (S) => S.jejak.some((j) => /^muat:200:https?:/.test(j) && j.includes(dom(S))) },
        { t: (S) => `Kembali ke terminal server, pasang HTTPS: \`sudo certbot --nginx -d ${dom(S)}\`.`, info: 'Certbot meminta sertifikat gratis dari Let\'s Encrypt. Tanpa HTTPS, kata sandi pengunjung bisa dibaca orang di jaringan yang sama.', app: 'terminal', ke: ['#term-in', '[data-mode=shell]', '#term-tambah'], isi: { terminal: (S) => `sudo certbot --nginx -d ${dom(S)}` }, cek: (S) => !!S.https },
        { t: (S) => `Terakhir, buka \`https://${dom(S)}\`. Perhatikan tanda aman di sebelah alamat.`, app: 'browser', ke: ['#br-alamat'], isi: { form: { '#br-alamat': (S) => `https://${dom(S)}` } }, cek: (S) => S.jejak.some((j) => /^muat:200:https:/.test(j)) },
      ],
      paham: 'Domain menunjuk ke IP, IP menuju server, Nginx meneruskan ke aplikasi, dan HTTPS mengamankan jalannya.',
      asli: ['Anda perlu dua hal yang berbayar: domain (sewa tahunan) dan server atau VPS (biasanya sewa bulanan).', 'Perubahan DNS bisa butuh beberapa menit sampai beberapa jam sebelum terasa di semua tempat.', 'Di server baru, izinkan `OpenSSH` di ufw sebelum menyalakannya. Kalau terlewat, Anda terkunci di luar.', 'Kalau halamannya hanya HTML, CSS, dan JavaScript, GitHub Pages lebih mudah dan gratis.'],
    },
  ];

  return { TUGAS, siapkan };
})();
