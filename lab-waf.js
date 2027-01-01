// WAF tiruan: ModSecurity dan OWASP Core Rule Set versi ringkas.
// Pengaturannya dibaca dari file konfigurasi di dalam lab. Keputusan tiap aturan sudah dicocokkan
// dengan ModSecurity 3.0.12 dan CRS 3.3.5 sungguhan untuk contoh serangan yang dipakai di tugas.
const Waf = (() => {
  const CRS = '/usr/share/modsecurity-crs/rules/';
  const KONF = `# Pengaturan ModSecurity untuk Nginx

# DetectionOnly : hanya mencatat, tidak memblokir
# On            : mencatat dan memblokir
# Off           : mati
SecRuleEngine DetectionOnly

# Periksa juga isi permintaan, bukan hanya alamatnya
SecRequestBodyAccess On
SecRequestBodyLimit 13107200

# Baca isi yang berbentuk JSON
SecRule REQUEST_HEADERS:Content-Type "^application/json" \\
     "id:'200001',phase:1,t:none,t:lowercase,pass,nolog,ctl:requestBodyProcessor=JSON"

# Catatan kejadian
SecAuditEngine RelevantOnly
SecAuditLog /var/log/nginx/modsec_audit.log
`;
  const SETUP = `# Pengaturan OWASP Core Rule Set

# Cara memutuskan: kumpulkan skor dulu, blokir bila skornya cukup tinggi
SecDefaultAction "phase:1,log,auditlog,pass"
SecDefaultAction "phase:2,log,auditlog,pass"

# Metode HTTP yang boleh dipakai.
# Bawaannya: GET HEAD POST OPTIONS
# Hapus tanda pagar di bawah untuk mengubahnya.
#SecAction \\
# "id:900200,\\
#  phase:1,\\
#  nolog,\\
#  pass,\\
#  t:none,\\
#  setvar:'tx.allowed_methods=GET HEAD POST OPTIONS'"

SecAction \\
 "id:900990,\\
  phase:1,\\
  nolog,\\
  pass,\\
  t:none,\\
  setvar:tx.crs_setup_version=335"
`;
  const FILE = { 911: 'REQUEST-911-METHOD-ENFORCEMENT', 913: 'REQUEST-913-SCANNER-DETECTION', 920: 'REQUEST-920-PROTOCOL-ENFORCEMENT', 930: 'REQUEST-930-APPLICATION-ATTACK-LFI', 932: 'REQUEST-932-APPLICATION-ATTACK-RCE', 941: 'REQUEST-941-APPLICATION-ATTACK-XSS', 942: 'REQUEST-942-APPLICATION-ATTACK-SQLI', 949: 'REQUEST-949-BLOCKING-EVALUATION' };
  const PESAN = {
    911100: 'Method is not allowed by policy', 913100: 'Found User-Agent associated with security scanner', 920440: 'URL file extension is restricted by policy',
    930100: 'Path Traversal Attack (/../)', 930110: 'Path Traversal Attack (/../)', 930120: 'OS File Access Attempt', 930130: 'Restricted File Access Attempt', 932160: 'Remote Command Execution: Unix Shell Code Found',
    941100: 'XSS Attack Detected via libinjection', 941110: 'XSS Filter - Category 1: Script Tag Vector', 941120: 'XSS Filter - Category 2: Event Handler Vector', 941160: 'NoScript XSS InjectionChecker: HTML Injection', 941170: 'NoScript XSS InjectionChecker: Attribute Injection', 941180: 'Node-Validator Blacklist Keywords',
    942100: 'SQL Injection Attack Detected via libinjection', 942160: 'Detects blind sqli tests using sleep() or benchmark()', 942190: 'Detects MSSQL code execution and information gathering attempts', 942270: 'Looking for basic sql injection. Common attack string for mysql, oracle and others',
  };

  function pasang(M, tulis, apa) {
    if (apa === 'modul') {
      tulis(M, '/etc/nginx/modsecurity.conf', KONF);
      tulis(M, '/etc/nginx/modsecurity_includes.conf', 'include modsecurity.conf\n#include /usr/share/modsecurity-crs/owasp-crs.load\n');
      tulis(M, '/var/log/nginx/modsec_audit.log', '');
    } else {
      tulis(M, '/etc/modsecurity/crs/crs-setup.conf', SETUP);
      tulis(M, '/etc/modsecurity/crs/REQUEST-900-EXCLUSION-RULES-BEFORE-CRS.conf', '# Pengecualian yang dibaca sebelum aturan CRS\n');
      tulis(M, '/etc/modsecurity/crs/RESPONSE-999-EXCLUSION-RULES-AFTER-CRS.conf', '# Pengecualian yang dibaca sesudah aturan CRS, misalnya:\n# SecRuleRemoveById 942100\n');
      tulis(M, '/usr/share/modsecurity-crs/owasp-crs.load', '##\n## Dibuat untuk Apache. Nginx tidak mengenal IncludeOptional.\n##\nInclude /etc/modsecurity/crs/crs-setup.conf\nIncludeOptional /etc/modsecurity/crs/REQUEST-900-EXCLUSION-RULES-BEFORE-CRS.conf\nInclude /usr/share/modsecurity-crs/rules/*.conf\n');
      for (const [n, f] of Object.entries(FILE)) tulis(M, CRS + f + '.conf', `# ${f} (isi aslinya ratusan baris; lab memakai versi ringkas)\n${Object.entries(PESAN).filter(([id]) => id.startsWith(n)).map(([id, p]) => `#   ${id}  ${p}`).join('\n')}\n`);
    }
  }

  // Membaca file aturan dan semua file yang disertakannya.
  function muat(M, awal) {
    const w = { mode: 'Off', crs: false, metode: 'GET HEAD POST OPTIONS', badan: false, hapus: [], aturan: [], log: null };
    const baca = (j) => { const x = M.berkas[j]; return x?.t === 'f' ? x.isi : null; };
    const galat = (f, b, t) => { throw new Error(`Rules error. File: ${f}. Line: ${b}. Column: 1. ${t}`); };
    const proses = (j, dalam) => {
      const isi = baca(j); if (isi === null) throw new Error(`Failed to open the file: ${j}`);
      if (dalam > 8) throw new Error('Too many nested includes');
      if (j.startsWith(CRS)) { w.crs = true; return; }
      const baris = isi.split('\n');
      for (let i = 0; i < baris.length; i++) {
        let b = baris[i]; const no = i + 1; if (/^\s*(#|$)/.test(b)) continue;
        while (/\\\s*$/.test(b) && i + 1 < baris.length) b = b.replace(/\\\s*$/, '') + baris[++i];
        const [, d, sisa] = b.match(/^\s*(\w+)\s*(.*)$/) ?? galat(j, no, `Invalid input: ${b.trim()}`);
        const arg = sisa.trim().replace(/^"|"$/g, '');
        if (/^include$/i.test(d)) {
          const p = arg.startsWith('/') ? arg : j.replace(/[^/]*$/, '') + arg;
          if (p.includes('*')) { const r = new RegExp('^' + p.replace(/[.+]/g, '\\$&').replace('*', '[^/]*') + '$'), f = Object.keys(M.berkas).filter((k) => r.test(k)).sort(); if (!f.length) galat(j, no, `${p}: Not able to open file.`); f.forEach((k) => proses(k, dalam + 1)); } else { if (baca(p) === null) galat(j, no, `${p}: Not able to open file.`); proses(p, dalam + 1); }
        } else if (d === 'SecRuleEngine') { if (!/^(On|Off|DetectionOnly)$/i.test(arg)) galat(j, no, `Invalid input:  ${b.trim()}`); w.mode = { on: 'On', off: 'Off', detectiononly: 'DetectionOnly' }[arg.toLowerCase()]; } else if (d === 'SecRequestBodyAccess') w.badan = /^on$/i.test(arg); else if (d === 'SecAuditLog') w.log = arg; else if (d === 'SecRuleRemoveById') w.hapus.push(...arg.split(/[\s,]+/)); else if (d === 'SecAction') { const m = sisa.match(/tx\.allowed_methods=([A-Z ]+)/); if (m) w.metode = m[1].trim(); } else if (d === 'SecRule') {
          const m = sisa.match(/^(\S+)\s+"(!?)(@\w+)?\s*((?:[^"\\]|\\.)*)"\s+"([\s\S]*)"\s*$/); if (!m) galat(j, no, `Invalid input:  ${b.trim()}`);
          const id = m[5].match(/id:'?(\d+)/)?.[1]; if (!id) galat(j, no, 'Rules must have an ID.'); if (w.aturan.some((a) => a.id === id)) galat(j, no, `Rule id: ${id} is duplicated`);
          if (m[3] && m[3] !== '@rx') { if (!['@beginsWith', '@contains', '@streq', '@pm', '@endsWith'].includes(m[3])) galat(j, no, `Operator ${m[3]} tidak dikenal lab ini.`); } else { try { new RegExp(m[4]); } catch { galat(j, no, `Invalid regular expression: ${m[4]}`); } }
          w.aturan.push({ id, di: m[1], tidak: !!m[2], op: m[3] ?? '@rx', nilai: m[4], tolak: /\b(deny|drop|block)\b/.test(m[5]), izin: /\ballow\b/.test(m[5]), ctl: m[5].match(/ctl:ruleEngine=(\w+)/)?.[1], hapus: [...m[5].matchAll(/ctl:ruleRemoveById=(\d+)/g)].map((y) => y[1]), status: Number(m[5].match(/status:(\d+)/)?.[1] ?? 403), pesan: m[5].match(/msg:'([^']*)'/)?.[1] ?? '', catat: !/\bnolog\b/.test(m[5]) });
        } else if (!/^Sec\w+$/.test(d)) galat(j, no, `Invalid input:  ${b.trim()}`);
      }
    };
    try { proses(awal, 0); } catch (e) { return { galat: e.message }; }
    return w;
  }

  const dekode = (s) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };
  function ambil(w, r) {
    const [jalur, cari = ''] = r.url.split('?'), arg = []; const tambah = (s) => { for (const p of s.split('&')) if (p) { const i = p.indexOf('='); arg.push([dekode(i < 0 ? p : p.slice(0, i)), i < 0 ? '' : dekode(p.slice(i + 1))]); } };
    tambah(cari);
    if (w.badan && r.badan) { if (/json/.test(r.kepala['content-type'] ?? '')) { const telusur = (o, n) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) telusur(v, `${n}.${k}`); else arg.push([n, String(o)]); }; try { telusur(JSON.parse(r.badan), 'json'); } catch { /* bukan JSON */ } } else tambah(r.badan); }
    return { jalur: dekode(jalur), arg };
  }
  const SQLI = [/['"\d]\s*\)*\s*(?:\bor\b|\band\b|\|\||&&)\s*[('"\w].*?(?:=|<|>|\blike\b)/i, /\bunion\b\s+(?:all\s+)?\bselect\b/i, /['"\d]\s*\)*\s*;\s*(?:drop|delete|insert|update|alter|create)\b/i, /\b(?:sleep|benchmark)\s*\(/i];
  function crs(w, r) {
    const { jalur, arg } = ambil(w, r), h = [], kena = (id, data) => h.push({ id: String(id), pesan: PESAN[id], data });
    if (!w.metode.split(/\s+/).includes(r.metode)) kena(911100, `${r.metode} found within REQUEST_METHOD`);
    const ua = r.kepala['user-agent'] ?? ''; const alat = ua.match(/sqlmap|nikto|nmap|masscan|acunetix|nessus|dirbuster|wpscan/i); if (alat) kena(913100, `Matched Data: ${alat[0].toLowerCase()} found within REQUEST_HEADERS:User-Agent: ${ua}`);
    if (/\.(?:sql|bak|backup|old|log|conf|cfg|ini|mdb|db)$/i.test(jalur)) kena(920440, `.${jalur.split('.').pop()}/`);
    if (/\/\.(?:env|git|htaccess|htpasswd|ssh|aws|npmrc|svn)\b/.test(jalur) || /\/(?:package(?:-lock)?\.json|composer\.json|web\.config)$/.test(jalur)) kena(930130, `Matched Data: ${jalur.slice(1)} found within REQUEST_FILENAME: ${jalur}`);
    for (const [n, v] of arg) {
      const di = `found within ARGS:${n}: ${v}`;
      if (/\.\.[/\\]/.test(v)) { kena(930100, di); kena(930110, di); }
      if (/etc\/(?:passwd|shadow|hosts)|\.env\b|proc\/self/.test(v)) { kena(930120, di); kena(932160, di); }
      const acara = /<[a-z][^>]*\son\w+\s*=/i.test(v), skrip = /<script\b/i.test(v), bingkai = /<(?:iframe|object|embed|svg|form|meta|link|style)\b/i.test(v);
      if (skrip || acara || bingkai) { kena(941100, di); if (skrip) kena(941110, di); if (acara) kena(941120, di); kena(941160, di); }
      if (/javascript\s*:/i.test(v)) kena(941170, di); if (/document\.cookie/i.test(v)) kena(941180, di);
      if (SQLI.some((p) => p.test(v))) { kena(942100, `Matched Data: s&1c ${di}`); if (/\b(?:sleep|benchmark)\s*\(/i.test(v)) kena(942160, di); if (/\bunion\b.*\bselect\b/i.test(v)) { kena(942190, di); if (/\bfrom\b/i.test(v)) kena(942270, di); } }
    }
    return h;
  }
  function periksa(w, r) {
    const kosong = { kena: [], blokir: false }; if (w.mode === 'Off') return kosong;
    const { jalur, arg } = ambil(w, r); let mode = w.mode; const hapus = [...w.hapus], kena = []; let status = null;
    const nilai = (di) => { const [v, k] = di.split(':'); return { REQUEST_URI: [r.url], REQUEST_FILENAME: [jalur], REQUEST_METHOD: [r.metode], REMOTE_ADDR: [r.ip], ARGS: arg.filter(([n]) => !k || n === k).map((y) => y[1]), REQUEST_HEADERS: k ? [r.kepala[k.toLowerCase()] ?? ''] : Object.values(r.kepala) }[v] ?? []; };
    const cocok = (a, s) => ({ '@rx': () => new RegExp(a.nilai).test(s), '@beginsWith': () => s.startsWith(a.nilai), '@endsWith': () => s.endsWith(a.nilai), '@contains': () => s.includes(a.nilai), '@streq': () => s === a.nilai, '@pm': () => a.nilai.split(/\s+/).some((y) => s.toLowerCase().includes(y.toLowerCase())) })[a.op]();
    for (const a of w.aturan) {
      if (!a.di.split('|').flatMap(nilai).some((s) => cocok(a, s) !== a.tidak)) continue;
      hapus.push(...a.hapus); if (a.ctl) mode = a.ctl; if (a.izin) return kosong;
      if (a.tolak) { kena.push({ id: a.id, pesan: a.pesan, data: r.url, sendiri: true }); status ??= a.status; }
    }
    if (mode === 'Off') return kosong;
    const dihapus = (id) => hapus.some((h) => { const [p, q] = h.split('-').map(Number); return q ? id >= p && id <= q : Number(id) === p; });
    if (w.crs) { const h = crs(w, r).filter((k) => !dihapus(k.id)); kena.push(...h); const skor = h.length * 5; if (skor >= 5 && !dihapus(949110)) { kena.push({ id: '949110', pesan: `Inbound Anomaly Score Exceeded (Total Score: ${skor})`, data: '', skor }); status ??= 403; } }
    return { kena, mode, blokir: mode === 'On' && status !== null, status: status ?? 403 };
  }

  const acak = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x');
  function catatLog(M, B, r, w, { tambahLog, dd }) {
    const d = new Date(), id = `${Math.floor(d / 1000)}${dd(d.getMilliseconds() % 100)}.${Math.floor(Math.random() * 1e6)}`, k = `---${acak()}---`, host = r.host;
    const teks = (x, awal) => `ModSecurity: ${awal} ${x.id === '949110' ? `Matched "Operator \`Ge' with parameter \`5' against variable \`TX:ANOMALY_SCORE' (Value: \`${x.skor}' ) ` : ''}[file "${x.sendiri ? '/etc/nginx/modsecurity_includes.conf' : CRS + FILE[x.id.slice(0, 3)] + '.conf'}"] [id "${x.id}"] [msg "${x.pesan}"] [data "${x.data.replaceAll('"', '\\"')}"] [severity "2"] [ver "OWASP_CRS/3.3.5"] [hostname "${host}"] [uri "${r.url.split('?')[0]}"] [unique_id "${id}"]`;
    const akhir = w.kena.at(-1), tolak = `Access denied with code ${w.status} (phase 2).`;
    const baris = [`${k}A--`, `[${dd(d.getDate())}/${d.toLocaleString('en', { month: 'short' })}/${d.getFullYear()}:${dd(d.getHours())}:${dd(d.getMinutes())}:${dd(d.getSeconds())} +0700] ${id} ${r.ip} 51544 127.0.0.1 ${r.port}`, `${k}B--`, `${r.metode} ${r.url} HTTP/1.1`, ...Object.entries(r.kepala).filter(([n]) => n !== 'cookie').map(([n, v]) => `${n}: ${v}`), ...(r.badan ? [`${k}C--`, r.badan] : []), `${k}H--`, ...w.kena.map((x) => teks(x, w.blokir && x === akhir ? tolak : 'Warning.')), `${k}Z--`, ''];
    tambahLog(M, B.waf.log ?? '/var/log/nginx/modsec_audit.log', baris.join('\n'));
    if (w.blokir) tambahLog(M, '/var/log/nginx/error.log', `${d.getFullYear()}/${dd(d.getMonth() + 1)}/${dd(d.getDate())} ${dd(d.getHours())}:${dd(d.getMinutes())}:${dd(d.getSeconds())} [error] 812#812: *1 [client ${r.ip}] ${teks(akhir, tolak)}, client: ${r.ip}, server: ${B.nama[0]}, request: "${r.metode} ${r.url} HTTP/1.1", host: "${host}"`);
  }
  // Membaca log audit untuk ditampilkan di aplikasi Log
  function bacaLog(isi) {
    return (isi ?? '').split(/^---\w+---A--$/m).slice(1).map((b) => ({ waktu: b.match(/\[([^\]]+)\]/)?.[1] ?? '', baris: b.match(/---B--\n(.*) HTTP/)?.[1] ?? '', badan: b.match(/---C--\n([\s\S]*?)\n---/)?.[1] ?? '', blokir: /Access denied/.test(b), aturan: [...b.matchAll(/\[id "(\d+)"\] \[msg "([^"]*)"\]/g)].map((m) => ({ id: m[1], pesan: m[2] })) })).reverse();
  }
  return { pasang, muat, periksa, catatLog, bacaLog };
})();
