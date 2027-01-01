// Kode contoh yang dipakai tugas-tugas lab. Semuanya kode sungguhan yang bisa disalin ke komputer sendiri.
// Aplikasi berawalan R_ sengaja dibuat berlubang untuk latihan keamanan. Jangan dipakai sebagai contoh.
const Contoh = (() => {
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

  // ---------- Pemula: SQL ----------
  const LATIHAN_SQL = `-- Data latihan: menu warung dan penjualannya
CREATE TABLE menu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  harga INT NOT NULL,
  jenis VARCHAR(20) NOT NULL
);

CREATE TABLE penjualan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  menu_id INT NOT NULL,
  jumlah INT NOT NULL,
  tanggal DATE NOT NULL,
  FOREIGN KEY (menu_id) REFERENCES menu (id)
);

INSERT INTO menu (nama, harga, jenis) VALUES
  ('Nasi goreng', 15000, 'makanan'),
  ('Mie goreng', 13000, 'makanan'),
  ('Ayam geprek', 17000, 'makanan'),
  ('Pisang goreng', 8000, 'camilan'),
  ('Es teh', 5000, 'minuman'),
  ('Kopi susu', 9000, 'minuman');

INSERT INTO penjualan (menu_id, jumlah, tanggal) VALUES
  (1, 12, '2026-03-02'),
  (5, 20, '2026-03-02'),
  (3, 7, '2026-03-03'),
  (1, 9, '2026-03-03'),
  (6, 11, '2026-03-03'),
  (4, 15, '2026-03-04'),
  (5, 18, '2026-03-04');
`;

  // ---------- Menengah ----------
  const API_TAMBAHAN = `app.patch('/api/pesanan/:id', async (req, res) => {
  const { status } = req.body;
  if (!['baru', 'dimasak', 'siap'].includes(status)) {
    return res.status(400).json({ pesan: 'Status tidak dikenal.' });
  }
  const [hasil] = await db.execute('UPDATE pesanan SET status = ? WHERE id = ?', [status, req.params.id]);
  if (!hasil.affectedRows) return res.status(404).json({ pesan: 'Pesanan tidak ditemukan.' });
  res.json({ id: Number(req.params.id), status });
});

app.delete('/api/pesanan/:id', async (req, res) => {
  const [hasil] = await db.execute('DELETE FROM pesanan WHERE id = ?', [req.params.id]);
  res.sendStatus(hasil.affectedRows ? 204 : 404);
});
`;
  const tambahApi = (s) => (/app\.delete\(/.test(s) ? s : s.replace("await db.query('SELECT 1');", API_TAMBAHAN + "\nawait db.query('SELECT 1');"));
  const DOCKERFILE = `FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "server.js"]
`;
  const COMPOSE = `services:
  web:
    build: .
    ports:
      - "8080:3000"
    environment:
      DB_HOST: db
      DB_USER: siswa
      DB_PASSWORD: \${DB_PASSWORD}
      DB_NAME: warung
    depends_on:
      db:
        condition: service_healthy

  db:
    image: mysql:8.4
    environment:
      MYSQL_RANDOM_ROOT_PASSWORD: "yes"
      MYSQL_DATABASE: warung
      MYSQL_USER: siswa
      MYSQL_PASSWORD: \${DB_PASSWORD}
    volumes:
      - ./skema.sql:/docker-entrypoint-initdb.d/skema.sql
      - data:/var/lib/mysql
    healthcheck:
      test: mysqladmin ping -h 127.0.0.1 -u siswa -p$$MYSQL_PASSWORD
      interval: 5s
      retries: 20

volumes:
  data:
`;
  const SKEMA = `CREATE TABLE IF NOT EXISTS pesanan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  menu VARCHAR(100) NOT NULL,
  jumlah INT NOT NULL
);

INSERT INTO pesanan (menu, jumlah) VALUES ('Nasi goreng', 1);
`;

  // ---------- Mahir: uji otomatis ----------
  const VALIDASI = `export function periksaPesanan(data) {
  const menu = String(data?.menu ?? '').trim();
  const jumlah = Number(data?.jumlah);

  if (!menu) return { galat: 'Menu wajib diisi.' };
  if (!Number.isInteger(jumlah) || jumlah < 1) return { galat: 'Jumlah minimal 1.' };
  return { menu, jumlah };
}
`;
  const VALIDASI_UJI = `import test from 'node:test';
import assert from 'node:assert/strict';
import { periksaPesanan } from './validasi.js';

test('pesanan lengkap diterima', () => {
  assert.deepEqual(periksaPesanan({ menu: ' Es teh ', jumlah: '2' }), { menu: 'Es teh', jumlah: 2 });
});

test('menu kosong ditolak', () => {
  assert.equal(periksaPesanan({ menu: '  ', jumlah: 1 }).galat, 'Menu wajib diisi.');
});

test('jumlah nol ditolak', () => {
  assert.equal(periksaPesanan({ menu: 'Es teh', jumlah: 0 }).galat, 'Jumlah minimal 1.');
});
`;
  const pakaiValidasi = (s) => s
    .replace("import mysql from 'mysql2/promise';\n", "import mysql from 'mysql2/promise';\nimport { periksaPesanan } from './validasi.js';\n")
    .replace(/ {2}const menu = String[\s\S]*?\n {2}}\n/, '  const { galat, menu, jumlah } = periksaPesanan(req.body);\n  if (galat) return res.status(400).json({ pesan: galat });\n');
  const CI = `name: CI
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  uji:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
`;

  // ---------- Mahir: aplikasi yang sengaja rentan ----------
  const R_KEPALA = `import express from 'express';
import mysql from 'mysql2/promise';

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true,
});

const app = express();
app.use(express.json());
app.use(express.static('public'));
`;
  const R_CARI = `
// Mencari menu. Yang tampil = 0 belum boleh dilihat pelanggan.
app.get('/api/menu', async (req, res) => {
  const cari = req.query.cari ?? '';
  const [baris] = await db.query(
    "SELECT id, nama, harga FROM menu WHERE tampil = 1 AND nama LIKE '%" + cari + "%'"
  );
  res.json(baris);
});
`;
  const R_CARI_AMAN = R_CARI.replace(/ {2}const \[baris\][\s\S]*?\n {2}\);\n/, `  const [baris] = await db.execute(
    'SELECT id, nama, harga FROM menu WHERE tampil = 1 AND nama LIKE ?',
    ['%' + cari + '%']
  );
`);
  const R_MASUK = `
// Masuk
app.post('/api/masuk', async (req, res) => {
  const { nama, sandi } = req.body;
  const [baris] = await db.query(
    "SELECT id, nama FROM pengguna WHERE nama = '" + nama + "' AND sandi = '" + sandi + "'"
  );
  if (!baris.length) return res.status(401).json({ pesan: 'Nama atau kata sandi salah.' });
  res.cookie('masuk', baris[0].nama);
  res.json({ nama: baris[0].nama });
});
`;
  const R_MASUK_AMAN = R_MASUK.replace(/ {2}const \[baris\][\s\S]*?\n {2}\);\n/, `  const [baris] = await db.execute(
    'SELECT id, nama FROM pengguna WHERE nama = ? AND sandi = ?',
    [String(nama), String(sandi)]
  );
`);
  const R_ULASAN = `
// Ulasan pelanggan
app.get('/api/ulasan', async (req, res) => {
  const [baris] = await db.query('SELECT id, nama, isi FROM ulasan ORDER BY id');
  res.json(baris);
});

app.post('/api/ulasan', async (req, res) => {
  const { nama, isi } = req.body;
  await db.execute('INSERT INTO ulasan (nama, isi) VALUES (?, ?)', [nama, isi]);
  res.status(201).json({ nama, isi });
});

app.delete('/api/ulasan/:id', async (req, res) => {
  const [hasil] = await db.execute('DELETE FROM ulasan WHERE id = ?', [req.params.id]);
  res.sendStatus(hasil.affectedRows ? 204 : 404);
});
`;
  const R_ULASAN_AMAN = R_ULASAN.replace(`  const { nama, isi } = req.body;
`, `  const polos = { allowedTags: [], allowedAttributes: {} };
  const nama = sanitizeHtml(String(req.body.nama ?? ''), polos).trim();
  const isi = sanitizeHtml(String(req.body.isi ?? ''), polos).trim();
  if (!nama || !isi || nama.length > 50 || isi.length > 300) {
    return res.status(400).json({ pesan: 'Nama atau isi ulasan kosong atau terlalu panjang.' });
  }
`);
  const R_KAKI = `
app.listen(3000, (err) => {
  if (err) throw err;
  console.log('Server jalan di http://localhost:3000');
});
`;
  const R_CSP = `
// Hanya skrip dan gaya dari server ini sendiri yang boleh jalan
app.use((req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
  next();
});
`;
  const tambahCsp = (s) => (/Content-Security-Policy/.test(s) ? s : s.replace('const app = express();\n', 'const app = express();\n' + R_CSP));
  const R_GALAT = `
// Detail galat untuk kita, pesan umum untuk pengunjung
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ pesan: 'Ada gangguan di server.' });
});
`;
  const tambahGalat = (s) => (/app\.use\(\(err/.test(s) ? s : s.replace('\napp.listen(', R_GALAT + '\napp.listen('));
  const R_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>Warung Bu Sari</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <h1>Warung Bu Sari</h1>

  <h2>Cari menu</h2>
  <form id="form-cari">
    <input name="cari" aria-label="Cari menu">
    <button id="tombol-cari">Cari</button>
  </form>
  <ul id="menu"></ul>
  <p id="info-cari"></p>

  <h2>Masuk</h2>
  <form id="form-masuk">
    <p><label>Nama <input name="nama"></label></p>
    <p><label>Kata sandi <input name="sandi" type="password"></label></p>
    <button id="tombol-masuk">Masuk</button>
  </form>
  <p id="info-masuk"></p>

  <h2>Ulasan</h2>
  <ul id="ulasan"></ul>
  <form id="form-ulasan">
    <p><label>Nama <input name="nama"></label></p>
    <p><label>Ulasan <input name="isi"></label></p>
    <button id="tombol-ulasan">Kirim ulasan</button>
  </form>

  <script src="/script.js"></script>
</body>
</html>
`;
  const R_JS = `const el = (id) => document.getElementById(id);

async function kirim(alamat, data) {
  return fetch(alamat, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

async function cari(kata) {
  const jawaban = await fetch('/api/menu?cari=' + encodeURIComponent(kata));
  el('menu').replaceChildren();
  if (!jawaban.ok) {
    el('info-cari').textContent = 'Pencarian gagal (' + jawaban.status + ').';
    return;
  }
  const baris = await jawaban.json();
  el('info-cari').textContent = baris.length + ' menu ditemukan.';
  for (const m of baris) {
    const li = document.createElement('li');
    li.textContent = m.nama + ', Rp' + m.harga;
    el('menu').append(li);
  }
}

function tampilkanUlasan(u) {
  const li = document.createElement('li');
  li.innerHTML = '<b>' + u.nama + '</b>: ' + u.isi;
  el('ulasan').append(li);
}

el('form-cari').addEventListener('submit', (event) => {
  event.preventDefault();
  cari(event.target.cari.value);
});

el('form-masuk').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const jawaban = await kirim('/api/masuk', { nama: form.nama.value, sandi: form.sandi.value });
  const hasil = await jawaban.json().catch(() => ({ pesan: 'Server bermasalah.' }));
  el('info-masuk').textContent = jawaban.ok ? 'Selamat datang, ' + hasil.nama + '.' : hasil.pesan;
});

el('form-ulasan').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const jawaban = await kirim('/api/ulasan', { nama: form.nama.value, isi: form.isi.value });
  if (jawaban.ok) tampilkanUlasan(await jawaban.json());
  form.reset();
});

