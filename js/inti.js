/* Data di memori + seluruh perhitungan laporan. Tidak menyentuh tampilan. */
(function () {
  'use strict';
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const ST = {
    CASH: 'DITERIMA', TUNGGU: 'MENUNGGU VERIFIKASI', MASUK: 'DANA SUDAH DITERIMA', BELUM: 'DANA BELUM DITERIMA', PERIKSA: 'PERLU PEMERIKSAAN',
    GIRO: 'BELUM DICAIRKAN', CAIR: 'SUDAH DICAIRKAN', TOLAK: 'DITOLAK BANK'
  };
  const FINAL = new Set([ST.CASH, ST.MASUK, ST.CAIR]);        // uang sudah pasti diterima
  const GAGAL = new Set([ST.BELUM, ST.TOLAK]);

  /* ---------- format ---------- */
  const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nk = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const ns = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });
  const F = {
    rp: n => (n < 0 ? '-' : '') + 'Rp.\u00a0' + nf.format(Math.abs(Math.round(n || 0))),
    kg: n => nk.format(n || 0),
    num: n => ns.format(n || 0),
    ringkas(n) {
      const a = Math.abs(n), t = n < 0 ? '-' : '', f = (x, s) => t + 'Rp.\u00a0' + x.toLocaleString('id-ID', { maximumFractionDigits: x < 10 ? 2 : 1 }) + ' ' + s;
      return a >= 1e12 ? f(a / 1e12, 'T') : a >= 1e9 ? f(a / 1e9, 'M') : a >= 1e6 ? f(a / 1e6, 'jt') : a >= 1e3 ? f(a / 1e3, 'rb') : F.rp(n);
    },
    hari: t => HARI[new Date(t + 'T00:00:00Z').getUTCDay()],
    tgl: t => t ? t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) : '',
    tglPjg: t => t ? Number(t.slice(8, 10)) + ' ' + BULAN[Number(t.slice(5, 7)) - 1] + ' ' + t.slice(0, 4) : '',
    tglPdk: t => t ? Number(t.slice(8, 10)) + ' ' + BULAN[Number(t.slice(5, 7)) - 1].slice(0, 3) + ' ' + t.slice(0, 4) : '',
    waktu: w => w ? F.tgl(w) + ' ' + w.slice(11, 16) : '',
    BULAN, HARI
  };
  const kini = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const geser = (t, n) => { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const akhirBulan = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).toISOString().slice(0, 10);

  /* ---------- gudang data (diisi oleh sinkronisasi) ---------- */
  const DB = { rev: 0, t: {} };
  let V = {};                                   // catatan offline yang belum terkirim, ditampilkan bersama data asli
  const TABEL = ['Toko', 'Pengguna', 'Pelanggan', 'Transaksi', 'Item', 'Barang', 'HargaCabang', 'Pembayaran', 'RiwayatStatus', 'Stok', 'Biaya', 'Notifikasi', 'Pengaturan'];
  function kosongkan() { DB.rev = 0; TABEL.forEach(n => { DB.t[n] = new Map(); }); V = {}; C = null; }
  let C = null;
  function terapkan(s) {
    if (!s) return [];
    if (s.penuh) { TABEL.forEach(n => DB.t[n].clear()); DB.rev = 0; }
    const baru = [];
    const kiriman = Object.assign({}, s.tabel, s.lain);
    Object.entries(kiriman).forEach(([n, d]) => DB.t[n] && d.b.forEach(b => {
      const o = {}; d.k.forEach((k, i) => { o[k] = b[i]; });
      if (n === 'Notifikasi' && !o.hapus && !DB.t[n].has(o.id)) baru.push(o);
      if (o.hapus) DB.t[n].delete(o.id); else DB.t[n].set(o.id, o);
    }));
    if (Object.keys(kiriman).length) C = null;
    DB.rev = Math.max(DB.rev, s.rev || 0);
    return s.penuh ? [] : baru;       // muat ulang penuh: notifikasi lama tidak dimunculkan lagi
  }
  const semua = n => V[n] ? [...DB.t[n].values(), ...V[n].values()] : [...DB.t[n].values()];
  const ambil = (n, id) => DB.t[n].get(id) || (V[n] && V[n].get(id));
  /** Salinan data untuk disimpan di perangkat, dan pemuatannya kembali. */
  const beku = () => ({ rev: DB.rev, t: Object.fromEntries(TABEL.map(n => [n, [...DB.t[n].values()]])) });
  function cairkan(c) { kosongkan(); TABEL.forEach(n => (c.t[n] || []).forEach(o => DB.t[n].set(o.id, o))); DB.rev = c.t.HargaCabang ? c.rev : 9e14; }   // simpanan versi lama: tetap bisa dipakai, lalu dimuat ulang penuh saat tersambung
  /** Harga dan MD yang berlaku di satu cabang: harga cabang bila diisi, selain itu harga Pusat. Sama dengan hargaPakai_ di server. */
  function hargaPakai(tokoId, bid) { const b = ambil('Barang', bid) || {}, c = ambil('HargaCabang', tokoId + '_' + bid) || {}; return { harga: c.harga || b.harga || 0, md: c.md || b.md || 0, c: c.harga || c.md ? c : null }; }
  function lapis(antre) {
    V = {}; C = null;
    const taruh = (n, o) => (V[n] || (V[n] = new Map())).set(o.id, Object.assign({ lokal: 1 }, o));
    antre.forEach(x => {
      const d = x.data, id = 'L:' + x.cid, u = { tokoId: d.tokoId, dibuat: x.waktu, dibuatOleh: x.nama || 'Perangkat ini' };
      const bayar = (b, i, t, p) => taruh('Pembayaran', Object.assign({}, u, { id: id + '#' + i, transaksiId: t ? t.id : '', pelangganId: p.id, kode: t ? t.kode : 'PELUNASAN', pelanggan: p.nama, tanggalTrx: t ? t.tanggal : '', tanggal: b.tanggal || d.tanggal, metode: b.metode === 'QRIS' ? 'TRANSFER' : b.metode, nominal: b.nominal, referensi: b.referensi || '', bank: b.metode === 'QRIS' ? 'QRIS' : b.bank || '', jatuhTempo: b.jatuhTempo || '', status: b.metode === 'CASH' ? ST.CASH : b.metode === 'GIRO' ? ST.GIRO : (ambil('Toko', p.tokoId) || {}).pusat ? ST.MASUK : ST.TUNGGU, alasan: '', bukti: '', alokasi: t ? '' : (d.alokasi || []).map(y => y.id + ':' + y.nominal).join(';'), tokoId: p.tokoId }));
      if (x.aksi === 'trx.simpan') {
        let p = ambil('Pelanggan', d.pelangganId) || semua('Pelanggan').find(q => q.tokoId === d.tokoId && q.nama.toLowerCase() === d.pelangganNama.trim().toLowerCase());
        if (!p) { p = { id: 'L:p:' + d.pelangganNama.trim().toLowerCase(), tokoId: d.tokoId, nama: d.pelangganNama.trim(), telepon: '', alamat: '', saldoAwal: 0, dibuat: x.waktu }; taruh('Pelanggan', p); }
        const t = Object.assign({}, u, { id, kode: 'Belum terkirim', tanggal: d.tanggal, pelangganId: p.id, catatan: d.catatan || '', modeFee: atur('modeFee') });
        const its = (d.items || [d]).map((i, u2) => Object.assign({ id: id + '#i' + u2, tokoId: d.tokoId, transaksiId: id, urut: u2 + 1, barangId: barangId(i), langsung: i.langsung || 0, md: i.md || hargaPakai(d.tokoId, barangId(i)).md, isi: i.isi, jrg: i.jrg, harga: i.harga }, hitungNota(Object.assign({ modeFee: t.modeFee }, i, { md: i.md || hargaPakai(d.tokoId, barangId(i)).md }))));
        its.forEach(i => taruh('Item', i)); ['kg', 'hargaJual', 'ttlFee', 'jrg'].forEach(k2 => { t[k2] = its.reduce((a2, i) => a2 + i[k2], 0); }); taruh('Transaksi', t); (d.bayar || []).forEach((b, i) => bayar(b, i, t, p));
      } else if (x.aksi === 'bayar.tambah') {
        const t = d.transaksiId ? ambil('Transaksi', d.transaksiId) : null, p = ambil('Pelanggan', t ? t.pelangganId : d.pelangganId); if (p && (t || !d.transaksiId)) bayar(d, 0, t, p);
      } else if (x.aksi === 'biaya.simpan') taruh('Biaya', Object.assign({}, u, { id, tanggal: d.tanggal, kategori: d.kategori, nominal: d.nominal, keterangan: d.keterangan || '' }));
      else if (x.aksi === 'stok.simpan') taruh('Stok', Object.assign({}, u, { id, tanggal: d.tanggal, jenis: d.jenis, kg: d.kg, barangId: d.barangId, pemasok: d.pemasok || '', hargaBeli: d.hargaBeli || 0, keterangan: (d.keterangan || '') + ' (belum terkirim)' }));
    });
  }
  const PATUR = { perusahaan: 'ANUGRAH JAYA 22', alamat: '', telepon: '', rekening: '', modeFee: 'KG', stokMinus: '0', wadah: 'Jrg', isi5: '', isi18: '', isi20: '', feeKaryawan: '1', tempoPiutang: '30' };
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

  /**
   * Stok berjalan dan piutang berjalan, dihitung sekali lalu disimpan sampai data berubah.
   * Sisa Sekarang = Harga Jual - (Cash + Transfer + Cek/Giro) yang DICATAT untuk nota itu, paling kecil 0.
   * Transfer yang ditolak Pusat atau giro yang ditolak bank tidak dihitung, sehingga sisanya kembali muncul.
   */
  function hitung() {
    if (C) return C;
    const perNota = new Map(), perItem = new Map(), lunas = [], sah = b => !GAGAL.has(b.status);
    semua('Item').forEach(i => (perItem.get(i.transaksiId) || perItem.set(i.transaksiId, []).get(i.transaksiId)).push(i));
    semua('Pembayaran').forEach(b => { if (b.transaksiId) (perNota.get(b.transaksiId) || perNota.set(b.transaksiId, []).get(b.transaksiId)).push(b); else lunas.push(b); });
    const jum = (a, f) => a.reduce((s, b) => s + (f(b) ? b.nominal : 0), 0);

    // Stok dihitung terpisah per cabang DAN per barang
    const stok = new Map(), gerak = [], ubahStok = (tokoId, bid, kg) => { const k = tokoId + '|' + bid, awal = stok.get(k) || 0, akhir = bulat(awal + kg); stok.set(k, akhir); return { barangId: bid, awal, akhir }; };
    const nota = [];
    semua('Stok').map(s => ({ s, tanggal: s.tanggal, dibuat: s.dibuat, u: 0 })).concat(semua('Transaksi').map(t => ({ t, tanggal: t.tanggal, dibuat: t.dibuat, kode: t.kode, u: 1 })))
      .sort((a, b) => a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.u - b.u || urutWaktu(a, b)).forEach(k => {
        const o = k.s || k.t, catat = (g, kg, x) => gerak.push(Object.assign(g, { tokoId: o.tokoId, tanggal: o.tanggal, dibuat: o.dibuat, kg, id: o.id, kode: o.kode, oleh: o.dibuatOleh }, x));
        if (k.s) return catat(ubahStok(o.tokoId, barangId(o), o.kg), o.kg, { jenis: o.jenis, ket: [o.pemasok, o.keterangan].filter(Boolean).join(', ') });
        // Nota lama tanpa rincian dianggap berisi satu barang utama
        const nama = (ambil('Pelanggan', o.pelangganId) || {}).nama || '(terhapus)';
        const items = (perItem.get(o.id) || [o]).slice().sort((x, y) => (x.urut || 0) - (y.urut || 0)).map(i => { const bid = barangId(i), g = ubahStok(o.tokoId, bid, -i.kg); catat(g, -i.kg, { jenis: 'JUAL', ket: nama }); return { barangId: bid, namaBarang: (ambil('Barang', bid) || {}).nama || 'Barang utama', md: i.md, isi: i.isi, jrg: i.jrg, kg: i.kg, harga: i.harga, hargaJual: i.hargaJual, fee: i.fee, ttlFee: i.ttlFee, langsung: i.langsung || 0, stokAwal: g.awal, stokAkhir: g.akhir }; });
        const b = perNota.get(o.id) || [], cash = jum(b, x => x.metode === 'CASH'), trf = jum(b, x => x.metode === 'TRANSFER' && sah(x)), giro = jum(b, x => x.metode === 'GIRO' && sah(x));
        nota.push(Object.assign({}, o, {
          nama, items, modal: items.reduce((s, i) => s + Math.round((i.md || 0) * i.kg), 0), stokAwal: items[0].stokAwal, stokAkhir: items[items.length - 1].stokAkhir, cash, trf, giro, bayar: b,
          dibayar: cash + trf + giro, sisa: Math.max(0, o.hargaJual - cash - trf - giro), lebih: Math.max(0, cash + trf + giro - o.hargaJual), tunggu: jum(b, x => sah(x) && !FINAL.has(x.status)), trfTunggu: jum(b, x => x.metode === 'TRANSFER' && sah(x) && !FINAL.has(x.status)), trfBelum: jum(b, x => x.status === ST.BELUM), giroTunggu: jum(b, x => x.status === ST.GIRO)
        }));
      });

    const pel = bukuPiutang(nota, lunas, sah);
    C = { nota, pel, stok, gerak, notaId: new Map(nota.map(n => [n.id, n])) };
    return C;
  }

  /** 'id:nominal;id:nominal' menjadi [{id, nominal}]. */
  const bacaAlokasi = t => String(t || '').split(';').map(x => { const p = x.split(':'); return { id: x.slice(0, x.lastIndexOf(':')), nominal: Number(p[p.length - 1]) || 0 }; }).filter(x => x.id && x.nominal > 0);
  /**
   * BUKU BESAR PIUTANG semua pelanggan. Aturannya harus sama dengan bukuPlg_ di Kode.gs.
   * - Sisa sebuah nota = Harga Jual - pembayaran nota itu, paling kecil 0. Kelebihannya dicatat di 'lebih', tidak memotong nota lain.
   * - Pelunasan hanya mengurangi nota yang dialokasikan. Pelunasan versi lama (tanpa alokasi) menutup yang paling lama dulu.
   * - jalan (utang pelanggan) selalu sama dengan jumlah sisa semua nota yang masih terbuka.
   * Hasil di tiap nota: lama, totalSisa (saat nota dibuat), terbuka (sisa saat ini), lunasi (pelunasan yang masuk ke nota itu).
   */
  function bukuPiutang(nota, lunas, sah) {
    const pel = new Map(), milik = new Map(nota.map(n => [n.id, n.pelangganId]));
    const baru = p => { const c = { p, jalan: p.saldoAwal || 0, lebih: 0, jual: 0, bayar: 0, tunggu: 0, nota: 0, akhir: '', buka: [], tb: [], tunda: new Map(), bebas: [], buku: [] }; if (p.saldoAwal) { c.tb.push({ id: 'AWAL', sisa: p.saldoAwal }); c.buku.push({ jenis: 'AWAL', tanggal: (p.dibuat || '').slice(0, 10), tagih: p.saldoAwal, bayar: 0, saldo: p.saldoAwal }); } return c; };
    const tutup = (c, e, n, b) => { const a = Math.min(n, e.sisa); if (a > 0) { e.sisa -= a; c.jalan -= a; b.untuk.push({ id: e.id, kode: e.n ? e.n.kode : '', nominal: a }); if (e.n) e.n.lunasi.push({ b, nominal: a }); } return n - a; };
    semua('Pelanggan').forEach(p => pel.set(p.id, baru(p)));
    // Pada detik yang sama, nota dihitung dulu baru pelunasannya (kode '~')
    nota.map(n => ({ n, tanggal: n.tanggal, dibuat: n.dibuat, kode: n.kode })).concat(lunas.map(b => ({ b: Object.assign({}, b, { untuk: [] }), tanggal: b.tanggal, dibuat: b.dibuat || '', kode: '~' }))).sort(urutWaktu).forEach(k => {
      const o = k.n || k.b, c = pel.get(o.pelangganId) || pel.set(o.pelangganId, baru({ id: o.pelangganId, tokoId: o.tokoId, nama: o.nama || o.pelanggan })).get(o.pelangganId), lama = c.jalan;
      if (k.b) {
        const v = sah(o) ? o.nominal : 0; c.bayar += v; if (v && !FINAL.has(o.status)) c.tunggu += v;
        if (v) {
          const a = bacaAlokasi(o.alokasi);
          if (a.length) a.forEach(x => { const e = c.tb.find(y => y.id === x.id); if (e) c.lebih += tutup(c, e, x.nominal, o); else if (milik.get(x.id) === o.pelangganId) (c.tunda.get(x.id) || c.tunda.set(x.id, []).get(x.id)).push({ n: x.nominal, b: o }); else c.lebih += x.nominal; });
          else { let n = v; c.tb.forEach(e => { n = tutup(c, e, n, o); }); if (n > 0) c.bebas.push({ n, b: o }); }
        }
        return c.buku.push({ jenis: 'PELUNASAN', b: o, tanggal: o.tanggal, tagih: 0, bayar: v, awal: lama, saldo: c.jalan });
      }
      const e = { id: o.id, n: o, sisa: o.sisa }; o.lunasi = []; o.lama = lama; o.totalSisa = lama + o.sisa; c.tb.push(e); c.jalan += o.sisa; c.lebih += o.lebih;
      c.jual += o.hargaJual; c.bayar += o.dibayar; c.tunggu += o.tunggu; c.nota++; c.akhir = o.tanggal;
      c.buku.push({ jenis: 'NOTA', n: o, tanggal: o.tanggal, tagih: o.hargaJual, bayar: o.dibayar, awal: lama, saldo: c.jalan });
      (c.tunda.get(o.id) || []).forEach(x => { c.lebih += tutup(c, e, x.n, x.b); });
      c.bebas = c.bebas.filter(x => { x.n = tutup(c, e, x.n, x.b); return x.n > 0; });
    });
    pel.forEach(c => { c.bebas.forEach(x => { c.lebih += x.n; }); c.tb.forEach(e => { if (e.n) { e.n.terbuka = e.sisa; if (e.sisa) c.buka.push(e.n); } else c.awal = e.sisa; }); c.terbuka = c.tb.filter(e => e.sisa > 0); delete c.tunda; delete c.bebas; delete c.tb; });
    return pel;
  }

  /* ---------- penyaring & rekap ---------- */
  const cocokToko = tokoId => o => !tokoId || o.tokoId === tokoId;
  function notaPeriode(tokoId, dari, sampai) { return hitung().nota.filter(n => cocokToko(tokoId)(n) && n.tanggal >= dari && n.tanggal <= sampai); }
  function rekapNota(a) {
    const r = { nota: a.length, jual: 0, kg: 0, fee: 0, modal: 0, trfTunggu: 0, cash: 0, trf: 0, giro: 0, sisa: 0 };
    a.forEach(n => { r.jual += n.hargaJual; r.kg += n.kg; r.fee += n.ttlFee; r.modal += n.modal; r.trfTunggu += n.trfTunggu; r.cash += n.cash; r.trf += n.trf; r.giro += n.giro; r.sisa += n.sisa; });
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
  /** Piutang saat ini: jumlah sisa semua nota yang belum lunas. Kelebihan bayar tidak mengurangi angka ini. */
  function piutang(tokoId) { let total = 0, orang = 0; hitung().pel.forEach(c => { if (cocokToko(tokoId)(c.p) && c.jalan > 0) { total += c.jalan; orang++; } }); return { total, orang }; }
  /** Stok awal, masuk, keluar, koreksi, dan akhir dalam satu periode. Catatan "stok awal" dihitung sebagai saldo pembuka. */
  function rekapStok(tokoId, bid, dari, sampai) {
    const r = { awal: 0, masuk: 0, keluar: 0, koreksi: 0, akhir: 0 };
    hitung().gerak.forEach(g => { if (!cocokToko(tokoId)(g) || (bid && g.barangId !== bid) || g.tanggal > sampai) return; if (g.tanggal < dari || g.jenis === 'AWAL') r.awal += g.kg; else if (g.jenis === 'JUAL') r.keluar -= g.kg; else if (g.jenis === 'MASUK') r.masuk += g.kg; else r.koreksi += g.kg; });
    r.akhir = r.awal + r.masuk + r.koreksi - r.keluar; Object.keys(r).forEach(k => { r[k] = bulat(r[k]); }); return r;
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
      let s = i.hargaJual; const amb = v => { const a = Math.min(v, s); s -= a; return a; }; let c = amb(cash), t = amb(trf), g = amb(giro); cash -= c; trf -= t; giro -= g; if (x === n.items.length - 1) { c += cash; t += trf; g += giro; s -= cash + trf + giro; }
      const r = Object.assign({}, n, i, { modal: Math.round((i.md || 0) * i.kg), cash: c, trf: t, giro: g, sisa: Math.max(0, s), lama, totalSisa: lama + Math.max(0, s), lanjutan: x > 0 }); if (x) Object.assign(r, { trfTunggu: 0, trfBelum: 0, giroTunggu: 0 }); lama += Math.max(0, s); return r;
    });
  }
  const banyakBarang = () => semua('Barang').length > 1;

  kosongkan();
  window.AJ = { bacaAlokasi, hargaPakai, F, ST, FINAL, GAGAL, DB, kini, geser, akhirBulan, kosongkan, terapkan, beku, cairkan, lapis, semua, ambil, atur, hitungNota, hitung, notaPeriode, rekapNota, rekapBayar, piutang, rekapStok, stokKini, stokTipis, barisNota, banyakBarang, barangId, cocokToko, bulat };
})();
