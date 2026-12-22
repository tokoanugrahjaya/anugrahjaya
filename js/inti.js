/* Data di memori + seluruh perhitungan laporan. Tidak menyentuh tampilan. */
(function () {
  'use strict';
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const ST = {
    CASH: 'DITERIMA', TUNGGU: 'MENUNGGU VERIFIKASI', MASUK: 'DANA SUDAH DITERIMA', BELUM: 'DANA BELUM DITERIMA', PERIKSA: 'PERLU PEMERIKSAAN',
    GIRO: 'BELUM DICAIRKAN', CAIR: 'SUDAH DICAIRKAN', TOLAK: 'DITOLAK BANK'
  };
  const FINAL = new Set([ST.CASH, ST.MASUK, ST.CAIR]);
  const GAGAL = new Set([ST.BELUM, ST.TOLAK]);

  /* ---------- format ---------- */
  const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nk = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const ns = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });
  const F = {
    rp: n => (n < 0 ? '-' : '') + 'Rp' + nf.format(Math.abs(Math.round(n || 0))),
    kg: n => nk.format(n || 0),
    num: n => ns.format(n || 0),
    ringkas(n) {
      const a = Math.abs(n), t = n < 0 ? '-' : '', f = (x, s) => t + 'Rp' + x.toLocaleString('id-ID', { maximumFractionDigits: x < 10 ? 2 : 1 }) + ' ' + s;
      return a >= 1e12 ? f(a / 1e12, 'T') : a >= 1e9 ? f(a / 1e9, 'M') : a >= 1e6 ? f(a / 1e6, 'jt') : a >= 1e3 ? f(a / 1e3, 'rb') : F.rp(n);
    },
    hari: t => HARI[new Date(t + 'T00:00:00Z').getUTCDay()],
    tgl: t => t ? t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) : '',
    tglPjg: t => t ? Number(t.slice(8, 10)) + ' ' + BULAN[Number(t.slice(5, 7)) - 1] + ' ' + t.slice(0, 4) : '',
    tglPdk: t => t ? Number(t.slice(8, 10)) + ' ' + BULAN[Number(t.slice(5, 7)) - 1].slice(0, 3) + ' ' + t.slice(0, 4) : '',
    waktu: w => w ? F.tgl(w) + ' ' + w.slice(11, 16) : '',
    BULAN, HARI
  };
  const kini = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jayapura' }).format(new Date());
  const geser = (t, n) => { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const akhirBulan = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).toISOString().slice(0, 10);

  /* ---------- gudang data (diisi oleh sinkronisasi) ---------- */
  const DB = { rev: 0, t: {} };
  let V = {};                                   // catatan offline yang belum terkirim, ditampilkan bersama data asli
  const TABEL = ['Toko', 'Pengguna', 'Pelanggan', 'Transaksi', 'Item', 'Barang', 'Pembayaran', 'RiwayatStatus', 'Stok', 'Biaya', 'Notifikasi', 'Pengaturan'];
  function kosongkan() { DB.rev = 0; TABEL.forEach(n => { DB.t[n] = new Map(); }); V = {}; C = null; }
  let C = null;
  function terapkan(s) {
    if (!s) return [];
    if (s.penuh) { TABEL.forEach(n => DB.t[n].clear()); DB.rev = 0; }
    const baru = [];
    Object.entries(s.tabel || {}).forEach(([n, d]) => d.b.forEach(b => {
      const o = {}; d.k.forEach((k, i) => { o[k] = b[i]; });
      if (n === 'Notifikasi' && !o.hapus && !DB.t[n].has(o.id)) baru.push(o);
      if (o.hapus) DB.t[n].delete(o.id); else DB.t[n].set(o.id, o);
    }));
    if (Object.keys(s.tabel || {}).length) C = null;
    DB.rev = Math.max(DB.rev, s.rev || 0);
    return s.penuh ? [] : baru;       // muat ulang penuh: notifikasi lama tidak dimunculkan lagi
  }
  const semua = n => V[n] ? [...DB.t[n].values(), ...V[n].values()] : [...DB.t[n].values()];
  const ambil = (n, id) => DB.t[n].get(id) || (V[n] && V[n].get(id));
  /** Salinan data untuk disimpan di perangkat, dan pemuatannya kembali. */
  const beku = () => ({ rev: DB.rev, t: Object.fromEntries(TABEL.map(n => [n, [...DB.t[n].values()]])) });
  function cairkan(c) { kosongkan(); TABEL.forEach(n => (c.t[n] || []).forEach(o => DB.t[n].set(o.id, o))); DB.rev = c.rev; }
  function lapis(antre) {
    V = {}; C = null;
    const taruh = (n, o) => (V[n] || (V[n] = new Map())).set(o.id, Object.assign({ lokal: 1 }, o));
    antre.forEach(x => {
      const d = x.data, id = 'L:' + x.cid, u = { tokoId: d.tokoId, dibuat: x.waktu, dibuatOleh: x.nama || 'Perangkat ini' };
      const bayar = (b, i, t, p) => taruh('Pembayaran', Object.assign({}, u, { id: id + '#' + i, transaksiId: t ? t.id : '', pelangganId: p.id, kode: t ? t.kode : 'NOTA LAMA', pelanggan: p.nama, tanggalTrx: t ? t.tanggal : '', tanggal: b.tanggal || d.tanggal, metode: b.metode === 'QRIS' ? 'TRANSFER' : b.metode, nominal: b.nominal, referensi: b.referensi || '', bank: b.metode === 'QRIS' ? 'QRIS' : b.bank || '', jatuhTempo: b.jatuhTempo || '', status: b.metode === 'CASH' ? ST.CASH : b.metode === 'GIRO' ? ST.GIRO : ST.TUNGGU, alasan: '', bukti: '', tokoId: p.tokoId }));
      if (x.aksi === 'trx.simpan') {
        let p = ambil('Pelanggan', d.pelangganId) || semua('Pelanggan').find(q => q.tokoId === d.tokoId && q.nama.toLowerCase() === d.pelangganNama.trim().toLowerCase());
        if (!p) { p = { id: 'L:p:' + d.pelangganNama.trim().toLowerCase(), tokoId: d.tokoId, nama: d.pelangganNama.trim(), telepon: '', alamat: '', saldoAwal: 0, dibuat: x.waktu }; taruh('Pelanggan', p); }
        const t = Object.assign({}, u, { id, kode: 'Belum terkirim', tanggal: d.tanggal, pelangganId: p.id, catatan: d.catatan || '', modeFee: atur('modeFee') });
        const its = (d.items || [d]).map((i, u2) => Object.assign({ id: id + '#i' + u2, tokoId: d.tokoId, transaksiId: id, urut: u2 + 1, barangId: barangId(i), langsung: i.langsung || 0, md: i.md, isi: i.isi, jrg: i.jrg, harga: i.harga }, hitungNota(Object.assign({ modeFee: t.modeFee }, i))));
        its.forEach(i => taruh('Item', i)); ['kg', 'hargaJual', 'ttlFee', 'jrg'].forEach(k2 => { t[k2] = its.reduce((a2, i) => a2 + i[k2], 0); }); taruh('Transaksi', t); (d.bayar || []).forEach((b, i) => bayar(b, i, t, p));
      } else if (x.aksi === 'bayar.tambah') {
        const t = d.transaksiId ? ambil('Transaksi', d.transaksiId) : null, p = ambil('Pelanggan', t ? t.pelangganId : d.pelangganId); if (p && (t || !d.transaksiId)) bayar(d, 0, t, p);
      } else if (x.aksi === 'biaya.simpan') taruh('Biaya', Object.assign({}, u, { id, tanggal: d.tanggal, kategori: d.kategori, nominal: d.nominal, keterangan: d.keterangan || '' }));
      else if (x.aksi === 'stok.simpan') taruh('Stok', Object.assign({}, u, { id, tanggal: d.tanggal, jenis: d.jenis, kg: d.kg, barangId: d.barangId, keterangan: (d.keterangan || '') + ' (belum terkirim)' }));
    });
  }
  const PATUR = { perusahaan: 'ANUGRAH JAYA', alamat: '', telepon: '', rekening: '', modeFee: 'KG', stokMinus: '0', wadah: 'Jrg', isi5: '', isi18: '', isi20: '', feeKaryawan: '1', tempoPiutang: '30' };
  const atur = k => (ambil('Pengaturan', k) || {}).nilai ?? PATUR[k];

  /* ---------- rumus nota: harus sama dengan hitungNota_ di Kode.gs ---------- */
  function hitungNota(t) {
    const kg = Math.round((t.isi || 0) * (t.jrg || 0) * 1000) / 1000, hargaJual = Math.round(kg * (t.harga || 0)), md = t.md || 0;
    let fee, ttlFee;
    if (t.modeFee === 'NOTA') { fee = hargaJual - md; ttlFee = fee; }
    else if (t.modeFee === 'DOKUMEN') { fee = hargaJual - md; ttlFee = Math.round(fee * kg); }
    else { fee = (t.harga || 0) - md; ttlFee = Math.round(fee * kg); }
    return { kg, hargaJual, fee, ttlFee };
  }
  const BARANG_UTAMA = 'BRG-UTAMA', barangId = o => o.barangId || BARANG_UTAMA;
  const bulat = n => Math.round(n * 1000) / 1000;
  const urutWaktu = (a, b) => a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.dibuat < b.dibuat ? -1 : a.dibuat > b.dibuat ? 1 : (a.kode || '') < (b.kode || '') ? -1 : 1;

  /* Menghitung stok berjalan dan piutang berjalan. Hasil disimpan sampai data berubah. */
  function hitung() {
    if (C) return C;
    const perNota = new Map(), perLama = new Map(), perItem = new Map();
    semua('Item').forEach(i => (perItem.get(i.transaksiId) || perItem.set(i.transaksiId, []).get(i.transaksiId)).push(i));
    semua('Pembayaran').forEach(b => {
      const m = b.transaksiId ? perNota : perLama, k = b.transaksiId || b.pelangganId;
      (m.get(k) || m.set(k, []).get(k)).push(b);
    });
    const jum = (a, f) => a.reduce((s, b) => s + (f(b) ? b.nominal : 0), 0);
    const pel = new Map();
    semua('Pelanggan').forEach(p => {
      const b = perLama.get(p.id) || [];
      const sisaAwal = p.saldoAwal - jum(b, x => FINAL.has(x.status));
      pel.set(p.id, { p, bayarLama: b, sisaAwal, jalan: sisaAwal, jual: 0, bayar: p.saldoAwal - sisaAwal, tunggu: jum(b, x => !FINAL.has(x.status) && !GAGAL.has(x.status)), nota: 0, akhir: '' });
    });
    // Stok dihitung terpisah per toko DAN per barang
    const stok = new Map(), gerak = [], ubahStok = (tokoId, bid, kg) => { const k = tokoId + '|' + bid, awal = stok.get(k) || 0, akhir = bulat(awal + kg); stok.set(k, akhir); return { kunci: k, barangId: bid, awal, akhir }; };
    const kejadian = semua('Stok').map(s => ({ s, tanggal: s.tanggal, dibuat: s.dibuat, u: 0 }))
      .concat(semua('Transaksi').map(t => ({ t, tanggal: t.tanggal, dibuat: t.dibuat, kode: t.kode, u: 1 })))
      .sort((a, b) => a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.u - b.u || urutWaktu(a, b));
    const nota = [];
    kejadian.forEach(k => {
      const o = k.s || k.t, catat = (g, kg, x) => gerak.push(Object.assign(g, { tokoId: o.tokoId, tanggal: o.tanggal, dibuat: o.dibuat, kg, id: o.id, kode: o.kode, oleh: o.dibuatOleh }, x));
      if (k.s) return catat(ubahStok(o.tokoId, barangId(o), o.kg), o.kg, { jenis: o.jenis, ket: o.keterangan });
      // Nota lama tanpa rincian dianggap berisi satu barang utama
      const items = (perItem.get(o.id) || [o]).slice().sort((x, y) => (x.urut || 0) - (y.urut || 0)).map(i => { const bid = barangId(i), g = ubahStok(o.tokoId, bid, -i.kg); catat(g, -i.kg, { jenis: 'JUAL', ket: '' }); return { barangId: bid, namaBarang: (ambil('Barang', bid) || {}).nama || 'Barang utama', md: i.md, isi: i.isi, jrg: i.jrg, kg: i.kg, harga: i.harga, hargaJual: i.hargaJual, fee: i.fee, ttlFee: i.ttlFee, langsung: i.langsung || 0, stokAwal: g.awal, stokAkhir: g.akhir }; });
      const b = perNota.get(o.id) || [], c = pel.get(o.pelangganId) || { p: { nama: '(terhapus)' }, jalan: 0 };
      const cash = jum(b, x => x.metode === 'CASH'), trf = jum(b, x => x.metode === 'TRANSFER' && FINAL.has(x.status)), giro = jum(b, x => x.metode === 'GIRO' && FINAL.has(x.status));
      const sisa = o.hargaJual - cash - trf - giro, tunggu = jum(b, x => !FINAL.has(x.status) && !GAGAL.has(x.status));
      nota.push(Object.assign({}, o, {
        nama: c.p.nama, items, stokAwal: items[0].stokAwal, stokAkhir: items[items.length - 1].stokAkhir, cash, trf, giro, sisa, lama: c.jalan, totalSisa: c.jalan + sisa, bayar: b, tunggu,
        trfTunggu: jum(b, x => x.metode === 'TRANSFER' && (x.status === ST.TUNGGU || x.status === ST.PERIKSA)), trfBelum: jum(b, x => x.status === ST.BELUM), giroTunggu: jum(b, x => x.status === ST.GIRO)
      }));
      c.jalan += sisa; c.jual += o.hargaJual; c.bayar += o.hargaJual - sisa; c.tunggu += tunggu; c.nota++; c.akhir = o.tanggal;
    });
    C = { nota, pel, stok, gerak, notaId: new Map(nota.map(n => [n.id, n])) };
    return C;
  }

  /* ---------- penyaring & rekap ---------- */
  const cocokToko = tokoId => o => !tokoId || o.tokoId === tokoId;
  function notaPeriode(tokoId, dari, sampai) { return hitung().nota.filter(n => cocokToko(tokoId)(n) && n.tanggal >= dari && n.tanggal <= sampai); }
  function rekapNota(a) {
    const r = { nota: a.length, jual: 0, kg: 0, fee: 0, cash: 0, trf: 0, giro: 0, sisa: 0 };
    a.forEach(n => { r.jual += n.hargaJual; r.kg += n.kg; r.fee += n.ttlFee; r.cash += n.cash; r.trf += n.trf; r.giro += n.giro; r.sisa += n.sisa; });
    r.kg = bulat(r.kg); return r;
  }
  /** Rekap berdasarkan TANGGAL BAYAR (bukan tanggal nota). */
  function rekapBayar(tokoId, dari, sampai) {
    const r = { cash: 0, trf: 0, trfTunggu: 0, trfBelum: 0, giro: 0, giroTunggu: 0, giroTolak: 0 };
    semua('Pembayaran').forEach(b => {
      if ((tokoId && b.tokoId !== tokoId) || b.tanggal < dari || b.tanggal > sampai) return;
      const k = b.metode === 'CASH' ? 'cash' : b.metode === 'TRANSFER' ? (b.status === ST.MASUK ? 'trf' : b.status === ST.BELUM ? 'trfBelum' : 'trfTunggu') : (b.status === ST.CAIR ? 'giro' : b.status === ST.TOLAK ? 'giroTolak' : 'giroTunggu');
      r[k] += b.nominal;
    });
    r.total = r.cash + r.trf + r.giro; return r;
  }
  /** Piutang berjalan per hari ini untuk nota s/d tanggal tertentu, dan bagian "nota lama" sebelum periode. */
  function piutang(tokoId, dari, sampai) {
    const h = hitung(); let lama = 0, periode = 0;
    h.pel.forEach(c => { if (cocokToko(tokoId)(c.p)) lama += c.sisaAwal; });
    h.nota.forEach(n => { if (!cocokToko(tokoId)(n)) return; if (n.tanggal < dari) lama += n.sisa; else if (n.tanggal <= sampai) periode += n.sisa; });
    return { lama, total: lama + periode };
  }