cari('');
fetch('/api/ulasan').then((jawaban) => jawaban.json()).then((semua) => semua.forEach(tampilkanUlasan));
`;
  const jsAman = (s) => s.replace(/ {2}li\.innerHTML = [^\n]*\n/, "  const nama = document.createElement('b');\n  nama.textContent = u.nama;\n  li.append(nama, ': ' + u.isi);\n");
  const R_SKEMA = `CREATE TABLE menu (id INT AUTO_INCREMENT PRIMARY KEY, nama VARCHAR(100) NOT NULL, harga INT NOT NULL, tampil INT NOT NULL DEFAULT 1);
CREATE TABLE pengguna (id INT AUTO_INCREMENT PRIMARY KEY, nama VARCHAR(50) NOT NULL UNIQUE, sandi VARCHAR(100) NOT NULL);
CREATE TABLE ulasan (id INT AUTO_INCREMENT PRIMARY KEY, nama VARCHAR(50) NOT NULL, isi VARCHAR(500) NOT NULL);
INSERT INTO menu (nama, harga, tampil) VALUES ('Nasi goreng', 15000, 1), ('Es teh', 5000, 1), ('Teh tarik', 8000, 1), ('Menu rahasia Lebaran', 45000, 0);
INSERT INTO pengguna (nama, sandi) VALUES ('admin', 'dapur-rahasia'), ('sari', 'sambal123');
INSERT INTO ulasan (nama, isi) VALUES ('Budi', 'Nasi gorengnya enak.');
`;
  const R_ENV = 'DB_HOST=localhost\nDB_USER=siswa\nDB_PASSWORD=latihan123\nDB_NAME=warung_rentan\n';
  const HASH_SANDI = `import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

