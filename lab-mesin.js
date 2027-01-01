// Mesin lab: sistem berkas, jaringan, Nginx, WAF, Docker, dan terminal tiruan.
// Semua terjadi di memori browser. File ini tidak menyentuh tampilan; itu tugas lab.js.
// SQL ada di lab-sql.js, Node.js di lab-node.js, Git dan GitHub di lab-git.js.
const Mesin = (() => {
  const RUMAH = '/home/siswa';
  const PROYEK = RUMAH + '/warung';
  const IP_SERVER = '203.0.113.10'; // rentang alamat khusus dokumentasi, bukan server sungguhan
  const AGEN = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

  // ---------- Keadaan ----------
  // Semua yang ada di S bisa disimpan sebagai JSON. Program yang sedang berjalan ada di `hidup`.
  const baru = () => ({
    versi: 2,
    mesin: {
      laptop: { nama: 'laptop', berkas: {}, paket: ['node', 'curl', 'git'], layanan: {}, sql: Sql.baru() },
      server: { nama: 'server', berkas: {}, paket: ['node', 'nginx', 'certbot', 'dig', 'curl', 'git'], layanan: { nginx: true, warung: true, mysql: true }, sql: Sql.baru() },
    },
    koneksi: null, domain: null, firewall: ['OpenSSH'],
    git: {}, github: { repo: {} }, docker: { image: {}, kontainer: [] },
    liveServer: null, kerja: { mesin: 'laptop', jalur: PROYEK }, identitas: {}, simpanan: {}, awal: null, kue: {}, http: [], nomorHttp: 0, jejak: [], ekstensi: [],
  });

  let ubah = () => {}; // dipanggil setiap kali ada yang berubah di luar perintah langsung
  const catat = (S, apa) => { S.jejak.push(apa); if (S.jejak.length > 2000) { S.jejak.splice(0, 500); if (S.awal) S.awal.jejak = Math.max(0, S.awal.jejak - 500); } };
  const pernah = (S, pola) => S.jejak.some((j) => pola.test(j));

  // ---------- Sistem berkas ----------
  const DASAR = ['/', '/home', RUMAH, '/etc', '/tmp', '/var'];
  function rapikan(jalur, cwd = '/') {
    let j = jalur.replace(/^~(?=\/|$)/, RUMAH);
    if (!j.startsWith('/')) j = cwd + '/' + j;
    const hasil = [];
    for (const b of j.split('/')) { if (b === '..') hasil.pop(); else if (b && b !== '.') hasil.push(b); }
    return '/' + hasil.join('/');
  }
  const induk = (j) => j.replace(/\/[^/]*$/, '') || '/';
  const ujung = (j) => j.split('/').pop();
  const lihat = (M, j) => (DASAR.includes(j) ? { t: 'd' } : Object.hasOwn(M.berkas, j) ? M.berkas[j] : undefined);
  const ikuti = (M, j) => { const x = lihat(M, j); return x?.t === 'l' ? lihat(M, x.ke) : x; };
  const baca = (M, j) => { const x = ikuti(M, j); return x?.t === 'f' ? x.isi : null; };
  function folder(M, j) { if (lihat(M, j)) return; folder(M, induk(j)); M.berkas[j] = { t: 'd' }; }
  function tulis(M, j, isi) {
    const x = lihat(M, j);
    if (x?.t === 'l') { tulis(M, x.ke, isi); return; }
    folder(M, induk(j));
    M.berkas[j] = { t: 'f', isi };
    for (const p of hidup.values()) if (p.M === M && p.awasi && j.startsWith(p.dir) && !j.includes('/node_modules/')) ulangAwasi(p, j);
  }
  function anak(M, j) {
    const awalan = j === '/' ? '/' : j + '/';
    const nama = [...DASAR, ...Object.keys(M.berkas)].filter((k) => k !== '/' && k.startsWith(awalan) && !k.slice(awalan.length).includes('/')).map(ujung);
    return [...new Set(nama)].sort((a, b) => a.localeCompare(b));
  }
  const isiFolder = (M, j) => Object.keys(M.berkas).filter((k) => k === j || k.startsWith(j === '/' ? '/' : j + '/'));
  const hapus = (M, j) => { for (const k of isiFolder(M, j)) delete M.berkas[k]; };
  function pindah(M, dari, ke, salin) { for (const k of isiFolder(M, dari)) { M.berkas[ke + k.slice(dari.length)] = { ...M.berkas[k] }; if (!salin) delete M.berkas[k]; } }
  const milikSistem = (j) => !(j.startsWith(RUMAH) || j.startsWith('/tmp'));
  const tambahLog = (M, j, baris) => { const isi = (baca(M, j) ?? '') + baris + '\n'; folder(M, induk(j)); M.berkas[j] = { t: 'f', isi: isi.length > 60000 ? isi.slice(-50000) : isi }; };
  // Semua file teks milik sebuah folder, dipakai saat menjalankan Node dan membuat image Docker
  const petaFile = (M, j) => Object.fromEntries(isiFolder(M, j).filter((k) => M.berkas[k].t === 'f').map((k) => [k, M.berkas[k].isi]));

  // ---------- MySQL ----------
  const masukMysql = (S, pengguna, sandi, M = S.mesin.laptop) => {
    if (!M.layanan.mysql) return "ERROR 2002 (HY000): Can't connect to local MySQL server through socket '/var/run/mysqld/mysqld.sock' (2)";
    const p = M.sql.pengguna[pengguna];
    return !p || p.sandi !== sandi ? `ERROR 1045 (28000): Access denied for user '${pengguna}'@'localhost' (using password: ${sandi ? 'YES' : 'NO'})` : null;
  };
  // Untuk kode Node: mencari server MySQL yang dituju, memeriksa kata sandi, lalu menjalankan perintahnya.
  function sqlUntuk(S, M, sesi) {
    return async ({ id, cfg, q, isian }) => {
      const galat = (kode, teks, no) => ({ kode, teks, no });
      const tuju = cariMesin(S, M, cfg.host, cfg.port);
      if (!tuju.M) return tuju.ada ? galat('ECONNREFUSED', `connect ECONNREFUSED ${tuju.ip}:${cfg.port}`, -111) : galat('ENOTFOUND', `getaddrinfo ENOTFOUND ${cfg.host}`, -3008);
      if (!tuju.M.layanan.mysql || tuju.port !== 3306) return galat('ECONNREFUSED', `connect ECONNREFUSED ${tuju.ip}:${cfg.port}`, -111);
      const D = tuju.M.sql, p = D.pengguna[cfg.pengguna];
      if (!p || p.sandi !== cfg.sandi) return galat('ER_ACCESS_DENIED_ERROR', `Access denied for user '${cfg.pengguna}'@'localhost' (using password: ${cfg.sandi ? 'YES' : 'NO'})`, 1045);
      if (!sesi.has(id)) {
        const s = { pengguna: cfg.pengguna, basis: null };
        if (cfg.basis) { const h = Sql.jalankan(D, s, 'USE `' + cfg.basis + '`'); if (h.galat) return { ...h, kode: Sql.KODE[h.no] }; }
        sesi.set(id, s);
      }
      const h = Sql.jalankan(D, sesi.get(id), q, isian);
      catat(S, `db:${h.galat ? 'galat' : 'ok'}:${q.replace(/\s+/g, ' ').slice(0, 200)}`);
      return h.galat ? { ...h, kode: Sql.KODE[h.no] ?? 'ER_UNKNOWN' } : h;
    };
  }

  // ---------- Program Node yang sedang berjalan ----------
  const hidup = new Map(); // "namaMesin:port" → program
  const bacaEnv = (isi) => Object.fromEntries((isi ?? '').split('\n').map((b) => b.match(/^\s*([\w.]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^#]*?))\s*(?:#.*)?$/)).filter(Boolean).map((m) => [m[1], m[2] ?? m[3] ?? m[4] ?? '']));
  const paketDi = (M, cwd) => { const h = new Set(); for (let d = cwd; ; d = induk(d)) { const a = (d === '/' ? '' : d) + '/node_modules/'; for (const k of Object.keys(M.berkas)) if (k.startsWith(a)) { const s = k.slice(a.length).split('/'); h.add(s[0].startsWith('@') ? s.slice(0, 2).join('/') : s[0]); } if (d === '/') return [...h]; } };

  // o = { M, cwd, jalur, env, argv, mode, awasi, cetak(teks, galat), uji }
  function jalankanNode(S, o) {
    const { M, cwd } = o; const sesi = new Map(); const P = { ...o, S, dir: cwd, port: null };
    P.proses = NodeTiruan.jalankan({
      jalur: o.jalur, cwd, env: { NODE_ENV: undefined, ...o.env }, argv: o.argv, mode: o.mode,
      berkas: () => petaFile(M, cwd), paket: () => paketDi(M, cwd),
      log: (t, galat) => { o.cetak(t, galat); ubah(); },
      sql: sqlUntuk(S, M, sesi),
      minta: (m) => mintaIkuti(S, m.url, { metode: m.metode, kepala: m.kepala, badan: m.badan, mesin: M, asal: 'node' }),
      dengar: (port) => { const k = `${M.nama}:${port}`; if (hidup.has(k) || (port === 80 && M.layanan.nginx) || (port === 3306 && M.layanan.mysql)) return { galat: true }; hidup.set(k, P); P.port = port; catat(S, 'node:jalan:' + port); ubah(); return {}; },
      tutup: () => hidup.delete(`${M.nama}:${P.port}`),
      tulis: (j, isi) => { tulis(M, j, isi); ubah(); }, uji: o.uji, halaman: o.halaman,
    });
    P.akhir = P.proses.akhir.then((kode) => { if (P.port !== null && hidup.get(`${M.nama}:${P.port}`) === P) hidup.delete(`${M.nama}:${P.port}`); return kode; });
    return P;
  }
  const henti = (P) => { if (P.port !== null) hidup.delete(`${P.M.nama}:${P.port}`); P.proses.henti(); };
  const matikanSemua = () => { for (const P of [...hidup.values()]) henti(P); for (const P of [...menungguAwasi]) P.proses.henti(); menungguAwasi.clear(); };
  const menungguAwasi = new Set();
  let tundaAwasi;
  function ulangAwasi(P, j) {
    clearTimeout(tundaAwasi);
    tundaAwasi = setTimeout(() => { P.ulang = true; P.cetak(`Restarting '${P.jalur.slice(P.cwd.length + 1)}'`); henti(P); ubah(); }, 60);
    return j;
  }
  // Layanan yang seharusnya hidup (aplikasi di server, isi kontainer) dinyalakan saat pertama dibutuhkan.
  async function pastikan(S, M, port) {
    const k = `${M.nama}:${port}`;
    if (hidup.has(k)) return hidup.get(k);
    const o = M.otomatis;
    if (!o || o.port !== port || !(M === S.mesin.server ? M.layanan.warung : M.jalan)) return null;
    const P = jalankanNode(S, { M, cwd: o.cwd, jalur: o.jalur, env: o.env, cetak: (t) => { (M.log ??= []).push(...t.split('\n')); if (M.log.length > 300) M.log.splice(0, 100); } });
    await Promise.race([P.proses.mendengar, P.akhir]);
    return hidup.get(k) ?? null;
  }

  // ---------- Alamat, DNS, dan jalur ke mesin lain ----------
  const tanyaDns = (S, nama) => {
    if (!S.domain) return null;
    const sub = nama === S.domain.nama ? '@' : nama.endsWith('.' + S.domain.nama) ? nama.slice(0, -S.domain.nama.length - 1) : null;
    return sub ? S.domain.catatan.find((c) => c.tipe === 'A' && c.nama === sub)?.nilai ?? null : null;
  };
  function cariIp(S, M, nama) {
    if (/^\d+(\.\d+){3}$/.test(nama)) return nama;
    if (nama === 'localhost') return '127.0.0.1';
    for (const b of (baca(M, '/etc/hosts') ?? '').split('\n')) { const [ip, ...n] = b.replace(/#.*/, '').trim().split(/\s+/); if (n.includes(nama)) return ip; }
    const k = M.jaringan && S.docker.kontainer.find((c) => c.M.jaringan === M.jaringan && c.layanan === nama);
    return k ? k.M.ip : tanyaDns(S, nama);
  }
  // → { M, ip, port, ada }. M kosong berarti tidak ada yang menjawab di alamat itu.
  function cariMesin(S, M, host, port) {
    port = Number(port);
    const ip = cariIp(S, M, host);
    if (!ip) return { ada: false };
    if (ip === '127.0.0.1' || ip === '127.0.1.1') {
      const k = M === S.mesin.laptop && S.docker.kontainer.find((c) => c.M.jalan && c.port.some((p) => p[0] === port));
      if (k && !hidup.has(`${M.nama}:${port}`)) return { M: k.M, ip, port: k.port.find((p) => p[0] === port)[1], ada: true };
      return { M, ip, port, ada: true };
    }
    if (ip === IP_SERVER) return { M: S.mesin.server, ip, port, ada: true, luar: M !== S.mesin.server };
    const k = S.docker.kontainer.find((c) => c.M.ip === ip);
    return k ? { M: k.M.jalan ? k.M : null, ip, port, ada: true } : { ip, port, ada: true, jauh: true };
  }

  // ---------- Nginx ----------
  const PENGENAL = { listen: 1, server_name: 1, root: 1, index: 1, location: 1, proxy_pass: 1, proxy_set_header: 2, proxy_http_version: 1, modsecurity: 1, modsecurity_rules_file: 1, modsecurity_rules: 1, add_header: 2, server_tokens: 1, client_max_body_size: 1, return: 1, try_files: 2, access_log: 1, error_log: 1, if: 1, server: 0, ssl_certificate: 1, ssl_certificate_key: 1, include: 1, ssl_dhparam: 1, deny: 1, allow: 1, expires: 1, gzip: 1 };
  function uraiNginx(isi, jalur) {
    const akar = []; const tumpuk = [akar]; let kata = [], baris = 1, i = 0;
    const galat = (t, b = baris) => { throw new Error(`nginx: [emerg] ${t} in ${jalur}:${b}`); };
    while (i < isi.length) {
      const c = isi[i];
      if (c === '\n') { baris++; i++; } else if (/\s/.test(c)) i++;
      else if (c === '#') { while (i < isi.length && isi[i] !== '\n') i++; } else if (c === '"' || c === "'") { const k = isi.indexOf(c, i + 1); if (k < 0) galat('unexpected end of file, expecting ";" or "}"'); kata.push(isi.slice(i + 1, k)); baris += isi.slice(i, k).split('\n').length - 1; i = k + 1; } else if (c === ';' || c === '{') {
        if (!kata.length) galat(`unexpected "${c}"`);
        const d = { n: kata[0], a: kata.slice(1), b: baris }; i++;
        if (!(d.n in PENGENAL)) galat(`unknown directive "${d.n}"`);
        if (c === '{') { d.isi = []; if (!['server', 'location', 'if'].includes(d.n)) galat(`directive "${d.n}" has no opening "{"`); } else if (['server', 'location'].includes(d.n)) galat(`directive "${d.n}" has no opening "{"`);
        if (d.a.length < PENGENAL[d.n]) galat(`invalid number of arguments in "${d.n}" directive`);
        if (d.n === 'listen') { const x = d.a.slice(1).find((y) => !/^(default_server|ssl|http2|ipv6only=\w+)$/.test(y)); if (x) galat(`invalid parameter "${x}"`); }
        if (d.n === 'proxy_pass' && d.a.length > 1) galat('invalid number of arguments in "proxy_pass" directive');
        if (d.n === 'proxy_pass' && !/^https?:\/\//.test(d.a[0])) galat('invalid URL prefix');
        if (d.n !== 'server' && tumpuk.length === 1) galat(`"${d.n}" directive is not allowed here`);
        tumpuk.at(-1).push(d); if (d.isi) tumpuk.push(d.isi); kata = [];
      } else if (c === '}') { if (kata.length || tumpuk.length === 1) galat('unexpected "}"'); tumpuk.pop(); i++; } else { const m = /^[^\s;{}"']+/.exec(isi.slice(i))[0]; kata.push(m); i += m.length; }
    }
    if (kata.length || tumpuk.length > 1) galat('unexpected end of file, expecting "}"');
    return akar;
  }
  const satuan = (blok, n) => blok.find((d) => d.n === n)?.a;
  function periksaNginx(M) {
    const blok = [];
    try {
      for (const n of anak(M, '/etc/nginx/sites-enabled')) {
        const jalur = '/etc/nginx/sites-enabled/' + n, isi = baca(M, jalur);
        if (isi === null) return { galat: `nginx: [emerg] open() "${jalur}" failed (2: No such file or directory) in /etc/nginx/nginx.conf:60` };
        for (const s of uraiNginx(isi, jalur)) {
          const b = { nama: satuan(s.isi, 'server_name') ?? [''], listen: s.isi.filter((d) => d.n === 'listen').map((d) => ({ port: Number(d.a[0].split(':').pop()), ssl: d.a.includes('ssl'), utama: d.a.includes('default_server') })), isi: s.isi };
          if (!b.listen.length) b.listen.push({ port: 80 });
          const waf = satuan(s.isi, 'modsecurity')?.[0] === 'on', aturan = satuan(s.isi, 'modsecurity_rules_file')?.[0];
          if ((waf || aturan) && !M.paket.includes('modsecurity')) return { galat: `nginx: [emerg] unknown directive "modsecurity" in ${jalur}:${s.isi.find((d) => /^modsec/.test(d.n)).b}` };
          if (aturan) { const w = Waf.muat(M, aturan); if (w.galat) return { galat: `nginx: [emerg] "modsecurity_rules_file" directive ${w.galat} in ${jalur}:${s.isi.find((d) => d.n === 'modsecurity_rules_file').b}` }; if (waf) b.waf = w; } else if (waf) b.waf = { mode: 'Off' };
          blok.push(b);
        }
      }
    } catch (e) { return { galat: e.message }; }
    return { blok };
  }
  // Konfigurasi baru berlaku setelah reload, sama seperti aslinya.
  function muatNginx(M) { const h = periksaNginx(M); if (!h.galat) { M.nginx = h.blok; M.layanan.nginx = true; } return h; }
  function pasangNginx(M) {
    tulis(M, '/etc/nginx/nginx.conf', '# Pengaturan utama Nginx. Situs Anda ada di sites-available.\n');
    tulis(M, '/etc/nginx/sites-available/default', 'server {\n    listen 80 default_server;\n    root /var/www/html;\n    index index.nginx-debian.html;\n    server_name _;\n}\n');
    tulis(M, '/var/www/html/index.nginx-debian.html', '<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and working. Further configuration is required.</p>\n</body>\n</html>\n');
    folder(M, '/etc/nginx/sites-enabled');
    M.berkas['/etc/nginx/sites-enabled/default'] = { t: 'l', ke: '/etc/nginx/sites-available/default' };
    tulis(M, '/var/log/nginx/access.log', ''); tulis(M, '/var/log/nginx/error.log', '');
    muatNginx(M);
  }
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dd = (n) => String(n).padStart(2, '0');
  const jamLog = (d = new Date()) => `${dd(d.getDate())}/${BULAN[d.getMonth()]}/${d.getFullYear()}:${dd(d.getHours())}:${dd(d.getMinutes())}:${dd(d.getSeconds())} +0700`;
  const HALAMAN_NGINX = { 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 413: 'Request Entity Too Large', 502: 'Bad Gateway', 301: 'Moved Permanently' };

  async function lewatNginx(S, M, r) {
    const cocok = (b) => b.listen.some((l) => l.port === r.port);
    const calon = (M.nginx ?? []).filter(cocok);
    const B = calon.find((b) => b.nama.includes(r.host)) ?? calon.find((b) => b.listen.some((l) => l.utama)) ?? calon[0];
    const tanda = satuan(B.isi, 'server_tokens')?.[0] === 'off' ? 'nginx' : 'nginx/1.24.0 (Ubuntu)';
    const halaman = (s, k = {}) => ({ status: s, kepala: { 'content-type': 'text/html', ...k }, isi: `<html>\r\n<head><title>${s} ${HALAMAN_NGINX[s]}</title></head>\r\n<body>\r\n<center><h1>${s} ${HALAMAN_NGINX[s]}</h1></center>\r\n<hr><center>${tanda}</center>\r\n</body>\r\n</html>\r\n` });
    const jawab = async () => {
      if (decodeURI(r.url).split('?')[0].split('/').reduce((n, b) => (n < 0 ? n : b === '..' ? n - 1 : b && b !== '.' ? n + 1 : n), 0) < 0) return halaman(400);
      if (B.waf) { const w = Waf.periksa(B.waf, r); if (w.kena.length) Waf.catatLog(M, B, r, w, { tambahLog, dd }); if (w.kena.length) catat(S, `waf:${w.blokir ? 'blokir' : 'lihat'}:${w.kena.map((k) => k.id).join(',')}`); if (w.blokir) return halaman(w.status ?? 403); }
      const jalankan = async (blok) => {
        for (const d of blok) {
          if (d.n === 'if' && d.a.join(' ').replace(/[()]/g, '').trim() === `$host = ${r.host}`) { const h = await jalankan(d.isi); if (h) return h; }
          if (d.n === 'deny' && (d.a[0] === 'all' || d.a[0] === r.ip)) return halaman(403);
          if (d.n === 'return') { const u = (d.a[1] ?? '').replace('$host', r.host).replace('$request_uri', r.url); return /^30/.test(d.a[0]) ? halaman(Number(d.a[0]), { location: u }) : halaman(Number(d.a[0]) in HALAMAN_NGINX ? Number(d.a[0]) : 404); }
        }
        return null;
      };
      const ret = await jalankan(B.isi); if (ret) return ret;
      const jalur = r.url.split('?')[0];
      const lok = B.isi.filter((d) => d.n === 'location').filter((d) => (d.a[0] === '=' ? jalur === d.a[1] : jalur.startsWith(d.a.at(-1)))).sort((a, b) => (b.a[0] === '=') - (a.a[0] === '=') || b.a.at(-1).length - a.a.at(-1).length)[0];
      const blok = lok?.isi ?? B.isi;
      const ret2 = lok && await jalankan(blok); if (ret2) return ret2;
      const ke = satuan(blok, 'proxy_pass')?.[0];
      if (ke) {
        const u = new URL(ke), kep = { ...r.kepala, host: u.host, connection: 'close' };
        for (const d of blok.filter((x) => x.n === 'proxy_set_header')) kep[d.a[0].toLowerCase()] = d.a[1].replace('$host', r.host).replace('$remote_addr', r.ip).replace('$proxy_add_x_forwarded_for', [r.kepala['x-forwarded-for'], r.ip].filter(Boolean).join(', ')).replace('$scheme', r.https ? 'https' : 'http').replace('$http_upgrade', '');
        const t = cariMesin(S, M, u.hostname, u.port || 80);
        const h = t.M && await hubungi(S, t.M, { ...r, kepala: kep, ip: '127.0.0.1', port: t.port });
        if (!h || h.gagal) { tambahLog(M, '/var/log/nginx/error.log', `${waktuLog()} [error] 812#812: *${S.nomorHttp} connect() failed (111: Connection refused) while connecting to upstream, client: ${r.ip}, server: ${B.nama[0]}, request: "${r.metode} ${r.url} HTTP/1.1", upstream: "${ke}${r.url}", host: "${r.host}"`); return halaman(502); }
        return h;
      }
      const akar = satuan(blok, 'root')?.[0] ?? satuan(B.isi, 'root')?.[0] ?? '/var/www/html';
      const indeks = satuan(B.isi, 'index') ?? ['index.html'];
      const f = jalur.endsWith('/') ? indeks.map((n) => akar + jalur + n).find((j) => baca(M, j) !== null) : akar + jalur;
      const isi = f ? baca(M, rapikan(f)) : null;
      return isi === null ? halaman(jalur === '/' ? 403 : 404) : { status: 200, kepala: { 'content-type': tipeFile(f) }, isi };
    };
    const h = await jawab();
    h.kepala = { server: tanda, ...h.kepala };
    for (const d of B.isi.filter((x) => x.n === 'add_header')) if (h.status < 400 && h.status !== 200 + 99 || d.a[2] === 'always') h.kepala[d.a[0].toLowerCase()] = d.a[1];
    tambahLog(M, '/var/log/nginx/access.log', `${r.ip} - - [${jamLog()}] "${r.metode} ${r.url} HTTP/1.1" ${h.status} ${h.isi.length} "${r.kepala.referer ?? '-'}" "${r.kepala['user-agent'] ?? '-'}"`);
    return h;
  }
  const waktuLog = (d = new Date()) => `${d.getFullYear()}/${dd(d.getMonth() + 1)}/${dd(d.getDate())} ${dd(d.getHours())}:${dd(d.getMinutes())}:${dd(d.getSeconds())}`;
  const tipeFile = (j) => ({ html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', svg: 'image/svg+xml', md: 'text/markdown; charset=utf-8' })[j.split('.').pop()] ?? 'text/plain; charset=utf-8';

  // ---------- HTTP ----------
  const gagal = (kode, sebab) => ({ gagal: kode, sebab });
  const MATI = (port) => gagal('ERR_CONNECTION_REFUSED', `Komputernya ada, tetapi tidak ada program yang mendengarkan di port ${port}. Apakah servernya sudah dijalankan?`);
  // Mengirim permintaan ke satu mesin dan satu port.
  async function hubungi(S, M, r) {
    if (M === S.mesin.laptop && S.liveServer && r.port === 5500) {
      const j = rapikan('.' + decodeURIComponent(r.url.split('?')[0]), S.liveServer), f = ikuti(M, j)?.t === 'd' ? j + '/index.html' : j, isi = baca(M, f);
      return isi === null ? { status: 404, kepala: { 'content-type': 'text/html' }, isi: 'Not Found' } : { status: 200, kepala: { 'content-type': tipeFile(f), 'cache-control': 'public, max-age=0' }, isi };
    }
    if (M.layanan.nginx && (r.port === 80 || r.port === 443) && (M.nginx ?? []).some((b) => b.listen.some((l) => l.port === r.port))) return lewatNginx(S, M, r);
    const P = await pastikan(S, M, r.port);
    if (!P) return MATI(r.port);
    const h = await P.proses.permintaan({ metode: r.metode, url: r.url, kepala: r.kepala, badan: r.badan, ip: r.ip === '127.0.0.1' ? '::1' : r.ip });
    if (h === null) return gagal('ERR_EMPTY_RESPONSE', 'Server mati saat sedang menjawab. Baca pesan galatnya di terminal.');
    if (h === undefined) return gagal('ERR_TIMED_OUT', 'Server tidak pernah menjawab. Biasanya karena res.json() atau res.send() lupa dipanggil.');
    return h;
  }

  // Satu pintu untuk browser, curl, Klien API, pemindai, dan fetch(). Tidak mengikuti pengalihan.
  async function minta(S, alamat, { metode = 'GET', kepala = {}, badan, mesin, asal = 'curl' } = {}) {
    const M = mesin ?? S.mesin.laptop;
    let u;
    try { u = new URL(/^[a-z]+:\/\//i.test(alamat) ? alamat : 'http://' + alamat); } catch { return gagal('ERR_INVALID_URL', 'Alamatnya tidak bisa dibaca. Periksa ejaannya.'); }
    if (u.protocol === 'file:') {
      const j = decodeURIComponent(u.pathname), isi = baca(M, j);
      return isi === null ? gagal('ERR_FILE_NOT_FOUND', 'Filenya tidak ada di alamat itu. Periksa nama folder dan nama file.') : { status: 200, kepala: { 'content-type': tipeFile(j) }, isi, url: u.href };
    }
    if (!/^https?:$/.test(u.protocol)) return gagal('ERR_UNKNOWN_URL_SCHEME', 'Awali alamat dengan http://, https://, atau file://.');
    const https = u.protocol === 'https:', port = Number(u.port || (https ? 443 : 80));
    const pages = /^[\w-]+\.github\.io$/.test(u.hostname), t = pages ? { ada: true, M: S.mesin.server, port } : cariMesin(S, M, u.hostname, port);
    if (!t.ada) return gagal('ERR_NAME_NOT_RESOLVED', `Nama ${u.hostname} tidak punya alamat IP. Periksa ejaan, /etc/hosts, atau catatan DNS-nya.`);
    if (t.jauh) return gagal('ERR_CONNECTION_TIMED_OUT', `Tidak ada yang menjawab di ${t.ip}. Mungkin alamat IP-nya salah.`);
    if (!t.M) return MATI(port);
    if (t.luar) {
      const buka = S.firewall.some((f) => /nginx full/i.test(f) || f === String(port) || f === port + '/tcp') || (port === 80 && S.firewall.some((f) => /nginx http$/i.test(f)));
      if (!buka) return gagal('ERR_CONNECTION_TIMED_OUT', `Firewall di server belum mengizinkan port ${port}.`);
    }
    if (https && !pages) {
      const b = (t.M.nginx ?? []).filter((x) => x.listen.some((l) => l.port === 443 && l.ssl));
      if (!b.length) return MATI(port);
      if (!b.some((x) => x.nama.includes(u.hostname))) return gagal('ERR_CERT_COMMON_NAME_INVALID', `Sertifikat di server bukan untuk ${u.hostname}.`);
    }
    const k = Object.fromEntries(Object.entries(kepala).map(([a, b]) => [a.toLowerCase(), String(b)]));
    const r = { metode, host: u.hostname, port: t.port, https, ip: t.luar ? '198.51.100.23' : '127.0.0.1', url: u.pathname + u.search, badan: badan ?? '', kepala: { host: u.host, 'user-agent': asal === 'curl' ? 'curl/8.5.0' : asal === 'node' ? 'node' : AGEN, accept: '*/*', ...k, ...(badan ? { 'content-length': String(new TextEncoder().encode(badan).length) } : {}) } };
    const mulai = performance.now();
    const h = pages ? Git.GH.halaman(S, u, tipeFile) : await hubungi(S, t.M, r);
    if (asal === 'uji') return h.gagal ? h : { ...h, url: u.href, isi: metode === 'HEAD' ? '' : h.isi }; // pemeriksa tugas tidak ikut tercatat
    const nomor = ++S.nomorHttp;
    const catatan = { nomor, asal, metode, url: u.href, badan: (badan ?? '').slice(0, 2000), kirim: r.kepala, ms: Math.max(1, Math.round(performance.now() - mulai)) };
    if (h.gagal) { S.http.push({ ...catatan, gagal: h.gagal }); if (S.http.length > 80) S.http.shift(); return h; }
    if (h.status === 204) { delete h.kepala['content-type']; h.isi = ''; }
    const isi = metode === 'HEAD' ? '' : h.isi;
    const hasil = { status: h.status, kepala: { ...h.kepala, date: new Date().toUTCString(), connection: 'keep-alive', ...(h.status === 204 ? {} : { 'content-length': String(new TextEncoder().encode(h.isi).length) }) }, isi, url: u.href, nomor, ms: catatan.ms };
    S.http.push({ ...catatan, status: h.status, kepala: hasil.kepala, isi: isi.slice(0, 6000) }); if (S.http.length > 80) S.http.shift();
    catat(S, `http:${asal}:${metode}:${u.href}:${h.status}`);
    return hasil;
  }
  async function mintaIkuti(S, alamat, o = {}) {
    let h, url = alamat, opsi = o;
    for (let i = 0; i < 10; i++) {
      h = await (o.lewat ?? minta)(S, url, opsi);
      const ke = h.kepala?.location;
      if (!ke || ![301, 302, 303, 307, 308].includes(h.status)) return h;
      url = new URL(ke, h.url).href; if (![307, 308].includes(h.status)) opsi = { ...opsi, metode: 'GET', badan: undefined };
    }
    return gagal('ERR_TOO_MANY_REDIRECTS', 'Halaman ini terus mengalihkan ke alamat lain tanpa berhenti.');
  }
  // Seperti browser sungguhan: mengirim dan menyimpan cookie per nama situs.
  const kueUntuk = (S, host, js) => Object.entries(S.kue[host] ?? {}).filter(([, c]) => (!js || !c.http) && (!c.habis || c.habis > Date.now())).map(([n, c]) => `${n}=${c.v}`).join('; ');
  function simpanKue(S, host, baris) {
    const [nv, ...a] = baris.split(';').map((x) => x.trim()), i = nv.indexOf('='), atr = Object.fromEntries(a.map((x) => { const [k, v] = x.split('='); return [k.toLowerCase(), v ?? true]; }));
    const habis = atr['max-age'] !== undefined ? Date.now() + atr['max-age'] * 1000 : atr.expires ? Date.parse(atr.expires) : null;
    const J = (S.kue[host] ??= {}), n = nv.slice(0, i);
    if (habis && habis <= Date.now()) delete J[n]; else J[n] = { v: nv.slice(i + 1), http: !!atr.httponly, aman: !!atr.secure, same: atr.samesite ?? null, habis };
  }
  async function mintaBrowser(S, alamat, o = {}) {
    let host = ''; try { host = (o.toples ?? '') + new URL(/^[a-z]+:/i.test(alamat) ? alamat : 'http://' + alamat).hostname; } catch { /* dibiarkan, minta() yang menjelaskan */ }
    const kue = kueUntuk(S, host);
    const h = await minta(S, alamat, { asal: 'browser', ...o, kepala: { ...(kue ? { cookie: kue } : {}), ...o.kepala } });
    for (const b of [].concat(h.kepala?.['set-cookie'] ?? [])) simpanKue(S, host, b);
    return h;
  }

  // ---------- Terminal ----------
  const sesiBaru = (id, mesin = 'laptop') => ({ id, mesin, cwd: RUMAH, mode: 'shell', keluaran: [], riwayat: [], sql: null, sisa: '', env: {} });
  const alat = {}; // vite, tsc, dan lain-lain dari lab-vite.js
  const berjalan = new Map(); // id sesi → program yang menempati terminal
  const tampilJalur = (j) => (j === RUMAH ? '~' : j.startsWith(RUMAH + '/') ? '~' + j.slice(RUMAH.length) : j);
  const prompt = (t) => (t.mode === 'mysql' ? (t.sisa.trim() ? '    -> ' : 'mysql> ') : t.mode === 'sandi' ? 'Enter password: ' : t.mode === 'proses' || t.mode === 'sibuk' ? '' : `siswa@${t.mesin}:${tampilJalur(t.cwd)}$ `);

  // Memecah baris menjadi kata dan tanda && || ; | > >> <
  function katakan(baris, env = {}) {
    const h = []; let k = '', ada = false, kutip = '';
    const habis = () => { if (k || ada) h.push({ k, kutip: ada }); k = ''; ada = false; };
    for (let i = 0; i < baris.length; i++) {
      const c = baris[i];
      if (kutip === "'") { if (c === "'") kutip = ''; else k += c; continue; }
      if (c === '$' && /[\w?]/.test(baris[i + 1] ?? '')) { const m = /^\w+|^\?/.exec(baris.slice(i + 1))[0]; k += env[m] ?? ''; i += m.length; continue; }
      if (kutip) { if (c === '"') kutip = ''; else if (c === '\\' && /["\\$]/.test(baris[i + 1] ?? '')) k += baris[++i]; else k += c; continue; }
      if (c === '"' || c === "'") { kutip = c; ada = true; } else if (c === '\\' && i + 1 < baris.length) k += baris[++i];
      else if (/\s/.test(c)) habis();
      else if (c === '#' && !k && !ada) break;
      else if ('|&;<>'.includes(c)) { const angka = c === '>' && /^[12]$/.test(k) ? k : null; if (angka) k = ''; habis(); let o = c; if ((c === '|' || c === '&' || c === '>') && baris[i + 1] === c) { o += c; i++; } if (c === '>' && baris[i + 1] === '&') { i += 2; h.push({ op: '2>&1' }); continue; } h.push({ op: o, angka }); } else k += c;
    }
    if (kutip) return { galat: `bash: unexpected EOF while looking for matching \`${kutip}'` };
    habis(); return h;
  }

  async function terminal(S, t, baris) {
    const ui = [];
    const tulisBaris = (...b) => { for (const x of b) for (const y of String(x).split('\n')) t.keluaran.push({ j: 'biasa', t: y }); if (t.keluaran.length > 600) t.keluaran.splice(0, t.keluaran.length - 600); };
    t.keluaran.push({ j: 'masuk', p: prompt(t), t: t.mode === 'sandi' ? '' : baris });
    if (t.mode === 'sandi') {
      const g = masukMysql(S, t.sql.pengguna, baris, mesinSesi(S, t)); t.mode = 'shell';
      if (g) { tulisBaris(g); t.sql = null; } else if (t.sqlMasukan) { const q = t.sqlMasukan; t.sqlMasukan = null; jalankanSkrip(S, t, mesinSesi(S, t), t.sql, q, tulisBaris); t.sql = null; } else bukaMysql(t, tulisBaris);
    } else if (t.mode === 'mysql') {
      if (baris.trim()) t.riwayat.push(baris);
      if (!t.sisa.trim() && /^\s*(exit|quit|\\q)\s*;?\s*$/i.test(baris)) { t.mode = 'shell'; t.sql = null; tulisBaris('Bye'); return ui; }
      if (/\\c\s*$/.test(baris)) { t.sisa = ''; return ui; }
      const p = Sql.pecah(t.sisa + baris + '\n'); t.sisa = p.sisa.trim() ? p.sisa : '';
      for (const q of p.perintah) if (q.trim()) tulisBaris(...hasilSql(S, mesinSesi(S, t), t.sql, q), '');
    } else if (t.mode === 'shell' && baris.trim()) {
      t.riwayat.push(baris); t.mode = 'sibuk'; ubah();
      const kode = await jalankanBaris(S, t, mesinSesi(S, t), baris, { ui, cetak: tulisBaris, galat: tulisBaris });
      t.env['?'] = String(kode);
      if (t.mode === 'sibuk' || t.mode === 'proses') t.mode = 'shell';
    }
    return ui;
  }
  const mesinSesi = (S, t) => t.M ?? S.mesin[t.mesin];

  // Menjalankan satu baris shell → kode keluar
  async function jalankanBaris(S, t, M, baris, luar) {
    const T = katakan(baris, { HOME: RUMAH, USER: 'siswa', ...t.env });
    if (T.galat) { luar.galat(T.galat); return 2; }
    let kode = 0, lewati = false; const rantai = [[]];
    for (const x of T) { if (x.op && ['&&', '||', ';'].includes(x.op)) rantai.push(x.op, []); else rantai.at(-1).push(x); }
    for (let i = 0; i < rantai.length; i++) {
      if (typeof rantai[i] === 'string') { lewati = rantai[i] === '&&' ? kode !== 0 : rantai[i] === '||' ? kode === 0 : false; continue; }
      if (lewati || !rantai[i].length) continue;
      kode = await jalankanPipa(S, t, M, rantai[i], luar);
      if (kode === 0 && !t.M) catat(S, `cmd@${t.mesin}:${rantai[i].map((x) => x.op ?? x.k).join(' ')}`);
      if (kode === 130) break;
      M = t.M ?? S.mesin[t.mesin];
    }
    return kode;
  }
  async function jalankanPipa(S, t, M, kata, luar) {
    const ruas = [[]]; for (const x of kata) { if (x.op === '|') ruas.push([]); else ruas.at(-1).push(x); }
    let masuk = null, kode = 0;
    for (const [i, r] of ruas.entries()) {
      const a = []; let ke = null, tambah = false, gabung = false, buang = false;
      for (let j = 0; j < r.length; j++) {
        if (!r[j].op) { a.push(r[j].k); continue; }
        if (r[j].op === '2>&1') { gabung = true; continue; }
        if (r[j].op === '&') { luar.galat('Lab ini tidak menjalankan program di latar belakang dengan &. Buka tab terminal baru.'); return 1; }
        const f = r[++j]?.k;
        if (!f) { luar.galat("bash: syntax error near unexpected token `newline'"); return 2; }
        const jalur = rapikan(f, t.cwd);
        if (r[j - 1].op === '<') { const isi = baca(M, jalur); if (isi === null) { luar.galat(`bash: ${f}: No such file or directory`); return 1; } masuk = isi.replace(/\n$/, '').split('\n'); continue; }
        if (r[j - 1].angka === '2') { buang = true; continue; }
        if (f !== '/dev/null' && milikSistem(jalur)) { luar.galat(`bash: ${f}: Permission denied`); return 1; }
        ke = jalur; tambah = r[j - 1].op === '>>';
      }
      const akhir = i === ruas.length - 1, tampung = [];
      const keTampung = (...b) => b.forEach((x) => tampung.push(...String(x).split('\n')));
      const cetak = ke || !akhir ? keTampung : luar.cetak;
      const env = {}; while (/^\w+=/.test(a[0] ?? '') && a.length) { const s = a.shift(); env[s.slice(0, s.indexOf('='))] = s.slice(s.indexOf('=') + 1); }
      if (!a.length) { Object.assign(t.env, env); continue; }
      const x = { S, t, M, ui: luar.ui, bin: luar.bin, env: { ...t.env, ...env }, masuk, cetak, galat: buang ? () => {} : gabung ? cetak : luar.galat, tty: !ke && akhir && !t.M };
      const h = await perintah(x, a);
      kode = h === true ? 1 : typeof h === 'number' ? h : 0;
      if (ke) { if (ke !== '/dev/null') tulis(M, ke, (tambah ? baca(M, ke) ?? '' : '') + (tampung.length ? tampung.join('\n') + '\n' : '')); } else masuk = tampung;
      if (kode === 130) return 130;
    }
    return kode;
  }

  // ---------- mysql di terminal ----------
  const bukaMysql = (t, cetak) => { t.mode = 'mysql'; t.sisa = ''; cetak('Welcome to the MySQL monitor.  Commands end with ; or \\g.', `Server version: ${Sql.VERSI} (Ubuntu)`, '', "Type 'help;' or '\\h' for help. Type '\\c' to clear the current input statement.", ''); };
  function hasilSql(S, M, sesi, q) {
    const h = Sql.jalankan(M.sql, sesi, q);
    if (h.galat) { catat(S, 'sql-galat:' + h.no); return [h.galat]; }
    catat(S, 'sql:' + q.trim().replace(/\s+/g, ' '));
    return h.kolom ? Sql.tabelTeks(h) : h.ok === 'Database changed' ? [h.ok] : [h.ok + ' (0.01 sec)', ...(h.info ? [h.info] : [])];
  }
  function jalankanSkrip(S, t, M, sesi, isi, cetak) {
    const p = Sql.pecah(isi); let baris = 1;
    for (const q of [...p.perintah, p.sisa]) {
      const awal = baris + (q.match(/^\s*/)[0].split('\n').length - 1); baris += q.split('\n').length - 1;
      if (!q.replace(/--\s.*|#.*/g, '').trim()) continue;
      const h = Sql.jalankan(M.sql, sesi, q);
      if (h.galat) { cetak(h.galat.replace(/^(ERROR \d+ \(\w+\))/, `$1 at line ${awal}`)); return true; }
      if (h.kolom) cetak(h.kolom.join('\t'), ...h.baris.map((b) => b.map((v) => v ?? 'NULL').join('\t')));
    }
    catat(S, 'sql:skrip'); return false;
  }

  // ---------- Perintah ----------
  const BANTUAN = [
    'Perintah yang dikenal lab ini:',
    '  Berkas    pwd ls cd mkdir touch cat cp mv rm ln echo nano code',
    '  Teks      grep head tail wc sort uniq cut',
    '  Proyek    node npm npx git gitleaks',
    '  Frontend  npm create vite, npm run dev, npx tsc, npx playwright, npx svgo',
    '  Database  mysql mysqldump',
    '  Server    nginx certbot docker systemctl ufw ssh',
    '  Jaringan  curl dig',
    '  Sistem    sudo apt clear history whoami export exit',
    'Sambungkan dengan |  &&  ||  ;  >  >>  <. Tab melengkapi nama file, panah atas mengulang perintah.',
  ];
  const APT = { 'mysql-server': 'mysql', 'mysql-client-core-8.0': 'mysql-client', nginx: 'nginx', certbot: 'certbot', 'python3-certbot-nginx': 'certbot', 'bind9-dnsutils': 'dig', dnsutils: 'dig', curl: 'curl', nodejs: 'node', git: 'git', gitleaks: 'gitleaks', 'docker.io': 'docker', 'docker-compose-v2': 'compose', 'libnginx-mod-http-modsecurity': 'modsecurity', 'modsecurity-crs': 'crs' };
  const PERLU = { mysql: ['mysql', 'mysql-client-core-8.0'], mysqldump: ['mysql', 'mysql-client-core-8.0'], nginx: ['nginx', 'nginx'], certbot: ['certbot', 'certbot'], dig: ['dig', 'bind9-dnsutils'], docker: ['docker', 'docker.io'], gitleaks: ['gitleaks', 'gitleaks'], curl: ['curl', 'curl'], git: ['git', 'git'], node: ['node', 'nodejs'], npm: ['node', 'npm'], npx: ['node', 'npm'] };

  // Mengembalikan true (atau angka) bila gagal.
  async function perintah(x, kata, sudo = false) {
    const { S, t, M, ui, cetak, galat } = x;
    const [c, ...a] = kata;
    const opsi = a.filter((y) => /^-[^-]/.test(y)).join('');
    const isi = a.filter((y) => !y.startsWith('-'));
    const salah = (...b) => { galat(...b); return true; };
    const jalur = (y) => rapikan(y, t.cwd);
    const tolak = (j, teks) => !sudo && milikSistem(j) && !t.M && salah(`${teks}: Permission denied`);
    const bacaMasuk = (nama) => { if (!nama.length) return x.masuk ?? []; const h = []; for (const n of nama) { const y = ikuti(M, jalur(n)); if (y?.t !== 'f') { galat(`${c}: ${n}: ${y ? 'Is a directory' : 'No such file or directory'}`); return null; } h.push(...(y.isi === '' ? [] : y.isi.replace(/\n$/, '').split('\n'))); } return h; };
    if (PERLU[c] && !M.paket.includes(PERLU[c][0]) && !(c.startsWith('mysql') && M.paket.includes('mysql-client'))) return salah(`Command '${c}' not found, but can be installed with:`, `sudo apt install ${PERLU[c][1]}`);

    switch (c) {
      case 'help': cetak(...BANTUAN); return false;
      case 'pwd': cetak(t.cwd); return false;
      case 'whoami': cetak(sudo ? 'root' : 'siswa'); return false;
      case 'hostname': cetak(M.nama); return false;
      case 'date': cetak(new Date().toString()); return false;
      case 'true': case 'sleep': return false;
      case 'false': return true;
      case 'clear': t.keluaran.length = 0; return false;
      case 'history': cetak(...t.riwayat.map((r, i) => `${String(i + 1).padStart(5)}  ${r}`)); return false;
      case 'echo': cetak(a.filter((y) => y !== '-n' && y !== '-e').join(' ')); return false;
      case 'export': for (const y of a) { const i = y.indexOf('='); if (i > 0) t.env[y.slice(0, i)] = y.slice(i + 1); } return false;
      case 'env': cetak(...Object.entries({ HOME: RUMAH, USER: 'siswa', ...x.env }).filter(([k]) => k !== '?').map(([k, v]) => `${k}=${v}`)); return false;
      case 'which': { const n = PERLU[a[0]]; if (n && !M.paket.includes(n[0])) return true; cetak('/usr/bin/' + a[0]); return false; }
      case 'exit':
        if (t.mesin === 'server') { t.mesin = 'laptop'; t.cwd = RUMAH; cetak('logout', `Connection to ${IP_SERVER} closed.`); } else ui.push({ tutupTab: true });
        return false;
      case 'sudo': if (!a.length) return salah('usage: sudo perintah'); return perintah(x, a, true);
      case 'ls': {
        const j = jalur(isi[0] ?? '.'), y = ikuti(M, j);
        if (!y) return salah(`ls: cannot access '${isi[0]}': No such file or directory`);
        if (y.t === 'f') { cetak(isi[0]); return false; }
        const d = lihat(M, j).t === 'l' ? lihat(M, j).ke : j, n = anak(M, d).filter((k) => /a/i.test(opsi) || !k.startsWith('.'));
        if (/l/.test(opsi)) for (const k of n) { const b = lihat(M, rapikan(k, d)), p = milikSistem(j) ? 'root ' : 'siswa'; cetak(`${b.t === 'd' ? 'drwxr-xr-x' : b.t === 'l' ? 'lrwxrwxrwx' : '-rw-r--r--'} ${p} ${String(b.t === 'f' ? b.isi.length : 4096).padStart(6)} ${k}${b.t === 'l' ? ' -> ' + b.ke : ''}`); } else if (n.length) { const s = n.map((k) => (x.tty && lihat(M, rapikan(k, d)).t === 'd' ? k + '/' : k)); if (x.tty) cetak(s.join('  ')); else cetak(...s); }
        return false;
      }
      case 'cd': {
        const j = jalur(isi[0] ?? '~'), y = ikuti(M, j);
        if (!y) return salah(`bash: cd: ${isi[0]}: No such file or directory`);
        if (y.t !== 'd') return salah(`bash: cd: ${isi[0]}: Not a directory`);
        t.cwd = j; return false;
      }
      case 'mkdir':
        if (!isi.length) return salah('mkdir: missing operand');
        for (const n of isi) {
          const j = jalur(n);
          if (tolak(j, `mkdir: cannot create directory '${n}'`)) return true;
          if (lihat(M, j)) { if (/p/.test(opsi)) continue; return salah(`mkdir: cannot create directory '${n}': File exists`); }
          if (!lihat(M, induk(j)) && !/p/.test(opsi)) return salah(`mkdir: cannot create directory '${n}': No such file or directory`);
          folder(M, j);
        }
        return false;
      case 'touch':
        if (!isi.length) return salah('touch: missing file operand');
        for (const n of isi) { const j = jalur(n); if (tolak(j, `touch: cannot touch '${n}'`)) return true; if (!lihat(M, induk(j))) return salah(`touch: cannot touch '${n}': No such file or directory`); if (!lihat(M, j)) tulis(M, j, ''); }
        return false;
      case 'cat': {
        if (!isi.length && !x.masuk) return salah('Tulis nama filenya, misalnya: cat catatan.txt');
        for (const n of isi) if (/modsec|\/etc\/shadow/.test(jalur(n)) && /\/var\/log|shadow/.test(jalur(n)) && !sudo) return salah(`cat: ${n}: Permission denied`);
        const h = bacaMasuk(isi); if (!h) return true; cetak(...h); return false;
      }
      case 'head': case 'tail': {
        const i = a.findIndex((y) => /^-n?\d*$/.test(y)), n = i < 0 ? 10 : Number(a[i].replace(/\D/g, '') || a[i + 1]);
        if (/f/.test(opsi)) galat('Lab ini tidak mendukung tail -f. Menampilkan isi yang sudah ada.');
        const h = bacaMasuk(isi.filter((y) => !(i >= 0 && a[i] === '-n' && y === a[i + 1]))); if (!h) return true; cetak(...(c === 'head' ? h.slice(0, n) : h.slice(-n))); return false;
      }
      case 'wc': { const h = bacaMasuk(isi); if (!h) return true; cetak(/l/.test(opsi) ? `${h.length}${isi[0] ? ' ' + isi[0] : ''}` : `${h.length} ${h.join(' ').split(/\s+/).filter(Boolean).length} ${h.join('\n').length + 1}${isi[0] ? ' ' + isi[0] : ''}`); return false; }
      case 'sort': { const h = bacaMasuk(isi); if (!h) return true; const u = [...h].sort((p, q) => (/n/.test(opsi) ? parseFloat(p) - parseFloat(q) || 0 : p < q ? -1 : p > q ? 1 : 0)); if (/r/.test(opsi)) u.reverse(); cetak(...(/u/.test(opsi) ? [...new Set(u)] : u)); return false; }
      case 'uniq': { const h = bacaMasuk(isi); if (!h) return true; const u = []; for (const b of h) { if (u.at(-1)?.[0] === b) u.at(-1)[1]++; else u.push([b, 1]); } cetak(...u.map(([b, n]) => (/c/.test(opsi) ? `${String(n).padStart(7)} ${b}` : b))); return false; }
      case 'cut': { const g = a.join(' '), d = (g.match(/-d ?(.)/) ?? [, '\t'])[1], f = Number(g.match(/-f ?(\d+)/)?.[1] ?? 1); const pisah = a.includes('-d') ? a[a.indexOf('-d') + 1] : a.find((y) => /^-d./.test(y))?.[2] ?? d; cetak(...(x.masuk ?? bacaMasuk(isi.slice(-1)) ?? []).map((b) => b.split(pisah)[f - 1] ?? '')); return false; }
      case 'grep': {
        if (!isi.length) return salah('Usage: grep [OPTION]... PATTERNS [FILE]...');
        let r; const [pola, ...sumber] = isi; try { r = new RegExp(/F/.test(opsi) ? pola.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : /E|P/.test(opsi) ? pola : pola.replace(/[+?{}()|]/g, '\\$&').replace(/\\\\([|+?(){}])/g, '$1'), /i/.test(opsi) ? 'i' : ''); } catch { return salah('grep: Invalid regular expression'); }
        const file = /r/i.test(opsi) ? (sumber.length ? sumber : ['.']).flatMap((n) => isiFolder(M, jalur(n)).filter((k) => M.berkas[k].t === 'f' && !k.includes('/node_modules/') && !k.includes('/.git/')).map((k) => [k.startsWith(t.cwd + '/') ? k.slice(t.cwd.length + 1) : k, M.berkas[k].isi.split('\n')])) : sumber.length ? sumber.map((n) => [n, bacaMasuk([n])]) : [[null, x.masuk ?? []]];
        if (file.some(([, h]) => !h)) return true;
        let n = 0; for (const [nama, h] of file) { const k = h.map((b, i) => [b, i + 1]).filter(([b]) => r.test(b) !== /v/.test(opsi)); n += k.length; const awal = nama && file.length > 1 || (nama && /r/i.test(opsi)) ? nama + ':' : ''; if (/c/.test(opsi)) cetak(awal + k.length); else if (/o/.test(opsi)) cetak(...k.flatMap(([b]) => b.match(new RegExp(r, 'g' + r.flags)) ?? [])); else cetak(...k.map(([b, i]) => awal + (/n/.test(opsi) ? i + ':' : '') + b)); }
        return !n;
      }
      case 'cp': case 'mv': {
        if (isi.length < 2) return salah(`${c}: missing file operand`);
        const ke = jalur(isi.at(-1)), keDir = ikuti(M, ke)?.t === 'd';
        if (tolak(ke, `${c}: cannot create '${isi.at(-1)}'`)) return true;
        if (isi.length > 2 && !keDir) return salah(`${c}: target '${isi.at(-1)}': No such file or directory`);
        for (const n of isi.slice(0, -1)) {
          const dari = jalur(n), y = M.berkas[dari];
          if (!y) return salah(DASAR.includes(dari) ? `${c}: cannot move '${n}': Device or resource busy` : `${c}: cannot stat '${n}': No such file or directory`);
          if (c === 'cp' && y.t === 'd' && !/r/i.test(opsi)) return salah(`cp: -r not specified; omitting directory '${n}'`);
          const tuju = keDir ? ke + '/' + ujung(dari) : ke;
          if (tuju === dari || tuju.startsWith(dari + '/')) return salah(`${c}: '${n}' and '${isi.at(-1)}' are the same file`);
          if (!lihat(M, induk(tuju))) return salah(`${c}: cannot create '${isi.at(-1)}': No such file or directory`);
          pindah(M, dari, tuju, c === 'cp');
        }
        return false;
      }
      case 'rm':
        if (!isi.length) return salah('rm: missing operand');
        for (const n of isi) {
          const j = jalur(n), y = M.berkas[j];
          if (j === '/') return salah("rm: it is dangerous to operate recursively on '/'", 'rm: use --no-preserve-root to override this failsafe');
          if (!y) { if (/f/.test(opsi)) continue; return salah(`rm: cannot remove '${n}': ${lihat(M, j) ? 'Permission denied' : 'No such file or directory'}`); }
          if (tolak(j, `rm: cannot remove '${n}'`)) return true;
          if (y.t === 'd' && !/r/i.test(opsi)) return salah(`rm: cannot remove '${n}': Is a directory`);
          hapus(M, j); if (ujung(j) === '.git') delete S.git[`${M.nama}:${induk(j)}`];
        }
        return false;
      case 'ln': {
        if (!/s/.test(opsi) || isi.length < 1) return salah('Lab ini hanya mengenal: ln -s SUMBER TUJUAN');
        const ke = jalur(isi[1] ?? '.'), tuju = ikuti(M, ke)?.t === 'd' ? ke + '/' + ujung(isi[0]) : ke;
        if (tolak(tuju, `ln: failed to create symbolic link '${tuju}'`)) return true;
        if (M.berkas[tuju]) return salah(`ln: failed to create symbolic link '${tuju}': File exists`);
        M.berkas[tuju] = { t: 'l', ke: jalur(isi[0]) }; return false;
      }
      case 'nano': case 'vim': case 'vi': case 'gedit': case 'code': {
        if (!isi[0]) { if (c === 'code') { ui.push({ buka: 'kode' }); return false; } return salah(`Tulis nama filenya, misalnya: ${c} catatan.txt`); }
        const j = jalur(isi[0]);
        if (ikuti(M, j)?.t === 'd') { if (c !== 'code') return salah(`${isi[0]} adalah folder, bukan file.`); ui.push({ folder: { mesin: t.mesin, jalur: j } }); return false; }
        if (!lihat(M, induk(j))) return salah(`Folder ${induk(j)} tidak ada.`);
        ui.push({ editor: { mesin: t.mesin, jalur: j, sudo } });
        if (c !== 'code') cetak(`${isi[0]} dibuka di VS Code.`);
        return false;
      }
      case 'node': return node(x, a, salah);
      case 'npm': return npm(x, a, salah);
      case 'npx': return npx(x, a, salah);
      case 'git': return Git.perintah(x, a, salah);
      case 'gh': return salah('Lab ini memakai aplikasi GitHub, bukan perintah gh.');
      case 'gitleaks': return Git.gitleaks(x, a, salah);
      case 'apt': case 'apt-get': return apt(x, a, isi, sudo, salah);
      case 'systemctl': return systemctl(x, a, sudo, salah);
      case 'docker': return docker(x, a, sudo, salah);
      case 'docker-compose': return salah("Versi barunya ditulis tanpa tanda hubung: docker compose");
      case 'nginx': {
        if (a[0] !== '-t') return salah('Lab ini mengenal: sudo nginx -t');
        if (!sudo) return salah('nginx: [emerg] open() "/run/nginx.pid" failed (13: Permission denied)', 'nginx: configuration file /etc/nginx/nginx.conf test failed');
        const h = periksaNginx(M);
        if (h.galat) return salah(h.galat, 'nginx: configuration file /etc/nginx/nginx.conf test failed');
        cetak('nginx: the configuration file /etc/nginx/nginx.conf syntax is ok', 'nginx: configuration file /etc/nginx/nginx.conf test is successful'); return false;
      }
      case 'mysql': {
        const g = a.join(' '), u = g.match(/-u ?(\w+)/)?.[1], e = a.includes('-e') ? a[a.indexOf('-e') + 1] : null;
        const basis = a.filter((y, i) => !y.startsWith('-') && a[i - 1] !== '-u' && a[i - 1] !== '-e' && a[i - 1] !== '-h')[0] ?? null;
        const naskah = e ?? (x.masuk ? x.masuk.join('\n') : null);
        if (!M.layanan.mysql) return salah(masukMysql(S, u ?? 'root', '', M));
        const sesi = { pengguna: u ?? (sudo ? 'root' : 'siswa'), basis: null };
        const masuk = () => { if (basis) { const h = Sql.jalankan(M.sql, sesi, 'USE `' + basis + '`'); if (h.galat) return salah(h.galat); } if (naskah !== null) return jalankanSkrip(S, t, M, sesi, naskah, (...b) => (/^ERROR/.test(b[0]) ? galat(...b) : cetak(...b))); t.sql = sesi; bukaMysql(t, cetak); return false; };
        if (sudo && sesi.pengguna === 'root') return masuk();
        const langsung = a.find((y) => /^-p./.test(y))?.slice(2);
        if (langsung !== undefined || !a.includes('-p')) { const h = masukMysql(S, sesi.pengguna, langsung ?? '', M); return h ? salah(h) : masuk(); }
        if (t.M) return salah('mysql: butuh kata sandi lewat -pSANDI bila dijalankan otomatis.');
        if (basis) { const h = Sql.jalankan(M.sql, sesi, 'USE `' + basis + '`'); if (h.galat) { const s = masukMysql(S, sesi.pengguna, '', M); if (!s) return salah(h.galat); } }
        t.sql = sesi; t.mode = 'sandi'; t.sqlMasukan = naskah; return false;
      }
      case 'mysqldump': {
        const basis = isi.at(-1); if (!sudo) return salah("mysqldump: Got error: 1045: Access denied for user 'siswa'@'localhost' (using password: NO) when trying to connect", 'Di lab ini, pakai: sudo mysqldump NAMA_DATABASE');
        const B = M.sql.basis[basis]; if (!B) return salah(`mysqldump: Got error: 1049: Unknown database '${basis}' when selecting the database`);
        const q = (v) => (v === null ? 'NULL' : typeof v === 'number' ? v : `'${String(v).replace(/[\\']/g, '\\$&').replaceAll('\n', '\\n')}'`);
        for (const [n, T] of Object.entries(B)) { cetak(`DROP TABLE IF EXISTS \`${n}\`;`, Sql.jalankan(M.sql, { pengguna: 'root', basis }, `SHOW CREATE TABLE \`${n}\``).baris[0][1] + ';', ...(T.baris.length ? [`INSERT INTO \`${n}\` VALUES ${T.baris.map((r) => `(${T.kolom.map((k) => q(r[k.nama])).join(',')})`).join(',')};`] : []), ''); }
        return false;
      }
      case 'curl': return curl(x, a, salah);
      case 'dig': {
        const nama = isi.find((y) => !y.startsWith('+')); if (!nama) return salah('Tulis nama domainnya, misalnya: dig +short warungku.example');
        const ip = tanyaDns(S, nama);
        if (a.includes('+short')) { if (ip) cetak(ip); return !ip; }
        cetak(';; QUESTION SECTION:', `;${nama}.  IN  A`, '', ...(ip ? [';; ANSWER SECTION:', `${nama}.  300  IN  A  ${ip}`] : [`;; status: NXDOMAIN, tidak ada jawaban untuk ${nama}`])); return !ip;
      }
      case 'ssh': {
        const [, host] = (isi[0] ?? '').match(/^siswa@(.+)$/) ?? [];
        if (!host) return salah('Di lab ini nama penggunanya siswa, misalnya: ssh siswa@' + IP_SERVER);
        const ip = cariIp(S, M, host);
        if (!ip) return salah(`ssh: Could not resolve hostname ${host}: Name or service not known`);
        if (ip !== IP_SERVER || t.mesin === 'server') return salah(`ssh: connect to host ${host} port 22: Connection timed out`);
        t.mesin = 'server'; t.cwd = RUMAH; cetak('Welcome to Ubuntu 24.04.5 LTS (GNU/Linux x86_64)', '', 'Anda sekarang berada di server, bukan di laptop.'); return false;
      }
      case 'ufw': {
        if (!sudo) return salah('ERROR: You need to be root to run this script');
        if (t.mesin === 'laptop') return salah('Firewall di lab ini hanya ada di server. Masuk dulu lewat ssh.');
        if (a[0] === 'status') { cetak('Status: active', '', 'To                         Action      From', '--                         ------      ----', ...S.firewall.map((f) => `${f.padEnd(26)} ALLOW       Anywhere`)); return false; }
        if (a[0] === 'allow' && a[1]) { if (!/^(OpenSSH|Nginx (Full|HTTP|HTTPS)|\d+(\/tcp)?)$/.test(a[1])) return salah(`ERROR: Could not find a profile matching '${a[1]}'`); if (!S.firewall.includes(a[1])) S.firewall.push(a[1]); cetak('Rule added', 'Rule added (v6)'); return false; }
        return salah("Lab ini mengenal: sudo ufw status, sudo ufw allow 'Nginx Full'");
      }
      case 'certbot': return certbot(x, a, sudo, salah);
      default: if (x.bin && Object.hasOwn(alat, c)) return alat[c](x, a, salah); return salah(`${c}: command not found`, ...(t.M ? [] : ['Ketik help untuk melihat perintah yang dikenal lab ini.'])), 127;
    }
  }

  // ---------- node ----------
  async function node(x, a, salah) {
    const { S, t, M, cetak, galat } = x;
    if (/^(-v|--version)$/.test(a[0] ?? '')) { cetak('v22.24.0'); return false; }
    let env = { ...x.env }; delete env['?'];
    const f = a.find((y) => y.startsWith('--env-file'));
    if (f) { const n = f.includes('=') ? f.split('=')[1] : a[a.indexOf(f) + 1]; const isi = baca(M, rapikan(n, t.cwd)); if (isi === null) return salah(`node: ${n}: not found`), 9; env = { ...bacaEnv(isi), ...env }; }
    if (a.includes('--test')) return uji(x, a, env);
    const i = a.findIndex((y, k) => !y.startsWith('-') && a[k - 1] !== '--env-file');
    if (i < 0) return salah('Tulis nama filenya, misalnya: node server.js');
    let jalur = rapikan(a[i], t.cwd); if (baca(M, jalur) === null && baca(M, jalur + '.js') !== null) jalur += '.js';
    if (baca(M, jalur) === null) return salah('node:internal/modules/cjs/loader:1386', '  throw err;', '  ^', '', `Error: Cannot find module '${jalur}'`, "  code: 'MODULE_NOT_FOUND',", '  requireStack: []', '}', '', 'Node.js v22.24.0');
    const awasi = a.includes('--watch');
    for (;;) {
      const P = jalankanNode(S, { M, cwd: t.cwd, jalur, env, argv: a.slice(i + 1), awasi, cetak: (s, g) => (g ? galat : cetak)(s) });
      if (!t.M) { berjalan.set(t.id, P); t.jalan = a; }
      P.proses.mendengar.then((ya) => { if (ya && !t.M) { t.mode = 'proses'; ubah(); } });
      let kode = await P.akhir;
      if (P.ulang) continue;
      if (awasi && kode !== 130) { // menunggu perubahan berikutnya
        cetak(`Failed running '${jalur.slice(t.cwd.length + 1)}'. Waiting for file changes before restarting...`);
        t.mode = 'proses'; ubah();
        kode = await new Promise((lanjut) => { const W = { M, dir: t.cwd, cwd: t.cwd, jalur, awasi: true, cetak: () => {}, port: null, proses: { henti: () => { hidup.delete(k); lanjut(W.ulang ? 'ulang' : 130); } } }; const k = 'tunggu:' + t.id; hidup.set(k, W); berjalan.set(t.id, W); });
        hidup.delete('tunggu:' + t.id);
        if (kode === 'ulang') continue;
      }
      berjalan.delete(t.id); t.jalan = null;
      return kode === 0 ? false : kode;
    }
  }
  async function uji(x, a, env) {
    const { S, t, M, cetak, galat } = x;
    const minta = a.filter((y) => !y.startsWith('-')).map((y) => rapikan(y, t.cwd));
    const file = minta.length ? minta : Object.keys(petaFile(M, t.cwd)).filter((j) => !j.includes('/node_modules/') && (/[.-]test\.(m?js|cjs)$/.test(j) || /\/test\/.*\.(m?js|cjs)$/.test(j) || /\/test\.m?js$/.test(j))).sort();
    const semua = []; let suite = 0; const mulai = performance.now();
    for (const jalur of file) {
      if (baca(M, jalur) === null) { galat(`Could not find '${jalur}'`); return true; }
      let h = null; const log = [];
      const P = jalankanNode(S, { M, cwd: t.cwd, jalur, env: { NODE_ENV: undefined, ...env }, argv: [], mode: 'uji', cetak: (s, g) => log.push([s, g]), uji: (m) => { h = m; } });
      if (!t.M) berjalan.set(t.id, P);
      const kode = await P.akhir; berjalan.delete(t.id);
      if (kode === 130) return 130;
      if (!h) { galat(...log.map((l) => l[0])); semua.push({ nama: jalur.slice(t.cwd.length + 1), galat: 'test failed', ms: 1, file: jalur }); } else { if (log.length) cetak(...log.map((l) => l[0])); suite += h.suite; semua.push(...h.hasil.map((y) => ({ ...y, file: jalur }))); }
    }
    const ms = (n) => `(${n.toFixed(3)}ms)`, g = semua.filter((y) => y.galat);
    cetak(...semua.map((y) => `${y.lewat ? '﹣' : y.galat ? '✖' : '✔'} ${y.nama} ${ms(y.ms)}${y.lewat ? ' # SKIP' : ''}`), `ℹ tests ${semua.length}`, `ℹ suites ${suite}`, `ℹ pass ${semua.filter((y) => !y.galat && !y.lewat).length}`, `ℹ fail ${g.length}`, 'ℹ cancelled 0', `ℹ skipped ${semua.filter((y) => y.lewat).length}`, 'ℹ todo 0', `ℹ duration_ms ${(performance.now() - mulai).toFixed(3)}`);
    if (g.length) { cetak('', '✖ failing tests:', ''); for (const y of g) cetak(`test at ${y.file.slice(t.cwd.length + 1)}`, `✖ ${y.nama} ${ms(y.ms)}`, '  ' + y.galat.replaceAll('\n', '\n  '), ''); }
    if (!t.M) catat(S, `uji:${semua.length - g.length}:${g.length}`);
    return g.length > 0;
  }

  // ---------- npm ----------
  // nama: [versi terbaru, jumlah paket ikutannya]. Angkanya dari npm sungguhan.
  const KATALOG = { react: ['19.3.1', 1], 'react-dom': ['19.3.1', 2], vite: ['8.4.6', 15], '@vitejs/plugin-react': ['6.4.0', 2], '@types/react': ['19.3.4', 2], '@types/react-dom': ['19.3.0', 1], typescript: ['5.9.3', 1], '@playwright/test': ['1.66.1', 3], svgo: ['4.0.1', 15], express: ['5.3.0', 68], mysql2: ['3.27.0', 11], helmet: ['9.0.0', 1], 'express-rate-limit': ['8.7.6', 2], 'express-session': ['1.19.0', 11], bcryptjs: ['3.0.3', 1], 'sanitize-html': ['2.19.0', 16], lodash: ['4.18.1', 1], cors: ['2.8.5', 3], eslint: ['10.17.0', 77] };
  const banding = (p, q) => { const a = p.split('.').map(Number), b = q.split('.').map(Number); return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; };
  const rentanKah = (n, v) => n === 'lodash' && banding(v, '4.17.23') <= 0;
  const KERENTANAN = { lodash: { rentang: '<=4.17.23', tingkat: 'high', isi: [['Command Injection in lodash', 'GHSA-35jh-r3h4-6jhm'], ['Regular Expression Denial of Service (ReDoS) in lodash', 'GHSA-29mw-wpgm-hmr9'], ['lodash vulnerable to Code Injection via `_.template` imports key names', 'GHSA-r5fr-rjxr-66jc'], ['Lodash has Prototype Pollution Vulnerability in `_.unset` and `_.omit` functions', 'GHSA-xxjr-mmjv-4gpg']] } };
  const bacaPaket = (M, d) => { const s = baca(M, d + '/package.json'); if (s === null) return null; try { return JSON.parse(s); } catch { return 'rusak'; } };
  const tulisJson = (M, j, o) => tulis(M, j, JSON.stringify(o, null, 2) + '\n');
  const versiDi = (M, d, n) => { try { return JSON.parse(baca(M, `${d}/node_modules/${n}/package.json`)).version; } catch { return null; } };
  function pasangPaket(M, d, n, v) { tulisJson(M, `${d}/node_modules/${n}/package.json`, { name: n, version: v }); }
  function kunciPaket(M, d, p) { const semua = { ...p.dependencies, ...p.devDependencies }; tulisJson(M, d + '/package-lock.json', { name: p.name ?? ujung(d), version: p.version, lockfileVersion: 3, requires: true, packages: { '': { name: p.name, version: p.version, dependencies: p.dependencies, devDependencies: p.devDependencies }, ...Object.fromEntries(Object.keys(semua).sort().map((n) => ['node_modules/' + n, { version: versiDi(M, d, n) }])) } }); }
  const versiKunci = (M, d, n) => { try { return JSON.parse(baca(M, d + '/package-lock.json')).packages['node_modules/' + n]?.version; } catch { return undefined; } };
  const cariRentan = (M, d, p) => Object.keys({ ...p.dependencies, ...p.devDependencies }).filter((n) => KERENTANAN[n] && rentanKah(n, versiDi(M, d, n) ?? versiKunci(M, d, n) ?? '9.9.9'));

  async function npm(x, a, salah) {
    const { S, t, M, cetak } = x; const d = t.cwd, pj = d + '/package.json';
    if (/^(-v|--version)$/.test(a[0] ?? '')) { cetak('10.9.8'); return false; }
    if (['create', 'init'].includes(a[0]) && a[1] && !a[1].startsWith('-')) return alat['create-vite'](x, a.slice(1), salah);
    if (a[0] === 'init') { const p = { name: ujung(d).toLowerCase(), version: '1.0.0', type: 'module', main: 'server.js', scripts: { start: 'node server.js' } }; tulisJson(M, pj, p); cetak(`Wrote to ${pj}:`, '', JSON.stringify(p, null, 2)); return false; }
    const p = bacaPaket(M, d);
    if (p === 'rusak') return salah('npm error code EJSONPARSE', `npm error path ${pj}`, 'npm error JSON.parse Failed to parse JSON data.');
    const akhir = (baru) => { const r = cariRentan(M, d, p), n = Object.keys({ ...p.dependencies, ...p.devDependencies }).reduce((s, k) => s + (KATALOG[k]?.[1] ?? 1), 0); cetak('', `${baru ? `added ${baru} package${baru > 1 ? 's' : ''}` : 'up to date'}, and audited ${n + 1} packages in 1s`, '', ...(r.length ? [`${r.length} high severity vulnerabilit${r.length > 1 ? 'ies' : 'y'}`, '', 'To address all issues, run:', '  npm audit fix', '', 'Run `npm audit` for details.'] : ['found 0 vulnerabilities'])); };
    const skrip = async (nama) => {
      const q = p?.scripts?.[nama]; if (!q) return salah(`npm error Missing script: "${nama}"`, 'npm error', 'npm error To see a list of scripts, run:', 'npm error   npm run');
      cetak('', `> ${p.name}@${p.version} ${nama}`, `> ${q}`, '');
      return jalankanBaris(S, t, M, [q, ...a.slice(a.indexOf('--') + 1 || a.length)].join(' '), { ui: x.ui, cetak: x.cetak, galat: x.galat, bin: true });
    };
    if (a[0] === 'ci') {
      if (baca(M, d + '/package-lock.json') === null) return salah('npm error code EUSAGE', 'npm error The `npm ci` command can only install with an existing package-lock.json.');
      const semua = Object.keys({ ...p.dependencies, ...p.devDependencies });
      for (const n of semua) if (!versiKunci(M, d, n)) return salah('npm error code EUSAGE', 'npm error `npm ci` can only install packages when your package.json and package-lock.json are in sync.', `npm error Missing: ${n} from lock file`);
      hapus(M, d + '/node_modules'); for (const n of semua) pasangPaket(M, d, n, versiKunci(M, d, n));
      akhir(semua.reduce((s, k) => s + (KATALOG[k]?.[1] ?? 1), 0)); return false;
    }
    if (['install', 'i', 'add'].includes(a[0])) {
      const q = p ?? { name: undefined }; const dev = a.includes('-D') || a.includes('--save-dev'); let tambah = 0;
      const mintaan = a.slice(1).filter((y) => !y.startsWith('-')).map((y) => { const i = y.lastIndexOf('@'); return i > 0 ? [y.slice(0, i), y.slice(i + 1)] : [y, null]; });
      for (const [n, v] of mintaan) { if (!KATALOG[n]) return salah('npm error code E404', `npm error 404 Not Found - GET https://registry.npmjs.org/${n}`, `npm error 404 Lab ini hanya menyediakan: ${Object.keys(KATALOG).join(', ')}.`); if (v && v !== 'latest' && !/^\d+\.\d+\.\d+$/.test(v)) return salah('npm error code ETARGET', `npm error notarget No matching version found for ${n}@${v}.`); }
      for (const [n, v] of mintaan) { const w = !v || v === 'latest' ? KATALOG[n][0] : v; const ke = dev ? 'devDependencies' : 'dependencies'; if (versiDi(M, d, n) !== w) tambah += KATALOG[n][1]; q[ke] = Object.fromEntries(Object.entries({ ...q[ke], [n]: '^' + w }).sort()); pasangPaket(M, d, n, w); }
      if (!mintaan.length) { if (!p) return salah('npm error code ENOENT', `npm error path ${pj}`, 'npm error enoent Could not read package.json'); for (const [n, r] of Object.entries({ ...q.dependencies, ...q.devDependencies })) { if (!KATALOG[n]) return salah('npm error code E404', `npm error 404 Not Found - GET https://registry.npmjs.org/${n}`); if (!versiDi(M, d, n)) { tambah += KATALOG[n][1]; pasangPaket(M, d, n, versiKunci(M, d, n) ?? (/^\d/.test(r) ? r : n === 'lodash' && /4\.17\.20/.test(r) && versiKunci(M, d, n) ? r.slice(1) : KATALOG[n][0])); } } }
      tulisJson(M, pj, JSON.parse(JSON.stringify(q))); Object.assign(p ?? {}, q); kunciPaket(M, d, q);
      if (!p) { cetak('', `added ${tambah} packages in 1s`); return false; }
      akhir(tambah); return false;
    }
    if (!p) return salah('npm error code ENOENT', `npm error path ${pj}`, 'npm error errno -2', 'npm error enoent Could not read package.json: Error: ENOENT: no such file or directory');
    if (['uninstall', 'remove', 'rm', 'un'].includes(a[0])) { for (const n of a.slice(1)) { delete p.dependencies?.[n]; delete p.devDependencies?.[n]; hapus(M, `${d}/node_modules/${n}`); } tulisJson(M, pj, p); kunciPaket(M, d, p); cetak('', `removed ${a.length - 1} package`); return false; }
    if (['ls', 'list'].includes(a[0])) { cetak(`${p.name}@${p.version} ${d}`, ...Object.keys({ ...p.dependencies, ...p.devDependencies }).sort().map((n, i, s) => `${i === s.length - 1 ? '└──' : '├──'} ${n}@${versiDi(M, d, n) ?? 'UNMET DEPENDENCY'}`)); return false; }
    if (a[0] === 'audit') {
      if (baca(M, d + '/package-lock.json') === null) return salah('npm error code ENOLOCK', 'npm error audit This command requires an existing lockfile.');
      const r = cariRentan(M, d, p); if (!t.M) catat(S, 'audit:' + r.length);
      if (a[1] === 'fix') { for (const n of r) { const ke = p.dependencies?.[n] ? 'dependencies' : 'devDependencies'; p[ke][n] = p[ke][n]; pasangPaket(M, d, n, KATALOG[n][0]); } kunciPaket(M, d, p); cetak('', r.length ? `changed ${r.length} package, and audited ${Object.keys({ ...p.dependencies }).length * 9} packages in 1s` : 'up to date, audited in 1s', '', 'found 0 vulnerabilities'); return false; }
      if (!r.length) { cetak('found 0 vulnerabilities'); return false; }
      cetak('# npm audit report', ''); for (const n of r) { const k = KERENTANAN[n]; cetak(`${n}  ${k.rentang}`, `Severity: ${k.tingkat}`, ...k.isi.map(([j, g]) => `${j} - https://github.com/advisories/${g}`), 'fix available via `npm audit fix`', `node_modules/${n}`, ''); }
      cetak(`${r.length} high severity vulnerability`, '', 'To address all issues, run:', '  npm audit fix'); return true;
    }
    if (a[0] === 'test' || a[0] === 't') return skrip('test');
    if (a[0] === 'start') return skrip('start');
    if (a[0] === 'run') { if (!a[1]) { cetak(`Scripts available in ${p.name}@${p.version} via \`npm run\`:`, ...Object.entries(p.scripts ?? {}).flatMap(([n, q]) => [`  ${n}`, `    ${q}`])); return false; } return skrip(a[1]); }
    return salah('Lab ini mengenal: npm init -y, install, ci, uninstall, ls, audit, test, start, run.');
  }
  function npx(x, a, salah) {
    const { t, M, cetak } = x; a = a.filter((y) => y !== '-y' && y !== '--yes');
    if (a[0] !== 'eslint' && Object.hasOwn(alat, a[0]) && a[0] !== 'create-vite') return a[0] === 'svgo' || versiDi(M, t.cwd, a[0] === 'playwright' ? '@playwright/test' : a[0] === 'tsc' ? 'typescript' : a[0]) ? alat[a[0]](x, a.slice(1), salah) : salah(`npm error could not determine executable to run`, `Pasang dulu paketnya di folder proyek ini.`);
    if (a[0] !== 'eslint') return salah('Lab ini mengenal: npx eslint, vite, tsc, playwright, svgo.');
    const d = t.cwd; if (!versiDi(M, d, 'eslint')) return salah('ESLint belum dipasang. Jalankan dulu: npm install -D eslint');
    const h = lint(M, d); if (h.galat) return salah('', `ESLint: 10.17.0`, '', h.galat), 2;
    const per = {}; for (const m of h) (per[m.jalur] ??= []).push(m);
    if (!h.length) return false;
    for (const [j, m] of Object.entries(per)) { const l1 = Math.max(...m.map((y) => `${y.baris}:${y.kolom}`.length)), l2 = Math.max(...m.map((y) => y.pesan.length)); cetak('', j, ...m.map((y) => `  ${`${y.baris}:${y.kolom}`.padEnd(l1)}  error  ${y.pesan.padEnd(l2)}  ${y.aturan}`)); }
    cetak('', `✖ ${h.length} problem${h.length > 1 ? 's' : ''} (${h.length} error${h.length > 1 ? 's' : ''}, 0 warnings)`, ''); return true;
  }
  // Membaca eslint.config.js lalu memeriksa empat pola berbahaya yang diajarkan di lab.
  function lint(M, d, hanya) {
    const c = baca(M, d + '/eslint.config.js'); if (c === null) return { galat: "ESLint couldn't find an eslint.config.(js|mjs|cjs) file." };
    const aturan = [];
    if (/no-eval/.test(c)) aturan.push([/\beval\(/g, 0, '`eval` can be harmful', 'no-eval']);
    const P = { "TemplateLiteral[expressions.length>0]": /\.(?:query|execute)\(\s*(`[^`]*\$\{[^`]*`)/g, BinaryExpression: /\.(?:query|execute)\(\s*((['"`])(?:(?!\2)[^\n])*\2\s*\+)/g, innerHTML: /([\w.]+(?:\([^()\n]*\))?(?:\.\w+)*\.innerHTML\s*\+?=(?!=))/g };
    for (const s of c.split('selector:').slice(1)) for (const [k, r] of Object.entries(P)) if (s.split('message')[0].includes(k)) aturan.push([r, 1, (s.match(/message:\s*(['"`])(.*?)\1/)?.[2] ?? 'Using this syntax is not allowed').replace(/\.$/, ''), 'no-restricted-syntax']);
    const h = [];
    for (const [j, isi] of Object.entries(petaFile(M, d))) {
      if (!/\.m?js$/.test(j) || j.includes('/node_modules/') || j.endsWith('eslint.config.js') || (hanya && hanya !== j)) continue;
      const bersih = isi.replace(/\/\/.*$/gm, (m) => ' '.repeat(m.length));
      for (const [r, g, pesan, nama] of aturan) for (const m of bersih.matchAll(r)) { const i = m.index + (g ? m[0].indexOf(m[1]) : 0), s = isi.slice(0, i).split('\n'); h.push({ jalur: j, baris: s.length, kolom: s.at(-1).length + 1, pesan, aturan: nama }); }
    }
    return h.sort((p, q) => (p.jalur < q.jalur ? -1 : p.jalur > q.jalur ? 1 : p.baris - q.baris));
  }

  // ---------- apt dan layanan ----------
  function apt(x, a, isi, sudo, salah) {
    const { S, M, cetak } = x;
    if (!['update', 'install', 'remove', 'upgrade'].includes(a[0])) return salah('Lab ini mengenal: sudo apt update, sudo apt install NAMA');
    if (!sudo) return salah(a[0] === 'update' ? 'E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)' : 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)', 'E: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?');
    if (a[0] === 'update' || a[0] === 'upgrade') { cetak('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease', 'Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease', 'Reading package lists... Done', 'Building dependency tree... Done', 'All packages are up to date.'); return false; }
    const nama = isi.slice(1); if (!nama.length) return salah(`Tulis nama paketnya, misalnya: sudo apt ${a[0]} nginx`);
    for (const n of nama) if (!APT[n]) return salah(`E: Unable to locate package ${n}`);
    cetak('Reading package lists... Done', 'Building dependency tree... Done');
    for (const n of nama) {
      const p = APT[n];
      if (a[0] === 'remove') { M.paket = M.paket.filter((y) => y !== p); delete M.layanan[p]; cetak(`Removing ${n} ...`); continue; }
      if (M.paket.includes(p)) { cetak(`${n} is already the newest version.`); continue; }
      M.paket.push(p); cetak(`Setting up ${n} ...`);
      if (p === 'mysql') M.layanan.mysql = true; if (p === 'nginx') pasangNginx(M); if (p === 'docker') M.layanan.docker = true;
      if (p === 'modsecurity') { if (!M.paket.includes('nginx')) { M.paket.push('nginx'); cetak('Setting up nginx ...'); pasangNginx(M); } Waf.pasang(M, tulis, 'modul'); } if (p === 'crs') Waf.pasang(M, tulis, 'crs');
    }
    cetak('Processing triggers for man-db (2.12.0-4build2) ...'); catat(S, 'apt:' + nama.join(',')); return false;
  }
  function systemctl(x, a, sudo, salah) {
    const { S, M, cetak } = x; const [aksi, mentah] = a.filter((y) => !y.startsWith('-')), n = (mentah ?? '').replace(/\.service$/, '');
    const punya = { mysql: M.paket.includes('mysql') || 'mysql' in M.layanan, nginx: M.paket.includes('nginx'), docker: M.paket.includes('docker'), warung: 'warung' in M.layanan }[n];
    if (!n) return salah('Tulis nama layanannya, misalnya: systemctl status mysql');
    if (!punya) return salah(aksi === 'status' ? `Unit ${n}.service could not be found.` : `Failed to ${aksi} ${n}.service: Unit ${n}.service not found.`);
    if (aksi === 'status') { const h = M.layanan[n]; cetak(`${h ? '●' : '○'} ${n}.service - ${{ mysql: 'MySQL Community Server', nginx: 'A high performance web server and a reverse proxy server', docker: 'Docker Application Container Engine', warung: 'Aplikasi pesanan warung (Node.js)' }[n]}`, `     Loaded: loaded (/usr/lib/systemd/system/${n}.service; enabled; preset: enabled)`, `     Active: ${h ? 'active (running)' : 'inactive (dead)'}`); return h ? false : 3; }
    if (!['start', 'stop', 'restart', 'reload', 'enable', 'disable'].includes(aksi)) return salah(`Unknown command verb '${aksi}'.`);
    if (!sudo) return salah(`Failed to ${aksi} ${n}.service: Interactive authentication required.`);
    if (['enable', 'disable'].includes(aksi)) return false;
    if (n === 'warung' && aksi !== 'start') for (const P of [...hidup.values()]) if (P.M === M && P.port === M.otomatis.port) henti(P);
    if (aksi === 'stop') M.layanan[n] = false;
    else if (n === 'nginx') { if (aksi === 'reload' && !M.layanan.nginx) return salah('nginx.service is not active, cannot reload.'); const h = muatNginx(M); if (h.galat) { tambahLog(M, '/var/log/nginx/error.log', h.galat); return salah('Job for nginx.service failed.', 'Jalankan sudo nginx -t untuk melihat sebabnya.'); } } else M.layanan[n] = true;
    return void S;
  }
  function certbot(x, a, sudo, salah) {
    const { S, t, M, cetak } = x;
    if (t.mesin === 'laptop') return salah('certbot dijalankan di server, bukan di laptop. Masuk dulu lewat ssh.');
    if (!sudo) return salah('The following error was encountered:', "[Errno 13] Permission denied: '/var/log/letsencrypt/.certbot.lock'");
    const d = a[a.indexOf('-d') + 1]; if (!a.includes('--nginx') || !a.includes('-d') || !d) return salah('Lab ini mengenal: sudo certbot --nginx -d NAMA_DOMAIN');
    if (tanyaDns(S, d) !== IP_SERVER) return salah('Certbot failed to authenticate some domains (authenticator: nginx).', `  Domain: ${d}`, `  Detail: DNS problem: NXDOMAIN looking up A for ${d}`);
    if (!S.firewall.some((f) => /nginx (full|http)$/i.test(f) || /^80/.test(f))) return salah('Certbot failed to authenticate some domains (authenticator: nginx).', `  Domain: ${d}`, `  Detail: ${IP_SERVER}: Timeout during connect (likely firewall problem)`);
    const j = anak(M, '/etc/nginx/sites-enabled').map((n) => '/etc/nginx/sites-enabled/' + n).find((f) => new RegExp(`server_name[^;]*\\b${d.replaceAll('.', '\\.')}\\b`).test(baca(M, f) ?? ''));
    if (!j) return salah(`Could not automatically find a matching server block for ${d}. Set the \`server_name\` directive to use the Nginx installer.`);
    const isi = baca(M, j);
    if (!/managed by Certbot/.test(isi)) tulis(M, j, isi.replace(/^ *listen 80;\n/m, '').replace(/\}\s*$/, `\n    listen 443 ssl; # managed by Certbot\n    ssl_certificate /etc/letsencrypt/live/${d}/fullchain.pem; # managed by Certbot\n    ssl_certificate_key /etc/letsencrypt/live/${d}/privkey.pem; # managed by Certbot\n}\n\nserver {\n    if ($host = ${d}) {\n        return 301 https://$host$request_uri;\n    } # managed by Certbot\n\n    listen 80;\n    server_name ${d};\n    return 404; # managed by Certbot\n}\n`));
    tulis(M, `/etc/letsencrypt/live/${d}/fullchain.pem`, '-----BEGIN CERTIFICATE-----\n(contoh)\n-----END CERTIFICATE-----\n');
    const h = muatNginx(M); if (h.galat) return salah(h.galat);
    cetak(`Requesting a certificate for ${d}`, '', 'Successfully received certificate.', `Certificate is saved at: /etc/letsencrypt/live/${d}/fullchain.pem`, 'Deploying certificate', `Successfully deployed certificate for ${d} to ${j}`, `Congratulations! You have successfully enabled HTTPS on https://${d}`); return false;
  }

  // ---------- curl ----------
  const ALASAN = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 413: 'Payload Too Large', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway' };
  const kepalaTeks = (h) => [`HTTP/1.1 ${h.status} ${ALASAN[h.status] ?? ''}`, ...Object.entries(h.kepala).flatMap(([k, v]) => [].concat(v).map((w) => `${k.replace(/(^|-)\w/g, (c) => c.toUpperCase())}: ${w}`))];
  async function curl(x, a, salah) {
    const { S, t, M, cetak } = x; const o = { metode: null, kepala: {}, badan: undefined, mesin: M, asal: 'curl' }; let url = null, ikut = false, kepala = false, keFile = null, tulisan = null;
    for (let i = 0; i < a.length; i++) {
      const y = a[i];
      if (y === '-X' || y === '--request') o.metode = a[++i]; else if (y === '-H' || y === '--header') { const [k, ...v] = (a[++i] ?? '').split(':'); o.kepala[k.trim().toLowerCase()] = v.join(':').trim(); } else if (['-d', '--data', '--json', '--data-raw'].includes(y)) { o.badan = (o.badan ? o.badan + '&' : '') + a[++i]; if (y === '--json') o.kepala['content-type'] ??= 'application/json'; } else if (y === '-A') o.kepala['user-agent'] = a[++i]; else if (y === '-b') o.kepala.cookie = a[++i]; else if (y === '-o') keFile = a[++i]; else if (y === '-w') tulisan = a[++i]; else if (y.startsWith('-') && !y.startsWith('--')) { if (/i/.test(y)) kepala = true; if (/I/.test(y)) { kepala = true; o.metode = 'HEAD'; } if (/L/.test(y)) ikut = true; } else if (!y.startsWith('--')) url = y;
    }
    if (!url) return salah("curl: try 'curl --help' for more information");
    if (o.badan !== undefined) { o.metode ??= 'POST'; o.kepala['content-type'] ??= 'application/x-www-form-urlencoded'; } o.metode ??= 'GET';
    const h = await (ikut ? mintaIkuti : minta)(S, encodeURI(decodeURI(url.replace(/%(?![0-9a-f]{2})/gi, '%25'))), o);
    if (h.gagal) { const host = url.replace(/^\w+:\/\//, '').split(/[:/]/)[0], port = url.replace(/^\w+:\/\//, '').match(/^[^/]*:(\d+)/)?.[1] ?? (url.startsWith('https') ? 443 : 80); return salah({ ERR_NAME_NOT_RESOLVED: `curl: (6) Could not resolve host: ${host}`, ERR_CONNECTION_TIMED_OUT: `curl: (28) Failed to connect to ${host} port ${port}: Connection timed out`, ERR_EMPTY_RESPONSE: 'curl: (52) Empty reply from server' }[h.gagal] ?? `curl: (7) Failed to connect to ${host} port ${port} after 0 ms: Couldn't connect to server`), 7; }
    if (kepala) cetak(...kepalaTeks(h), '');
    if (keFile && keFile !== '/dev/null') tulis(M, rapikan(keFile, t.cwd), h.isi); else if (!keFile && h.isi) cetak(...h.isi.replace(/\n$/, '').split('\n').slice(0, 80));
    if (tulisan) cetak(tulisan.replace('%{http_code}', h.status).replace(/\\n/g, ''));
    return false;
  }

  // ---------- Docker ----------
  const RESMI = { 'node:22-slim': 229, 'node:22-alpine': 161, 'node:22': 1130, 'mysql:8.4': 777, 'mysql:8': 777, 'mysql:8.0': 772, 'nginx:alpine': 49 };
  let nomorK = 0;
  const idAcak = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const kontainerBaru = (S, o) => { const id = idAcak(); const M = { nama: 'k' + id, berkas: {}, paket: ['node'], layanan: {}, sql: Sql.baru(), ip: `172.18.0.${2 + (nomorK++ % 200)}`, jaringan: o.jaringan ?? 'bridge-' + id, jalan: true, log: [] }; const k = { id, nama: o.nama, image: o.image, layanan: o.layanan, port: o.port ?? [], proyek: o.proyek ?? null, M }; S.docker.kontainer.push(k); return k; };
  async function nyalakanKontainer(S, k, env, volume = {}) {
    const M = k.M, resmi = k.image.split(':')[0]; M.jalan = true;
    if (resmi === 'mysql') {
      if (!env.MYSQL_ROOT_PASSWORD && !env.MYSQL_RANDOM_ROOT_PASSWORD) { M.jalan = false; M.log.push('[ERROR] [Entrypoint]: Database is uninitialized and password option is not specified', '    You need to specify one of the following as an environment variable:', '    - MYSQL_ROOT_PASSWORD', '    - MYSQL_ALLOW_EMPTY_PASSWORD', '    - MYSQL_RANDOM_ROOT_PASSWORD'); return; }
      M.layanan.mysql = true;
      if (!Object.keys(M.sql.basis).length) {
        const akar = { pengguna: 'root', basis: null }; M.sql.pengguna.root = { sandi: env.MYSQL_ROOT_PASSWORD, hak: { '*': ['ALL'] } };
        if (env.MYSQL_DATABASE) Sql.jalankan(M.sql, akar, `CREATE DATABASE \`${env.MYSQL_DATABASE}\``);
        if (env.MYSQL_USER) M.sql.pengguna[env.MYSQL_USER] = { sandi: env.MYSQL_PASSWORD ?? '', hak: env.MYSQL_DATABASE ? { [env.MYSQL_DATABASE]: ['ALL'] } : {} };
        for (const [j, isi] of Object.entries(volume)) if (/^\/docker-entrypoint-initdb\.d.*\.sql$/.test(j)) { M.log.push(`[Note] [Entrypoint]: /usr/local/bin/docker-entrypoint.sh: running ${j}`); const s = { pengguna: 'root', basis: env.MYSQL_DATABASE ?? null }, p = Sql.pecah(isi); for (const q of [...p.perintah, p.sisa]) if (q.replace(/--\s.*/g, '').trim()) { const h = Sql.jalankan(M.sql, s, q); if (h.galat) { M.log.push(h.galat); M.jalan = false; return; } } }
        M.log.push('[Note] [Entrypoint]: MySQL init process done. Ready for start up.');
      }
      M.log.push('[System] [MY-010931] [Server] /usr/sbin/mysqld: ready for connections. Version: \'8.4.6\'  socket: \'/var/run/mysqld/mysqld.sock\'  port: 3306  MySQL Community Server - GPL.'); return;
    }
    const I = S.docker.image[k.image]; if (!I) return;
    for (const [j, isi] of Object.entries({ ...I.berkas, ...volume })) { folder(M, induk(j)); M.berkas[j] = { t: 'f', isi }; }
    for (const n of I.paket) pasangPaket(M, I.cwd, n[0], n[1]);
    const naskah = I.cmd.filter((y) => !y.startsWith('-') && y !== 'node')[0]; let jalur = naskah && rapikan(naskah, I.cwd);
    if (I.cmd[0] === 'npm') { const p = bacaPaket(M, I.cwd); jalur = rapikan((p?.scripts?.start ?? 'node server.js').split(' ').filter((y) => !y.startsWith('-') && y !== 'node')[0], I.cwd); }
    const port = Number(env.PORT ?? I.port ?? 3000); M.otomatis = { cwd: I.cwd, jalur, env: { ...I.env, ...env }, port };
    M.log = M.log.slice(-200);
    const P = jalankanNode(S, { M, cwd: I.cwd, jalur, env: M.otomatis.env, cetak: (s) => M.log.push(...s.split('\n')) });
    const kode = await Promise.race([P.proses.mendengar.then((y) => (y ? null : P.akhir)), P.akhir]);
    if (kode !== null) { M.jalan = false; M.kode = kode; } else M.otomatis.port = P.port;
  }
  const hentiKontainer = (k) => { for (const P of [...hidup.values()]) if (P.M === k.M) henti(P); k.M.jalan = false; k.M.kode = 0; };
  const hapusKontainer = (S, k) => { hentiKontainer(k); S.docker.kontainer = S.docker.kontainer.filter((y) => y !== k); };

  function bangun(x, d, fileD, tag) {
    const { S, M, cetak, galat } = x; const isi = baca(M, fileD);
    if (isi === null) { galat('ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory'); return false; }
    const abai = (baca(M, d + '/.dockerignore') ?? '').split('\n').map((y) => y.trim().replace(/\/$/, '')).filter((y) => y && !y.startsWith('#'));
    const I = { berkas: {}, paket: [], cwd: '/', cmd: ['node'], env: {}, port: null, pengguna: 'root', lapis: [] }; const V = { nama: 'bangun', berkas: I.berkas2 = {}, paket: ['node'], layanan: {} };
    const baris = isi.replace(/\\\n/g, ' ').split('\n').map((y) => y.trim()).filter((y) => y && !y.startsWith('#')), n = baris.filter((y) => !/^(EXPOSE|CMD|USER|ENV)/i.test(y)).length; let no = 0;
    const gagal = (t, b) => { galat(`ERROR: failed to solve: ${t}`, ...(b ? [`  >>> ${b}`] : [])); return false; };
    if (!/^FROM /i.test(baris[0] ?? '')) return gagal('no build stage in current context');
    cetak('[+] Building', ' => [internal] load build definition from Dockerfile');
    for (const b of baris) {
      const [, op, arg] = b.match(/^(\w+)\s+(.*)$/) ?? []; const O = op?.toUpperCase();
      if (O === 'FROM') { I.dasar = arg.split(' ')[0]; if (!RESMI[I.dasar]) return gagal(`${I.dasar}: failed to resolve source metadata for docker.io/library/${I.dasar}: not found`); } else if (O === 'WORKDIR') { I.cwd = rapikan(arg, I.cwd); folder(V, I.cwd); } else if (O === 'COPY') {
        const p = arg.split(/\s+/).filter((y) => !y.startsWith('--')), ke = p.pop();
        for (const s of p) { const pola = s.replace('*', ''); const cocok = s === '.' ? Object.entries(petaFile(M, d)) : s.includes('*') ? Object.entries(petaFile(M, d)).filter(([j]) => ujung(j).startsWith(pola.split('.json')[0]) && induk(j) === d) : Object.entries(petaFile(M, rapikan(s, d))); if (!cocok.length) return gagal(`failed to compute cache key: failed to calculate checksum: "/${s}": not found`, b);
          for (const [j, t] of cocok) { const r = j.slice(d.length + 1); if (abai.some((y) => r === y || r.startsWith(y + '/') || r.split('/')[0] === y) || r.startsWith('.git/')) continue; const asal = rapikan(s, d); tulis(V, s === '.' || s.includes('*') ? rapikan(r, rapikan(ke, I.cwd)) : asal === j ? (ke.endsWith('/') || ke === '.' ? rapikan(ujung(j), rapikan(ke, I.cwd)) : rapikan(ke, I.cwd)) : rapikan(j.slice(asal.length + 1), rapikan(ke, I.cwd)), t); } }
      } else if (O === 'RUN') {
        if (/npm (ci|install|i)\b/.test(arg)) { const p = bacaPaket(V, I.cwd); if (!p || p === 'rusak') return gagal(`process "/bin/sh -c ${arg}" did not complete successfully: exit code: 254`, b); if (/npm ci/.test(arg) && baca(V, I.cwd + '/package-lock.json') === null) return gagal(`process "/bin/sh -c ${arg}" did not complete successfully: exit code: 1`, b); for (const q of Object.keys({ ...p.dependencies, ...(/omit=dev|production/.test(arg) ? {} : p.devDependencies) })) I.paket.push([q, versiKunci(V, I.cwd, q) ?? KATALOG[q]?.[0] ?? '1.0.0']); }
      } else if (O === 'ENV') { const m = arg.match(/^(\w+)[= ](.*)$/); if (m) I.env[m[1]] = m[2].replace(/^"|"$/g, ''); } else if (O === 'EXPOSE') I.port = Number(arg); else if (O === 'USER') I.pengguna = arg; else if (O === 'CMD' || O === 'ENTRYPOINT') { try { I.cmd = JSON.parse(arg); } catch { I.cmd = arg.split(/\s+/); } } else return gagal(`dockerfile parse error: unknown instruction: ${b.split(' ')[0]}`);
      if (!/^(EXPOSE|CMD|USER|ENV|ENTRYPOINT)$/.test(O)) cetak(` => [${++no}/${n}] ${b}`);
    }
    delete I.berkas2; I.berkas = petaFile(V, '/'); I.id = idAcak(); I.mb = RESMI[I.dasar] + I.paket.length * 4; S.docker.image[tag] = I;
    cetak(' => exporting to image', ` => => naming to docker.io/library/${tag}`); catat(S, 'docker:build:' + tag); return true;
  }
  const PORTK = (k) => k.port.map((p) => `0.0.0.0:${p[0]}->${p[1]}/tcp`).join(', ');
  async function docker(x, a, sudo, salah) {
    const { S, t, M, cetak } = x; const D = S.docker;
    if (t.mesin === 'server') return salah('Di lab ini Docker dipakai di laptop. Ketik exit untuk kembali.');
    if (/^(-v|--version|version)$/.test(a[0] ?? '')) { cetak('Docker version 29.1.3, build 29.1.3-0ubuntu3~24.04.2'); return false; }
    if (!sudo) return salah('permission denied while trying to connect to the docker API at unix:///var/run/docker.sock', 'Tambahkan sudo di depannya.');
    if (!M.layanan.docker) return salah('failed to connect to the docker API at unix:///var/run/docker.sock; check if the daemon is running');
    const cari = (n) => D.kontainer.find((k) => k.nama === n || k.id.startsWith(n)), ada = (n) => cari(n) ?? void salah(`Error response from daemon: No such container: ${n}`);
    const tabel = (r) => { const l = r[0].map((_, i) => Math.max(...r.map((y) => String(y[i]).length)) + 3); cetak(...r.map((y) => y.map((v, i) => (i === y.length - 1 ? v : String(v).padEnd(l[i]))).join(''))); };
    const ps = (k) => [k.id, k.image, k.M.jalan ? 'Up Less than a minute' : `Exited (${k.M.kode ?? 1})`, k.M.jalan ? PORTK(k) : '', k.nama];
    if (a[0] === 'ps') { tabel([['CONTAINER ID', 'IMAGE', 'STATUS', 'PORTS', 'NAMES'], ...D.kontainer.filter((k) => k.M.jalan || a.includes('-a')).map(ps)]); return false; }
    if (a[0] === 'images' || (a[0] === 'image' && a[1] === 'ls')) { tabel([['REPOSITORY', 'TAG', 'IMAGE ID', 'SIZE'], ...Object.entries(D.image).map(([n, I]) => [...n.split(':'), I.id, I.mb + 'MB'])]); return false; }
    if (a[0] === 'build') { let tag = a[a.indexOf('-t') + 1]; if (!a.includes('-t')) return salah('Beri nama image dengan -t, misalnya: sudo docker build -t warung .'); if (!tag.includes(':')) tag += ':latest'; const d = rapikan(a.filter((y) => !y.startsWith('-')).at(-1), t.cwd); return !bangun(x, d, d + '/Dockerfile', tag); }
    if (a[0] === 'run') {
      const o = { env: {}, port: [], nama: null, lepas: false }; let i = 1;
      for (; i < a.length && a[i].startsWith('-'); i++) { if (a[i] === '-d') o.lepas = true; else if (a[i] === '-p') o.port.push(a[++i].split(':').map(Number)); else if (a[i] === '--name') o.nama = a[++i]; else if (a[i] === '-e') { const [k, ...v] = a[++i].split('='); o.env[k] = v.join('='); } else if (a[i] === '--env-file') Object.assign(o.env, bacaEnv(baca(M, rapikan(a[++i], t.cwd)))); }
      let image = a[i] ?? ''; if (!image.includes(':')) image += ':latest'; if (!D.image[image] && !RESMI[image]) return salah(`Unable to find image '${image}' locally`, `docker: Error response from daemon: pull access denied for ${image.split(':')[0]}, repository does not exist or may require 'docker login'`), 125;
      if (o.nama && cari(o.nama)) return salah(`docker: Error response from daemon: Conflict. The container name "/${o.nama}" is already in use.`), 125;
      const bentrok = o.port.find((p) => hidup.has(`${M.nama}:${p[0]}`) || D.kontainer.some((k) => k.M.jalan && k.port.some((q) => q[0] === p[0]))); if (bentrok) return salah(`docker: Error response from daemon: failed to bind host port 0.0.0.0:${bentrok[0]}/tcp: address already in use`), 125;
      const k = kontainerBaru(S, { image, nama: o.nama ?? 'warung_' + idAcak().slice(0, 4), port: o.port }); await nyalakanKontainer(S, k, o.env);
      if (o.lepas) cetak(k.id + idAcak() + idAcak()); else cetak(...k.M.log, '(Lab menjalankannya di latar belakang. Hentikan dengan sudo docker stop ' + k.nama + ')'); catat(S, 'docker:run'); return false;
    }
    if (a[0] === 'logs') { const k = ada(a.at(-1)); if (!k) return true; cetak(...k.M.log); return false; }
    if (['stop', 'start', 'restart', 'rm'].includes(a[0])) { for (const n of a.slice(1).filter((y) => !y.startsWith('-'))) { const k = ada(n); if (!k) return true; if (a[0] === 'rm') { if (k.M.jalan && !a.includes('-f')) return salah(`Error response from daemon: cannot remove container "${n}": container is running: stop the container before removing or force remove`); hapusKontainer(S, k); } else { hentiKontainer(k); if (a[0] !== 'stop') await nyalakanKontainer(S, k, k.M.otomatis?.env ?? {}); } cetak(n); } return false; }
    if (a[0] !== 'compose') return salah('Lab ini mengenal: docker build, run, ps, images, logs, start, stop, rm, compose.');
    if (!M.paket.includes('compose')) return salah("docker: unknown command: docker compose", '', 'Pasang dengan: sudo apt install docker-compose-v2');
    const d = t.cwd, fc = ['compose.yaml', 'compose.yml', 'docker-compose.yml', 'docker-compose.yaml'].map((n) => d + '/' + n).find((j) => baca(M, j) !== null);
    if (!fc) return salah('no configuration file provided: not found');
    let Y; try { Y = Git.yaml(baca(M, fc)); } catch (e) { return salah(`yaml: ${e.message}`); }
    if (!Y?.services) return salah('no service selected');
    const proyek = ujung(d), punya = () => D.kontainer.filter((k) => k.proyek === proyek), ganti = { ...bacaEnv(baca(M, d + '/.env')), ...x.env };
    const isiVar = (v) => String(v ?? '').replace(/\$\{(\w+)(?::-([^}]*))?\}/g, (_, n, b) => ganti[n] ?? b ?? '');
    const kerja = a[1];
    if (kerja === 'up') {
      const urut = []; const kunjungi = (n, jejak = []) => { if (urut.includes(n) || jejak.includes(n)) return; const s = Y.services[n]; if (!s) throw new Error(`service "${jejak.at(-1)}" depends on undefined service "${n}": invalid compose project`); for (const k of Array.isArray(s.depends_on) ? s.depends_on : Object.keys(s.depends_on ?? {})) kunjungi(k, [...jejak, n]); urut.push(n); };
      try { Object.keys(Y.services).forEach((n) => kunjungi(n)); } catch (e) { return salah(e.message); }
      for (const n of urut) { const s = Y.services[n], tag = s.build ? `${proyek}-${n}:latest` : s.image; if (s.build && (a.includes('--build') || !D.image[tag])) { const ctx = rapikan(typeof s.build === 'string' ? s.build : s.build.context ?? '.', d); if (!bangun(x, ctx, ctx + '/Dockerfile', tag)) return true; } else if (!s.build && !RESMI[tag]) return salah(`Error response from daemon: failed to resolve reference "docker.io/library/${tag}": not found`); }
      cetak(`[+] Running ${urut.length + 1}/${urut.length + 1}`, ` ✔ Network ${proyek}_default  Created`);
      for (const n of urut) {
        const s = Y.services[n], tag = s.build ? `${proyek}-${n}:latest` : s.image; const env = { ...(s.env_file ? Object.assign({}, ...[].concat(s.env_file).map((f) => bacaEnv(baca(M, rapikan(f, d))))) : {}), ...(Array.isArray(s.environment) ? Object.fromEntries(s.environment.map((y) => { const i = y.indexOf('='); return [y.slice(0, i), isiVar(y.slice(i + 1))]; })) : Object.fromEntries(Object.entries(s.environment ?? {}).map(([k, v]) => [k, isiVar(v)]))) };
        const port = (s.ports ?? []).map((p) => String(p).split(':').slice(-2).map(Number)); let k = punya().find((y) => y.layanan === n); const data = k && s.image?.startsWith('mysql') ? k.M.sql : null; if (k) hapusKontainer(S, k);
        const bentrok = port.find((p) => hidup.has(`${M.nama}:${p[0]}`) || (p[0] === 3306 && M.layanan.mysql) || (p[0] === 80 && M.layanan.nginx) || D.kontainer.some((y) => y.M.jalan && y.port.some((q) => q[0] === p[0]))); if (bentrok) return salah(`Error response from daemon: failed to set up container networking: failed to bind host port 0.0.0.0:${bentrok[0]}/tcp: address already in use`);
        const vol = {}; for (const v of s.volumes ?? []) { const [dr, ke] = String(v).split(':'); if (/^[./]/.test(dr)) { const asal = rapikan(dr, d); for (const [j, isi] of Object.entries(petaFile(M, asal))) vol[ke + j.slice(asal.length)] = isi; } }
        k = kontainerBaru(S, { image: tag, nama: `${proyek}-${n}-1`, layanan: n, port, proyek, jaringan: proyek + '_default' }); if (data) k.M.sql = data; await nyalakanKontainer(S, k, env, vol); cetak(` ${k.M.jalan ? '✔' : '✘'} Container ${k.nama}  ${k.M.jalan ? 'Started' : 'Exited'}`);
      }
      catat(S, 'docker:up'); if (!a.includes('-d')) cetak('', '(Lab menjalankannya di latar belakang, seperti memakai -d.)'); return punya().some((k) => !k.M.jalan);
    }
    if (kerja === 'down') { const n = punya(); cetak(`[+] Running ${n.length + 1}/${n.length + 1}`); for (const k of n) { hapusKontainer(S, k); cetak(` ✔ Container ${k.nama}  Removed`); } cetak(` ✔ Network ${proyek}_default  Removed`); catat(S, 'docker:down'); return false; }
    if (kerja === 'ps') { tabel([['NAME', 'IMAGE', 'SERVICE', 'STATUS', 'PORTS'], ...punya().filter((k) => k.M.jalan || a.includes('-a')).map((k) => [k.nama, k.image, k.layanan, k.M.jalan ? 'Up Less than a minute' : 'Exited', k.M.jalan ? PORTK(k) : ''])]); return false; }
    if (kerja === 'logs') { for (const k of punya().filter((y) => !a[2] || a[2].startsWith('-') || y.layanan === a[2])) cetak(...k.M.log.map((b) => `${k.layanan}-1  | ${b}`)); catat(S, 'docker:logs'); return false; }
    return salah('Lab ini mengenal: docker compose up -d, up --build -d, ps, logs, down.');
  }

  // Program yang menempati terminal tetapi tidak dijalankan oleh node(), misalnya Vite
  async function prosesPanjang({ S, t, M }, P, ulang) { hidup.set(`${M.nama}:${P.port}`, P); if (!t.M) { berjalan.set(t.id, P); t.jalan = ulang; t.mode = 'proses'; catat(S, 'node:jalan:' + P.port); } ubah(); const k = await P.akhir; hidup.delete(`${M.nama}:${P.port}`); berjalan.delete(t.id); t.jalan = null; return k; }
  async function sambilJalan(t, P) { if (!t.M) berjalan.set(t.id, P); const k = await P.akhir; berjalan.delete(t.id); return k; }

  // ---------- Ctrl+C, Tab, dan pemulihan ----------
  function hentikan(S, t) {
    const P = berjalan.get(t.id);
    if (P) { t.keluaran.push({ j: 'biasa', t: '^C' }); catat(S, 'node:henti'); henti(P); berjalan.delete(t.id); return; }
    if (t.mode === 'proses' || t.mode === 'sibuk') { t.mode = 'shell'; return; }
    t.keluaran.push({ j: 'masuk', p: prompt(t), t: '^C' }); t.sisa = ''; if (t.mode === 'sandi') { t.mode = 'shell'; t.sql = null; t.sqlMasukan = null; }
  }
  // Setelah halaman lab dimuat ulang, program Node yang tadinya berjalan dinyalakan lagi.
  function pulihkan(S) {
    for (const k of S.docker.kontainer) k.M.nama ||= 'k' + k.id;
    for (const t of S.tab) if (t.mode === 'proses' || t.mode === 'sibuk') { t.mode = 'shell'; if (t.jalan) { const a = t.jalan; t.keluaran.push({ j: 'biasa', t: '(Lab dimuat ulang, server dinyalakan lagi.)' }); t.mode = 'proses'; const bantu = a[0][0] === '@' ? alat[a[0].slice(1)] : null; const cetak = (...b) => b.forEach((y) => String(y).split('\n').forEach((z) => t.keluaran.push({ j: 'biasa', t: z }))); (bantu ? (x, b, s) => bantu(x, b.slice(1), s) : node)({ S, t, M: mesinSesi(S, t), env: t.env, cetak, galat: cetak }, a, (...b) => { cetak(...b); return true; }).then(() => { t.mode = 'shell'; ubah(); }); } }
  }
  const KATA_TAB = ['cat', 'cd', 'clear', 'code', 'curl', 'docker', 'echo', 'git', 'gitleaks', 'grep', 'help', 'ls', 'mkdir', 'mysql', 'nano', 'nginx', 'node', 'npm', 'npx', 'pwd', 'sudo', 'systemctl', 'touch'];
  function lengkapi(S, t, teks) {
    if (t.mode !== 'shell') return teks;
    const m = teks.match(/^(.*\s)(\S*)$/);
    if (!m) { const k = KATA_TAB.filter((c) => c.startsWith(teks)); return k.length === 1 ? k[0] + ' ' : teks; }
    const garis = m[2].lastIndexOf('/'), dir = m[2].slice(0, garis + 1), awal = m[2].slice(garis + 1), M = mesinSesi(S, t), di = rapikan(dir || '.', t.cwd);
    const cocok = anak(M, di).filter((n) => n.startsWith(awal) && (awal || !n.startsWith('.'))); if (!cocok.length) return teks;
    let sama = cocok[0]; for (const n of cocok) while (!n.startsWith(sama)) sama = sama.slice(0, -1);
    return m[1] + dir + sama + (cocok.length === 1 && lihat(M, rapikan(sama, di))?.t === 'd' ? '/' : '');
  }

  return { alat, prosesPanjang, sambilJalan, jalankanNode, RUMAH, PROYEK, IP_SERVER, DASAR, KATALOG, baru, catat, pernah, rapikan, induk, ujung, lihat, ikuti, baca, tulis, folder, anak, isiFolder, hapus, pindah, petaFile, milikSistem, tambahLog, masukMysql, hasilSql, minta, mintaIkuti, mintaBrowser, kueUntuk, simpanKue, kepalaTeks, ALASAN, sesiBaru, prompt, terminal, jalankanBaris, hentikan, pulihkan, lengkapi, tanyaDns, cariMesin, pasangNginx, muatNginx, periksaNginx, lint, versiDi, cariRentan, KERENTANAN, bacaPaket, pasangPaket, kunciPaket, tulisJson, bacaEnv, hidup, matikanSemua, hentiKontainer, nyalakanKontainer, hapusKontainer, saatBerubah: (f) => { ubah = f; }, kabari: () => ubah() };
})();
