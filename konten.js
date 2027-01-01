// Semua isi pelajaran ada di file ini. Ubah teks di sini tanpa menyentuh app.js.

// ---------- Simulasi ----------
// Tiap langkah: di mana terjadi, posisi pelayan (p) dan koki (k), barang yang dibawa, penjelasan, kode.
// simpan: baris sudah masuk database. tampil: pesanan sudah muncul di layar. error: pesan di layar.

const KLIK = {
  ruang: 'depan', p: 250, bawaP: 'nota', k: 540,
  lokasi: 'Di browser, bagian frontend',
  judul: 'Pelanggan menekan tombol Pesan',
  warung: 'Pelayan mencatat pesanan di meja. Belum ada yang dimasak.',
  teknis: 'HTML membentuk formulirnya, CSS mengatur tampilannya. JavaScript menunggu kejadian "submit", lalu mengumpulkan isian menjadi satu objek.',
  nama: 'Frontend: script.js',
  kode: () => `form.addEventListener('submit', async (event) => {
  event.preventDefault(); // jangan muat ulang halaman

  const data = {
    menu: form.menu.value,
    jumlah: Number(form.jumlah.value),
  };
  // lanjut: kirim data ke server
});`,
};

const KIRIM = {
  ruang: 'depan', p: 318, bawaP: 'nota', k: 480,
  lokasi: 'Di perjalanan, dari frontend ke backend',
  judul: 'Pesanan dikirim lewat API',
  warung: 'Pelayan membawa nota ke loket dapur. Ia tidak masuk ke dapur, cukup menyerahkan nota dengan format yang disepakati.',
  teknis: 'Inilah penghubungnya. fetch() mengirim permintaan HTTP ke sebuah alamat di server. Datanya ditulis sebagai JSON, yaitu teks yang bisa dibaca kedua sisi.',
  nama: 'Frontend: script.js',
  kode: (d) => `const jawaban = await fetch('/api/pesanan', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

// Yang benar-benar dikirim:
// POST /api/pesanan
// ${JSON.stringify(d)}`,
};

const PERIKSA = {
  ruang: 'dapur', p: 318, k: 500, bawaK: 'nota',
  lokasi: 'Di server, bagian backend',
  judul: 'Backend menerima dan memeriksa',
  warung: 'Koki membaca nota sebelum memasak. Nota yang tidak jelas dikembalikan.',
  teknis: 'Express mencocokkan alamat dan metode dengan sebuah fungsi. Fungsi itu memeriksa data lagi, karena siapa pun bisa mengirim permintaan ke server tanpa lewat formulir Anda.',
  nama: 'Backend: server.js',
  kode: () => `app.post('/api/pesanan', async (req, res) => {
  const menu = String(req.body.menu ?? '').trim();
  const jumlah = Number(req.body.jumlah);

  if (!menu || !Number.isInteger(jumlah) || jumlah < 1) {
    return res.status(400).json({
      pesan: 'Menu dan jumlah wajib diisi.',
    });
  }
  // data aman, lanjut simpan
});`,
};

const QUERY = {
  ruang: 'gudang', p: 318, k: 880, bawaK: 'nota',
  lokasi: 'Dari backend ke database',
  judul: 'Backend meminta database menyimpan',
  warung: 'Koki pergi ke gudang membawa nota. Pelanggan tidak pernah masuk ke sini sendiri.',
  teknis: 'Backend berbicara dengan database memakai bahasa SQL. Tanda tanya adalah tempat kosong yang diisi terpisah, supaya isian pelanggan tidak pernah dibaca sebagai perintah SQL.',
  nama: 'Backend: server.js',
  kode: () => `const [hasil] = await db.execute(
  'INSERT INTO pesanan (menu, jumlah) VALUES (?, ?)',
  [menu, jumlah]
);`,
};