const db = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true,
});

const [semua] = await db.query('SELECT id, nama, sandi FROM pengguna');
for (const p of semua) {
  if (p.sandi.startsWith('$2')) continue; // sudah diacak
  const hash = await bcrypt.hash(p.sandi, 12);
  await db.execute('UPDATE pengguna SET sandi = ? WHERE id = ?', [hash, p.id]);
  console.log('Diacak:', p.nama);
}
await db.end();
`;
  const R_IMPOR_LOGIN = `import bcrypt from 'bcryptjs';
import session from 'express-session';
import { rateLimit } from 'express-rate-limit';
`;
  const R_SESI = `
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true, // JavaScript tidak bisa membacanya
    sameSite: 'lax', // tidak ikut terkirim dari situs lain
    secure: process.env.NODE_ENV === 'production', // hanya lewat HTTPS
    maxAge: 60 * 60 * 1000,
  },
}));

const batasMasuk = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { pesan: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' },
});
`;
  const R_MASUK_BCRYPT = `
// Masuk
app.post('/api/masuk', batasMasuk, async (req, res) => {
  const nama = String(req.body.nama ?? '');
  const sandi = String(req.body.sandi ?? '');
  const [baris] = await db.execute('SELECT id, nama, sandi FROM pengguna WHERE nama = ?', [nama]);
  const cocok = baris.length > 0 && (await bcrypt.compare(sandi, baris[0].sandi));
  if (!cocok) return res.status(401).json({ pesan: 'Nama atau kata sandi salah.' });

  req.session.regenerate((err) => { // nomor sesi baru setiap kali masuk
    if (err) return res.status(500).json({ pesan: 'Coba lagi.' });
    req.session.pengguna = baris[0].nama;
    res.json({ nama: baris[0].nama });
  });
});