function stokKini(tokoId, bid) { const s = hitung().stok; if (tokoId && bid) return s.get(tokoId + '|' + bid) || 0; let n = 0; s.forEach((v, k) => { if (!tokoId || k.startsWith(tokoId + '|')) n += v; }); return bulat(n); }
  /** Batas minimum: milik barangnya bila diisi, selain itu batas tokonya. */
  const batasStok = (t, b) => (b && b.stokMin) || t.stokMin || 0;
  /** Barang yang stoknya di bawah batas, hanya yang pernah tercatat di toko itu. */
  function stokTipis(t) { return [...hitung().stok].filter(([k, v]) => k.startsWith(t.id + '|') && v <= batasStok(t, ambil('Barang', k.slice(t.id.length + 1)))).map(([k, v]) => ({ barang: ambil('Barang', k.slice(t.id.length + 1)), stok: v })).filter(x => x.barang && x.barang.aktif); }
  /**
   * Satu nota menjadi satu baris laporan per barang (tetap 20 kolom). Pembayaran dibagikan berurutan ke tiap barang,
   * sehingga rumus Sisa = Harga Jual - pembayaran benar di setiap baris dan jumlahnya sama dengan nota.
   */
  function barisNota(n) {
    if (n.items.length === 1) return [Object.assign({}, n, n.items[0])];
    let cash = n.cash, trf = n.trf, giro = n.giro, lama = n.lama;
    return n.items.map((i, x) => {
      let s = i.hargaJual; const amb = v => { const a = Math.min(v, s); s -= a; return a; }, c = amb(cash), t = amb(trf), g = amb(giro); cash -= c; trf -= t; giro -= g;
      const r = Object.assign({}, n, i, { cash: c, trf: t, giro: g, sisa: s, lama, totalSisa: lama + s, lanjutan: x > 0 }); if (x) Object.assign(r, { trfTunggu: 0, trfBelum: 0, giroTunggu: 0 }); lama += s; return r;
    });
  }
  const banyakBarang = () => semua('Barang').length > 1;

  kosongkan();
  window.AJ = { F, ST, FINAL, GAGAL, DB, kini, geser, akhirBulan, kosongkan, terapkan, beku, cairkan, lapis, semua, ambil, atur, hitungNota, hitung, notaPeriode, rekapNota, rekapBayar, piutang, stokKini, stokTipis, batasStok, barisNota, banyakBarang, barangId, cocokToko, bulat };
})();
