// Menggerakkan halaman. Isi pelajaran ada di konten.js.
{
  const $ = (id) => document.getElementById(id);

  // localStorage bisa diblokir browser, jadi halaman harus tetap jalan tanpanya.
  const ingatan = {
    baca(kunci, cadangan) {
      try { return JSON.parse(localStorage.getItem(kunci)) ?? cadangan; } catch { return cadangan; }
    },
    tulis(kunci, nilai) {
      try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch { /* lanjut tanpa menyimpan */ }
    },
  };

  const buat = (tag, teks, kelas) => {
    const el = document.createElement(tag);
    if (teks !== undefined) el.textContent = teks;
    if (kelas) el.className = kelas;
    return el;
  };

  // ---------- Simulasi ----------
  const adegan = $('adegan');
  const svg = adegan.querySelector('svg');
  const form = $('form-pesan');
  const pusat = { depan: 200, dapur: 600, gudang: 1000 };

  let pesanan = [{ id: 1, menu: 'Nasi goreng', jumlah: 1 }]; // yang sudah selesai sebelumnya
  let skenario = 'normal';
  let data = { menu: 'Es teh', jumlah: 2 };
  let langkah = 0;
  let pewaktu = null;

  const idBaru = () => pesanan.length + 1;
  const daftarLangkah = () => LANGKAH[skenario];

  // Di layar sempit warung lebih lebar dari layar: geser ke ruang yang sedang aktif.
  function geser() {
    const lebar = svg.getBoundingClientRect().width;
    const sisa = lebar - adegan.clientWidth;
    const tuju = pusat[adegan.dataset.aktif] * lebar / 1200 - adegan.clientWidth / 2;
    svg.style.transform = sisa > 0 ? `translateX(${-Math.min(sisa, Math.max(0, tuju))}px)` : '';
  }

  function gambar() {
    const semua = daftarLangkah();
    const l = semua[langkah];

    Object.assign(adegan.dataset, {
      aktif: l.ruang, pelayan: l.bawaP ?? '', koki: l.bawaK ?? '',
      hidangan: l.hidangan ? 'ya' : '', skenario,
    });
    $('pelayan').style.transform = `translateX(${l.p}px)`;
    $('koki').style.transform = `translateX(${l.k}px)`;
    geser();

    $('titik').replaceChildren(...semua.map((_, i) => {
      const li = buat('li', undefined, i < langkah ? 'lewat' : i === langkah ? `kini ${l.rusak ? 'rusak' : ''}` : '');
      li.setAttribute('aria-label', `Langkah ${i + 1} dari ${semua.length}`);
      if (i === langkah) li.setAttribute('aria-current', 'step');
      return li;
    }));

    document.querySelector('.penjelasan').classList.toggle('rusak', !!l.rusak);
    $('lokasi').textContent = `Langkah ${langkah + 1} dari ${semua.length}. ${l.lokasi}`;
    $('judul').textContent = l.judul;
    $('warung').textContent = l.warung;
    $('teknis').textContent = l.teknis;
    $('nama-kode').textContent = l.nama;
    $('kode').textContent = l.kode(data, idBaru());

    const baru = { id: idBaru(), ...data };
    const diTabel = l.simpan ? [...pesanan, baru] : pesanan;
    const diLayar = l.tampil ? [...pesanan, baru] : pesanan;
    $('tabel').replaceChildren(...diTabel.map((p) => {
      const tr = buat('tr', undefined, p === baru ? 'baru' : '');
      tr.append(buat('td', p.id), buat('td', p.menu), buat('td', p.jumlah));
      return tr;
    }));
    $('daftar').replaceChildren(...diLayar.map((p) => buat('li', `${p.jumlah} × ${p.menu}`, p === baru ? 'baru' : '')));
    $('pesan-error').textContent = l.error ?? '';

    $('mundur').disabled = langkah === 0;
    $('maju').textContent = langkah === semua.length - 1 ? 'Ulangi dari awal' : 'Langkah berikutnya';
  }

  function berhenti() {
    clearInterval(pewaktu);
    pewaktu = null;
    $('putar').textContent = 'Putar otomatis';
    $('putar').setAttribute('aria-pressed', 'false');
  }

  // Memulai putaran baru. Pesanan yang sudah tersimpan tetap ada di tabel.
  function mulai() {
    if (daftarLangkah()[langkah].simpan) pesanan = [...pesanan, { id: idBaru(), ...data }].slice(-50);
    langkah = 0;
  }

  function bacaForm() {
    data = { menu: form.menu.value.trim(), jumlah: Number(form.jumlah.value) };
  }

  function pilihSkenario(nama) {
    mulai();
    skenario = nama;
    document.querySelector(`[name=skenario][value=${nama}]`).checked = true;
    if (nama === 'kosong') form.menu.value = '';
    else if (!form.menu.value.trim()) form.menu.value = 'Es teh';
    if (!(Number.isInteger(Number(form.jumlah.value)) && Number(form.jumlah.value) >= 1)) form.jumlah.value = 1;
    bacaForm();
  }

  function maju() {
    if (langkah < daftarLangkah().length - 1) langkah++;
    else { mulai(); bacaForm(); pilihSkenario(data.menu ? (skenario === 'kosong' ? 'normal' : skenario) : 'kosong'); }
    gambar();
  }

  $('maju').addEventListener('click', () => { berhenti(); maju(); });
  $('mundur').addEventListener('click', () => { berhenti(); langkah--; gambar(); });
  $('putar').addEventListener('click', () => {
    if (pewaktu) return berhenti();
    if (langkah === daftarLangkah().length - 1) maju();
    $('putar').textContent = 'Jeda';
    $('putar').setAttribute('aria-pressed', 'true');
    pewaktu = setInterval(() => {
      maju();
      if (langkah === daftarLangkah().length - 1) berhenti();
    }, 5000);
  });
  $('skenario').addEventListener('change', (e) => { berhenti(); pilihSkenario(e.target.value); gambar(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    berhenti();
    const n = Number(form.jumlah.value);
    const kosong = !form.menu.value.trim() || !Number.isInteger(n) || n < 1;
    const isi = [form.menu.value, form.jumlah.value];
    pilihSkenario(kosong ? 'kosong' : skenario === 'kosong' ? 'normal' : skenario);
    [form.menu.value, form.jumlah.value] = isi;
    bacaForm();
    langkah = 1; // tombol sudah ditekan, jadi langsung ke pengiriman
    gambar();
  });
  const pengamat = new ResizeObserver(geser);
  pengamat.observe(adegan);

  // ---------- Gambaran besar ----------
  $('tiga').replaceChildren(...BAGIAN.map((b) => {
    const kartu = buat('article');
    const dl = buat('dl');
    for (const [k, v] of [['Tugas', b.tugas], ['Berjalan', b.tempat], ['Alat', b.alat]]) dl.append(buat('dt', k), buat('dd', v));
    kartu.append(buat('h3', b.nama), buat('div', b.warung), dl);
    return kartu;
  }));

  // ---------- Peta belajar ----------
  const KUNCI = 'warung-centang';
  let centang = new Set(ingatan.baca(KUNCI, []));
  const total = TAHAP.reduce((n, t) => n + t.topik.length, 0);
  const kunciTopik = (t, i) => `${t.id}-${i}`;
  const selesai = (t) => t.topik.filter((_, i) => centang.has(kunciTopik(t, i))).length;

  function hitung() {
    let n = 0;
    for (const t of TAHAP) {
      const s = selesai(t);
      n += s;
      const d = $(`tahap-${t.id}`);
      d.querySelector('.hit').textContent = s === t.topik.length ? 'Selesai' : `${s} dari ${t.topik.length}`;
      d.classList.toggle('beres', s === t.topik.length);
    }
    $('angka').textContent = n;
    $('dari').textContent = `dari ${total} topik selesai`;
    $('isi-bar').style.width = `${n / total * 100}%`;
    $('hapus').hidden = n === 0;
  }

  $('tahap').replaceChildren(...TAHAP.map((t, nomor) => {
    const d = buat('details');
    d.id = `tahap-${t.id}`;
    const s = buat('summary');
    const nama = buat('div');
    nama.append(buat('h3', t.judul), buat('p', t.ringkas));
    s.append(buat('b', nomor + 1), nama, buat('span', '', 'hit'));

    const kiri = buat('div');
    kiri.append(buat('h4', 'Yang dipelajari'), ...t.topik.map((teks, i) => {
      const label = buat('label');
      const kotak = buat('input');
      kotak.type = 'checkbox';
      kotak.id = kunciTopik(t, i);
      kotak.checked = centang.has(kotak.id);
      label.append(kotak, buat('span', teks));
      return label;
    }));

    const latihan = buat('div', undefined, 'latihan');
    latihan.append(...(t.lab ?? []).map((id) => {
      const a = buat('a', TUGAS_LAB[id], 'ke-lab');
      a.href = `lab.html#tugas-${id}`;
      return a;
    }));
    const kanan = buat('div');
    const ul = buat('ul');
    ul.append(...t.sumber.map(([teks, url]) => {
      const li = buat('li');
      const a = buat('a', teks);
      a.href = url;
      li.append(a);
      return li;
    }));
    kanan.append(buat('h4', 'Kerjakan di proyek warung'), buat('p', t.proyek), buat('h4', 'Lanjut kalau'), buat('p', t.siap), buat('h4', 'Latihan di lab'), latihan, buat('h4', 'Sumber belajar'), ul);

    const rinci = buat('div', undefined, 'rinci');
    rinci.append(kiri, kanan);
    d.append(s, rinci);
    return d;
  }));

  $('tahap').addEventListener('change', (e) => {
    if (e.target.checked) centang.add(e.target.id); else centang.delete(e.target.id);
    ingatan.tulis(KUNCI, [...centang]);
    hitung();
  });

  // Hapus centang butuh dua kali tekan supaya kemajuan tidak hilang karena salah sentuh.
  let yakin = false;
  const batalHapus = () => { yakin = false; $('hapus').textContent = 'Hapus centang'; };
  $('hapus').addEventListener('click', () => {
    if (!yakin) { yakin = true; $('hapus').textContent = 'Tekan lagi untuk menghapus'; return; }
    centang = new Set();
    ingatan.tulis(KUNCI, []);
    $('tahap').querySelectorAll('input').forEach((k) => { k.checked = false; });
    batalHapus();
    hitung();
  });
  $('hapus').addEventListener('blur', batalHapus);

  const berikut = TAHAP.find((t) => selesai(t) < t.topik.length);
  if (berikut) $(`tahap-${berikut.id}`).open = true;

  // ---------- Editor ----------
  const sumber = $('sumber');
  const tampilkan = () => { $('hasil').srcdoc = sumber.value; };
  sumber.value = ingatan.baca('warung-kode', KODE_AWAL);
  let tunda;
  sumber.addEventListener('input', () => {
    clearTimeout(tunda);
    tunda = setTimeout(() => { tampilkan(); ingatan.tulis('warung-kode', sumber.value); }, 250);
  });
  $('ulang').addEventListener('click', () => {
    clearTimeout(tunda);
    sumber.value = KODE_AWAL;
    ingatan.tulis('warung-kode', KODE_AWAL);
    tampilkan();
  });

  hitung();
  tampilkan();
  gambar();
}
