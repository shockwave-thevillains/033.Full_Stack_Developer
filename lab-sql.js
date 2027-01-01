// MySQL tiruan: membaca perintah SQL sungguhan (bukan mencocokkan pola), lalu menjalankannya pada data di memori.
// D = { pengguna: { nama: { sandi, hak: { basis: ['ALL'|'SELECT'|...] } } }, basis: { nama: { tabel } } }
// Sql.jalankan(D, sesi, teks, isian) → { kolom, baris } | { ok, info, kena, cocok, idMasuk } | { galat, no, teks }
const Sql = (() => {
  class Salah extends Error { constructor(no, status, teks) { super(teks); Object.assign(this, { no, status }); } }
  const lempar = (no, status, teks) => { throw new Salah(no, status, teks); };
  const SISTEM = ['information_schema', 'mysql', 'performance_schema', 'sys'];
  const HAK = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER', 'INDEX', 'REFERENCES'];
  const AGREGAT = ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];
  const KATA_KUNCI = new Set('SELECT FROM WHERE AND OR NOT ORDER GROUP BY HAVING LIMIT UNION JOIN INNER LEFT RIGHT ON AS IN IS NULL LIKE BETWEEN INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DROP ALTER ADD PRIMARY KEY UNIQUE FOREIGN REFERENCES DEFAULT CHECK INDEX DISTINCT ASC DESC EXISTS DATABASE CASE WHEN THEN ELSE'.split(' '));

  // ---------- Pemotong kata ----------
  function potong(q) {
    const T = []; let i = 0;
    while (i < q.length) {
      const c = q[i], mulai = i;
      if (/\s/.test(c)) { i++; continue; }
      if (c === '#' || (c === '-' && q[i + 1] === '-' && (i + 2 >= q.length || /\s/.test(q[i + 2])))) { while (i < q.length && q[i] !== '\n') i++; continue; }
      if (c === '/' && q[i + 1] === '*') { const k = q.indexOf('*/', i + 2); i = k < 0 ? q.length : k + 2; continue; }
      if (c === "'" || c === '"') {
        let v = ''; i++;
        for (;;) {
          if (i >= q.length) { T.push({ j: 'rusak', v: '', i: mulai }); return T; }
          if (q[i] === '\\' && i + 1 < q.length) { const e = q[i + 1]; v += { n: '\n', t: '\t', r: '\r', 0: '\0', '%': '\\%', _: '\\_' }[e] ?? e; i += 2; continue; }
          if (q[i] === c) { if (q[i + 1] === c) { v += c; i += 2; continue; } i++; break; }
          v += q[i++];
        }
        T.push({ j: 'teks', v, i: mulai }); continue;
      }
      if (c === '`') { const k = q.indexOf('`', i + 1); const a = k < 0 ? q.length : k; T.push({ j: 'nama', v: q.slice(i + 1, a), i: mulai, kutip: true }); i = a + 1; continue; }
      let m;
      if ((m = /^(\d+\.?\d*|\.\d+)(?![\w$])/.exec(q.slice(i)))) { T.push({ j: 'angka', v: Number(m[0]), i: mulai }); i += m[0].length; continue; }
      if ((m = /^[\w$\u0080-\uffff]+/.exec(q.slice(i)))) { T.push({ j: 'nama', v: m[0], u: m[0].toUpperCase(), i: mulai }); i += m[0].length; continue; }
      if (c === '?') { T.push({ j: 'isian', v: '?', i: mulai }); i++; continue; }
      if ((m = /^(<=>|<=|>=|<>|!=|\|\||&&|@@|[-+*/%=<>(),.;@!])/.exec(q.slice(i)))) { T.push({ j: 'op', v: m[0], i: mulai }); i += m[0].length; continue; }
      T.push({ j: 'rusak', v: c, i: mulai }); i++;
    }
    return T;
  }

  // ---------- Pembaca tata bahasa ----------
  class Pembaca {
    constructor(q, isian) { this.q = q; this.T = potong(q); this.p = 0; this.isian = isian; this.ke = 0; }
    get t() { return this.T[this.p]; }
    galat(t = this.t) {
      const i = t ? t.i : this.q.length;
      return lempar(1064, '42000', `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${this.q.slice(i).slice(0, 80)}' at line ${this.q.slice(0, t ? i : this.q.trimEnd().length).split('\n').length}`);
    }
    kata(...k) { const t = this.t; return t?.j === 'nama' && !t.kutip && k.includes(t.u); }
    op(...o) { return this.t?.j === 'op' && o.includes(this.t.v); }
    ambil(...k) { if (this.kata(...k)) return this.T[this.p++].u; return null; }
    ambilOp(...o) { if (this.op(...o)) return this.T[this.p++].v; return null; }
    harus(...k) { for (const x of k) if (!this.ambil(x)) this.galat(); }
    harusOp(o) { if (!this.ambilOp(o)) this.galat(); }
    nama() { const t = this.t; if (t?.j !== 'nama' || (!t.kutip && KATA_KUNCI.has(t.u))) this.galat(); this.p++; return t.v; }
    namaTabel() { const a = this.nama(); return this.ambilOp('.') ? { b: a, t: this.nama() } : { b: null, t: a }; }
    daftar(f) { const h = [f()]; while (this.ambilOp(',')) h.push(f()); return h; }
    teks() { if (this.t?.j !== 'teks') this.galat(); return this.T[this.p++].v; }

    ekspresi() {
      let a = this.dan();
      while (this.ambil('OR') || this.ambilOp('||')) a = { e: 'atau', a, b: this.dan() };
      return a;
    }
    dan() { let a = this.bukan(); while (this.ambil('AND') || this.ambilOp('&&')) a = { e: 'dan', a, b: this.bukan() }; return a; }
    bukan() { return this.ambil('NOT') || this.ambilOp('!') ? { e: 'bukan', a: this.bukan() } : this.banding(); }
    banding() {
      let a = this.tambah();
      for (;;) {
        const o = this.ambilOp('=', '<=>', '<>', '!=', '<', '>', '<=', '>=');
        if (o) { a = { e: 'banding', o, a, b: this.tambah() }; continue; }
        if (this.ambil('IS')) { const n = !!this.ambil('NOT'); this.harus('NULL'); a = { e: 'kosong', a, n }; continue; }
        const n = this.kata('NOT') && ['LIKE', 'IN', 'BETWEEN'].includes(this.T[this.p + 1]?.u) ? !!this.ambil('NOT') : false;
        if (this.ambil('LIKE')) { a = { e: 'mirip', a, b: this.tambah(), n }; continue; }
        if (this.ambil('BETWEEN')) { const x = this.tambah(); this.harus('AND'); a = { e: 'antara', a, x, y: this.tambah(), n }; continue; }
        if (this.ambil('IN')) {
          this.harusOp('(');
          const isi = this.kata('SELECT') ? { sub: this.pilih() } : { nilai: this.daftar(() => this.ekspresi()) };
          this.harusOp(')'); a = { e: 'dalam', a, ...isi, n }; continue;
        }
        return a;
      }
    }
    tambah() { let a = this.kali(); let o; while ((o = this.ambilOp('+', '-'))) a = { e: 'hitung', o, a, b: this.kali() }; return a; }
    kali() { let a = this.satuan(); let o; while ((o = this.ambilOp('*', '/', '%'))) a = { e: 'hitung', o, a, b: this.satuan() }; return a; }
    satuan() {
      const t = this.t;
      if (!t || t.j === 'rusak') this.galat();
      if (this.ambilOp('-')) return { e: 'minus', a: this.satuan() };
      if (this.ambilOp('+')) return this.satuan();
      if (t.j === 'teks' || t.j === 'angka') {
        this.p++; let v = t.v;
        while (t.j === 'teks' && this.t?.j === 'teks') v += this.T[this.p++].v;
        return { e: 'nilai', v };
      }
      if (t.j === 'isian') {
        this.p++;
        if (!this.isian) this.galat(t);
        if (this.ke >= this.isian.length) lempar(1210, 'HY000', 'Incorrect arguments to mysqld_stmt_execute');
        const v = this.isian[this.ke++];
        return { e: 'nilai', v: typeof v === 'boolean' ? Number(v) : v ?? null };
      }
      if (this.ambilOp('(')) {
        const h = this.kata('SELECT') ? { e: 'sub', q: this.pilih() } : this.ekspresi();
        this.harusOp(')'); return h;
      }
      if (this.ambilOp('@@')) return { e: 'nilai', v: /^version$/i.test(this.nama()) ? VERSI : '' };
      if (t.j !== 'nama') this.galat();
      if (this.ambil('NULL')) return { e: 'nilai', v: null };
      if (this.ambil('TRUE')) return { e: 'nilai', v: 1 };
      if (this.ambil('FALSE')) return { e: 'nilai', v: 0 };
      if (this.ambil('EXISTS')) { this.harusOp('('); const q = this.pilih(); this.harusOp(')'); return { e: 'ada', q }; }
      if (this.ambil('CASE')) {
        const kasus = [];
        while (this.ambil('WHEN')) { const w = this.ekspresi(); this.harus('THEN'); kasus.push([w, this.ekspresi()]); }
        const lain = this.ambil('ELSE') ? this.ekspresi() : { e: 'nilai', v: null };
        if (!kasus.length) this.galat();
        this.harus('END'); return { e: 'kasus', kasus, lain };
      }
      const berikut = this.T[this.p + 1];
      if (berikut?.j === 'op' && berikut.v === '(' && !t.kutip) {
        this.p += 2;
        const f = t.u;
        if (f === 'COUNT' && this.ambilOp('*')) { this.harusOp(')'); return { e: 'fungsi', f, bintang: true, a: [] }; }
        const unik = !!this.ambil('DISTINCT');
        const a = this.op(')') ? [] : this.daftar(() => this.ekspresi());
        this.harusOp(')');
        return { e: 'fungsi', f, a, unik };
      }
      if (this.ambil('CURRENT_TIMESTAMP')) return { e: 'fungsi', f: 'NOW', a: [] };
      const a = this.nama();
      if (this.ambilOp('.')) {
        if (this.ambilOp('*')) return { e: 'semua', dari: a };
        const b = this.nama();
        return this.ambilOp('.') ? { e: 'kolom', dari: b, n: this.nama() } : { e: 'kolom', dari: a, n: b };
      }
      return { e: 'kolom', dari: null, n: a };
    }

    pilih() {
      const bagian = [this.pilihSatu()];
      const semua = [];
      while (this.ambil('UNION')) { semua.push(!!this.ambil('ALL')); this.ambil('DISTINCT'); bagian.push(this.pilihSatu()); }
      const urut = this.ambil('ORDER') ? (this.harus('BY'), this.daftar(() => ({ x: this.ekspresi(), turun: this.arah() }))) : null;
      let batas = null;
      if (this.ambil('LIMIT')) {
        const a = this.satuan();
        if (this.ambilOp(',')) batas = { lewat: a, n: this.satuan() };
        else batas = { n: a, lewat: this.ambil('OFFSET') ? this.satuan() : null };
      }
      return { bagian, semua, urut, batas };
    }
    arah() { const a = this.ambil('ASC', 'DESC'); return a === 'DESC'; }
    pilihSatu() {
      this.harus('SELECT');
      const unik = !!this.ambil('DISTINCT');
      const isi = this.daftar(() => {
        if (this.ambilOp('*')) return { x: { e: 'semua', dari: null } };
        const awal = this.t?.i ?? 0;
        const x = this.ekspresi();
        const akhir = this.t?.i ?? this.q.length;
        let label = x.e === 'kolom' ? x.n : this.q.slice(awal, akhir).replace(/(--\s[^\n]*|#[^\n]*)$/, '').trim();
        if (x.e === 'nilai' && typeof x.v === 'string') label = x.v;
        if (this.ambil('AS')) label = this.t?.j === 'teks' ? this.teks() : this.nama();
        else if (this.t?.j === 'nama' && (this.t.kutip || !KATA_KUNCI.has(this.t.u))) label = this.nama();
        return { x, label };
      });
      const h = { unik, isi, dari: [], syarat: null, grup: null, punya: null };
      if (this.ambil('FROM')) {
        const tabel = (jenis, on) => { const n = this.namaTabel(); let alias = n.t; if (this.ambil('AS')) alias = this.nama(); else if (this.t?.j === 'nama' && (this.t.kutip || !KATA_KUNCI.has(this.t.u)) && !this.kata('OFFSET')) alias = this.nama(); return { ...n, alias, jenis, on }; };
        h.dari.push(tabel('awal'));
        for (;;) {
          if (this.ambilOp(',')) { h.dari.push(tabel('dalam')); continue; }
          let jenis = null;
          if (this.ambil('INNER')) { this.harus('JOIN'); jenis = 'dalam'; } else if (this.ambil('LEFT')) { this.ambil('OUTER'); this.harus('JOIN'); jenis = 'kiri'; } else if (this.ambil('JOIN')) jenis = 'dalam';
          if (!jenis) break;
          const t = tabel(jenis);
          if (this.ambil('ON')) t.on = this.ekspresi(); else if (jenis === 'kiri') this.galat();
          h.dari.push(t);
        }
      }
      if (this.ambil('WHERE')) h.syarat = this.ekspresi();
      if (this.ambil('GROUP')) { this.harus('BY'); h.grup = this.daftar(() => this.ekspresi()); }
      if (this.ambil('HAVING')) h.punya = this.ekspresi();
      return h;
    }
    selesai() { this.ambilOp(';'); if (this.t) this.galat(); if (this.isian && this.ke < this.isian.length) lempar(1210, 'HY000', 'Incorrect arguments to mysqld_stmt_execute'); }
  }

  // ---------- Menghitung ----------
  const VERSI = '8.0.46-0ubuntu0.24.04.6';
  const angka = (v) => (typeof v === 'number' ? v : Number((String(v).trim().match(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i) ?? [0])[0]));
  const benar = (v) => (v === null ? null : angka(v) !== 0);
  const dua = (n) => String(n).padStart(2, '0');
  const sekarang = () => { const d = new Date(); return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())} ${dua(d.getHours())}:${dua(d.getMinutes())}:${dua(d.getSeconds())}`; };
  const rata = (v) => String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function beda(a, b) {
    if (typeof a === 'string' && typeof b === 'string') { const x = rata(a), y = rata(b); return x < y ? -1 : x > y ? 1 : 0; }
    return angka(a) - angka(b);
  }
  const cocokPola = (v, pola) => {
    let r = '';
    const p = String(pola);
    for (let i = 0; i < p.length; i++) { if (p[i] === '\\' && i + 1 < p.length) r += p[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); else r += p[i] === '%' ? '[\\s\\S]*' : p[i] === '_' ? '[\\s\\S]' : p[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    return new RegExp(`^${r}$`, 'i').test(String(v));
  };

  // K = { D, sesi, sumber: [{ alias, T }], baris: [..], grup, klausa }
  function cariKolom(K, x) {
    const cocok = [];
    K.sumber.forEach((s, i) => { if (!x.dari || s.alias.toLowerCase() === x.dari.toLowerCase()) { const k = s.T.kolom.find((c) => c.nama.toLowerCase() === x.n.toLowerCase()); if (k) cocok.push({ i, k }); } });
    if (!cocok.length) lempar(1054, '42S22', `Unknown column '${x.dari ? x.dari + '.' : ''}${x.n}' in '${K.klausa ?? 'field list'}'`);
    if (cocok.length > 1) lempar(1052, '23000', `Column '${x.n}' in ${K.klausa ?? 'field list'} is ambiguous`);
    return cocok[0];
  }
  function hitung(K, x) {
    const H = (y) => hitung(K, y);
    switch (x.e) {
      case 'nilai': return x.v;
      case 'kolom': {
        if (K.alias && !x.dari && Object.hasOwn(K.alias, x.n)) return K.alias[x.n];
        const { i, k } = cariKolom(K, x); const r = K.baris?.[i]; return r ? r[k.nama] ?? null : null;
      }
      case 'atau': { const a = benar(H(x.a)); if (a) return 1; const b = benar(H(x.b)); return b ? 1 : a === null || b === null ? null : 0; }
      case 'dan': { const a = benar(H(x.a)); if (a === false) return 0; const b = benar(H(x.b)); return b === false ? 0 : a === null || b === null ? null : 1; }
      case 'bukan': { const a = benar(H(x.a)); return a === null ? null : a ? 0 : 1; }
      case 'banding': {
        const a = H(x.a), b = H(x.b);
        if (x.o === '<=>') return Number(a === null || b === null ? a === b : beda(a, b) === 0);
        if (a === null || b === null) return null;
        const d = beda(a, b);
        return Number({ '=': d === 0, '<>': d !== 0, '!=': d !== 0, '<': d < 0, '>': d > 0, '<=': d <= 0, '>=': d >= 0 }[x.o]);
      }
      case 'kosong': return Number((H(x.a) === null) !== x.n);
      case 'mirip': { const a = H(x.a), b = H(x.b); return a === null || b === null ? null : Number(cocokPola(a, b) !== x.n); }
      case 'antara': { const a = H(x.a), p = H(x.x), q = H(x.y); return [a, p, q].includes(null) ? null : Number((beda(a, p) >= 0 && beda(a, q) <= 0) !== x.n); }
      case 'dalam': {
        const a = H(x.a); if (a === null) return null;
        const isi = x.sub ? jalankanPilih(K.D, K.sesi, x.sub).mentah.map((r) => r[0]) : x.nilai.map(H);
        const ada = isi.some((v) => v !== null && beda(a, v) === 0);
        return !ada && isi.includes(null) ? null : Number(ada !== x.n);
      }
      case 'sub': { const h = jalankanPilih(K.D, K.sesi, x.q); if (h.mentah.length > 1) lempar(1242, '21000', 'Subquery returns more than 1 row'); return h.mentah[0]?.[0] ?? null; }
      case 'ada': return Number(jalankanPilih(K.D, K.sesi, x.q).mentah.length > 0);
      case 'minus': { const a = H(x.a); return a === null ? null : -angka(a); }
      case 'hitung': {
        const a = H(x.a), b = H(x.b); if (a === null || b === null) return null;
        const p = angka(a), q = angka(b);
        if (x.o === '/' || x.o === '%') return q === 0 ? null : x.o === '/' ? p / q : p % q;
        return x.o === '+' ? p + q : x.o === '-' ? p - q : p * q;
      }
      case 'kasus': { for (const [w, t] of x.kasus) if (benar(H(w))) return H(t); return H(x.lain); }
      case 'fungsi': return fungsi(K, x, H);
      default: return lempar(1064, '42000', 'You have an error in your SQL syntax');
    }
  }
  function fungsi(K, x, H) {
    const a = AGREGAT.includes(x.f) ? null : x.a.map(H);
    switch (x.f) {
      case 'COUNT': case 'SUM': case 'AVG': case 'MIN': case 'MAX': {
        if (!K.grup) lempar(1111, 'HY000', 'Invalid use of group function');
        if (x.bintang) return K.grup.length;
        let v = K.grup.map((b) => hitung({ ...K, baris: b, grup: null }, x.a[0])).filter((y) => y !== null);
        if (x.unik) v = v.filter((y, i) => v.findIndex((z) => beda(y, z) === 0) === i);
        if (x.f === 'COUNT') return v.length;
        if (!v.length) return null;
        if (x.f === 'MIN' || x.f === 'MAX') return v.reduce((p, q) => ((beda(q, p) < 0) === (x.f === 'MIN') && beda(q, p) !== 0 ? q : p));
        const s = v.reduce((p, q) => p + angka(q), 0);
        return x.f === 'SUM' ? s : s / v.length;
      }
      case 'CONCAT': return a.includes(null) ? null : a.join('');
      case 'UPPER': return a[0] === null ? null : String(a[0]).toUpperCase();
      case 'LOWER': return a[0] === null ? null : String(a[0]).toLowerCase();
      case 'LENGTH': return a[0] === null ? null : new TextEncoder().encode(String(a[0])).length;
      case 'CHAR_LENGTH': return a[0] === null ? null : [...String(a[0])].length;
      case 'TRIM': return a[0] === null ? null : String(a[0]).trim();
      case 'SUBSTRING': case 'SUBSTR': return a[0] === null ? null : String(a[0]).substr(a[1] - 1, a[2]);
      case 'REPLACE': return a.includes(null) ? null : String(a[0]).replaceAll(String(a[1]), String(a[2]));
      case 'ROUND': { if (a[0] === null) return null; const p = 10 ** (a[1] ?? 0); return Math.sign(angka(a[0])) * Math.round(Math.abs(angka(a[0])) * p) / p; }
      case 'ABS': return a[0] === null ? null : Math.abs(angka(a[0]));
      case 'IFNULL': case 'COALESCE': return a.find((v) => v !== null) ?? null;
      case 'IF': return benar(a[0]) ? a[1] : a[2];
      case 'NOW': case 'CURRENT_TIMESTAMP': return sekarang();
      case 'CURDATE': return sekarang().slice(0, 10);
      case 'DATE': return a[0] === null ? null : String(a[0]).slice(0, 10);
      case 'VERSION': return VERSI;
      case 'DATABASE': return K.sesi.basis;
      case 'USER': case 'CURRENT_USER': return `${K.sesi.pengguna}@localhost`;
      case 'SLEEP': return 0;
      default: return lempar(1305, '42000', `FUNCTION ${K.sesi.basis ?? ''}.${x.f} does not exist`);
    }
  }
  const punyaAgregat = (x) => !!x && typeof x === 'object' && ((x.e === 'fungsi' && AGREGAT.includes(x.f)) || (x.e !== 'sub' && Object.entries(x).some(([k, v]) => k !== 'sub' && (Array.isArray(v) ? v.flat().some(punyaAgregat) : punyaAgregat(v)))));
  function kolomLuar(x, hasil = []) {
    if (!x || typeof x !== 'object' || (x.e === 'fungsi' && AGREGAT.includes(x.f)) || x.e === 'sub') return hasil;
    if (x.e === 'kolom') hasil.push(x);
    for (const [n, v] of Object.entries(x)) if (n !== 'sub' && n !== 'q') { if (Array.isArray(v)) v.flat().forEach((y) => kolomLuar(y, hasil)); else kolomLuar(v, hasil); }
    return hasil;
  }
  // Jumlah angka di belakang koma. undefined = bukan DECIMAL, biarkan apa adanya.
  function desimal(K, x) {
    const dari = (y) => { const d = desimal(K, y); return d ?? 0; };
    if (x.e === 'kolom') { let k; try { k = cariKolom(K, x).k; } catch { return undefined; } const m = k.tipe.match(/^decimal\(\d+,(\d+)\)/); return m ? +m[1] : /^decimal/.test(k.tipe) ? 0 : undefined; }
    if (x.e === 'nilai' && typeof x.v === 'number' && !Number.isInteger(x.v)) return String(x.v).split('.')[1].length;
    if (x.e === 'fungsi' && x.f === 'SUM') return dari(x.a[0]);
    if (x.e === 'fungsi' && x.f === 'AVG') return dari(x.a[0]) + 4;
    if (x.e === 'fungsi' && ['MIN', 'MAX', 'IFNULL', 'COALESCE'].includes(x.f)) return desimal(K, x.a[0]);
    if (x.e === 'fungsi' && x.f === 'ROUND' && desimal(K, x.a[0]) !== undefined) return Math.min(x.a[1]?.v ?? 0, dari(x.a[0]));
    if (x.e === 'hitung') {
      const a = desimal(K, x.a), b = desimal(K, x.b);
      if (x.o === '/') return dari(x.a) + 4;
      if (a === undefined && b === undefined) return undefined;
      return x.o === '*' ? (a ?? 0) + (b ?? 0) : Math.max(a ?? 0, b ?? 0);
    }
    return undefined;
  }

  // ---------- Hak akses ----------
  const akar = (s) => s.pengguna === 'root';
  const hakDi = (D, s, b) => { const h = D.pengguna[s.pengguna]?.hak ?? {}; return [...(h['*'] ?? []), ...(h[b] ?? [])]; };
  const bisa = (D, s, b, h) => akar(s) || hakDi(D, s, b).some((x) => x === 'ALL' || x === h);
  const lihatBasis = (D, s, b) => akar(s) || hakDi(D, s, b).length > 0;
  const tolakBasis = (s, b) => lempar(1044, '42000', `Access denied for user '${s.pengguna}'@'localhost' to database '${b}'`);
  function ambilTabel(D, s, n, h) {
    const b = n.b ?? s.basis;
    if (!b) lempar(1046, '3D000', 'No database selected');
    if (!lihatBasis(D, s, b)) { if (n.b) lempar(1142, '42000', `${h} command denied to user '${s.pengguna}'@'localhost' for table '${n.t}'`); tolakBasis(s, b); }
    if (!bisa(D, s, b, h)) lempar(1142, '42000', `${h} command denied to user '${s.pengguna}'@'localhost' for table '${n.t}'`);
    if (!Object.hasOwn(D.basis, b)) lempar(1049, '42000', `Unknown database '${b}'`);
    const T = Object.hasOwn(D.basis[b], n.t) ? D.basis[b][n.t] : null;
    if (!T) lempar(1146, '42S02', `Table '${b}.${n.t}' doesn't exist`);
    return { T, b, t: n.t };
  }

  // ---------- SELECT ----------
  function satuPilihan(D, sesi, q, urut) {
    const sumber = q.dari.map((n) => ({ alias: n.alias, ...ambilTabel(D, sesi, n, 'SELECT') }));
    const K = { D, sesi, sumber };
    let baris = sumber.length ? sumber[0].T.baris.map((r) => [r]) : [[]];
    for (let i = 1; i < sumber.length; i++) {
      const hasil = [], t = q.dari[i], Ki = { ...K, sumber: sumber.slice(0, i + 1), klausa: 'on clause' };
      for (const r of baris) {
        let ada = false;
        for (const s of sumber[i].T.baris) { const g = [...r, s]; if (!t.on || benar(hitung({ ...Ki, baris: g }, t.on))) { hasil.push(g); ada = true; } }
        if (!ada && t.jenis === 'kiri') hasil.push([...r, null]);
      }
      if (t.on && !baris.length) kolomLuar(t.on).forEach((k) => cariKolom(Ki, k));
      baris = hasil;
    }
    const isi = q.isi.flatMap((it) => {
      if (it.x.e !== 'semua') return [it];
      const s = sumber.filter((y) => !it.x.dari || y.alias === it.x.dari);
      if (!sumber.length) lempar(1096, 'HY000', 'No tables used');
      if (!s.length) lempar(1051, '42S02', `Unknown table '${it.x.dari}'`);
      return s.flatMap((y) => y.T.kolom.map((k) => ({ x: { e: 'kolom', dari: y.alias, n: k.nama }, label: k.nama })));
    });
    isi.forEach((it) => kolomLuar(it.x).forEach((k) => cariKolom(K, k)));
    if (q.syarat) {
      kolomLuar(q.syarat).forEach((k) => cariKolom({ ...K, klausa: 'where clause' }, k));
      if (punyaAgregat(q.syarat)) lempar(1111, 'HY000', 'Invalid use of group function');
      baris = baris.filter((r) => benar(hitung({ ...K, klausa: 'where clause', baris: r }, q.syarat)));
    }
    const alias = (b, g) => Object.fromEntries(isi.filter((it) => it.x.e !== 'kolom' || it.label !== it.x.n).map((it) => [it.label, hitung({ ...K, baris: b, grup: g }, it.x)]));
    const unsur = (u) => (u.e === 'nilai' && Number.isInteger(u.v) ? isi[u.v - 1]?.x ?? lempar(1054, '42S22', `Unknown column '${u.v}' in 'order clause'`) : u.e === 'kolom' && !u.dari ? isi.find((it) => it.label === u.n)?.x ?? u : u);
    let kelompok;
    const agregat = isi.some((it) => punyaAgregat(it.x)) || q.punya && punyaAgregat(q.punya);
    if (q.grup) {
      const g = q.grup.map((u) => unsur(u));
      g.forEach((u) => kolomLuar(u).forEach((k) => cariKolom({ ...K, klausa: 'group statement' }, k)));
      const kunciUtama = new Set(g.filter((u) => u.e === 'kolom').map((u) => cariKolom(K, u)).filter((c) => c.k.kunci).map((c) => c.i));
      const nama = new Set(g.filter((u) => u.e === 'kolom').map((u) => { const c = cariKolom(K, u); return c.i + '.' + c.k.nama; }));
      isi.forEach((it, n) => { if (g.some((u) => JSON.stringify(u) === JSON.stringify(it.x))) return; for (const k of kolomLuar(it.x)) { const c = cariKolom(K, k); if (!nama.has(c.i + '.' + c.k.nama) && !kunciUtama.has(c.i)) lempar(1055, '42000', `Expression #${n + 1} of SELECT list is not in GROUP BY clause and contains nonaggregated column '${sumber[c.i].b}.${sumber[c.i].alias}.${c.k.nama}' which is not functionally dependent on columns in GROUP BY clause; this is incompatible with sql_mode=only_full_group_by`); } });
      const peta = new Map();
      for (const r of baris) { const k = JSON.stringify(g.map((u) => { const v = hitung({ ...K, baris: r }, u); return typeof v === 'string' ? rata(v) : v; })); if (!peta.has(k)) peta.set(k, []); peta.get(k).push(r); }
      kelompok = [...peta.values()].map((g2) => ({ b: g2[0], g: g2 }));
    } else if (agregat) {
      const n = isi.findIndex((it) => kolomLuar(it.x).length);
      if (n >= 0) { const c = cariKolom(K, kolomLuar(isi[n].x)[0]); lempar(1140, '42000', `In aggregated query without GROUP BY, expression #${n + 1} of SELECT list contains nonaggregated column '${sumber[c.i].b}.${sumber[c.i].alias}.${c.k.nama}'; this is incompatible with sql_mode=only_full_group_by`); }
      kelompok = [{ b: baris[0] ?? [], g: baris }];
    } else kelompok = baris.map((b) => ({ b, g: null }));
    if (q.punya) kelompok = kelompok.filter(({ b, g }) => benar(hitung({ ...K, baris: b, grup: g ?? [b], alias: alias(b, g), klausa: 'having clause' }, q.punya)));
    if (urut) {
      const u = urut.map((y) => ({ x: unsur(y.x), turun: y.turun }));
      u.forEach((y) => kolomLuar(y.x).forEach((k) => cariKolom({ ...K, klausa: 'order clause' }, k)));
      const kunci = new Map(kelompok.map((k) => [k, u.map((y) => hitung({ ...K, baris: k.b, grup: k.g }, y.x))]));
      kelompok.sort((a, b) => { const p = kunci.get(a), r = kunci.get(b); for (let i = 0; i < u.length; i++) { const d = p[i] === r[i] ? 0 : p[i] === null ? -1 : r[i] === null ? 1 : beda(p[i], r[i]); if (d) return u[i].turun ? -d : d; } return 0; });
    }
    let mentah = kelompok.map(({ b, g }) => isi.map((it) => hitung({ ...K, baris: b, grup: g }, it.x)));
    if (q.unik) mentah = tanpaKembar(mentah);
    return { kolom: isi.map((it) => it.label), mentah, des: isi.map((it) => desimal(K, it.x)) };
  }
  const tanpaKembar = (m) => { const ada = new Set(); return m.filter((r) => { const k = JSON.stringify(r.map((v) => (typeof v === 'string' ? rata(v) : v))); return ada.has(k) ? false : ada.add(k); }); };
  function jalankanPilih(D, sesi, q) {
    const satu = q.bagian.length === 1;
    const h = satuPilihan(D, sesi, q.bagian[0], satu ? q.urut : null);
    for (let i = 1; i < q.bagian.length; i++) {
      const g = satuPilihan(D, sesi, q.bagian[i], null);
      if (g.kolom.length !== h.kolom.length) lempar(1222, '21000', 'The used SELECT statements have a different number of columns');
      h.mentah.push(...g.mentah);
      if (!q.semua[i - 1]) h.mentah = tanpaKembar(h.mentah);
    }
    if (!satu && q.urut) {
      const ke = q.urut.map((u) => ({ i: u.x.e === 'nilai' ? u.x.v - 1 : h.kolom.indexOf(u.x.n), turun: u.turun, n: u.x.n ?? u.x.v }));
      for (const u of ke) if (!(u.i in h.kolom)) lempar(1054, '42S22', `Unknown column '${u.n}' in 'order clause'`);
      h.mentah.sort((a, b) => { for (const u of ke) { const d = a[u.i] === null ? -1 : b[u.i] === null ? 1 : beda(a[u.i], b[u.i]); if (d) return u.turun ? -d : d; } return 0; });
    }
    if (q.batas) { const a = q.batas.lewat ? angka(q.batas.lewat.v) : 0; h.mentah = h.mentah.slice(a, a + angka(q.batas.n.v)); }
    return h;
  }

  // ---------- Mengubah data ----------
  function sesuaikan(k, v, no = 1) {
    if (v === null) { if (k.wajib) lempar(1048, '23000', `Column '${k.nama}' cannot be null`); return null; }
    const t = k.tipe;
    if (/int|bool/.test(t)) {
      if (!/^\s*[-+]?\d+(\.\d+)?\s*$/.test(String(v))) lempar(1366, 'HY000', `Incorrect integer value: '${v}' for column '${k.nama}' at row ${no}`);
      const n = Math.round(Number(v)), maks = /tinyint|bool/.test(t) ? 127 : /smallint/.test(t) ? 32767 : /bigint/.test(t) ? Number.MAX_SAFE_INTEGER : 2147483647;
      if (Math.abs(n) > maks) lempar(1264, '22003', `Out of range value for column '${k.nama}' at row ${no}`);
      return n;
    }
    if (/^(decimal|float|double)/.test(t)) {
      if (!/^\s*[-+]?\d+(\.\d+)?\s*$/.test(String(v))) lempar(1366, 'HY000', `Incorrect decimal value: '${v}' for column '${k.nama}' at row ${no}`);
      const m = t.match(/,(\d+)\)/); return m ? Number(Number(v).toFixed(+m[1])) : /^decimal/.test(t) ? Math.round(Number(v)) : Number(v);
    }
    let s = String(v);
    const m = t.match(/^(?:var)?char\((\d+)\)/);
    if (m && [...s].length > +m[1]) lempar(1406, '22001', `Data too long for column '${k.nama}' at row ${no}`);
    if (/^enum/.test(t)) { const p = [...t.matchAll(/'((?:[^']|'')*)'/g)].map((x) => x[1]); const c = p.find((x) => rata(x) === rata(s)); if (c === undefined) lempar(1265, '01000', `Data truncated for column '${k.nama}' at row ${no}`); return c; }
    if (/^date|^timestamp/.test(t)) {
      if (!/^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?/.test(s)) lempar(1292, '22007', `Incorrect ${t === 'date' ? 'date' : 'datetime'} value: '${s}' for column '${k.nama}' at row ${no}`);
      s = t === 'date' ? s.slice(0, 10) : (s.replace('T', ' ') + (s.length === 10 ? ' 00:00:00' : '')).slice(0, 19);
    }
    return s;
  }
  function jaga(D, sesi, x, r, lain) {
    const { T, t, b } = x;
    for (const k of T.kolom) if ((k.kunci || k.unik) && r[k.nama] !== null && lain.some((l) => l[k.nama] !== null && beda(l[k.nama], r[k.nama]) === 0)) lempar(1062, '23000', `Duplicate entry '${r[k.nama]}' for key '${t}.${k.kunci ? 'PRIMARY' : k.nama}'`);
    (T.cek ?? []).forEach((c, i) => { if (benar(hitung({ D, sesi, sumber: [{ alias: t, T }], baris: [r] }, c)) === false) lempar(3819, 'HY000', `Check constraint '${t}_chk_${i + 1}' is violated.`); });
    for (const f of T.asing ?? []) if (r[f.k] !== null && !D.basis[b][f.t]?.baris.some((p) => beda(p[f.r], r[f.k]) === 0)) lempar(1452, '23000', `Cannot add or update a child row: a foreign key constraint fails (\`${b}\`.\`${t}\`, CONSTRAINT \`${f.n}\` FOREIGN KEY (\`${f.k}\`) REFERENCES \`${f.t}\` (\`${f.r}\`)${f.hapus ? ' ON DELETE CASCADE' : ''})`);
  }
  function hapusBaris(D, b, t, kena) {
    for (const [nt, T2] of Object.entries(D.basis[b])) for (const f of (T2.asing ?? []).filter((y) => y.t === t)) {
      const anak = T2.baris.filter((r) => kena.some((p) => r[f.k] !== null && beda(p[f.r], r[f.k]) === 0));
      if (!anak.length) continue;
      if (!f.hapus) lempar(1451, '23000', `Cannot delete or update a parent row: a foreign key constraint fails (\`${b}\`.\`${nt}\`, CONSTRAINT \`${f.n}\` FOREIGN KEY (\`${f.k}\`) REFERENCES \`${f.t}\` (\`${f.r}\`))`);
      hapusBaris(D, b, nt, anak);
    }
    D.basis[b][t].baris = D.basis[b][t].baris.filter((r) => !kena.includes(r));
  }

  // ---------- Kolom tabel ----------
  function bacaTipe(P) {
    const t = P.t; if (t?.j !== 'nama') P.galat();
    const n = { INTEGER: 'int', BOOLEAN: 'tinyint(1)', BOOL: 'tinyint(1)' }[t.u] ?? t.u.toLowerCase();
    if (!/^(int|bigint|smallint|tinyint(\(1\))?|varchar|char|text|longtext|date|datetime|timestamp|decimal|float|double|enum|json)$/.test(n)) P.galat();
    P.p++;
    if (!P.ambilOp('(')) { if (n === 'varchar') P.galat(); return n === 'decimal' ? 'decimal(10,0)' : n; }
    const isi = P.daftar(() => { const x = P.t; if (x?.j !== 'angka' && x?.j !== 'teks') P.galat(); P.p++; return x.j === 'teks' ? `'${x.v}'` : x.v; });
    P.harusOp(')');
    return /int$/.test(n) ? n : `${n}(${isi.join(',')}${n === 'decimal' && isi.length === 1 ? ',0' : ''})`;
  }
  function bacaKolom(P) {
    const k = { nama: P.nama(), tipe: bacaTipe(P) }; const cek = []; let asing = null;
    for (;;) {
      if (P.ambil('NOT')) { P.harus('NULL'); k.wajib = true; } else if (P.ambil('NULL')) k.wajib = false;
      else if (P.ambil('AUTO_INCREMENT')) k.otomatis = true;
      else if (P.ambil('UNSIGNED')) k.tipe += ' unsigned';
      else if (P.ambil('PRIMARY')) { P.harus('KEY'); k.kunci = k.wajib = true; } else if (P.ambil('UNIQUE')) { P.ambil('KEY'); k.unik = true; } else if (P.ambil('DEFAULT')) { const x = P.satuan(); k.bawaan = x; } else if (P.ambil('CHECK')) { P.harusOp('('); cek.push(P.ekspresi()); P.harusOp(')'); } else if (P.ambil('ON')) { P.harus('UPDATE'); P.satuan(); k.segar = true; } else if (P.kata('REFERENCES')) asing = bacaAcuan(P); else break;
    }
    return { k, cek, asing };
  }
  function bacaAcuan(P) { P.harus('REFERENCES'); const t = P.nama(); P.harusOp('('); const r = P.nama(); P.harusOp(')'); let hapus = false; while (P.ambil('ON')) { const a = P.ambil('DELETE', 'UPDATE'); if (!a) P.galat(); if (P.ambil('CASCADE')) hapus ||= a === 'DELETE'; else if (!P.ambil('RESTRICT')) { P.harus('NO', 'ACTION'); } } return { t, r, hapus }; }

  // ---------- Perintah ----------
  const ok = (teks, lain = {}) => ({ ok: teks, kena: 0, ...lain });
  const baris = (n) => `Query OK, ${n} row${n === 1 ? '' : 's'} affected`;
  const pengguna = (P) => { const n = P.t?.j === 'teks' ? P.teks() : P.nama(); if (P.ambilOp('@')) { if (P.t?.j === 'teks') P.teks(); else P.nama(); } return n; };

  function satu(D, sesi, q, isian) {
    const P = new Pembaca(q, isian);
    if (!P.t) return ok('');
    const B = () => sesi.basis ?? lempar(1046, '3D000', 'No database selected');
    const tata = (b, h, t) => { if (!lihatBasis(D, sesi, b)) tolakBasis(sesi, b); if (!bisa(D, sesi, b, h)) lempar(1142, '42000', `${h} command denied to user '${sesi.pengguna}'@'localhost' for table '${t}'`); };
    const kata = P.t.j === 'nama' ? P.t.u : '';

    if (kata === 'EXPLAIN') {
      P.p++; const s = P.pilih(); P.selesai();
      const n = s.bagian[0].dari[0]; const { T } = ambilTabel(D, sesi, n, 'SELECT'); jalankanPilih(D, sesi, s);
      let pakai = null, jenis = 'ALL';
      const telusur = (x) => { if (!x) return; if (x.e === 'dan') { telusur(x.a); telusur(x.b); } if (x.e === 'banding' && x.a.e === 'kolom' && x.b.e === 'nilai') { const k = T.kolom.find((c) => c.nama === x.a.n); const ix = k?.kunci ? 'PRIMARY' : k?.unik ? k.nama : Object.entries(T.indeks ?? {}).find(([, c]) => c[0] === k?.nama)?.[0]; if (ix && x.o === '=') { pakai = ix; jenis = k.kunci || k.unik ? 'const' : 'ref'; } else if (ix && !pakai) { pakai = ix; jenis = 'range'; } } };
      telusur(s.bagian[0].syarat);
      const perkiraan = jenis === 'const' ? 1 : jenis === 'ALL' ? T.baris.length : Math.max(1, jalankanPilih(D, sesi, s).mentah.length);
      return { kolom: ['id', 'select_type', 'table', 'type', 'key', 'rows', 'Extra'], baris: [[1, 'SIMPLE', n.alias, jenis, pakai, perkiraan, s.bagian[0].syarat && jenis === 'ALL' ? 'Using where' : null]] };
    }
    if (kata === 'SELECT' || P.op('(')) {
      const s = P.pilih(); P.selesai();
      const h = jalankanPilih(D, sesi, s);
      return { kolom: h.kolom, des: h.des, baris: h.mentah.map((r) => r.map((v, i) => (v !== null && h.des[i] !== undefined ? angka(v).toFixed(h.des[i]) : v))) };
    }
    if (kata === 'SHOW') {
      P.p++;
      if (P.ambil('DATABASES', 'SCHEMAS')) { P.selesai(); return { kolom: ['Database'], baris: [...Object.keys(D.basis).filter((b) => lihatBasis(D, sesi, b)), ...(akar(sesi) ? SISTEM : ['information_schema', 'performance_schema'])].sort().map((n) => [n]) }; }
      if (P.ambil('TABLES')) { P.selesai(); return { kolom: [`Tables_in_${B()}`], baris: Object.keys(D.basis[B()] ?? {}).sort().map((n) => [n]) }; }
      if (P.ambil('INDEX', 'INDEXES', 'KEYS')) { if (!P.ambil('FROM', 'IN')) P.galat(); const n = P.namaTabel(); P.selesai(); const { T } = ambilTabel(D, sesi, n, 'SELECT'); return { kolom: ['Table', 'Non_unique', 'Key_name', 'Column_name'], baris: [...T.kolom.filter((k) => k.kunci).map((k) => [n.t, 0, 'PRIMARY', k.nama]), ...T.kolom.filter((k) => k.unik).map((k) => [n.t, 0, k.nama, k.nama]), ...Object.entries(T.indeks ?? {}).flatMap(([i, c]) => c.map((x) => [n.t, 1, i, x]))] }; }
      if (P.ambil('COLUMNS')) { if (!P.ambil('FROM', 'IN')) P.galat(); return jelaskan(D, sesi, P); }
      if (P.ambil('CREATE')) { P.harus('TABLE'); const n = P.namaTabel(); P.selesai(); const { T } = ambilTabel(D, sesi, n, 'SELECT'); return { kolom: ['Table', 'Create Table'], baris: [[n.t, rumusTabel(n.t, T)]] }; }
      if (P.ambil('GRANTS')) {
        let n = sesi.pengguna; if (P.ambil('FOR')) n = pengguna(P); P.selesai();
        if (n === 'root') return { kolom: ['Grants for root@localhost'], baris: [['GRANT ALL PRIVILEGES ON *.* TO `root`@`localhost` WITH GRANT OPTION']] };
        const u = D.pengguna[n] ?? lempar(1141, '42000', `There is no such grant defined for user '${n}' on host 'localhost'`);
        return { kolom: [`Grants for ${n}@localhost`], baris: [[`GRANT USAGE ON *.* TO \`${n}\`@\`localhost\``], ...Object.entries(u.hak).filter(([, h]) => h.length).map(([b, h]) => [`GRANT ${h.includes('ALL') ? 'ALL PRIVILEGES' : HAK.filter((x) => h.includes(x)).join(', ')} ON ${b === '*' ? '*' : `\`${b}\``}.* TO \`${n}\`@\`localhost\``])] };
      }
      P.galat();
    }
    if (kata === 'DESCRIBE' || kata === 'DESC') { P.p++; return jelaskan(D, sesi, P); }
    if (kata === 'USE') { P.p++; const b = P.nama(); P.selesai(); if (!lihatBasis(D, sesi, b)) tolakBasis(sesi, b); if (!Object.hasOwn(D.basis, b)) lempar(1049, '42000', `Unknown database '${b}'`); sesi.basis = b; return ok('Database changed'); }
    if (kata === 'BEGIN' || kata === 'START') { P.p++; if (kata === 'START') P.harus('TRANSACTION'); P.selesai(); sesi.tx = JSON.stringify(D.basis); return ok(baris(0)); }
    if (kata === 'COMMIT') { P.p++; P.selesai(); sesi.tx = null; return ok(baris(0)); }
    if (kata === 'ROLLBACK') { P.p++; P.selesai(); if (sesi.tx) D.basis = JSON.parse(sesi.tx); sesi.tx = null; return ok(baris(0)); }
    if (kata === 'SET') { return ok(baris(0)); }
    if (kata === 'FLUSH') { P.p++; P.harus('PRIVILEGES'); P.selesai(); return ok(baris(0)); }

    if (kata === 'INSERT') {
      P.p++; P.ambil('IGNORE'); P.harus('INTO'); const n = P.namaTabel();
      let nama = null;
      if (P.ambilOp('(')) { nama = P.daftar(() => P.nama()); P.harusOp(')'); }
      if (!P.ambil('VALUES', 'VALUE')) P.galat();
      const grup = P.daftar(() => { P.harusOp('('); const g = P.op(')') ? [] : P.daftar(() => (P.ambil('DEFAULT') ? null : P.ekspresi())); P.harusOp(')'); return g; });
      P.selesai();
      const x = ambilTabel(D, sesi, n, 'INSERT'), T = x.T;
      nama ??= T.kolom.map((k) => k.nama);
      const kol = nama.map((m) => T.kolom.find((k) => k.nama.toLowerCase() === m.toLowerCase()) ?? lempar(1054, '42S22', `Unknown column '${m}' in 'field list'`));
      const masuk = []; let lanjut = T.lanjut, pertama = null;
      grup.forEach((g, no) => {
        if (g.length !== kol.length) lempar(1136, '21S01', `Column count doesn't match value count at row ${no + 1}`);
        const r = {};
        for (const k of T.kolom) {
          const i = kol.indexOf(k);
          let v = i >= 0 && g[i] ? hitung({ D, sesi, sumber: [{ alias: x.t, T }], baris: [r] }, g[i]) : undefined;
          if (k.otomatis && (v === undefined || v === null || v === 0)) { v = lanjut; pertama ??= v; } else if (v === undefined) { if (k.bawaan) v = hitung({ D, sesi, sumber: [] }, k.bawaan); else if (k.wajib) lempar(1364, 'HY000', `Field '${k.nama}' doesn't have a default value`); else v = null; }
          r[k.nama] = sesuaikan(k, v, no + 1);
          if (k.otomatis) lanjut = Math.max(lanjut, r[k.nama] + 1);
        }
        jaga(D, sesi, x, r, [...T.baris, ...masuk]);
        masuk.push(r);
      });
      T.baris.push(...masuk); T.lanjut = lanjut;
      return ok(baris(masuk.length), { kena: masuk.length, idMasuk: pertama ?? 0, ...(masuk.length > 1 ? { info: `Records: ${masuk.length}  Duplicates: 0  Warnings: 0` } : {}) });
    }
    if (kata === 'UPDATE') {
      P.p++; const n = P.namaTabel(); P.harus('SET');
      const ubah = P.daftar(() => { const a = P.nama(); const k = P.ambilOp('.') ? P.nama() : a; P.harusOp('='); return [k, P.ekspresi()]; });
      const syarat = P.ambil('WHERE') ? P.ekspresi() : null; P.selesai();
      const x = ambilTabel(D, sesi, n, 'UPDATE'), T = x.T, K = { D, sesi, sumber: [{ alias: x.t, T }] };
      const kol = ubah.map(([m, e]) => [T.kolom.find((k) => k.nama.toLowerCase() === m.toLowerCase()) ?? lempar(1054, '42S22', `Unknown column '${m}' in 'field list'`), e]);
      if (syarat) kolomLuar(syarat).forEach((k) => cariKolom({ ...K, klausa: 'where clause' }, k));
      const kena = T.baris.filter((r) => !syarat || benar(hitung({ ...K, baris: [r] }, syarat)));
      let berubah = 0;
      const baruSemua = kena.map((r, no) => { const b = { ...r }; for (const [k, e] of kol) b[k.nama] = sesuaikan(k, hitung({ ...K, baris: [b] }, e), no + 1); return b; });
      const sisa = T.baris.filter((r) => !kena.includes(r));
      baruSemua.forEach((b, i) => jaga(D, sesi, x, b, [...sisa, ...baruSemua.slice(0, i)]));
      kena.forEach((r, i) => { if (JSON.stringify(r) !== JSON.stringify(baruSemua[i])) { Object.assign(r, baruSemua[i]); berubah++; } });
      return ok(baris(berubah), { kena: berubah, cocok: kena.length, info: `Rows matched: ${kena.length}  Changed: ${berubah}  Warnings: 0` });
    }
    if (kata === 'DELETE') {
      P.p++; P.harus('FROM'); const n = P.namaTabel(); const syarat = P.ambil('WHERE') ? P.ekspresi() : null; P.selesai();
      const x = ambilTabel(D, sesi, n, 'DELETE'), K = { D, sesi, sumber: [{ alias: x.t, T: x.T }] };
      if (syarat) kolomLuar(syarat).forEach((k) => cariKolom({ ...K, klausa: 'where clause' }, k));
      const kena = x.T.baris.filter((r) => !syarat || benar(hitung({ ...K, baris: [r] }, syarat)));
      hapusBaris(D, x.b, x.t, kena);
      return ok(baris(kena.length), { kena: kena.length });
    }
    if (kata === 'TRUNCATE') { P.p++; P.ambil('TABLE'); const n = P.namaTabel(); P.selesai(); const x = ambilTabel(D, sesi, n, 'DROP'); x.T.baris = []; x.T.lanjut = 1; return ok(baris(0)); }

    if (kata === 'CREATE') {
      P.p++;
      const kalau = () => { if (P.ambil('IF')) { P.harus('NOT', 'EXISTS'); return true; } return false; };
      if (P.ambil('DATABASE', 'SCHEMA')) {
        const k = kalau(), b = P.nama();
        while (P.t && !P.op(';')) P.p++;
        if (!bisa(D, sesi, b, 'CREATE')) tolakBasis(sesi, b);
        if (Object.hasOwn(D.basis, b)) return k ? ok('Query OK, 1 row affected, 1 warning') : lempar(1007, 'HY000', `Can't create database '${b}'; database exists`);
        D.basis[b] = {}; return ok(baris(1), { kena: 1 });
      }
      if (P.ambil('USER')) {
        const k = kalau(), n = pengguna(P); P.harus('IDENTIFIED', 'BY'); const s = P.teks(); P.selesai();
        if (!akar(sesi)) lempar(1227, '42000', 'Access denied; you need (at least one of) the CREATE USER privilege(s) for this operation');
        if (D.pengguna[n] || n === 'root') return k ? ok('Query OK, 0 rows affected, 1 warning') : lempar(1396, 'HY000', `Operation CREATE USER failed for '${n}'@'localhost'`);
        D.pengguna[n] = { sandi: s, hak: {} }; return ok(baris(0));
      }
      const unik = !!P.ambil('UNIQUE');
      if (P.ambil('INDEX')) {
        const i = P.nama(); P.harus('ON'); const n = P.namaTabel(); P.harusOp('('); const k = P.daftar(() => P.nama()); P.harusOp(')'); P.selesai();
        const x = ambilTabel(D, sesi, n, 'INDEX');
        for (const c of k) if (!x.T.kolom.some((y) => y.nama === c)) lempar(1072, '42000', `Key column '${c}' doesn't exist in table`);
        if (x.T.indeks?.[i]) lempar(1061, '42000', `Duplicate key name '${i}'`);
        if (unik && k.length === 1) x.T.kolom.find((y) => y.nama === k[0]).unik = true; else (x.T.indeks ??= {})[i] = k;
        return ok(baris(0), { info: 'Records: 0  Duplicates: 0  Warnings: 0' });
      }
      P.harus('TABLE');
      const k = kalau(), n = P.namaTabel(), b = n.b ?? B(); tata(b, 'CREATE', n.t);
      P.harusOp('(');
      const T = { kolom: [], baris: [], lanjut: 1, cek: [], asing: [], indeks: {} };
      const asing = (kol, a) => T.asing.push({ k: kol, ...a, n: `${n.t}_ibfk_${T.asing.length + 1}` });
      P.daftar(() => {
        if (P.ambil('PRIMARY')) { P.harus('KEY'); P.harusOp('('); const c = P.nama(); P.harusOp(')'); T.utama = c; return; }
        if (P.ambil('CONSTRAINT')) P.nama();
        if (P.ambil('FOREIGN')) { P.harus('KEY'); P.harusOp('('); const c = P.nama(); P.harusOp(')'); asing(c, bacaAcuan(P)); return; }
        if (P.ambil('CHECK')) { P.harusOp('('); T.cek.push(P.ekspresi()); P.harusOp(')'); return; }
        if (P.ambil('UNIQUE')) { P.ambil('KEY'); P.harusOp('('); const c = P.nama(); P.harusOp(')'); (T.nantiUnik ??= []).push(c); return; }
        if (P.ambil('INDEX', 'KEY')) { const i = P.nama(); P.harusOp('('); T.indeks[i] = P.daftar(() => P.nama()); P.harusOp(')'); return; }
        const h = bacaKolom(P); T.kolom.push(h.k); T.cek.push(...h.cek); // REFERENCES di samping kolom diabaikan MySQL, sama seperti aslinya
      });
      P.harusOp(')'); while (P.t && !P.op(';')) P.p++; P.selesai();
      if (Object.hasOwn(D.basis[b] ?? lempar(1049, '42000', `Unknown database '${b}'`), n.t)) return k ? ok('Query OK, 0 rows affected, 1 warning') : lempar(1050, '42S01', `Table '${n.t}' already exists`);
      for (const c of T.kolom) { if (c.nama === T.utama) c.kunci = c.wajib = true; if (T.nantiUnik?.includes(c.nama)) c.unik = true; if (T.kolom.filter((y) => y.nama.toLowerCase() === c.nama.toLowerCase()).length > 1) lempar(1060, '42S21', `Duplicate column name '${c.nama}'`); }
      delete T.utama; delete T.nantiUnik;
      if (T.kolom.some((c) => c.otomatis && !c.kunci && !c.unik)) lempar(1075, '42000', 'Incorrect table definition; there can be only one auto column and it must be defined as a key');
      for (const f of T.asing) { const I = D.basis[b][f.t] ?? lempar(1824, 'HY000', `Failed to open the referenced table '${f.t}'`); if (!I.kolom.some((c) => c.nama === f.r && (c.kunci || c.unik))) lempar(1822, 'HY000', `Failed to add the foreign key constraint. Missing index for constraint '${f.n}' in the referenced table '${f.t}'`); }
      D.basis[b][n.t] = T; return ok(baris(0));
    }
    if (kata === 'ALTER') {
      P.p++;
      if (P.ambil('USER')) { const n = pengguna(P); P.harus('IDENTIFIED', 'BY'); const s = P.teks(); P.selesai(); if (!akar(sesi) && n !== sesi.pengguna) lempar(1227, '42000', 'Access denied; you need (at least one of) the CREATE USER privilege(s) for this operation'); if (!D.pengguna[n]) lempar(1396, 'HY000', `Operation ALTER USER failed for '${n}'@'localhost'`); D.pengguna[n].sandi = s; return ok(baris(0)); }
      P.harus('TABLE'); const n = P.namaTabel(), x = ambilTabel(D, sesi, n, 'ALTER'), T = x.T, kerja = [];
      P.daftar(() => {
        if (P.ambil('ADD')) {
          if (P.ambil('CONSTRAINT')) P.nama();
          if (P.ambil('FOREIGN')) { P.harus('KEY'); P.harusOp('('); const k = P.nama(); P.harusOp(')'); const a = bacaAcuan(P); kerja.push(() => { const f = { k, ...a, n: `${n.t}_ibfk_${(T.asing?.length ?? 0) + 1}` }; if (!T.kolom.some((c) => c.nama === k)) lempar(1072, '42000', `Key column '${k}' doesn't exist in table`); if (!D.basis[x.b][a.t]) lempar(1824, 'HY000', `Failed to open the referenced table '${a.t}'`); for (const r of T.baris) jaga(D, sesi, { ...x, T: { ...T, kolom: [], cek: [], asing: [f] } }, r, []); (T.asing ??= []).push(f); }); return; }
          if (P.ambil('INDEX', 'KEY')) { const i = P.nama(); P.harusOp('('); const k = P.daftar(() => P.nama()); P.harusOp(')'); kerja.push(() => { (T.indeks ??= {})[i] = k; }); return; }
          P.ambil('COLUMN'); const h = bacaKolom(P); if (P.ambil('AFTER')) P.nama();
          kerja.push(() => { if (T.kolom.some((c) => c.nama === h.k.nama)) lempar(1060, '42S21', `Duplicate column name '${h.k.nama}'`); T.kolom.push(h.k); (T.cek ??= []).push(...h.cek); for (const r of T.baris) r[h.k.nama] = h.k.bawaan ? sesuaikan(h.k, hitung({ D, sesi, sumber: [] }, h.k.bawaan)) : h.k.wajib ? (/int|decimal|float/.test(h.k.tipe) ? 0 : '') : null; });
        } else if (P.ambil('DROP')) { P.ambil('COLUMN'); const k = P.nama(); kerja.push(() => { if (!T.kolom.some((c) => c.nama === k)) lempar(1091, '42000', `Can't DROP '${k}'; check that column/key exists`); T.kolom = T.kolom.filter((c) => c.nama !== k); for (const r of T.baris) delete r[k]; }); } else if (P.ambil('MODIFY')) { P.ambil('COLUMN'); const h = bacaKolom(P); kerja.push(() => { const i = T.kolom.findIndex((c) => c.nama === h.k.nama); if (i < 0) lempar(1054, '42S22', `Unknown column '${h.k.nama}' in '${n.t}'`); T.kolom[i] = { ...h.k, kunci: T.kolom[i].kunci }; }); } else P.galat();
      });
      P.selesai(); kerja.forEach((f) => f());
      return ok(baris(0), { info: 'Records: 0  Duplicates: 0  Warnings: 0' });
    }
    if (kata === 'DROP') {
      P.p++; const jenis = P.ambil('DATABASE', 'TABLE', 'USER', 'INDEX'); if (!jenis) P.galat();
      const k = P.ambil('IF') ? (P.harus('EXISTS'), true) : false;
      if (jenis === 'USER') { const n = pengguna(P); P.selesai(); if (!akar(sesi)) lempar(1227, '42000', 'Access denied; you need (at least one of) the CREATE USER privilege(s) for this operation'); if (!D.pengguna[n]) return k ? ok('Query OK, 0 rows affected, 1 warning') : lempar(1396, 'HY000', `Operation DROP USER failed for '${n}'@'localhost'`); delete D.pengguna[n]; return ok(baris(0)); }
      if (jenis === 'INDEX') { const i = P.nama(); P.harus('ON'); const x = ambilTabel(D, sesi, P.namaTabel(), 'INDEX'); P.selesai(); if (!x.T.indeks?.[i]) lempar(1091, '42000', `Can't DROP '${i}'; check that column/key exists`); delete x.T.indeks[i]; return ok(baris(0), { info: 'Records: 0  Duplicates: 0  Warnings: 0' }); }
      if (jenis === 'DATABASE') { const b = P.nama(); P.selesai(); if (!bisa(D, sesi, b, 'DROP')) tolakBasis(sesi, b); if (!Object.hasOwn(D.basis, b)) return k ? ok('Query OK, 0 rows affected, 1 warning') : lempar(1008, 'HY000', `Can't drop database '${b}'; database doesn't exist`); const n = Object.keys(D.basis[b]).length; delete D.basis[b]; if (sesi.basis === b) sesi.basis = null; return ok(baris(n), { kena: n }); }
      const n = P.namaTabel(); P.selesai(); const b = n.b ?? B(); tata(b, 'DROP', n.t);
      if (!Object.hasOwn(D.basis[b], n.t)) return k ? ok('Query OK, 0 rows affected, 1 warning') : lempar(1051, '42S02', `Unknown table '${b}.${n.t}'`);
      for (const [nt, T2] of Object.entries(D.basis[b])) { const f = nt !== n.t && (T2.asing ?? []).find((y) => y.t === n.t); if (f) lempar(3730, 'HY000', `Cannot drop table '${n.t}' referenced by a foreign key constraint '${f.n}' on table '${nt}'.`); }
      delete D.basis[b][n.t]; return ok(baris(0));
    }
    if (kata === 'GRANT' || kata === 'REVOKE') {
      P.p++;
      const h = P.daftar(() => { if (P.ambil('ALL')) { P.ambil('PRIVILEGES'); return 'ALL'; } const t = P.t; if (t?.j !== 'nama' || !HAK.includes(t.u)) P.galat(); P.p++; return t.u; });
      P.harus('ON'); const b = P.ambilOp('*') ? '*' : P.nama(); P.harusOp('.'); P.harusOp('*'); P.harus(kata === 'GRANT' ? 'TO' : 'FROM'); const n = pengguna(P); P.selesai();
      if (!akar(sesi)) tolakBasis(sesi, b);
      const u = D.pengguna[n] ?? lempar(1410, '42000', 'You are not allowed to create a user with GRANT');
      if (kata === 'GRANT') u.hak[b] = [...new Set([...(u.hak[b] ?? []), ...h])];
      else if (!u.hak[b]) lempar(1141, '42000', `There is no such grant defined for user '${n}' on host 'localhost'`);
      else { u.hak[b] = h.includes('ALL') ? [] : (u.hak[b].includes('ALL') ? HAK : u.hak[b]).filter((y) => !h.includes(y)); if (!u.hak[b].length) delete u.hak[b]; }
      return ok(baris(0));
    }
    return P.galat();
  }
  function jelaskan(D, sesi, P) {
    const n = P.namaTabel(); P.selesai(); const { T } = ambilTabel(D, sesi, n, 'SELECT');
    const bawaan = (k) => (!k.bawaan ? null : k.bawaan.e === 'fungsi' ? 'CURRENT_TIMESTAMP' : k.bawaan.v === null ? null : String(k.bawaan.v));
    return { kolom: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], baris: T.kolom.map((k) => [k.nama, k.tipe, k.wajib ? 'NO' : 'YES', k.kunci ? 'PRI' : k.unik ? 'UNI' : (T.asing ?? []).some((f) => f.k === k.nama) || Object.values(T.indeks ?? {}).some((c) => c[0] === k.nama) ? 'MUL' : '', bawaan(k), k.otomatis ? 'auto_increment' : k.bawaan?.e === 'fungsi' ? 'DEFAULT_GENERATED' : '']) };
  }
  const rumusTabel = (n, T) => `CREATE TABLE \`${n}\` (\n${[...T.kolom.map((k) => `  \`${k.nama}\` ${k.tipe}${k.wajib ? ' NOT NULL' : ''}${k.otomatis ? ' AUTO_INCREMENT' : k.bawaan ? ` DEFAULT ${k.bawaan.e === 'fungsi' ? 'CURRENT_TIMESTAMP' : k.bawaan.v === null ? 'NULL' : `'${k.bawaan.v}'`}` : k.wajib ? '' : ' DEFAULT NULL'}`), ...T.kolom.filter((k) => k.kunci).map((k) => `  PRIMARY KEY (\`${k.nama}\`)`), ...T.kolom.filter((k) => k.unik).map((k) => `  UNIQUE KEY \`${k.nama}\` (\`${k.nama}\`)`), ...Object.entries(T.indeks ?? {}).map(([i, c]) => `  KEY \`${i}\` (${c.map((x) => `\`${x}\``).join(',')})`), ...(T.asing ?? []).map((f) => `  CONSTRAINT \`${f.n}\` FOREIGN KEY (\`${f.k}\`) REFERENCES \`${f.t}\` (\`${f.r}\`)${f.hapus ? ' ON DELETE CASCADE' : ''}`)].join(',\n')}\n) ENGINE=InnoDB`;

  function jalankan(D, sesi, q, isian) {
    try { return satu(D, sesi, q.trim().replace(/;\s*$/, ''), isian); } catch (e) {
      if (!(e instanceof Salah)) throw e;
      return { galat: `ERROR ${e.no} (${e.status}): ${e.message}`, no: e.no, status: e.status, teks: e.message };
    }
  }

  // Memecah beberapa perintah di titik koma, tanpa tertipu titik koma di dalam kutip atau komentar.
  function pecah(teks) {
    const hasil = []; let awal = 0, kutip = '';
    for (let i = 0; i < teks.length; i++) {
      const c = teks[i];
      if (kutip) { if (c === '\\' && kutip !== '`') i++; else if (c === kutip) kutip = ''; } else if (c === "'" || c === '"' || c === '`') kutip = c;
      else if (c === '#' || (c === '-' && teks[i + 1] === '-' && /\s|$/.test(teks[i + 2] ?? ''))) { while (i < teks.length && teks[i] !== '\n') i++; } else if (c === ';') { hasil.push(teks.slice(awal, i)); awal = i + 1; }
    }
    return { perintah: hasil, sisa: teks.slice(awal) };
  }
  function tabelTeks(h) {
    if (!h.baris.length) return ['Empty set (0.00 sec)'];
    const s = (v) => (v === null ? 'NULL' : String(v));
    const kanan = h.kolom.map((_, i) => h.des?.[i] !== undefined || h.baris.every((b) => typeof b[i] === 'number' || b[i] === null) && h.baris.some((b) => typeof b[i] === 'number'));
    const lebar = h.kolom.map((k, i) => Math.max(k.length, ...h.baris.flatMap((b) => s(b[i]).split('\n').map((x) => x.length))));
    const garis = '+' + lebar.map((l) => '-'.repeat(l + 2)).join('+') + '+';
    const br = (b, judul) => '|' + b.map((v, i) => ' ' + (kanan[i] && !judul ? s(v).padStart(lebar[i]) : s(v).padEnd(lebar[i])) + ' ').join('|') + '|';
    return [garis, br(h.kolom, true), garis, ...h.baris.flatMap((b) => br(b).split('\n')), garis, `${h.baris.length} row${h.baris.length > 1 ? 's' : ''} in set (0.00 sec)`];
  }
  const KODE = { 1044: 'ER_DBACCESS_DENIED_ERROR', 1045: 'ER_ACCESS_DENIED_ERROR', 1046: 'ER_NO_DB_ERROR', 1048: 'ER_BAD_NULL_ERROR', 1049: 'ER_BAD_DB_ERROR', 1054: 'ER_BAD_FIELD_ERROR', 1062: 'ER_DUP_ENTRY', 1064: 'ER_PARSE_ERROR', 1136: 'ER_WRONG_VALUE_COUNT_ON_ROW', 1142: 'ER_TABLEACCESS_DENIED_ERROR', 1146: 'ER_NO_SUCH_TABLE', 1210: 'ER_WRONG_ARGUMENTS', 1222: 'ER_WRONG_NUMBER_OF_COLUMNS_IN_SELECT', 1264: 'ER_WARN_DATA_OUT_OF_RANGE', 1364: 'ER_NO_DEFAULT_FOR_FIELD', 1366: 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 1406: 'ER_DATA_TOO_LONG', 1451: 'ER_ROW_IS_REFERENCED_2', 1452: 'ER_NO_REFERENCED_ROW_2', 3819: 'ER_CHECK_CONSTRAINT_VIOLATED' };
  const baru = () => ({ pengguna: {}, basis: {} });
  return { jalankan, pecah, tabelTeks, KODE, VERSI, baru };
})();
