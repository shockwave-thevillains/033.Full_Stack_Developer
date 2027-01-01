// Mesin lab: sistem berkas, terminal, MySQL, server Node, Nginx, dan DNS tiruan.
// Semua terjadi di memori browser. File ini tidak menyentuh tampilan; itu tugas lab.js.
const Mesin = (() => {
  const RUMAH = '/home/siswa';
  const PROYEK = RUMAH + '/warung';
  const IP_SERVER = '203.0.113.10'; // rentang alamat khusus dokumentasi, bukan server sungguhan

  // ---------- Keadaan ----------
  const baru = () => ({
    mesin: {
      laptop: { nama: 'laptop', berkas: {}, paket: ['node'], layanan: {}, nginx: [] },
      server: { nama: 'server', berkas: {}, paket: ['node', 'nginx', 'certbot', 'dig'], layanan: { nginx: true, warung: true }, nginx: [] },
    },
    mysql: { pengguna: {}, basis: {} },
    koneksi: null,       // koneksi tersimpan di aplikasi MySQL
    proses: null,        // server Node yang sedang berjalan di laptop
    domain: null,        // { nama, catatan: [{ tipe, nama, nilai }] }
    https: null,         // nama domain yang sudah bersertifikat
    firewall: ['OpenSSH'],
    pesananServer: [{ id: 1, menu: 'Nasi goreng', jumlah: 1 }],
    jejak: [],           // catatan tindakan, dipakai untuk memeriksa tugas
  });

  const catat = (S, apa) => { if (S.jejak.at(-1) !== apa) S.jejak.push(apa); if (S.jejak.length > 400) S.jejak.splice(0, 100); };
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
    if (x?.t === 'l') return tulis(M, x.ke, isi);
    folder(M, induk(j));
    M.berkas[j] = { t: 'f', isi };
  }
  function anak(M, j) {
    const awalan = j === '/' ? '/' : j + '/';
    const nama = [...DASAR, ...Object.keys(M.berkas)].filter((k) => k !== '/' && k.startsWith(awalan) && !k.slice(awalan.length).includes('/')).map(ujung);
    return [...new Set(nama)].sort((a, b) => a.localeCompare(b));
  }
  const isiFolder = (M, j) => Object.keys(M.berkas).filter((k) => k === j || k.startsWith(j + '/'));
  const milikSistem = (j) => !(j.startsWith(RUMAH) || j.startsWith('/tmp'));

  // ---------- MySQL ----------
  const galat = (teks) => ({ galat: 'ERROR ' + teks });
  const sintaks = (sql) => galat(`1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${sql.slice(0, 80)}' at line 1`);
  const SISTEM = ['information_schema', 'mysql', 'performance_schema', 'sys'];

  // Memecah di koma terluar saja: abaikan koma di dalam tanda kurung dan kutip.
  function pecah(teks, pemisah = ',') {
    const hasil = ['']; let kurung = 0, kutip = '';
    for (const c of teks) {
      if (kutip) { if (c === kutip) kutip = ''; }
      else if (c === "'" || c === '"') kutip = c;
      else if (c === '(') kurung++;
      else if (c === ')') kurung--;
      else if (c === pemisah && !kurung) { hasil.push(''); continue; }
      hasil[hasil.length - 1] += c;
    }
    return hasil.map((h) => h.trim());
  }
  function nilai(token) {
    const t = token.trim();
    let m;
    if ((m = t.match(/^'((?:[^']|'')*)'$/))) return { v: m[1].replaceAll("''", "'") };
    if ((m = t.match(/^"([^"]*)"$/))) return { v: m[1] };
    if (/^-?\d+(\.\d+)?$/.test(t)) return { v: Number(t) };
    if (/^null$/i.test(t)) return { v: null };
    return null;
  }
  const tanpaKutip = (n) => n.trim().replaceAll('`', '');

  function syarat(teks, tabel) {
    if (!teks) return () => true;
    const uji = [];
    for (const b of teks.split(/\s+and\s+/i)) {
      const m = b.trim().match(/^`?(\w+)`?\s*(=|!=|<>|<=|>=|<|>|like)\s*(.+)$/i);
      const v = m && nilai(m[3]);
      if (!v) return sintaks(b);
      const kol = tabel.kolom.find((k) => k.nama.toLowerCase() === m[1].toLowerCase());
      if (!kol) return galat(`1054 (42S22): Unknown column '${m[1]}' in 'where clause'`);
      uji.push((r) => {
        const a = r[kol.nama], op = m[2].toLowerCase();
        if (a === null || v.v === null) return false;
        if (op === 'like') return new RegExp('^' + String(v.v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('%', '.*').replaceAll('_', '.') + '$', 'i').test(a);
        const [x, y] = typeof a === 'number' ? [a, Number(v.v)] : [String(a).toLowerCase(), String(v.v).toLowerCase()];
        return { '=': x === y, '!=': x !== y, '<>': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[op];
      });
    }
    return (r) => uji.every((u) => u(r));
  }

  function cocokkan(tabel, namaTabel, baris) {
    for (const k of tabel.kolom) {
      let v = baris[k.nama];
      if (v === undefined || (v === null && k.otomatis)) {
        if (k.otomatis) { baris[k.nama] = tabel.lanjut; continue; }
        if (k.wajib && v === undefined) return galat(`1364 (HY000): Field '${k.nama}' doesn't have a default value`);
        v = null;
      }
      if (v === null && k.wajib) return galat(`1048 (23000): Column '${k.nama}' cannot be null`);
      if (v !== null && /int/i.test(k.tipe)) {
        if (!/^-?\d+(\.\d+)?$/.test(String(v).trim())) return galat(`1366 (HY000): Incorrect integer value: '${v}' for column '${k.nama}' at row 1`);
        v = Math.round(Number(v));
      } else if (v !== null) {
        v = String(v);
        const maks = k.tipe.match(/char\((\d+)\)/i);
        if (maks && v.length > +maks[1]) return galat(`1406 (22001): Data too long for column '${k.nama}' at row 1`);
      }
      if (k.min !== undefined && v !== null && !(v > k.min)) return galat(`3819 (HY000): Check constraint '${namaTabel}_chk_1' is violated.`);
      baris[k.nama] = v;
    }
    return null;
  }

  // sesi = { pengguna, basis }. Mengembalikan { kolom, baris } atau { ok } atau { galat }.
  function sql(S, sesi, perintah) {
    const D = S.mysql;
    const q = perintah.replace(/--\s.*$/gm, '').replace(/\s+/g, ' ').trim().replace(/;$/, '').trim();
    const akar = sesi.pengguna === 'root';
    const boleh = (b) => akar || (D.pengguna[sesi.pengguna]?.hak ?? []).some((h) => h === '*' || h === b);
    const ditolak = (b) => galat(`1044 (42000): Access denied for user '${sesi.pengguna}'@'localhost' to database '${b}'`);
    const tabelAda = (nama) => {
      let b = sesi.basis, t = tanpaKutip(nama);
      if (t.includes('.')) [b, t] = t.split('.');
      if (!b) return galat('1046 (3D000): No database selected');
      if (!boleh(b)) return ditolak(b);
      const T = Object.hasOwn(D.basis, b) && Object.hasOwn(D.basis[b], t) ? D.basis[b][t] : null;
      return T ? { T, t, b } : galat(`1146 (42S02): Table '${b}.${t}' doesn't exist`);
    };
    let m;
    if (!q) return { ok: '' };

    if (/^show databases$/i.test(q)) {
      const nama = [...Object.keys(D.basis).filter(boleh), ...(akar ? SISTEM : ['information_schema', 'performance_schema'])].sort();
      return { kolom: ['Database'], baris: nama.map((n) => [n]) };
    }
    if (/^show tables$/i.test(q)) {
      if (!sesi.basis) return galat('1046 (3D000): No database selected');
      return { kolom: [`Tables_in_${sesi.basis}`], baris: Object.keys(D.basis[sesi.basis] ?? {}).sort().map((n) => [n]) };
    }
    if ((m = q.match(/^use `?(\w+)`?$/i))) {
      if (!boleh(m[1])) return ditolak(m[1]);
      if (!Object.hasOwn(D.basis, m[1])) return galat(`1049 (42000): Unknown database '${m[1]}'`);
      sesi.basis = m[1];
      return { ok: 'Database changed' };
    }
    if ((m = q.match(/^create database (if not exists )?`?(\w+)`?( .*)?$/i))) {
      if (!boleh(m[2])) return ditolak(m[2]);
      if (Object.hasOwn(D.basis, m[2])) return m[1] ? { ok: 'Query OK, 1 row affected, 1 warning' } : galat(`1007 (HY000): Can't create database '${m[2]}'; database exists`);
      D.basis[m[2]] = {};
      return { ok: 'Query OK, 1 row affected' };
    }
    if ((m = q.match(/^drop database (if exists )?`?(\w+)`?$/i))) {
      if (!boleh(m[2])) return ditolak(m[2]);
      if (!Object.hasOwn(D.basis, m[2])) return m[1] ? { ok: 'Query OK, 0 rows affected, 1 warning' } : galat(`1008 (HY000): Can't drop database '${m[2]}'; database doesn't exist`);
      const n = Object.keys(D.basis[m[2]]).length;
      delete D.basis[m[2]];
      if (sesi.basis === m[2]) sesi.basis = null;
      return { ok: `Query OK, ${n} rows affected` };
    }
    if ((m = q.match(/^create user (if not exists )?'(\w+)'(?:@'(?:localhost|%)')? identified by '([^']*)'$/i))) {
      if (!akar) return galat('1227 (42000): Access denied; you need (at least one of) the CREATE USER privilege(s) for this operation');
      if (D.pengguna[m[2]] || m[2] === 'root') return m[1] ? { ok: 'Query OK, 0 rows affected, 1 warning' } : galat(`1396 (HY000): Operation CREATE USER failed for '${m[2]}'@'localhost'`);
      D.pengguna[m[2]] = { sandi: m[3], hak: [] };
      return { ok: 'Query OK, 0 rows affected' };
    }
    if ((m = q.match(/^alter user '(\w+)'(?:@'localhost')? identified by '([^']*)'$/i)) && akar && D.pengguna[m[1]]) {
      D.pengguna[m[1]].sandi = m[2];
      return { ok: 'Query OK, 0 rows affected' };
    }
    if ((m = q.match(/^drop user '(\w+)'(?:@'localhost')?$/i)) && akar && D.pengguna[m[1]]) {
      delete D.pengguna[m[1]];
      return { ok: 'Query OK, 0 rows affected' };
    }
    if ((m = q.match(/^grant [\w ,]+ on `?(\w+|\*)`?\.\* to '(\w+)'(?:@'localhost')?$/i))) {
      if (!akar) return galat(`1044 (42000): Access denied for user '${sesi.pengguna}'@'localhost' to database '${m[1]}'`);
      if (!D.pengguna[m[2]]) return galat('1410 (42000): You are not allowed to create a user with GRANT');
      if (!D.pengguna[m[2]].hak.includes(m[1])) D.pengguna[m[2]].hak.push(m[1]);
      return { ok: 'Query OK, 0 rows affected' };
    }
    if (/^flush privileges$/i.test(q)) return { ok: 'Query OK, 0 rows affected' };
    if ((m = q.match(/^create table (if not exists )?`?(\w+)`? ?\((.+)\)$/i))) {
      if (!sesi.basis) return galat('1046 (3D000): No database selected');
      const B = D.basis[sesi.basis];
      if (Object.hasOwn(B, m[2])) return m[1] ? { ok: 'Query OK, 0 rows affected, 1 warning' } : galat(`1050 (42S01): Table '${m[2]}' already exists`);
      const kolom = []; let pk = null;
      for (const d of pecah(m[3])) {
        const p = d.match(/^primary key ?\(`?(\w+)`?\)$/i);
        if (p) { pk = p[1]; continue; }
        const k = d.match(/^`?(\w+)`? ((?:int|bigint|smallint|tinyint|varchar|char|text|date|datetime|timestamp|decimal|boolean)(?: ?\([\d, ]+\))?)(.*)$/i);
        if (!k) return sintaks(d);
        const cek = k[3].match(/check ?\( ?`?\w+`? ?(>=?) ?(-?\d+) ?\)/i);
        kolom.push({
          nama: k[1], tipe: k[2].toLowerCase().replace(' (', '('),
          otomatis: /auto_increment/i.test(k[3]), kunci: /primary key/i.test(k[3]),
          wajib: /not null|primary key/i.test(k[3]),
          ...(cek ? { min: cek[1] === '>' ? +cek[2] : cek[2] - 1 } : {}),
        });
      }
      for (const k of kolom) if (k.nama === pk) k.kunci = k.wajib = true;
      if (kolom.some((k) => k.otomatis && !k.kunci)) return galat('1075 (42000): Incorrect table definition; there can be only one auto column and it must be defined as a key');
      B[m[2]] = { kolom, baris: [], lanjut: 1 };
      return { ok: 'Query OK, 0 rows affected' };
    }
    if ((m = q.match(/^(?:describe|desc) `?([\w.]+)`?$/i))) {
      const x = tabelAda(m[1]); if (x.galat) return x;
      return { kolom: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], baris: x.T.kolom.map((k) => [k.nama, k.tipe, k.wajib ? 'NO' : 'YES', k.kunci ? 'PRI' : '', null, k.otomatis ? 'auto_increment' : '']) };
    }
    if ((m = q.match(/^drop table (if exists )?`?([\w.]+)`?$/i))) {
      const x = tabelAda(m[2]); if (x.galat) return m[1] ? { ok: 'Query OK, 0 rows affected, 1 warning' } : galat(`1051 (42S02): Unknown table '${sesi.basis}.${m[2]}'`);
      delete D.basis[x.b][x.t];
      return { ok: 'Query OK, 0 rows affected' };
    }
    if ((m = q.match(/^insert into `?([\w.]+)`? ?(?:\(([^)]*)\))? ?values ?(\(.+\))$/i))) {
      const x = tabelAda(m[1]); if (x.galat) return x;
      const nama = m[2] ? m[2].split(',').map(tanpaKutip) : x.T.kolom.map((k) => k.nama);
      const asing = nama.find((n) => !x.T.kolom.some((k) => k.nama === n));
      if (asing) return galat(`1054 (42S22): Unknown column '${asing}' in 'field list'`);
      const masuk = []; let lanjut = x.T.lanjut;
      for (const [i, grup] of pecah(m[3]).entries()) {
        const isi = pecah(grup.replace(/^\(|\)$/g, '')).map(nilai);
        if (isi.includes(null)) return sintaks(grup);
        if (isi.length !== nama.length) return galat(`1136 (21S01): Column count doesn't match value count at row ${i + 1}`);
        const r = Object.fromEntries(nama.map((n, j) => [n, isi[j].v]));
        const g = cocokkan({ ...x.T, lanjut }, x.t, r); if (g) return g;
        const pk = x.T.kolom.find((k) => k.kunci);
        if (pk && [...x.T.baris, ...masuk].some((b) => b[pk.nama] === r[pk.nama])) return galat(`1062 (23000): Duplicate entry '${r[pk.nama]}' for key '${x.t}.PRIMARY'`);
        const oto = x.T.kolom.find((k) => k.otomatis);
        if (oto) lanjut = Math.max(lanjut, r[oto.nama] + 1);
        masuk.push(Object.fromEntries(x.T.kolom.map((k) => [k.nama, r[k.nama]])));
      }
      const idMasuk = x.T.lanjut;
      x.T.baris.push(...masuk); x.T.lanjut = lanjut;
      return { ok: `Query OK, ${masuk.length} row${masuk.length > 1 ? 's' : ''} affected`, idMasuk };
    }
    if ((m = q.match(/^select (.+?) from `?([\w.]+)`?(?: where (.+?))?(?: order by `?(\w+)`?( desc| asc)?)?(?: limit (\d+))?$/i))) {
      const x = tabelAda(m[2]); if (x.galat) return x;
      const uji = syarat(m[3], x.T); if (uji.galat) return uji;
      let r = x.T.baris.filter(uji);
      if (m[4]) {
        if (!x.T.kolom.some((k) => k.nama === m[4])) return galat(`1054 (42S22): Unknown column '${m[4]}' in 'order clause'`);
        r = [...r].sort((a, b) => (a[m[4]] > b[m[4]] ? 1 : a[m[4]] < b[m[4]] ? -1 : 0) * (/desc/i.test(m[5] ?? '') ? -1 : 1));
      }
      if (/^count\(\*\)$/i.test(m[1])) return { kolom: [m[1].toUpperCase()], baris: [[r.length]] };
      let g;
      if ((g = m[1].match(/^sum\(`?(\w+)`?\)$/i)) && x.T.kolom.some((k) => k.nama === g[1])) return { kolom: [m[1]], baris: [[r.length ? r.reduce((n, b) => n + Number(b[g[1]]), 0) : null]] };
      if (m[6]) r = r.slice(0, +m[6]);
      const nama = m[1].trim() === '*' ? x.T.kolom.map((k) => k.nama) : m[1].split(',').map(tanpaKutip);
      const asing = nama.find((n) => !x.T.kolom.some((k) => k.nama === n));
      if (asing) return galat(`1054 (42S22): Unknown column '${asing}' in 'field list'`);
      return { kolom: nama, baris: r.map((b) => nama.map((n) => b[n])) };
    }
    if ((m = q.match(/^update `?([\w.]+)`? set (.+?)(?: where (.+))?$/i))) {
      const x = tabelAda(m[1]); if (x.galat) return x;
      const uji = syarat(m[3], x.T); if (uji.galat) return uji;
      const ubah = {};
      for (const b of pecah(m[2])) {
        const k = b.match(/^`?(\w+)`? ?= ?(.+)$/); const v = k && nilai(k[2]);
        if (!v) return sintaks(b);
        if (!x.T.kolom.some((c) => c.nama === k[1])) return galat(`1054 (42S22): Unknown column '${k[1]}' in 'field list'`);
        ubah[k[1]] = v.v;
      }
      const kena = x.T.baris.filter(uji);
      for (const r of kena) { const b = { ...r, ...ubah }; const g = cocokkan(x.T, x.t, b); if (g) return g; }
      for (const r of kena) { Object.assign(r, ubah); cocokkan(x.T, x.t, r); }
      return { ok: `Query OK, ${kena.length} row${kena.length === 1 ? '' : 's'} affected` };
    }
    if ((m = q.match(/^delete from `?([\w.]+)`?(?: where (.+))?$/i))) {
      const x = tabelAda(m[1]); if (x.galat) return x;
      const uji = syarat(m[2], x.T); if (uji.galat) return uji;
      const awal = x.T.baris.length;
      x.T.baris = x.T.baris.filter((r) => !uji(r));
      const n = awal - x.T.baris.length;
      return { ok: `Query OK, ${n} row${n === 1 ? '' : 's'} affected` };
    }
    return sintaks(q);
  }

  // Login seperti MySQL di Ubuntu: root hanya lewat sudo, pengguna lain lewat kata sandi.
  function masukMysql(S, pengguna, sandi) {
    if (!S.mesin.laptop.layanan.mysql) return "ERROR 2002 (HY000): Can't connect to local MySQL server through socket '/var/run/mysqld/mysqld.sock' (2)";
    const p = S.mysql.pengguna[pengguna];
    if (!p || p.sandi !== sandi) return `ERROR 1045 (28000): Access denied for user '${pengguna}'@'localhost' (using password: ${sandi ? 'YES' : 'NO'})`;
    return null;
  }

  function tabelTeks(h) {
    if (!h.baris.length) return ['Empty set (0.00 sec)'];
    const s = (v) => (v === null ? 'NULL' : String(v));
    const lebar = h.kolom.map((k, i) => Math.max(k.length, ...h.baris.map((b) => s(b[i]).length)));
    const garis = '+' + lebar.map((l) => '-'.repeat(l + 2)).join('+') + '+';
    const baris = (b, judul) => '|' + b.map((v, i) => ' ' + (typeof v === 'number' && !judul ? s(v).padStart(lebar[i]) : s(v).padEnd(lebar[i])) + ' ').join('|') + '|';
    return [garis, baris(h.kolom, true), garis, ...h.baris.map((b) => baris(b)), garis, `${h.baris.length} row${h.baris.length > 1 ? 's' : ''} in set (0.00 sec)`];
  }

  // ---------- Nginx ----------
  function periksaNginx(M) {
    const blok = [];
    for (const n of anak(M, '/etc/nginx/sites-enabled')) {
      const jalur = '/etc/nginx/sites-enabled/' + n;
      const isi = baca(M, jalur);
      if (isi === null) return { galat: `nginx: [emerg] open() "${jalur}" failed (2: No such file or directory) in /etc/nginx/nginx.conf:60` };
      let kurung = 0, gantung = '';
      const baris = isi.split('\n');
      for (const [i, mentah] of baris.entries()) {
        const b = mentah.replace(/#.*$/, '').trim();
        if (!b) continue;
        if (b === '}') {
          if (gantung || !kurung) return { galat: `nginx: [emerg] unexpected "}" in ${jalur}:${i + 1}` };
          kurung--; continue;
        }
        if (b.endsWith('{')) kurung++;
        gantung = /[;{}]$/.test(b) ? '' : b;
      }
      if (kurung || gantung) return { galat: `nginx: [emerg] unexpected end of file, expecting "}" in ${jalur}:${baris.length}` };
      const bersih = isi.replace(/#.*$/gm, '');
      for (const s of bersih.split(/\bserver\s*\{/).slice(1)) {
        blok.push({
          nama: (s.match(/server_name\s+([^;]+);/)?.[1] ?? '').split(/\s+/),
          utama: /default_server/.test(s),
          terusan: s.match(/proxy_pass\s+http:\/\/(?:localhost|127\.0\.0\.1):(\d+)/)?.[1] ?? null,
        });
      }
    }
    return { blok };
  }
  function muatNginx(M) {
    const h = periksaNginx(M);
    if (h.galat) return h;
    M.nginx = h.blok; M.layanan.nginx = true;
    return h;
  }

  // ---------- Server Node ----------
  const bacaEnv = (isi) => Object.fromEntries((isi ?? '').split('\n').map((b) => b.match(/^\s*(\w+)\s*=\s*"?([^"]*?)"?\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));

  function periksaDb(S, env) {
    if (!S.mesin.laptop.layanan.mysql) return { kode: 'ECONNREFUSED', teks: 'connect ECONNREFUSED 127.0.0.1:3306' };
    const p = S.mysql.pengguna[env.DB_USER];
    if (!p || p.sandi !== env.DB_PASSWORD) return { kode: 'ER_ACCESS_DENIED_ERROR', teks: `Access denied for user '${env.DB_USER ?? ''}'@'localhost' (using password: YES)` };
    if (!p.hak.includes('*') && !p.hak.includes(env.DB_NAME)) return { kode: 'ER_DBACCESS_DENIED_ERROR', teks: `Access denied for user '${env.DB_USER}'@'localhost' to database '${env.DB_NAME ?? ''}'` };
    if (!Object.hasOwn(S.mysql.basis, env.DB_NAME)) return { kode: 'ER_BAD_DB_ERROR', teks: `Unknown database '${env.DB_NAME}'` };
    return null;
  }

  // Menjalankan "node [--env-file=.env] server.js". Simulator membaca pola di kode, bukan menjalankannya.
  function nyalakan(S, sesi, argumen) {
    const M = S.mesin[sesi.mesin];
    const berkas = argumen.find((a) => !a.startsWith('-'));
    const jalur = rapikan(berkas, sesi.cwd);
    const isi = baca(M, jalur);
    if (isi === null) return [`Error: Cannot find module '${jalur}'`, "  code: 'MODULE_NOT_FOUND'"];
    const dir = induk(jalur);
    if (!/\.listen\(/.test(isi)) {
      const cetak = [...isi.matchAll(/console\.log\(\s*(['"`])(.*?)\1\s*\)/g)].map((m) => m[2]);
      return cetak.length ? cetak : ['(Program selesai tanpa menampilkan apa pun.)'];
    }
    for (const [, paket] of isi.matchAll(/^import .* from ['"]([^./'"][^'"]*)['"]/gm)) {
      const nama = paket.split('/')[0];
      if (!nama.startsWith('node:') && !lihat(M, `${dir}/node_modules/${nama}`)) return [`Error [ERR_MODULE_NOT_FOUND]: Cannot find package '${nama}' imported from ${jalur}`];
    }
    let env = {};
    const fEnv = argumen.find((a) => a.startsWith('--env-file='))?.slice(11);
    if (fEnv) {
      const e = baca(M, rapikan(fEnv, sesi.cwd));
      if (e === null) return [`node: ${fEnv}: not found`];
      env = bacaEnv(e);
    }
    const pakaiDb = /mysql\.create/.test(isi);
    if (pakaiDb) {
      const g = periksaDb(S, env);
      if (g) { catat(S, 'node:gagal-db'); return [`Error: ${g.teks}`, `  code: '${g.kode}'`]; }
    }
    const port = Number(isi.match(/\.listen\(\s*(\d+)/)?.[1] ?? isi.match(/PORT\s*=\s*(?:process\.env\.PORT\s*(?:\|\||\?\?)\s*)?(\d+)/)?.[1] ?? 3000);
    if (sesi.mesin === 'server' || S.proses?.port === port) return [`Error: listen EADDRINUSE: address already in use 0.0.0.0:${port}`, "  code: 'EADDRINUSE'"];
    if (S.proses) return ['Simulator: hentikan dulu server Node yang satunya dengan Ctrl+C.'];
    S.proses = { port, dir, isi, env, db: pakaiDb, sesi: sesi.id };
    sesi.mode = 'proses';
    catat(S, 'node:jalan');
    return [...(pakaiDb ? ['Terhubung ke database'] : []), `Server jalan di http://localhost:${port}`];
  }

  const jawab = (status, isi, tipe = 'json') => ({ status, isi, tipe });
  // Menjawab permintaan HTTP seperti server Express di server.js. log = baris untuk terminal server.
  function layani(S, P, metode, jalur, badan) {
    const M = S.mesin.laptop;
    const rute = (m, j) => new RegExp(`\\.${m}\\(\\s*['"\`]${j}['"\`]`).test(P.isi);
    if (jalur === '/api/pesanan' && ['GET', 'POST'].includes(metode) && rute(metode.toLowerCase(), '/api/pesanan') && P.db) {
      const sesi = { pengguna: P.env.DB_USER, basis: P.env.DB_NAME };
      const g = periksaDb(S, P.env);
      const jalankan = (q) => (g ? { galat: g.teks } : sql(S, sesi, q));
      if (metode === 'GET') {
        const h = jalankan('SELECT * FROM pesanan ORDER BY id');
        if (h.galat) return { ...jawab(500, 'Internal Server Error', 'html'), log: 'Error: ' + h.galat.replace(/^ERROR \d+ \(\w+\): /, '') };
        return jawab(200, h.baris.map((b) => Object.fromEntries(h.kolom.map((k, i) => [k, b[i]]))));
      }
      const menu = String(badan?.menu ?? '').trim(), jumlah = Number(badan?.jumlah);
      if (!menu || !Number.isInteger(jumlah) || jumlah < 1) return jawab(400, { pesan: 'Menu dan jumlah wajib diisi.' });
      const h = jalankan(`INSERT INTO pesanan (menu, jumlah) VALUES ('${menu.replaceAll("'", "''")}', ${jumlah})`);
      if (h.galat) return { ...jawab(500, { pesan: 'Pesanan belum tersimpan. Coba lagi.' }), log: 'Error: ' + h.galat.replace(/^ERROR \d+ \(\w+\): /, '') };
      catat(S, 'api:simpan');
      return jawab(201, { id: h.idMasuk, menu, jumlah });
    }
    if (metode === 'GET') {
      const statis = P.isi.match(/express\.static\(\s*['"]([^'"]+)['"]/)?.[1];
      const f = statis && baca(M, rapikan(statis + (jalur === '/' ? '/index.html' : jalur), P.dir));
      if (f !== null && f !== undefined) return { ...jawab(200, f, jalur === '/' || jalur.endsWith('.html') ? 'html' : 'teks'), dari: rapikan(statis, P.dir) };
      const kirim = jalur === '/' && P.isi.match(/\.get\(\s*['"]\/['"][\s\S]*?\.send\(\s*(['"`])([\s\S]*?)\1\s*\)/);
      if (kirim) return jawab(200, kirim[2], 'html');
    }
    return jawab(404, `Cannot ${metode} ${jalur}`, 'html');
  }

  // ---------- Alamat dan DNS ----------
  const tanyaDns = (S, nama) => {
    if (!S.domain) return null;
    const sub = nama === S.domain.nama ? '@' : nama.endsWith('.' + S.domain.nama) ? nama.slice(0, -S.domain.nama.length - 1) : null;
    return sub ? S.domain.catatan.find((c) => c.tipe === 'A' && c.nama === sub)?.nilai ?? null : null;
  };
  function cariIp(S, mesin, nama) {
    if (/^\d+(\.\d+){3}$/.test(nama)) return nama;
    if (nama === 'localhost') return '127.0.0.1';
    for (const b of (baca(S.mesin[mesin], '/etc/hosts') ?? '').split('\n')) {
      const [ip, ...n] = b.replace(/#.*/, '').trim().split(/\s+/);
      if (n.includes(nama)) return ip;
    }
    return tanyaDns(S, nama);
  }

  const gagal = (kode, sebab) => ({ gagal: kode, sebab });
  const SELAMAT = '<h1>Welcome to nginx!</h1><p>If you see this page, the nginx web server is successfully installed and working. Further configuration is required.</p>';

  // Satu pintu untuk browser, curl, dan fetch() di halaman.
  function minta(S, alamat, { metode = 'GET', badan, mesin = 'laptop' } = {}) {
    let u;
    try { u = new URL(/^[a-z]+:\/\//i.test(alamat) ? alamat : 'http://' + alamat); } catch { return gagal('ERR_INVALID_URL', 'Alamatnya tidak bisa dibaca. Periksa ejaannya.'); }
    if (u.protocol === 'file:') {
      const isi = baca(S.mesin.laptop, decodeURIComponent(u.pathname));
      return isi === null ? gagal('ERR_FILE_NOT_FOUND', 'Filenya tidak ada di alamat itu. Periksa nama folder dan nama file.') : { ...jawab(200, isi, 'html'), url: u.href, dari: induk(decodeURIComponent(u.pathname)) };
    }
    if (!/^https?:$/.test(u.protocol)) return gagal('ERR_UNKNOWN_URL_SCHEME', 'Awali alamat dengan http://, https://, atau file://.');
    const https = u.protocol === 'https:';
    const port = Number(u.port || (https ? 443 : 80));
    const ip = cariIp(S, mesin, u.hostname);
    if (!ip) return gagal('ERR_NAME_NOT_RESOLVED', `Nama ${u.hostname} tidak punya alamat IP. Periksa ejaan, /etc/hosts, atau catatan DNS-nya.`);
    const keServer = ip === IP_SERVER || (mesin === 'server' && ip === '127.0.0.1');
    if (!keServer && ip !== '127.0.0.1') return gagal('ERR_CONNECTION_TIMED_OUT', `Tidak ada yang menjawab di ${ip}. Mungkin alamat IP-nya salah.`);
    const tutup = gagal('ERR_CONNECTION_REFUSED', `Komputernya ada, tetapi tidak ada program yang mendengarkan di port ${port}. Apakah servernya sudah dijalankan?`);
    const selesai = (h) => ({ ...h, url: u.href });

    if (keServer) {
      const M = S.mesin.server;
      const aman = S.firewall.some((f) => /nginx full/i.test(f) || f === String(port) || f === port + '/tcp') || (port === 80 && S.firewall.some((f) => /nginx http$/i.test(f)));
      if (ip === IP_SERVER && !aman) return gagal('ERR_CONNECTION_TIMED_OUT', `Firewall di server belum mengizinkan port ${port}.`);
      if (port === 3000 && ip === '127.0.0.1') return selesai(layaniServer(S, metode, u.pathname, badan));
      if (![80, 443].includes(port) || !M.layanan.nginx || (https && !S.https)) return tutup;
      if (https && S.https !== u.hostname) return gagal('ERR_CERT_COMMON_NAME_INVALID', `Sertifikat di server bukan untuk ${u.hostname}.`);
      const b = M.nginx.find((x) => x.nama.includes(u.hostname)) ?? M.nginx.find((x) => x.utama) ?? M.nginx[0];
      if (!b?.terusan) return selesai(jawab(200, SELAMAT, 'html'));
      if (!https && S.https === u.hostname) return minta(S, u.href.replace('http:', 'https:'), { metode, badan, mesin });
      return selesai(layaniServer(S, metode, u.pathname, badan));
    }

    if (S.proses?.port === port && !https) return selesai(layani(S, S.proses, metode, u.pathname, badan));
    const L = S.mesin.laptop;
    if (port === 80 && !https && L.layanan.nginx) {
      const b = L.nginx.find((x) => x.nama.includes(u.hostname)) ?? L.nginx.find((x) => x.utama) ?? L.nginx[0];
      if (!b?.terusan) return selesai(jawab(200, SELAMAT, 'html'));
      if (S.proses?.port !== Number(b.terusan)) return selesai(jawab(502, '<h1>502 Bad Gateway</h1><p>nginx/1.24.0 (Ubuntu)</p>', 'html'));
      return selesai(layani(S, S.proses, metode, u.pathname, badan));
    }
    return tutup;
  }

  function layaniServer(S, metode, jalur, badan) {
    if (jalur === '/api/pesanan') {
      if (metode === 'GET') return jawab(200, S.pesananServer);
      const menu = String(badan?.menu ?? '').trim(), jumlah = Number(badan?.jumlah);
      if (!menu || !Number.isInteger(jumlah) || jumlah < 1) return jawab(400, { pesan: 'Menu dan jumlah wajib diisi.' });
      const r = { id: S.pesananServer.length + 1, menu, jumlah };
      S.pesananServer.push(r);
      return jawab(201, r);
    }
    const f = baca(S.mesin.server, '/home/siswa/warung/public' + (jalur === '/' ? '/index.html' : jalur));
    return f === null ? jawab(404, `Cannot ${metode} ${jalur}`, 'html') : { ...jawab(200, f, 'html'), dari: '/home/siswa/warung/public', mesin: 'server' };
  }

  // ---------- Terminal ----------
  const sesiBaru = (id) => ({ id, mesin: 'laptop', cwd: RUMAH, mode: 'shell', keluaran: [], riwayat: [], sql: null, sisa: '' });
  const tampilJalur = (j) => (j === RUMAH ? '~' : j.startsWith(RUMAH + '/') ? '~' + j.slice(RUMAH.length) : j);
  const prompt = (t) => (t.mode === 'mysql' ? (t.sisa ? '    -> ' : 'mysql> ') : t.mode === 'sandi' ? 'Enter password: ' : t.mode === 'proses' ? '' : `siswa@${t.mesin}:${tampilJalur(t.cwd)}$ `);

  function katakan(baris) {
    const hasil = []; let k = '', ada = false, kutip = '';
    for (const c of baris) {
      if (kutip) { if (c === kutip) kutip = ''; else k += c; }
      else if (c === '"' || c === "'") { kutip = c; ada = true; }
      else if (/\s/.test(c)) { if (k || ada) hasil.push(k); k = ''; ada = false; }
      else if (c === '>' ) { if (k || ada) hasil.push(k); k = ''; ada = false; if (hasil.at(-1) === '>') hasil[hasil.length - 1] = '>>'; else hasil.push('>'); }
      else k += c;
    }
    if (k || ada) hasil.push(k);
    return hasil;
  }

  const BANTUAN = [
    'Perintah yang dikenal lab ini:',
    '  Berkas    pwd  ls  cd  mkdir  touch  cat  cp  mv  rm  echo  nano  ln',
    '  Proyek    node  npm',
    '  Sistem    sudo  apt  systemctl  clear  history  whoami  exit',
    '  Jaringan  curl  dig  ssh  ufw  nginx  certbot',
    '  Database  mysql',
  ];

  const PAKET = { 'mysql-server': 'mysql', nginx: 'nginx', certbot: 'certbot', 'python3-certbot-nginx': 'certbot', 'bind9-dnsutils': 'dig', dnsutils: 'dig', curl: 'curl', nodejs: 'node' };

  // Menjalankan satu baris. Mengembalikan daftar permintaan untuk tampilan, misalnya { buka: 'editor' }.
  function terminal(S, t, baris) {
    const ui = [];
    const cetak = (...b) => b.forEach((x) => t.keluaran.push({ j: 'biasa', t: x }));
    t.keluaran.push({ j: 'masuk', p: prompt(t), t: t.mode === 'sandi' ? '' : baris });

    if (t.mode === 'sandi') {
      const g = masukMysql(S, t.sql.pengguna, baris);
      t.mode = 'shell';
      if (g) { cetak(g); t.sql = null; } else bukaMysql(t, cetak);
    } else if (t.mode === 'mysql') {
      if (baris.trim()) t.riwayat.push(baris);
      if (!t.sisa && /^\s*(exit|quit|\\q)\s*;?\s*$/i.test(baris)) { t.mode = 'shell'; t.sql = null; cetak('Bye'); return ui; }
      const penuh = t.sisa + baris + '\n';
      const potongan = pecah(penuh, ';');
      t.sisa = potongan.pop();
      if (t.sisa) t.sisa += '\n';
      for (const q of potongan) {
        if (!q) continue;
        const h = sql(S, t.sql, q);
        if (!h.galat) catat(S, 'sql:' + q.replace(/\s+/g, ' '));
        cetak(...(h.galat ? [h.galat] : h.kolom ? tabelTeks(h) : [h.ok === 'Database changed' ? h.ok : h.ok + ' (0.01 sec)']), '');
      }
    } else if (t.mode === 'shell' && baris.trim()) {
      t.riwayat.push(baris);
      for (const satu of baris.split('&&')) {
        const kata = katakan(satu.trim());
        if (!kata.length) continue;
        const gagalkah = perintah(S, t, kata, ui, cetak);
        if (gagalkah) break;
        catat(S, `cmd@${t.mesin}:${satu.trim().replace(/\s+/g, ' ')}`);
      }
    }
    if (t.keluaran.length > 600) t.keluaran.splice(0, t.keluaran.length - 600);
    return ui;
  }

  function bukaMysql(t, cetak) {
    t.mode = 'mysql'; t.sisa = '';
    cetak('Welcome to the MySQL monitor.  Commands end with ; or \\g.', 'Server version: 8.0.46-0ubuntu0.24.04.6 (Ubuntu)', '', "Type 'help;' or '\\h' for help. Type '\\c' to clear the current input statement.", '');
  }

  // Mengembalikan true bila perintah gagal.
  function perintah(S, t, kata, ui, cetak, sudo = false) {
    const M = S.mesin[t.mesin];
    let keFile = null;
    const arah = kata.findIndex((k) => k === '>' || k === '>>');
    if (arah >= 0) {
      if (!kata[arah + 1]) { cetak('bash: syntax error near unexpected token `newline\''); return true; }
      keFile = { jalur: rapikan(kata[arah + 1], t.cwd), tambah: kata[arah] === '>>' };
      kata = kata.slice(0, arah);
      if (milikSistem(keFile.jalur)) { cetak(`bash: ${keFile.jalur}: Permission denied`); return true; }
      const asli = []; const luar = cetak;
      const salah = perintah(S, t, kata, ui, (...b) => asli.push(...b), sudo);
      if (salah) { luar(...asli); return true; }
      tulis(M, keFile.jalur, (keFile.tambah ? baca(M, keFile.jalur) ?? '' : '') + asli.join('\n') + '\n');
      return false;
    }
    const [c, ...a] = kata;
    const opsi = a.filter((x) => x.startsWith('-')).join('');
    const isi = a.filter((x) => !x.startsWith('-'));
    const salah = (...b) => { cetak(...b); return true; };
    const jalur = (x) => rapikan(x, t.cwd);
    const tolak = (j, teks) => !sudo && milikSistem(j) && salah(`${teks}: Permission denied`);

    switch (c) {
      case 'help': cetak(...BANTUAN); return false;
      case 'pwd': cetak(t.cwd); return false;
      case 'whoami': cetak(sudo ? 'root' : 'siswa'); return false;
      case 'hostname': cetak(t.mesin); return false;
      case 'clear': t.keluaran.length = 0; return false;
      case 'history': cetak(...t.riwayat.map((r, i) => `${String(i + 1).padStart(5)}  ${r}`)); return false;
      case 'echo': cetak(a.join(' ')); return false;
      case 'exit':
        if (t.mesin === 'server') { t.mesin = 'laptop'; t.cwd = RUMAH; cetak('logout', `Connection to ${IP_SERVER} closed.`); } else ui.push({ tutupTab: true });
        return false;
      case 'sudo':
        if (!a.length) return salah('usage: sudo perintah');
        return perintah(S, t, a, ui, cetak, true);
      case 'ls': {
        const j = jalur(isi[0] ?? '.'), x = ikuti(M, j);
        if (!x) return salah(`ls: cannot access '${isi[0]}': No such file or directory`);
        if (x.t === 'f') { cetak(isi[0]); return false; }
        const n = anak(M, lihat(M, j).t === 'l' ? lihat(M, j).ke : j).filter((k) => /a/i.test(opsi) || !k.startsWith('.'));
        if (/l/.test(opsi)) {
          for (const k of n) {
            const b = lihat(M, j === '/' ? '/' + k : j + '/' + k), pemilik = milikSistem(j) ? 'root ' : 'siswa';
            cetak(`${b.t === 'd' ? 'drwxr-xr-x' : b.t === 'l' ? 'lrwxrwxrwx' : '-rw-r--r--'} ${pemilik} ${String(b.t === 'f' ? b.isi.length : 4096).padStart(6)} ${k}${b.t === 'l' ? ' -> ' + b.ke : ''}`);
          }
        } else if (n.length) cetak(n.map((k) => (lihat(M, j === '/' ? '/' + k : j + '/' + k).t === 'd' ? k + '/' : k)).join('  '));
        return false;
      }
      case 'cd': {
        const j = jalur(isi[0] ?? '~'), x = ikuti(M, j);
        if (!x) return salah(`bash: cd: ${isi[0]}: No such file or directory`);
        if (x.t !== 'd') return salah(`bash: cd: ${isi[0]}: Not a directory`);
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
        for (const n of isi) {
          const j = jalur(n);
          if (tolak(j, `touch: cannot touch '${n}'`)) return true;
          if (!lihat(M, induk(j))) return salah(`touch: cannot touch '${n}': No such file or directory`);
          if (!lihat(M, j)) tulis(M, j, '');
        }
        return false;
      case 'cat':
        for (const n of isi) {
          const x = ikuti(M, jalur(n));
          if (!x) return salah(`cat: ${n}: No such file or directory`);
          if (x.t === 'd') return salah(`cat: ${n}: Is a directory`);
          cetak(...x.isi.replace(/\n$/, '').split('\n'));
        }
        return false;
      case 'cp': case 'mv': {
        if (isi.length < 2) return salah(`${c}: missing file operand`);
        const ke = jalur(isi.at(-1)), keDir = ikuti(M, ke)?.t === 'd';
        if (tolak(ke, `${c}: cannot create '${isi.at(-1)}'`)) return true;
        if (isi.length > 2 && !keDir) return salah(`${c}: target '${isi.at(-1)}': No such file or directory`);
        for (const n of isi.slice(0, -1)) {
          const dari = jalur(n), x = M.berkas[dari];
          if (!x) return salah(DASAR.includes(dari) ? `${c}: cannot move '${n}': Device or resource busy` : `${c}: cannot stat '${n}': No such file or directory`);
          if (c === 'cp' && x.t === 'd' && !/r/i.test(opsi)) return salah(`cp: -r not specified; omitting directory '${n}'`);
          const tuju = keDir ? ke + '/' + ujung(dari) : ke;
          if (tuju === dari || tuju.startsWith(dari + '/')) return salah(`${c}: '${n}' and '${isi.at(-1)}' are the same file`);
          if (!lihat(M, induk(tuju))) return salah(`${c}: cannot create '${isi.at(-1)}': No such file or directory`);
          for (const k of isiFolder(M, dari)) { M.berkas[tuju + k.slice(dari.length)] = { ...M.berkas[k] }; if (c === 'mv') delete M.berkas[k]; }
        }
        return false;
      }
      case 'rm':
        if (!isi.length) return salah('rm: missing operand');
        for (const n of isi) {
          const j = jalur(n), x = M.berkas[j];
          if (j === '/') return salah("rm: it is dangerous to operate recursively on '/'", 'rm: use --no-preserve-root to override this failsafe');
          if (!x) { if (/f/.test(opsi)) continue; return salah(`rm: cannot remove '${n}': ${lihat(M, j) ? 'Permission denied' : 'No such file or directory'}`); }
          if (tolak(j, `rm: cannot remove '${n}'`)) return true;
          if (x.t === 'd' && !/r/i.test(opsi)) return salah(`rm: cannot remove '${n}': Is a directory`);
          for (const k of isiFolder(M, j)) delete M.berkas[k];
        }
        return false;
      case 'ln': {
        if (!/s/.test(opsi) || isi.length < 1) return salah('Lab ini hanya mengenal: ln -s SUMBER TUJUAN');
        const ke = jalur(isi[1] ?? '.'), tuju = ikuti(M, ke)?.t === 'd' ? ke + '/' + ujung(isi[0]) : ke;
        if (tolak(tuju, `ln: failed to create symbolic link '${tuju}'`)) return true;
        if (M.berkas[tuju]) return salah(`ln: failed to create symbolic link '${tuju}': File exists`);
        M.berkas[tuju] = { t: 'l', ke: jalur(isi[0]) };
        return false;
      }
      case 'nano': case 'code': case 'gedit': {
        if (!isi[0]) return salah(`Tulis nama filenya, misalnya: ${c} catatan.txt`);
        const j = jalur(isi[0]);
        if (ikuti(M, j)?.t === 'd') return salah(`${isi[0]} adalah folder, bukan file.`);
        if (!lihat(M, induk(j))) return salah(`Folder ${induk(j)} tidak ada.`);
        ui.push({ editor: { mesin: t.mesin, jalur: j, sudo } });
        cetak(`${isi[0]} dibuka di aplikasi Editor.`);
        return false;
      }
      case 'node':
        if (/^(-v|--version)$/.test(a[0] ?? '')) { cetak('v22.24.0'); return false; }
        if (!isi.length) return salah('Tulis nama filenya, misalnya: node server.js');
        cetak(...nyalakan(S, t, a));
        return t.mode !== 'proses';
      case 'npm': return npm(S, t, M, a, cetak, salah);
      case 'apt': case 'apt-get': {
        if (a[0] !== 'update' && a[0] !== 'install') return salah('Lab ini mengenal: sudo apt update, sudo apt install NAMA');
        if (!sudo) return salah(a[0] === 'update' ? 'E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)' : 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)', 'E: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?');
        if (a[0] === 'update') { cetak('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease', 'Get:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease', 'Reading package lists... Done', 'Building dependency tree... Done', 'All packages are up to date.'); return false; }
        const nama = isi.slice(1);
        if (!nama.length) return salah('Tulis nama paketnya, misalnya: sudo apt install nginx');
        for (const n of nama) if (!PAKET[n]) return salah(`E: Unable to locate package ${n}`);
        cetak('Reading package lists... Done', 'Building dependency tree... Done');
        for (const n of nama) {
          const p = PAKET[n];
          if (M.paket.includes(p)) { cetak(`${n} is already the newest version.`); continue; }
          M.paket.push(p);
          cetak(`Setting up ${n} ...`);
          if (p === 'mysql') M.layanan.mysql = true;
          if (p === 'nginx') pasangNginx(M);
        }
        cetak('Processing triggers for man-db (2.12.0-4build2) ...');
        return false;
      }
      case 'systemctl': return systemctl(S, M, a, sudo, cetak, salah);
      case 'nginx':
        if (!M.paket.includes('nginx')) return salah("Command 'nginx' not found, but can be installed with:", 'sudo apt install nginx');
        if (a[0] !== '-t') return salah('Lab ini mengenal: sudo nginx -t');
        if (!sudo) return salah('nginx: [emerg] open() "/run/nginx.pid" failed (13: Permission denied)', 'nginx: configuration file /etc/nginx/nginx.conf test failed');
        { const h = periksaNginx(M);
          if (h.galat) return salah(h.galat, 'nginx: configuration file /etc/nginx/nginx.conf test failed');
          cetak('nginx: the configuration file /etc/nginx/nginx.conf syntax is ok', 'nginx: configuration file /etc/nginx/nginx.conf test is successful'); return false; }
      case 'mysql': {
        if (t.mesin === 'server' || !M.paket.includes('mysql')) return salah("Command 'mysql' not found, but can be installed with:", 'sudo apt install mysql-client-core-8.0');
        const gabung = a.join(' ');
        const u = gabung.match(/-u ?(\w+)/)?.[1];
        if (!M.layanan.mysql) return salah(masukMysql(S, u ?? 'root', ''));
        if (sudo && (!u || u === 'root')) { t.sql = { pengguna: 'root', basis: null }; bukaMysql(t, cetak); return false; }
        const pakaiSandi = a.some((x) => x.startsWith('-p') || x === '--password');
        const langsung = a.find((x) => /^-p./.test(x))?.slice(2);
        t.sql = { pengguna: u ?? 'siswa', basis: null };
        if (langsung !== undefined || !pakaiSandi) {
          const g = masukMysql(S, t.sql.pengguna, langsung ?? '');
          if (g) { t.sql = null; return salah(g); }
          bukaMysql(t, cetak); return false;
        }
        t.mode = 'sandi';
        return false;
      }
      case 'curl': {
        if (!isi[0]) return salah("curl: try 'curl --help' for more information");
        const h = minta(S, isi[0], { mesin: t.mesin });
        if (h.gagal) {
          const host = isi[0].replace(/^\w+:\/\//, '').split(/[:/]/)[0], port = isi[0].match(/:(\d+)/)?.[1] ?? (isi[0].startsWith('https') ? 443 : 80);
          return salah(h.gagal === 'ERR_NAME_NOT_RESOLVED' ? `curl: (6) Could not resolve host: ${host}` : h.gagal === 'ERR_CONNECTION_TIMED_OUT' ? `curl: (28) Failed to connect to ${host} port ${port}: Connection timed out` : `curl: (7) Failed to connect to ${host} port ${port} after 0 ms: Couldn't connect to server`);
        }
        cetak(...(typeof h.isi === 'string' ? h.isi : JSON.stringify(h.isi)).split('\n').slice(0, 40));
        return false;
      }
      case 'dig': {
        if (!M.paket.includes('dig')) return salah("Command 'dig' not found, but can be installed with:", 'sudo apt install bind9-dnsutils');
        const nama = isi.find((x) => !x.startsWith('+'));
        if (!nama) return salah('Tulis nama domainnya, misalnya: dig +short warungku.example');
        const ip = tanyaDns(S, nama);
        if (a.includes('+short')) { if (ip) cetak(ip); return !ip; }
        cetak(';; QUESTION SECTION:', `;${nama}.  IN  A`, '', ...(ip ? [';; ANSWER SECTION:', `${nama}.  300  IN  A  ${ip}`] : [`;; status: NXDOMAIN, tidak ada jawaban untuk ${nama}`]));
        return !ip;
      }
      case 'ssh': {
        const [, host] = (isi[0] ?? '').match(/^siswa@(.+)$/) ?? [];
        if (!host) return salah('Di lab ini nama penggunanya siswa, misalnya: ssh siswa@' + IP_SERVER);
        const ip = cariIp(S, t.mesin, host);
        if (!ip) return salah(`ssh: Could not resolve hostname ${host}: Name or service not known`);
        if (ip !== IP_SERVER || t.mesin === 'server') return salah(`ssh: connect to host ${host} port 22: Connection timed out`);
        t.mesin = 'server'; t.cwd = RUMAH;
        cetak('Welcome to Ubuntu 24.04.5 LTS (GNU/Linux x86_64)', '', 'Anda sekarang berada di server, bukan di laptop.');
        return false;
      }
      case 'ufw': {
        if (!sudo) return salah('ERROR: You need to be root to run this script');
        if (t.mesin === 'laptop') return salah('Firewall di lab ini hanya ada di server. Masuk dulu lewat ssh.');
        if (a[0] === 'status') { cetak('Status: active', '', 'To                         Action      From', '--                         ------      ----', ...S.firewall.map((f) => `${f.padEnd(26)} ALLOW       Anywhere`)); return false; }
        if (a[0] === 'allow' && a[1]) {
          if (!/^(OpenSSH|Nginx (Full|HTTP|HTTPS)|\d+(\/tcp)?)$/.test(a[1])) return salah(`ERROR: Could not find a profile matching '${a[1]}'`);
          if (!S.firewall.includes(a[1])) S.firewall.push(a[1]);
          cetak('Rule added', 'Rule added (v6)'); return false;
        }
        return salah("Lab ini mengenal: sudo ufw status, sudo ufw allow 'Nginx Full'");
      }
      case 'certbot': {
        if (t.mesin === 'laptop') return salah('certbot dijalankan di server, bukan di laptop. Masuk dulu lewat ssh.');
        if (!sudo) return salah('The following error was encountered:', "[Errno 13] Permission denied: '/var/log/letsencrypt/.certbot.lock'");
        const d = a[a.indexOf('-d') + 1];
        if (!a.includes('--nginx') || !a.includes('-d') || !d) return salah('Lab ini mengenal: sudo certbot --nginx -d NAMA_DOMAIN');
        if (tanyaDns(S, d) !== IP_SERVER) return salah(`Certbot failed to authenticate some domains (authenticator: nginx).`, `  Domain: ${d}`, `  Detail: DNS problem: NXDOMAIN looking up A for ${d}`);
        if (!S.firewall.some((f) => /nginx (full|http)$/i.test(f) || /^80/.test(f))) return salah('Certbot failed to authenticate some domains (authenticator: nginx).', `  Domain: ${d}`, `  Detail: ${IP_SERVER}: Timeout during connect (likely firewall problem)`);
        if (!M.nginx.some((b) => b.nama.includes(d))) return salah(`Could not automatically find a matching server block for ${d}. Set the \`server_name\` directive to use the Nginx installer.`);
        S.https = d;
        cetak(`Requesting a certificate for ${d}`, '', 'Successfully received certificate.', `Certificate is saved at: /etc/letsencrypt/live/${d}/fullchain.pem`, 'Deploying certificate', `Successfully deployed certificate for ${d} to /etc/nginx/sites-enabled/warung`, `Congratulations! You have successfully enabled HTTPS on https://${d}`);
        return false;
      }
      default: return salah(`${c}: command not found`, 'Ketik help untuk melihat perintah yang dikenal lab ini.');
    }
  }

  function npm(S, t, M, a, cetak, salah) {
    if (/^(-v|--version)$/.test(a[0] ?? '')) { cetak('10.9.8'); return false; }
    const pj = t.cwd + '/package.json';
    if (a[0] === 'init') {
      tulis(M, pj, JSON.stringify({ name: ujung(t.cwd), version: '1.0.0', type: 'module', main: 'server.js' }, null, 2) + '\n');
      cetak(`Wrote to ${pj}`); return false;
    }
    if (!['install', 'i', 'add'].includes(a[0])) return salah('Lab ini mengenal: npm init -y, npm install NAMA');
    let isi = {};
    try { isi = JSON.parse(baca(M, pj) ?? '{}'); } catch { return salah('npm error code EJSONPARSE', `npm error path ${pj}`); }
    const minta = a.slice(1).filter((x) => !x.startsWith('-'));
    const kenal = { express: '^5.3.0', mysql2: '^3.27.0' };
    for (const n of minta) if (!kenal[n]) return salah('npm error code E404', `npm error 404 Not Found: ${n} (lab ini hanya menyediakan express dan mysql2)`);
    isi.dependencies = { ...isi.dependencies, ...Object.fromEntries(minta.map((n) => [n, kenal[n]])) };
    for (const n of Object.keys(isi.dependencies)) folder(M, `${t.cwd}/node_modules/${n}`);
    tulis(M, pj, JSON.stringify(isi, null, 2) + '\n');
    cetak('', `added ${minta.length || Object.keys(isi.dependencies).length} packages, and audited them`, '', 'found 0 vulnerabilities');
    return false;
  }

  function pasangNginx(M) {
    tulis(M, '/etc/nginx/nginx.conf', '# Pengaturan utama Nginx\n');
    tulis(M, '/etc/nginx/sites-available/default', 'server {\n    listen 80 default_server;\n    root /var/www/html;\n    server_name _;\n}\n');
    folder(M, '/etc/nginx/sites-enabled');
    M.berkas['/etc/nginx/sites-enabled/default'] = { t: 'l', ke: '/etc/nginx/sites-available/default' };
    muatNginx(M);
  }

  function systemctl(S, M, a, sudo, cetak, salah) {
    const [aksi, mentah] = a.filter((x) => !x.startsWith('-'));
    const n = (mentah ?? '').replace(/\.service$/, '');
    const punya = { mysql: M.paket.includes('mysql'), nginx: M.paket.includes('nginx'), warung: 'warung' in M.layanan }[n];
    if (!n) return salah('Tulis nama layanannya, misalnya: systemctl status mysql');
    if (!punya) return salah(aksi === 'status' ? `Unit ${n}.service could not be found.` : `Failed to ${aksi} ${n}.service: Unit ${n}.service not found.`);
    if (aksi === 'status') {
      const hidup = M.layanan[n], ket = { mysql: 'MySQL Community Server', nginx: 'A high performance web server and a reverse proxy server', warung: 'Aplikasi pesanan warung (Node.js)' }[n];
      cetak(`● ${n}.service - ${ket}`, `     Loaded: loaded (/usr/lib/systemd/system/${n}.service; enabled; preset: enabled)`, `     Active: ${hidup ? 'active (running)' : 'inactive (dead)'}`);
      return false;
    }
    if (!['start', 'stop', 'restart', 'reload', 'enable', 'disable'].includes(aksi)) return salah(`Unknown command verb '${aksi}'.`);
    if (!sudo) return salah(`Failed to ${aksi} ${n}.service: Interactive authentication required.`);
    if (aksi === 'stop') M.layanan[n] = false;
    else if (n === 'nginx' && aksi !== 'enable' && aksi !== 'disable') {
      if (aksi === 'reload' && !M.layanan.nginx) return salah('nginx.service is not active, cannot reload.');
      if (muatNginx(M).galat) return salah(`Job for nginx.service failed. Jalankan sudo nginx -t untuk melihat sebabnya.`);
    } else if (['start', 'restart'].includes(aksi)) M.layanan[n] = true;
    return false;
  }

  // Ctrl+C
  function hentikan(S, t) {
    if (t.mode === 'proses') {
      if (S.proses?.sesi === t.id) S.proses = null;
      t.mode = 'shell'; t.keluaran.push({ j: 'biasa', t: '^C' }); catat(S, 'node:henti');
    } else { t.keluaran.push({ j: 'masuk', p: prompt(t), t: '^C' }); t.sisa = ''; if (t.mode === 'sandi') { t.mode = 'shell'; t.sql = null; } }
  }

  // Melengkapi nama file dengan Tab
  function lengkapi(S, t, teks) {
    const m = teks.match(/^(.*\s)(\S*)$/);
    if (!m || t.mode !== 'shell') return teks;
    const garis = m[2].lastIndexOf('/');
    const dir = m[2].slice(0, garis + 1), awal = m[2].slice(garis + 1);
    const M = S.mesin[t.mesin], di = rapikan(dir || '.', t.cwd);
    const cocok = anak(M, di).filter((n) => n.startsWith(awal) && (awal || !n.startsWith('.')));
    if (!cocok.length) return teks;
    let sama = cocok[0];
    for (const n of cocok) while (!n.startsWith(sama)) sama = sama.slice(0, -1);
    const penuh = cocok.length === 1 && lihat(M, rapikan(sama, di))?.t === 'd' ? '/' : '';
    return m[1] + dir + sama + penuh;
  }

  return { RUMAH, PROYEK, IP_SERVER, baru, catat, pernah, rapikan, induk, ujung, lihat, ikuti, baca, tulis, folder, anak, milikSistem, sql, masukMysql, minta, sesiBaru, prompt, terminal, hentikan, lengkapi, tanyaDns, pasangNginx, muatNginx };
})();
