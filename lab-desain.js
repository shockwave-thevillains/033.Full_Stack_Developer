// Aplikasi Desain (seperti Figma): menampilkan desain yang harus ditiru, lalu membandingkannya dengan halaman siswa.
// Ukuran di desain diambil dari halaman acuan yang benar-benar digambar browser ini, jadi selalu bisa dicapai.
const AplikasiDesain = (A) => {
  const { $, buat, tombol } = A; let ukuran = null, kunci = null, pilih = null, hasil = null;
  const D = () => ContohDepan.DESAIN[A.S.desain] ?? null, px = (v) => Math.round(parseFloat(v) * 10) / 10 || 0;
  const hex = (c) => { const m = c.match(/[\d.]+/g)?.map(Number); return !m || m[3] === 0 ? 'transparan' : '#' + m.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); };
  const sisi = (g, p) => { const v = ['Top', 'Right', 'Bottom', 'Left'].map((s) => px(g[p + s])); return v.every((x) => x === v[0]) ? v[0] + 'px' : v[0] === v[2] && v[1] === v[3] ? `${v[0]}px ${v[1]}px` : v.map((x) => x + 'px').join(' '); };
  // Sifat yang ditampilkan dan dibandingkan. Jarak atas diukur dari lapisan sebelumnya, supaya satu kesalahan tidak merembet ke bawah.
  function sifat(L, u) {
    const e = u[L.id]; if (!e) return null; const g = e.g, h = {}, d = L.dari && u[L.dari];
    if (d) h['Jarak ke ' + D().lapisan.find((x) => x.id === L.dari).nama] = Math.round(e.y - d.y - (L.dalam ? 0 : d.h)) + 'px'; if (L.lihat.includes('lebar')) h.Lebar = Math.round(e.w) + 'px'; if (L.lihat.includes('tinggi')) h.Tinggi = Math.round(e.h) + 'px';
    if (L.lihat.includes('huruf')) Object.assign(h, { 'Ukuran huruf': px(g.fontSize) + 'px', 'Tebal huruf': g.fontWeight, 'Tinggi baris': g.lineHeight === 'normal' ? 'normal' : px(g.lineHeight) + 'px', 'Warna huruf': hex(g.color) });
    if (L.lihat.includes('kotak')) Object.assign(h, { Latar: hex(g.backgroundColor), 'Padding': sisi(g, 'padding'), 'Sudut (radius)': px(g.borderTopLeftRadius) + 'px' }); return h;
  }
  const ukur = async (T) => { const h = {}; for (const L of D().lapisan) h[L.id] = (await T.semua(L.cari)).find((x) => x.tampak) ?? null; return h; };
  const acuan = async () => { if (kunci === A.S.desain) return ukuran; const T = Halaman.penguji(A.S, { lebar: D().lebar }); try { await T.muat(D().html); ukuran = await ukur(T); kunci = A.S.desain; return ukuran; } finally { T.tutup(); } };
  // → [{ lapisan, beda: [[sifat, punya siswa, desain]] }]
  async function banding(S, T) { const a = await acuan(), b = await ukur(T); return D().lapisan.map((L) => { const x = sifat(L, a), y = sifat(L, b); if (!y) return { L, beda: [['', 'belum ada', '']] }; const jarak = (p, q) => Math.abs(parseFloat(p) - parseFloat(q)); return { L, beda: Object.entries(x).filter(([k, v]) => (/^(Jarak|Lebar|Tinggi$)/.test(k) ? !(jarak(v, y[k] ?? '') <= 2) : v !== y[k])).map(([k, v]) => [k, y[k] ?? 'belum ada', v]) }; }); }
  function gambar() {
    if (!D()) { $('ds-nama').textContent = ''; $('ds-banding').hidden = true; $('ds-kanvas').replaceChildren(buat('p', 'Belum ada file desain. Aplikasi ini dipakai di tugas Meniru desain.')); $('ds-rinci').replaceChildren(); return; }
    $('ds-nama').textContent = `${D().nama}, lebar ${D().lebar}px`; $('ds-banding').hidden = false;
    if (kunci !== A.S.desain) { acuan().then(() => A.segarkan()); return; }
    const K = $('ds-kanvas'); if (K.dataset.untuk !== kunci) { K.dataset.untuk = kunci; const f = buat('iframe'), w = buat('div', undefined, 'ds-lembar'), t = Math.max(...Object.values(ukuran).map((e) => e.y + e.h)) + 24; f.setAttribute('sandbox', ''); f.title = 'Gambar desain'; f.tabIndex = -1; f.srcdoc = D().html; w.style.cssText = `width:${D().lebar}px;height:${t}px`; w.append(f, ...[...D().lapisan].map((L) => { const e = ukuran[L.id], b = tombol(undefined, () => pilihLapisan(L.id)); b.dataset.lapisan = L.id; b.setAttribute('aria-label', L.nama); b.style.cssText = `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px`; return b; })); K.replaceChildren(w); }
    for (const b of K.querySelectorAll('[data-lapisan]')) b.classList.toggle('aktif', b.dataset.lapisan === pilih);
    const R = $('ds-rinci'), ul = buat('ul', undefined, 'ds-lapisan'); ul.append(...D().lapisan.map((L) => { const li = buat('li'), b = tombol(L.nama, () => pilihLapisan(L.id), L.id === pilih ? 'aktif' : ''), h = hasil?.find((x) => x.L === L); b.dataset.daftar = L.id; if (h) b.append(buat('small', h.beda.length ? `${h.beda.length} beda` : 'sama', h.beda.length ? 'buruk' : 'baik')); li.append(b); return li; }));
    const isi = [buat('h3', 'Lapisan'), ul], L = D().lapisan.find((x) => x.id === pilih); if (!L) isi.push(buat('p', 'Klik satu bagian di gambar untuk melihat ukurannya.')); else { const s = sifat(L, ukuran), h = hasil?.find((x) => x.L === L), B = new Map(h?.beda.map((x) => [x[0], x[1]])); isi.push(buat('h4', L.nama), A.tabel(hasil ? ['Sifat', 'Desain', 'Punya Anda'] : ['Sifat', 'Desain'], Object.entries(s).map(([k, v]) => { const w = buat('span', v); if (/^#/.test(v)) { const c = buat('i', undefined, 'ds-warna'); c.style.background = v; w.prepend(c); } return hasil ? [k, w, buat('span', B.has('') ? 'belum ada' : B.get(k) ?? v, B.has('') || B.has(k) ? 'buruk' : 'baik')] : [k, w]; }))); }
    R.replaceChildren(...isi);
  }
  function pilihLapisan(id) { pilih = id; Mesin.catat(A.S, 'desain:lapisan:' + id); A.segarkan(); }
  $('ds-banding').addEventListener('click', async () => { const s = A.S, T = Halaman.penguji(s, { lebar: D().lebar }); $('ds-banding').disabled = true; try { await T.buka(D().url); const h = await banding(s, T); if (s !== A.S) return; hasil = h; const n = h.filter((x) => x.beda.length); if (n.length && !n.some((x) => x.L.id === pilih)) pilih = n[0].L.id; Mesin.catat(s, 'desain:beda:' + n.length); if (!n.length) A.beritahu('Halaman Anda sama dengan desainnya.'); } catch (e) { A.beritahu(e.message); } finally { T.tutup(); $('ds-banding').disabled = false; A.segarkan(); } });
  return { gambar, kosongkan() { pilih = hasil = null; delete $('ds-kanvas').dataset.untuk; $('ds-rinci').replaceChildren(); } };
};