const wajibMasuk = (req, res, next) => {
  if (!req.session.pengguna) return res.status(401).json({ pesan: 'Masuk dulu.' });
  next();
};

app.get('/api/laporan', wajibMasuk, async (req, res) => {
  const [baris] = await db.query('SELECT COUNT(*) AS ulasan FROM ulasan');
  res.json({ untuk: req.session.pengguna, ulasan: baris[0].ulasan });
});
`;
  const loginAman = (s) => (/express-session/.test(s) ? s : s
    .replace("import mysql from 'mysql2/promise';\n", "import mysql from 'mysql2/promise';\n" + R_IMPOR_LOGIN)
    .replace("app.use(express.static('public'));\n", "app.use(express.static('public'));\n" + R_SESI)
    .replace(/\n\/\/ Masuk\n[\s\S]*?\n}\);\n/, R_MASUK_BCRYPT)
    .replace("app.delete('/api/ulasan/:id', async", "app.delete('/api/ulasan/:id', wajibMasuk, async"));
  const pakaiHelmet = (s) => s
    .replace("import express from 'express';\n", "import express from 'express';\nimport helmet from 'helmet';\n")
    .replace('const app = express();\n', 'const app = express();\napp.use(helmet());\n')
    .replace("res.cookie('masuk', baris[0].nama);", "res.cookie('masuk', baris[0].nama, { httpOnly: true, sameSite: 'lax' });");

  // ---------- Mahir: SSDLC ----------
  const ANCAMAN = `# Ancaman untuk aplikasi warung

Yang dijaga: data pesanan, kunci pembayaran, akun admin.