const LANGKAH = {
  normal: [
    KLIK, KIRIM, PERIKSA, QUERY,
    {
      ruang: 'gudang', p: 318, k: 930, bawaK: 'buku', simpan: true,
      lokasi: 'Di database',
      judul: 'Database menyimpan satu baris baru',
      warung: 'Pesanan dicatat di buku gudang. Warung tutup pun, catatannya tetap ada.',
      teknis: 'Tabel punya kolom dengan aturan yang jelas. Database memberi nomor id sendiri, lalu memberitahukannya ke backend. Lihat tabel pesanan: barisnya sudah bertambah, padahal layar pelanggan belum berubah.',
      nama: 'Database: struktur tabel',
      kode: () => `CREATE TABLE pesanan (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  menu   VARCHAR(100) NOT NULL,
  jumlah INT NOT NULL CHECK (jumlah > 0)
);`,
    },
    {
      ruang: 'dapur', p: 318, bawaP: 'piring', k: 480, simpan: true,
      lokasi: 'Dari backend kembali ke frontend',
      judul: 'Backend mengirim jawaban',
      warung: 'Koki menyerahkan pesanan lewat loket yang sama. Pelayan membawanya ke depan.',
      teknis: 'Setiap jawaban punya kode status. 201 berarti "berhasil dibuat". Angka 4xx berarti permintaannya salah, 5xx berarti servernya yang bermasalah.',
      nama: 'Backend: server.js',
      kode: (d, id) => `res.status(201).json({ id: hasil.insertId, menu, jumlah });

// Yang benar-benar dikirim:
// HTTP/1.1 201 Created
// ${JSON.stringify({ id, ...d })}`,
    },
    {
      ruang: 'depan', p: 262, k: 540, hidangan: true, simpan: true, tampil: true,
      lokasi: 'Kembali di browser, bagian frontend',
      judul: 'Layar pelanggan diperbarui',
      warung: 'Pesanan sampai di meja. Pelanggan tidak tahu, dan tidak perlu tahu, apa yang terjadi di belakang.',
      teknis: 'JavaScript membaca jawaban lalu menambahkan satu baris ke halaman tanpa memuat ulang. Satu putaran selesai. Hampir semua fitur web mengulang pola ini.',
      nama: 'Frontend: script.js',
      kode: () => `const hasil = await jawaban.json();

const li = document.createElement('li');
li.textContent = \`\${hasil.jumlah} × \${hasil.menu}\`;
daftar.append(li);`,
    },
  ],

  kosong: [
    { ...KLIK, teknis: 'Formulirnya lupa memeriksa isian, jadi isian yang kosong ikut terkumpul. Perhatikan siapa yang menangkap kesalahan ini.' },
    KIRIM,
    {
      ...PERIKSA, bawaK: 'gagal', rusak: true,
      judul: 'Backend menolak pesanan',
      warung: 'Notanya tidak lengkap. Koki tidak mau menebak, jadi nota dikembalikan.',
      teknis: 'Pemeriksaan gagal, jadi fungsi berhenti di return. Database tidak pernah disentuh, dan tabelnya tetap bersih.',
    },
    {
      ruang: 'depan', p: 262, bawaP: 'gagal', k: 540, rusak: true,
      error: 'Menu dan jumlah wajib diisi.',
      lokasi: 'Kembali di browser, status 400',
      judul: 'Pelanggan diberi tahu cara memperbaiki',
      warung: 'Pelayan kembali ke meja dan bertanya lagi: "Pesan apa, berapa?"',
      teknis: 'Status 400 berarti permintaannya yang salah. Tambahkan required di HTML supaya kesalahan ketahuan lebih cepat, tetapi pemeriksaan di backend tetap wajib.',
      nama: 'Frontend: script.js',
      kode: () => `const hasil = await jawaban.json();

if (!jawaban.ok) {          // status 400 atau 500
  tampilkanError(hasil.pesan);
  return;
}`,
    },
  ],

  mati: [
    KLIK,
    {
      ...KIRIM, rusak: true, bawaP: 'gagal',
      judul: 'Tidak ada yang menjawab di loket',
      warung: 'Loket dapur tutup. Nota tidak sampai ke siapa pun.',
      teknis: 'Servernya tidak berjalan, jadi tidak ada kode status sama sekali. Di tab Network browser, permintaan ini gagal dengan ERR_CONNECTION_REFUSED.',
    },
    {
      ruang: 'depan', p: 262, bawaP: 'gagal', k: 540, rusak: true,
      error: 'Warung tidak bisa dihubungi. Coba lagi sebentar lagi.',
      lokasi: 'Di browser, bagian frontend',
      judul: 'Frontend harus siap tanpa jawaban',
      warung: 'Pelayan memberi tahu pelanggan, bukan diam saja.',
      teknis: 'fetch() melempar error kalau server tidak terjangkau. Tanpa try/catch, tombolnya terlihat tidak berfungsi dan pelanggan bingung. Saat belajar, penyebab tersering adalah lupa menjalankan server.',
      nama: 'Frontend: script.js',
      kode: () => `try {
  const jawaban = await fetch('/api/pesanan', pilihan);
  // ...
} catch {
  tampilkanError(
    'Warung tidak bisa dihubungi. Coba lagi sebentar lagi.'
  );
}`,
    },
  ],

  db: [
    KLIK, KIRIM, PERIKSA,
    {
      ...QUERY, k: 930, bawaK: 'gagal', rusak: true,
      judul: 'Database menolak atau tidak menjawab',
      warung: 'Gudang terkunci. Notanya benar, tetapi koki tidak bisa mencatat.',
      teknis: 'Contohnya tabel belum dibuat, kata sandi database salah, atau penyimpanan penuh. Backend menangkap error ini supaya servernya tidak ikut berhenti.',
      kode: () => `try {
  const [hasil] = await db.execute(perintah, [menu, jumlah]);
  res.status(201).json({ id: hasil.insertId, menu, jumlah });
} catch (err) {
  console.error(err); // detail hanya untuk Anda, di log server
  res.status(500).json({
    pesan: 'Pesanan belum tersimpan. Coba lagi.',
  });
}`,
    },
    {
      ruang: 'depan', p: 262, bawaP: 'gagal', k: 540, rusak: true,
      error: 'Pesanan belum tersimpan. Coba lagi.',
      lokasi: 'Kembali di browser, status 500',
      judul: 'Pesan umum di layar, detail di log',
      warung: 'Pelanggan cukup tahu pesanannya belum masuk. Urusan kunci gudang diselesaikan di belakang.',
      teknis: 'Status 500 berarti salahnya di server, bukan di pelanggan. Cari penyebabnya di log server. Jangan tampilkan detail error database ke layar, karena bisa membantu orang yang berniat jahat.',
      nama: 'Urutan mencari penyebab',
      kode: () => `1. Tab Console  -> apakah JavaScript-nya error?
2. Tab Network  -> status berapa?
     tidak ada status -> server mati atau alamat salah
     4xx              -> data atau alamat yang dikirim salah
     5xx              -> buka log server
3. Log server   -> baca baris error paling atas`,
    },
  ],
};

