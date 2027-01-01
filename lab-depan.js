// Jalur Frontend: 14 tugas dan 4 tantangan. Bentuk langkah dasarnya dijelaskan di lab-tugas.js. Tambahannya di sini:
//   uji       (h, S) => true atau tidak mengembalikan apa-apa bila benar, teks alasan bila belum.
//             h membuka halaman siswa di bingkai tersembunyi lalu memakainya (Halaman.penguji di lab-halaman.js).
//   url, lebar  halaman dan lebar layar yang dipakai `uji`, bisa juga ditulis sekali di tugasnya
//   kriteria  daftar syarat tantangan, masing-masing punya `uji`. Tantangan tidak punya tombol "Isikan untuk saya".
//   jawaban   contoh jawaban tantangan, baru terlihat setelah selesai atau setelah semua petunjuk dibuka
(() => {
  const { baca, tulis, folder, RUMAH } = Mesin, F = ContohDepan;
  const { L, pasang, file, diFolder, gh, sudah, sejak, baru, isiFile, jalan, bukaApp, ketik, kunjungi, buatFile, bukaFile, tulisFile, muatUlang, klikGh } = Lab.alat;
  const MENU = RUMAH + '/menu', M = (n) => `${MENU}/${n}`, VITE = RUMAH + '/warung-react', V = (n) => `${VITE}/${n}`, TS = RUMAH + '/warung-ts', T = (n) => `${TS}/${n}`, PROMO = RUMAH + '/promo', PORTO = RUMAH + '/portofolio', O = (n) => `${PORTO}/${n}`;
  const laman = (d) => `file://${d}/index.html`, LIVE = 'http://127.0.0.1:5500/index.html';
  const proyek = (d, isi, live = true) => (S) => { folder(L(S), d); file(L(S), d, isi); diFolder(S, d); if (live) S.ekstensi = ['live']; };
  // Menulis satu file, lalu halamannya diuji. `potongan` yang ditampilkan di panel boleh lebih pendek daripada isi lengkapnya.
  const tulisUji = (j, t, info, potongan, penuh, uji, lain = {}) => { const n = Math.min(...(potongan ?? '').split('\n').filter((b) => b.trim()).map((b) => b.search(/\S/))), rata = potongan && n > 0 ? potongan.replace(new RegExp(`^ {${n}}`, 'gm'), '') : potongan, { cek, ...l } = tulisFile(j, t, info, rata, null, () => penuh); void cek; return { ...l, uji, ...lain }; };
  const halamanSendiri = (t, info, cek, kode) => ({ t, info, kode, app: 'browser', ke: ['#br-halaman'], cek });
  const goLive = (info) => ({ t: 'Klik *Go Live* di pojok kanan bawah VS Code.', info: info ?? 'Live Server menjalankan halaman Anda di 127.0.0.1:5500 dan memuatnya ulang setiap kali Anda menekan Save.', app: 'kode', ke: ['#ks-live'], cek: (S) => !!S.liveServer && S.jejak.some((j) => /^muat:200:http:\/\/127\.0\.0\.1:5500/.test(j)) });
  const layar = (nilai, nama, t, info) => ({ t, info, app: 'browser', ke: ['#br-layar'], isi: { form: { '#br-layar': nilai } }, cek: baru(new RegExp('^layar:' + nilai)) });
  const alatDt = (dt, t, info, cek, ke = []) => ({ t, info, app: 'browser', ke: [...ke, `#dt-tab [data-dt=${dt}]`, '#br-alat'], cek });

  // ---------- Cara memeriksa ----------
  const P = (peran, nama, lain) => ({ peran, nama, ...lain }), label = (t) => ({ label: t }), px = parseFloat, sama = (a, b, d = 2) => Math.abs(a - b) <= d;
  const baris = (k) => { const h = []; for (const x of k) { const b = h.find((y) => sama(y[0].y, x.y, 4)); if (b) b.push(x); else h.push([x]); } return h; }; // elemen yang sejajar
  const kartu = async (h) => h.ada('.kartu', 'belum ada elemen dengan class `kartu`.');
  const muat = async (h, w) => { await h.lebar(w); const d = await h.dok(); h.butuh(d.lebar <= d.layar, `di layar selebar ${w} piksel, halaman melebar ke samping menjadi ${d.lebar} piksel.`); };
  const kontras = (a, b) => { const t = (c) => { const m = c.match(/[\d.]+/g).slice(0, 3).map((x) => { const v = x / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; }, [x, y] = [t(a), t(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const teks = async (h) => (await h.dok()).teks;
  const ada = async (h, pola, pesan) => { const r = await h.tunggu(async () => pola.test(await teks(h))); h.butuh(r === true, pesan); };
  const tiada = async (h, pola, pesan) => { const r = await h.tunggu(async () => !pola.test(await teks(h))); h.butuh(r === true, pesan); };
  const bersih = (h) => { const g = h.konsol.find((x) => x.j === 'error'); h.butuh(!g, `ada pesan error di Console: \`${(g?.t ?? '').replace(/`/g, "'").slice(0, 160)}\``); };
  const akses = async (h, hanya) => { const a = (await h.axe()).filter((x) => !hanya || hanya.includes(x.id)); h.butuh(!a.length, `audit masih menemukan: ${a.map((x) => x.bantuan).join('; ')}.`); };
  const jumlahKartu = async (h, n, kapan) => { const r = await h.tunggu(async () => (await h.semua('.kartu')).filter((x) => x.tampak).length === n); h.butuh(r === true, `${kapan} seharusnya tampil ${n} kartu, sekarang ${(await h.semua('.kartu')).filter((x) => x.tampak).length}.`); };
  const ulangi = async (h, c, n, pesan) => { for (let i = 0; i < n; i++) await h.klik(c, pesan); };

  const TUGAS = [
    // ==================== TAMPILAN ====================
    {
      id: 'semantik', judul: 'HTML bermakna dan formulir', ringkas: 'Memilih tag yang tepat, bukan div untuk semuanya', url: laman(MENU),
      siap: proyek(MENU, { 'index.html': F.H_DIV, 'style.css': F.S0, ...F.GAMBAR }),
      langkah: [
        bukaFile(M('index.html'), 'Di *VS Code*, klik `index.html`.', 'Semua isinya `div`. Mata kita bisa menebak mana judulnya, tetapi mesin pencari dan pembaca layar untuk tunanetra tidak.'),
        tulisUji(M('index.html'), 'Ganti isi `<body>` dengan kerangka ini, lalu *Save*.', 'header, nav, main, section, dan footer memberi tahu fungsi tiap bagian. Satu halaman cukup punya satu `h1`.', F.H1.slice(F.H1.indexOf('<body>'), F.H1.indexOf('</html>')), F.H1, async (h) => {
          const j = await h.semua(P('heading', undefined, { tingkat: 1 })); h.butuh(j.length === 1, `halaman harus punya tepat satu h1, sekarang ${j.length}.`); await h.ada(P('navigation'), 'belum ada tag nav.'); await h.ada(P('main'), 'belum ada tag main.'); await h.ada(P('contentinfo'), 'belum ada tag footer.'); h.butuh((await h.semua(P('heading', undefined, { tingkat: 2 }))).length >= 2, 'setiap section butuh judul h2.');
        }),
        tulisUji(M('index.html'), 'Tambahkan daftar menu di bawah `<h2>Menu hari ini</h2>`, lalu *Save*.', 'Daftar memakai `ul` dan `li`. Teks di `alt` dibacakan oleh pembaca layar, dan muncul kalau gambarnya gagal dimuat.', F.DAFTAR, F.H2, async (h) => {
          const li = await h.semua(P('listitem')); h.butuh(li.length >= 3, `daftarnya butuh minimal 3 menu di dalam li, sekarang ${li.length}.`); const g = await h.ada('img', 'belum ada gambar.'); h.butuh(g.every((x) => x.atr.alt), 'ada gambar yang belum punya alt.'); h.butuh(g.every((x) => x.muat), 'ada gambar yang tidak ditemukan. Periksa nama filenya di folder gambar.');
        }),
        tulisUji(M('index.html'), 'Tambahkan formulir di bawah `<h2>Pesan</h2>`, lalu *Save*.', '`label` dengan `for` membuat tulisannya bisa diklik. `type="tel"` memunculkan papan angka di ponsel. `required` membuat kolom wajib diisi.', F.FORMULIR, F.H3, async (h) => {
          const n = await h.satu(label('Nama'), 'kolom Nama belum terhubung dengan label-nya. Nilai `for` harus sama dengan `id`.'); h.butuh('required' in n.atr, 'kolom Nama belum wajib diisi.'); const t = await h.satu(label('HP'), 'belum ada kolom Nomor HP yang punya label.'); h.butuh(t.atr.type === 'tel', 'kolom Nomor HP belum memakai type="tel".'); await h.ada(P('button'), 'belum ada tombol kirim.');
        }),
        goLive(),
        halamanSendiri('Di halaman itu, klik *Kirim pesanan* tanpa mengisi apa pun.', 'Browser sendiri yang menolak dan menunjuk kolom yang kosong. Anda belum menulis JavaScript sama sekali.', baru(/^tidaksah:/)),
        alatDt('audit', 'Klik *DevTools*, pilih *Audit*, lalu klik *Periksa halaman ini*.', 'Audit memeriksa apakah halaman bisa dipakai semua orang, termasuk yang memakai pembaca layar.', sudah(/^audit:0:/), ['#dt-audit']),
      ],
      paham: 'Pilih tag berdasarkan artinya, bukan tampilannya. Tampilannya nanti diatur CSS.',
      asli: ['Di Chrome asli, pemeriksaan serupa ada di DevTools, tab Lighthouse.', '`required` hanya mencegah salah ketik. Server tetap harus memeriksa ulang, karena siapa pun bisa mengirim data tanpa lewat formulir.'],
    },
    {
      id: 'kotak', judul: 'Box model, warna, dan huruf', ringkas: 'Jarak dalam, garis, jarak luar, dan membuat teks enak dibaca', url: laman(MENU),
      siap: proyek(MENU, { 'index.html': F.H3, 'style.css': F.S0, ...F.GAMBAR }),
      langkah: [
        goLive('Halamannya sudah punya isi, tetapi belum punya gaya.'),
        tulisUji(M('style.css'), 'Di *VS Code*, buka `style.css`, ganti isinya dengan ini, lalu *Save*.', '`--utama` adalah variabel CSS. Ubah di satu tempat, semua yang memakainya ikut berubah.', F.S_DASAR, F.CSS2[0], async (h) => {
          await h.lebar(1280); const b = await h.satu('body'), m = await h.satu(P('main')); h.butuh(px(b.g.fontSize) >= 16, 'huruf dasar sebaiknya minimal 16px.'); h.butuh(px(b.g.lineHeight) / px(b.g.fontSize) >= 1.4, 'line-height masih terlalu rapat untuk dibaca. Coba 1.5.'); h.butuh(m.w <= 1100, '`main` masih selebar layar. Beri max-width.'); h.butuh(sama(m.x, 1280 - m.x - m.w, 20), '`main` belum di tengah. Pakai margin: 0 auto.');
        }),
        tulisUji(M('style.css'), 'Tambahkan gaya kartu di bagian bawah file, lalu *Save*.', 'Padding adalah jarak di dalam garis, margin adalah jarak di luar garis.', F.S_KARTU.trim(), F.CSS2[1], async (h) => { const [k] = await kartu(h); h.butuh(px(k.g.paddingTop) >= 8 && px(k.g.paddingLeft) >= 8, 'kartu belum punya padding.'); h.butuh(px(k.g.borderTopWidth) > 0 && k.g.borderTopStyle !== 'none', 'kartu belum punya border.'); h.butuh(px(k.g.marginBottom) > 0, 'kartu belum punya margin-bottom.'); }),
        alatDt('elements', 'Di *Browser*, klik *DevTools*, pilih *Elements*, lalu klik salah satu baris `<li class="kartu">`.', 'Gambar kotak bertingkat di kanan itulah box model: isi, padding, border, margin. Warnanya sama dengan sorotan di halaman.', sudah(/^dt:elemen/), ['.dt-pohon li button']),
        tulisUji(M('style.css'), 'Tambahkan gaya formulir di bagian bawah, lalu *Save*. Perhatikan kolom isiannya.', 'Kolomnya sekarang lebih lebar daripada halamannya. Penyebabnya di langkah berikut.', F.S_FORM.trim(), F.CSS2[2], async (h) => { const i = await h.satu(label('Nama'), 'kolom Nama tidak ditemukan.'); h.butuh(px(i.g.paddingLeft) >= 6, 'kolom isian belum punya padding.'); h.butuh(i.g.display === 'block', 'kolom isian belum memakai display: block.'); }),
        tulisUji(M('style.css'), 'Tambahkan ini di baris *paling atas* `style.css`, lalu *Save*.', 'Biasanya width: 100% belum termasuk padding dan border, sehingga totalnya lebih dari 100%. Dengan border-box, keduanya dihitung di dalam.', F.S_KOTAK.trim(), F.CSS2[3], async (h) => { const i = await h.satu(label('Nama')), m = await h.satu(P('main')); h.butuh(i.g.boxSizing === 'border-box', 'box-sizing kolomnya belum border-box.'); h.butuh(i.x + i.w <= m.x + m.w, 'kolomnya masih lebih lebar daripada main.'); await muat(h, 360); }),
        tulisUji(M('style.css'), 'Terakhir, atur ukuran huruf. Tambahkan di bagian bawah, lalu *Save*.', 'Ukuran yang bertingkat membuat orang tahu harus membaca apa dulu. Warna dipakai untuk satu hal penting saja, yaitu harga.', F.S_HURUF.trim(), F.CSS2[4], async (h) => {
          const [a, b, c, d] = await Promise.all(['h1', 'h2', '.kartu h3', '.harga'].map((s) => h.satu(s, `elemen ${s} tidak ditemukan.`))); h.butuh(px(a.g.fontSize) > px(b.g.fontSize) && px(b.g.fontSize) > px(c.g.fontSize), 'ukuran h1, h2, dan h3 belum bertingkat dari besar ke kecil.'); h.butuh(Number(d.g.fontWeight) >= 600, 'harga belum tebal.'); h.butuh(kontras(d.g.color, 'rgb(255,255,255)') >= 4.5, 'warna harga terlalu pucat di atas latar putih.');
        }),
      ],
      paham: 'Setiap elemen adalah kotak: isi, padding, border, margin. Kalau tata letaknya aneh, buka Elements dan lihat kotaknya.',
      asli: ['Hampir semua proyek memasang `* { box-sizing: border-box; }` di baris pertama.', 'Kontras warna teks minimal 4,5 banding 1 menurut pedoman WCAG.'],
    },
    {
      id: 'tataletak', judul: 'Flexbox dan Grid', ringkas: 'Menyusun ke samping, ke bawah, dan berkolom', url: laman(MENU), lebar: 1100,
      siap: proyek(MENU, { 'index.html': F.H3, 'style.css': F.CSS2[4], ...F.GAMBAR }),
      langkah: [
        goLive(),
        tulisUji(M('style.css'), 'Di *VS Code*, buka `style.css`. Tambahkan ini di bagian bawah, lalu *Save*.', 'Flexbox menyusun isi dalam satu arah. Judul di kiri, navigasi di kanan, sejajar di tengah.', F.S_FLEX.trim(), F.CSS3[0], async (h) => { const a = await h.satu(P('heading', undefined, { tingkat: 1 })), n = await h.satu(P('navigation')); h.butuh(n.x > a.x + a.w - 2, 'navigasi belum berada di sebelah kanan judul.'); h.butuh(sama(a.y + a.h / 2, n.y + n.h / 2, 6), 'judul dan navigasi belum sejajar. Pakai align-items: center.'); }),
        tulisUji(M('style.css'), 'Susun menu menjadi empat kolom dengan Grid. Tambahkan di bagian bawah, lalu *Save*.', 'Grid menyusun baris dan kolom sekaligus. `1fr` berarti satu bagian dari ruang yang tersisa, dan `gap` adalah jarak antarkotak.', F.S_GRID.trim(), F.CSS3[1], async (h) => { const k = await kartu(h), b = baris(k); h.butuh(b[0].length >= 3, `baris pertama baru berisi ${b[0].length} kartu.`); h.butuh(b[0].every((x) => sama(x.w, b[0][0].w)), 'lebar kartunya belum sama.'); }),
        tulisUji(M('style.css'), 'Harganya belum sejajar karena panjang keterangannya berbeda. Tambahkan ini, lalu *Save*.', 'Flexbox bisa dipakai di dalam Grid. `margin-top: auto` mengambil semua ruang kosong di atas harga, sehingga harga terdorong ke bawah.', F.S_TUMPUK.trim(), F.CSS3[2], async (h) => { const p = await h.ada('.harga'), b = baris(await kartu(h))[0].length; h.butuh(p.slice(0, b).every((x) => sama(x.y + x.h, p[0].y + p[0].h)), 'harga di baris yang sama belum sejajar.'); await h.lebar(1000); const g = await h.ada('.kartu img'), k = await kartu(h); h.butuh(g.every((x, i) => x.w <= k[i].w), 'gambarnya keluar dari kartu.'); }),
        layar('tablet', 'Tablet', 'Di *Browser*, ubah *Sesuai jendela* menjadi *Tablet 768*.', 'Empat kolom terasa sempit di layar ini. Jumlah kolom sebaiknya mengikuti lebar layar.'),
        tulisUji(M('style.css'), 'Ganti `grid-template-columns` milik `.daftar` menjadi baris ini, lalu *Save*.', 'Artinya: buat kolom sebanyak yang muat, masing-masing minimal 200px.', '  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));', F.CSS3[3], async (h) => { const n = async (w) => { await h.lebar(w); return baris(await kartu(h))[0].length; }, a = await n(1100), b = await n(520), c = await n(360); h.butuh(a >= 3, `di layar lebar baru ${a} kolom.`); h.butuh(b === 2, `di lebar 520 seharusnya 2 kolom, sekarang ${b}.`); h.butuh(c === 1, `di lebar 360 seharusnya 1 kolom, sekarang ${c}.`); }),
      ],
      paham: 'Flexbox untuk satu arah, Grid untuk baris dan kolom. Keduanya sering dipakai bersama.',
      asli: ['Permainan Flexbox Froggy dan Grid Garden bagus untuk menghafal namanya.', 'Kode lama memakai `float` untuk tata letak. Anda tidak perlu mempelajarinya dulu.'],
    },
    {
      id: 'ponsel', judul: 'Tampilan ponsel', ringkas: 'Satu halaman yang pas di semua layar', url: laman(MENU),
      siap: proyek(MENU, { 'index.html': F.H4_TANPA, 'style.css': F.S4_LEBAR, ...F.GAMBAR }),
      langkah: [
        goLive('Halaman ini dibuat hanya untuk layar laptop.'),
        layar('ponsel', 'Ponsel', 'Ubah ukuran layar di Browser menjadi *Ponsel 360*.', 'Semuanya mengecil. Ponsel mengira halaman ini untuk layar selebar 980 piksel, lalu memperkecilnya supaya muat.'),
        tulisUji(M('index.html'), 'Di *VS Code*, buka `index.html`. Tambahkan baris ini di bawah `<meta charset>`, lalu *Save*.', 'Baris ini meminta ponsel memakai lebar layarnya yang sebenarnya. Tulisannya sekarang terbaca, tetapi halamannya jadi melebar ke samping.', '<meta name="viewport" content="width=device-width, initial-scale=1">', F.H3, async (h) => { h.butuh(/width=device-width/.test((await h.dok()).viewport ?? ''), 'meta viewport belum ada.'); }),
        tulisUji(M('style.css'), 'Perbaiki `style.css`: ganti `width: 960px` menjadi `max-width: 960px`, ubah kolom `.daftar` menjadi `1fr`, dan izinkan header turun baris. Lalu *Save*.', 'Mulai dari layar kecil dulu: satu kolom, semuanya bertumpuk. Ini disebut mobile first.', 'header,\nmain,\nfooter {\n  max-width: 960px;\n}\n\nheader {\n  flex-wrap: wrap;\n  gap: 8px 24px;\n}\n\n.daftar {\n  grid-template-columns: 1fr;\n}', F.S4_PONSEL, async (h) => { await muat(h, 360); await muat(h, 320); h.butuh(baris(await kartu(h))[0].length === 1, 'di ponsel seharusnya satu kolom.'); }),
        tulisUji(M('style.css'), 'Tambahkan media query di bagian bawah untuk layar yang lebih lebar, lalu *Save*.', 'Media query hanya berlaku kalau syaratnya terpenuhi. Di sini: mulai 600px dua kolom, mulai 900px tiga kolom.', F.S_MEDIA.trim(), F.S4_PONSEL + F.S_MEDIA, async (h) => { const n = async (w) => { await h.lebar(w); return baris(await kartu(h))[0].length; }, a = await n(360), b = await n(700), c = await n(1100); h.butuh(a === 1 && b === 2 && c >= 3, `jumlah kolom di lebar 360, 700, dan 1100 sekarang ${a}, ${b}, dan ${c}. Seharusnya 1, 2, dan 3.`); }),
        tulisUji(M('style.css'), 'Buat tombol dan tautan cukup besar untuk jari. Tambahkan di bagian bawah, lalu *Save*.', 'Ujung jari butuh sekitar 44 piksel. Huruf 16px di kolom isian juga mencegah iPhone memperbesar halaman sendiri.', F.S_SENTUH.trim(), F.S4_PONSEL + F.S_MEDIA + F.S_SENTUH, async (h) => { await h.lebar(360); for (const x of [...await h.ada('button'), ...await h.ada('nav a'), ...await h.ada('input,select')]) { h.butuh(x.h >= 43.5, `${x.nama || x.tag} baru setinggi ${Math.round(x.h)} piksel.`); h.butuh(x.tag === 'a' || px(x.g.fontSize) >= 16, `huruf di ${x.nama || x.tag} masih di bawah 16px.`); } await muat(h, 360); }),
        layar('tablet', 'Tablet', 'Bandingkan: ubah ukuran layar menjadi *Tablet 768*.', null),
        layar('laptop', 'Laptop', 'Lalu *Laptop 1280*.', 'Satu file CSS, tiga tampilan.'),
      ],
      paham: 'Mulai dari layar kecil, lalu tambahkan media query saat ruangnya cukup. Jangan pernah memakai lebar tetap yang lebih besar daripada ponsel.',
      asli: ['Di Chrome asli, tombol ukuran layar ada di DevTools (Ctrl+Shift+M).', 'Tetap coba di ponsel sungguhan sebelum terbit. Jari dan sinar matahari tidak bisa ditiru laptop.'],
    },
    {
      id: 'desain', judul: 'Meniru desain', ringkas: 'Dari gambar desain menjadi halaman yang sama persis', url: laman(PROMO), lebar: 360,
      siap: (S) => { proyek(PROMO, { 'index.html': F.kosong('Promo', ''), 'style.css': '' })(S); S.desain = 'promo'; },
      langkah: [
        bukaApp('desain', 'Desain', 'Di tempat kerja, desainer memberi Anda file Figma. Tugas Anda membuatnya menjadi kode.', 'figma'),
        { t: 'Klik *Judul* di gambar atau di daftar lapisan.', info: 'Di kanan muncul ukuran huruf, tinggi baris, dan warnanya. Anda tidak perlu menebak.', app: 'desain', ke: ['[data-daftar=judul]'], cek: sudah(/^desain:lapisan:judul/) },
        tulisUji(PROMO + '/index.html', 'Mulai dari isinya. Di *VS Code*, tulis ini di dalam `<body>` pada `index.html`, lalu *Save*.', 'Tulis HTML-nya sampai lengkap sebelum menyentuh CSS. Class di sini diberi nama sesuai lapisan di desain.', F.PROMO_ISI, F.H_PROMO, async (h) => { for (const s of ['.kartu', '.label', 'h1', '.isi', '.harga', '.tombol']) await h.ada(s, `elemen ${s} belum ada.`); }),
        tulisUji(PROMO + '/style.css', 'Sekarang huruf dan warnanya. Isi `style.css` dengan ini, lalu *Save*.', 'Setiap angka diambil dari panel kanan di aplikasi Desain.', F.PROMO_HURUF, F.PROMO_HURUF, async (h) => { const j = await h.satu('h1'); h.butuh(px(j.g.fontSize) === 28, `ukuran huruf judul ${j.g.fontSize}, di desain 28px.`); const t = await h.satu('.harga'); h.butuh(t.g.color === 'rgb(13, 107, 104)', 'warna harga belum sama dengan desain.'); }),
        { t: 'Kembali ke *Desain*, klik *Bandingkan dengan halaman saya*.', info: 'Hurufnya sudah sama, tetapi jarak dan kotaknya belum. Yang berbeda ditulis merah.', app: 'desain', ke: ['#ds-banding'], cek: sudah(/^desain:beda:/) },
        tulisUji(PROMO + '/style.css', 'Tambahkan jarak dan kotaknya di bagian bawah `style.css`, lalu *Save*.', null, F.PROMO_KOTAK.trim(), F.PROMO_HURUF + F.PROMO_KOTAK, async (h) => { const k = await h.satu('.kartu'); h.butuh(px(k.g.paddingTop) === 24 && px(k.g.borderTopLeftRadius) === 16, 'padding kartu seharusnya 24px dan radius 16px.'); const t = await h.satu('.tombol'); h.butuh(t.g.display === 'block', 'tombol belum selebar kartu. Pakai display: block.'); }),
        { t: 'Klik *Bandingkan dengan halaman saya* sekali lagi, sampai semua lapisan bertuliskan *sama*.', app: 'desain', ke: ['#ds-banding'], cek: sudah(/^desain:beda:0$/) },
      ],
      paham: 'Urutannya: isi dulu, lalu huruf dan warna, lalu jarak. Baca angkanya dari desain, jangan dikira-kira.',
      asli: ['Di Figma asli, ukuran dan warna muncul di panel kanan saat sebuah lapisan diklik. Jarak antarlapisan terlihat saat Anda menahan tombol Alt.', 'Desain biasanya hanya menggambar satu atau dua lebar layar. Lebar di antaranya Anda yang memikirkan.'],
    },
    {
      id: 'tantangan-tampilan', judul: 'Tantangan: halaman katering', ringkas: 'Membuat halaman dari nol, tanpa contoh kode', url: laman(RUMAH + '/katering'),
      siap: (S) => { proyek(RUMAH + '/katering', { 'index.html': '', 'style.css': '' })(S); },
      cerita: ['Bu Sari mulai menerima katering. Buatkan halamannya di `index.html` dan `style.css`, mulai dari file kosong.', 'Bentuk, warna, dan kata-katanya bebas. Yang penting syarat di bawah terpenuhi.'],
      kriteria: [
        { t: 'Halaman punya `title`, `lang="id"`, dan satu `h1`.', uji: async (h) => { const d = await h.dok(), j = await h.semua(P('heading', undefined, { tingkat: 1 })); h.butuh(d.judul, 'title masih kosong.'); h.butuh(d.bahasa === 'id', 'lang="id" di tag html belum ada.'); h.butuh(j.length === 1, `jumlah h1 sekarang ${j.length}.`); } },
        { t: 'Ada tiga paket di dalam daftar (`ul` dan `li`), masing-masing dengan judul dan harga yang diawali `Rp`.', uji: async (h) => { const l = (await h.semua(P('listitem'))).filter((x) => /Rp\s?\d/.test(x.teks)); h.butuh(l.length >= 3, `baru ada ${l.length} paket yang punya harga.`); h.butuh((await h.semua([{ peran: 'listitem' }, { peran: 'heading' }])).length >= 3, 'setiap paket butuh judul, misalnya h3.'); } },
        { t: 'Paketnya tiga kolom di layar 1280 dan satu kolom di layar 360.', uji: async (h) => { const n = async (w) => { await h.lebar(w); const l = (await h.semua(P('listitem'))).filter((x) => /Rp\s?\d/.test(x.teks)); h.butuh(l.length, 'paketnya belum ada.'); return baris(l)[0].length; }, a = await n(1280), b = await n(360); h.butuh(a === 3, `di layar 1280 sekarang ${a} kolom.`); h.butuh(b === 1, `di layar 360 sekarang ${b} kolom.`); } },
        { t: 'Ada formulir berisi *Nama*, *Nomor HP*, dan *Jumlah porsi* minimal 10. Semuanya wajib diisi.', uji: async (h) => { for (const n of ['Nama', 'HP', 'porsi']) { const x = await h.satu(label(n), `belum ada kolom dengan label "${n}".`); h.butuh('required' in x.atr, `kolom ${n} belum required.`); if (n === 'HP') h.butuh(x.atr.type === 'tel', 'kolom Nomor HP belum type="tel".'); if (n === 'porsi') h.butuh(x.atr.type === 'number' && x.atr.min === '10', 'kolom Jumlah porsi belum type="number" dengan min="10".'); } } },
        { t: 'Tidak ada yang melebar ke samping di layar 360, dan tombolnya setinggi minimal 44 piksel.', uji: async (h) => { h.butuh(h.viewport, 'meta viewport belum ada.'); await muat(h, 360); const b = await h.satu(P('button'), 'belum ada tombol.'); h.butuh(b.h >= 43.5, `tombolnya baru setinggi ${Math.round(b.h)} piksel.`); } },
        { t: 'Audit aksesibilitas tidak menemukan masalah.', uji: async (h) => { h.butuh((await h.dok()).teks, 'halamannya masih kosong.'); await akses(h); } },
      ],
      petunjuk: ['Ketik kerangkanya dulu: `<!DOCTYPE html>`, `html` dengan `lang`, `head` berisi charset, viewport, title, dan link ke style.css, lalu `body`. Lihat hasilnya dengan *Go Live*.', 'Untuk kolomnya, pakai `display: grid` di `ul`. Tanpa pengaturan lain hasilnya satu kolom. Tambahkan `@media (min-width: 800px)` untuk tiga kolom.', 'Setiap `label` butuh `for` yang sama dengan `id` kolomnya. Batas minimal ditulis `min="10"` di `type="number"`.'],
      jawaban: F.JAWAB_KATERING,
      paham: 'Anda baru saja membuat halaman utuh dari file kosong. Ini pekerjaan harian frontend developer.', asli: ['Simpan hasilnya. Halaman kecil seperti ini sudah bisa masuk portofolio.'],
    },

    // ==================== JAVASCRIPT ====================
    {
      id: 'data', judul: 'Array dan objek', ringkas: 'Menampilkan, mencari, dan menyaring menu dari data', url: laman(MENU),
      siap: proyek(MENU, { 'index.html': F.H_JS(), 'style.css': F.S_JS, 'script.js': '' }),
      langkah: [
        goLive('Halamannya sudah punya kolom pencarian, tetapi daftar menunya masih kosong. Anda yang akan mengisinya dengan JavaScript.'),
        { t: 'Klik *DevTools*, pilih *Console*, ketik `[18000, 15000, 4000].map((h) => h * 2)`, lalu Enter.', info: '`map` mengubah setiap isi array dan menghasilkan array baru. `(h) => h * 2` adalah fungsi yang dijalankan untuk tiap isi.', app: 'browser', ke: ['#dt-masuk', '#dt-tab [data-dt=console]', '#br-alat'], isi: { form: { '#dt-masuk': '[18000, 15000, 4000].map((h) => h * 2)' } }, cek: sudah(/^dt:hitung:.*\.map\(/) },
        { t: 'Sekarang `[18000, 15000, 4000].filter((h) => h < 16000)`.', info: '`filter` hanya menyimpan isi yang hasilnya true.', app: 'browser', ke: ['#dt-masuk', '#dt-tab [data-dt=console]', '#br-alat'], isi: { form: { '#dt-masuk': '[18000, 15000, 4000].filter((h) => h < 16000)' } }, cek: sudah(/^dt:hitung:.*\.filter\(/) },
        tulisUji(M('script.js'), 'Di *VS Code*, buka `script.js`, tulis ini, lalu *Save*.', 'Setiap menu adalah objek dengan nama, harga, dan jenis. `menu.map(kartu)` mengubah 6 objek menjadi 6 kartu.', F.J6[0], F.J6[0], async (h) => { bersih(h); await jumlahKartu(h, 6, 'saat dibuka'); }),
        tulisUji(M('script.js'), 'Rapikan harganya. Tambahkan fungsi `rupiah` di bawah data, lalu pakai di kartu: `harga.textContent = rupiah(m.harga);`. Kemudian *Save*.', '`toLocaleString("id-ID")` menambahkan titik ribuan sesuai kebiasaan Indonesia.', "const rupiah = (angka) => 'Rp' + angka.toLocaleString('id-ID');", F.J6[1], async (h) => { bersih(h); await ada(h, /Rp\s?18\.000/, 'harga nasi goreng belum tampil sebagai Rp18.000.'); }),
        tulisUji(M('script.js'), 'Aktifkan pencarian. Ganti baris terakhir dengan ini, tambahkan `const cari = document.querySelector(\'#cari\');` di atasnya, lalu *Save*.', 'Event `input` terjadi setiap kali isi kolom berubah. `toLowerCase` membuat ES dan es dianggap sama.', F.TAMPIL_CARI.trim(), F.J6[2], async (h) => { bersih(h); await h.isi('#cari', 'ES', 'kolom pencarian tidak ditemukan.'); await jumlahKartu(h, 2, 'saat mencari "ES"'); await h.isi('#cari', ''); await jumlahKartu(h, 6, 'setelah pencarian dikosongkan'); }),
        tulisUji(M('script.js'), 'Lengkapi dengan saringan jenis, urutan termurah, dan pesan kosong. Ganti fungsi `tampilkan`, lalu *Save*.', 'Dua `filter` disambung, lalu `toSorted` mengurutkan salinannya tanpa mengacak data asli.', F.TAMPIL.trim(), F.J6[3], async (h) => {
          bersih(h); await h.pilih('#jenis', 'minuman'); await jumlahKartu(h, 2, 'saat memilih Minuman'); await h.pilih('#jenis', ''); await h.centang('#murah', true); const r = await h.tunggu(async () => /^Es teh/.test((await h.semua('.kartu'))[0].teks)); h.butuh(r === true, 'kartu pertama seharusnya Es teh saat Termurah dulu dicentang.'); await h.centang('#murah', false); await h.isi('#cari', 'rendang'); await ada(h, /tidak ditemukan/i, 'pesan "Menu tidak ditemukan" belum muncul saat hasilnya kosong.');
        }),
      ],
      paham: 'Simpan data di array, lalu tampilkan dari sana. `map` untuk mengubah, `filter` untuk menyaring, `toSorted` untuk mengurutkan.',
      asli: ['Jangan menyusun HTML dengan menempel teks ke `innerHTML` kalau isinya dari pengguna. Pakai `textContent` seperti di sini. Alasannya ada di tugas XSS.', 'Dokumentasi yang paling sering dibuka developer adalah MDN.'],
    },
    {
      id: 'dom', judul: 'DOM dan event', ringkas: 'Keranjang dengan tombol tambah, kurangi, dan total', url: laman(MENU),
      siap: proyek(MENU, { 'index.html': F.H_JS(), 'style.css': F.S_JS, 'script.js': F.J6[3] }),
      langkah: [
        goLive(),
        tulisUji(M('index.html'), 'Siapkan tempatnya. Di `index.html`, tambahkan ini sebelum `</main>`, lalu *Save*.', '`output` adalah tag untuk hasil hitungan. Pembaca layar membacakannya saat isinya berubah.', F.H_KERANJANG.trim(), F.H_JS(F.H_KERANJANG), async (h) => { await h.ada(P('heading', 'Keranjang'), 'judul Keranjang belum ada.'); h.butuh((await h.semua('#total')).length && (await h.semua('#isi-keranjang')).length, 'id total atau isi-keranjang belum ada.'); }),
        tulisUji(M('script.js'), 'Di `script.js`, buat tombol Tambah di setiap kartu, lalu simpan pilihannya di array `keranjang`. Kode lengkapnya bisa diisikan, lalu *Save*.', 'Satu pendengar di `document` melayani semua tombol, termasuk yang dibuat belakangan. `closest` mencari tombol terdekat dari tempat yang diklik.', `// di dalam fungsi kartu\n${F.TOMBOL_TAMBAH.trim().replace(/^ {2}/gm, '')}\n\n// di bagian bawah\nlet keranjang = [];\n${F.TAMBAH}${F.GAMBAR_A}${F.DENGAR_A}`, F.J7[0], async (h) => { bersih(h); await h.klik(P('button', 'Tambah Nasi goreng'), 'tombol Tambah untuk Nasi goreng belum ada.'); await h.klik(P('button', 'Tambah Nasi goreng')); await h.klik(P('button', 'Tambah Es teh')); const r = await h.tunggu(async () => (await h.semua('#isi-keranjang li')).length === 2); h.butuh(r === true, 'menu yang sama seharusnya menambah jumlah, bukan membuat baris baru.'); h.butuh(/2/.test((await h.semua('#isi-keranjang li'))[0].teks), 'jumlah nasi goreng seharusnya 2.'); }),
        tulisUji(M('script.js'), 'Hitung totalnya di akhir fungsi `tampilkanKeranjang`, lalu *Save*.', '`reduce` merangkum seluruh array menjadi satu nilai. Di sini: mulai dari 0, lalu ditambah harga kali jumlah.', F.HITUNG.trim().replace(/^ {2}/gm, ''), F.J7[1], async (h) => { bersih(h); await ulangi(h, P('button', 'Tambah Nasi goreng'), 2); await h.klik(P('button', 'Tambah Es teh')); await ada(h, /Total:\s*Rp\s?40\.000/, 'dua nasi goreng dan satu es teh seharusnya Rp40.000.'); }),
        tulisUji(M('script.js'), 'Tambahkan tombol *Kurangi* dan *Hapus* di keranjang, lalu *Save*.', 'Polanya selalu sama: ubah datanya, lalu gambar ulang dari data. Jangan mengutak-atik tampilan satu per satu.', `${F.KURANGI.trim()}\n${F.GAMBAR_C()}${F.DENGAR_C}`, F.J7[2], async (h) => {
          bersih(h); await ulangi(h, P('button', 'Tambah Mie ayam'), 2); await h.klik(P('button', 'Tambah Es jeruk')); await h.klik(P('button', 'Kurangi Mie ayam'), 'tombol Kurangi untuk Mie ayam belum ada.'); await ada(h, /Total:\s*Rp\s?22\.000/, 'setelah dikurangi satu, totalnya seharusnya Rp22.000.'); await h.klik(P('button', 'Hapus Es jeruk'), 'tombol Hapus untuk Es jeruk belum ada.'); await ada(h, /Total:\s*Rp\s?15\.000/, 'setelah Es jeruk dihapus, totalnya seharusnya Rp15.000.'); await h.klik(P('button', 'Kurangi Mie ayam')); await ada(h, /Total:\s*Rp\s?0/, 'kalau jumlahnya habis, totalnya seharusnya Rp0.'); h.butuh(!(await h.semua('#isi-keranjang li')).length, 'baris dengan jumlah 0 seharusnya hilang.');
        }),
        halamanSendiri('Coba sendiri: klik *Tambah* di salah satu menu.', 'Lihat keranjang di bagian bawah halaman.', baru(/^klik:(Tambah|Kurangi|Hapus)/)),
      ],
      paham: 'Data berubah, tampilan digambar ulang. Cara berpikir ini juga yang dipakai React.',
      asli: ['Kalau tombol tidak bereaksi, buka Console dulu. Penyebab paling umum adalah salah ketik nama id.'],
    },
    {
      id: 'simpan', judul: 'Formulir dan localStorage', ringkas: 'Keranjang yang tidak hilang dan isian yang diperiksa', url: laman(MENU),
      siap: proyek(MENU, { 'index.html': F.H_JS(F.H_KERANJANG), 'style.css': F.S_JS, 'script.js': F.J7[2] }),
      langkah: [
        goLive('Kalau halaman ini dimuat ulang, keranjangnya kosong lagi. Sekarang kita perbaiki.'),
        tulisUji(M('script.js'), 'Di `script.js`, baca keranjang dari localStorage saat mulai, dan simpan di akhir `tampilkanKeranjang`. Panggil `tampilkanKeranjang();` di baris terakhir, lalu *Save*.', 'localStorage menyimpan teks di browser pengunjung. `JSON.stringify` mengubah array menjadi teks, `JSON.parse` mengembalikannya.', `${F.MUAT_A}\n// di akhir tampilkanKeranjang\n${F.SIMPAN.trim()}`, F.J8[0], async (h) => { bersih(h); await ulangi(h, P('button', 'Tambah Soto ayam'), 2); h.butuh(Object.keys(h.gudang).length, 'belum ada yang disimpan ke localStorage.'); await h.muatUlang(); await ada(h, /Total:\s*Rp\s?34\.000/, 'setelah halaman dimuat ulang, keranjangnya kosong lagi.'); }),
        halamanSendiri('Di *Browser*, klik *Tambah* di salah satu menu.', 'Setiap klik memanggil `tampilkanKeranjang`, yang sekarang juga menyimpan isinya.', baru(/^klik:Tambah/)),
        alatDt('simpanan', 'Klik *DevTools*, lalu pilih *Local Storage*.', 'Inilah isi yang tersimpan. Siapa pun yang memakai browser ini bisa melihatnya, jadi jangan simpan kata sandi di sini.', baru(/^dt:simpanan/)),
        tulisUji(M('script.js'), 'Isi localStorage bisa rusak atau ketinggalan zaman. Ganti baris `let keranjang` dengan ini, lalu *Save*.', 'Tanpa `try`, satu teks rusak membuat seluruh halaman berhenti bekerja.', F.MUAT_B, F.J8[1], async (h) => { await h.hitung("localStorage.setItem('keranjang', '{rusak')"); h.konsol.length = 0; await h.muatUlang(); bersih(h); await jumlahKartu(h, 6, 'dengan localStorage yang rusak'); await h.klik(P('button', 'Tambah Es teh')); await ada(h, /Total:\s*Rp\s?4\.000/, 'keranjang seharusnya tetap bisa dipakai.'); }),
        tulisUji(M('index.html'), 'Tambahkan formulir pesanan di `index.html` sebelum `</main>`, lalu *Save*.', '`novalidate` mematikan pesan bawaan browser, karena kita akan menulis pesan sendiri yang lebih jelas.', F.H_FORM8.trim(), F.H_JS(F.H_KERANJANG + F.H_FORM8), async (h) => { await h.ada(label('Nama'), 'kolom Nama belum ada.'); await h.ada(label('HP'), 'kolom Nomor HP belum ada.'); }),
        tulisUji(M('script.js'), 'Periksa isiannya. Tambahkan di bagian bawah `script.js`, lalu *Save*.', '`/^08\\d{8,11}$/` berarti: diawali 08, lalu 8 sampai 11 angka. Pesan yang baik memberi tahu cara memperbaikinya.', F.PERIKSA_A.trim() + '\n});', F.J8[2], async (h) => {
          bersih(h); await h.klik(P('button', 'Kirim pesanan')); await ada(h, /Nama wajib/i, 'pesan untuk nama kosong belum muncul.'); let n = await h.satu(label('Nama')); h.butuh(n.atr['aria-invalid'] === 'true', 'kolom yang salah belum ditandai aria-invalid.'); h.butuh(n.fokus, 'kursor belum dipindahkan ke kolom yang salah.'); await h.isi(label('Nama'), 'Sari'); await h.isi(label('HP'), '123'); await h.klik(P('button', 'Kirim pesanan')); await ada(h, /diawali 08/i, 'nomor 123 seharusnya ditolak.'); await tiada(h, /Nama wajib/i, 'pesan untuk nama seharusnya hilang setelah diisi.');
        }),
        tulisUji(M('script.js'), 'Selesaikan: tolak keranjang kosong, lalu tampilkan ucapan terima kasih. Tambahkan sebelum `});` yang terakhir, lalu *Save*.', null, F.PERIKSA_KIRIM.trim().replace(/^ {2}/gm, ''), F.J8[3], async (h) => {
          bersih(h); const kirim = async () => { await h.isi(label('Nama'), 'Sari'); await h.isi(label('HP'), '0812-3456-7890'); await h.klik(P('button', 'Kirim pesanan')); }; await kirim(); await ada(h, /masih kosong/i, 'pesanan dengan keranjang kosong seharusnya ditolak.'); await h.klik(P('button', 'Tambah Nasi goreng')); await kirim(); await ada(h, /Terima kasih, Sari.*Rp\s?18\.000/, 'ucapan terima kasih dengan nama dan total belum muncul.'); await ada(h, /Total:\s*Rp\s?0/, 'keranjang seharusnya kosong setelah pesanan terkirim.');
        }),
      ],
      paham: 'Periksa isian sebelum dikirim, jelaskan kesalahannya di dekat kolomnya, dan jangan percaya begitu saja pada data yang tersimpan.',
      asli: ['localStorage hanya ada di satu browser. Data yang penting tetap harus disimpan di server.', 'Pemeriksaan di browser demi kenyamanan. Pemeriksaan di server demi keamanan. Keduanya perlu.'],
    },
    {
      id: 'ambil', judul: 'Mengambil data dari API', ringkas: 'Tampilan saat memuat, gagal, dan kosong', url: 'http://localhost:3000',
      siap: (S) => { proyek(MENU, { 'public/index.html': F.H9, 'public/style.css': F.S_JS, 'public/script.js': '', 'server.js': F.SERVER_MENU }, false)(S); pasang(L(S), MENU, ['express']); },
      langkah: [
        ketik('node server.js', 'Di *Terminal*, jalankan servernya: `node server.js`.', 'Server kecil ini sudah jadi. Ia punya satu alamat data, yaitu /api/menu.', () => jalan()),
        kunjungi('http://localhost:3000/api/menu', 'Lihat datanya dulu: buka `http://localhost:3000/api/menu` di *Browser*.', 'Ini JSON, teks yang bentuknya mirip array dan objek JavaScript.', sudah(/^muat:200:http:\/\/localhost:3000\/api\/menu/)),
        kunjungi('http://localhost:3000', 'Sekarang buka `http://localhost:3000`. Daftarnya masih kosong.', null, sudah(/^muat:200:http:\/\/localhost:3000\/$/)),
        tulisUji(M('public/script.js'), 'Di *VS Code*, buka `public/script.js`, tulis ini, lalu *Save*.', '`fetch` meminta data. `await` berarti tunggu jawabannya sebelum lanjut ke baris berikut.', F.J9[0], F.J9[0], async (h) => { await jumlahKartu(h, 3, 'setelah data datang'); }),
        muatUlang('Di *Browser*, klik *Muat ulang*. Menunya muncul.', null, baru(/^muat:200:http:\/\/localhost:3000\/$/)),
        { t: 'Buka *DevTools*, tab *Network*, lalu ubah *No throttling* menjadi *Slow 4G*.', info: 'Internet Anda mungkin cepat, tetapi pengunjung belum tentu.', app: 'browser', ke: ['#dt-jaringan', '#dt-tab [data-dt=network]', '#br-alat'], isi: { form: { '#dt-jaringan': 'lambat' } }, cek: sudah(/^jaringan:lambat/) },
        muatUlang('Klik *Muat ulang* lagi. Selama menunggu, halamannya kosong tanpa penjelasan.', null, baru(/^muat:200:http:\/\/localhost:3000\/$/)),
        tulisUji(M('public/script.js'), 'Tampilkan pesan selama menunggu. Ubah `muatMenu` menjadi seperti ini, lalu *Save*.', 'Pengunjung mau menunggu kalau tahu sesuatu sedang terjadi.', F.J9[1].slice(F.J9[1].indexOf('async function')), F.J9[1], async (h) => { await jumlahKartu(h, 3, 'setelah data datang'); h.rute = (u) => (/\/api\/menu/.test(u) ? { terus: true, tunda: 500 } : null); await h.muatUlang(); await ada(h, /memuat/i, 'belum ada tulisan "Memuat" selama menunggu.'); await jumlahKartu(h, 3, 'setelah data datang'); await tiada(h, /memuat/i, 'tulisan "Memuat" seharusnya hilang setelah data datang.'); }),
        { t: 'Sekarang ubah jaringannya menjadi *Offline*, lalu lihat Console setelah memuat ulang halaman.', info: 'Di dunia nyata, server bisa mati dan sinyal bisa hilang. Halaman Anda harus tetap menjelaskan apa yang terjadi.', app: 'browser', ke: ['#dt-jaringan', '#dt-tab [data-dt=network]', '#br-alat'], isi: { form: { '#dt-jaringan': 'putus' } }, cek: sudah(/^jaringan:putus/) },
        tulisUji(M('public/script.js'), 'Tangani kegagalan dan sediakan tombol *Coba lagi*. Ganti bagian bawahnya, lalu *Save*.', '`fetch` tidak menganggap status 500 sebagai kegagalan. Karena itu `jawaban.ok` harus diperiksa sendiri.', F.J9[2].slice(F.J9[2].indexOf('async function')), F.J9[2], async (h) => {
          let rusak = { status: 500, isi: '{}' }; h.rute = (u) => (/\/api\/menu/.test(u) ? rusak : null); await h.muatUlang(); await ada(h, /gagal/i, 'saat server menjawab 500, pesan gagal belum muncul.'); await h.ada(P('button', 'Coba lagi'), 'tombol Coba lagi belum muncul.'); rusak = null; await h.klik(P('button', 'Coba lagi')); await jumlahKartu(h, 3, 'setelah Coba lagi diklik'); await tiada(h, /gagal/i, 'pesan gagal seharusnya hilang setelah berhasil.'); rusak = { gagal: 'ERR_FAILED' }; await h.muatUlang(); await ada(h, /gagal/i, 'saat koneksi putus, pesan gagal belum muncul.');
        }),
        tulisUji(M('public/script.js'), 'Satu keadaan lagi: datanya berhasil diambil, tetapi kosong. Ganti `status.textContent = \'\';` setelah menampilkan kartu, lalu *Save*.', null, "status.textContent = menu.length === 0 ? 'Belum ada menu hari ini.' : '';", F.J9[3], async (h) => { h.rute = (u) => (/\/api\/menu/.test(u) ? { status: 200, isi: '[]' } : null); await h.muatUlang(); await ada(h, /belum ada|kosong/i, 'saat datanya kosong, belum ada penjelasan.'); }),
      ],
      paham: 'Setiap data dari internet punya empat keadaan: memuat, berhasil, kosong, dan gagal. Rancang keempatnya.',
      asli: ['Pilihan Slow 4G dan Offline ada di tempat yang sama di Chrome asli.', 'Kalau alamat API berbeda dari alamat halaman, server harus mengizinkannya lewat CORS.'],
    },
    {
      id: 'tantangan-js', judul: 'Tantangan: belanja dapur', ringkas: 'Daftar belanja yang tersimpan, dari file kosong', url: laman(RUMAH + '/belanja'),
      siap: (S) => { proyek(RUMAH + '/belanja', { 'index.html': F.kosong('Belanja dapur', '', { js: 'script.js' }), 'style.css': '', 'script.js': '' })(S); },
      cerita: ['Setiap pagi Bu Sari mencatat bahan yang harus dibeli. Buatkan aplikasinya: tambah bahan, centang kalau sudah dibeli, dan jangan sampai hilang.'],
      kriteria: [
        { t: 'Ada kolom *Nama bahan* dan tombol *Tambah*. Bahan yang ditambahkan muncul di dalam daftar, dan kolomnya kosong lagi.', uji: async (h) => { await tambahBahan(h, 'Beras'); await tambahBahan(h, 'Telur'); const l = await h.semua(P('listitem')); h.butuh(l.length === 2 && /Beras/.test(l[0].teks), 'bahan yang ditambahkan belum muncul di dalam li.'); h.butuh((await h.satu(label('Nama bahan'))).nilai === '', 'kolomnya belum kosong lagi.'); } },
        { t: 'Nama kosong atau hanya spasi ditolak dengan pesan berisi kata *wajib*.', uji: async (h) => { await tambahBahan(h, '   '); await ada(h, /wajib/i, 'pesannya belum muncul.'); h.butuh(!(await h.semua(P('listitem'))).length, 'nama kosong seharusnya tidak masuk daftar.'); } },
        { t: 'Setiap bahan punya kotak centang, dan ada hitungan seperti *1 dari 3 sudah dibeli*.', uji: async (h) => { for (const b of ['Beras', 'Telur', 'Gula']) await tambahBahan(h, b); await h.centang([{ peran: 'listitem' }, { saring: 'Telur' }, { peran: 'checkbox' }], true, 'kotak centang di dalam li belum ada.'); await ada(h, /1 dari 3/, 'hitungannya belum 1 dari 3.'); } },
        { t: 'Ada tombol *Hapus* di setiap bahan.', uji: async (h) => { for (const b of ['Beras', 'Telur']) await tambahBahan(h, b); await h.klik([{ peran: 'listitem' }, { saring: 'Beras' }, { peran: 'button', nama: 'Hapus' }], 'tombol Hapus belum ada.'); const r = await h.tunggu(async () => { const l = await h.semua(P('listitem')); return l.length === 1 && /Telur/.test(l[0].teks); }); h.butuh(r === true, 'yang terhapus seharusnya hanya Beras.'); } },
        { t: 'Ada kotak centang *Hanya yang belum dibeli* yang menyembunyikan bahan yang sudah dicentang.', uji: async (h) => { for (const b of ['Beras', 'Telur']) await tambahBahan(h, b); await h.centang([{ peran: 'listitem' }, { saring: 'Telur' }, { peran: 'checkbox' }], true, 'kotak centang di dalam li belum ada.'); await h.centang(label('belum dibeli'), true, 'kotak centang "Hanya yang belum dibeli" belum ada.'); const r = await h.tunggu(async () => { const l = (await h.semua(P('listitem'))).filter((x) => x.tampak); return l.length === 1 && /Beras/.test(l[0].teks); }); h.butuh(r === true, 'Telur seharusnya tersembunyi.'); } },
        { t: 'Daftar dan centangnya tetap ada setelah halaman dimuat ulang.', uji: async (h) => { for (const b of ['Beras', 'Telur']) await tambahBahan(h, b); await h.centang([{ peran: 'listitem' }, { saring: 'Telur' }, { peran: 'checkbox' }], true, 'kotak centang di dalam li belum ada.'); await h.muatUlang(); await ada(h, /Beras[\s\S]*Telur/, 'daftarnya hilang setelah dimuat ulang.'); h.butuh((await h.satu([{ peran: 'listitem' }, { saring: 'Telur' }, { peran: 'checkbox' }])).centang, 'centangnya hilang setelah dimuat ulang.'); } },
        { t: 'Nama seperti `<b>Gula</b>` tampil apa adanya, bukan menjadi huruf tebal.', uji: async (h) => { await tambahBahan(h, '<b>Gula</b>'); await ada(h, /<b>Gula<\/b>/, 'tulisannya berubah menjadi HTML. Pakai textContent atau append, bukan innerHTML.'); } },
      ],
      petunjuk: ['Simpan semuanya di satu array: `[{ nama: "Beras", sudah: false }]`. Buat satu fungsi `tampilkan()` yang menggambar ulang daftarnya dari array itu.', 'Alur setiap tombol sama: ubah arraynya, panggil `tampilkan()`. Di akhir `tampilkan()`, simpan arraynya ke localStorage.', 'Taruh kotak centang dan nama bahan di dalam satu `label`, dan semuanya di dalam `li`. Hitungannya `belanja.filter((b) => b.sudah).length`.'],
      jawaban: F.JAWAB_BELANJA,
      paham: 'Tambah, tampilkan, ubah, hapus, simpan. Hampir semua aplikasi adalah variasi dari lima hal ini.', asli: ['Aplikasi daftar tugas seperti ini sering dipakai sebagai latihan saat melamar kerja.'],
    },

    // ==================== REACT ====================
    {
      id: 'komponen', judul: 'Vite dan komponen React', ringkas: 'Membuat proyek React pertama', url: 'http://localhost:5173',
      siap: (S) => { S.cwdAwal = null; S.ekstensi = ['eslint']; folder(L(S), RUMAH + '/proyek-lain'); delete L(S).berkas[RUMAH + '/proyek-lain']; },
      langkah: [
        ketik('npm create vite@latest warung-react -- --template react', 'Di *Terminal*, buat proyeknya: `npm create vite@latest warung-react -- --template react`.', 'Vite menyiapkan kerangka proyek dan menjalankannya saat Anda bekerja. React adalah pustaka untuk menyusun tampilan dari komponen.', (S) => baca(L(S), V('package.json')) !== null),
        ketik('cd warung-react && npm install', 'Masuk dan pasang paketnya: `cd warung-react && npm install`.', null, (S) => !!Mesin.versiDi(L(S), VITE, 'react')),
        ketik('code .', 'Buka foldernya di VS Code: `code .`.', 'Titik berarti folder ini.', (S) => S.kerja.jalur === VITE),
        ketik('npm run dev', 'Kembali ke *Terminal*, jalankan: `npm run dev`.', 'Server pengembangan Vite hidup di port 5173. Biarkan tetap jalan.', () => jalan(5173)),
        kunjungi('http://localhost:5173', 'Buka `http://localhost:5173` di *Browser*, lalu coba tombolnya.', null, sudah(/^muat:200:http:\/\/localhost:5173/)),
        tulisUji(V('src/App.jsx'), 'Di *VS Code*, buka `src/App.jsx`, ganti isinya dengan ini, lalu *Save*.', 'Komponen adalah fungsi yang mengembalikan tampilan. Tulisan mirip HTML itu bernama JSX.', F.R_APP1, F.R_APP1, async (h) => { h.butuh(!h.galat, h.galat?.message); await ada(h, /Warung Bu Sari/, 'judul Warung Bu Sari belum tampil.'); }),
        { ...buatFile(V('src/data.js'), 'Data dipisah dari tampilan, supaya mudah diganti dengan API nanti.') },
        tulisFile(V('src/data.js'), 'Isi `src/data.js` dengan ini, lalu *Save*.', '`export` membuat isinya bisa dipakai file lain.', F.R_DATA, /export const menu[\s\S]*export const rupiah/),
        buatFile(V('src/KartuMenu.jsx')),
        tulisFile(V('src/KartuMenu.jsx'), 'Isi dengan komponen kartu, lalu *Save*.', '`{ menu }` adalah props, yaitu bahan yang dikirim dari luar. Kurung kurawal di JSX berisi JavaScript. `class` ditulis `className`.', F.R_KARTU(false), /export default function KartuMenu[\s\S]*menu\.nama/),
        tulisFile(V('src/App.css'), 'Ganti isi `src/App.css`, lalu *Save*.', null, F.R_CSS, /\.daftar\s*{[\s\S]*grid/),
        tulisUji(V('src/App.jsx'), 'Pakai kartunya di `src/App.jsx`, lalu *Save*.', 'Satu komponen dipakai enam kali. `key` membantu React mengenali tiap baris, jadi isinya harus unik.', F.R_APP2, F.R_APP2, async (h) => { h.butuh(!h.galat, h.galat?.message); await jumlahKartu(h, 6, 'di halaman'); await ada(h, /Rp\s?18\.000/, 'harganya belum tampil.'); bersih(h); }),
        ketik('npm run build', 'Terakhir, buka tab terminal baru (*+*), lalu buat versi siap terbit: `npm run build`.', 'Vite menyatukan dan mengecilkan semua file ke folder `dist`. Folder itulah yang diunggah ke internet.', sudah(/^vite:build/)),
      ],
      paham: 'Proyek React adalah kumpulan komponen kecil. Data masuk lewat props, tampilan keluar sebagai JSX.',
      asli: ['Di komputer asli, perubahan muncul tanpa memuat ulang halaman (hot reload). Lab ini memuat ulang halamannya.', 'React di lab ini React sungguhan. Vite-nya tiruan, tetapi perintah dan strukturnya sama.'],
    },
    {
      id: 'state', judul: 'State, props, dan efek', ringkas: 'Keranjang yang sama, kali ini dengan React', url: 'http://localhost:5173',
      siap: (S) => { siapVite(S, VITE, false, { 'src/App.jsx': F.R_APP2, 'src/App.css': F.R_CSS, 'src/data.js': F.R_DATA, 'src/KartuMenu.jsx': F.R_KARTU(false) }); },
      langkah: [
        ketik('npm run dev', 'Di *Terminal*, jalankan: `npm run dev`.', null, () => jalan(5173)),
        kunjungi('http://localhost:5173', 'Buka `http://localhost:5173` di *Browser*.', null, sudah(/^muat:200:http:\/\/localhost:5173/)),
        tulisUji(V('src/App.jsx'), 'Tambahkan pencarian di `src/App.jsx`, lalu *Save*.', '`useState` memberi nilai dan cara mengubahnya. Setiap kali `setCari` dipanggil, React menggambar ulang. Anda tidak perlu menyentuh DOM.', F.R_CARI, F.R_CARI, async (h) => { h.butuh(!h.galat, h.galat?.message); bersih(h); await h.isi(label('Cari'), 'es', 'kolom Cari menu belum ada.'); await jumlahKartu(h, 2, 'saat mencari "es"'); await h.isi(label('Cari'), 'rendang'); await ada(h, /tidak ditemukan/i, 'pesan saat hasilnya kosong belum ada.'); }),
        tulisFile(V('src/KartuMenu.jsx'), 'Di `src/KartuMenu.jsx`, tambahkan tombol yang memanggil `onTambah`, lalu *Save*.', 'Kartu tidak menyimpan keranjang. Ia hanya memberi tahu induknya bahwa tombolnya diklik. Data turun lewat props, kabar naik lewat fungsi.', F.R_KARTU(true), /onTambah/),
        buatFile(V('src/Keranjang.jsx')),
        tulisFile(V('src/Keranjang.jsx'), 'Isi komponen keranjangnya, lalu *Save*.', 'Total tidak disimpan di state, karena bisa dihitung dari isi keranjang. Semakin sedikit state, semakin sedikit bug.', F.R_KERANJANG, /export default function Keranjang[\s\S]*reduce/),
        tulisUji(V('src/App.jsx'), 'Simpan isi keranjang di `App`, karena kartu dan keranjang sama-sama membutuhkannya. Lalu *Save*.', '`{ ...lama, [id]: ... }` membuat objek baru. State di React tidak boleh diubah langsung, karena React membandingkan yang lama dengan yang baru.', F.R_KER1, F.R_KER1, async (h) => { h.butuh(!h.galat, h.galat?.message); bersih(h); await ulangi(h, P('button', 'Tambah Nasi goreng'), 2, 'tombol Tambah Nasi goreng belum ada.'); await h.klik(P('button', 'Tambah Es teh')); await ada(h, /Total:\s*Rp\s?40\.000/, 'dua nasi goreng dan satu es teh seharusnya Rp40.000.'); await h.klik(P('button', 'Kurangi Es teh'), 'tombol Kurangi Es teh belum ada.'); await ada(h, /Total:\s*Rp\s?36\.000/, 'setelah es teh dikurangi, totalnya seharusnya Rp36.000.'); }),
        tulisUji(V('src/App.jsx'), 'Terakhir, simpan keranjang ke localStorage dengan `useEffect`, lalu *Save*.', '`useEffect` dijalankan setelah tampilan digambar. `[isi]` berarti: hanya kalau `isi` berubah.', F.R_KER2, F.R_KER2, async (h) => { h.butuh(!h.galat, h.galat?.message); await h.klik(P('button', 'Tambah Soto ayam'), 'tombol Tambah Soto ayam belum ada.'); await ada(h, /Total:\s*Rp\s?17\.000/, 'totalnya belum benar.'); await h.muatUlang(); await ada(h, /Total:\s*Rp\s?17\.000/, 'keranjangnya hilang setelah dimuat ulang.'); bersih(h); }),
        halamanSendiri('Coba sendiri di *Browser*: klik *Tambah* beberapa kali.', null, baru(/^klik:(Tambah|Kurangi)/)),
      ],
      paham: 'Simpan state di induk terdekat yang membutuhkannya. Hitung sisanya dari state itu.',
      asli: ['Selama pengembangan, React StrictMode menjalankan efek dua kali untuk membantu menemukan kesalahan. Di versi jadi hanya sekali.', '`useEffect` untuk urusan di luar React, seperti penyimpanan dan jaringan. Untuk menghitung nilai, cukup hitung biasa.'],
    },
    {
      id: 'typescript', judul: 'TypeScript', ringkas: 'Salah ketik ketahuan sebelum kodenya dijalankan', url: 'http://localhost:5173',
      siap: (S) => { siapVite(S, TS, true, { 'src/App.tsx': F.T_APP, 'src/App.css': F.R_CSS, 'src/data.ts': F.T_DATA0, 'src/KartuMenu.tsx': F.T_KARTU0 }); },
      langkah: [
        ketik('npm run dev', 'Di *Terminal*, jalankan: `npm run dev`.', 'Proyek ini memakai template react-ts. Filenya berakhiran `.tsx` dan `.ts`.', () => jalan(5173)),
        kunjungi('http://localhost:5173', 'Buka `http://localhost:5173`. Halamannya kosong, dan ada error di *Console*.', 'Ada satu salah ketik di kode. JavaScript baru protes setelah dijalankan, dan pesannya tidak menunjuk penyebabnya.', sudah(/^muat:200:http:\/\/localhost:5173/)),
        buatFile(T('src/tipe.ts')),
        tulisFile(T('src/tipe.ts'), 'Jelaskan bentuk datanya di `src/tipe.ts`, lalu *Save*.', '`interface` adalah daftar isi sebuah objek. `Jenis` hanya boleh berisi salah satu dari tiga kata itu.', F.T_TIPE, /interface Menu[\s\S]*harga: number/),
        tulisFile(T('src/KartuMenu.tsx'), 'Ganti `any` di `src/KartuMenu.tsx` dengan tipe yang benar, lalu *Save*.', '`any` berarti "terserah apa saja", jadi TypeScript berhenti memeriksa. Setelah diganti, perhatikan angka masalah di bilah bawah.', F.T_KARTU1, /\}: Props\)/),
        { t: 'Klik tulisan *masalah* di bilah bawah VS Code untuk melihat daftarnya.', info: 'Ada dua. Pertama, `hrga`, yang ditebak maksudnya `harga`. Kedua, data menu belum punya tipe, jadi isinya belum dijamin cocok. Semua ini ketahuan tanpa menjalankan program.', app: 'kode', ke: ['#ks-hitung'], cek: (S) => S.kode.panel === 'masalah' },
        tulisUji(T('src/KartuMenu.tsx'), 'Perbaiki `menu.hrga` menjadi `menu.harga`, lalu *Save*.', null, '<p>{rupiah(menu.harga)}</p>', F.T_KARTU2, async (h, S) => { h.butuh(!h.galat, h.galat?.message); await jumlahKartu(h, 6, 'di halaman'); await ada(h, /Rp\s?18\.000/, 'harganya belum tampil.'); void S; }),
        tulisFile(T('src/data.ts'), 'Beri tipe pada datanya, sekaligus coba kesalahan lain: tulis `cemilan`. Lalu *Save*.', 'Kata yang tidak ada di daftar `Jenis` langsung ditandai.', F.T_DATA_SALAH, /Menu\[\][\s\S]*'cemilan'/),
        ketik('npx tsc -b', 'Buka tab terminal baru (*+*), lalu periksa semuanya: `npx tsc -b`.', 'Perintah ini juga dijalankan oleh `npm run build`, jadi kode yang salah tidak bisa ikut terbit.', sudah(/^tsc:[1-9]/)),
        tulisFile(T('src/data.ts'), 'Kembalikan `cemilan` menjadi `camilan`, lalu *Save*.', null, "{ id: 4, nama: 'Pisang goreng', harga: 8000, jenis: 'camilan' },", null, () => F.T_DATA, { cek: isiFile(T('src/data.ts'), (x) => /Menu\[\]/.test(x) && !/cemilan/.test(x)) }),
        ketik('npx tsc -b', 'Jalankan lagi: `npx tsc -b`. Tidak ada keluaran berarti tidak ada kesalahan.', null, baru(/^tsc:0/)),
      ],
      paham: 'Tipe adalah catatan yang diperiksa mesin. Tulis bentuk datanya sekali, lalu TypeScript menjaganya di semua file.',
      asli: ['Pemeriksa TypeScript di lab ini asli, versi 5.9. Versi terbaru saat lab ini dibuat adalah 7, dengan aturan dasar yang sama.', 'Sebagian besar lowongan React meminta TypeScript. Mulailah dari props dan data, sisanya menyusul.'],
    },
    {
      id: 'tantangan-react', judul: 'Tantangan: kasir', ringkas: 'Pesanan, diskon, dan kembalian dengan React', url: 'http://localhost:5173',
      siap: (S) => { siapVite(S, RUMAH + '/kasir', false, { 'src/App.jsx': F.KASIR_AWAL, 'src/data.js': F.R_DATA, 'src/App.css': '' }); },
      cerita: ['Bu Sari butuh kasir sederhana. Data menu dan fungsi `rupiah` sudah ada di `src/data.js`.', 'Jalankan `npm run dev` di *Terminal* dulu, karena syaratnya diperiksa di `http://localhost:5173`.'],
      kriteria: [
        { t: 'Setiap menu punya tombol berisi nama dan harganya.', uji: async (h) => { h.butuh(!h.galat, h.galat?.message); const b = (await h.semua(P('button'))).filter((x) => /Rp\s?\d/.test(x.nama)); h.butuh(b.length === 6, `baru ada ${b.length} tombol menu dari 6.`); } },
        { t: 'Mengklik menu menambah pesanan. Jumlahnya terlihat, misalnya *2 x Es teh*.', uji: async (h) => { await ulangi(h, P('button', 'Es teh'), 2, 'tombol Es teh belum ada.'); await ada(h, /2\s*[x×]?\s*Es teh|Es teh\s*[x×(:]+\s*2/i, 'jumlahnya belum tampil, misalnya "2 x Es teh".'); } },
        { t: 'Ada tulisan *Total* yang benar. Belanja Rp100.000 atau lebih mendapat diskon 10%.', uji: async (h) => { await h.klik(P('button', 'Mie ayam'), 'tombol Mie ayam belum ada.'); await ada(h, /Total:?\s*Rp\s?15\.000/, 'satu mie ayam seharusnya Rp15.000.'); await ulangi(h, P('button', 'Nasi goreng'), 5, 'tombol Nasi goreng belum ada.'); await ada(h, /Total:?\s*Rp\s?94\.500/, 'belanja Rp105.000 seharusnya menjadi Rp94.500 setelah diskon.'); } },
        { t: 'Ada kolom *Uang diterima*. Tombol *Bayar* tidak bisa diklik sampai uangnya cukup.', uji: async (h) => { const b = await h.satu(P('button', 'Bayar'), 'tombol Bayar belum ada.'); h.butuh(b.mati, 'tombol Bayar seharusnya mati saat belum ada pesanan.'); await h.klik(P('button', 'Nasi goreng')); await h.isi(label('Uang'), '10000', 'kolom Uang diterima belum ada.'); h.butuh((await h.satu(P('button', 'Bayar'))).mati, 'uang Rp10.000 belum cukup untuk Rp18.000.'); await h.isi(label('Uang'), '18000'); const r = await h.tunggu(async () => !(await h.satu(P('button', 'Bayar'))).mati); h.butuh(r === true, 'uang pas seharusnya bisa dibayar.'); } },
        { t: '*Kembalian* tampil dengan benar.', uji: async (h) => { await h.klik(P('button', 'Nasi goreng'), 'tombol Nasi goreng belum ada.'); await h.isi(label('Uang'), '50000', 'kolom Uang diterima belum ada.'); await ada(h, /Kembalian:?\s*Rp\s?32\.000/, 'kembalian dari Rp50.000 untuk Rp18.000 seharusnya Rp32.000.'); } },
        { t: 'Setelah *Bayar* diklik, pesanan dan uangnya kosong lagi.', uji: async (h) => { await h.klik(P('button', 'Nasi goreng'), 'tombol Nasi goreng belum ada.'); await h.isi(label('Uang'), '20000', 'kolom Uang diterima belum ada.'); await h.klik(P('button', 'Bayar'), 'tombol Bayar belum ada.'); await tiada(h, /Total:?\s*Rp\s?18\.000/, 'pesanannya belum kosong.'); h.butuh((await h.satu(label('Uang'))).nilai === '', 'kolom uangnya belum kosong.'); } },
        { t: 'Ada minimal dua komponen lain di file `.jsx` terpisah, dan tidak ada error di Console.', uji: async (h, S) => { const n = Object.keys(Mesin.petaFile(L(S), RUMAH + '/kasir/src')).filter((j) => /\.jsx$/.test(j) && !/\/(main|App)\.jsx$/.test(j)); h.butuh(n.length >= 2, `baru ada ${n.length} komponen selain App.`); await h.klik(P('button', 'Es teh'), 'tombol Es teh belum ada.'); bersih(h); } },
      ],
      petunjuk: ['State yang dibutuhkan hanya dua: isi pesanan, misalnya `{ 1: 2, 5: 1 }`, dan uang yang diterima.', 'Total, diskon, dan kembalian dihitung biasa di dalam komponen, tanpa `useState`. Diskonnya: `jumlah >= 100000 ? jumlah * 0.1 : 0`.', 'Tombolnya: `<button disabled={!cukup} onClick={bayar}>`. Komponen yang mudah dipisah adalah tombol menu dan struk.'],
      jawaban: F.JAWAB_KASIR,
      paham: 'Dua state, sisanya perhitungan. Kalau sebuah nilai bisa dihitung, jangan disimpan.', asli: ['Di aplikasi kasir sungguhan, total tetap dihitung ulang oleh server.'],
    },

    // ==================== SIAP KERJA ====================
    {
      id: 'akses', judul: 'Aksesibilitas dan kecepatan', ringkas: 'Halaman yang bisa dipakai semua orang dan cepat dibuka', url: laman(MENU),
      siap: (S) => { proyek(MENU, { 'index.html': F.AKSES.html0, 'style.css': F.AKSES.css0, 'script.js': F.AKSES.js, ...Object.fromEntries(Object.entries(F.GAMBAR).map(([j, x]) => [j, F.gemuk(x)])) })(S); pasang(L(S), MENU, [], { dev: ['svgo'] }); },
      langkah: [
        goLive('Halaman ini terlihat baik-baik saja. Lihat apa yang ditemukan audit.'),
        alatDt('audit', 'Klik *DevTools*, pilih *Audit*, lalu klik *Periksa halaman ini*.', 'Setiap temuan menunjukkan elemen penyebabnya. Kita perbaiki satu per satu.', sudah(/^audit:/), ['#dt-audit']),
        tulisUji(M('index.html'), 'Perbaiki `index.html`: tambahkan `lang="id"`, `alt` di gambar, `label` untuk kolom cari, dan ganti `<div class="tombol">` menjadi `<button>`. Lalu *Save*.', 'Dua hal terakhir tidak ditemukan audit. Sebuah `div` mirip tombol, tetapi tidak bisa dipilih dengan Tab. Petunjuk abu-abu di dalam kolom hilang saat orang mulai mengetik. Karena itu audit otomatis tidak cukup.', '<html lang="id">\n\n<label for="cari">Cari menu</label>\n<input id="cari">\n<button class="tombol">Cari</button>\n\n<img src="gambar/es-teh.svg" alt="Es teh">', F.AKSES.html1, async (h) => { h.butuh((await h.semua(P('button', 'Cari'))).length, 'Cari belum menjadi button.'); h.butuh((await h.semua('label')).length, 'kolom cari belum punya label.'); await akses(h, ['html-has-lang', 'html-lang-valid', 'image-alt', 'label', 'button-name']); }),
        tulisUji(M('style.css'), 'Di `style.css`, gelapkan warna `.redup` dan tampilkan kembali garis fokus. Lalu *Save*.', 'Orang yang tidak memakai mouse berpindah dengan tombol Tab. Tanpa garis fokus, mereka tidak tahu sedang berada di mana.', '.redup {\n  color: #4a6462;\n}\n\n:focus-visible {\n  outline: 3px solid var(--aksen);\n  outline-offset: 2px;\n}', F.AKSES.css1, async (h) => { await akses(h, ['color-contrast']); await h.tekan('Tab'); await h.tekan('Tab'); const f = (await h.dok()).fokus; h.butuh(f?.tag === 'button', 'dengan dua kali Tab, seharusnya tombol Cari yang terpilih.'); h.butuh(f.g.outlineStyle !== 'none' && px(f.g.outlineWidth) >= 2, 'garis fokus di tombol Cari belum terlihat.'); }),
        tulisUji(M('index.html'), 'Sekarang kecepatannya. Tambahkan `defer` di `<script>`, `width` dan `height` di semua gambar, dan `loading="lazy"` di gambar paling bawah. Lalu *Save*.', 'Dengan ukuran yang ditulis di HTML, browser menyiapkan tempatnya sejak awal, sehingga isi halaman tidak melompat saat gambar datang.', '<script src="script.js" defer></script>\n\n<img src="gambar/es-teh.svg" alt="Es teh" width="160" height="120">\n\n<img src="gambar/pisang-goreng.svg" alt="Pisang goreng" width="160" height="120" loading="lazy">', F.AKSES.html2, async (h) => { const g = await h.ada('img', 'gambarnya tidak ditemukan.'); h.butuh(g.every((x) => x.atr.width && x.atr.height), 'ada gambar yang belum punya width dan height.'); h.butuh(g.at(-1).atr.loading === 'lazy', 'gambar paling bawah belum loading="lazy".'); h.butuh(/<script[^>]*\b(defer|type="?module)/.test(h.html), 'script-nya belum memakai defer.'); }),
        ketik('npx svgo gambar', 'Gambarnya terlalu berat. Di *Terminal*, rampingkan: `npx svgo gambar`.', 'File dari aplikasi desain membawa banyak catatan yang tidak pernah ditampilkan. SVGO membuangnya.', sudah(/^svgo:/)),
        alatDt('audit', 'Muat ulang halaman, lalu jalankan *Audit* sekali lagi.', null, sudah(/^audit:0:0/), ['#dt-audit']),
      ],
      paham: 'Halaman yang baik bisa dipakai dengan keyboard, terbaca jelas, dan tidak membuat orang menunggu.',
      asli: ['Coba sendiri: tekan Tab di situs yang sering Anda buka, dan lihat apakah Anda selalu tahu posisi Anda.', 'Foto sebaiknya disimpan sebagai WebP atau AVIF, dengan ukuran sesuai tempatnya.', 'Chrome DevTools punya Lighthouse, yang juga memakai axe-core dan memberi nilai kecepatan.'],
    },
    {
      id: 'portofolio', judul: 'Uji halaman dan portofolio', ringkas: 'Diuji dengan Playwright, terbit di GitHub Pages', url: laman(PORTO),
      siap: (S) => { proyek(PORTO, { 'index.html': F.PORTO('siswa@contoh.test'), 'style.css': F.PORTO_CSS, '.gitignore': 'node_modules/\ntest-results/\n', 'playwright.config.js': F.PW_CONFIG })(S); pasang(L(S), PORTO, []); S.identitas = { name: 'Siswa', email: 'siswa@warung.test' }; },
      langkah: [
        tulisUji(O('index.html'), 'Ini portofolio Anda. Di *VS Code*, buka `index.html`, ganti `Siswa` di dalam `h1` dengan nama Anda, lalu *Save*.', null, null, F.PORTO('siswa@contoh.test').replace('<h1>Siswa</h1>', '<h1>Siswa Warung</h1>'), async (h) => { const j = await h.satu(P('heading', undefined, { tingkat: 1 }), 'h1 tidak ditemukan.'); h.butuh(j.teks && j.teks !== 'Siswa', 'h1 masih bertuliskan Siswa.'); }),
        goLive('Server ini juga yang akan dikunjungi oleh penguji otomatis.'),
        ketik('npm install -D @playwright/test && npx playwright install', 'Di *Terminal*, pasang alat ujinya: `npm install -D @playwright/test && npx playwright install`.', 'Playwright membuka browser sungguhan dan memakainya seperti pengunjung: mengklik, mengetik, lalu memeriksa hasilnya.', sudah(/^pw:pasang/)),
        buatFile(O('tests/portofolio.spec.js')),
        tulisFile(O('tests/portofolio.spec.js'), 'Tulis tiga pengujian ini, lalu *Save*.', 'Elemen dicari lewat peran dan namanya, seperti cara orang mencarinya. Jadi uji ini juga menjaga aksesibilitas.', F.PW_TES, /getByRole[\s\S]*mailto/),
        ketik('npx playwright test', 'Jalankan: `npx playwright test`. Satu akan gagal.', 'Baca pesannya: apa yang diharapkan, apa yang didapat, dan di baris berapa. Tautan emailnya lupa diawali `mailto:`.', sudah(/^pw:\d+:[1-9]/)),
        tulisUji(O('index.html'), 'Di `index.html`, ganti `href="siswa@contoh.test"` menjadi `href="mailto:siswa@contoh.test"`, lalu *Save*.', null, '<a href="mailto:siswa@contoh.test">Kirim email</a>', null, async (h) => { const a = await h.satu(P('link', 'email'), 'tautan Kirim email tidak ditemukan.'); h.butuh(/^mailto:.+@.+/.test(a.atr.href), 'alamatnya belum diawali mailto:.'); }, { isi: { editor: { mesin: 'laptop', jalur: O('index.html'), kode: (x) => x.replace('href="siswa@', 'href="mailto:siswa@') } } }),
        ketik('npx playwright test', 'Jalankan lagi: `npx playwright test`.', null, baru(/^pw:3:0/)),
        ketik('git init && git add . && git commit -m "Portofolio pertama"', 'Semua lulus. Simpan versinya: `git init && git add . && git commit -m "Portofolio pertama"`.', null, (S) => { const g = Git.cari(S, L(S), PORTO); return !!g && !!Git.kepalaHash(g.R); }),
        bukaApp('github', 'GitHub', null),
        klikGh('Klik *New repository*.', ['#gh-baru'], null, (S) => !!gh(S, 'portofolio') || !!document.getElementById('gh-nama')),
        klikGh('Ketik nama `portofolio`, lalu klik *Create repository*.', ['#gh-buat'], null, (S) => !!gh(S, 'portofolio'), { '#gh-nama': 'portofolio' }),
        ketik('git remote add origin https://github.com/siswa/portofolio.git && git push -u origin main', 'Hubungkan dan kirim: `git remote add origin https://github.com/siswa/portofolio.git && git push -u origin main`.', null, sudah(/^git:push:main/)),
        klikGh('Di *GitHub*, buka *Settings*. Pada bagian GitHub Pages, pilih `main`, lalu klik *Save*.', ['#gh-pages-simpan', '[data-gh-tab=atur]', '[data-repo]'], 'GitHub Pages menerbitkan isi repositori sebagai situs, gratis.', (S) => gh(S, 'portofolio')?.pages?.cabang === 'main', { '#gh-pages-cabang': 'main' }),
        kunjungi('https://siswa.github.io/portofolio/', 'Buka `https://siswa.github.io/portofolio/` di *Browser*. Portofolio Anda sudah terbit.', null, sudah(/^muat:200:https:\/\/siswa\.github\.io\/portofolio/)),
      ],
      paham: 'Tulis, uji, simpan, terbitkan. Mulai sekarang, setiap `git push` ke main memperbarui situsnya.',
      asli: ['Ulangi dengan akun GitHub Anda sendiri. Alamatnya menjadi `https://namaanda.github.io/portofolio/`, biasanya aktif dalam beberapa menit.', 'Di akun gratis, GitHub Pages butuh repositori publik. Jangan menaruh kunci rahasia di sana.', 'Tiga proyek kecil yang selesai lebih berguna daripada satu proyek besar yang belum jadi.'],
    },
    {
      id: 'tantangan-akhir', judul: 'Tantangan akhir: reservasi meja', ringkas: 'Dari file kosong sampai teruji dan terbit', url: laman(RUMAH + '/reservasi'),
      siap: (S) => { proyek(RUMAH + '/reservasi', { 'index.html': '', 'style.css': '', 'script.js': '', '.gitignore': 'node_modules/\ntest-results/\n', 'playwright.config.js': F.PW_CONFIG })(S); pasang(L(S), RUMAH + '/reservasi', [], { dev: ['@playwright/test'] }); tulis(L(S), RUMAH + '/.cache/ms-playwright/chromium', ''); S.identitas = { name: 'Siswa', email: 'siswa@warung.test' }; },
      cerita: ['Pelanggan ingin memesan meja lewat ponsel. Kerjakan semuanya sendiri: halaman, pemeriksaan isian, pengujian, sampai terbit.', 'Foldernya `~/reservasi`. Playwright sudah terpasang dan menguji alamat Live Server, jadi klik *Go Live* sebelum menjalankan `npx playwright test`.'],
      kriteria: [
        { t: 'Ada formulir dengan *Nama*, *Tanggal*, *Jumlah orang*, dan tombol *Pesan meja*.', uji: async (h) => { for (const n of ['Nama', 'Tanggal', 'Jumlah orang']) await h.ada(label(n), `belum ada kolom dengan label "${n}".`); h.butuh((await h.satu(label('Tanggal'))).atr.type === 'date', 'kolom Tanggal belum type="date".'); await h.ada(P('button', 'Pesan meja'), 'tombol Pesan meja belum ada.'); } },
        { t: 'Nama kosong, tanggal kosong, dan jumlah di luar 1 sampai 12 ditolak dengan pesan di elemen ber-`role="alert"`.', uji: async (h) => { const coba = async (n, t, o, p) => { await h.isi(label('Nama'), n, 'kolom Nama belum ada.'); await h.isi(label('Tanggal'), t, 'kolom Tanggal belum ada.'); await h.isi(label('Jumlah orang'), o, 'kolom Jumlah orang belum ada.'); await h.klik(P('button', 'Pesan meja'), 'tombol Pesan meja belum ada.'); const r = await h.tunggu(async () => (await h.semua(P('alert'))).some((x) => x.teks.trim())); h.butuh(r === true, p); }; await coba('', '2030-01-15', '4', 'nama kosong belum ditolak.'); await h.muatUlang(); await coba('Sari', '', '4', 'tanggal kosong belum ditolak.'); await h.muatUlang(); await coba('Sari', '2030-01-15', '20', 'jumlah 20 belum ditolak.'); } },
        { t: 'Kalau semuanya benar, muncul konfirmasi yang menyebut nama dan jumlah orang di elemen ber-`role="status"`.', uji: async (h) => { await h.isi(label('Nama'), 'Sari', 'kolom Nama belum ada.'); await h.isi(label('Tanggal'), '2030-01-15', 'kolom Tanggal belum ada.'); await h.isi(label('Jumlah orang'), '4', 'kolom Jumlah orang belum ada.'); await h.klik(P('button', 'Pesan meja'), 'tombol Pesan meja belum ada.'); const r = await h.tunggu(async () => (await h.semua(P('status'))).some((x) => /Sari/.test(x.teks) && /4/.test(x.teks))); h.butuh(r === true, 'konfirmasinya belum muncul.'); bersih(h); } },
        { t: 'Pas di layar 360, dan audit aksesibilitas tidak menemukan masalah.', uji: async (h) => { h.butuh((await h.dok()).teks, 'halamannya masih kosong.'); h.butuh(h.viewport, 'meta viewport belum ada.'); await muat(h, 360); await akses(h); } },
        { t: 'Ada minimal tiga pengujian di folder `tests`, dan semuanya lulus.', url: null, uji: async (h, S) => { const x = S.jejak.filter((j) => /^pw:\d+:\d+/.test(j)).at(-1)?.split(':').map(Number); h.butuh(x, 'jalankan npx playwright test di Terminal.'); h.butuh(x[2] === 0, `masih ada ${x[2]} pengujian yang gagal.`); h.butuh(x[1] >= 3, `baru ada ${x[1]} pengujian yang lulus.`); } },
        { t: 'Halamannya terbit di `https://siswa.github.io/reservasi/`.', url: null, uji: async (h) => { await h.buka('https://siswa.github.io/reservasi/'); h.butuh(h.status === 200, 'alamat itu belum berisi situs. Push repositorinya, lalu aktifkan GitHub Pages di Settings.'); await h.ada(P('button', 'Pesan meja'), 'versi yang terbit belum berisi formulirnya. Commit dan push lagi.'); } },
      ],
      petunjuk: ['Kerjakan berurutan: HTML, CSS, JavaScript, pengujian, lalu GitHub. Jangan pindah sebelum yang satu selesai.', 'Siapkan dua paragraf kosong di HTML: `<p id="galat" role="alert"></p>` dan `<p id="hasil" role="status"></p>`. Pakai `novalidate` di form supaya pesannya dari Anda.', 'Untuk menerbitkan, ulangi langkah di tugas Portofolio: `git init`, `git add .`, `git commit`, buat repositori `reservasi`, `git push`, lalu Settings dan GitHub Pages.'],
      jawaban: F.JAWAB_RESERVASI,
      paham: 'Halaman yang rapi, teruji, dan terbit, semuanya buatan sendiri. Anda siap mengerjakan proyek sungguhan.', asli: ['Langkah berikutnya: kerjakan lagi proyek ini di komputer Anda, dengan akun GitHub Anda sendiri.', 'Setelah itu, pelajari satu kerangka yang lebih lengkap seperti Next.js, atau lanjut ke jalur full-stack di lab ini.'],
    },
  ];

  async function tambahBahan(h, n) { await h.isi(label('Nama bahan'), n, 'kolom Nama bahan belum ada.'); await h.klik({ peran: 'button', nama: 'Tambah' }, 'tombol Tambah belum ada.'); }
  function siapVite(S, d, ts, isi) { const K = Alat.kerangka(Mesin.ujung(d), ts), X = L(S), tersisa = { ...K, ...isi }; delete tersisa['src/assets/vite.svg']; file(X, d, tersisa); const p = JSON.parse(K['package.json']); for (const n of Object.keys({ ...p.dependencies, ...p.devDependencies })) Mesin.pasangPaket(X, d, n, Mesin.KATALOG[n][0]); Mesin.kunciPaket(X, d, p); diFolder(S, d); }

  Lab.TUGAS.push(...TUGAS.map((t) => ({ tingkat: 'Frontend', ...t, ...(t.kriteria ? { langkah: [{ t: t.cerita[0], app: 'kode', kriteria: true }] } : {}) })));
  const tingkat = (n) => Lab.TUGAS.filter((t) => t.tingkat === n).map((t) => t.id);
  Lab.JALUR = {
    lengkap: { nama: 'Full-stack', bagian: Lab.TINGKAT.map(([n, k]) => [n, k, tingkat(n)]) },
    frontend: { nama: 'Frontend', bagian: [
      ['Pemanasan', 'Dua tugas dasar sebelum mulai.', ['html', 'css-js']],
      ['Tampilan', 'HTML dan CSS sampai pas di semua layar.', ['semantik', 'kotak', 'tataletak', 'ponsel', 'desain', 'tantangan-tampilan']],
      ['JavaScript', 'Halaman yang bereaksi dan mengambil data.', ['data', 'dom', 'simpan', 'ambil', 'tantangan-js']],
      ['React', 'Cara kerja yang dipakai di banyak tim.', ['komponen', 'state', 'typescript', 'tantangan-react']],
      ['Kerja tim', 'Git, GitHub, bug, dan keamanan halaman.', ['git', 'github', 'debug', 'xss']],
      ['Siap kerja', 'Teruji, cepat, dan terbit.', ['akses', 'portofolio', 'tantangan-akhir']],
    ] },
  };
  void sejak;
})();
