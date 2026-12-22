/* Isi setiap halaman. Setiap fungsi mengembalikan HTML dari data di memori. */
(function () {
  'use strict';
  const { F, ST, FINAL } = AJ, { esc, ikon, badge, tabel, kartu, isian, namaToko, METODE } = UI;
  const S = window.S = {
    hal: '', toko: '', user: null,
    dash: { mode: 'bulan', tgl: AJ.kini() }, data: { dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), cari: '', status: '', n: 1 },
    lap: { jenis: 'harian', tgl: AJ.kini(), dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), pel: '' }, byr: { dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), metode: '', status: '', cari: '', n: 1 },
    piu: { cari: '', saja: '1', n: 1 } , ver: { status: 'antre', cari: '', n: 1 }, stk: { dari: AJ.kini().slice(0, 8) + '01', sampai: AJ.kini(), n: 1 }, atr: 'perusahaan', audit: null, draf: null
  };
  const sa = () => S.user.role === 'superadmin';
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
    const tipis = daftarToko().filter(t => (!tk || t.id === tk) && AJ.stokKini(t.id) <= t.stokMin && AJ.hitung().gerak.some(g => g.tokoId === t.id));
    const ym = S.dash.tgl.slice(0, 7), th = ym.slice(0, 4), nh = +AJ.akhirBulan(ym).slice(8), tgl = [...Array(nh)].map((_, i) => ym + '-' + String(i + 1).padStart(2, '0'));
    const perHari = {}, perBulan = {}; AJ.notaPeriode(tk, th + '-01-01', th + '-12-31').forEach(n => { perHari[n.tanggal] = (perHari[n.tanggal] || 0) + n.hargaJual; const m = +n.tanggal.slice(5, 7) - 1, q = perBulan[m] || (perBulan[m] = { jual: 0, sisa: 0 }); q.jual += n.hargaJual; q.sisa += n.sisa; });
    const terima = Array(12).fill(0); AJ.semua('Pembayaran').forEach(x => { if (FINAL.has(x.status) && (!tk || x.tokoId === tk) && x.tanggal.slice(0, 4) === th) terima[+x.tanggal.slice(5, 7) - 1] += x.nominal; });
    const ak = {}, seri = []; AJ.hitung().gerak.forEach(g => { if ((!tk || g.tokoId === tk) && g.tanggal < tgl[0]) ak[g.tokoId] = g.akhir; });
    const gb = {}; AJ.hitung().gerak.forEach(g => { if ((!tk || g.tokoId === tk) && g.tanggal.slice(0, 7) === ym) (gb[g.tanggal] = gb[g.tanggal] || []).push(g); });
    tgl.forEach(t => { (gb[t] || []).forEach(g => { ak[g.tokoId] = g.akhir; }); seri.push(t > hr ? null : AJ.bulat(Object.values(ak).reduce((x, y) => x + y, 0))); });
    const bln = F.BULAN.map(x => x.slice(0, 3)), lh = tgl.map(t => String(+t.slice(8))), jh = tgl.map(F.tglPjg), jb = F.BULAN.map(x => x + ' ' + th);
    const kecilKg = v => v >= 1000 ? F.num(Math.round(v / 100) / 10) + ' rb' : F.num(v);
    const g = (j, o) => `<section class="kartu"><h2>${j}</h2>${UI.grafik(Object.assign({ nama: j, fmt: F.ringkas, fmtPenuh: F.rp }, o))}</section>`;
    const antre = AJ.semua('Pembayaran').filter(x => x.metode === 'TRANSFER' && x.status === ST.TUNGGU && (!tk || x.tokoId === tk)).length;
    return kepala(gabung() ? 'Dashboard gabungan' : 'Dashboard', gabung() ? 'Ringkasan seluruh toko' : esc(namaToko(tk)), btn('buka', 'Input penjualan', { k: 'utama', n: 'input', i: 'input' })) +
      tipis.map(t => `<div class="ingat">${ikon('stok')}<span>Stok <b>${esc(t.nama)}</b> menipis: tersisa ${F.kg(AJ.stokKini(t.id))} Kg (batas ${F.num(t.stokMin)} Kg).</span>${btn('buka', 'Lihat stok', { n: 'stok' })}</div>`).join('') +
      (sa() && antre ? `<div class="ingat">${ikon('verifikasi')}<span><b>${antre} transfer</b> menunggu verifikasi.</span>${btn('buka', 'Verifikasi', { n: 'verifikasi' })}</div>` : '') +
      `<div class="stats dua">${kartu('Penjualan hari ini', F.rp(hari.jual), { kelas: 'besar', ket: hari.nota + ' nota, ' + F.kg(hari.kg) + ' Kg' })}${kartu('Penjualan bulan ini', F.rp(bl.jual), { kelas: 'besar', ket: bl.nota + ' nota, ' + F.kg(bl.kg) + ' Kg' })}${kartu('Total stok tersedia', F.kg(stok) + ' Kg', { kelas: 'besar', ket: gabung() ? 'Seluruh toko, saat ini' : 'Saat ini' })}</div>` +
      `<div class="barper">${segmen('dash-mode', [['hari', 'Harian'], ['bulan', 'Bulanan'], ['tahun', 'Tahunan']], S.dash.mode)}<div data-saring="dash">${pilihPeriode(S.dash.mode, S.dash.tgl, r)}</div></div>` +
      `<div class="stats">${kartu('Total penjualan', F.rp(rk.jual), { ket: rk.nota + ' nota' })}${kartu('Total Fee', F.rp(rk.fee))}${kartu('Barang terjual', F.kg(rk.kg) + ' Kg')}${kartu('Pembayaran diterima', F.rp(b.total), { ket: 'Menurut tanggal bayar' })}
        ${kartu('Cash', F.rp(b.cash))}${kartu('Transfer sudah diterima', F.rp(b.trf))}${kartu('Cek/Giro sudah cair', F.rp(b.giro), { ket: b.giroTunggu ? 'Belum cair ' + F.rp(b.giroTunggu) : '' })}${kartu('Transfer menunggu verifikasi', F.rp(b.trfTunggu), { kelas: b.trfTunggu ? 'kuning' : '' })}
        ${kartu('Transfer belum diterima', F.rp(b.trfBelum), { kelas: b.trfBelum ? 'merah' : '' })}${kartu('Total piutang', F.rp(p.total), { kelas: p.total ? 'merah' : '', ket: 'Sampai akhir periode' })}${kartu('Sisa nota lama', F.rp(p.lama), { ket: 'Nota sebelum periode' })}</div>` +
      (gabung() ? `<section class="kartu rapat"><h2>Per toko, ${r.teks}</h2>${perToko(r)}</section>` : '') +
      `<div class="grafik2">${g('Penjualan harian, ' + F.BULAN[+ym.slice(5) - 1] + ' ' + th, { label: lh, judul: jh, seri: [{ nama: 'Penjualan', warna: EMAS, nilai: tgl.map(t => perHari[t] || 0) }] })}
        ${g('Penjualan bulanan, ' + th, { label: bln, judul: jb, seri: [{ nama: 'Penjualan', warna: EMAS, nilai: bln.map((_, i) => (perBulan[i] || {}).jual || 0) }] })}
        ${g('Perkembangan stok (Kg), ' + F.BULAN[+ym.slice(5) - 1] + ' ' + th, { bentuk: 'garis', label: lh, judul: jh, fmt: kecilKg, fmtPenuh: v => v === null ? '-' : F.kg(v) + ' Kg', seri: [{ nama: 'Stok', warna: NAVY, nilai: seri }] })}
        ${g('Pembayaran dan piutang, ' + th, { label: bln, judul: jb, seri: [{ nama: 'Pembayaran diterima', warna: NAVY, nilai: terima }, { nama: 'Piutang dari nota bulan itu', warna: EMAS, nilai: bln.map((_, i) => (perBulan[i] || {}).sisa || 0) }] })}</div>`;
  }
  function perToko(r) {
    const d = daftarToko(true).map(t => ({ t, k: AJ.rekapNota(AJ.notaPeriode(t.id, r.dari, r.sampai)), b: AJ.rekapBayar(t.id, r.dari, r.sampai), p: AJ.piutang(t.id, r.dari, r.sampai).total, s: AJ.stokKini(t.id) }));
    const j = f => d.reduce((a, x) => a + f(x), 0), kol = [x => x.k.jual, x => x.k.fee, x => x.b.cash, x => x.b.trf, x => x.b.trfTunggu, x => x.b.trfBelum, x => x.b.giro, x => x.p];
    return tabel([['Toko'], ['Penjualan', 'r'], ['Fee', 'r'], ['Cash', 'r'], ['Transfer diterima', 'r'], ['Menunggu', 'r'], ['Belum diterima', 'r'], ['Cek/Giro cair', 'r'], ['Piutang', 'r'], ['Terjual (Kg)', 'r'], ['Stok (Kg)', 'r']],
      d.map(x => ({ sel: [`<b>${esc(x.t.nama)}</b>`, ...kol.map(f => F.rp(f(x))), F.kg(x.k.kg), F.kg(x.s)] })), { id: 'pertoko', kaki: ['Total', ...kol.map(f => F.rp(j(f))), F.kg(j(x => x.k.kg)), F.kg(j(x => x.s))] });
  }

  /* ================= JUAL BARANG: 4 langkah ================= */
  const cid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  /** Harga, isi, dan modal diisi otomatis dari penjualan terakhir toko itu. */
  function drafBaru(dari) {
    const tokoId = (sa() ? S.toko || (dari || {}).tokoId : S.user.tokoId) || '', a = AJ.hitung().nota.filter(n => n.tokoId === tokoId), d = a.reduce((m, n) => !m || n.dibuat > m.dibuat ? n : m, null) || {};
    return { cid: cid(), langkah: 1, tokoId, tanggal: AJ.kini(), nama: '', isi: d.isi || 0, jrg: 0, harga: d.harga || 0, md: d.md || 0, cara: '', cash: 0, trf: 0, trfRef: '', bukti: '', giro: 0, giroNo: '', giroBank: '', giroTempo: '', catatan: '' };
  }
  const cariPel = d => AJ.semua('Pelanggan').find(x => x.tokoId === d.tokoId && x.nama.toLowerCase() === d.nama.trim().toLowerCase());
  function hitungDraf() {
    const d = S.draf, h = AJ.hitungNota(Object.assign({ modeFee: AJ.atur('modeFee') }, d)), p = cariPel(d), awal = AJ.stokKini(d.tokoId || '-'), bayar = d.cash + d.trf + d.giro, sisa = h.hargaJual - d.cash, lama = p ? AJ.hitung().pel.get(p.id).jalan : 0;
    return Object.assign(h, { p, awal, akhir: AJ.bulat(awal - h.kg), bayar, sisa, lama, total: sisa + lama, lebih: bayar - h.hargaJual });
  }
  /** Mengembalikan pesan salah, atau kosong bila langkah sudah benar. */
  function langkahOk(l, h) {
    const d = S.draf;
    S.salahDi = !d.tokoId ? 'tokoId' : !d.nama.trim() ? 'nama' : !d.jrg ? 'jrg' : !d.isi ? 'isi' : !d.harga ? 'harga' : h.akhir < 0 ? 'jrg' : h.lebih > 0 ? (d.trf ? 'trf' : d.giro ? 'giro' : 'cash') : d.cara === 'transfer' && !d.trf ? 'trf' : d.cara === 'giro' && !d.giro ? 'giro' : 'giroNo';
    if (!d.tokoId) return 'Pilih toko dulu.';
    if (!d.nama.trim()) return 'Tulis atau pilih nama pembeli dulu.';
    if (l >= 2) { if (!d.jrg) return 'Isi jumlah Jrg dulu.'; if (!d.isi) return 'Isi berat tiap Jrg dulu.'; if (!d.harga) return 'Isi harga per Kg dulu.'; if (h.akhir < 0 && AJ.atur('stokMinus') !== '1') return 'Stok tidak cukup. Catat barang masuk dulu di Stok Barang.'; }
    if (l >= 3) { if (!d.cara) return 'Pilih cara bayarnya dulu.'; if (h.lebih > 0) return 'Uang yang diisi lebih ' + F.rp(h.lebih) + ' dari harga jual.'; if (d.cara === 'transfer' && !d.trf || d.cara === 'giro' && !d.giro) return 'Isi jumlah uangnya dulu.'; if (d.giro && !d.giroNo.trim()) return 'Isi nomor cek/giro dulu.'; }
    return '';
  }
  const LABEL_MD = { KG: 'Modal per Kg (Md)', NOTA: 'Modal total nota (Md)', DOKUMEN: 'Modal (Md)' };
  function saran() {
    const d = S.draf, q = d.nama.trim().toLowerCase(), a = [...AJ.hitung().pel.values()].filter(c => c.p.tokoId === d.tokoId && (!q || c.p.nama.toLowerCase().includes(q))).sort((x, y) => x.akhir < y.akhir ? 1 : x.akhir > y.akhir ? -1 : x.p.nama < y.p.nama ? -1 : 1).slice(0, 6);
    return (a.length ? `<p class="redup">${q ? 'Yang cocok' : 'Atau pilih pelanggan lama'}</p><div class="orang2">${a.map(c => `<button type="button" data-aksi="pembeli" data-id="${c.p.id}"><b>${esc(c.p.nama)}</b><small>${c.jalan > 0 ? 'Utang ' + F.rp(c.jalan) : 'Tidak ada utang'}</small></button>`).join('')}</div>` : '') + (q && !cariPel(d) ? `<p class="catat">Pelanggan baru: <b>${esc(d.nama.trim())}</b>. Akan disimpan otomatis.</p>` : '');
  }
  function ringkasBarang() {
    const h = hitungDraf();
    return `<div><span>Berat</span><b>${F.num(h.kg)} Kg</b></div><div class="utamaharga"><span>Harga jual</span><b>${F.rp(h.hargaJual)}</b></div><div class="${h.akhir < 0 ? 'salah' : ''}"><span>${h.akhir < 0 ? 'Stok kurang' : 'Sisa stok nanti'}</span><b>${F.num(h.akhir)} Kg</b></div>`;
  }
  const uangIn = (l, k, d) => isian(l, k, { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(d[k]), contoh: '0' });
  const isianTrf = d => `${isian('Nomor referensi (boleh kosong)', 'trfRef', { nilai: d.trfRef, maks: 60, contoh: 'Ada di struk transfer' })}<label class="unggah ${d.bukti ? 'ada' : ''}">${d.bukti ? `<img src="${d.bukti}" alt=""><span><b>Foto bukti sudah ada</b><small>Ketuk untuk mengganti</small></span>` : `${ikon('masuk')}<span><b>Tambah foto bukti transfer</b><small>Foto struk atau tangkapan layar</small></span>`}<input type="file" id="j-bukti" accept="image/*"></label><p class="catat">Uang dihitung masuk setelah Toko A memastikan ada di rekening.</p>`;
  const isianGiro = d => `<div class="isian2">${isian('Nomor cek/giro', 'giroNo', { nilai: d.giroNo, maks: 60 })}${isian('Bank', 'giroBank', { nilai: d.giroBank, maks: 60 })}</div>${isian('Tanggal jatuh tempo', 'giroTempo', { tipe: 'date', bebas: 1, nilai: d.giroTempo })}<p class="catat">Uang dihitung masuk setelah cek/giro dicairkan.</p>`;
  const CARA = [['lunas', 'Tunai, lunas', 'Dibayar penuh sekarang', 'bayar'], ['transfer', 'Transfer', 'Ke rekening Toko A', 'transfer'], ['utang', 'Belum bayar', 'Dicatat sebagai utang', 'utang'], ['giro', 'Cek/Giro', 'Dicairkan nanti', 'laporan'], ['campur', 'Sebagian atau campur', 'Misalnya tunai dan transfer', 'atur']];
  function input() {
    if (!S.draf || (!sa() && S.draf.tokoId !== S.user.tokoId)) S.draf = drafBaru();
    const d = S.draf; if (d.selesai) return jualSelesai(d.selesai);
    if (sa() && S.toko && d.tokoId !== S.toko) S.draf = Object.assign(drafBaru(), { langkah: 1 });
    const x = S.draf, L = x.langkah, isi = { 1: langkah1, 2: langkah2, 3: langkah3, 4: langkah4 }[L](x);
    const maju = S.langkahLalu !== L; S.langkahLalu = L;
    return `<div class="jual ${L < 4 ? 'berdua' : ''}"><ol class="tahap" aria-label="Langkah ${L} dari 4">${['Pembeli', 'Barang', 'Bayar', 'Simpan'].map((t, i) => `<li class="${i + 1 < L ? 'sudah' : i + 1 === L ? 'kini' : ''}">${i + 1 < L ? `<button type="button" data-aksi="langkah" data-n="${i + 1}" aria-label="Kembali ke ${t}">${ikon('cek')}</button>` : `<i>${i + 1}</i>`}<span>${t}</span></li>`).join('')}</ol>
      <form id="f-jual" class="${maju ? 'maju' : ''}" autocomplete="off" novalidate>${isi}<footer>${L > 1 ? `<button type="button" class="btn besar" data-aksi="langkah" data-n="${L - 1}">${ikon('kiri')}Kembali</button>` : ''}${L === 3 && !x.cara ? '' : `<button class="btn besar ${L === 4 ? 'hijau' : 'utama'}">${L === 4 ? ikon('cek') + 'Simpan penjualan' : 'Lanjut' + ikon('kanan')}</button>`}</footer></form>${L < 4 ? `<aside class="samping" id="samping">${notaSamping()}</aside>` : ''}</div>`;
  }
  const langkah1 = d => `<h1>Siapa pembelinya?</h1>${sa() && !S.toko ? isian('Toko', 'tokoId', { pilih: [['', 'Pilih toko']].concat(daftarToko().map(t => [t.id, t.nama])), nilai: d.tokoId }) : ''}
      ${isian('Nama pembeli', 'nama', { nilai: d.nama, maks: 80, id: 'j-nama', contoh: 'Ketik nama di sini' })}<div id="saran">${saran()}</div>
      ${d.bukaTgl || d.tanggal !== AJ.kini() ? isian('Tanggal penjualan', 'tanggal', { tipe: 'date', id: 'j-tgl', nilai: d.tanggal }) : `<p class="tglkini">${F.hari(d.tanggal)}, ${F.tglPjg(d.tanggal)} <button type="button" class="tautan" data-aksi="ganti-tgl">Ganti tanggal</button></p>`}`;
  /** Tombol isi cepat dari nilai yang terakhir dipakai toko ini. */
  function cepat(k, d, f) {
    const a = [...new Set(AJ.hitung().nota.filter(n => n.tokoId === d.tokoId).sort((x, y) => x.dibuat < y.dibuat ? 1 : -1).map(n => n[k]))].slice(0, 4);
    return a.length > 1 ? `<div class="cepat" role="group" aria-label="Isi cepat">${a.map(v => `<button type="button" data-aksi="cepat" data-k="${k}" data-n="${v}" aria-pressed="${v === d[k]}">${f(v)}</button>`).join('')}</div>` : '';
  }
  const stokKosong = d => AJ.stokKini(d.tokoId) <= 0 && AJ.atur('stokMinus') !== '1' ? `<div class="ingat">${ikon('stok')}<span><b>Stok masih kosong.</b> Catat stok dulu supaya penjualan bisa disimpan.</span>${btn('stok-form', 'Catat stok', { n: AJ.semua('Stok').some(s => s.tokoId === d.tokoId && s.jenis === 'AWAL') ? 'MASUK' : 'AWAL', k: 'utama' })}</div>` : '';
  /** Ringkasan nota yang selalu terlihat di layar lebar, seperti layar kasir. */
  function notaSamping() {
    const d = S.draf, h = hitungDraf(), br = (l, v, k) => `<div class="${k || ''}"><dt>${l}</dt><dd>${v}</dd></div>`;
    return `<h2>Nota ini</h2><p class="siapa">${esc(d.nama.trim() || 'Belum ada pembeli')}</p><p class="redup">${esc(d.tokoId ? namaToko(d.tokoId) : '')}${d.tokoId ? ', ' : ''}${F.tglPjg(d.tanggal)}</p><dl>${br('Barang', d.jrg && d.isi ? F.num(d.jrg) + ' × ' + F.num(d.isi) + ' Kg' : '-')}${br('Berat', F.num(h.kg) + ' Kg')}${br('Harga per Kg', F.rp(d.harga))}${d.tokoId ? br(h.akhir < 0 ? 'Stok kurang' : 'Sisa stok nanti', F.num(h.akhir) + ' Kg', h.akhir < 0 ? 'salah' : '') : ''}</dl><div class="totalnota"><span>Harga jual</span><b>${F.rp(h.hargaJual)}</b></div>${d.cara ? `<dl>${d.cash ? br('Tunai', F.rp(d.cash)) : ''}${d.trf ? br('Transfer', F.rp(d.trf)) : ''}${d.giro ? br('Cek/Giro', F.rp(d.giro)) : ''}${br('Dicatat utang', F.rp(Math.max(0, h.hargaJual - h.bayar)))}</dl>` : ''}${h.lama ? `<dl>${br('Utang nota lama', F.rp(h.lama))}</dl>` : ''}`;
  }
  const langkah2 = d => `<h1>Berapa barangnya?</h1><p class="untuk">Untuk <b>${esc(d.nama)}</b></p>
      ${stokKosong(d)}<div class="jumlah"><button type="button" class="btn" data-aksi="tambah" data-n="-1" aria-label="Kurangi satu">${ikon('kurang')}</button>${isian('Jumlah Jrg', 'jrg', { angka: 'num', nilai: UI.isiNum(d.jrg), contoh: '0' })}<button type="button" class="btn" data-aksi="tambah" data-n="1" aria-label="Tambah satu">${ikon('input')}</button></div>
      ${isian('Isi tiap Jrg (Kg)', 'isi', { angka: 'num', nilai: UI.isiNum(d.isi), contoh: '0' })}${cepat('isi', d, v => F.num(v) + ' Kg')}<div class="isian2">${uangIn('Harga per Kg', 'harga', d)}${uangIn(LABEL_MD[AJ.atur('modeFee')], 'md', d)}</div><div class="ringkas" id="ringkas" aria-live="polite">${ringkasBarang()}</div>`;
  function langkah3(d) {
    const h = hitungDraf();
    return `<h1>Bayarnya bagaimana?</h1><p class="untuk">Harga jual <b>${F.rp(h.hargaJual)}</b></p><div class="cara">${CARA.map(c => `<button type="button" data-aksi="cara" data-n="${c[0]}" class="${d.cara === c[0] ? 'on' : ''}" aria-pressed="${d.cara === c[0]}">${ikon(c[3])}<span><b>${c[1]}</b><small>${c[2]}</small></span></button>`).join('')}</div>` +
      (d.cara === 'transfer' ? `<div class="rincibayar">${uangIn('Jumlah yang ditransfer', 'trf', d)}${isianTrf(d)}</div>` : d.cara === 'giro' ? `<div class="rincibayar">${uangIn('Nilai cek/giro', 'giro', d)}${isianGiro(d)}</div>`
        : d.cara === 'campur' ? `<div class="rincibayar"><p class="redup">Isi yang dibayar saja. Sisanya dicatat sebagai utang.</p>${uangIn('Uang tunai', 'cash', d)}${uangIn('Transfer', 'trf', d)}<div data-buka="trf" ${d.trf ? '' : 'hidden'}>${isianTrf(d)}</div>${uangIn('Cek/Giro', 'giro', d)}<div data-buka="giro" ${d.giro ? '' : 'hidden'}>${isianGiro(d)}</div></div>` : '');
  }
  const kembalian = () => { const d = S.draf, k = (d.terima || 0) - d.cash; return !d.terima ? '' : k < 0 ? `<span class="kurang">Uang kurang <b>${F.rp(-k)}</b></span>` : `Kembalian <b>${F.rp(k)}</b>`; };
  function langkah4(d) {
    const h = hitungDraf(), br = (l, v, k) => `<div class="${k || ''}"><dt>${l}</dt><dd>${v}</dd></div>`;
    return `<h1>Sudah benar?</h1><p class="untuk">Periksa dulu sebelum disimpan</p><div class="nota-hidup"><div class="kop"><img src="img/logo.png" alt="ANUGRAH JAYA"><span>${esc(namaToko(d.tokoId))}<br>${F.hari(d.tanggal)}, ${F.tgl(d.tanggal)}</span></div><p class="siapa">${esc(d.nama)}</p>
      <dl>${br('Barang', F.num(d.jrg) + ' Jrg × ' + F.num(d.isi) + ' Kg = <b>' + F.num(h.kg) + ' Kg</b>')}${br('Harga per Kg', F.rp(d.harga))}${br('Harga jual', F.rp(h.hargaJual), 'tebal')}${br('Fee (TTL Fee)', F.rp(h.ttlFee), h.ttlFee < 0 ? 'salah' : '')}</dl>
      <dl>${d.cash ? br('Tunai', F.rp(d.cash)) : ''}${d.trf ? br('Transfer, menunggu Toko A', F.rp(d.trf), 'tunda') : ''}${d.giro ? br('Cek/Giro, belum cair', F.rp(d.giro), 'tunda') : ''}${br('Belum lunas dari nota ini', F.rp(h.sisa))}${h.lama ? br('Utang nota lama', F.rp(h.lama)) : ''}</dl><dl class="akhir">${br('Total utang', F.rp(h.total))}</dl></div>
      ${d.cash ? `<section class="kembali"><h2>Hitung kembalian</h2><div class="cepat">${[...new Set([d.cash, ...[50000, 100000, 500000, 1000000].map(k => Math.ceil(d.cash / k) * k)])].slice(0, 4).map((v, i) => `<button type="button" data-aksi="terima" data-n="${v}" aria-pressed="${v === d.terima}">${i ? F.rp(v) : 'Uang pas'}</button>`).join('')}</div>${isian('Uang yang diterima (boleh dilewati)', 'terima', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(d.terima), contoh: '0' })}<p id="kembalian" aria-live="polite">${kembalian()}</p></section>` : ''}
      <details class="lain" ${d.catatan ? 'open' : ''}><summary>Tambah catatan</summary>${isian('Catatan', 'catatan', { nilai: d.catatan, maks: 300 })}</details>`;
  }
  const jualSelesai = s => `<div class="jual selesai">${ikon('cek')}<h1>Penjualan tersimpan</h1><p class="untuk">${s.antre ? '' : `Nota <b>${esc(s.kode)}</b>, `}${esc(S.draf.nama)}, <b>${F.rp(s.h.hargaJual)}</b></p>${s.antre ? '<p class="catat">Tersimpan di perangkat ini. Dikirim otomatis begitu internet kembali, dan nomor nota muncul saat itu.</p>' : S.draf.trf ? '<p class="catat">Transfer sudah dikirim ke Toko A untuk dicek. Hasilnya muncul di lonceng.</p>' : ''}<div class="tumpuk">${btn('jual-lagi', 'Jual lagi', { k: 'besar utama', i: 'input' })}<div class="dua2">${btn('nota-cetak', 'Cetak nota', { k: 'besar', id: s.id, i: 'cetak' })}${btn('nota-wa', 'Kirim WhatsApp', { k: 'besar', id: s.id, i: 'wa' })}</div>${btn('nota', 'Lihat nota', { k: 'besar', id: s.id, i: 'laporan' })}${btn('buka', 'Selesai', { k: 'besar', n: sa() ? 'dashboard' : 'beranda', i: 'rumah' })}</div></div>`;

  /* ================= DATA PENJUALAN ================= */
  function data() {
    const f = S.data; let a = AJ.notaPeriode(tokoAktif(), f.dari, f.sampai).filter(n => cari(f.cari, n.nama, n.kode) && (!f.status || UI.statusNota(n) === f.status));
    const p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala('Data penjualan', a.length + ' transaksi', btn('buka', 'Tambah', { k: 'utama', n: 'input', i: 'input' })) +
      saring('data', inCari(f.cari, 'Nama pelanggan atau kode') + inTgl('dari', f.dari, 'Dari') + inTgl('sampai', f.sampai, 'Sampai') + inPil('status', f.status, 'Status', [['', 'Semua'], ['LUNAS', 'Lunas'], ['SEBAGIAN', 'Sebagian'], ['BELUM BAYAR', 'Belum bayar']])) +
      `<section class="kartu rapat">${UI.tabelNota(p.isi, { mulai: p.mulai, semua: a, toko: gabung(), kosong: 'Tidak ada transaksi yang cocok.' })}${UI.pager(p)}</section>`;
  }

  /* ================= STOK ================= */
  const JSTOK = { AWAL: 'Stok awal', MASUK: 'Barang masuk', KOREKSI: 'Koreksi', JUAL: 'Penjualan' };
  function stok() {
    const kepalaStok = sa() ? '' : stokMudah();
    const tk = tokoAktif(), f = S.stk, g = AJ.hitung().gerak.filter(x => (!tk || x.tokoId === tk) && x.tanggal >= f.dari && x.tanggal <= f.sampai), jm = (k, t) => AJ.bulat(g.filter(x => k.includes(x.jenis)).reduce((s, x) => s + x.kg * t, 0));
    const p = UI.halaman(g.slice().reverse(), f.n); f.n = p.hal;
    const awal = AJ.hitung().gerak.filter(x => (!tk || x.tokoId === tk) && x.tanggal < f.dari).reduce((s, x) => s + x.kg, 0), masuk = jm(['AWAL', 'MASUK', 'KOREKSI'], 1), keluar = jm(['JUAL'], -1);
    return (kepalaStok || kepala('Manajemen stok', gabung() ? 'Seluruh toko' : esc(namaToko(tk)), btn('stok-form', 'Tambah stok', { k: 'utama', i: 'input' }))) +
      daftarToko().filter(t => !tk || t.id === tk).filter(t => AJ.stokKini(t.id) <= t.stokMin).map(t => `<div class="ingat">${ikon('stok')}<span>Stok <b>${esc(t.nama)}</b> ${AJ.stokKini(t.id) > 0 ? 'menipis' : 'kosong'}: ${F.kg(AJ.stokKini(t.id))} Kg (batas ${F.num(t.stokMin)} Kg).</span></div>`).join('') +
      saring('stk', inTgl('dari', f.dari, 'Dari') + inTgl('sampai', f.sampai, 'Sampai')) +
      `<div class="stats">${kartu('Stok awal periode', F.kg(awal) + ' Kg')}${kartu('Masuk dan koreksi', F.kg(masuk) + ' Kg')}${kartu('Keluar (terjual)', F.kg(keluar) + ' Kg')}${kartu('Stok akhir periode', F.kg(AJ.bulat(awal + masuk - keluar)) + ' Kg', { kelas: 'kuning' })}</div>` +
      (gabung() ? `<section class="kartu rapat"><h2>Stok saat ini</h2>${tabel([['Toko'], ['Stok (Kg)', 'r'], ['Batas minimum', 'r']], daftarToko().map(t => ({ sel: [esc(t.nama), F.kg(AJ.stokKini(t.id)), F.num(t.stokMin)] })), { id: 'stoko' })}</section>` : '') +
      `<section class="kartu rapat"><h2>Riwayat perubahan stok</h2>${tabel([['Tanggal'], ...(gabung() ? [['Toko']] : []), ['Jenis'], ['Stok awal', 'r'], ['Perubahan', 'r'], ['Stok akhir', 'r'], ['Keterangan'], ['Oleh'], ['']],
        p.isi.map(x => ({ sel: [F.tgl(x.tanggal), ...(gabung() ? [esc(namaToko(x.tokoId))] : []), JSTOK[x.jenis], F.kg(x.awal), `<b class="${x.kg < 0 ? 'min' : 'plus'}">${x.kg > 0 ? '+' : ''}${F.kg(x.kg)}</b>`, F.kg(x.akhir), x.kode ? `<button class="tautan" data-aksi="nota" data-id="${x.id}">${esc(x.kode)}</button>` : esc(x.ket || '-'), esc(x.oleh), x.kode || x.id.startsWith('L:') ? '' : btn('stok-hapus', 'Hapus', { id: x.id, k: 'kecil polos merah' })] })), { id: 'gerak', kosong: 'Belum ada pergerakan stok. Mulai dengan mencatat stok awal.' })}${UI.pager(p)}</section>`;
  }

  /* ================= PEMBAYARAN ================= */
  const infoBayar = b => [b.referensi, b.bank, b.jatuhTempo && 'jatuh tempo ' + F.tgl(b.jatuhTempo)].filter(Boolean).map(esc).join(', ') || '-';
  const aksiBayar = b => b.lokal ? '<small>Belum terkirim</small>' : [
    b.bukti ? btn('bukti', 'Bukti', { id: b.id, k: 'kecil' }) : '',
    b.metode === 'GIRO' && b.status === ST.GIRO ? btn('giro', 'Sudah cair', { id: b.id, n: 'SUDAH DICAIRKAN', k: 'kecil hijau' }) + btn('giro', 'Ditolak bank', { id: b.id, n: 'DITOLAK BANK', k: 'kecil' }) : '',
    b.metode === 'GIRO' && b.status !== ST.GIRO ? btn('giro', 'Batalkan status', { id: b.id, n: 'BELUM DICAIRKAN', k: 'kecil' }) : '',
    b.metode === 'TRANSFER' && b.status !== ST.MASUK ? btn('lengkapi', b.bukti || b.referensi ? 'Ubah bukti' : 'Lengkapi bukti', { id: b.id, k: 'kecil' }) : '',
    sa() || !(b.status === ST.MASUK || b.status === ST.CAIR) ? btn('bayar-hapus', 'Hapus', { id: b.id, k: 'kecil polos merah' }) : ''].join('');
  function bayar() {
    const tk = tokoAktif(), f = S.byr, r = AJ.rekapBayar(tk, f.dari, f.sampai);
    const a = AJ.semua('Pembayaran').filter(b => (!tk || b.tokoId === tk) && b.tanggal >= f.dari && b.tanggal <= f.sampai && (!f.metode || b.metode === f.metode) && (!f.status || b.status === f.status) && cari(f.cari, b.pelanggan, b.kode, b.referensi)).sort((x, y) => x.tanggal < y.tanggal ? 1 : x.tanggal > y.tanggal ? -1 : x.dibuat < y.dibuat ? 1 : -1);
    const p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala(sa() ? 'Pembayaran' : 'Uang masuk', gabung() ? 'Seluruh toko' : esc(namaToko(tk)), btn('bayar-form', 'Catat pembayaran', { k: 'utama', i: 'input' })) +
      saring('byr', inCari(f.cari, 'Nama, kode, atau referensi') + inTgl('dari', f.dari, 'Dari') + inTgl('sampai', f.sampai, 'Sampai') + inPil('metode', f.metode, 'Metode', [['', 'Semua'], ['CASH', 'Cash'], ['TRANSFER', 'Transfer'], ['GIRO', 'Cek/Giro']]) + inPil('status', f.status, 'Status', [['', 'Semua']].concat(Object.values(ST).map(s => [s, UI.JUDUL(s)])))) +
      `<div class="stats">${kartu('Cash', F.rp(r.cash))}${kartu('Transfer diterima', F.rp(r.trf))}${kartu('Transfer menunggu', F.rp(r.trfTunggu), { kelas: r.trfTunggu ? 'kuning' : '' })}${kartu('Transfer belum diterima', F.rp(r.trfBelum), { kelas: r.trfBelum ? 'merah' : '' })}${kartu('Cek/Giro cair', F.rp(r.giro))}${kartu('Cek/Giro belum cair', F.rp(r.giroTunggu))}${kartu('Total diterima', F.rp(r.total), { kelas: 'hijau' })}</div>` +
      `<section class="kartu rapat">${tabel([['Tanggal'], ...(gabung() ? [['Toko']] : []), ['Transaksi'], ['Pelanggan'], ['Metode'], ['Nominal', 'r'], ['Referensi'], ['Status'], ['Aksi']],
        p.isi.map(b => ({ sel: [F.tgl(b.tanggal), ...(gabung() ? [esc(namaToko(b.tokoId))] : []), b.transaksiId ? `<button class="tautan" data-aksi="nota" data-id="${b.transaksiId}">${esc(b.kode)}</button>` : 'Nota lama', esc(b.pelanggan), METODE[b.metode], `<b>${F.rp(b.nominal)}</b>`, infoBayar(b), badge(b.status) + (b.alasan ? `<small class="alasan">${esc(b.alasan)}</small>` : ''), `<div class="tombol">${aksiBayar(b)}</div>`] })), { id: 'byr', kartu: 1, kosong: 'Tidak ada pembayaran yang cocok.' })}${UI.pager(p)}</section>`;
  }

  /* ================= PIUTANG ================= */
  function piutang() {
    if (!sa()) return utangMudah();
    const tk = tokoAktif(), f = S.piu, d = [...AJ.hitung().pel.values()].filter(c => !tk || c.p.tokoId === tk), tot = d.reduce((s, c) => s + c.jalan, 0), tg = d.reduce((s, c) => s + c.tunggu, 0);
    const a = d.filter(c => cari(f.cari, c.p.nama, c.p.telepon) && (!f.saja || c.jalan > 0)).sort((x, y) => y.jalan - x.jalan || (x.p.nama < y.p.nama ? -1 : 1)), p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala('Piutang pelanggan', gabung() ? 'Seluruh toko' : esc(namaToko(tk)), btn('pel-form', 'Tambah pelanggan', { k: 'utama', i: 'input' })) +
      `<div class="stats">${kartu('Total piutang', F.rp(tot), { kelas: tot ? 'merah' : '' })}${kartu('Pelanggan berutang', String(d.filter(c => c.jalan > 0).length), { ket: 'dari ' + d.length + ' pelanggan' })}${kartu('Pembayaran belum final', F.rp(tg), { ket: 'Transfer dan giro yang ditunggu' })}</div>` +
      saring('piu', inCari(f.cari, 'Nama atau telepon') + inPil('saja', f.saja, 'Tampilkan', [['1', 'Yang masih berutang'], ['', 'Semua pelanggan']])) +
      `<section class="kartu rapat">${tabel([['Pelanggan'], ...(gabung() ? [['Toko']] : []), ['Nota', 'r'], ['Nota lama awal', 'r'], ['Total penjualan', 'r'], ['Sudah dibayar', 'r'], ['Belum final', 'r'], ['Total sisa', 'r'], ['Aksi']],
        p.isi.map(c => ({ sel: [`<b>${esc(c.p.nama)}</b>${c.p.telepon ? `<small>${esc(c.p.telepon)}</small>` : ''}`, ...(gabung() ? [esc(namaToko(c.p.tokoId))] : []), String(c.nota), F.rp(c.p.saldoAwal), F.rp(c.jual), F.rp(c.bayar), F.rp(c.tunggu), `<b class="${c.jalan > 0 ? 'min' : ''}">${F.rp(c.jalan)}</b>`, `<div class="tombol">${c.jalan > 0 ? btn('bayar-form', 'Bayar', { id: c.p.id, k: 'kecil hijau' }) : ''}${btn('pel-lihat', 'Rincian', { id: c.p.id, k: 'kecil' })}${btn('pel-form', 'Ubah', { id: c.p.id, k: 'kecil' })}</div>`] })), { id: 'piu', kartu: 1, kosong: f.saja ? 'Tidak ada pelanggan yang berutang.' : 'Belum ada pelanggan.' })}${UI.pager(p)}</section>`;
  }

  /* ================= LAPORAN ================= */
  function isiLaporan() {
    const f = S.lap, tk = tokoAktif(), r = rentang(f.jenis, f.tgl, f); let a = AJ.notaPeriode(tk, r.dari, r.sampai);
    if (f.jenis === 'pelanggan') a = a.filter(n => !f.pel || n.pelangganId === f.pel);
    const k = AJ.rekapNota(a), ids = f.jenis === 'pelanggan' && f.pel ? f.pel : '', pb = AJ.semua('Pembayaran').filter(b => FINAL.has(b.status) && (!tk || b.tokoId === tk) && b.tanggal >= r.dari && b.tanggal <= r.sampai && (!ids || b.pelangganId === ids)), jm = m => pb.reduce((s, b) => s + (!m || b.metode === m ? b.nominal : 0), 0);
    const p = ids ? (() => { const c = AJ.hitung().pel.get(ids), pr = a.reduce((s, n) => s + n.sisa, 0), sesudah = AJ.hitung().nota.filter(n => n.pelangganId === ids && n.tanggal > r.sampai).reduce((s, n) => s + n.sisa, 0); return { total: c.jalan - sesudah, lama: c.jalan - sesudah - pr }; })() : AJ.piutang(tk, r.dari, r.sampai);
    const g = AJ.hitung().gerak.filter(x => !tk || x.tokoId === tk), awal = AJ.bulat(g.filter(x => x.tanggal < r.dari).reduce((s, x) => s + x.kg, 0)), masuk = AJ.bulat(g.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai && x.jenis !== 'JUAL').reduce((s, x) => s + x.kg, 0)), keluar = AJ.bulat(-g.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai && x.jenis === 'JUAL').reduce((s, x) => s + x.kg, 0));
    const rekap = [['Jumlah nota', k.nota, 'num'], ['Total penjualan', k.jual, 'uang'], ['Total Fee', k.fee, 'uang'], ['Barang terjual (Kg)', k.kg, 'kg'], ['Penerimaan cash', jm('CASH'), 'uang'], ['Penerimaan transfer', jm('TRANSFER'), 'uang'], ['Penerimaan cek/giro', jm('GIRO'), 'uang'], ['Total penerimaan (menurut tanggal bayar)', jm(), 'uang'], ['Sisa nota periode ini', k.sisa, 'uang'], ['Sisa nota lama', p.lama, 'uang'], ['Total piutang', p.total, 'uang']];
    if (!ids) rekap.push(['Stok awal (Kg)', awal, 'kg'], ['Stok masuk dan koreksi (Kg)', masuk, 'kg'], ['Stok keluar (Kg)', keluar, 'kg'], ['Stok akhir (Kg)', AJ.bulat(awal + masuk - keluar), 'kg']);
    const nm = { harian: 'Laporan Penjualan Harian', mingguan: 'Laporan Penjualan Mingguan', bulanan: 'Laporan Penjualan Bulanan', tahunan: 'Laporan Penjualan Tahunan', pelanggan: 'Laporan Penjualan Pelanggan' }[f.jenis];
    const toko = tk ? namaToko(tk) : 'Semua Toko', lembar = tk ? [{ nama: toko, nota: a }] : daftarToko(true).map(t => ({ nama: t.nama, nota: a.filter(n => n.tokoId === t.id) })).filter(x => x.nota.length);
    if (ids) lembar.forEach(l => { l.nama += ' - ' + AJ.ambil('Pelanggan', ids).nama; });
    return { judul: nm, toko, periode: r.teks, lembar: lembar.length ? lembar : [{ nama: toko, nota: [] }], rekap, nota: a, r };
  }
  function laporan() {
    const f = S.lap, l = isiLaporan(), tk = tokoAktif(), pel = AJ.semua('Pelanggan').filter(p => !tk || p.tokoId === tk).sort((a, b) => a.nama < b.nama ? -1 : 1);
    if (f.pel && !pel.some(p => p.id === f.pel)) { f.pel = ''; return laporan(); }
    let bulan = '';
    if (f.jenis === 'tahunan') { const m = F.BULAN.map((n, i) => { const x = f.tgl.slice(0, 5) + String(i + 1).padStart(2, '0'); return [n, AJ.rekapNota(l.nota.filter(q => q.tanggal.slice(0, 7) === x))]; }).filter(x => x[1].nota); bulan = m.length ? `<section class="kartu rapat"><h2>Ringkasan per bulan</h2>${tabel([['Bulan'], ['Nota', 'r'], ['Kg', 'r'], ['Penjualan', 'r'], ['Fee', 'r'], ['Sisa', 'r']], m.map(x => ({ sel: [x[0], String(x[1].nota), F.kg(x[1].kg), F.rp(x[1].jual), F.rp(x[1].fee), F.rp(x[1].sisa)] })), { id: 'bln' })}</section>` : ''; }
    const per = f.jenis === 'pelanggan' ? saring('lap', inPil('pel', f.pel, 'Pelanggan', [['', 'Semua pelanggan']].concat(pel.map(p => [p.id, p.nama + (gabung() ? ' (' + namaToko(p.tokoId) + ')' : '')]))) + inTgl('dari', f.dari, 'Dari') + inTgl('sampai', f.sampai, 'Sampai')) : `<div data-saring="lap">${pilihPeriode(f.jenis, f.tgl, l.r)}</div>`;
    const maks = 200, tampil = l.nota.slice(0, maks);
    return kepala(l.judul, esc(l.toko) + ', ' + l.periode, btn('excel', 'Excel', { i: 'excel' }) + btn('pdf', 'PDF', { i: 'excel' }) + btn('cetak', 'Cetak', { k: 'utama', i: 'cetak' })) +
      `<div class="barper">${segmen('lap-jenis', [['harian', 'Harian'], ['mingguan', 'Mingguan'], ['bulanan', 'Bulanan'], ['tahunan', 'Tahunan'], ['pelanggan', 'Pelanggan']], f.jenis)}${per}</div>` +
      `<section class="kartu rekap"><h2>Rekapitulasi</h2><dl>${l.rekap.map(x => `<div class="${/^Total (penjualan|piutang|pener)/.test(x[0]) ? 'tebal' : ''}"><dt>${x[0]}</dt><dd>${UI.fmt(x[2], x[1])}</dd></div>`).join('')}</dl></section>` + bulan +
      `<section class="kartu rapat"><h2>Rincian penjualan</h2>${UI.tabelNota(tampil, { semua: l.nota, toko: gabung() })}${l.nota.length > maks ? `<p class="redup tepi">Menampilkan ${maks} dari ${l.nota.length} baris. Ekspor Excel atau PDF memuat semuanya.</p>` : ''}</section>`;
  }

  /* ================= VERIFIKASI TRANSFER ================= */
  function verifikasi() {
    if (!sa()) return cekTransfer();
    const f = S.ver, semua = AJ.semua('Pembayaran').filter(b => b.metode === 'TRANSFER' && !b.lokal && (!sa() || !S.toko || b.tokoId === S.toko)), hit = s => semua.filter(b => b.status === s), jm = a => a.reduce((s, b) => s + b.nominal, 0);
    const tab = { antre: b => b.status === ST.TUNGGU, belum: b => b.status === ST.BELUM, periksa: b => b.status === ST.PERIKSA, masuk: b => b.status === ST.MASUK, semua: () => true };
    const a = semua.filter(b => tab[f.status](b) && cari(f.cari, b.pelanggan, b.kode, b.referensi, namaToko(b.tokoId), b.nominal)).sort((x, y) => (x.dibuat < y.dibuat ? -1 : 1) * (f.status === 'antre' ? 1 : -1)), p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala('Verifikasi transfer', 'Cocokkan setiap transfer dengan mutasi rekening ' + esc(AJ.atur('perusahaan')) + (AJ.atur('rekening') ? ' (' + esc(AJ.atur('rekening')) + ')' : '')) +
      `<div class="stats">${kartu('Menunggu verifikasi', F.rp(jm(hit(ST.TUNGGU))), { ket: hit(ST.TUNGGU).length + ' transfer', kelas: 'kuning' })}${kartu('Belum diterima', F.rp(jm(hit(ST.BELUM))), { ket: hit(ST.BELUM).length + ' transfer' })}${kartu('Perlu pemeriksaan', F.rp(jm(hit(ST.PERIKSA))), { ket: hit(ST.PERIKSA).length + ' transfer' })}${kartu('Sudah diterima', F.rp(jm(hit(ST.MASUK))), { ket: hit(ST.MASUK).length + ' transfer', kelas: 'hijau' })}</div>` +
      `<div class="barper">${segmen('ver-tab', [['antre', `Antrean (${hit(ST.TUNGGU).length})`], ['belum', 'Belum diterima'], ['periksa', 'Perlu diperiksa'], ['masuk', 'Sudah diterima'], ['semua', 'Riwayat semua']], f.status)}${saring('ver', inCari(f.cari, 'Nama, kode, toko, atau nominal'))}</div>` +
      `<section class="kartu rapat">${tabel([['No.'], ['Tanggal Transaksi'], ['Kode Transaksi'], ['Toko Asal'], ['Nama Pelanggan'], ['Nominal Transfer', 'r'], ['Bukti Transfer'], ['Nomor Referensi'], ['Status'], ['Aksi']], p.isi.map((b, i) => ({
        sel: [String(p.mulai + i + 1), F.tgl(b.tanggalTrx || b.tanggal) + (b.tanggalTrx !== b.tanggal && b.tanggalTrx ? `<small>dibayar ${F.tgl(b.tanggal)}</small>` : ''), esc(b.kode), esc(namaToko(b.tokoId)), esc(b.pelanggan), `<b>${F.rp(b.nominal)}</b>`, b.bukti ? btn('bukti', 'Lihat', { id: b.id, k: 'kecil' }) : '<span class="redup">Tidak ada</span>', esc(b.referensi || '-'),
          badge(b.status) + (b.verifikator ? `<small class="alasan">${esc(b.verifikator)}, ${F.waktu(b.waktuVerifikasi)}${b.alasan ? '<br>' + esc(b.alasan) : ''}</small>` : ''),
          `<div class="tombol">${b.status === ST.MASUK ? btn('ver', 'Koreksi', { id: b.id, n: 'PERIKSA', k: 'kecil' }) : btn('ver', 'SUDAH MASUK', { id: b.id, n: 'MASUK', k: 'kecil hijau' }) + (b.status === ST.BELUM ? '' : btn('ver', 'BELUM MASUK', { id: b.id, n: 'BELUM', k: 'kecil merahisi' })) + (b.status === ST.PERIKSA ? '' : btn('ver', 'Perlu diperiksa', { id: b.id, n: 'PERIKSA', k: 'kecil polos' }))}${btn('riwayat', 'Riwayat', { id: b.id, k: 'kecil polos' })}</div>`]
      })), { id: 'ver', kartu: 1, kosong: f.status === 'antre' ? 'Antrean kosong. Semua transfer sudah diperiksa.' : 'Tidak ada transfer pada daftar ini.' })}${UI.pager(p)}</section>`;
  }

  /* ================= TAMPILAN MUDAH UNTUK PETUGAS TOKO ================= */
  function beranda() {
    const tk = S.user.tokoId, t = AJ.kini(), hr = AJ.rekapNota(AJ.notaPeriode(tk, t, t)), b = AJ.rekapBayar(tk, t, t), tr = AJ.semua('Pembayaran').filter(x => x.metode === 'TRANSFER'), antre = tr.filter(x => x.status === ST.TUNGGU && !x.lokal).length;
    const masalah = tr.filter(x => x.tokoId === tk && (x.status === ST.BELUM || x.status === ST.PERIKSA)), st = AJ.stokKini(tk), mn = (AJ.ambil('Toko', tk) || {}).stokMin, ada = AJ.hitung().gerak.length;
    const kt = (n, i, j, k, o) => `<button class="petak ${(o || {}).k || ''}" data-aksi="${(o || {}).a || 'buka'}" data-n="${n}">${ikon(i)}<span><b>${j}</b><small>${k}</small></span>${(o || {}).h ? `<em>${o.h}</em>` : ''}</button>`;
    return `<div class="sapa"><h1>${esc(namaToko(tk))}</h1><p>${F.hari(t)}, ${F.tglPjg(t)}</p></div>` +
      (!ada ? `<div class="ingat">${ikon('stok')}<span>Mulai dari sini: catat dulu stok barang yang ada sekarang.</span>${btn('stok-form', 'Catat stok awal', { n: 'AWAL', k: 'utama' })}</div>` : st <= mn ? `<div class="ingat">${ikon('stok')}<span>Stok ${st > 0 ? 'hampir habis' : 'habis'}: sisa <b>${F.num(st)} Kg</b>.</span></div>` : '') +
      `<div class="petakan">${kt('input', 'input', 'Jual Barang', 'Catat penjualan baru', { k: 'pokok' })}${pusat() ? kt('verifikasi', 'verifikasi', 'Cek Transfer', antre ? 'Ada yang perlu dicek' : 'Semua sudah dicek', { h: antre || '', k: antre ? 'perlu' : '' }) : ''}
        ${kt('', 'bayar', 'Terima Pembayaran', 'Pelanggan bayar utang', { a: 'bayar-form' })}${kt('MASUK', 'masuk', 'Barang Masuk', 'Tambah stok', { a: 'stok-form' })}${kt('piutang', 'utang', 'Utang Pelanggan', 'Siapa yang belum lunas')}${kt('harian', 'laporan', 'Laporan', 'Lihat dan cetak')}</div>` +
      masalah.slice(0, 3).map(x => `<div class="ingat merah">${ikon('transfer')}<span>Transfer <b>${esc(x.pelanggan)}</b> ${F.rp(x.nominal)} ${x.status === ST.BELUM ? 'belum masuk' : 'perlu diperiksa'}. ${esc(x.alasan)}</span>${x.transaksiId ? btn('nota', 'Lihat', { id: x.transaksiId }) : ''}</div>`).join('') +
      `
      <section class="hariini"><h2>Hari ini</h2><dl><div><dt>Penjualan (${hr.nota} nota)</dt><dd>${F.rp(hr.jual)}</dd></div><div><dt>Uang tunai masuk</dt><dd>${F.rp(b.cash)}</dd></div><div><dt>Transfer sudah masuk</dt><dd>${F.rp(b.trf)}</dd></div>${b.trfTunggu ? `<div class="tunda"><dt>Transfer sedang dicek</dt><dd>${F.rp(b.trfTunggu)}</dd></div>` : ''}<div><dt>Sisa stok</dt><dd>${F.num(st)} Kg</dd></div></dl></section>`;
  }
  function cekTransfer() {
    const f = S.ver, semua = AJ.semua('Pembayaran').filter(b => b.metode === 'TRANSFER' && !b.lokal), tab = { antre: [ST.TUNGGU], belum: [ST.BELUM, ST.PERIKSA], masuk: [ST.MASUK] }; if (!tab[f.status]) f.status = 'antre';
    const hit = k => semua.filter(b => tab[k].includes(b.status)).length, a = semua.filter(b => tab[f.status].includes(b.status) && cari(f.cari, b.pelanggan, b.kode, b.referensi, namaToko(b.tokoId), b.nominal)).sort((x, y) => (x.dibuat < y.dibuat ? -1 : 1) * (f.status === 'masuk' ? -1 : 1)), p = UI.halaman(a, f.n); f.n = p.hal;
    const br = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`;
    return kepala('Cek transfer', 'Buka mutasi rekening, lalu cocokkan satu per satu.') + `<div class="barper">${segmen('ver-tab', [['antre', `Perlu dicek (${hit('antre')})`], ['belum', `Belum masuk (${hit('belum')})`], ['masuk', 'Sudah masuk']], f.status)}${f.status === 'masuk' || f.cari || a.length > 5 ? saring('ver', inCari(f.cari, 'Nama, kode, atau nominal')) : ''}</div>` +
      (p.isi.length ? `<div class="cekan">${p.isi.map(b => `<article class="kartu"><header><strong>${F.rp(b.nominal)}</strong>${badge(b.status)}</header><dl>${br('Dari', `<b>${esc(namaToko(b.tokoId))}</b>`)}${br('Pelanggan', `<b>${esc(b.pelanggan)}</b>`)}${br('Tanggal transaksi', F.tglPjg(b.tanggalTrx || b.tanggal))}${b.tanggalTrx && b.tanggalTrx !== b.tanggal ? br('Tanggal bayar', F.tglPjg(b.tanggal)) : ''}${br('Kode transaksi', esc(b.kode))}${br('No. referensi', esc(b.referensi || '-'))}${b.verifikator ? br('Dicek oleh', esc(b.verifikator) + '<br>' + F.waktu(b.waktuVerifikasi)) : ''}</dl>${b.alasan ? `<p class="catat">${esc(b.alasan)}</p>` : ''}
        ${b.bukti ? btn('bukti', 'Lihat foto bukti', { id: b.id, i: 'mata', k: 'lebar' }) : '<p class="redup tanpa">Toko tidak melampirkan foto bukti</p>'}
        ${b.status === ST.MASUK ? `<div class="tombol">${btn('ver', 'Salah tekan? Perbaiki', { id: b.id, n: 'PERIKSA', k: 'kecil polos' })}${btn('riwayat', 'Riwayat', { id: b.id, k: 'kecil polos' })}</div>` : `<p class="tanya">Uangnya sudah masuk rekening?</p><div class="yatidak ${b.status === ST.BELUM ? 'satu1' : ''}">${btn('ver', 'SUDAH MASUK', { id: b.id, n: 'MASUK', k: 'besar hijau', i: 'cek' })}${b.status === ST.BELUM ? '' : btn('ver', 'BELUM MASUK', { id: b.id, n: 'BELUM', k: 'besar merahisi', i: 'tutup' })}</div>`}</article>`).join('')}</div>${UI.pager(p)}`
        : `<section class="kartu">${UI.kosong(f.cari ? 'Tidak ada yang cocok.' : f.status === 'antre' ? 'Semua transfer sudah dicek.' : 'Belum ada transfer di sini.')}</section>`);
  }
  function utangMudah() {
    const f = S.piu, tk = S.user.tokoId, d = [...AJ.hitung().pel.values()].filter(c => c.p.tokoId === tk), tot = d.reduce((s, c) => s + c.jalan, 0), a = d.filter(c => cari(f.cari, c.p.nama, c.p.telepon) && (!f.saja || c.jalan > 0)).sort((x, y) => y.jalan - x.jalan || (x.p.nama < y.p.nama ? -1 : 1)), p = UI.halaman(a, f.n); f.n = p.hal;
    return kepala('Utang pelanggan', `Total <b class="min">${F.rp(tot)}</b> dari ${d.filter(c => c.jalan > 0).length} pelanggan`, btn('pel-form', 'Tambah pelanggan', { i: 'input' })) + saring('piu', inCari(f.cari, 'Cari nama') + inPil('saja', f.saja, 'Tampilkan', [['1', 'Yang punya utang'], ['', 'Semua pelanggan']])) +
      (p.isi.length ? `<div class="utangan">${p.isi.map(c => `<article class="kartu"><div><h3>${esc(c.p.nama)}</h3>${c.tunggu ? `<small>${F.rp(c.tunggu)} sedang ditunggu (transfer atau giro)</small>` : ''}</div><strong class="${c.jalan > 0 ? 'min' : ''}">${c.jalan > 0 ? F.rp(c.jalan) : 'Lunas'}</strong><div class="tombol">${c.jalan > 0 ? btn('bayar-form', 'Terima bayar', { id: c.p.id, k: 'hijau' }) : ''}${btn('pel-lihat', 'Lihat nota', { id: c.p.id })}${btn('pel-form', 'Ubah', { id: c.p.id, k: 'polos' })}</div></article>`).join('')}</div>${UI.pager(p)}` : `<section class="kartu">${UI.kosong(f.cari ? 'Nama tidak ditemukan.' : 'Tidak ada pelanggan yang berutang.')}</section>`);
  }
  function stokMudah() {
    const tk = S.user.tokoId, awal = !AJ.semua('Stok').some(s => s.tokoId === tk && s.jenis === 'AWAL');
    return kepala('Stok barang') + `<section class="stokbesar"><p>Sisa stok sekarang</p><strong>${F.num(AJ.stokKini(tk))} Kg</strong><div class="tombol">${awal ? btn('stok-form', 'Catat stok awal', { n: 'AWAL', k: 'besar utama', i: 'stok' }) : ''}${btn('stok-form', 'Barang masuk', { n: 'MASUK', k: 'besar ' + (awal ? '' : 'utama'), i: 'masuk' })}${btn('stok-form', 'Perbaiki stok', { n: 'KOREKSI-', k: 'besar', i: 'atur' })}</div></section>`;
  }

  /* ================= PENGATURAN ================= */
  const ROLE = { superadmin: 'Super Admin', operator: 'Petugas Toko' };
  function aturan() {
    if (!sa()) return kepala('Akun saya') + `<section class="kartu sempit"><p><b>${esc(S.user.nama)}</b><br><span class="redup">${esc(S.user.username)}, ${ROLE[S.user.role]}${S.user.tokoId ? ', ' + esc(namaToko(S.user.tokoId)) : ''}</span></p>${btn('sandi', 'Ganti kata sandi', { i: 'kunci' })} ${btn('keluar', 'Keluar', { i: 'keluar' })}</section><section class="kartu sempit"><h2>Pasang di layar utama</h2><p>Supaya mudah dibuka saat mati lampu, pasang aplikasi ini di HP atau komputer.</p>${window.AJPasang ? btn('pasang', 'Pasang sekarang', { k: 'utama', i: 'masuk' }) : '<p class="catat">Buka menu browser (titik tiga), lalu pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.</p>'}</section>`;
    const isi = {
      perusahaan() {
        const m = AJ.atur('modeFee');
        return `<form id="f-atur" class="kartu sempit"><h2>Perusahaan</h2>${isian('Nama perusahaan', 'perusahaan', { nilai: AJ.atur('perusahaan'), wajib: 1 })}${isian('Rekening pusat (tampil di Verifikasi)', 'rekening', { nilai: AJ.atur('rekening'), contoh: 'Nama bank dan pemilik rekening', ket: 'Terlihat oleh semua pengguna.' })}
        <h2>Rumus Fee</h2>${[['KG', 'Margin per Kg', 'Fee = Harga per Kg − Md per Kg. TTL Fee = Fee × Kg.'], ['NOTA', 'Nilai total nota', 'Fee = Harga Jual − Md total. TTL Fee = Fee, tidak dikali Kg lagi.'], ['DOKUMEN', 'Persis tertulis di dokumen', 'Fee = Harga Jual − Md. TTL Fee = Fee × Kg. Hati-hati: Kg terhitung dua kali.']].map(x => `<label class="radio"><input type="radio" name="modeFee" value="${x[0]}" ${m === x[0] ? 'checked' : ''}><span><b>${x[1]}</b><small>${x[2]}</small></span></label>`).join('')}
        <label class="cek"><input type="checkbox" name="terapkan"><span>Hitung ulang fee semua transaksi lama dengan rumus ini</span></label>
        <h2>Stok</h2><label class="cek"><input type="checkbox" name="stokMinus" ${AJ.atur('stokMinus') === '1' ? 'checked' : ''}><span>Izinkan penjualan walau stok tidak cukup</span></label><footer><button class="btn utama">Simpan pengaturan</button></footer></form>`;
      },
      toko: () => `<section class="kartu rapat"><h2>Toko ${btn('toko-form', 'Tambah toko', { i: 'input', k: 'kecil' })}</h2>${tabel([['Kode'], ['Nama'], ['Alamat'], ['Stok minimum (Kg)', 'r'], ['Status'], ['']], daftarToko(true).map(t => ({ sel: [esc(t.kode), `<b>${esc(t.nama)}</b>${t.pusat ? '<small>Pusat penerimaan transfer</small>' : ''}`, esc(t.alamat || '-'), F.num(t.stokMin), badge(t.aktif ? 'AKTIF' : 'NONAKTIF'), btn('toko-form', 'Ubah', { id: t.id, k: 'kecil' })] })), { id: 'toko' })}</section>`,
      pengguna: () => `<section class="kartu rapat"><h2>Pengguna ${btn('user-form', 'Tambah pengguna', { i: 'input', k: 'kecil' })}</h2>${tabel([['Nama'], ['Nama pengguna'], ['Role'], ['Toko'], ['Status'], ['']], AJ.semua('Pengguna').sort((a, b) => a.dibuat < b.dibuat ? -1 : 1).map(u => ({ sel: [`<b>${esc(u.nama)}</b>`, esc(u.username), (ROLE[u.role] || ROLE.operator) + ((AJ.ambil('Toko', u.tokoId) || {}).pusat ? '<small>termasuk cek transfer</small>' : ''), u.role !== 'superadmin' ? esc(namaToko(u.tokoId)) : 'Semua toko', badge(u.aktif ? 'AKTIF' : 'NONAKTIF'), `<div class="tombol">${btn('user-form', 'Ubah', { id: u.id, k: 'kecil' })}${u.id === S.user.id ? '' : btn('user-reset', 'Reset sandi', { id: u.id, k: 'kecil' })}</div>`] })), { id: 'user' })}</section>`,
      aktivitas: () => S.audit ? `<section class="kartu rapat"><h2>500 aktivitas terakhir</h2>${tabel([['Waktu'], ['Pengguna'], ['Toko'], ['Aksi'], ['Objek'], ['Rincian']], S.audit.map(x => ({ sel: [F.waktu(x[0]), esc(x[1]), esc(x[3] ? namaToko(x[3]) : '-'), `<b>${esc(UI.JUDUL(x[4]))}</b>`, esc(x[5] || '-'), esc(x[6] || '-')] })), { id: 'audit' })}</section>` : '<section class="kartu"><p class="redup">Memuat aktivitas…</p></section>'
    };
    return kepala('Pengaturan', '', btn('sandi', 'Ganti kata sandi', { i: 'kunci' })) + `<div class="barper">${segmen('atr-tab', [['perusahaan', 'Perusahaan dan rumus'], ['toko', 'Toko'], ['pengguna', 'Pengguna'], ['aktivitas', 'Riwayat aktivitas']], S.atr)}</div>` + isi[S.atr]();
  }

  window.Hal = { dashboard, input, data, stok, bayar, piutang, laporan, verifikasi, beranda, saran, ringkasBarang, notaSamping, kembalian, atur: aturan, hitungDraf, drafBaru, pusat, langkahOk, isiLaporan, geserPeriode, tokoAktif, daftarToko, sa, btn, aksiBayar, infoBayar, cid, ROLE };
})();
