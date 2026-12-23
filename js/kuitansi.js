/* KUITANSI. Dipakai bersama oleh aplikasi (cetak A4) dan halaman pelanggan (tautan WhatsApp), supaya isinya selalu sama.
   Bentuk data k: {jenis, nomor, tanggal, nama, oleh, perusahaan, wadah, toko, items, total, bayar:[{metode, nominal, final}], sisa, lama, totalSisa, tautan} */
(function () {
  'use strict';
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const num = n => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 3 }), rp = n => (n < 0 ? '-' : '') + 'Rp.\u00a0' + Math.abs(Math.round(n)).toLocaleString('id-ID');
  const tgl = t => `${+t.slice(8, 10)} ${BULAN[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}`, hari = t => HARI[new Date(t + 'T00:00:00Z').getUTCDay()];
  const METODE = { CASH: 'Cash', TRANSFER: 'Transfer', GIRO: 'Cek/Giro' };

  /** Angka menjadi kata, contoh 9000500 -> "sembilan juta lima ratus". */
  function terbilang(n) {
    n = Math.abs(Math.round(n)); const S = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    const t = x => x < 12 ? S[x] : x < 20 ? S[x - 10] + ' belas' : x < 100 ? S[Math.floor(x / 10)] + ' puluh ' + S[x % 10] : x < 200 ? 'seratus ' + t(x - 100) : x < 1000 ? S[Math.floor(x / 100)] + ' ratus ' + t(x % 100)
      : x < 2000 ? 'seribu ' + t(x - 1000) : x < 1e6 ? t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000) : x < 1e9 ? t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6) : x < 1e12 ? t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9) : t(Math.floor(x / 1e12)) + ' triliun ' + t(x % 1e12);
    return n ? t(n).replace(/\s+/g, ' ').trim() : 'nol';
  }

  /** Angka turunan dan kalimat yang sama untuk kertas dan layar. */
  function rapikan(k) {
    const jum = f => k.bayar.filter(f).reduce((s, b) => s + b.nominal, 0), diterima = jum(b => b.final), tunggu = jum(b => !b.final), cara = [...new Set(k.bayar.filter(b => b.final).map(b => METODE[b.metode] || b.metode))].join(' dan ');
    const barang = k.items.map(i => `${i.nama} ${num(i.kg)} Kg` + (i.langsung ? '' : ` (${num(i.jrg)} ${k.wadah} x ${num(i.isi)} Kg)`) + ` @ ${rp(i.harga)}`);
    const nomor = k.nomor || (k.jenis === 'PELUNASAN' ? 'PL-' + String(k.id || '').replace(/[^0-9a-z]/gi, '').slice(-6).toUpperCase() : k.kode);
    // Kuitansi hanya untuk uang yang benar-benar sudah diterima. Belum ada uang diterima: menjadi nota penjualan.
    const lunas = diterima > 0, jumlah = lunas ? diterima : tunggu && k.jenis === 'PELUNASAN' ? tunggu : k.total;
    return Object.assign({}, k, {
      nomor, diterima, tunggu, jumlah, barang, judul: lunas ? 'KUITANSI' : k.jenis === 'PELUNASAN' ? 'TANDA TERIMA' : 'NOTA PENJUALAN', dari: lunas ? 'Sudah terima dari' : k.jenis === 'PELUNASAN' ? 'Dari' : 'Pembeli',
      kata: terbilang(jumlah) + ' rupiah', untuk: k.jenis === 'PELUNASAN' ? 'Pelunasan ' + (k.untukNota && k.untukNota.length ? (/^sisa/.test(k.untukNota[0]) ? '' : 'nota ') + k.untukNota.join(', ') : 'sisa nota lama') + (lunas ? ', dibayar ' + cara : '') : barang.join('; '),
      tanggalKata: hari(k.tanggal) + ', ' + tgl(k.tanggal),
      rinci: [k.jenis === 'NOTA' && ['Total belanja', k.total], k.jenis === 'PELUNASAN' && ['Sisa sebelumnya', k.lama], ...k.bayar.filter(b => b.final).map(b => ['Dibayar ' + (METODE[b.metode] || b.metode), b.nominal]), ...k.bayar.filter(b => !b.final).map(b => [b.metode === 'GIRO' ? 'Cek/Giro, belum cair' : 'Transfer, sedang dicek', b.nominal]), k.jenis === 'NOTA' && ['Sisa nota ini', k.sisa], k.lebih > 0 && ['Kelebihan bayar', k.lebih], k.jenis === 'NOTA' && k.lama !== 0 && ['Sisa nota lama', k.lama]].filter(Boolean),
      status: k.totalSisa > 0 ? 'Total sisa ' + rp(k.totalSisa) : k.totalSisa < 0 ? 'Lebih bayar ' + rp(-k.totalSisa) : tunggu ? 'Menunggu konfirmasi' : 'LUNAS'
    });
  }

  /* ---------- barcode Code 128 (set B) ---------- */
  const P128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232'.split(' ');
  /** Lebar batang dan celah bergantian, dimulai dari batang. */
  function code128(teks) {
    const v = [104, ...[...String(teks).replace(/[^\x20-\x7e]/g, '')].map(c => c.charCodeAt(0) - 32)]; v.push(v.reduce((s, x, i) => s + x * (i || 1), 0) % 103);
    return [...v.map(x => P128[x]).join(''), ...'2331112'].map(Number);
  }
  const lebar128 = b => b.reduce((s, x) => s + x, 0);
  const qr = teks => { const q = window.qrcode(0, 'M'); q.addData(teks); q.make(); const n = q.getModuleCount(); return { n, gelap: (r, c) => q.isDark(r, c) }; };

  /* ---------- satu kuitansi di kertas ---------- */
  const NAVY = [0, 27, 72], ABU = [95, 105, 120], MERAH = [200, 10, 24], SALINAN = ['Untuk pelanggan', 'Arsip toko', 'Arsip pusat', 'Salinan'];
  /** atas = jarak dari tepi atas kertas, T = tinggi bagian (74,25 atau 99 mm). */
  function gambar(d, data, logo, atas, T, salinan) {
    const k = rapikan(data), ki = 11, ka = 199, besar = T > 80, y0 = atas + (besar ? 9 : 6), bw = atas + T - (besar ? 9 : 5.5);
    const tulis = (s, x, y, o) => { o = o || {}; d.setFont('helvetica', o.b ? 'bold' : o.m ? 'italic' : 'normal').setFontSize(o.s || 9).setTextColor(...(o.w || [25, 30, 40])).text(s, x, y, { align: o.a || 'left' }); };
    const pas = (s, lebar, uk, tebal, maks) => { d.setFont('helvetica', tebal ? 'bold' : 'normal').setFontSize(uk); const a = d.splitTextToSize(String(s), lebar); if (a.length > maks) { a.length = maks; let z = a[maks - 1]; while (z && d.getTextWidth(z + '...') > lebar) z = z.slice(0, -1); a[maks - 1] = z + '...'; } return a; };
    // kepala
    d.addImage(logo, 'PNG', ki, y0, 24, 14.7, 'logo', 'FAST');
    tulis(k.perusahaan, 38, y0 + 4, { b: 1, s: 11, w: NAVY }); tulis([k.toko.nama, k.toko.telepon && 'Telp. ' + k.toko.telepon].filter(Boolean).join('   '), 38, y0 + 8.3, { s: 8.5 });
    pas(k.toko.alamat || '', 72, 7.5, 0, 2).forEach((s, i) => tulis(s, 38, y0 + 11.8 + i * 3, { s: 7.5, w: ABU }));
    tulis(k.judul, ka, y0 + 5, { b: 1, s: 15, w: NAVY, a: 'right' });
    const bt = code128(k.nomor), mod = 0.33, lb = lebar128(bt) * mod; let bx = ka - lb; d.setFillColor(0, 0, 0); bt.forEach((v, i) => { if (!(i % 2)) d.rect(bx, y0 + 7.2, v * mod, besar ? 8 : 6.4, 'F'); bx += v * mod; });
    tulis(k.nomor, ka, y0 + (besar ? 18.4 : 16.8), { b: 1, s: 8.5, a: 'right' });
    let y = y0 + (besar ? 21 : 18.6); d.setDrawColor(...NAVY).setLineWidth(0.5).line(ki, y, ka, y);
    // isi
    const br = besar ? 6 : 4.9, isi = (l, v, o) => { tulis(l, ki, y, { s: 8.5, w: ABU }); tulis(':', ki + 31, y, { s: 8.5, w: ABU }); const a = pas(v, ka - ki - 34, o.s, o.b, o.n); a.forEach((s, i) => tulis(s, ki + 34, y + i * o.s * 0.42, Object.assign({}, o))); y += br + (a.length - 1) * o.s * 0.42; };
    y += besar ? 6.5 : 5; isi(k.dari, k.nama, { s: 10.5, b: 1, n: 1 }); isi(k.diterima || k.jenis === 'PELUNASAN' ? 'Uang sejumlah' : 'Jumlah tagihan', k.kata.charAt(0).toUpperCase() + k.kata.slice(1), { s: 9.5, m: 1, n: 2 }); isi(k.diterima || k.jenis === 'PELUNASAN' ? 'Untuk pembayaran' : 'Untuk pembelian', k.untuk, { s: 9, n: besar ? 3 : 2 });
    // kaki: jumlah dan QR di kiri, rincian di tengah, tanda tangan di kanan
    const tq = besar ? 21 : 17, yk = bw - tq; let geser = 0;
    if (k.tautan) { const q = qr(k.tautan), m = tq / q.n; d.setFillColor(0, 0, 0); for (let r = 0; r < q.n; r++) for (let c = 0; c < q.n;) { let e = c; while (e < q.n && q.gelap(r, e)) e++; if (e > c) d.rect(ki + c * m, yk + r * m, (e - c) * m, m, 'F'); c = Math.max(e, c + 1); } geser = tq + 4; }
    d.setFillColor(238, 242, 248).roundedRect(ki + geser, yk, 47, 10.5, 1.2, 1.2, 'F'); let ub = 15; d.setFont('helvetica', 'bold'); while (ub > 9 && d.setFontSize(ub).getTextWidth(rp(k.jumlah)) > 43) ub -= 0.5; tulis(rp(k.jumlah), ki + geser + 23.5, yk + 7.2, { b: 1, s: ub, w: NAVY, a: 'center' });
    tulis(k.status, ki + geser, yk + (besar ? 14.6 : 13.7), { b: 1, s: 8.5, w: k.totalSisa > 0 ? MERAH : NAVY }); if (k.tautan) tulis('Pindai untuk melihat kuitansi ini', ki + geser, yk + (besar ? 18.8 : 16.9), { s: 6.6, w: ABU });
    const r = k.rinci.slice(0, 6), rj = Math.min(besar ? 4 : 3.45, tq / r.length); r.forEach((x, i) => { tulis(x[0], 90, yk + 2.6 + i * rj, { s: 7.6, w: ABU }); tulis(rp(x[1]), 143, yk + 2.6 + i * rj, { s: 7.6, a: 'right' }); });
    tulis(tgl(k.tanggal), 174.5, yk + 2.6, { s: 8.5, a: 'center' }); tulis(k.diterima ? 'Penerima,' : 'Hormat kami,', 174.5, yk + 6.2, { s: 7.6, w: ABU, a: 'center' });
    d.setDrawColor(120).setLineWidth(0.2).line(152, bw - 3.4, 197, bw - 3.4); tulis(pas(k.oleh || '', 45, 8, 0, 1)[0] || '', 174.5, bw, { s: 8, a: 'center' });
    if (salinan) tulis(salinan, ki, bw + (besar ? 4.4 : 3.4), { s: 6.5, w: ABU });
  }
  /** Garis putus-putus dengan gunting, tepat di batas antar kuitansi. */
  function potong(d, y) { d.setDrawColor(110).setLineWidth(0.25).setLineDashPattern([2, 1.6], 0).line(9, y, 210, y).setLineDashPattern([], 0); d.setFont('zapfdingbats', 'normal').setFontSize(11).setTextColor(90).text('"', 3.5, y + 1.4); }
  /** daftar = data kuitansi, per = 3 atau 4 dalam satu A4, rangkap = salinan tiap kuitansi. Butuh jsPDF dan qrcode yang sudah dimuat. */
  function pdf(daftar, per, rangkap, logo) {
    const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), T = 297 / per, a = daftar.flatMap(k => [...Array(rangkap)].map((_, i) => [k, rangkap > 1 ? SALINAN[i] : '']));
    a.forEach((x, i) => { const p = i % per; if (i && !p) d.addPage(); gambar(d, x[0], logo, p * T, T, x[1]); if (p < per - 1) potong(d, (p + 1) * T); });
    d.setProperties({ title: 'Kuitansi ' + daftar.slice(0, 3).map(k => rapikan(k).nomor).join(', ') }); d.viewerPreferences({ PrintScaling: 'None' }); return d;
  }
  window.Kuitansi = { rapikan, terbilang, code128, lebar128, pdf, rp, num, tgl };
})();
