/* Isi setiap halaman. Setiap fungsi mengembalikan HTML dari data di memori. */
(function () {
  'use strict';
  const { F, ST, FINAL } = AJ, { esc, ikon, badge, tabel, kartu, isian, namaToko, METODE } = UI;
  const S = window.S = {
    hal: '', toko: '', user: null,
    dash: { mode: 'bulan', tgl: AJ.kini() }, data: { dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), cari: '', status: '', n: 1 },
    lap: { jenis: 'bulanan', tgl: AJ.kini(), dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), pel: '' }, byr: { dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), metode: '', status: '', cari: '', n: 1 },
    piu: { cari: '', saja: '1', n: 1 } , ver: { status: 'antre', cari: '', n: 1 }, stk: { dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), n: 1 }, brg: { cari: '', saja: '1' }, audit: null, draf: null
  };
  const pemilik = () => S.user.role === 'superadmin';
  /** Mode kelola semua toko: hanya pemilik, dan saat memilih toko lain atau Semua toko di bilah atas. */
  const sa = () => pemilik() && !!S.kelola;
  const pusat = () => !sa() && !!(AJ.ambil('Toko', S.user.tokoId) || {}).pusat;
  const tokoAktif = () => sa() ? S.toko : S.user.tokoId;
  const daftarToko = semua => AJ.semua('Toko').filter(t => semua || t.aktif).sort((a, b) => a.kode < b.kode ? -1 : 1);
  const gabung = () => sa() && !S.toko;
  const cari = (s, ...a) => !s || a.join(' ').toLowerCase().includes(s.toLowerCase().trim());
  const kepala = (j, ket, aksi) => `<div class="kepala"><div><h1>${j}</h1>${ket ? `<p>${ket}</p>` : ''}</div>${aksi ? `<div class="aksi">${aksi}</div>` : ''}</div>`;
  const saring = (id, isi) => `<div class="saring" data-saring="${id}">${isi}</div>`;
  const inTgl = (k, v, l) => `<label><span>${l}</span>${UI.tgl(v, { id: 's-' + k, k, maks: AJ.kini() })}</label>`;
  const inPil = (k, v, l, a) => `<label><span>${l}</span><select id="s-${k}" data-k="${k}">${a.map(x => `<option value="${esc(x[0])}" ${x[0] === v ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>`;
  const inCari = (v, c) => `<label class="cari"><span>Cari</span>${ikon('cari')}<input type="search" id="s-cari" data-k="cari" value="${esc(v)}" placeholder="${c}" autocomplete="off"></label>`;
  const btn = (aksi, teks, o) => { o = o || {}; return `<button type="button" class="btn ${o.k || ''}" data-aksi="${aksi}" ${o.id ? `data-id="${o.id}"` : ''} ${o.n ? `data-n="${o.n}"` : ''}>${o.i ? ikon(o.i) : ''}${teks}</button>`; };

  /* ================= PERIODE ================= */
  function rentang(mode, t, x) {
    if (mode === 'hari' || mode === 'harian') return { dari: t, sampai: t, teks: F.hari(t) + ', ' + F.tglPjg(t) };
    if (mode === 'mingguan') { const g = (new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7, a = AJ.geser(t, -g), b = AJ.geser(a, 6); return { dari: a, sampai: b, teks: F.tglPjg(a) + ' - ' + F.tglPjg(b) }; }
    if (mode === 'bulan' || mode === 'bulanan') return { dari: t.slice(0, 8) + '01', sampai: AJ.akhirBulan(t), teks: F.BULAN[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4) };
    if (mode === 'pelanggan') return { dari: x.dari, sampai: x.sampai, teks: F.tglPjg(x.dari) + ' - ' + F.tglPjg(x.sampai) };
    return { dari: t.slice(0, 4) + '-01-01', sampai: t.slice(0, 4) + '-12-31', teks: 'Tahun ' + t.slice(0, 4) };
  }
  function geserPeriode(mode, t, n) {
    if (/^hari/.test(mode)) t = AJ.geser(t, n); else if (mode === 'mingguan') t = AJ.geser(t, n * 7);
    else if (/^bulan/.test(mode)) { const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1 + n, 1)); t = d.toISOString().slice(0, 10); } else t = (+t.slice(0, 4) + n) + t.slice(4, 8) + '01';
    return t > AJ.kini() ? AJ.kini() : t;
  }
  const pilihPeriode = (mode, t, r) => `<div class="periode"><button class="btn" data-aksi="geser" data-n="-1" aria-label="Periode sebelumnya">${ikon('kiri')}</button><strong>${r.teks}</strong><button class="btn" data-aksi="geser" data-n="1" ${r.sampai >= AJ.kini() ? 'disabled' : ''} aria-label="Periode berikutnya">${ikon('kanan')}</button>${UI.tgl(t, { id: 's-tgl', k: 'tgl', maks: AJ.kini(), aria: 'Pilih tanggal, sekarang ' + F.tglPjg(t) })}</div>`;
  const segmen = (aksi, a, v) => `<div class="segmen" role="group">${a.map(x => `<button data-aksi="${aksi}" data-n="${x[0]}" class="${x[0] === v ? 'on' : ''}" aria-pressed="${x[0] === v}">${x[1]}</button>`).join('')}</div>`;

  /* ================= DASHBOARD ================= */
  const NAVY = '#2A5BA8', EMAS = '#D29A22';
  function dashboard() {
    const tk = tokoAktif(), hr = AJ.kini(), r = rentang(S.dash.mode, S.dash.tgl), a = AJ.notaPeriode(tk, r.dari, r.sampai), rk = AJ.rekapNota(a), b = AJ.rekapBayar(tk, r.dari, r.sampai), p = AJ.piutang(tk, r.dari, r.sampai);
    const hari = AJ.rekapNota(AJ.notaPeriode(tk, hr, hr)), bl = AJ.rekapNota(AJ.notaPeriode(tk, hr.slice(0, 8) + '01', hr)), stok = AJ.stokKini(tk);
    const tipis = daftarToko().filter(t => !tk || t.id === tk).flatMap(t => AJ.stokTipis(t).map(x => ({ t, x })));
    const ym = S.dash.tgl.slice(0, 7), th = ym.slice(0, 4), nh = +AJ.akhirBulan(ym).slice(8), tgl = [...Array(nh)].map((_, i) => ym + '-' + String(i + 1).padStart(2, '0'));
    const perHari = {}, perBulan = {}; AJ.notaPeriode(tk, th + '-01-01', th + '-12-31').forEach(n => { perHari[n.tanggal] = (perHari[n.tanggal] || 0) + n.hargaJual; const m = +n.tanggal.slice(5, 7) - 1, q = perBulan[m] || (perBulan[m] = { jual: 0, sisa: 0 }); q.jual += n.hargaJual; q.sisa += n.sisa; });
    const terima = Array(12).fill(0); AJ.semua('Pembayaran').forEach(x => { if (FINAL.has(x.status) && (!tk || x.tokoId === tk) && x.tanggal.slice(0, 4) === th) terima[+x.tanggal.slice(5, 7) - 1] += x.nominal; });
    const ak = {}, seri = []; AJ.hitung().gerak.forEach(g => { if ((!tk || g.tokoId === tk) && g.tanggal < tgl[0]) ak[g.kunci] = g.akhir; });
    const gb = {}; AJ.hitung().gerak.forEach(g => { if ((!tk || g.tokoId === tk) && g.tanggal.slice(0, 7) === ym) (gb[g.tanggal] = gb[g.tanggal] || []).push(g); });
    tgl.forEach(t => { (gb[t] || []).forEach(g => { ak[g.kunci] = g.akhir; }); seri.push(t > hr ? null : AJ.bulat(Object.values(ak).reduce((x, y) => x + y, 0))); });
    const bln = F.BULAN.map(x => x.slice(0, 3)), lh = tgl.map(t => String(+t.slice(8))), jh = tgl.map(F.tglPjg), jb = F.BULAN.map(x => x + ' ' + th);
    const kecilKg = v => v >= 1000 ? F.num(Math.round(v / 100) / 10) + ' rb' : F.num(v);
    const g = (j, o) => `<section class="papan"><header><h2>${j}</h2></header>${UI.grafik(Object.assign({ nama: j, fmt: F.ringkas, fmtPenuh: F.rp }, o))}</section>`;
    const antre = AJ.semua('Pembayaran').filter(x => x.metode === 'TRANSFER' && x.status === ST.TUNGGU && (!tk || x.tokoId === tk)).length;
    return kepala('Grafik Penjualan', gabung() ? 'Seluruh toko' : esc(namaToko(tk)), '') +
      tipis.map(({ t, x }) => `<div class="ingat">${ikon('stok')}<span>Stok ${AJ.banyakBarang() ? esc(x.barang.nama) + ' di ' : ''}<b>${esc(t.nama)}</b> menipis: tersisa ${F.kg(x.stok)} Kg (batas ${F.num(t.stokMin)} Kg).</span>${btn('buka', 'Lihat stok', { n: 'stok' })}</div>`).join('') +
      (sa() && antre ? `<div class="ingat">${ikon('verifikasi')}<span><b>${antre} transfer</b> menunggu verifikasi.</span>${btn('buka', 'Verifikasi', { n: 'verifikasi' })}</div>` : '') +
      `<div class="stats dua">${kartu('Penjualan hari ini', F.rp(hari.jual), { kelas: 'besar', ket: hari.nota + ' nota, ' + F.kg(hari.kg) + ' Kg' })}${kartu('Penjualan bulan ini', F.rp(bl.jual), { kelas: 'besar', ket: bl.nota + ' nota, ' + F.kg(bl.kg) + ' Kg' })}${kartu('Total stok tersedia', F.kg(stok) + ' Kg', { kelas: 'besar', ket: gabung() ? 'Seluruh toko, saat ini' : 'Saat ini' })}</div>` +
      `<div class="barper">${segmen('dash-mode', [['hari', 'Harian'], ['bulan', 'Bulanan'], ['tahun', 'Tahunan']], S.dash.mode)}<div data-saring="dash">${pilihPeriode(S.dash.mode, S.dash.tgl, r)}</div></div>` +
      `<div class="stats">${kartu('Total penjualan', F.rp(rk.jual), { ket: rk.nota + ' nota' })}${Hal.lihatFee() ? kartu('Total Fee', F.rp(rk.fee)) : ''}${kartu('Barang terjual', F.kg(rk.kg) + ' Kg')}${kartu('Pembayaran diterima', F.rp(b.total), { ket: 'Menurut tanggal bayar' })}
        ${kartu('Tunai', F.rp(b.cash))}${kartu('Transfer terverifikasi', F.rp(b.trf))}${kartu('Cek/Giro sudah cair', F.rp(b.giro), { ket: b.giroTunggu ? 'Belum cair ' + F.rp(b.giroTunggu) : '' })}${kartu('Transfer menunggu verifikasi', F.rp(b.trfTunggu), { kelas: b.trfTunggu ? 'kuning' : '' })}
        ${kartu('Transfer ditolak', F.rp(b.trfBelum), { kelas: b.trfBelum ? 'merah' : '' })}${kartu('Total piutang', F.rp(p.total), { kelas: p.total ? 'merah' : '', ket: 'Sampai akhir periode' })}${kartu('Sisa nota lama', F.rp(p.lama), { ket: 'Nota sebelum periode' })}</div>` +
      (gabung() ? `<section class="kartu rapat"><h2>Per toko, ${r.teks}</h2>${perToko(r)}</section>` : '') +
      `<div class="grafik2">${g('Penjualan harian, ' + F.BULAN[+ym.slice(5) - 1] + ' ' + th, { label: lh, judul: jh, seri: [{ nama: 'Penjualan', warna: NAVY, nilai: tgl.map(t => perHari[t] || 0) }] })}
        ${g('Penjualan bulanan, ' + th, { label: bln, judul: jb, seri: [{ nama: 'Penjualan', warna: NAVY, nilai: bln.map((_, i) => (perBulan[i] || {}).jual || 0) }] })}
        ${g('Perkembangan stok (Kg), ' + F.BULAN[+ym.slice(5) - 1] + ' ' + th, { bentuk: 'garis', label: lh, judul: jh, fmt: kecilKg, fmtPenuh: v => v === null ? '-' : F.kg(v) + ' Kg', seri: [{ nama: 'Stok', warna: NAVY, nilai: seri }] })}
        ${g('Pembayaran dan piutang, ' + th, { label: bln, judul: jb, seri: [{ nama: 'Pembayaran diterima', warna: NAVY, nilai: terima }, { nama: 'Piutang dari nota bulan itu', warna: EMAS, nilai: bln.map((_, i) => (perBulan[i] || {}).sisa || 0) }] })}${Hal.analisis(tk, r)}</div>`;
  }
  function perToko(r) {
    const d = daftarToko(true).map(t => ({ t, k: AJ.rekapNota(AJ.notaPeriode(t.id, r.dari, r.sampai)), b: AJ.rekapBayar(t.id, r.dari, r.sampai), p: AJ.piutang(t.id, r.dari, r.sampai).total, s: AJ.stokKini(t.id) }));
    const j = f => d.reduce((a, x) => a + f(x), 0), kol = [x => x.k.jual, x => x.k.fee, x => x.b.cash, x => x.b.trf, x => x.b.trfTunggu, x => x.b.trfBelum, x => x.b.giro, x => x.p];
    return tabel([['Toko'], ['Penjualan', 'r'], ['Fee', 'r'], ['Tunai', 'r'], ['Transfer masuk', 'r'], ['Menunggu', 'r'], ['Ditolak', 'r'], ['Cek/Giro cair', 'r'], ['Piutang', 'r'], ['Terjual (Kg)', 'r'], ['Stok (Kg)', 'r']],
      d.map(x => ({ sel: [`<b>${esc(x.t.nama)}</b>`, ...kol.map(f => F.rp(f(x))), F.kg(x.k.kg), F.kg(x.s)] })), { id: 'pertoko', kaki: ['Total', ...kol.map(f => F.rp(j(f))), F.kg(j(x => x.k.kg)), F.kg(j(x => x.s))] });
  }

  const cid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  /* ================= DATA PENJUALAN ================= */
  const sempitLayar = () => matchMedia('(max-width:767px)').matches;
  const pilihanPer = () => { const t = AJ.kini(), bl = AJ.geser(t.slice(0, 8) + '01', -1); return [['hari', 'Hari ini', t, t], ['7', '7 hari terakhir', AJ.geser(t, -6), t], ['bulan', 'Bulan ini', t.slice(0, 8) + '01', t], ['lalu', 'Bulan lalu', bl.slice(0, 8) + '01', bl], ['tahun', 'Tahun ini', t.slice(0, 5) + '01-01', t]]; };
  /** Satu baris alat yang sama di semua daftar: cari, periode, lalu filter tambahan yang baru muncul bila dibutuhkan. */
  function alat(id, f, contoh, lain, aktif) {
    const per = 'dari' in f, a = pilihanPer(), k = per && a.find(x => x[2] === f.dari && x[3] === f.sampai), buka = !!S.saringBuka || (per && !k), isi = (per ? inTgl('dari', f.dari, 'Dari') + inTgl('sampai', f.sampai, 'Sampai') : '') + (lain || '');
    return `<div class="alat" data-saring="${id}">${contoh ? inCari(f.cari, contoh) : ''}${per ? `<label class="per"><span>Periode</span><select id="s-per">${a.map(x => `<option value="${x[0]}" ${k === x ? 'selected' : ''}>${x[1]}</option>`).join('')}<option value="x" ${k ? '' : 'selected'}>${k ? 'Pilih tanggal' : F.tglPdk(f.dari) + ' sampai ' + F.tglPdk(f.sampai)}</option></select></label>` : ''}${lain ? `<button type="button" class="btn ${aktif ? 'terpakai' : ''}" data-aksi="buka-saring" aria-expanded="${buka}">${ikon('saring')}Filter${aktif ? ' (1)' : ''}</button>` : ''}</div>${isi && buka ? `<div class="saring lanjutan" data-saring="${id}">${isi}</div>` : ''}`;
  }
  const btnEkspor = j => btn('excel', 'Excel', { i: 'excel', n: j }) + btn('pdf', 'PDF', { i: 'laporan', n: j }) + btn('cetak', 'Cetak', { i: 'cetak', n: j });
  function saringData() { const f = S.data; return AJ.notaPeriode(tokoAktif(), f.dari, f.sampai).filter(n => cari(f.cari, n.nama, n.kode) && (!f.status || UI.statusNota(n) === f.status) && (!gabung() || !f.toko || n.tokoId === f.toko)); }
  function data() {
    const f = S.data, a = saringData(), p = UI.halaman(a, f.n), v = innerWidth < 1024 ? 'daftar' : 'ringkas', k = AJ.rekapNota(a); f.n = p.hal; const balik = UI.halaman(a.slice().reverse(), f.n);
    return kepala('Riwayat Penjualan', `${a.length} transaksi, total <b>${F.rp(k.jual)}</b>${k.sisa ? `, belum dibayar <b class="min">${F.rp(k.sisa)}</b>` : ''}`, btn('excel', 'Ekspor Excel', { i: 'excel', n: 'data' }) + btn('buka', 'Transaksi Baru', { k: 'utama', n: 'input', i: 'input' })) +
      alat('data', f, 'Cari nama pelanggan atau nomor nota', (gabung() ? inPil('toko', f.toko || '', 'Toko', [['', 'Semua']].concat(daftarToko(true).map(t => [t.id, t.nama]))) : '') + inPil('status', f.status, 'Status', [['', 'Semua'], ['LUNAS', 'Lunas'], ['SEBAGIAN', 'Sebagian'], ['BELUM BAYAR', 'Belum bayar']]), f.status || f.toko) +
      `<section class="lembar1">${v === 'ringkas' ? Hal.tabel9(balik.isi, a) : UI.daftarNota(balik.isi.slice().reverse(), { toko: gabung(), kosong: 'Tidak ada transaksi yang cocok.' })}${UI.pager(p)}</section>`;
  }

  /* ================= STOK ================= */
  const JSTOK = { AWAL: 'Stok awal', MASUK: 'Barang masuk', KOREKSI: 'Koreksi', JUAL: 'Penjualan' };
  function stok() {
    const tk = tokoAktif(), f = S.stk, g = AJ.hitung().gerak.filter(x => (!tk || x.tokoId === tk) && x.tanggal >= f.dari && x.tanggal <= f.sampai), m = Hal.mutasi(tk, f.dari, f.sampai).sort((x, y) => x.b.nama < y.b.nama ? -1 : x.b.nama > y.b.nama ? 1 : 0), jm = k => AJ.bulat(m.reduce((s, x) => s + x[k], 0)), belum = tk && !AJ.semua('Stok').some(s => s.tokoId === tk && s.jenis === 'AWAL');
    const p = UI.halaman(g.slice().reverse(), f.n); f.n = p.hal;
    const kini = x => { const n = AJ.stokKini(x.tokoId, x.b.id), t = AJ.ambil('Toko', x.tokoId) || {}, b = AJ.batasStok(t, x.b); return badge(n <= 0 ? 'HABIS' : n <= b ? 'MENIPIS' : 'AMAN') + (b ? `<small>batas ${F.num(b)} Kg</small>` : ''); };
    return kepala('Stok Barang', `${gabung() ? 'Seluruh toko' : esc(namaToko(tk))}, tersedia <b>${F.num(AJ.stokKini(tk))} Kg</b>`, (belum ? btn('stok-form', 'Catat stok awal', { n: 'AWAL', k: 'utama', i: 'stok' }) : btn('stok-form', 'Barang masuk', { n: 'MASUK', k: 'utama', i: 'masuk' })) + btn('stok-form', 'Koreksi stok', { n: 'KOREKSI-', i: 'pena' }) + (pemilik() ? btn('barang-form', 'Barang baru', { i: 'input' }) : '')) +
      daftarToko().filter(t => !tk || t.id === tk).flatMap(t => AJ.stokTipis(t).map(x => ({ t, x }))).map(({ t, x }) => `<div class="ingat">${ikon('peringatan')}<span>Stok ${esc(x.barang.nama)} di <b>${esc(t.nama)}</b> ${x.stok > 0 ? 'menipis' : 'habis'}: ${F.num(x.stok)} Kg (batas ${F.num(AJ.batasStok(t, x.barang))} Kg).</span></div>`).join('') +
      alat('stk', f) +
      `<section class="kartu rapat"><h2>Stok per barang<span class="tombol">${btnEkspor('stok')}</span></h2>${tabel([['Barang'], ...(gabung() ? [['Toko']] : []), ['Stok awal (Kg)', 'r'], ['Masuk', 'r'], ['Koreksi', 'r'], ['Keluar', 'r'], ['Stok akhir (Kg)', 'r'], ['Keadaan']], m.map(x => ({ sel: [`<b>${esc(x.b.nama)}</b>${x.b.kode ? `<small>${esc(x.b.kode)}</small>` : ''}`, ...(gabung() ? [esc(namaToko(x.tokoId))] : []), F.num(x.awal), F.num(x.masuk), F.num(x.koreksi), F.num(x.keluar), `<b>${F.num(x.akhir)}</b>`, kini(x)] })), { id: 'stokb', kartu: 1, kosong: 'Belum ada barang.', kaki: m.length > 1 && ['Total', ...(gabung() ? [''] : []), ...['awal', 'masuk', 'koreksi', 'keluar', 'akhir'].map(k => F.num(jm(k))), ''] })}</section>` +
      `<section class="kartu rapat"><h2>Riwayat perubahan stok</h2>${tabel([['Tanggal'], ...(gabung() ? [['Toko']] : []), ...(AJ.banyakBarang() ? [['Barang']] : []), ['Jenis'], ['Stok awal', 'r'], ['Perubahan', 'r'], ['Stok akhir', 'r'], ['Keterangan'], ['Oleh'], ['']],
        p.isi.map(x => ({ sel: [F.tgl(x.tanggal), ...(gabung() ? [esc(namaToko(x.tokoId))] : []), ...(AJ.banyakBarang() ? [esc((AJ.ambil('Barang', x.barangId) || {}).nama)] : []), JSTOK[x.jenis], F.kg(x.awal), `<b class="${x.kg < 0 ? 'min' : 'plus'}">${x.kg > 0 ? '+' : ''}${F.kg(x.kg)}</b>`, F.kg(x.akhir), x.kode ? `<button class="tautan" data-aksi="nota" data-id="${x.id}">${esc(x.kode)}</button>` : esc(x.ket || '-'), esc(x.oleh), x.kode || x.id.startsWith('L:') ? '' : btn('stok-hapus', 'Hapus', { id: x.id, k: 'kecil polos merah' })] })), { id: 'gerak', kartu: 1, kosong: 'Belum ada pergerakan stok. Mulai dengan mencatat stok awal.' })}${UI.pager(p)}</section>`;
  }

  /* ================= PEMBAYARAN ================= */
  const infoBayar = b => [b.referensi, b.bank !== 'QRIS' && b.bank, b.jatuhTempo && 'jatuh tempo ' + F.tgl(b.jatuhTempo)].filter(Boolean).map(esc).join(', ') || '-';
  const aksiBayar = b => b.lokal ? '<small>Belum terkirim</small>' : [
    b.bukti ? btn('bukti', 'Bukti', { id: b.id, k: 'kecil' }) : '',
    b.metode === 'GIRO' && b.status === ST.GIRO ? btn('giro', 'Sudah cair', { id: b.id, n: 'SUDAH DICAIRKAN', k: 'kecil hijau' }) + btn('giro', 'Ditolak bank', { id: b.id, n: 'DITOLAK BANK', k: 'kecil' }) : '',
    b.metode === 'GIRO' && b.status !== ST.GIRO ? btn('giro', 'Batalkan status', { id: b.id, n: 'BELUM DICAIRKAN', k: 'kecil' }) : '',
    b.metode === 'TRANSFER' && b.status !== ST.MASUK ? btn('lengkapi', b.bukti || b.referensi ? 'Ubah bukti' : 'Lengkapi bukti', { id: b.id, k: 'kecil' }) : '',
    pemilik() || !(b.status === ST.MASUK || b.status === ST.CAIR) ? btn('bayar-hapus', 'Hapus', { id: b.id, k: 'kecil polos merah' }) : ''].join('');
  /** Uang masuk di HP: satu baris per pembayaran, ketuk untuk membuka notanya. */
  function daftarBayar(a) {
    if (!a.length) return UI.kosong('Tidak ada pembayaran yang cocok.');
    const W = { DITERIMA: 'lunas', [ST.MASUK]: 'lunas', [ST.CAIR]: 'lunas', [ST.BELUM]: 'belum', [ST.TOLAK]: 'belum' }, G = { Tunai: 'bayar', Transfer: 'transfer', QRIS: 'qris', 'Cek/Giro': 'laporan' }; let h = '';
    return `<div class="dnota">${a.map(b => { const j = b.tanggal === h ? '' : `<h3><span>${b.tanggal === AJ.kini() ? 'Hari ini' : F.hari(b.tanggal) + ', ' + F.tglPjg(b.tanggal)}</span></h3>`, m = UI.metode(b), isi = `<i class="${W[b.status] || 'sebagian'}">${ikon(G[m])}</i><span><b>${esc(b.pelanggan)}</b><small>${m}, ${b.transaksiId ? esc(b.kode) : 'nota lama'}</small></span><span class="kn"><b>${F.rp(b.nominal)}</b><small class="${W[b.status] === 'lunas' ? 'plus' : W[b.status] ? 'min' : ''}">${UI.JUDUL(b.status)}</small></span>`; h = b.tanggal; return j + (b.transaksiId ? `<button type="button" data-aksi="nota" data-id="${b.transaksiId}">${isi}</button>` : `<div class="brsbayar">${isi}</div><div class="tombol">${aksiBayar(b)}</div>`); }).join('')}</div>`;
  }
  /** Uang Masuk = hanya yang sudah diterima. Riwayat = semua pembayaran beserta statusnya. */
  const riwayat = () => bayar(true);
  function bayar(semua) {
    const tk = tokoAktif(), f = S.byr, r = AJ.rekapBayar(tk, f.dari, f.sampai);
    const a = AJ.semua('Pembayaran').filter(b => (!tk || b.tokoId === tk) && b.tanggal >= f.dari && b.tanggal <= f.sampai && (!f.metode || (f.metode === 'QRIS' ? b.bank === 'QRIS' : b.metode === f.metode && b.bank !== 'QRIS')) && (semua ? !f.status || b.status === f.status : FINAL.has(b.status)) && cari(f.cari, b.pelanggan, b.kode, b.referensi)).sort((x, y) => x.tanggal < y.tanggal ? 1 : x.tanggal > y.tanggal ? -1 : x.dibuat < y.dibuat ? 1 : -1);
    const p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala(semua ? 'Riwayat Pembayaran' : 'Uang Masuk', semua ? 'Semua pembayaran, termasuk yang menunggu dan ditolak' : `${gabung() ? 'Seluruh toko' : esc(namaToko(tk))}, diterima <b>${F.rp(r.total)}</b>`, btn('bayar-form', 'Catat pembayaran', { k: 'utama', i: 'input' })) +
      alat('byr', f, 'Cari nama, nomor nota, atau referensi', inPil('metode', f.metode, 'Metode', [['', 'Semua'], ['CASH', 'Tunai (Cash)'], ['TRANSFER', 'Transfer'], ['QRIS', 'QRIS'], ['GIRO', 'Cek/Giro']]) + (!semua ? '' : inPil('status', f.status, 'Status', [['', 'Semua']].concat(Object.values(ST).map(s => [s, UI.JUDUL(s)])))), f.metode || (semua && f.status)) +
      `<div class="stats empat">${semua ? kartu('Sudah diterima', F.rp(r.total), { kelas: 'hijau' }) + kartu('Menunggu verifikasi', F.rp(r.trfTunggu), { kelas: r.trfTunggu ? 'kuning' : '' }) + kartu('Cek/Giro belum cair', F.rp(r.giroTunggu)) + kartu('Ditolak', F.rp(r.trfBelum + r.giroTolak), { kelas: r.trfBelum + r.giroTolak ? 'merah' : '' }) : kartu('Total uang masuk', F.rp(r.total), { kelas: 'hijau' }) + kartu('Tunai (Cash)', F.rp(r.cash)) + kartu('Transfer dan QRIS', F.rp(r.trf)) + kartu('Cek/Giro cair', F.rp(r.giro))}</div>` +
      (sempitLayar() ? `<section class="papan rapat">${daftarBayar(p.isi)}${UI.pager(p)}</section>` : '') + `<section class="kartu rapat bukanhp">${tabel([['Tanggal'], ...(gabung() ? [['Toko']] : []), ['Transaksi'], ['Pelanggan'], ['Metode'], ['Nominal', 'r'], ['Referensi'], ['Status'], ['Aksi']],
        p.isi.map(b => ({ sel: [F.tgl(b.tanggal), ...(gabung() ? [esc(namaToko(b.tokoId))] : []), b.transaksiId ? `<button class="tautan" data-aksi="nota" data-id="${b.transaksiId}">${esc(b.kode)}</button>` : 'Nota lama', esc(b.pelanggan), UI.metode(b), `<b>${F.rp(b.nominal)}</b>`, infoBayar(b), badge(b.status) + (b.alasan ? `<small class="alasan">${esc(b.alasan)}</small>` : ''), `<div class="tombol">${aksiBayar(b)}</div>`] })), { id: 'byr', kartu: 1, kosong: 'Tidak ada pembayaran yang cocok.' })}${UI.pager(p)}</section>`;
  }

  /* ================= PIUTANG ================= */
  function piutang() {
    if (!sa() || innerWidth < 1024) return utangMudah();
    const tk = tokoAktif(), f = S.piu, d = [...AJ.hitung().pel.values()].filter(c => !tk || c.p.tokoId === tk), tot = d.reduce((s, c) => s + c.jalan, 0), tg = d.reduce((s, c) => s + c.tunggu, 0);
    const a = d.filter(c => cari(f.cari, c.p.nama, c.p.telepon) && (!f.saja || c.jalan > 0)).sort((x, y) => y.jalan - x.jalan || (x.p.nama < y.p.nama ? -1 : 1)), p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala('Pembayaran Piutang', gabung() ? 'Seluruh toko' : esc(namaToko(tk)), btn('pel-form', 'Tambah pelanggan', { k: 'utama', i: 'input' })) +
      `<div class="stats">${kartu('Total piutang', F.rp(tot), { kelas: tot ? 'merah' : '' })}${kartu('Pelanggan berutang', String(d.filter(c => c.jalan > 0).length), { ket: 'dari ' + d.length + ' pelanggan' })}${kartu('Pembayaran belum final', F.rp(tg), { ket: 'Transfer dan giro yang ditunggu' })}</div>` +
      alat('piu', f, 'Cari nama atau telepon', inPil('saja', f.saja, 'Tampilkan', [['1', 'Yang masih berutang'], ['', 'Semua pelanggan']]), !f.saja) +
      `<section class="kartu rapat">${tabel([['Pelanggan'], ...(gabung() ? [['Toko']] : []), ['Nota', 'r'], ['Nota lama awal', 'r'], ['Total penjualan', 'r'], ['Sudah dibayar', 'r'], ['Belum final', 'r'], ['Total sisa', 'r'], ['Aksi']],
        p.isi.map(c => ({ sel: [`<b>${esc(c.p.nama)}</b>${c.p.telepon ? `<small>${esc(c.p.telepon)}</small>` : ''}`, ...(gabung() ? [esc(namaToko(c.p.tokoId))] : []), String(c.nota), F.rp(c.p.saldoAwal), F.rp(c.jual), F.rp(c.bayar), F.rp(c.tunggu), `<b class="${c.jalan > 0 ? 'min' : ''}">${F.rp(c.jalan)}</b>`, `<div class="tombol">${c.jalan > 0 ? btn('bayar-form', 'Bayar', { id: c.p.id, k: 'kecil hijau' }) : ''}${btn('profil', 'Rincian', { id: c.p.id, k: 'kecil' })}${btn('pel-form', 'Ubah', { id: c.p.id, k: 'kecil' })}</div>`] })), { id: 'piu', kartu: 1, kosong: f.saja ? 'Tidak ada pelanggan yang berutang.' : 'Belum ada pelanggan.' })}${UI.pager(p)}</section>`;
  }

  /* ================= LAPORAN ================= */
  function isiLaporan() {
    const f = S.lap, tk = tokoAktif(), r = rentang(f.jenis, f.tgl, f); let a = AJ.notaPeriode(tk, r.dari, r.sampai);
    if (f.jenis === 'pelanggan') a = a.filter(n => !f.pel || n.pelangganId === f.pel);
    const k = AJ.rekapNota(a), ids = f.jenis === 'pelanggan' && f.pel ? f.pel : '', pb = AJ.semua('Pembayaran').filter(b => FINAL.has(b.status) && (!tk || b.tokoId === tk) && b.tanggal >= r.dari && b.tanggal <= r.sampai && (!ids || b.pelangganId === ids)), jm = m => pb.reduce((s, b) => s + (!m || b.metode === m ? b.nominal : 0), 0);
    const p = ids ? (() => { const c = AJ.hitung().pel.get(ids), pr = a.reduce((s, n) => s + n.sisa, 0), sesudah = AJ.hitung().nota.filter(n => n.pelangganId === ids && n.tanggal > r.sampai).reduce((s, n) => s + n.sisa, 0); return { total: c.jalan - sesudah, lama: c.jalan - sesudah - pr }; })() : AJ.piutang(tk, r.dari, r.sampai);
    const g = AJ.hitung().gerak.filter(x => !tk || x.tokoId === tk), awal = AJ.bulat(g.filter(x => x.tanggal < r.dari).reduce((s, x) => s + x.kg, 0)), masuk = AJ.bulat(g.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai && x.jenis !== 'JUAL').reduce((s, x) => s + x.kg, 0)), keluar = AJ.bulat(-g.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai && x.jenis === 'JUAL').reduce((s, x) => s + x.kg, 0));
    const rekap = [['Jumlah nota', k.nota, 'num'], ['Total penjualan', k.jual, 'uang'], ...(Hal.lihatFee() ? [['Total Fee', k.fee, 'uang']] : []), ['Barang terjual (Kg)', k.kg, 'kg'], ['Penerimaan tunai', jm('CASH'), 'uang'], ['Penerimaan transfer', jm('TRANSFER'), 'uang'], ['Penerimaan cek/giro', jm('GIRO'), 'uang'], ['Total penerimaan (menurut tanggal bayar)', jm(), 'uang'], ['Sisa nota periode ini', k.sisa, 'uang'], ['Sisa nota lama', p.lama, 'uang'], ['Total piutang', p.total, 'uang']];
    if (!ids) rekap.push(['Stok awal (Kg)', awal, 'kg'], ['Stok masuk dan koreksi (Kg)', masuk, 'kg'], ['Stok keluar (Kg)', keluar, 'kg'], ['Stok akhir (Kg)', AJ.bulat(awal + masuk - keluar), 'kg']);
    const nm = { harian: 'Laporan Penjualan Harian', mingguan: 'Laporan Penjualan Mingguan', bulanan: 'Laporan Penjualan Bulanan', tahunan: 'Laporan Penjualan Tahunan', pelanggan: 'Laporan Penjualan Pelanggan' }[f.jenis];
    const toko = tk ? namaToko(tk) : 'Semua Toko', lembar = tk ? [{ nama: toko, nota: a }] : daftarToko(true).map(t => ({ nama: t.nama, nota: a.filter(n => n.tokoId === t.id) })).filter(x => x.nota.length);
    if (ids) lembar.forEach(l => { l.nama += ' - ' + AJ.ambil('Pelanggan', ids).nama; });
    return { judul: nm, toko, periode: r.teks, lembar: lembar.length ? lembar : [{ nama: toko, nota: [] }], rekap, nota: a, r };
  }
  const pilihan = (id, l, a, v) => `<label class="per"><span>${l}</span><select id="${id}">${a.map(x => `<option value="${x[0]}" ${x[0] === v ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>`;
  const pilJenis = (v, pel) => pilihan('s-jenis', 'Periode', [['harian', 'Harian'], ['mingguan', 'Mingguan'], ['bulanan', 'Bulanan'], ['tahunan', 'Tahunan']].concat(pel ? [['pelanggan', 'Pelanggan tertentu']] : []), v);
  function lapPenjualan(pil) {
    const f = S.lap, l = isiLaporan(), tk = tokoAktif(), pel = AJ.semua('Pelanggan').filter(p => !tk || p.tokoId === tk).sort((a, b) => a.nama < b.nama ? -1 : 1);
    if (f.pel && !pel.some(p => p.id === f.pel)) { f.pel = ''; return lapPenjualan(pil); }
    let bulan = '';
    if (f.jenis === 'tahunan') { const m = F.BULAN.map((n, i) => { const x = f.tgl.slice(0, 5) + String(i + 1).padStart(2, '0'); return [n, AJ.rekapNota(l.nota.filter(q => q.tanggal.slice(0, 7) === x))]; }).filter(x => x[1].nota); bulan = m.length ? `<section class="kartu rapat"><h2>Ringkasan per bulan</h2>${tabel([['Bulan'], ['Nota', 'r'], ['Kg', 'r'], ['Penjualan', 'r'], ...(Hal.lihatFee() ? [['Fee', 'r']] : []), ['Sisa', 'r']], m.map(x => ({ sel: [x[0], String(x[1].nota), F.kg(x[1].kg), F.rp(x[1].jual), ...(Hal.lihatFee() ? [F.rp(x[1].fee)] : []), F.rp(x[1].sisa)] })), { id: 'bln' })}</section>` : ''; }
    const per = f.jenis === 'pelanggan' ? saring('lap', inPil('pel', f.pel, 'Pelanggan', [['', 'Semua pelanggan']].concat(pel.map(p => [p.id, p.nama + (gabung() ? ' (' + namaToko(p.tokoId) + ')' : '')]))) + inTgl('dari', f.dari, 'Dari') + inTgl('sampai', f.sampai, 'Sampai')) : `<div data-saring="lap">${pilihPeriode(f.jenis, f.tgl, l.r)}</div>`;
    const vw = f.tampil || (sempitLayar() ? 'daftar' : 'tabel'), maks = 200, tampil = l.nota.slice(0, maks), nl = k => (l.rekap.find(x => x[0] === k) || [])[1] || 0;
    return kepala('Laporan Penjualan', esc(l.toko) + ', ' + l.periode, btnEkspor('')) + `<div class="alat">${pil}${pilJenis(f.jenis, 1)}${per}</div>
      <div class="tigaangka empatangka"><div><span>Total penjualan</span><b>${F.rp(nl('Total penjualan'))}</b></div><div><span>Total penerimaan</span><b>${F.rp(nl('Total penerimaan (menurut tanggal bayar)'))}</b></div><div><span>Total piutang</span><b>${F.rp(nl('Total piutang'))}</b></div><div><span>Volume</span><b>${F.num(nl('Barang terjual (Kg)'))} Kg</b></div></div>
      <details class="rekap"><summary>Rekapitulasi lengkap</summary><dl>${l.rekap.map(x => `<div class="${/^Total (penjualan|piutang|pener)/.test(x[0]) ? 'tebal' : ''}"><dt>${x[0]}</dt><dd>${UI.fmt(x[2], x[1])}</dd></div>`).join('')}</dl></details>` + bulan +
      `<section class="kartu rapat"><h2>Rincian penjualan${segmen('tampil', [['daftar', 'Daftar'], ['tabel', '20 kolom']], vw)}</h2>${vw === 'daftar' ? UI.daftarNota(tampil, { toko: gabung() }) : UI.tabelNota(tampil, { semua: l.nota, toko: gabung() })}${l.nota.length > maks ? `<p class="redup tepi">Menampilkan ${maks} dari ${l.nota.length} baris. Ekspor Excel atau PDF memuat semuanya.</p>` : ''}</section>`;
  }

  /* ================= VERIFIKASI TRANSFER ================= */
  function verifikasi() {
    if (!sa()) return cekTransfer();
    const f = S.ver, semua = AJ.semua('Pembayaran').filter(b => b.metode === 'TRANSFER' && !b.lokal && (!sa() || !S.toko || b.tokoId === S.toko)), hit = s => semua.filter(b => b.status === s), jm = a => a.reduce((s, b) => s + b.nominal, 0);
    const tab = { antre: b => b.status === ST.TUNGGU, belum: b => b.status === ST.BELUM, periksa: b => b.status === ST.PERIKSA, masuk: b => b.status === ST.MASUK, semua: () => true };
    const a = semua.filter(b => tab[f.status](b) && cari(f.cari, b.pelanggan, b.kode, b.referensi, namaToko(b.tokoId), b.nominal)).sort((x, y) => (x.dibuat < y.dibuat ? -1 : 1) * (f.status === 'antre' ? 1 : -1)), p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala('Verifikasi Transfer', 'Cocokkan setiap transfer dengan mutasi rekening ' + esc(AJ.atur('perusahaan')) + (AJ.atur('rekening') ? ' (' + esc(AJ.atur('rekening')) + ')' : '')) +
      `<div class="stats">${kartu('Menunggu verifikasi', F.rp(jm(hit(ST.TUNGGU))), { ket: hit(ST.TUNGGU).length + ' transfer', kelas: 'kuning' })}${kartu('Ditolak', F.rp(jm(hit(ST.BELUM))), { ket: hit(ST.BELUM).length + ' transfer' })}${kartu('Perlu diperiksa', F.rp(jm(hit(ST.PERIKSA))), { ket: hit(ST.PERIKSA).length + ' transfer' })}${kartu('Terverifikasi', F.rp(jm(hit(ST.MASUK))), { ket: hit(ST.MASUK).length + ' transfer', kelas: 'hijau' })}</div>` +
      `<div class="barper">${segmen('ver-tab', [['antre', `Menunggu (${hit(ST.TUNGGU).length})`], ['belum', 'Ditolak'], ['periksa', 'Perlu diperiksa'], ['masuk', 'Terverifikasi'], ['semua', 'Riwayat semua']], f.status)}${saring('ver', inCari(f.cari, 'Nama, kode, toko, atau nominal'))}</div>` +
      `<section class="kartu rapat">${tabel([['No.'], ['Tanggal Transaksi'], ['Kode Transaksi'], ['Toko Asal'], ['Nama Pelanggan'], ['Nominal Transfer', 'r'], ['Bukti Transfer'], ['Nomor Referensi'], ['Status'], ['Aksi']], p.isi.map((b, i) => ({
        sel: [String(p.mulai + i + 1), F.tgl(b.tanggalTrx || b.tanggal) + (b.tanggalTrx !== b.tanggal && b.tanggalTrx ? `<small>dibayar ${F.tgl(b.tanggal)}</small>` : ''), esc(b.kode), esc(namaToko(b.tokoId)), esc(b.pelanggan), `<b>${F.rp(b.nominal)}</b>`, b.bukti ? btn('bukti', 'Lihat', { id: b.id, k: 'kecil' }) : '<span class="redup">Tidak ada</span>', (b.bank === 'QRIS' ? '<b>QRIS</b> ' : '') + esc(b.referensi || '-'),
          badge(b.status) + (b.verifikator ? `<small class="alasan">${esc(b.verifikator)}, ${F.waktu(b.waktuVerifikasi)}${b.alasan ? '<br>' + esc(b.alasan) : ''}</small>` : ''),
          `<div class="tombol">${b.status === ST.MASUK ? btn('ver', 'Koreksi', { id: b.id, n: 'PERIKSA', k: 'kecil' }) : btn('ver', 'SUDAH MASUK', { id: b.id, n: 'MASUK', k: 'kecil hijau' }) + (b.status === ST.BELUM ? '' : btn('ver', 'BELUM MASUK', { id: b.id, n: 'BELUM', k: 'kecil merahisi' })) + (b.status === ST.PERIKSA ? '' : btn('ver', 'Perlu diperiksa', { id: b.id, n: 'PERIKSA', k: 'kecil polos' }))}${btn('riwayat', 'Riwayat', { id: b.id, k: 'kecil polos' })}</div>`]
      })), { id: 'ver', kartu: 1, kosong: f.status === 'antre' ? 'Antrean kosong. Semua transfer sudah diperiksa.' : 'Tidak ada transfer pada daftar ini.' })}${UI.pager(p)}</section>`;
  }

  /* ================= TAMPILAN MUDAH UNTUK PETUGAS TOKO ================= */
  /** Data Barang, harga jual, dan modal dalam satu halaman. Karyawan hanya membaca. */
  function harga() {
    const f = S.brg, fe = Hal.lihatFee(), sy = pemilik(), a = AJ.semua('Barang').filter(b => cari(f.cari, b.nama, b.kode || '') && (f.saja === '' || (f.saja === '1' ? b.aktif : !b.aktif))).sort((x, y) => x.nama < y.nama ? -1 : 1), tk = tokoAktif(), kosong = '<em class="belum">Belum diisi</em>';
    const jr = [5, 18, 20].filter(k => +AJ.atur('isi' + k)).map(k => `${k}L = ${F.num(+AJ.atur('isi' + k))} Kg`).join(', ');
    return kepala('Barang dan Harga', sy ? 'Diisi sekali, lalu terisi otomatis di kasir semua toko.' : 'Harga diatur oleh pemilik.', sy ? btn('barang-form', 'Tambah barang', { i: 'input', k: 'utama' }) : '') +
      alat('brg', f, 'Cari nama atau kode barang', inPil('saja', f.saja, 'Tampilkan', [['1', 'Yang dijual'], ['0', 'Tidak dijual'], ['', 'Semua']]), f.saja !== '1') +
      `<section class="kartu rapat">${tabel([['Barang'], ['Kode'], ['Harga per Kg', 'r'], ...(fe ? [['Modal (MD) per Kg', 'r'], ['Fee per Kg', 'r']] : []), ['Stok', 'r'], ['Status'], ...(sy ? [['']] : [])], a.map(b => ({ sel: [`<b>${esc(b.nama)}</b>`, esc(b.kode || '-'), b.harga ? `<b>${F.rp(b.harga)}</b>` : kosong, ...(fe ? [b.md ? F.rp(b.md) : kosong, b.harga && b.md ? `<span class="${b.harga < b.md ? 'min' : 'plus'}">${F.rp(b.harga - b.md)}</span>` : '-'] : []), F.num(AJ.stokKini(tk, b.id)) + ' Kg', badge(b.aktif ? 'AKTIF' : 'NONAKTIF'), ...(sy ? [`<div class="tombol">${btn('barang-form', 'Ubah', { id: b.id, i: 'pena', k: 'kecil' })}</div>`] : [])] })), { id: 'brg', kartu: 1, kosong: 'Barang tidak ditemukan.' })}</section>
      <section class="papan"><header><h2>Isi jerigen</h2>${sy ? btn('isi-jerigen', jr ? 'Ubah' : 'Isi sekarang', { i: 'pena', k: 'kecil', n: '5' }) : ''}</header><p class="${jr ? '' : 'redup'}">${jr || 'Belum diatur. Setelah diisi, kasir cukup memilih 5L, 18L, atau 20L dan beratnya (Kg) terisi sendiri.'}</p></section>`;
  }
  function cekTransfer() {
    const f = S.ver, semua = AJ.semua('Pembayaran').filter(b => b.metode === 'TRANSFER' && !b.lokal), tab = { antre: [ST.TUNGGU], belum: [ST.BELUM, ST.PERIKSA], masuk: [ST.MASUK] }; if (!tab[f.status]) f.status = 'antre';
    const hit = k => semua.filter(b => tab[k].includes(b.status)).length, a = semua.filter(b => tab[f.status].includes(b.status) && cari(f.cari, b.pelanggan, b.kode, b.referensi, namaToko(b.tokoId), b.nominal)).sort((x, y) => (x.dibuat < y.dibuat ? -1 : 1) * (f.status === 'masuk' ? -1 : 1)), p = UI.halaman(a, f.n); f.n = p.hal;
    const br = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`;
    return kepala('Verifikasi Transfer', 'Buka mutasi rekening, lalu cocokkan satu per satu.') + `<div class="barper">${segmen('ver-tab', [['antre', `Menunggu (${hit('antre')})`], ['belum', `Ditolak (${hit('belum')})`], ['masuk', 'Terverifikasi']], f.status)}${f.status === 'masuk' || f.cari || a.length > 5 ? saring('ver', inCari(f.cari, 'Nama, kode, atau nominal')) : ''}</div>` +
      (p.isi.length ? `<div class="cekan">${p.isi.map(b => `<article class="kartu"><header><strong>${F.rp(b.nominal)}</strong>${badge(b.status)}</header><dl>${br('Dari', `<b>${esc(namaToko(b.tokoId))}</b>`)}${br('Pelanggan', `<b>${esc(b.pelanggan)}</b>`)}${br('Tanggal transaksi', F.tglPjg(b.tanggalTrx || b.tanggal))}${b.tanggalTrx && b.tanggalTrx !== b.tanggal ? br('Tanggal bayar', F.tglPjg(b.tanggal)) : ''}${br('Kode transaksi', esc(b.kode))}${b.bank === 'QRIS' ? br('Lewat', '<b>QRIS</b>') : ''}${br('No. referensi', esc(b.referensi || '-'))}${b.verifikator ? br('Dicek oleh', esc(b.verifikator) + '<br>' + F.waktu(b.waktuVerifikasi)) : ''}</dl>${b.alasan ? `<p class="catat">${esc(b.alasan)}</p>` : ''}
        ${b.bukti ? btn('bukti', 'Lihat foto bukti', { id: b.id, i: 'mata', k: 'lebar' }) : '<p class="redup tanpa">Toko tidak melampirkan foto bukti</p>'}
        ${b.status === ST.MASUK ? `<div class="tombol">${btn('ver', 'Salah tekan? Perbaiki', { id: b.id, n: 'PERIKSA', k: 'kecil polos' })}${btn('riwayat', 'Riwayat', { id: b.id, k: 'kecil polos' })}</div>` : `<p class="tanya">Uangnya sudah masuk rekening?</p><div class="yatidak ${b.status === ST.BELUM ? 'satu1' : ''}">${btn('ver', 'SUDAH MASUK', { id: b.id, n: 'MASUK', k: 'besar hijau', i: 'cek' })}${b.status === ST.BELUM ? '' : btn('ver', 'BELUM MASUK', { id: b.id, n: 'BELUM', k: 'besar merahisi', i: 'tutup' })}</div>`}</article>`).join('')}</div>${UI.pager(p)}`
        : `<section class="kartu">${UI.kosong(f.cari ? 'Tidak ada yang cocok.' : f.status === 'antre' ? 'Semua transfer sudah dicek.' : 'Belum ada transfer di sini.')}</section>`);
  }
  function utangMudah() {
    const f = S.piu, tk = tokoAktif(), d = [...AJ.hitung().pel.values()].filter(c => !tk || c.p.tokoId === tk), tot = d.reduce((s, c) => s + c.jalan, 0), a = d.filter(c => cari(f.cari, c.p.nama, c.p.telepon) && (!f.saja || c.jalan > 0)).sort((x, y) => y.jalan - x.jalan || (x.p.nama < y.p.nama ? -1 : 1)), p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala('Pembayaran Piutang', `Total <b class="min">${F.rp(tot)}</b> dari ${d.filter(c => c.jalan > 0).length} pelanggan`, btn('pel-form', 'Tambah pelanggan', { i: 'input' })) + alat('piu', f, 'Cari nama', inPil('saja', f.saja, 'Tampilkan', [['1', 'Yang punya utang'], ['', 'Semua pelanggan']]), !f.saja) +
      (p.isi.length ? `<div class="utangan">${p.isi.map(c => `<article class="kartu"><div><h3>${esc(c.p.nama)}</h3>${!tk ? `<small>${esc(namaToko(c.p.tokoId))}</small><br>` : ''}${c.tunggu ? `<small>${F.rp(c.tunggu)} sedang ditunggu (transfer atau giro)</small>` : ''}</div><strong class="${c.jalan > 0 ? 'min' : ''}">${c.jalan > 0 ? F.rp(c.jalan) : 'Lunas'}</strong><div class="tombol">${c.jalan > 0 ? btn('bayar-form', 'Terima bayar', { id: c.p.id, k: 'hijau' }) : ''}${btn('profil', 'Rincian', { id: c.p.id })}${btn('pel-form', 'Ubah', { id: c.p.id, k: 'polos' })}</div></article>`).join('')}</div>${UI.pager(p)}` : `<section class="kartu">${UI.kosong(f.cari ? 'Nama tidak ditemukan.' : 'Tidak ada pelanggan yang berutang.')}</section>`);
  }
  /* ================= PENGATURAN ================= */
  const tabelBarang = () => tabel([['Nama barang'], ['Harga per Kg', 'r'], ['Modal per Kg', 'r'], ['Isi tiap Jrg (Kg)', 'r'], ['Status'], ['']], AJ.semua('Barang').sort((a, b) => a.nama < b.nama ? -1 : 1).map(b => ({ sel: [`<b>${esc(b.nama)}</b>`, b.harga ? F.rp(b.harga) : '-', b.md ? F.rp(b.md) : '-', b.isi ? F.num(b.isi) : '-', badge(b.aktif ? 'AKTIF' : 'NONAKTIF'), btn('barang-form', 'Ubah', { id: b.id, k: 'kecil' })] })), { id: 'barang' });
  const ROLE = { superadmin: 'Pemilik', operator: 'Petugas Toko' };
  const akun = () => kepala('Profil Saya') + `<section class="kartu sempit"><p><b>${esc(S.user.nama)}</b><br><span class="redup">${esc(S.user.username)}, ${ROLE[S.user.role]}${S.user.tokoId ? ', ' + esc(namaToko(S.user.tokoId)) : ''}</span></p>${btn('sandi', 'Ganti kata sandi', { i: 'kunci' })} ${btn('keluar', 'Keluar', { i: 'keluar' })}</section><section class="kartu sempit"><h2>Pasang di layar utama</h2><p>Supaya mudah dibuka saat mati lampu, pasang aplikasi ini di HP atau komputer.</p>${window.AJPasang ? btn('pasang', 'Pasang sekarang', { k: 'utama', i: 'masuk' }) : '<p class="catat">Buka menu browser (titik tiga), lalu pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.</p>'}</section>`;
  const atr = {
      perusahaan() {
        const m = AJ.atur('modeFee');
        return `<form id="f-atur" class="kartu sempit"><h2>Perusahaan</h2>${isian('Nama perusahaan', 'perusahaan', { nilai: AJ.atur('perusahaan'), wajib: 1 })}${isian('Rekening pusat (tampil di Verifikasi Transfer)', 'rekening', { nilai: AJ.atur('rekening'), contoh: 'Nama bank dan pemilik rekening', ket: 'Terlihat oleh semua pengguna.' })}
        <h2>Rumus Fee</h2>${[['KG', 'Margin per Kg', 'Fee = Harga per Kg − Md per Kg. TTL Fee = Fee × Kg.'], ['NOTA', 'Nilai total nota', 'Fee = Harga Jual − Md total. TTL Fee = Fee, tidak dikali Kg lagi.'], ['DOKUMEN', 'Persis tertulis di dokumen', 'Fee = Harga Jual − Md. TTL Fee = Fee × Kg. Hati-hati: Kg terhitung dua kali.']].map(x => `<label class="radio"><input type="radio" name="modeFee" value="${x[0]}" ${m === x[0] ? 'checked' : ''}><span><b>${x[1]}</b><small>${x[2]}</small></span></label>`).join('')}
        <label class="cek"><input type="checkbox" name="terapkan"><span>Hitung ulang fee semua transaksi lama dengan rumus ini</span></label>
        <h2>Stok</h2><label class="cek"><input type="checkbox" name="stokMinus" ${AJ.atur('stokMinus') === '1' ? 'checked' : ''}><span>Izinkan penjualan walau stok tidak cukup</span></label>
        <h2>Kasir dan piutang</h2><div class="isian2">${isian('Sebutan wadah', 'wadah', { nilai: AJ.atur('wadah'), wajib: 1, maks: 15, ket: 'Tampil di kasir dan nota. Beratnya selalu dalam Kg (kilogram).' })}${isian('Piutang jatuh tempo (hari)', 'tempoPiutang', { angka: 'num', nilai: AJ.atur('tempoPiutang'), wajib: 1, ket: 'Dihitung sejak tanggal transaksi.' })}</div>
        <h2>Hak akses</h2><label class="cek"><input type="checkbox" name="feeKaryawan" ${AJ.atur('feeKaryawan') !== '0' ? 'checked' : ''}><span><b>Karyawan boleh melihat modal dan fee</b><br>Bila dimatikan, angkanya tidak dikirim ke akun karyawan. Fee tetap dihitung untuk pemilik dari halaman Barang dan Harga, jadi isi modalnya dulu.</span></label><footer><button class="btn utama">Simpan pengaturan</button></footer></form>`;
      },
      toko: () => `<section class="kartu rapat"><h2>Toko ${btn('toko-form', 'Tambah toko', { i: 'input', k: 'kecil' })}</h2>${tabel([['Kode'], ['Nama'], ['Alamat'], ['Stok minimum (Kg)', 'r'], ['Status'], ['']], daftarToko(true).map(t => ({ sel: [esc(t.kode), `<b>${esc(t.nama)}</b>${t.pusat ? '<small>Pusat penerimaan transfer</small>' : ''}`, esc(t.alamat || '-'), F.num(t.stokMin), badge(t.aktif ? 'AKTIF' : 'NONAKTIF'), btn('toko-form', 'Ubah', { id: t.id, k: 'kecil' })] })), { id: 'toko', kartu: 1 })}</section>`,
      pengguna: () => `<section class="kartu rapat"><h2>Pengguna ${btn('user-form', 'Tambah pengguna', { i: 'input', k: 'kecil' })}</h2>${tabel([['Nama'], ['Nama pengguna'], ['Role'], ['Toko'], ['Status'], ['']], AJ.semua('Pengguna').sort((a, b) => a.dibuat < b.dibuat ? -1 : 1).map(u => ({ sel: [`<b>${esc(u.nama)}</b>`, esc(u.username), (ROLE[u.role] || ROLE.operator) + (u.role === 'superadmin' ? '<small>semua kontrol, termasuk cek transfer</small>' : (AJ.ambil('Toko', u.tokoId) || {}).pusat ? '<small>termasuk cek transfer</small>' : ''), u.role !== 'superadmin' ? esc(namaToko(u.tokoId)) : 'Semua toko', badge(u.aktif ? 'AKTIF' : 'NONAKTIF'), `<div class="tombol">${btn('user-form', 'Ubah', { id: u.id, k: 'kecil' })}${u.id === S.user.id ? '' : btn('user-reset', 'Reset sandi', { id: u.id, k: 'kecil' })}</div>`] })), { id: 'user', kartu: 1 })}</section>`,
      aktivitas: () => S.audit ? `<section class="kartu rapat"><h2>500 aktivitas terakhir</h2>${tabel([['Waktu'], ['Pengguna'], ['Toko'], ['Aksi'], ['Objek'], ['Rincian']], S.audit.map(x => ({ sel: [F.waktu(x[0]), esc(x[1]), esc(x[3] ? namaToko(x[3]) : '-'), `<b>${esc(UI.JUDUL(x[4]))}</b>`, esc(x[5] || '-'), esc(x[6] || '-')] })), { id: 'audit', kartu: 1 })}</section>` : '<section class="kartu"><p class="redup">Memuat aktivitas…</p></section>'
  };
  const toko = () => kepala('Toko', 'Stok, pelanggan, dan akun setiap toko terpisah.') + atr.toko(), pengguna = () => kepala('Pengguna dan Hak Akses', 'Petugas toko hanya melihat data tokonya sendiri.') + atr.pengguna(), sistem = () => kepala('Pengaturan Sistem') + atr.perusahaan(), aktivitas = () => kepala('Riwayat Aktivitas') + atr.aktivitas();

  window.Hal = { dashboard, riwayat, data, tabelBarang, stok, bayar, piutang, verifikasi, harga, pemilik, akun, toko, pengguna, sistem, aktivitas, pusat, isiLaporan, geserPeriode, tokoAktif, daftarToko, sa, btn, aksiBayar, infoBayar, cid, ROLE,
    dalam: { kepala, saring, inTgl, inCari, inPil, cari, alat, pilihan, pilJenis, btnEkspor, segmen, pilihPeriode, rentang, lapPenjualan, saringData } };
})();
