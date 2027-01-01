# Warung Full-Stack

Peta belajar full-stack developer dari nol, dalam bahasa Indonesia. Satu warung dipakai sebagai perumpamaan: ruang depan = frontend, loket = API, dapur = backend, gudang = database.

## Membuka

Buka `index.html` di browser. Tidak ada yang perlu dipasang.

## Isi halaman

1. **Simulasi**: ikuti satu pesanan dari klik sampai tersimpan di database dan kembali, lengkap dengan kodenya. Ada tiga skenario masalah: isian kosong, server mati, database bermasalah.
2. **Gambaran besar**: tugas, tempat berjalan, dan alat untuk tiap bagian.
3. **Lab latihan** (`lab.html`): tiruan desktop Ubuntu dengan VS Code, Terminal, Browser dan DevTools, Berkas, MySQL, Klien API, GitHub, Docker, Pemindai, Pemantau, dan Domain. Ada aplikasi Desain untuk latihan meniru rancangan. Jalur **Frontend** berisi 24 tugas (HTML, CSS, JavaScript, React, TypeScript, aksesibilitas, dan portofolio, termasuk empat tantangan). Jalur **Full-stack** berisi 21 tugas dari pemula sampai keamanan. Enam tugas dipakai di kedua jalur.
4. **Peta belajar**: 10 tahap dengan daftar centang, satu proyek yang terus berkembang, dan tanda siap lanjut.
5. **Coba menulis kode**: editor HTML dengan hasil langsung.

Centang dan kode disimpan di `localStorage` browser Anda.

## Berkas

| Berkas | Isi |
| --- | --- |
| `index.html` | Susunan halaman dan gambar warung (SVG) |
| `style.css` | Tampilan |
| `konten.js` | Semua materi: langkah simulasi, tahap belajar, tautan |
| `app.js` | Logika simulasi, centang, dan editor |
| `lab.html`, `lab.css` | Desktop tiruan dan tampilannya |
| `lab.js` | Desktop: jendela, dock, daftar aplikasi, browser, terminal, dan panel petunjuk |
| `lab-kode.js` | VS Code tiruan |
| `lab-app.js` | MySQL, Klien API, GitHub, Docker, Pemindai, Pemantau, Domain |
| `lab-tugas.js`, `lab-mahir.js` | Isi tugas: petunjuk, alasan, dan syarat selesai |
| `lab-depan.js`, `lab-contoh-depan.js` | Tugas, tantangan, dan kode contoh jalur Frontend, serta susunan jalur (`Lab.JALUR`) |
| `lab-halaman.js` | Merakit halaman latihan dan memeriksanya dengan memakainya seperti pengunjung |
| `lab-vite.js` | Vite, TypeScript, Playwright, SVGO, dan audit halaman |
| `lab-desain.js` | Aplikasi Desain |
| `pustaka/` | React, Sucrase, TypeScript, dan axe-core, dimuat hanya saat dipakai. Cara membuatnya ada di `pustaka/buat.mjs` |
| `lab-contoh.js` | Kode contoh yang dipakai di tugas |
| `lab-mesin.js` | Sistem berkas, perintah terminal, jaringan, npm, Nginx, DNS, dan Docker |
| `lab-node.js` | Menjalankan kode Node.js dan Express di dalam bingkai terpisah |
| `lab-sql.js` | Pembaca perintah SQL |
| `lab-git.js` | Git, GitHub, Actions, dan gitleaks |
| `lab-waf.js` | ModSecurity dan aturan CRS |

Untuk menambah topik, ubah `TAHAP` di `konten.js`. Tambahkan topik baru di akhir daftar `topik`, karena centang disimpan menurut urutannya.

Untuk menambah tugas full-stack, tambahkan satu objek di `lab-tugas.js` atau `lab-mahir.js`. Bentuk langkahnya dijelaskan di bagian atas `lab-tugas.js`. Tugas frontend ditambahkan di `lab-depan.js`, lalu id-nya dimasukkan ke `Lab.JALUR`. Cantumkan juga id-nya di `index.html` dan `konten.js`.

## Batas lab

Semuanya berjalan di browser dan tidak ada yang terkirim ke luar.

- **Sungguhan:** kode `server.js` benar-benar dijalankan, dan perintah SQL benar-benar dibaca. Hasil 75 perintah SQL sudah dicocokkan dengan MySQL 8.0, dan 37 permintaan WAF dengan ModSecurity 3 dan CRS 3.3.5.
- **Sungguhan di jalur Frontend:** React 19, pemeriksa TypeScript 5.9, dan axe-core. Kode React, TypeScript, dan pengujian Playwright di tugas sudah dijalankan dengan alat aslinya.
- **Tiruan di jalur Frontend:** Vite memuat ulang halaman, bukan hot reload. Playwright hanya mengenal perintah yang umum. Temuan kecepatan di Audit memakai beberapa aturan sederhana, bukan pengukuran.
- **Tiruan:** Ubuntu, Git, GitHub, Docker, Nginx, npm, dan paket seperti Express, helmet, dan bcryptjs ditulis ulang seperlunya untuk tugas. Yang tersedia hanya sebagian dari aslinya. Hash bcrypt hanya meniru bentuknya.
- **Aplikasi di `~/warung-rentan`** sengaja dibuat berlubang. Jangan dipakai sebagai contoh.

Ketik `help` di Terminal untuk daftar perintah.
