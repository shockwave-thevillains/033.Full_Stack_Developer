# Warung Full-Stack

Peta belajar full-stack developer dari nol, dalam bahasa Indonesia. Satu warung dipakai sebagai perumpamaan: ruang depan = frontend, loket = API, dapur = backend, gudang = database.

## Membuka

Buka `index.html` di browser. Tidak ada yang perlu dipasang.

## Isi halaman

1. **Simulasi**: ikuti satu pesanan dari klik sampai tersimpan di database dan kembali, lengkap dengan kodenya. Ada tiga skenario masalah: isian kosong, server mati, database bermasalah.
2. **Gambaran besar**: tugas, tempat berjalan, dan alat untuk tiap bagian.
3. **Lab latihan** (`lab.html`): tiruan desktop Linux dengan Terminal, Editor, Browser, Berkas, MySQL, dan Domain. Ada 8 tugas berpandu, dari HTML dasar sampai domain dan HTTPS.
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
| `lab-tugas.js` | Isi 8 tugas: petunjuk, kode contoh, dan syarat selesai |
| `lab-mesin.js` | Sistem berkas, terminal, MySQL, Nginx, dan DNS tiruan |
| `lab.js` | Jendela, aplikasi, dan panel petunjuk |

Untuk menambah topik, ubah `TAHAP` di `konten.js`. Tambahkan topik baru di akhir daftar `topik`, karena centang disimpan menurut urutannya.

## Batas lab

Lab meniru perintah yang dipakai di tugas, bukan seluruh Linux. `node server.js` dikenali dari pola kodenya, tidak benar-benar dijalankan. Ketik `help` di Terminal untuk daftar perintah.
