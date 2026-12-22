/* Komunikasi dengan server, simpanan di perangkat (IndexedDB), dan antrean kirim untuk mode offline. */
(function () {
  'use strict';
  const CFG = window.AJ_CONFIG || {}, URL_API = CFG.GAS_URL || '', KUNCI = 'aj_sesi';
  const Sesi = {
    data: (() => { try { return JSON.parse(localStorage.getItem(KUNCI)) || null; } catch (e) { return null; } })(),
    simpan(d) { this.data = d; try { d ? localStorage.setItem(KUNCI, JSON.stringify(d)) : localStorage.removeItem(KUNCI); } catch (e) { /* mode privat: sesi hanya di memori */ } }
  };

  /* ---------- gudang di perangkat ---------- */
  let _db;
  const bukaDb = () => _db || (_db = new Promise((ok, no) => {
    const r = indexedDB.open('anugrah-jaya', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('antre', { keyPath: 'cid' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => { _db = null; no(r.error); };
  }));
  /** durability strict: ditulis sampai ke penyimpanan, tahan mati lampu. */
  async function tx(toko, mode, fn) {
    const db = await bukaDb();
    return new Promise((ok, no) => {
      const t = db.transaction(toko, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined), r = fn(t.objectStore(toko));
      t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error('Penyimpanan perangkat gagal.'));
    });
  }
  const Gudang = {
    ambil: k => tx('kv', 'readonly', s => s.get(k)).catch(() => null),
    simpan: (k, v) => tx('kv', 'readwrite', s => s.put(v, k)).catch(e => console.warn('Simpanan perangkat gagal: ' + e.message)),
    hapus: k => tx('kv', 'readwrite', s => s.delete(k)).catch(() => null)
  };
  const kunciData = u => 'db3:' + [u.id, u.role, u.tokoId].join(':');
  let tundaSimpan;
  function simpanCache() { clearTimeout(tundaSimpan); tundaSimpan = setTimeout(() => { if (Sesi.data && AJ.DB.rev) Gudang.simpan(kunciData(Sesi.data.user), AJ.beku()); }, 150); }

  /* ---------- panggilan server ---------- */
  let putus = !navigator.onLine;
  function setPutus(b) { if (putus !== b) { putus = b; window.dispatchEvent(new Event('aj:status')); } }
  async function api(action, data, sebelumTerap) {
    if (/GANTI|XXXX/.test(URL_API) || !URL_API) throw new Error('Alamat server belum diisi. Buka js/config.js lalu isi GAS_URL dengan URL /exec.');
    const token = Sesi.data && Sesi.data.token;
    let r;
    const henti = new AbortController(), jam = setTimeout(() => henti.abort(), CFG.BATAS || 40000);
    try {
      const res = await fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token, data: data || {}, since: AJ.DB.rev }), signal: henti.signal });
      r = await res.json();
    } catch (e) {
      setPutus(true);
      const x = new Error(action === 'auth.login' ? 'Butuh internet untuk masuk. Setelah masuk sekali, aplikasi bisa dipakai tanpa internet.' : 'Yang ini butuh internet. Coba lagi setelah tersambung.'); x.kode = 'JARINGAN'; throw x;
    } finally { clearTimeout(jam); }
    setPutus(false);
    if (!r.ok) {
      const x = new Error(r.pesan || 'Terjadi kesalahan.'); x.kode = r.kode;
      if (r.kode === 'SESI' && token && Sesi.data && Sesi.data.token === token) window.dispatchEvent(new CustomEvent('aj:sesi', { detail: r.pesan }));
      throw x;
    }
    if (sebelumTerap) await sebelumTerap(r);
    if (r.sync && (!token || (Sesi.data && Sesi.data.token === token) || r.token)) {
      const awal = AJ.DB.rev === 0, notif = AJ.terapkan(r.sync), ada = Object.keys(Object.assign({}, r.sync.tabel, r.sync.lain)).length;
      if (ada) simpanCache();
      if (ada || sebelumTerap) window.dispatchEvent(new CustomEvent('aj:data', { detail: { notif: awal ? [] : notif, aksi: action } }));
    }
    return r;
  }

  /* ---------- antrean kirim ----------
     Setiap catatan disimpan di perangkat dulu, baru dikirim. Bila lampu/internet mati, catatan tetap ada dan dikirim nanti.
     Kode unik (cid) membuat server menolak catatan ganda bila terkirim dua kali. */
  let isi = [];
  const langsung = new Set(), peta = {};
  const uid = () => Sesi.data && Sesi.data.user.id;
  const waktu = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short', timeStyle: 'medium' }).format(new Date()).replace(',', '');
  function lapis() { AJ.lapis(isi.filter(x => x.uid === uid() && !langsung.has(x.cid))); }
  async function muatAntre() { const a = await tx('antre', 'readonly', s => s.getAll()).catch(() => null); if (a) isi = a.sort((x, y) => x.urut - y.urut); lapis(); }
  const kabar = () => window.dispatchEvent(new CustomEvent('aj:data', { detail: { notif: [], aksi: 'antre' } }));
  /** Setelah nota offline terkirim: hapus dari antrean dan arahkan pembayaran yang menyusul ke nota aslinya. */
  function selesai(item) {
    return async r => {
      const lokal = 'L:' + item.cid, ikut = isi.filter(x => x.data.transaksiId === lokal);
      peta[lokal] = r.id; ikut.forEach(x => { x.data.transaksiId = r.id; }); isi = isi.filter(x => x.cid !== item.cid);
      await tx('antre', 'readwrite', s => { ikut.forEach(x => s.put(x)); s.delete(item.cid); }).catch(() => null);
      langsung.delete(item.cid); lapis();
    };
  }
  const tahan = e => ['JARINGAN', 'SIBUK', 'SERVER', 'SESI', 'GANTI_SANDI'].includes(e.kode);
  async function kirimAman(aksi, data) {
    const item = { cid: data.cid, uid: uid(), urut: Date.now(), waktu: waktu(), nama: Sesi.data.user.nama, aksi, data };
    let aman = true;
    langsung.add(item.cid); isi = isi.filter(x => x.cid !== item.cid).concat(item);
    try { await tx('antre', 'readwrite', s => { s.put(item); }); } catch (e) { aman = false; }
    const antreDulu = isi.some(x => x !== item && x.uid === uid() && !x.gagal && !langsung.has(x.cid));
    try {
      if (aman && (putus || !navigator.onLine || antreDulu || String(data.transaksiId || '').startsWith('L:'))) { const e = new Error(); e.kode = 'JARINGAN'; throw e; }
      return await api(aksi, data, selesai(item));
    } catch (e) {
      langsung.delete(item.cid);
      if (aman && tahan(e)) { lapis(); kabar(); setTimeout(cek, 50); return { antre: true, id: 'L:' + item.cid, kode: 'Belum terkirim' }; }
      await buang(item.cid); throw e;
    }
  }
  async function buang(cid) { isi = isi.filter(x => x.cid !== cid); await tx('antre', 'readwrite', s => { s.delete(cid); }).catch(() => null); lapis(); }
  async function kirimAntrean() {
    await muatAntre();
    let n = 0;
    for (const it of isi.filter(x => x.uid === uid() && !x.gagal && !langsung.has(x.cid))) {
      if (String(it.data.transaksiId || '').startsWith('L:')) { const induk = isi.find(x => 'L:' + x.cid === it.data.transaksiId); if (induk) { it.gagal = 'Nota penjualannya belum berhasil dikirim.'; it.ikut = 1; await tx('antre', 'readwrite', s => { s.put(it); }); } continue; }
      try { await api(it.aksi, Object.assign({}, it.data, { offline: it.waktu }), selesai(it)); n++; }
      catch (e) { if (tahan(e)) break; it.gagal = e.message; await tx('antre', 'readwrite', s => { s.put(it); }); }
    }
    if (n) window.dispatchEvent(new CustomEvent('aj:terkirim', { detail: n }));
    kabar();
  }
  const Antre = {
    daftar: () => isi.filter(x => x.uid === uid() && !langsung.has(x.cid)), peta, muat: muatAntre,
    async batal(cid) { for (const x of isi.filter(y => y.data.transaksiId === 'L:' + cid)) await buang(x.cid); await buang(cid); kabar(); },
    async ulang() { for (const x of isi) if (x.uid === uid() && x.gagal) { delete x.gagal; delete x.ikut; await tx('antre', 'readwrite', s => { s.put(x); }); } await cek(); }
  };

  /* ---------- sinkronisasi berkala: sangat ringan bila tidak ada perubahan ---------- */
  let jam = null, jalan = null;
  function cek() {
    if (jalan) return jalan;
    if (!Sesi.data || !AJ.DB.rev) return Promise.resolve();
    const kerja = async () => { if (Antre.daftar().some(x => !x.gagal)) await kirimAntrean(); if (Sesi.data) await api('sync'); };
    jalan = (async () => { try { if (navigator.locks) await navigator.locks.request('aj-kirim', kerja); else await kerja(); } catch (e) { if (!e.kode) console.warn(e.message); } finally { jalan = null; } })();
    return jalan;
  }
  function mulai() { clearInterval(jam); let putar = 0; jam = setInterval(() => { putar++;   // tab yang sedang tidak dilihat tetap diperiksa semenit sekali supaya pemberitahuan berdering
    if (!document.hidden || putar % 4 === 0 || Antre.daftar().some(x => !x.gagal)) cek(); }, CFG.JEDA || 15000); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cek(); });
  addEventListener('online', cek); addEventListener('offline', () => setPutus(true));
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => null);
  window.AJApi = { api, kirimAman, Sesi, Gudang, Antre, kunciData, mulai, cek, putus: () => putus, berhenti() { clearInterval(jam); } };
})();