// ---------- Gambaran besar ----------
const BAGIAN = [
  { nama: 'Frontend', warung: 'Ruang depan', tugas: 'Menampilkan halaman dan menerima klik serta isian.', tempat: 'Di browser pengguna', alat: 'HTML, CSS, JavaScript. Nanti React.' },
  { nama: 'API', warung: 'Loket dapur', tugas: 'Menyepakati alamat dan format data, supaya dua sisi bisa saling bicara.', tempat: 'Di antara keduanya', alat: 'HTTP, JSON, fetch' },
  { nama: 'Backend', warung: 'Dapur', tugas: 'Memeriksa data, menjalankan aturan, dan menjaga rahasia.', tempat: 'Di server', alat: 'Node.js dan Express' },
  { nama: 'Database', warung: 'Gudang', tugas: 'Menyimpan data supaya tetap ada setelah halaman ditutup.', tempat: 'Di server, tidak dibuka untuk umum', alat: 'SQL dengan MySQL' },
];

// ---------- Peta belajar ----------
// id dipakai untuk menyimpan centang. Jangan diubah setelah dipakai.
// lab: id tugas di lab.html yang melatih tahap ini.
const TAHAP = [
  {
    id: 'siap', lab: ['terminal'], judul: 'Persiapan', ringkas: 'Kenali alat kerja dan cara web bekerja',
    topik: ['Memasang VS Code dan browser modern', 'Membuat folder proyek dan membuka file .html di browser', 'Membuka DevTools dengan F12: tab Elements, Console, Network', 'Perintah terminal dasar: cd, ls, mkdir', 'Apa yang terjadi saat Anda membuka sebuah alamat web'],
    proyek: 'Buka situs favorit Anda, lalu lihat tab Network saat halaman dimuat. Temukan satu file HTML, satu CSS, dan satu gambar.',
    siap: 'Anda bisa menjelaskan beda browser dan server dengan kalimat sendiri.',
    sumber: [['MDN: cara web bekerja', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works']],
  },
  {
    id: 'html', lab: ['html', 'semantik', 'kotak', 'tataletak', 'ponsel', 'desain', 'tantangan-tampilan'], judul: 'HTML dan CSS', ringkas: 'Frontend: susunan dan tampilan halaman',
    topik: ['Elemen dasar: judul, paragraf, daftar, tautan, gambar', 'Formulir: form, label, input, button', 'Elemen bermakna: header, nav, main, footer', 'Selector, warna, huruf, dan box model', 'Tata letak dengan Flexbox dan Grid', 'Tampilan yang rapi di ponsel dengan media query'],
    proyek: 'Buat halaman menu warung: nama, daftar menu dengan harga, dan formulir pesanan. Tombolnya belum perlu berfungsi.',
    siap: 'Anda bisa meniru susunan halaman sederhana tanpa menyalin kodenya.',
    sumber: [['MDN: belajar web dari awal', 'https://developer.mozilla.org/en-US/docs/Learn_web_development'], ['web.dev: Learn CSS', 'https://web.dev/learn/css'], ['Flexbox Froggy, belajar Flexbox lewat permainan', 'https://flexboxfroggy.com/']],
  },
  {
    id: 'js', lab: ['css-js', 'data', 'dom', 'simpan', 'ambil', 'tantangan-js'], judul: 'JavaScript', ringkas: 'Frontend: membuat halaman bereaksi',
    topik: ['Variabel, tipe data, dan kondisi if', 'Fungsi, array, dan objek', 'Perulangan, map, dan filter', 'Mengubah halaman lewat DOM', 'Menangani klik dan submit', 'async, await, dan fetch'],
    proyek: 'Hidupkan formulir pesanan: setiap submit menambah baris ke daftar dan menghitung total. Muat ulang halaman, lalu perhatikan datanya hilang. Itulah alasan kita butuh backend dan database.',
    siap: 'Anda bisa membuat daftar belanja dengan tombol tambah dan hapus tanpa tutorial.',
    sumber: [['JavaScript.info bahasa Indonesia', 'https://id.javascript.info/'], ['MDN: memakai fetch', 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch']],
  },
  {
    id: 'git', lab: ['git', 'github'], judul: 'Git dan GitHub', ringkas: 'Menyimpan riwayat kerja dan berani mencoba',
    topik: ['git init, add, commit', 'Menulis pesan commit yang jelas', 'Mengirim ke GitHub dengan push', 'Membuat branch untuk mencoba ide', 'File .gitignore, dan apa yang tidak boleh ikut terkirim'],
    proyek: 'Simpan proyek warung ke GitHub, lalu terbitkan halaman menunya dengan GitHub Pages.',
    siap: 'Anda bisa kembali ke versi kemarin tanpa panik.',
    sumber: [['Buku Pro Git bahasa Indonesia', 'https://git-scm.com/book/id/v2'], ['Dokumentasi GitHub Pages', 'https://docs.github.com/en/pages']],
  },
  {
    id: 'back', lab: ['server', 'api'], judul: 'Backend dengan Node.js', ringkas: 'Backend: server pertama Anda',
    topik: ['Menjalankan JavaScript di luar browser dengan Node.js', 'npm dan package.json', 'Membuat server dan route dengan Express', 'Metode HTTP: GET, POST, PUT, DELETE', 'Membaca body JSON dan memeriksa isinya', 'Memilih kode status: 200, 201, 400, 404, 500'],
    proyek: 'Buat API dengan GET /api/menu dan POST /api/pesanan. Simpan dulu di array, lalu uji tanpa frontend memakai curl atau ekstensi REST Client.',
    siap: 'Anda bisa menambah satu route baru dan mengujinya tanpa melihat contoh.',
    sumber: [['Node.js: Learn', 'https://nodejs.org/en/learn'], ['Express: Hello World', 'https://expressjs.com/en/starter/hello-world.html']],
  },
  {
    id: 'db', lab: ['mysql', 'sql'], judul: 'Database dan SQL', ringkas: 'Database: data yang tidak hilang',
    topik: ['Tabel, baris, kolom, dan primary key', 'SELECT, INSERT, UPDATE, DELETE', 'WHERE, ORDER BY, dan LIMIT', 'Menghubungkan dua tabel dengan foreign key dan JOIN', 'Aturan kolom: NOT NULL, UNIQUE, CHECK', 'Query berparameter untuk mencegah SQL injection'],
    proyek: 'Ganti array di server dengan tabel menu dan pesanan di MySQL. Matikan server, nyalakan lagi, dan pastikan pesanannya masih ada.',
    siap: 'Anda bisa menjawab "menu apa yang paling laku?" dengan satu query.',
    sumber: [['SQLBolt, latihan SQL di browser', 'https://sqlbolt.com/'], ['Tutorial resmi MySQL', 'https://dev.mysql.com/doc/refman/8.4/en/tutorial.html']],
  },
  {
    id: 'hubung', lab: ['hubung', 'debug'], judul: 'Menghubungkan semuanya', ringkas: 'Frontend, backend, dan database jadi satu aplikasi',
    topik: ['Memanggil API sendiri dari halaman dengan fetch', 'Menampilkan keadaan memuat, kosong, dan gagal', 'Memahami CORS dan cara menghindarinya dengan satu alamat', 'Menyimpan pengaturan di environment variable', 'Melacak error dari Console ke Network ke log server'],
    proyek: 'Sambungkan formulir ke POST /api/pesanan dan daftar ke GET /api/pesanan. Buka di dua tab, pesan di satu tab, lalu muat ulang tab lainnya.',
    siap: 'Anda bisa menggambar perjalanan satu pesanan seperti simulasi di atas, tanpa melihatnya.',
    sumber: [['MDN: CORS', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS']],
  },
  {
    id: 'aman', lab: ['login', 'sqli', 'xss'], judul: 'Login dan keamanan', ringkas: 'Membedakan pelanggan dan pemilik warung',
    topik: ['Beda autentikasi (siapa Anda) dan otorisasi (boleh apa)', 'Menyimpan kata sandi sebagai hash, bukan teks asli', 'Session dan cookie HttpOnly', 'Memeriksa hak akses di backend, bukan hanya menyembunyikan tombol', 'Mencegah XSS: tampilkan isian sebagai teks', 'Menjaga rahasia di luar kode dan di luar GitHub'],
    proyek: 'Tambahkan login pemilik. Hanya pemilik yang boleh mengubah menu dan menandai pesanan selesai. Coba langgar aturan itu sendiri lewat curl.',
    siap: 'Permintaan tanpa login ditolak server walaupun dikirim langsung ke API.',
    sumber: [['OWASP: menyimpan kata sandi', 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html'], ['OWASP Top 10', 'https://owasp.org/www-project-top-ten/']],
  },
  {
    id: 'rilis', lab: ['docker', 'nginx', 'domain'], judul: 'Menerbitkan ke internet', ringkas: 'Dari laptop Anda ke ponsel orang lain',
    topik: ['Beda hosting halaman statis dan hosting server', 'Memasang server dan database di layanan hosting', 'Mengisi environment variable di hosting', 'Domain dan HTTPS', 'Membaca log saat aplikasi sudah online', 'Membuat cadangan database'],
    proyek: 'Terbitkan aplikasi warung, lalu minta satu teman memesan dari ponselnya. Kalau hosting Anda hanya menyediakan PostgreSQL, konsep dan sebagian besar perintah SQL-nya sama.',
    siap: 'Orang lain bisa memakai aplikasi Anda saat laptop Anda mati.',
    sumber: [['Render: memasang aplikasi Express', 'https://render.com/docs/deploy-node-express-app']],
  },
  {
    id: 'naik', lab: ['komponen', 'state', 'typescript', 'tantangan-react', 'akses', 'portofolio', 'tantangan-akhir', 'uji', 'ssdlc', 'dast', 'waf'], judul: 'Naik tingkat', ringkas: 'Alat yang dipakai tim, setelah dasarnya kuat',
    topik: ['TypeScript: menangkap kesalahan sebelum dijalankan', 'React: menyusun tampilan dari komponen', 'Pengujian otomatis untuk API dan halaman', 'GitHub Actions: uji dan terbitkan otomatis', 'Docker: lingkungan yang sama di semua komputer'],
    proyek: 'Tulis ulang satu halaman warung dengan React dan TypeScript, lalu tambahkan satu tes untuk POST /api/pesanan.',
    siap: 'Anda bisa menjelaskan masalah apa yang diselesaikan tiap alat, bukan hanya cara memakainya.',
    sumber: [['React: Learn', 'https://react.dev/learn'], ['Dokumentasi TypeScript', 'https://www.typescriptlang.org/docs/']],
  },
];

// ---------- Editor ----------
const KODE_AWAL = `<!DOCTYPE html>
<html lang="id">
<head>
  <style>
    body { font-family: sans-serif; padding: 20px; }
    h1   { color: #d92d20; }
  </style>
</head>
<body>
  <h1>Warung Bu Sari</h1>
  <p>Buka setiap hari, jam 7 sampai 21.</p>

  <ul>
    <li>Nasi goreng</li>
    <li>Es teh</li>
  </ul>
</body>
</html>`;

// Judul tugas di lab, sama dengan `judul` di lab-tugas.js dan lab-mahir.js
const TUGAS_LAB = {
  html: 'HTML dasar',
  'css-js': 'CSS, JavaScript, dan Live Server',
  terminal: 'Terminal Linux',
  server: 'Server dan localhost',
  mysql: 'Setting database MySQL',
  sql: 'Bertanya pada data dengan SQL',
  hubung: 'Menghubungkan frontend, backend, dan database',
  git: 'Git: riwayat dan cabang',
  github: 'GitHub dan pull request',
  api: 'API lengkap dan Klien API',
  debug: 'Mencari dan memperbaiki bug',
  docker: 'Docker',
  nginx: 'Domain lokal dengan Nginx',
  domain: 'Domain sungguhan dan HTTPS',
  uji: 'Uji otomatis dan CI',
  sqli: 'SQL injection',
  xss: 'XSS, sanitasi, dan CSP',
  login: 'Login yang aman',
  ssdlc: 'SSDLC: keamanan di setiap tahap',
  dast: 'Memindai aplikasi yang berjalan',
  waf: 'Memasang WAF',
  semantik: 'HTML bermakna dan formulir',
  kotak: 'Box model, warna, dan huruf',
  tataletak: 'Flexbox dan Grid',
  ponsel: 'Tampilan ponsel',
  desain: 'Meniru desain',
  'tantangan-tampilan': 'Tantangan: halaman katering',
  data: 'Array dan objek',
  dom: 'DOM dan event',
  simpan: 'Formulir dan localStorage',
  ambil: 'Mengambil data dari API',
  'tantangan-js': 'Tantangan: belanja dapur',
  komponen: 'Vite dan komponen React',
  state: 'State, props, dan efek',
  typescript: 'TypeScript',
  'tantangan-react': 'Tantangan: kasir',
  akses: 'Aksesibilitas dan kecepatan',
  portofolio: 'Uji halaman dan portofolio',
  'tantangan-akhir': 'Tantangan akhir: reservasi meja'
};
