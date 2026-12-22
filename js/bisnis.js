/* Halaman bisnis: Beranda, Pelanggan, Fee, Laporan, dan Laporan Keuangan. Semua angka dihitung dari data yang sama di inti.js. */
(function () {
  'use strict';
  const { F, ST, FINAL } = AJ, { esc, ikon, badge, tabel, namaToko } = UI, S = window.S, H = window.Hal, { btn } = H, D = H.dalam;
  Object.assign(S, { fee: { dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini() }, keu: { mode: 'bulan', tgl: AJ.kini() }, plg: { cari: '', n: 1 }, isiLap: 'penjualan', ber: 'hari' }); S.fee.v = 'harian';
  const NAVY = '#2A5BA8', lihatFee = () => H.pemilik() || AJ.atur('feeKaryawan') !== '0';
  const papan = (j, isi, o) => `<section class="papan ${(o || {}).k || ''}"><header><h2>${j}</h2>${(o || {}).aksi || ''}</header>${isi}</section>`;
  const semuaDi = (n, tk) => AJ.semua(n).filter(x => !tk || x.tokoId === tk);
  /** Batang mendatar: nama, nilai, dan porsinya. Mudah dibaca di HP. */
  function hbar(a, o) {
    o = o || {}; const mx = Math.max(...a.map(x => x[1]), 0), jm = a.reduce((s, x) => s + x[1], 0); if (!mx) return UI.kosong(o.kosong || 'Belum ada data pada periode ini.');
    return `<ul class="hbar">${a.map(x => `<li><div><span>${esc(x[0])}</span><b>${(o.fmt || F.rp)(x[1])}${o.porsi ? ` <small>${F.num(Math.round(x[1] / jm * 1000) / 10)}%</small>` : ''}</b></div><i><u style="width:${x[1] ? Math.max(1.5, x[1] / mx * 100) : 0}%"></u></i></li>`).join('')}</ul>`;
  }
  function jatuhTempo(tk) { const b = AJ.geser(AJ.kini(), -Number(AJ.atur('tempoPiutang') || 30)); return AJ.hitung().nota.filter(n => (!tk || n.tokoId === tk) && n.tanggal < b && n.sisa - n.tunggu > 0); }
  const umur = t => Math.round((Date.parse(AJ.kini()) - Date.parse(t)) / 864e5);
  function perBarang(a) { const m = new Map(); a.forEach(n => n.items.forEach(i => { const x = m.get(i.barangId) || m.set(i.barangId, { nama: i.namaBarang, kg: 0, jual: 0, fee: 0, nota: 0 }).get(i.barangId); x.kg = AJ.bulat(x.kg + i.kg); x.jual += i.hargaJual; x.fee += i.ttlFee; x.nota++; })); return [...m.values()].sort((x, y) => y.jual - x.jual); }
  const tunai = UI.metode;
  function perMetode(tk, dari, sampai) { const m = { Tunai: 0, Transfer: 0, QRIS: 0, 'Cek/Giro': 0 }; semuaDi('Pembayaran', tk).forEach(b => { if (FINAL.has(b.status) && b.tanggal >= dari && b.tanggal <= sampai) m[tunai(b)] += b.nominal; }); return Object.entries(m); }

  /* ================= BERANDA ================= */
  function beranda() {
    const tk = H.tokoAktif(), t = AJ.kini(), v = S.ber, pusat = H.pusat() || H.sa(), banyak = !tk, bl0 = AJ.geser(t.slice(0, 8) + '01', -1);
    // Periode terpilih dan pembandingnya pada rentang hari yang sama
    const [d1, e0, e1, dr] = v === 'bulan' ? [t.slice(0, 8) + '01', bl0.slice(0, 8) + '01', bl0.slice(0, 8) + String(Math.min(+t.slice(8), +bl0.slice(8))).padStart(2, '0'), 'bulan lalu'] : v === 'tahun' ? [t.slice(0, 5) + '01-01', (+t.slice(0, 4) - 1) + '-01-01', (+t.slice(0, 4) - 1) + t.slice(4).replace('-02-29', '-02-28'), 'tahun lalu'] : [t, AJ.geser(t, -1), AJ.geser(t, -1), 'kemarin'];
    const k = AJ.rekapNota(AJ.notaPeriode(tk, d1, t)), kk = AJ.rekapNota(AJ.notaPeriode(tk, e0, e1)), b = AJ.rekapBayar(tk, d1, t), bk = AJ.rekapBayar(tk, e0, e1), piu = AJ.piutang(tk, t, t).total;
    const beda = (x, y) => !y ? '' : x === y ? 'Sama dengan ' + dr : `${ikon(x > y ? 'naik' : 'turun')}${F.num(Math.abs(Math.round((x - y) / y * 100)))}% dari ${dr}`, arah = (x, y) => y && x !== y ? (x > y ? 'naik' : 'turun') : '';
    const kpi = (j, n, i, ke, ket, ar, x) => `<button class="kpi ${x || ''}" data-aksi="kpi" data-n="${ke}"><span>${ikon(i)}${j}</span><b>${n}</b><small class="${ar || ''}">${ket || 'Lihat rincian'}</small></button>`;
    const pel = [...AJ.hitung().pel.values()].filter(c => (!tk || c.p.tokoId === tk) && c.jalan > 0).length, tempo = jatuhTempo(tk), trf = AJ.semua('Pembayaran').filter(x => x.metode === 'TRANSFER' && !x.lokal), jum = a => a.reduce((s, x) => s + x, 0);
    const antre = trf.filter(x => x.status === ST.TUNGGU && (H.pusat() || !tk || x.tokoId === tk)), masalah = trf.filter(x => (x.status === ST.BELUM || x.status === ST.PERIKSA) && (!tk || x.tokoId === tk)), tipis = H.daftarToko().filter(x => !tk || x.id === tk).flatMap(x => AJ.stokTipis(x).map(y => (banyak ? x.nama + ': ' : '') + y.barang.nama)), ada = AJ.hitung().gerak.some(g => !tk || g.tokoId === tk);
    const tugas = (i, n, j, ket, ke) => n ? `<button type="button" data-aksi="buka" data-n="${ke}">${ikon(i)}<span><b>${n} ${j}</b><small>${ket}</small></span>${ikon('kanan')}</button>` : '', isiTugas = tugas('jam', antre.length, 'transfer menunggu verifikasi', F.rp(jum(antre.map(x => x.nominal))), pusat ? 'verifikasi' : 'riwayat') + tugas('peringatan', masalah.length, 'transfer ditolak atau perlu diperiksa', F.rp(jum(masalah.map(x => x.nominal))), pusat ? 'verifikasi' : 'riwayat') + tugas('utang', tempo.length, 'nota lewat ' + esc(AJ.atur('tempoPiutang')) + ' hari belum lunas', F.rp(jum(tempo.map(n => n.sisa))), 'piutang') + tugas('stok', tipis.length, 'stok hampir habis', esc(tipis.slice(0, 3).join(', ')), 'stok');
    // Grafik mengikuti periode: harian untuk bulan berjalan, bulanan untuk tahun
    const th = v === 'tahun', bln = t.slice(0, 8), n = th ? 12 : +AJ.akhirBulan(t).slice(8), nilai = Array(n).fill(0); AJ.notaPeriode(tk, th ? t.slice(0, 5) + '01-01' : bln + '01', t).forEach(x => { nilai[(th ? +x.tanggal.slice(5, 7) : +x.tanggal.slice(8)) - 1] += x.hargaJual; });
    const graf = UI.grafik({ nama: 'Grafik penjualan', fmt: F.ringkas, fmtPenuh: F.rp, label: nilai.map((_, i) => th ? F.BULAN[i].slice(0, 3) : String(i + 1)), judul: nilai.map((_, i) => th ? F.BULAN[i] : F.tglPjg(bln + String(i + 1).padStart(2, '0'))), seri: [{ nama: 'Penjualan', warna: NAVY, nilai }] });
    return `<div class="kepala"><div><h1>Beranda</h1><p>${F.hari(t)}, ${F.tglPjg(t)}</p></div><div class="aksi">${btn('buka', 'Transaksi Baru', { n: 'input', i: 'input', k: 'utama besar' })}</div></div>
      ${!ada ? `<div class="ingat">${ikon('stok')}<span><b>Mulai dari sini.</b> Catat stok barang yang ada sekarang.</span>${btn('stok-form', 'Catat stok awal', { n: 'AWAL', k: 'utama' })}</div>` : ''}${H.pemilik() && AJ.semua('Barang').some(x => x.aktif && !x.harga) ? `<div class="ingat">${ikon('label')}<span><b>Harga belum diatur.</b> Isi sekali, lalu terisi otomatis di kasir.</span>${btn('buka', 'Atur harga', { n: 'harga' })}</div>` : ''}
      ${D.segmen('ber', [['hari', 'Hari ini'], ['bulan', 'Bulan ini'], ['tahun', 'Tahun ini']], v)}
      <div class="kpis">${kpi('Total Penjualan', F.rp(k.jual), 'kasir', 'data', beda(k.jual, kk.jual), arah(k.jual, kk.jual), 'inti')}${kpi('Total Transaksi', F.num(k.nota), 'data', 'data', beda(k.nota, kk.nota), arah(k.nota, kk.nota))}${kpi('Total Uang Masuk', F.rp(b.total), 'bayar', 'bayar', beda(b.total, bk.total), arah(b.total, bk.total))}${kpi('Total Piutang', F.rp(piu), 'utang', 'piutang', pel + ' pelanggan, saat ini')}${kpi('Total Volume', F.num(k.kg) + ' Kg', 'kg', 'data', beda(k.kg, kk.kg), arah(k.kg, kk.kg))}${lihatFee() ? kpi('Total Fee', F.rp(k.fee), 'fee', 'fee', beda(k.fee, kk.fee), arah(k.fee, kk.fee)) : kpi('Stok Tersedia', F.num(AJ.stokKini(tk)) + ' Kg', 'stok', 'stok', 'Saat ini')}</div>
      <div class="duakolom"><div>${papan('Grafik penjualan, ' + (th ? t.slice(0, 4) : F.BULAN[+t.slice(5, 7) - 1]), graf, { aksi: btn('buka', 'Selengkapnya', { n: 'dashboard', k: 'kecil polos biru' }) })}
        ${papan('Transaksi terbaru', UI.daftarNota(AJ.hitung().nota.filter(x => !tk || x.tokoId === tk).slice(-6), { polos: 1, toko: banyak, kosong: 'Belum ada penjualan. Tekan Transaksi Baru untuk memulai.' }), { aksi: btn('buka', 'Lihat semua', { n: 'data', k: 'kecil polos biru' }) })}</div>
        <div>${papan('Perlu ditindak', isiTugas ? `<div class="tugas">${isiTugas}</div>` : `<p class="aman">${ikon('cek')}Tidak ada. Semua beres.</p>`)}${papan('Catat cepat', `<div class="tugas">${[['bayar-form', '', 'bayar', 'Terima pembayaran piutang'], ['stok-form', 'MASUK', 'masuk', 'Barang masuk'], ['biaya-form', '', 'biaya', 'Biaya operasional']].map(x => `<button type="button" data-aksi="${x[0]}" data-n="${x[1]}">${ikon(x[2])}<span><b>${x[3]}</b></span>${ikon('kanan')}</button>`).join('')}</div>`)}
        ${H.pemilik() ? papan('Aktivitas terbaru', S.audit ? `<ul class="pantau">${S.audit.slice(0, 5).map(x => `<li><span><b>${esc(x[1])}</b><small>${esc(UI.JUDUL(x[4]))}${x[5] ? ', ' + esc(x[5]) : ''}</small></span><time>${F.waktu(x[0]).slice(0, 5)} ${x[0].slice(11, 16)}</time></li>`).join('')}</ul>` : `<p class="redup">${AJApi.putus() ? 'Tampil saat ada internet.' : 'Memuat aktivitas…'}</p>`, { aksi: btn('buka', 'Lihat semua', { n: 'aktivitas', k: 'kecil polos biru' }) }) : ''}</div></div>`;
  }
  /** Analisis pelengkap di halaman Grafik, mengikuti periode yang dipilih di sana. */
  function analisis(tk, r) {
    const a = AJ.notaPeriode(tk, r.dari, r.sampai), t = AJ.kini(), bl0 = AJ.geser(t.slice(0, 8) + '01', -1), akhir = bl0.slice(0, 8) + String(Math.min(+t.slice(8), +bl0.slice(8))).padStart(2, '0'), jual = (x, y) => AJ.rekapNota(AJ.notaPeriode(tk, x, y)).jual, sd = x => `1 sampai ${+x.slice(8)} ${F.BULAN[+x.slice(5, 7) - 1]}`;
    return papan('Metode pembayaran, ' + r.teks, hbar(perMetode(tk, r.dari, r.sampai), { porsi: 1, kosong: 'Belum ada uang masuk pada periode ini.' })) + papan('Barang terlaris, ' + r.teks, hbar(perBarang(a).sort((x, y) => y.kg - x.kg).slice(0, 5).map(x => [x.nama, x.kg]), { fmt: v => F.num(v) + ' Kg' })) +
      papan('Omzet bulan ini dan bulan lalu', hbar([[sd(t), jual(t.slice(0, 8) + '01', t)], [sd(akhir), jual(bl0.slice(0, 8) + '01', akhir)]])) + (!tk ? papan('Penjualan per toko, ' + r.teks, hbar(H.daftarToko(true).map(x => [x.nama, AJ.rekapNota(a.filter(n => n.tokoId === x.id)).jual]))) : '');
  }

  /* ================= PELANGGAN ================= */
  function pelanggan() {
    const f = S.plg, tk = H.tokoAktif(), a = [...AJ.hitung().pel.values()].filter(c => (!tk || c.p.tokoId === tk) && D.cari(f.cari, c.p.nama, c.p.telepon, c.p.alamat)).sort((x, y) => x.p.nama.toLowerCase() < y.p.nama.toLowerCase() ? -1 : 1), p = UI.halaman(a, f.n); f.n = p.hal;
    return D.kepala('Pelanggan', `${a.length} pelanggan`, btn('pel-form', 'Tambah pelanggan', { k: 'utama', i: 'input' })) + D.alat('plg', f, 'Cari nama, telepon, atau alamat') +
      `<section class="lembar1">${p.isi.length ? `<div class="dnota">${p.isi.map(c => `<button type="button" data-aksi="profil" data-id="${c.p.id}"><i class="${c.jalan > 0 ? 'sebagian' : 'lunas'}">${esc(c.p.nama.replace(/^(ibu|bu|pak|bapak|toko|cv|ud|warung|pt)\.?\s+/i, '').charAt(0).toUpperCase())}</i><span><b>${esc(c.p.nama)}</b><small>${c.nota} transaksi${c.p.telepon ? ', ' + esc(c.p.telepon) : ''}${!tk ? ', ' + esc(namaToko(c.p.tokoId)) : ''}</small></span><span class="kn"><b>${F.rp(c.jual)}</b><small class="${c.jalan > 0 ? 'min' : 'plus'}">${c.jalan > 0 ? 'Utang ' + F.rp(c.jalan) : 'Tidak ada utang'}</small></span></button>`).join('')}</div>${UI.pager(p)}` : UI.kosong(f.cari ? 'Pelanggan tidak ditemukan.' : 'Belum ada pelanggan. Pelanggan baru tersimpan otomatis saat berjualan.')}</section>`;
  }
  function profil(id) {
    const c = AJ.hitung().pel.get(id), nt = AJ.hitung().nota.filter(n => n.pelangganId === id), by = AJ.semua('Pembayaran').filter(b => b.pelangganId === id || nt.some(n => n.id === b.transaksiId)).sort((x, y) => x.tanggal < y.tanggal ? 1 : x.tanggal > y.tanggal ? -1 : x.dibuat < y.dibuat ? 1 : -1), tl = nt.filter(n => n.sisa > 0).length;
    return `<p class="redup">${[esc(namaToko(c.p.tokoId)), esc(c.p.telepon), esc(c.p.alamat), c.p.dibuat && 'pelanggan sejak ' + F.tglPjg(c.p.dibuat)].filter(Boolean).join(', ')}</p>
      <div class="tigaangka"><div><span>Total pembelian</span><b>${F.rp(c.jual)}</b></div><div><span>Total pembayaran</span><b>${F.rp(c.bayar)}</b></div><div class="${c.jalan > 0 ? 'utang' : ''}"><span>Saldo piutang</span><b>${F.rp(c.jalan)}</b></div></div>${c.p.saldoAwal ? `<p class="catat">Termasuk nota lama awal ${F.rp(c.p.saldoAwal)}, sisanya ${F.rp(c.sisaAwal)}.</p>` : ''}${c.tunggu ? `<p class="catat">${F.rp(c.tunggu)} sedang menunggu verifikasi atau pencairan.</p>` : ''}
      <h4>Riwayat transaksi (${nt.length}${tl ? ', ' + tl + ' belum lunas' : ''})</h4>${UI.daftarNota(nt.slice(-15), { kosong: 'Belum ada transaksi.' })}
      <h4>Riwayat pelunasan (${by.length})</h4>${by.length ? `<ul class="pantau">${by.slice(0, 15).map(b => `<li><span><b>${F.rp(b.nominal)}</b><small>${F.tglPdk(b.tanggal)}, ${tunai(b)}, ${b.transaksiId ? esc(b.kode) : 'nota lama'}</small></span>${badge(b.status)}</li>`).join('')}</ul>` : '<p class="redup">Belum ada pembayaran.</p>'}${nt.length > 15 || by.length > 15 ? '<p class="redup kecilt">Menampilkan 15 terakhir. Selengkapnya di Laporan.</p>' : ''}
      <footer>${c.p.lokal ? '' : btn('pel-form', 'Ubah', { id, i: 'pena' })}${btn('lap-pelanggan', 'Laporan', { id, i: 'laporan' })}${c.jalan > 0 ? btn('bayar-form', 'Terima pembayaran', { id, k: 'utama', i: 'bayar' }) : ''}</footer>`;
  }

  /* ================= FEE ================= */
  const rumusFee = () => ({ KG: 'Fee = (Harga − Modal) per Kg × berat', NOTA: 'Fee = Harga Jual − Modal per nota', DOKUMEN: 'Fee = (Harga Jual − Md) × Kg' }[AJ.atur('modeFee')]);
  const VFEE = [['harian', 'Harian'], ['bulanan', 'Bulanan'], ['pelanggan', 'Per pelanggan'], ['barang', 'Per barang'], ['detail', 'Detail transaksi']];
  /** Rekap fee menurut tampilan yang dipilih. Semua angka dijumlah dari rincian transaksi. */
  function tabelFee(v, a) {
    const nm = VFEE.find(x => x[0] === v)[1], jum = (b, i) => AJ.bulat(b.reduce((s, x) => s + x[i], 0));
    if (v === 'detail') { const b = a.flatMap(n => n.items.map(i => [n.tanggal, n.kode, n.nama, i.namaBarang, i.harga, i.md, i.fee, i.kg, i.ttlFee])).reverse(); return { judul: 'Detail Transaksi Fee', kolom: [['Tanggal', 'tgl'], ['Transaksi', 'teks'], ['Pelanggan', 'teks'], ['Barang', 'teks'], ['Harga', 'uang'], ['MD', 'uang'], ['Fee', 'uang'], ['Kg', 'kg'], ['TTL Fee', 'uang']], baris: b, id: a.flatMap(n => n.items.map(() => n.id)).reverse(), kaki: b.length ? ['Total', '', '', '', '', '', '', jum(b, 7), jum(b, 8)] : null }; }
    const m = new Map(), taruh = (k, nama, n, kg, jual, f) => { const x = m.get(k) || m.set(k, [nama, new Set(), 0, 0, 0]).get(k); x[1].add(n); x[2] += kg; x[3] += jual; x[4] += f; };
    a.forEach(n => v === 'barang' ? n.items.forEach(i => taruh(i.barangId, i.namaBarang, n.id, i.kg, i.hargaJual, i.ttlFee)) : v === 'pelanggan' ? taruh(n.pelangganId, n.nama, n.id, n.kg, n.hargaJual, n.ttlFee) : taruh(n.tanggal.slice(0, v === 'bulanan' ? 7 : 10), v === 'bulanan' ? F.BULAN[+n.tanggal.slice(5, 7) - 1] + ' ' + n.tanggal.slice(0, 4) : F.hari(n.tanggal) + ', ' + F.tglPdk(n.tanggal), n.id, n.kg, n.hargaJual, n.ttlFee));
    const urut = [...m].sort((x, y) => v === 'harian' || v === 'bulanan' ? (x[0] < y[0] ? 1 : -1) : y[1][4] - x[1][4]), b = urut.map(([, x]) => [x[0], x[1].size, AJ.bulat(x[2]), x[3], x[4], x[2] ? Math.round(x[4] / x[2]) : 0]), kg = jum(b, 2), f = jum(b, 4);
    return { judul: 'Rekap Fee ' + nm, kolom: [[{ harian: 'Tanggal', bulanan: 'Bulan', pelanggan: 'Pelanggan', barang: 'Barang' }[v], 'teks'], ['Transaksi', 'num'], ['Volume (Kg)', 'kg'], ['Penjualan', 'uang'], ['TTL Fee', 'uang'], ['Fee per Kg', 'uang']], baris: b, aksi: v === 'harian' ? urut.map(x => `data-aksi="fee-hari" data-n="${x[0]}"`) : null, kaki: b.length ? ['Total', a.length, kg, jum(b, 3), f, kg ? Math.round(f / kg) : 0] : null, tetap: 1, u: 4 };
  }
  function fee() {
    const f = S.fee, tk = H.tokoAktif(), a = AJ.notaPeriode(tk, f.dari, f.sampai), k = AJ.rekapNota(a), l = tabelFee(f.v, a);
    return D.kepala('Rekap Fee', 'Dihitung otomatis dari penjualan. ' + rumusFee(), D.btnEkspor('fee')) + D.alat('fee', f) + `
      <div class="tigaangka"><div><span>Total Fee</span><b>${F.rp(k.fee)}</b></div><div><span>Total Volume</span><b>${F.num(k.kg)} Kg</b></div><div><span>Fee per Kg (rata-rata)</span><b>${F.rp(k.kg ? k.fee / k.kg : 0)}</b></div></div>
      ${a.some(n => n.items.some(i => !i.md)) ? '<p class="soal rugi">Ada barang yang modalnya (MD) belum diisi, jadi fee terlihat lebih besar dari sebenarnya.</p>' : ''}
      ${D.segmen('fee-v', VFEE, f.v)}<section class="lembar1">${selTabel(l, 300)}</section>${l.baris.length > 300 ? '<p class="redup">Menampilkan 300 baris pertama. Ekspor memuat semuanya.</p>' : ''}`;
  }

  /* ================= LAPORAN ================= */
  const JENIS = [['penjualan', 'Rincian transaksi'], ['barang', 'Per barang'], ['pelanggan', 'Per pelanggan'], ['toko', 'Per toko']];
  /** Laporan berbentuk tabel. kolom: [judul, jenis]; baris: nilai mentah, supaya bisa diekspor ke Excel dan PDF. */
  function lapTabel(j, tk, r) {
    const a = AJ.notaPeriode(tk, r.dari, r.sampai), fe = lihatFee(), hasil = (judul, kolom, baris, jum) => ({ u: ['barang', 'toko', 'pelanggan'].includes(j) ? 3 : undefined, judul, kolom, baris, kaki: baris.length ? kolom.map((k, i) => i === 0 ? 'Total' : jum.includes(i) ? AJ.bulat(baris.reduce((s, x) => s + (Number(x[i]) || 0), 0)) : '') : null });
    if (j === 'barang') return hasil('Penjualan per Barang', [['Barang', 'teks'], ['Transaksi', 'num'], ['Berat (Kg)', 'kg'], ['Penjualan', 'uang'], ...(fe ? [['Fee', 'uang']] : [])], perBarang(a).map(x => [x.nama, x.nota, x.kg, x.jual, ...(fe ? [x.fee] : [])]), [2, 3, 4]);
    if (j === 'toko') return hasil('Penjualan per Toko', [['Toko', 'teks'], ['Transaksi', 'num'], ['Berat (Kg)', 'kg'], ['Penjualan', 'uang'], ['Uang diterima', 'uang'], ['Piutang', 'uang'], ...(fe ? [['Fee', 'uang']] : [])], H.daftarToko(true).filter(t => !tk || t.id === tk).map(t => { const k = AJ.rekapNota(a.filter(n => n.tokoId === t.id)); return [t.nama, k.nota, k.kg, k.jual, AJ.rekapBayar(t.id, r.dari, r.sampai).total, AJ.piutang(t.id, r.dari, r.sampai).total, ...(fe ? [k.fee] : [])]; }), [1, 2, 3, 4, 5, 6]);
    if (j === 'pelanggan') { const m = new Map(); a.forEach(n => { const x = m.get(n.pelangganId) || m.set(n.pelangganId, [n.nama, 0, 0, 0, 0, 0]).get(n.pelangganId); x[1]++; x[2] = AJ.bulat(x[2] + n.kg); x[3] += n.hargaJual; x[4] += n.hargaJual - n.sisa; x[5] += n.sisa; }); return hasil('Penjualan per Pelanggan', [['Pelanggan', 'teks'], ['Transaksi', 'num'], ['Berat (Kg)', 'kg'], ['Pembelian', 'uang'], ['Dibayar', 'uang'], ['Sisa', 'uang']], [...m.values()].sort((x, y) => y[3] - x[3]), [1, 2, 3, 4, 5]); }
    if (j === 'uang') return hasil('Penerimaan Uang', [['Tanggal', 'tgl'], ['Pelanggan', 'teks'], ['Transaksi', 'teks'], ['Toko', 'teks'], ['Metode', 'teks'], ['Jumlah', 'uang']], semuaDi('Pembayaran', tk).filter(b => FINAL.has(b.status) && b.tanggal >= r.dari && b.tanggal <= r.sampai).sort((x, y) => x.tanggal < y.tanggal ? -1 : 1).map(b => [b.tanggal, b.pelanggan, b.transaksiId ? b.kode : 'Nota lama', namaToko(b.tokoId), tunai(b), b.nominal]), [5]);
    if (j === 'piutang') return hasil('Rekap Piutang', [['Pelanggan', 'teks'], ['Toko', 'teks'], ['Nota belum lunas', 'num'], ['Nota tertua (hari)', 'num'], ['Menunggu dicek', 'uang'], ['Piutang', 'uang']], [...AJ.hitung().pel.values()].filter(c => c.jalan > 0 && (!tk || c.p.tokoId === tk)).map(c => { const b = AJ.hitung().nota.filter(n => n.pelangganId === c.p.id && n.sisa > 0); return [c.p.nama, namaToko(c.p.tokoId), b.length, b.length ? umur(b[0].tanggal) : 0, c.tunggu, c.jalan]; }).sort((x, y) => y[5] - x[5]), [2, 4, 5]);
    return hasil('Pergerakan Stok', [['Barang', 'teks'], ['Toko', 'teks'], ['Stok awal', 'kg'], ['Barang masuk', 'kg'], ['Koreksi', 'kg'], ['Barang keluar', 'kg'], ['Stok akhir', 'kg']], mutasi(tk, r.dari, r.sampai).map(x => [x.b.nama, namaToko(x.tokoId), x.awal, x.masuk, x.koreksi, x.keluar, x.akhir]), [2, 3, 4, 5, 6]);
  }
  /** Mutasi stok per barang per toko untuk satu periode. */
  function mutasi(tk, dari, sampai) {
    const m = new Map(); H.daftarToko(true).filter(t => !tk || t.id === tk).forEach(t => AJ.semua('Barang').forEach(b => m.set(t.id + '|' + b.id, { b, tokoId: t.id, awal: 0, masuk: 0, koreksi: 0, keluar: 0, ada: 0 })));
    AJ.hitung().gerak.forEach(g => { const x = m.get(g.kunci); if (!x || g.tanggal > sampai) return; x.ada = 1; if (g.tanggal < dari) x.awal += g.kg; else if (g.jenis === 'JUAL') x.keluar -= g.kg; else if (g.jenis === 'KOREKSI') x.koreksi += g.kg; else x.masuk += g.kg; });
    return [...m.values()].filter(x => x.ada || (tk && x.b.aktif)).map(x => { ['awal', 'masuk', 'koreksi', 'keluar'].forEach(k => { x[k] = AJ.bulat(x[k]); }); x.akhir = AJ.bulat(x.awal + x.masuk + x.koreksi - x.keluar); return x; });
  }
  /** HP: satu data satu baris (nama, angka utama di kanan, sisanya di bawah). Komputer: tabel penuh. */
  function ringkasHp(l, maks) {
    if (!l.baris.length) return UI.kosong('Tidak ada data pada periode ini.'); const u = l.u ?? l.kolom.length - 1, f = (i, v) => v === '' || v == null ? '' : l.kolom[i][1] === 'kg' ? F.num(v) : esc(UI.fmt(l.kolom[i][1], v));
    const isi = b => `<span><b>${l.kolom[0][1] === 'tgl' && /^\d{4}-/.test(b[0]) ? F.tglPdk(b[0]) : esc(b[0])}</b><small>${b.map((v, i) => i && i !== u && v !== '' ? (l.kolom[i][1] === 'teks' ? f(i, v) : `${l.kolom[i][0].replace(' (Kg)', '')} ${f(i, v)}${l.kolom[i][1] === 'kg' ? ' Kg' : ''}`) : '').filter(Boolean).join(', ')}</small></span><span class="kn"><b>${f(u, b[u])}${l.kolom[u][1] === 'kg' ? ' Kg' : ''}</b><small>${l.kolom[u][0].replace(' (Kg)', '')}</small></span>`;
    return `<div class="dnota ringkashp">${l.baris.slice(0, maks).map((b, y) => { const a = l.id ? `data-aksi="nota" data-id="${l.id[y]}"` : l.aksi ? l.aksi[y] : ''; return a ? `<button type="button" ${a}>${isi(b)}</button>` : `<div class="brsbayar">${isi(b)}</div>`; }).join('')}${l.kaki ? `<div class="brsbayar total">${isi(l.kaki)}</div>` : ''}</div>`;
  }
  const selTabel = (l, maks) => innerWidth <= 620 ? ringkasHp(l, maks) : tabel(l.kolom.map(k => [k[0], ['uang', 'kg', 'num'].includes(k[1]) ? 'r' : '']), l.baris.slice(0, maks).map((b, y) => ({ attr: l.id ? ` data-aksi="nota" data-id="${l.id[y]}" tabindex="0"` : l.aksi ? ` ${l.aksi[y]} tabindex="0"` : '', sel: b.map((v, i) => i === 0 && l.kolom[0][1] === 'teks' ? `<b>${esc(v)}</b>` : esc(UI.fmt(l.kolom[i][1], v))) })), { id: 'lapt', kartu: 1, kosong: 'Tidak ada data pada periode ini.', kaki: l.kaki && l.kaki.map((v, i) => v === '' || i === 0 ? v : esc(UI.fmt(l.kolom[i][1], v))) });
  function laporan() {
    let j = S.isiLap; if (!JENIS.some(x => x[0] === j)) j = S.isiLap = 'penjualan'; const pil = D.pilihan('s-isilap', 'Tampilkan', JENIS.filter(x => x[0] !== 'toko' || H.pemilik()), j);
    return j === 'penjualan' ? D.lapPenjualan(pil) : lapHal(j, pil);
  }
  function lapHal(j, pil) {
    const f = S.lap, tk = H.tokoAktif(); if (f.jenis === 'pelanggan') f.jenis = 'bulanan'; const r = D.rentang(f.jenis, f.tgl, f), l = lapTabel(j, tk, r);
    return D.kepala(l.judul, `${esc(tk ? namaToko(tk) : 'Semua toko')}, ${j === 'piutang' ? 'keadaan hari ini' : r.teks}`, D.btnEkspor(j)) + (j === 'piutang' ? '' : `<div class="alat">${pil || ''}${D.pilJenis(f.jenis)}<div data-saring="lap">${D.pilihPeriode(f.jenis, f.tgl, r)}</div></div>`) + `<section class="lembar1">${selTabel(l, 300)}</section>${l.baris.length > 300 ? '<p class="redup">Menampilkan 300 baris pertama. Ekspor memuat semuanya.</p>' : ''}`;
  }
  const lappiutang = () => lapHal('piutang'), lapuang = () => lapHal('uang'), lapstok = () => lapHal('stok');

  /* ================= LAPORAN KEUANGAN ================= */
  const KATEGORI = ['Gaji', 'Transportasi', 'Listrik dan air', 'Sewa', 'Makan dan minum', 'Perlengkapan', 'Lainnya'];
  function hitungKeu(tk, r) { const a = AJ.notaPeriode(tk, r.dari, r.sampai), by = semuaDi('Biaya', tk).filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai).sort((x, y) => x.tanggal < y.tanggal ? 1 : -1); return { k: AJ.rekapNota(a), b: AJ.rekapBayar(tk, r.dari, r.sampai), by, biaya: by.reduce((s, x) => s + x.nominal, 0), m: perMetode(tk, r.dari, r.sampai), p: AJ.piutang(tk, r.dari, r.sampai).total, tanpaMd: a.some(n => n.items.some(i => !i.md)) }; }
  function lapKeu() {
    const f = S.keu, r = D.rentang(f.mode, f.tgl), x = hitungKeu(H.tokoAktif(), r), fe = lihatFee();
    return { judul: 'Laporan Keuangan', r, kolom: [['Keterangan', 'teks'], ['Jumlah', 'uang']], kaki: null, baris: [['Omzet (total penjualan)', x.k.jual], ...(fe ? [['Modal barang terjual', x.k.jual - x.k.fee], ['Fee (laba kotor)', x.k.fee]] : []), ['Biaya operasional', x.biaya], ...(fe ? [['Laba bersih', x.k.fee - x.biaya]] : []), ...x.m.map(m => ['Penerimaan ' + m[0], m[1]]), ['Total penerimaan kas', x.b.total], ['Kas setelah biaya', x.b.total - x.biaya], ['Transfer dan QRIS menunggu verifikasi', x.b.trfTunggu], ['Cek/Giro belum cair', x.b.giroTunggu], ['Total piutang sampai akhir periode', x.p]] };
  }
  function keuangan() {
    const f = S.keu, tk = H.tokoAktif(), r = D.rentang(f.mode, f.tgl), x = hitungKeu(tk, r), fe = lihatFee(), br = (j, v, k, ket) => `<div class="${k || ''}"><dt>${j}${ket ? `<small>${ket}</small>` : ''}</dt><dd class="${v < 0 ? 'min' : ''}">${F.rp(v)}</dd></div>`;
    return D.kepala('Laporan Keuangan', `${esc(tk ? namaToko(tk) : 'Semua toko')}, ${r.teks}`, D.btnEkspor('keuangan') + btn('biaya-form', 'Catat biaya', { k: 'utama', i: 'biaya' })) + `<div class="alat">${D.pilihan('s-keu', 'Periode', [['hari', 'Harian'], ['bulan', 'Bulanan'], ['tahun', 'Tahunan']], f.mode)}<div data-saring="keu">${D.pilihPeriode(f.mode, f.tgl, r)}</div></div>
      <div class="grafik2">${papan(fe ? 'Laba rugi' : 'Penjualan dan biaya', `<dl class="neraca">${br('Omzet', x.k.jual, '', 'Total penjualan, sudah dibayar maupun belum')}${fe ? br('Modal barang terjual', x.k.fee - x.k.jual) + br('Fee (laba kotor)', x.k.fee, 'garis') : ''}${br('Biaya operasional', -x.biaya)}${fe ? br('Laba bersih', x.k.fee - x.biaya, 'akhirnya') : ''}</dl>${fe && x.tanpaMd ? '<p class="soal rugi">Ada barang yang modalnya belum diisi, jadi laba terlihat lebih besar dari sebenarnya.</p>' : ''}${fe && AJ.atur('modeFee') === 'DOKUMEN' ? '<p class="soal">Rumus Fee "persis dokumen" menghitung Kg dua kali, jadi laba di sini tidak dapat dipakai.</p>' : ''}`)}
        ${papan('Penerimaan kas', `<dl class="neraca">${x.m.map(m => br(m[0], m[1])).join('')}${br('Total diterima', x.b.total, 'garis')}${br('Biaya operasional', -x.biaya)}${br('Kas setelah biaya', x.b.total - x.biaya, 'akhirnya')}</dl><p class="redup kecilt">Menurut tanggal bayar, termasuk pelunasan nota lama.</p>`)}
        ${papan('Belum diterima', `<dl class="neraca">${br('Transfer dan QRIS menunggu verifikasi', x.b.trfTunggu)}${br('Transfer ditolak', x.b.trfBelum)}${br('Cek/Giro belum cair', x.b.giroTunggu)}${br('Total piutang', x.p, 'akhirnya', 'Sampai akhir periode')}</dl>`)}
        ${papan('Biaya operasional', x.by.length ? `<ul class="pantau">${x.by.slice(0, 40).map(b => `<li><span><b>${esc(b.kategori)}</b><small>${F.tglPdk(b.tanggal)}${b.keterangan ? ', ' + esc(b.keterangan) : ''}${!tk ? ', ' + esc(namaToko(b.tokoId)) : ''}</small></span><strong>${F.rp(b.nominal)}</strong>${b.lokal ? '<small>Belum terkirim</small>' : `<button type="button" class="btn kecil polos" data-aksi="biaya-hapus" data-id="${b.id}" aria-label="Hapus biaya ${esc(b.kategori)}">${ikon('tutup')}</button>`}</li>`).join('')}</ul>${x.by.length > 40 ? `<p class="redup">40 dari ${x.by.length} biaya.</p>` : ''}` : UI.kosong('Belum ada biaya pada periode ini.', btn('biaya-form', 'Catat biaya', { i: 'input' })))}</div>`;
  }

  /* ================= DAFTAR PENJUALAN (tabel ringkas) ================= */
  const KOL9 = [['No. transaksi', 'teks'], ['Tanggal', 'tgl'], ['Pelanggan', 'teks'], ['Toko', 'teks'], ['Berat (Kg)', 'kg'], ['Total penjualan', 'uang'], ['Dibayar', 'uang'], ['Sisa piutang', 'uang'], ['Status', 'teks']];
  function tabel9(a, semua) {
    const k = AJ.rekapNota(semua);
    return tabel([...KOL9.map(x => [x[0], ['uang', 'kg'].includes(x[1]) ? 'r' : '']), ['']], a.slice().map(n => ({ attr: ` data-aksi="nota" data-id="${n.id}" tabindex="0"`, sel: [`<b>${esc(n.kode)}</b>`, F.tgl(n.tanggal), esc(n.nama), esc(namaToko(n.tokoId)), F.num(n.kg), `<b>${F.rp(n.hargaJual)}</b>`, F.rp(n.hargaJual - n.sisa), `<span class="${n.sisa > 0 ? 'min' : ''}">${F.rp(n.sisa)}</span>`, badge(UI.statusNota(n)), `<button type="button" class="btn kecil polos" data-aksi="nota-cetak" data-id="${n.id}" aria-label="Cetak nota ${esc(n.kode)}" title="Cetak nota">${ikon('cetak')}</button>`] })), { id: 't9', kosong: 'Tidak ada transaksi yang cocok.', kaki: ['Total', '', '', '', F.num(k.kg), F.rp(k.jual), F.rp(k.jual - k.sisa), F.rp(k.sisa), '', ''] });
  }
  /** Data untuk tombol Excel, PDF, dan Cetak di halaman yang sedang dibuka. */
  function untukEkspor(j) {
    const tk = H.tokoAktif(), f = S.lap, dr = x => ({ dari: x.dari, sampai: x.sampai, teks: F.tglPjg(x.dari) + ' - ' + F.tglPjg(x.sampai) }); let l, r;
    if (j === 'keuangan') { l = lapKeu(); r = l.r; }
    else if (j === 'data') { const a = D.saringData(), k = AJ.rekapNota(a); r = dr(S.data); l = { judul: 'Riwayat Penjualan', kolom: KOL9, baris: a.map(n => [n.kode, n.tanggal, n.nama, namaToko(n.tokoId), n.kg, n.hargaJual, n.hargaJual - n.sisa, n.sisa, UI.JUDUL(UI.statusNota(n))]), kaki: a.length ? ['Total', '', '', '', k.kg, k.jual, k.jual - k.sisa, k.sisa, ''] : null }; }
    else if (j === 'fee') { r = dr(S.fee); l = tabelFee(S.fee.v, AJ.notaPeriode(tk, r.dari, r.sampai)); }
    else { r = S.hal === 'stok' ? dr(S.stk) : D.rentang(f.jenis === 'pelanggan' ? 'bulanan' : f.jenis, f.tgl, f); l = lapTabel(j, tk, r); if (j === 'piutang') r = { teks: 'Per ' + F.tglPjg(AJ.kini()) }; }
    return Object.assign({ toko: tk ? namaToko(tk) : 'Semua Toko', periode: r.teks }, l);
  }

  /* ================= PENCARIAN CEPAT ================= */
  function hasilCari(q, menu) {
    q = q.trim().toLowerCase(); const tk = H.tokoAktif(), c = (...x) => x.join(' ').toLowerCase().includes(q), baris = (i, j, k, a) => `<button type="button" role="option" aria-selected="false" ${a}>${ikon(i)}<span><b>${j}</b><small>${k}</small></span></button>`, m = menu.filter(x => !q || c(x[1])).slice(0, q ? 4 : 8).map(x => baris(x[2], x[1], x[3], `data-aksi="buka" data-n="${x[0]}"`)); if (!q) return m.join('');
    const p = [...AJ.hitung().pel.values()].filter(x => (!tk || x.p.tokoId === tk) && c(x.p.nama, x.p.telepon)).slice(0, 5).map(x => baris('pelanggan', esc(x.p.nama), x.jalan > 0 ? 'Utang ' + F.rp(x.jalan) : 'Tidak ada utang', `data-aksi="profil" data-id="${x.p.id}"`));
    const n = AJ.hitung().nota.filter(x => (!tk || x.tokoId === tk) && c(x.kode, x.nama)).slice(-5).reverse().map(x => baris('data', `${esc(x.kode)}, ${esc(x.nama)}`, `${F.tglPdk(x.tanggal)}, ${F.rp(x.hargaJual)}`, `data-aksi="nota" data-id="${x.id}"`));
    const b = AJ.semua('Barang').filter(x => c(x.nama, x.kode || '')).slice(0, 4).map(x => baris('stok', esc(x.nama), 'Stok ' + F.num(AJ.stokKini(tk, x.id)) + ' Kg', 'data-aksi="buka" data-n="stok"'));
    return [...p, ...n, ...b, ...m].join('') || UI.kosong('Tidak ditemukan. Coba nama pelanggan atau nomor transaksi.');
  }

  Object.assign(H, { analisis, lappiutang, lapuang, lapstok, beranda, pelanggan, profil, fee, laporan, keuangan, mutasi, tabel9, untukEkspor, hasilCari, lihatFee, KATEGORI });
})();
