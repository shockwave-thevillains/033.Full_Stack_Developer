// Kode contoh jalur Frontend: gambar, halaman, skrip, komponen React, dan jawaban tantangan.
// Setiap versi adalah isi file lengkap, sehingga tombol "Isikan untuk saya" selalu menghasilkan halaman yang jalan.
const ContohDepan = (() => {
  const halaman = (judul, isi, { kepala = '', css = true, js = '', viewport = true } = {}) => `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
${viewport ? '  <meta name="viewport" content="width=device-width, initial-scale=1">\n' : ''}  <title>${judul}</title>
${css ? '  <link rel="stylesheet" href="style.css">\n' : ''}${js ? `  <script src="${js}" defer></script>\n` : ''}${kepala}</head>
<body>
${isi}
</body>
</html>
`;
  const svg = (isi) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">${isi}</svg>\n`;
  const PIRING = '<ellipse cx="80" cy="84" rx="66" ry="22" fill="#d7e6e4"/><ellipse cx="80" cy="80" rx="58" ry="17" fill="#fff"/>';
  const GAMBAR = {
    'gambar/nasi-goreng.svg': svg(`${PIRING}<path d="M36 78q8-38 44-38t44 38q-44 16-88 0z" fill="#d98a3a"/><ellipse cx="82" cy="48" rx="22" ry="11" fill="#fff"/><circle cx="84" cy="46" r="7" fill="#f5b92b"/><path d="M118 74l16-22 8 20z" fill="#f2d9a2"/>`),
    'gambar/mie-ayam.svg': svg('<path d="M26 56h108q-4 48-54 48T26 56z" fill="#0d6b68"/><ellipse cx="80" cy="56" rx="54" ry="15" fill="#f3d27a"/><path d="M40 56q10-12 20 0t20 0 20 0 20 0" fill="none" stroke="#c98a1e" stroke-width="4"/><circle cx="66" cy="50" r="7" fill="#8a4b2a"/><circle cx="90" cy="48" r="8" fill="#8a4b2a"/><path d="M104 44l26-34" stroke="#7a3b1d" stroke-width="5"/>'),
    'gambar/es-teh.svg': svg('<path d="M52 20h56l-8 88H60z" fill="#e4f1f6"/><path d="M55 44h50l-6 60H61z" fill="#b4602a"/><path d="M64 50h14v14H64zM84 58h14v14H84z" fill="#e6b08a"/><path d="M92 10l-8 72" stroke="#b42318" stroke-width="5"/>'),
    'gambar/pisang-goreng.svg': svg(`${PIRING}<path d="M38 72q34-34 80-20-20 34-80 20z" fill="#d98a3a"/><path d="M46 84q34-22 74-10-24 24-74 10z" fill="#c4742a"/>`),
  };
  const MENU4 = [['nasi-goreng', 'Nasi goreng', 'Telur, acar, dan kerupuk.', 'Rp18.000'], ['mie-ayam', 'Mie ayam', 'Ayam kecap dan sawi.', 'Rp15.000'], ['es-teh', 'Es teh', 'Manis atau tawar.', 'Rp4.000'], ['pisang-goreng', 'Pisang goreng', 'Tiga potong, digoreng saat dipesan.', 'Rp8.000']];

  // ---------- 1. HTML bermakna ----------
  const H_DIV = halaman('Halaman baru', '  <div class="judul">Warung Bu Sari</div>\n  <div>Menu hari ini</div>\n  <div>Nasi goreng Rp18.000</div>\n  <div>Es teh Rp4.000</div>\n  <div>Jalan Melati 7</div>');
  const KERANGKA = (menu, pesan) => `  <header>
    <h1>Warung Bu Sari</h1>
    <nav aria-label="Utama">
      <a href="#menu">Menu</a>
      <a href="#pesan">Pesan</a>
    </nav>
  </header>

  <main>
    <section id="menu">
      <h2>Menu hari ini</h2>
${menu}    </section>

    <section id="pesan">
      <h2>Pesan</h2>
${pesan}    </section>
  </main>

  <footer>
    <p>Jalan Melati 7, buka 07.00 sampai 21.00</p>
  </footer>`;
  const KARTU = ([g, n, k, h]) => `        <li class="kartu">
          <img src="gambar/${g}.svg" alt="${n}" width="160" height="120">
          <h3>${n}</h3>
          <p>${k}</p>
          <p class="harga">${h}</p>
        </li>
`;
  const DAFTAR = `      <ul class="daftar">\n${MENU4.map(KARTU).join('')}      </ul>\n`;
  const FORMULIR = `      <form>
        <p>
          <label for="nama">Nama</label>
          <input id="nama" name="nama" autocomplete="name" required>
        </p>
        <p>
          <label for="hp">Nomor HP</label>
          <input id="hp" name="hp" type="tel" autocomplete="tel" required>
        </p>
        <p>
          <label for="ambil">Cara ambil</label>
          <select id="ambil" name="ambil">
            <option>Makan di tempat</option>
            <option>Dibungkus</option>
          </select>
        </p>
        <button>Kirim pesanan</button>
      </form>
`;
  const JUDUL = 'Menu Warung Bu Sari', H1 = halaman(JUDUL, KERANGKA('', '')), H2 = halaman(JUDUL, KERANGKA(DAFTAR, '')), H3 = halaman(JUDUL, KERANGKA(DAFTAR, FORMULIR));

  // ---------- 2. Box model, warna, huruf ----------
  const S_DASAR = `:root {
  --utama: #0d6b68;
  --aksen: #b42318;
  --garis: #c9dedb;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-size: 16px;
  line-height: 1.5;
  color: #16302f;
}

header,
main,
footer {
  max-width: 960px;
  margin: 0 auto;
  padding: 16px;
}
`;
  const S_KARTU = `
.daftar {
  list-style: none;
  margin: 0;
  padding: 0;
}

.kartu {
  padding: 16px;
  margin-bottom: 12px;
  border: 1px solid var(--garis);
  border-radius: 8px;
}
`;
  const S_FORM = `
input,
select,
button {
  font: inherit;
  padding: 10px;
  border: 1px solid #6d8a88;
  border-radius: 6px;
}

input,
select {
  display: block;
  width: 100%;
}

button {
  background: var(--utama);
  border-color: var(--utama);
  color: white;
}
`;
  const S_KOTAK = `* {
  box-sizing: border-box;
}

`;
  const S_HURUF = `
h1 {
  font-size: 32px;
  line-height: 1.2;
  margin: 0;
}

h2 {
  font-size: 24px;
  color: var(--utama);
}

h3 {
  font-size: 18px;
  margin: 8px 0 4px;
}

.kartu p {
  margin: 0;
}

.kartu .harga {
  font-size: 18px;
  font-weight: 700;
  color: var(--aksen);
}
`;
  const CSS2 = [S_DASAR, S_DASAR + S_KARTU, S_DASAR + S_KARTU + S_FORM, S_KOTAK + S_DASAR + S_KARTU + S_FORM, S_KOTAK + S_DASAR + S_KARTU + S_FORM + S_HURUF];

  // ---------- 3. Flexbox dan Grid ----------
  const S_FLEX = `
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

nav {
  display: flex;
  gap: 16px;
}
`;
  const S_GRID = `
.daftar {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr;
  gap: 16px;
}
`;
  const S_TUMPUK = `
.kartu {
  display: flex;
  flex-direction: column;
  margin-bottom: 0;
}

.kartu img {
  width: 100%;
  height: auto;
}

.kartu .harga {
  margin-top: auto;
}
`;
  const S_LENTUR = S_GRID.replace('1fr 1fr 1fr 1fr', 'repeat(auto-fit, minmax(200px, 1fr))');
  const C3 = CSS2[4], CSS3 = [C3 + S_FLEX, C3 + S_FLEX + S_GRID, C3 + S_FLEX + S_GRID + S_TUMPUK, C3 + S_FLEX + S_LENTUR + S_TUMPUK];

  // ---------- 4. Tampilan ponsel ----------
  const H4_TANPA = H3.replace('  <meta name="viewport" content="width=device-width, initial-scale=1">\n', '');
  const S4_LEBAR = C3.replace('  max-width: 960px;', '  width: 960px;') + S_FLEX + S_GRID.replace('1fr 1fr 1fr 1fr', '1fr 1fr 1fr') + S_TUMPUK;
  const S4_PONSEL = C3 + S_FLEX.replace('  display: flex;\n  justify-content', '  display: flex;\n  flex-wrap: wrap;\n  gap: 8px 24px;\n  justify-content') + S_GRID.replace('1fr 1fr 1fr 1fr', '1fr') + S_TUMPUK;
  const S_MEDIA = `
@media (min-width: 600px) {
  .daftar {
    grid-template-columns: 1fr 1fr;
  }
}

@media (min-width: 900px) {
  .daftar {
    grid-template-columns: 1fr 1fr 1fr;
  }
}
`;
  const S_SENTUH = `
input,
select,
button,
nav a {
  min-height: 44px;
}

nav a {
  display: inline-flex;
  align-items: center;
}
`;

  // ---------- 5. Meniru desain ----------
  const PROMO_ISI = `  <main class="kartu">
    <p class="label">Promo Jumat</p>
    <h1>Nasi goreng gratis es teh</h1>
    <p class="isi">Berlaku untuk makan di tempat, pukul 11.00 sampai 14.00.</p>
    <p class="harga">Rp18.000</p>
    <a class="tombol" href="#pesan">Pesan sekarang</a>
  </main>`;
  const PROMO_HURUF = `body {
  margin: 0;
  background: #fff4d6;
  font-family: Georgia, serif;
}

.label {
  font-size: 14px;
  line-height: 20px;
  color: #ffffff;
}

h1 {
  font-size: 28px;
  line-height: 34px;
  color: #3b1f14;
}

.isi {
  font-size: 16px;
  line-height: 24px;
  color: #5b4636;
}

.harga {
  font-size: 24px;
  line-height: 32px;
  font-weight: 700;
  color: #0d6b68;
}

.tombol {
  font-size: 16px;
  line-height: 20px;
  font-weight: 700;
  color: #ffffff;
}
`;
  const PROMO_KOTAK = `
.kartu {
  margin: 24px;
  padding: 24px;
  background: #ffffff;
  border-radius: 16px;
}

.label {
  display: inline-block;
  margin: 0;
  padding: 4px 12px;
  background: #b42318;
  border-radius: 14px;
}

h1 {
  margin: 16px 0 8px;
}

.isi {
  margin: 0;
}

.harga {
  margin: 16px 0;
}

.tombol {
  display: block;
  padding: 14px;
  background: #0d6b68;
  border-radius: 8px;
  text-align: center;
  text-decoration: none;
}
`;
  const DESAIN = {
    promo: {
      nama: 'Kartu promo', lebar: 360, url: 'file:///home/siswa/promo/index.html', html: halaman('Promo', PROMO_ISI, { css: false, kepala: `  <style>${PROMO_HURUF}${PROMO_KOTAK}</style>\n` }),
      lapisan: [
        { id: 'kartu', nama: 'Kartu', cari: '.kartu', lihat: ['lebar', 'tinggi', 'kotak'] }, { id: 'label', nama: 'Label', cari: '.label', dari: 'kartu', dalam: true, lihat: ['huruf', 'kotak'] },
        { id: 'judul', nama: 'Judul', cari: 'h1', dari: 'label', lihat: ['huruf'] }, { id: 'isi', nama: 'Isi', cari: '.isi', dari: 'judul', lihat: ['huruf'] },
        { id: 'harga', nama: 'Harga', cari: '.harga', dari: 'isi', lihat: ['huruf'] }, { id: 'tombol', nama: 'Tombol', cari: '.tombol', dari: 'harga', lihat: ['lebar', 'tinggi', 'huruf', 'kotak'] },
      ],
    },
  };

  // ---------- 6. Array dan objek ----------
  const S_JS = CSS3[3] + `
.saring {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: end;
}

.saring p {
  margin: 0;
}

input[type="checkbox"] {
  display: inline-block;
  width: 20px;
  height: 20px;
}

.galat {
  color: var(--aksen);
  margin: 4px 0;
}
`;
  const SARING = `    <div class="saring">
      <p><label for="cari">Cari menu</label> <input id="cari" type="search"></p>
      <p>
        <label for="jenis">Jenis</label>
        <select id="jenis">
          <option value="">Semua</option>
          <option value="makanan">Makanan</option>
          <option value="camilan">Camilan</option>
          <option value="minuman">Minuman</option>
        </select>
      </p>
      <p><input id="murah" type="checkbox"> <label for="murah">Termurah dulu</label></p>
    </div>
`;
  const KEPALA = '  <header>\n    <h1>Warung Bu Sari</h1>\n  </header>\n', H_JS = (tambah = '') => halaman(JUDUL, `${KEPALA}\n  <main>\n    <h2>Menu hari ini</h2>\n${SARING}    <ul id="daftar" class="daftar"></ul>\n    <p id="kosong" hidden>Menu tidak ditemukan.</p>\n${tambah}  </main>`, { js: 'script.js' });
  const DATA = `const menu = [
  { id: 1, nama: 'Nasi goreng', harga: 18000, jenis: 'makanan' },
  { id: 2, nama: 'Mie ayam', harga: 15000, jenis: 'makanan' },
  { id: 3, nama: 'Soto ayam', harga: 17000, jenis: 'makanan' },
  { id: 4, nama: 'Pisang goreng', harga: 8000, jenis: 'camilan' },
  { id: 5, nama: 'Es teh', harga: 4000, jenis: 'minuman' },
  { id: 6, nama: 'Es jeruk', harga: 7000, jenis: 'minuman' },
];
`;
  const RUPIAH = "const rupiah = (angka) => 'Rp' + angka.toLocaleString('id-ID');\n", AMBIL_DAFTAR = "const daftar = document.querySelector('#daftar');\n";
  const KARTU_JS = (harga, tombol = '') => `
function kartu(m) {
  const li = document.createElement('li');
  li.className = 'kartu';

  const nama = document.createElement('h3');
  nama.textContent = m.nama;

  const harga = document.createElement('p');
  harga.className = 'harga';
  harga.textContent = ${harga};
${tombol}
  li.append(nama, harga${tombol ? ', tombol' : ''});
  return li;
}
`;
  const KOLOM = `const cari = document.querySelector('#cari');
const jenis = document.querySelector('#jenis');
const murah = document.querySelector('#murah');
const kosong = document.querySelector('#kosong');
`;
  const TAMPIL_CARI = `
function tampilkan() {
  const kata = cari.value.trim().toLowerCase();
  const hasil = menu.filter((m) => m.nama.toLowerCase().includes(kata));
  daftar.replaceChildren(...hasil.map(kartu));
}

cari.addEventListener('input', tampilkan);
tampilkan();
`;
  const TAMPIL = `
function tampilkan() {
  const kata = cari.value.trim().toLowerCase();
  let hasil = menu
    .filter((m) => m.nama.toLowerCase().includes(kata))
    .filter((m) => jenis.value === '' || m.jenis === jenis.value);

  if (murah.checked) {
    hasil = hasil.toSorted((a, b) => a.harga - b.harga);
  }

  daftar.replaceChildren(...hasil.map(kartu));
  kosong.hidden = hasil.length > 0;
}

cari.addEventListener('input', tampilkan);
jenis.addEventListener('change', tampilkan);
murah.addEventListener('change', tampilkan);
tampilkan();
`;
  const J6 = [`${DATA}\n${AMBIL_DAFTAR}${KARTU_JS('m.harga')}\ndaftar.replaceChildren(...menu.map(kartu));\n`, `${DATA}\n${RUPIAH}${AMBIL_DAFTAR}${KARTU_JS('rupiah(m.harga)')}\ndaftar.replaceChildren(...menu.map(kartu));\n`, `${DATA}\n${RUPIAH}${AMBIL_DAFTAR}const cari = document.querySelector('#cari');\n${KARTU_JS('rupiah(m.harga)')}${TAMPIL_CARI}`, `${DATA}\n${RUPIAH}${AMBIL_DAFTAR}${KOLOM}${KARTU_JS('rupiah(m.harga)')}${TAMPIL}`];

  // ---------- 7. DOM dan event ----------
  const H_KERANJANG = `
    <section aria-labelledby="judul-keranjang">
      <h2 id="judul-keranjang">Keranjang</h2>
      <ul id="isi-keranjang"></ul>
      <p>Total: <output id="total">Rp0</output></p>
    </section>
`;
  const TOMBOL_TAMBAH = `
  const tombol = document.createElement('button');
  tombol.textContent = 'Tambah';
  tombol.setAttribute('aria-label', 'Tambah ' + m.nama);
  tombol.dataset.aksi = 'tambah';
  tombol.dataset.id = m.id;
`;
  const ISI_KERANJANG = `const isiKeranjang = document.querySelector('#isi-keranjang');
const total = document.querySelector('#total');
`;
  const TAMBAH = `
function tambah(id) {
  const ada = keranjang.find((k) => k.id === id);
  if (ada) ada.jumlah += 1;
  else keranjang.push({ id, jumlah: 1 });
}
`;
  const GAMBAR_A = `
function tampilkanKeranjang() {
  isiKeranjang.replaceChildren(...keranjang.map((k) => {
    const m = menu.find((x) => x.id === k.id);
    const li = document.createElement('li');
    li.textContent = \`\${k.jumlah} x \${m.nama}\`;
    return li;
  }));
}
`;
  const DENGAR_A = `
document.addEventListener('click', (e) => {
  const tombol = e.target.closest('[data-aksi]');
  if (!tombol) return;
  tambah(Number(tombol.dataset.id));
  tampilkanKeranjang();
});
`;
  const HITUNG = `
  const jumlah = keranjang.reduce((n, k) => {
    const m = menu.find((x) => x.id === k.id);
    return n + m.harga * k.jumlah;
  }, 0);
  total.textContent = rupiah(jumlah);
`;
  const KURANGI = `
function kurangi(id) {
  const ada = keranjang.find((k) => k.id === id);
  if (ada) ada.jumlah -= 1;
  keranjang = keranjang.filter((k) => k.jumlah > 0);
}
`;
  const GAMBAR_C = (simpan = '') => `
function tombolKecil(teks, aksi, m) {
  const tombol = document.createElement('button');
  tombol.textContent = teks;
  tombol.setAttribute('aria-label', \`\${teks} \${m.nama}\`);
  tombol.dataset.aksi = aksi;
  tombol.dataset.id = m.id;
  return tombol;
}

function tampilkanKeranjang() {
  isiKeranjang.replaceChildren(...keranjang.map((k) => {
    const m = menu.find((x) => x.id === k.id);
    const li = document.createElement('li');
    li.append(\`\${k.jumlah} x \${m.nama} \`, tombolKecil('Kurangi', 'kurangi', m), ' ', tombolKecil('Hapus', 'hapus', m));
    return li;
  }));
${HITUNG}${simpan}}
`;
  const DENGAR_C = `
document.addEventListener('click', (e) => {
  const tombol = e.target.closest('[data-aksi]');
  if (!tombol) return;
  const id = Number(tombol.dataset.id);
  if (tombol.dataset.aksi === 'tambah') tambah(id);
  if (tombol.dataset.aksi === 'kurangi') kurangi(id);
  if (tombol.dataset.aksi === 'hapus') keranjang = keranjang.filter((k) => k.id !== id);
  tampilkanKeranjang();
});
`;
  const AWAL7 = `${DATA}\n${RUPIAH}${AMBIL_DAFTAR}${KOLOM}${ISI_KERANJANG}`, KARTU7 = KARTU_JS('rupiah(m.harga)', TOMBOL_TAMBAH);
  const J7 = [
    `${AWAL7}let keranjang = [];\n${KARTU7}${TAMPIL}${TAMBAH}${GAMBAR_A}${DENGAR_A}`,
    `${AWAL7}let keranjang = [];\n${KARTU7}${TAMPIL}${TAMBAH}${GAMBAR_A.replace(/\}\n$/, HITUNG + '}\n')}${DENGAR_A}`,
    `${AWAL7}let keranjang = [];\n${KARTU7}${TAMPIL}${TAMBAH}${KURANGI}${GAMBAR_C()}${DENGAR_C}`,
  ];

  // ---------- 8. Formulir dan localStorage ----------
  const H_FORM8 = `
    <section aria-labelledby="judul-pesan">
      <h2 id="judul-pesan">Pesan</h2>
      <form id="form-pesan" novalidate>
        <p><label for="nama">Nama</label> <input id="nama" autocomplete="name" aria-describedby="galat-nama"></p>
        <p class="galat" id="galat-nama"></p>
        <p><label for="hp">Nomor HP</label> <input id="hp" type="tel" autocomplete="tel" aria-describedby="galat-hp"></p>
        <p class="galat" id="galat-hp"></p>
        <button>Kirim pesanan</button>
      </form>
      <p id="hasil" role="status"></p>
    </section>
`;
  const MUAT_A = `let keranjang = JSON.parse(localStorage.getItem('keranjang')) ?? [];\n`;
  const MUAT_B = `let keranjang = muat();

function muat() {
  try {
    const isi = JSON.parse(localStorage.getItem('keranjang')) ?? [];
    return isi.filter((k) => menu.some((m) => m.id === k.id));
  } catch {
    return [];
  }
}
`;
  const SIMPAN = "  localStorage.setItem('keranjang', JSON.stringify(keranjang));\n";
  const PERIKSA_A = `
const form = document.querySelector('#form-pesan');
const hasilPesan = document.querySelector('#hasil');

function periksa(id, pesan) {
  const kolom = document.querySelector('#' + id);
  document.querySelector('#galat-' + id).textContent = pesan;
  kolom.setAttribute('aria-invalid', pesan !== '');
  return pesan === '';
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nama = form.nama.value.trim();
  const hp = form.hp.value.replace(/[\\s-]/g, '');

  const namaSah = periksa('nama', nama ? '' : 'Nama wajib diisi.');
  const hpSah = periksa('hp', /^08\\d{8,11}$/.test(hp) ? '' : 'Nomor HP diawali 08 dan berisi 10 sampai 13 angka.');
  if (!namaSah) return form.nama.focus();
  if (!hpSah) return form.hp.focus();
`, PERIKSA_KIRIM = `
  if (keranjang.length === 0) {
    hasilPesan.textContent = 'Keranjang masih kosong.';
    return;
  }

  hasilPesan.textContent = \`Terima kasih, \${nama}. Pesanan \${total.textContent} diterima.\`;
  keranjang = [];
  tampilkanKeranjang();
  form.reset();
`;
  const B8 = (muat, akhir = '') => `${AWAL7}${muat}${KARTU7}${TAMPIL}${TAMBAH}${KURANGI}${GAMBAR_C(SIMPAN)}${DENGAR_C}\ntampilkanKeranjang();\n${akhir}`;
  const J8 = [B8(MUAT_A), B8(MUAT_B), B8(MUAT_B, PERIKSA_A + '});\n'), B8(MUAT_B, PERIKSA_A + PERIKSA_KIRIM + '});\n')];

  // ---------- 9. Mengambil data dari API ----------
  const SERVER_MENU = `import express from 'express';

const app = express();
app.use(express.static('public'));

const menu = [
  { id: 1, nama: 'Nasi goreng', harga: 18000 },
  { id: 2, nama: 'Mie ayam', harga: 15000 },
  { id: 3, nama: 'Es teh', harga: 4000 },
];

app.get('/api/menu', (req, res) => {
  res.json(menu);
});

app.listen(3000, () => console.log('Buka http://localhost:3000'));
`;
  const H9 = halaman(JUDUL, `${KEPALA}\n  <main>\n    <h2>Menu hari ini</h2>\n    <p id="status" role="status"></p>\n    <button id="ulang" hidden>Coba lagi</button>\n    <ul id="daftar" class="daftar"></ul>\n  </main>`, { js: 'script.js' });
  const AWAL9 = `${RUPIAH}${AMBIL_DAFTAR}const status = document.querySelector('#status');
const ulang = document.querySelector('#ulang');
${KARTU_JS('rupiah(m.harga)')}`;
  const J9 = [`${AWAL9}
async function muatMenu() {
  const jawaban = await fetch('/api/menu');
  const menu = await jawaban.json();
  daftar.replaceChildren(...menu.map(kartu));
}

muatMenu();
`, `${AWAL9}
async function muatMenu() {
  status.textContent = 'Memuat menu...';
  const jawaban = await fetch('/api/menu');
  const menu = await jawaban.json();
  daftar.replaceChildren(...menu.map(kartu));
  status.textContent = '';
}

muatMenu();
`, `${AWAL9}
async function muatMenu() {
  status.textContent = 'Memuat menu...';
  ulang.hidden = true;
  try {
    const jawaban = await fetch('/api/menu');
    if (!jawaban.ok) throw new Error('Status ' + jawaban.status);
    const menu = await jawaban.json();
    daftar.replaceChildren(...menu.map(kartu));
    status.textContent = '';
  } catch (galat) {
    console.error(galat);
    status.textContent = 'Menu gagal dimuat. Periksa koneksi Anda.';
    ulang.hidden = false;
  }
}

ulang.addEventListener('click', muatMenu);
muatMenu();
`]; J9.push(J9[2].replace("    status.textContent = '';\n", "    status.textContent = menu.length === 0 ? 'Belum ada menu hari ini.' : '';\n"));

  // ---------- 10 dan 11. React ----------
  const R_DATA = DATA.replace('const menu', 'export const menu') + "\nexport const rupiah = (angka) => 'Rp' + angka.toLocaleString('id-ID')\n";
  const R_KARTU = (tombol) => `import { rupiah } from './data'

export default function KartuMenu({ menu${tombol ? ', onTambah' : ''} }) {
  return (
    <li className="kartu">
      <h3>{menu.nama}</h3>
      <p>{rupiah(menu.harga)}</p>
${tombol ? '      <button onClick={() => onTambah(menu.id)}>Tambah {menu.nama}</button>\n' : ''}    </li>
  )
}
`;
  const R_CSS = `.daftar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 16px;
  list-style: none;
  padding: 0;
}

.kartu {
  padding: 16px;
  border: 1px solid #c9dedb;
  border-radius: 8px;
}

main {
  max-width: 960px;
  margin: 0 auto;
  padding: 16px;
}
`;
  const R_APP1 = `import './App.css'

export default function App() {
  return (
    <main>
      <h1>Warung Bu Sari</h1>
      <p>Buka 07.00 sampai 21.00</p>
    </main>
  )
}
`;
  const R_APP2 = `import { menu } from './data'
import KartuMenu from './KartuMenu'
import './App.css'

export default function App() {
  return (
    <main>
      <h1>Warung Bu Sari</h1>
      <ul className="daftar">
        {menu.map((m) => (
          <KartuMenu key={m.id} menu={m} />
        ))}
      </ul>
    </main>
  )
}
`;
  const R_CARI = `import { useState } from 'react'
import { menu } from './data'
import KartuMenu from './KartuMenu'
import './App.css'

export default function App() {
  const [cari, setCari] = useState('')
  const hasil = menu.filter((m) => m.nama.toLowerCase().includes(cari.toLowerCase()))

  return (
    <main>
      <h1>Warung Bu Sari</h1>
      <label>
        Cari menu <input value={cari} onChange={(e) => setCari(e.target.value)} />
      </label>
      <ul className="daftar">
        {hasil.map((m) => (
          <KartuMenu key={m.id} menu={m} />
        ))}
      </ul>
      {hasil.length === 0 && <p>Menu tidak ditemukan.</p>}
    </main>
  )
}
`;
  const R_KERANJANG = `import { menu, rupiah } from './data'

export default function Keranjang({ isi, onUbah }) {
  const baris = menu.filter((m) => isi[m.id] > 0)
  const total = baris.reduce((n, m) => n + m.harga * isi[m.id], 0)

  return (
    <section aria-labelledby="judul-keranjang">
      <h2 id="judul-keranjang">Keranjang</h2>
      <ul>
        {baris.map((m) => (
          <li key={m.id}>
            {isi[m.id]} x {m.nama}{' '}
            <button onClick={() => onUbah(m.id, -1)}>Kurangi {m.nama}</button>
          </li>
        ))}
      </ul>
      <p>Total: {rupiah(total)}</p>
    </section>
  )
}
`;
  const R_APP4 = (awal, efek) => R_CARI.replace("import { useState }", efek ? 'import { useEffect, useState }' : 'import { useState }').replace("import KartuMenu from './KartuMenu'\n", "import KartuMenu from './KartuMenu'\nimport Keranjang from './Keranjang'\n").replace("  const hasil =", `  const [isi, setIsi] = useState(${awal})\n  const hasil =`).replace('\n  return (', `\n  function ubah(id, n) {\n    setIsi((lama) => ({ ...lama, [id]: (lama[id] ?? 0) + n }))\n  }\n${efek}\n  return (`).replace('<KartuMenu key={m.id} menu={m} />', '<KartuMenu key={m.id} menu={m} onTambah={(id) => ubah(id, 1)} />').replace('    </main>', '      <Keranjang isi={isi} onUbah={ubah} />\n    </main>');
  const R_KER1 = R_APP4('{}', ''), R_KER2 = R_APP4("bacaKeranjang", "\n  useEffect(() => {\n    localStorage.setItem('keranjang', JSON.stringify(isi))\n  }, [isi])\n").replace('export default function App()', `function bacaKeranjang() {
  try {
    return JSON.parse(localStorage.getItem('keranjang')) ?? {}
  } catch {
    return {}
  }
}

export default function App()`);

  // ---------- 12. TypeScript ----------
  const T_TIPE = `export type Jenis = 'makanan' | 'minuman' | 'camilan'

export interface Menu {
  id: number
  nama: string
  harga: number
  jenis: Jenis
}
`;
  const T_DATA0 = R_DATA.replace('export const rupiah = (angka) =>', 'export const rupiah = (angka: number) =>'), T_DATA = `import type { Menu } from './tipe'\n\n` + T_DATA0.replace('export const menu =', 'export const menu: Menu[] ='), T_DATA_SALAH = T_DATA.replace("jenis: 'camilan'", "jenis: 'cemilan'");
  const T_KARTU0 = `import { rupiah } from './data'

export default function KartuMenu({ menu, onTambah }: any) {
  return (
    <li className="kartu">
      <h3>{menu.nama}</h3>
      <p>{rupiah(menu.hrga)}</p>
      <button onClick={() => onTambah(menu.id)}>Tambah {menu.nama}</button>
    </li>
  )
}
`;
  const T_KARTU1 = T_KARTU0.replace("import { rupiah } from './data'\n", "import { rupiah } from './data'\nimport type { Menu } from './tipe'\n\ninterface Props {\n  menu: Menu\n  onTambah: (id: number) => void\n}\n").replace('}: any)', '}: Props)'), T_KARTU2 = T_KARTU1.replace('menu.hrga', 'menu.harga');
  const T_APP = `import { useState } from 'react'
import { menu } from './data'
import KartuMenu from './KartuMenu'
import './App.css'

export default function App() {
  const [jumlah, setJumlah] = useState(0)

  return (
    <main>
      <h1>Warung Bu Sari</h1>
      <p role="status">{jumlah} pesanan</p>
      <ul className="daftar">
        {menu.map((m) => (
          <KartuMenu key={m.id} menu={m} onTambah={() => setJumlah((n) => n + 1)} />
        ))}
      </ul>
    </main>
  )
}
`;

  // ---------- 13. Aksesibilitas dan kecepatan ----------
  const ULASAN = Array.from({ length: 6 }, (_, i) => `      <p>${['Nasi gorengnya gurih.', 'Es tehnya segar.', 'Porsinya pas.', 'Pelayanannya cepat.', 'Tempatnya bersih.', 'Pasti kembali lagi.'][i]}</p>\n`).join('');
  const AKSES_ISI = ({ gambar, tombol, cari }) => `  <header>
    <h1>Warung Bu Sari</h1>
  </header>

  <main>
    <form id="form-cari">
${cari}
      ${tombol}
    </form>
    <p id="hasil" role="status"></p>

    <h2>Menu hari ini</h2>
    <ul class="daftar">
      <li class="kartu">
        ${gambar('nasi-goreng', 'Nasi goreng')}
        <p>Nasi goreng, <span class="redup">Rp18.000</span></p>
      </li>
      <li class="kartu">
        ${gambar('es-teh', 'Es teh')}
        <p>Es teh, <span class="redup">Rp4.000</span></p>
      </li>
    </ul>

    <section class="ulasan">
      <h2>Kata pelanggan</h2>
${ULASAN}    </section>
    ${gambar('pisang-goreng', 'Pisang goreng', true)}
  </main>`;
  const AKSES_JS = `document.addEventListener('click', (e) => {
  if (!e.target.closest('.tombol')) return;
  const kata = document.querySelector('#cari').value;
  document.querySelector('#hasil').textContent = 'Mencari: ' + kata;
});

document.addEventListener('submit', (e) => e.preventDefault());
`;
  const AKSES_CSS = (warna, fokus) => `${S_KOTAK}${S_DASAR}
.daftar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  list-style: none;
  padding: 0;
}

.kartu img {
  width: 100%;
  height: auto;
}

.redup {
  color: ${warna};
}

.ulasan p {
  min-height: 180px;
}

input,
.tombol {
  font: inherit;
  padding: 10px 14px;
  border: 1px solid #6d8a88;
  border-radius: 6px;
}

.tombol {
  display: inline-block;
  background: var(--utama);
  color: white;
}

:focus${fokus}`;
  const g0 = (f) => `<img src="gambar/${f}.svg">`, g1 = (f, n) => `<img src="gambar/${f}.svg" alt="${n}">`, g2 = (f, n, l) => `<img src="gambar/${f}.svg" alt="${n}" width="160" height="120"${l ? ' loading="lazy"' : ''}>`;
  const DIV_CARI = '<div class="tombol">Cari</div>', BTN_CARI = '<button class="tombol">Cari</button>', IN0 = '      <input id="cari" placeholder="Cari menu">', IN1 = '      <label for="cari">Cari menu</label>\n      <input id="cari">';
  const A_HTML = (isi, tunda) => halaman(JUDUL, AKSES_ISI(isi), { js: 'script.js' }).replace(' defer', tunda ? ' defer' : '');
  const AKSES = { html0: A_HTML({ gambar: g0, tombol: DIV_CARI, cari: IN0 }).replace(' lang="id"', ''), html1: A_HTML({ gambar: g1, tombol: BTN_CARI, cari: IN1 }), html2: A_HTML({ gambar: g2, tombol: BTN_CARI, cari: IN1 }, true), css0: AKSES_CSS('#a9bdbb', ' {\n  outline: none;\n}\n'), css1: AKSES_CSS('#4a6462', '-visible {\n  outline: 3px solid var(--aksen);\n  outline-offset: 2px;\n}\n'), js: AKSES_JS };
  // Gambar keluaran aplikasi desain sering membawa banyak catatan yang tidak ditampilkan
  const gemuk = (s) => `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<!-- Dibuat dengan aplikasi desain -->\n` + s.replace('<svg ', '<svg xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" ').replace('>', `>\n<metadata>${Array.from({ length: 420 }, (_, i) => `\n  <riwayat langkah="${i}" alat="pena" x="${(i * 1.2345678).toFixed(7)}" y="${(i * 2.3456789).toFixed(7)}"/>`).join('')}\n</metadata>\n`);

  // ---------- 14. Uji halaman dan portofolio ----------
  const PORTO = (tautan) => halaman('Portofolio Siswa', `  <header>
    <h1>Siswa</h1>
    <p>Frontend developer pemula dari Indonesia</p>
  </header>

  <main>
    <section aria-labelledby="judul-proyek">
      <h2 id="judul-proyek">Proyek</h2>
      <article>
        <h3>Menu Warung Bu Sari</h3>
        <p>Halaman menu dengan pencarian dan keranjang. Dibuat dengan HTML, CSS, dan JavaScript.</p>
      </article>
      <article>
        <h3>Kasir React</h3>
        <p>Menghitung pesanan dan kembalian. Dibuat dengan React dan Vite.</p>
      </article>
    </section>

    <p><a href="${tautan}">Kirim email</a></p>
  </main>`);
  const PORTO_CSS = `${S_KOTAK}body {\n  max-width: 720px;\n  margin: 0 auto;\n  padding: 24px 16px;\n  font-family: system-ui, sans-serif;\n  line-height: 1.6;\n  color: #16302f;\n}\n\narticle {\n  margin-bottom: 16px;\n  padding: 16px;\n  border-left: 4px solid #0d6b68;\n  background: #eef6f5;\n}\n\nh3,\narticle p {\n  margin: 0;\n}\n\na {\n  color: #0d6b68;\n}\n`;
  const PW_CONFIG = `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:5500' },
});
`;
  const PW_TES = `import { test, expect } from '@playwright/test';

test('menampilkan nama dan dua proyek', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(2);
});

test('tautan email bisa dipakai', async ({ page }) => {
  await page.goto('/');
  const email = page.getByRole('link', { name: 'Kirim email' });
  await expect(email).toHaveAttribute('href', /^mailto:.+@.+/);
});

test('tidak melebar di ponsel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(lebar).toBeLessThanOrEqual(360);
});
`;

  // ---------- Contoh jawaban tantangan ----------
  const JAWAB_KATERING = {
    'index.html': halaman('Katering Warung Bu Sari', `  <header>
    <h1>Katering Warung Bu Sari</h1>
    <p>Masakan rumahan untuk acara Anda.</p>
  </header>

  <main>
    <section>
      <h2>Pilihan paket</h2>
      <ul class="paket">
${[['Paket Hemat', 'Nasi, ayam, sayur', 'Rp20.000'], ['Paket Lengkap', 'Nasi, ayam, sayur, buah', 'Rp28.000'], ['Paket Pesta', 'Nasi, dua lauk, sayur, buah, es', 'Rp40.000']].map(([a, b, c]) => `        <li>\n          <h3>${a}</h3>\n          <p>${b}</p>\n          <p class="harga">${c}</p>\n        </li>\n`).join('')}      </ul>
    </section>

    <section>
      <h2>Pesan katering</h2>
      <form>
        <p><label for="nama">Nama</label> <input id="nama" name="nama" required></p>
        <p><label for="hp">Nomor HP</label> <input id="hp" name="hp" type="tel" required></p>
        <p><label for="porsi">Jumlah porsi</label> <input id="porsi" name="porsi" type="number" min="10" required></p>
        <button>Kirim</button>
      </form>
    </section>
  </main>`),
    'style.css': `* {
  box-sizing: border-box;
}

body {
  margin: 0 auto;
  max-width: 960px;
  padding: 16px;
  font: 16px/1.5 system-ui, sans-serif;
  color: #2b1a12;
}

.paket {
  display: grid;
  gap: 16px;
  list-style: none;
  padding: 0;
}

.paket li {
  padding: 16px;
  border: 1px solid #d9c7b8;
  border-radius: 8px;
}

.harga {
  font-weight: 700;
  color: #a5301f;
}

input,
button {
  width: 100%;
  min-height: 44px;
  font: inherit;
}

@media (min-width: 800px) {
  .paket {
    grid-template-columns: 1fr 1fr 1fr;
  }
}
`,
  };
  const JAWAB_BELANJA = {
    'index.html': halaman('Belanja dapur', `  <main>
    <h1>Belanja dapur</h1>
    <form id="form">
      <label for="bahan">Nama bahan</label>
      <input id="bahan" autocomplete="off">
      <button>Tambah</button>
    </form>
    <p id="galat" role="alert"></p>
    <p><label><input type="checkbox" id="sisa"> Hanya yang belum dibeli</label></p>
    <ul id="daftar"></ul>
    <p id="ringkas" role="status"></p>
  </main>`, { js: 'script.js' }),
    'style.css': 'body {\n  max-width: 600px;\n  margin: 0 auto;\n  padding: 16px;\n  font: 16px/1.5 system-ui, sans-serif;\n}\n',
    'script.js': `const form = document.querySelector('#form');
const bahan = document.querySelector('#bahan');
const sisa = document.querySelector('#sisa');
const daftar = document.querySelector('#daftar');

let belanja = muat();

function muat() {
  try {
    return JSON.parse(localStorage.getItem('belanja')) ?? [];
  } catch {
    return [];
  }
}

function baris(b) {
  const li = document.createElement('li');
  const label = document.createElement('label');
  const centang = document.createElement('input');
  centang.type = 'checkbox';
  centang.checked = b.sudah;
  centang.addEventListener('change', () => {
    b.sudah = centang.checked;
    tampilkan();
  });
  label.append(centang, ' ', b.nama);

  const hapus = document.createElement('button');
  hapus.textContent = 'Hapus';
  hapus.setAttribute('aria-label', 'Hapus ' + b.nama);
  hapus.addEventListener('click', () => {
    belanja = belanja.filter((x) => x !== b);
    tampilkan();
  });

  li.append(label, ' ', hapus);
  return li;
}

function tampilkan() {
  const terlihat = belanja.filter((b) => !sisa.checked || !b.sudah);
  daftar.replaceChildren(...terlihat.map(baris));
  const sudah = belanja.filter((b) => b.sudah).length;
  document.querySelector('#ringkas').textContent = \`\${sudah} dari \${belanja.length} sudah dibeli\`;
  localStorage.setItem('belanja', JSON.stringify(belanja));
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nama = bahan.value.trim();
  document.querySelector('#galat').textContent = nama ? '' : 'Nama bahan wajib diisi.';
  if (!nama) return;
  belanja.push({ nama, sudah: false });
  form.reset();
  tampilkan();
});

sisa.addEventListener('change', tampilkan);
tampilkan();
`,
  };
  const KASIR_AWAL = "export default function App() {\n  return <h1>Kasir</h1>\n}\n";
  const JAWAB_KASIR = {
    'src/TombolMenu.jsx': `import { rupiah } from './data'

export default function TombolMenu({ menu, onPilih }) {
  return (
    <button onClick={() => onPilih(menu.id)}>
      {menu.nama} {rupiah(menu.harga)}
    </button>
  )
}
`,
    'src/Struk.jsx': `import { menu, rupiah } from './data'

export default function Struk({ isi, diskon, total }) {
  return (
    <section>
      <h2>Struk</h2>
      <ul>
        {menu
          .filter((m) => isi[m.id])
          .map((m) => (
            <li key={m.id}>
              {isi[m.id]} x {m.nama}
            </li>
          ))}
      </ul>
      {diskon > 0 && <p>Diskon: {rupiah(diskon)}</p>}
      <p>Total: {rupiah(total)}</p>
    </section>
  )
}
`,
    'src/App.jsx': `import { useState } from 'react'
import { menu, rupiah } from './data'
import TombolMenu from './TombolMenu'
import Struk from './Struk'

export default function App() {
  const [isi, setIsi] = useState({})
  const [uang, setUang] = useState('')

  const jumlah = menu.reduce((n, m) => n + m.harga * (isi[m.id] ?? 0), 0)
  const diskon = jumlah >= 100000 ? jumlah * 0.1 : 0
  const total = jumlah - diskon
  const cukup = total > 0 && Number(uang) >= total

  function bayar() {
    setIsi({})
    setUang('')
  }

  return (
    <main>
      <h1>Kasir</h1>
      {menu.map((m) => (
        <TombolMenu key={m.id} menu={m} onPilih={(id) => setIsi((lama) => ({ ...lama, [id]: (lama[id] ?? 0) + 1 }))} />
      ))}
      <Struk isi={isi} diskon={diskon} total={total} />
      <label>
        Uang diterima <input type="number" value={uang} onChange={(e) => setUang(e.target.value)} />
      </label>
      {cukup && <p>Kembalian: {rupiah(Number(uang) - total)}</p>}
      <button disabled={!cukup} onClick={bayar}>
        Bayar
      </button>
    </main>
  )
}
`,
  };
  const JAWAB_RESERVASI = {
    'index.html': halaman('Reservasi meja', `  <main>
    <h1>Reservasi meja</h1>
    <form id="form" novalidate>
      <p><label for="nama">Nama</label> <input id="nama" autocomplete="name"></p>
      <p><label for="tanggal">Tanggal</label> <input id="tanggal" type="date"></p>
      <p><label for="orang">Jumlah orang</label> <input id="orang" type="number" min="1" max="12"></p>
      <button>Pesan meja</button>
    </form>
    <p id="galat" role="alert"></p>
    <p id="hasil" role="status"></p>
  </main>`, { js: 'script.js' }),
    'style.css': `* {
  box-sizing: border-box;
}

body {
  max-width: 480px;
  margin: 0 auto;
  padding: 16px;
  font: 16px/1.5 system-ui, sans-serif;
  color: #16302f;
}

input,
button {
  width: 100%;
  min-height: 44px;
  font: inherit;
}

#galat {
  color: #a5301f;
}
`,
    'script.js': `const form = document.querySelector('#form');
const galat = document.querySelector('#galat');
const hasil = document.querySelector('#hasil');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nama = form.nama.value.trim();
  const orang = Number(form.orang.value);
  galat.textContent = '';
  hasil.textContent = '';

  if (!nama) galat.textContent = 'Nama wajib diisi.';
  else if (!form.tanggal.value) galat.textContent = 'Pilih tanggalnya dulu.';
  else if (orang < 1 || orang > 12) galat.textContent = 'Jumlah orang antara 1 dan 12.';
  else hasil.textContent = \`Meja untuk \${orang} orang atas nama \${nama} sudah dipesan.\`;
});
`,
    'tests/reservasi.spec.js': `import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('menolak formulir kosong', async ({ page }) => {
  await page.getByRole('button', { name: 'Pesan meja' }).click();
  await expect(page.getByRole('alert')).toContainText('Nama');
});

test('menolak lebih dari 12 orang', async ({ page }) => {
  await page.getByLabel('Nama').fill('Sari');
  await page.getByLabel('Tanggal').fill('2030-01-15');
  await page.getByLabel('Jumlah orang').fill('20');
  await page.getByRole('button', { name: 'Pesan meja' }).click();
  await expect(page.getByRole('alert')).toContainText('12');
});

test('menampilkan konfirmasi', async ({ page }) => {
  await page.getByLabel('Nama').fill('Sari');
  await page.getByLabel('Tanggal').fill('2030-01-15');
  await page.getByLabel('Jumlah orang').fill('4');
  await page.getByRole('button', { name: 'Pesan meja' }).click();
  await expect(page.getByRole('status')).toContainText('Sari');
});
`,
  };

  return {
    GAMBAR, H_DIV, H1, H2, H3, DAFTAR, FORMULIR, S0: 'body {\n  font-family: sans-serif;\n}\n', S_DASAR, S_KARTU, S_FORM, S_KOTAK, S_HURUF, CSS2, S_FLEX, S_GRID, S_TUMPUK, S_LENTUR, CSS3, H4_TANPA, S4_LEBAR, S4_PONSEL, S_MEDIA, S_SENTUH,
    H_PROMO: halaman('Promo', PROMO_ISI), PROMO_ISI, PROMO_HURUF, PROMO_KOTAK, DESAIN, H_JS, S_JS, J6, TAMPIL_CARI, TAMPIL, H_KERANJANG, TOMBOL_TAMBAH, TAMBAH, GAMBAR_A, DENGAR_A, HITUNG, KURANGI, GAMBAR_C, DENGAR_C, J7, H_FORM8, MUAT_A, MUAT_B, SIMPAN, PERIKSA_A, PERIKSA_KIRIM, J8, SERVER_MENU, H9, J9,
    R_DATA, R_KARTU, R_CSS, R_APP1, R_APP2, R_CARI, R_KERANJANG, R_KER1, R_KER2, T_TIPE, T_DATA0, T_DATA, T_DATA_SALAH, T_KARTU0, T_KARTU1, T_KARTU2, T_APP, AKSES, gemuk, PORTO, PORTO_CSS, PW_CONFIG, PW_TES, KASIR_AWAL, JAWAB_KATERING, JAWAB_BELANJA, JAWAB_KASIR, JAWAB_RESERVASI, kosong: halaman,
  };
})();