| Ancaman (STRIDE) | Contoh di warung | Penangkal |
| --- | --- | --- |
| Spoofing | Masuk sebagai admin | bcrypt, batas percobaan |
| Tampering | Mengubah harga lewat SQL | Parameter SQL |
| Repudiation | "Saya tidak memesan itu" | Catatan siapa dan kapan |
| Information disclosure | Kunci pembayaran bocor | .env, gitleaks |
| Denial of service | Ribuan permintaan per detik | Batas permintaan, Nginx |
| Elevation of privilege | Pelanggan membuka laporan | Periksa hak di server |
`;
  const BAYAR_BOCOR = `// Menghubungi penyedia pembayaran
export const PAYMENT_API_KEY = '9fK2xQ7vLm4TzR8wYb3NcJ6hDs1G';

export const kepala = { Authorization: 'Bearer ' + PAYMENT_API_KEY };
`;
  const BAYAR_AMAN = `// Menghubungi penyedia pembayaran
const kunci = process.env.PAYMENT_API_KEY;
if (!kunci) throw new Error('PAYMENT_API_KEY belum diisi di .env');

export const kepala = { Authorization: 'Bearer ' + kunci };
`;
  const LAPORAN_RENTAN = `// Laporan penjualan per menu
export async function laporan(db, menu) {
  const [baris] = await db.query(\`SELECT SUM(jumlah) AS total FROM pesanan WHERE menu = '\${menu}'\`);
  return baris[0].total ?? 0;
}
`;
  const LAPORAN_AMAN = `// Laporan penjualan per menu
export async function laporan(db, menu) {
  const [baris] = await db.execute('SELECT SUM(jumlah) AS total FROM pesanan WHERE menu = ?', [menu]);
  return baris[0].total ?? 0;
}
`;
  const ESLINT = `export default [
  {
    rules: {
      'no-eval': 'error',
      'no-restricted-syntax': ['error',
        { selector: "CallExpression[callee.property.name=/^(query|execute)$/] > TemplateLiteral[expressions.length>0]", message: 'Jangan menyusun SQL dengan \${}. Pakai tanda tanya dan parameter.' },
        { selector: "CallExpression[callee.property.name=/^(query|execute)$/] > BinaryExpression", message: 'Jangan menyambung SQL dengan +.' },
        { selector: "AssignmentExpression[left.property.name='innerHTML']", message: 'Pakai textContent.' },
      ],
    },
  },
];
`;
  const KEAMANAN_YML = `name: Keamanan
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  paket:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npm audit --audit-level=high

  rahasia:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2

  kode:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npx eslint .
`;

  // ---------- Mahir: WAF ----------
  const WAF_INCLUDES = `include /etc/nginx/modsecurity.conf
include /etc/modsecurity/crs/crs-setup.conf
include /etc/modsecurity/crs/REQUEST-900-EXCLUSION-RULES-BEFORE-CRS.conf
include /usr/share/modsecurity-crs/rules/*.conf
include /etc/modsecurity/crs/RESPONSE-999-EXCLUSION-RULES-AFTER-CRS.conf
`;
  const WAF_BARIS = '    modsecurity on;\n    modsecurity_rules_file /etc/nginx/modsecurity_includes.conf;\n';
  const WAF_METODE = `SecAction \\
 "id:900200,\\
  phase:1,\\
  nolog,\\
  pass,\\
  t:none,\\
  setvar:'tx.allowed_methods=GET HEAD POST OPTIONS PUT PATCH DELETE'"
`;

  return {
    HTML_AWAL, CSS, JS_AWAL, TAUTAN_CSS, TOMBOL, tambahCss, tambahTombol, SERVER_AWAL, SERVER_DB, ENV, HTML_FORM, JS_FORM, nginxUntuk, LATIHAN_SQL, API_TAMBAHAN, tambahApi, DOCKERFILE, COMPOSE, SKEMA, VALIDASI, VALIDASI_UJI, pakaiValidasi, CI, R_KEPALA, R_CARI, R_CARI_AMAN, R_MASUK, R_MASUK_AMAN, R_ULASAN, R_ULASAN_AMAN, R_KAKI, R_CSP, tambahCsp, R_GALAT, tambahGalat, R_HTML, R_JS, jsAman, R_SKEMA, R_ENV, HASH_SANDI, R_IMPOR_LOGIN, R_SESI, R_MASUK_BCRYPT, loginAman, pakaiHelmet, ANCAMAN, BAYAR_BOCOR, BAYAR_AMAN, LAPORAN_RENTAN, LAPORAN_AMAN, ESLINT, KEAMANAN_YML, WAF_INCLUDES, WAF_BARIS, WAF_METODE,
  };
})();
