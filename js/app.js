/* Kerangka aplikasi: masuk, navigasi, rincian, dan semua tindakan pengguna. */
(function () {
  'use strict';
  const { F, ST } = AJ, { $, $$, esc, ikon, isian, badge, toast, sibuk, dialog, tutup, yakin, keAngka, namaToko } = UI, { api, kirimAman, Sesi, Gudang, Antre } = AJApi, S = window.S, H = window.Hal, HL = window.Layar, J = window.Kasir, { btn, angka, baris } = H;
  HL.kasir = J.halaman;

  /* ---------- navigasi: lima tombol, isinya menurut peran ---------- */
  const NAV = () => H.pusat() ? [['ringkasan', 'Ringkasan', 'ringkasan'], ['cabang', 'Cabang', 'cabang'], ['verifikasi', 'Verifikasi', 'verifikasi'], ['laporan', 'Laporan', 'bulanan'], ['menu', 'Pengaturan', 'atur']] : [['beranda', 'Beranda', 'rumah'], ['stok', 'Stok', 'tetes'], ['kasir', 'Kasir', 'keluarstok'], H.kasir() ? ['riwayat', 'Riwayat', 'data'] : ['laporan', 'Laporan', 'bulanan'], ['menu', 'Pengaturan', 'atur']];
  const LAMA = { input: 'kasir', data: 'riwayat', bayar: 'pembayaran', dashboard: 'laporan', keuangan: 'laporan', fee: 'laporan', harian: 'laporan', bulanan: 'laporan', tahunan: 'laporan', toko: 'cabang', pembelian: 'stok', sistem: 'akun', atur: 'akun', pengaturan: 'akun' };
  const boleh = h => h !== 'sandi' && bolehHal(h), bolehHal = h => NAV().some(x => x[0] === h) || HL.bolehRute(h) || (h === 'kasir' && S.draf && S.draf.ubah && !H.kasir());
  const induk = () => (NAV().find(x => x[0] === S.hal) || NAV()[4])[0];

  /* ---------- masuk ---------- */
  function layarMasuk(pesan) {
    AJApi.berhenti(); S.user = null; tutup(); document.title = 'Masuk | ANUGRAH JAYA 22'; document.body.className = '';
    let nama = ''; try { nama = localStorage.getItem('aj_nama') || ''; } catch (e) { /* mode privat */ }
    $('#app').innerHTML = `<main class="masuk"><form id="f-masuk"><img src="img/logo.png" alt="ANUGRAH JAYA 22" width="240" height="147"><h1>Masuk</h1><p>Pakai akun dari Administrator Pusat.</p>${pesan ? `<p class="kabar merah">${ikon('peringatan')}<span>${esc(pesan)}</span></p>` : ''}${isian('Nama pengguna', 'username', { wajib: 1, fokus: !nama, nilai: nama, auto: 'username', attr: 'autocapitalize="none" spellcheck="false"' })}${isian('Kata sandi', 'password', { tipe: 'password', wajib: 1, fokus: !!nama, auto: 'current-password' })}<button class="btn merah lebar"><span>Masuk</span>${ikon('login')}</button></form></main>`;
  }
  function formSandi(wajib) {
    dialog(wajib ? 'Buat kata sandi baru' : 'Ganti kata sandi', `<form id="f-sandi">${wajib ? '<p>Kata sandi awal harus diganti sebelum memakai aplikasi.</p>' : ''}${isian(wajib ? 'Kata sandi awal' : 'Kata sandi lama', 'lama', { tipe: 'password', wajib: 1, fokus: 1, auto: 'current-password' })}${isian('Kata sandi baru', 'baru', { tipe: 'password', wajib: 1, auto: 'new-password', ket: 'Minimal 8 karakter, berisi huruf dan angka.' })}${isian('Ulangi kata sandi baru', 'ulang', { tipe: 'password', wajib: 1, auto: 'new-password' })}<footer>${wajib ? '<button type="button" class="btn" data-aksi="keluar">Keluar</button>' : ''}<button class="btn utama">Simpan</button></footer></form>`, { wajib });
  }
  async function mulai() {
    S.user = Sesi.data.user; Object.assign(S, { mode: 'toko', cab: '', lap: Object.assign({}, S.lap, { cab: null }), draf: null, audit: null, cari: '', n: 1, pel: '' });
    if (S.user.wajibGanti) { const u = S.user; layarMasuk(); S.user = u; return formSandi(true); }
    // Buka dari simpanan perangkat dulu: cepat, dan tetap bisa tanpa internet
    const u = S.user, simpanan = await Gudang.ambil(AJApi.kunciData(u)), draf = await Gudang.ambil(J.kunciDraf()); await Antre.muat(); if (S.user !== u) return;
    if (draf && !draf.selesai && draf.items && (draf.nama || draf.items.some(i => i.jrg)) && !Antre.daftar().some(x => x.cid === draf.cid)) { S.draf = draf; S.pulih = 1; }
    if (simpanan && simpanan.rev) { AJ.cairkan(simpanan); await Antre.muat(); kerangka(); AJApi.mulai(); rute(); AJApi.cek(); return; }
    $('#app').innerHTML = `<div class="tungguan" role="status"><img src="img/logo.png" alt="ANUGRAH JAYA 22" width="170" height="104"><p>Mengambil data…</p><i></i></div>`;
    AJ.kosongkan();
    try { await api('sync'); } catch (e) { if (e.kode === 'SESI') return; $('#app').innerHTML = `<div class="tungguan"><img src="img/logo.png" alt="ANUGRAH JAYA 22" width="170" height="104"><p>${esc(e.message)}</p><button class="btn utama" data-aksi="ulang"><span>Coba lagi</span></button></div>`; return; }
    await Antre.muat(); kerangka(); AJApi.mulai(); rute(); AJApi.cek();
  }

  /* ---------- kerangka ---------- */
  const susunan = () => [S.user.role, S.mode, H.lihatFee(), NAV().map(x => x[0])].join();
  function kerangka() {
    if (H.sa() && !S.user.tokoId) S.user = Object.assign({}, S.user, { tokoId: H.pusatId() });
    S.susunan = susunan(); document.body.classList.toggle('pusat', H.pusat());
    $('#app').innerHTML = `<a class="lompat" href="#isi" data-aksi="lompat">Langsung ke isi</a>
      <header class="atas"><a class="merek" href="#/${NAV()[0][0]}" aria-label="Halaman awal"><img src="img/logo.png" alt="ANUGRAH JAYA 22" width="64" height="40"></a>${H.sa() ? `<div class="tukar" role="group" aria-label="Tampilan"><button type="button" data-aksi="mode" data-n="toko" aria-pressed="${!H.pusat()}">${esc(namaToko(H.unit()))}</button><button type="button" data-aksi="mode" data-n="pusat" aria-pressed="${H.pusat()}">Semua cabang<b class="hitung"></b></button></div>` : `<p class="tempat"><b>${esc(namaToko(H.unit()))}</b><small>${esc(S.user.nama)}, ${H.ROLE[S.user.role] || 'Admin Cabang'}</small></p>`}
      <nav class="navatas" aria-label="Menu utama">${NAV().map(x => `<a href="#/${x[0]}" data-nav="${x[0]}">${x[1]}${x[0] === 'verifikasi' ? '<b class="hitung"></b>' : ''}</a>`).join('')}</nav><button type="button" class="carib" data-aksi="cari" aria-label="Cari pelanggan atau nota">${ikon('cari')}<span>Cari pelanggan atau nota</span></button><button type="button" class="kotakik lonceng" data-aksi="lonceng" aria-label="Notifikasi">${ikon('lonceng')}<b id="n-notif"></b></button><a class="avatar" href="#/akun" aria-label="Akun saya, ${esc(S.user.nama)}" title="${esc(S.user.nama)}"><i>${esc(S.user.nama.charAt(0).toUpperCase())}</i><span><b>${esc(S.user.nama)}</b><small>${H.ROLE[S.user.role] || 'Admin Cabang'}</small></span></a></header>
      <div id="status" role="status"></div><main id="isi" tabindex="-1"></main>
      <nav class="navbawah" aria-label="Menu utama">${NAV().map(x => `<a href="#/${x[0]}" data-nav="${x[0]}">${x[0] === 'kasir' ? `<i class="tambah">${ikon('input')}</i>` : ikon(x[2])}<span>${x[1]}</span>${x[0] === 'verifikasi' ? '<b class="hitung"></b>' : ''}</a>`).join('')}</nav>`;
  }
  function rute() {
    if (!S.user || !$('#isi')) return;
    let [h, arg] = location.hash.replace(/^#\/?/, '').split('/'); if (LAMA[h]) { h = LAMA[h]; arg = ''; }
    if (!boleh(h)) { h = NAV()[0][0]; arg = ''; history.replaceState(null, '', '#/' + h); }
    if (h === 'cabang' && H.sa() && !H.pusat()) gantiMode('pusat');
    if (S.hal === 'kasir' && h !== 'kasir' && S.draf && (S.draf.ubah || S.draf.selesai)) S.draf = null;
    if (h !== S.hal || (arg || '') !== S.arg) { S.n = 1; if (h !== S.hal) S.cari = ''; }
    S.hal = h; S.arg = decodeURIComponent(arg || ''); if (h === 'aktivitas') muatAudit();
    gambar(); scrollTo(0, 0);
  }
  function gambar() {
    if (!S.user || !$('#isi')) return; if (!boleh(S.hal)) return rute();
    const f = document.activeElement, id = f && f.id, kunci = f && f.name && f.form && f.form.id, pos = f && 'selectionStart' in f ? (() => { try { return [f.selectionStart, f.selectionEnd]; } catch (e) { return null; } })() : null, gl = $$('#isi .pilihan').map(e => e.scrollLeft), lp = document.body.dataset.hal === S.hal ? $$('#isi .lipatan').map(e => e.open) : [];
    $('#isi').innerHTML = HL[S.hal](S.arg); $$('#isi .pilihan').forEach((e, i) => { e.scrollLeft = gl[i] || 0; }); $$('#isi .lipatan').forEach((e, i) => { if (lp[i]) e.open = true; });   // bagian yang sedang dibuka tidak tertutup saat ada data baru
    const b = id && id !== 'isi' ? document.getElementById(id) : kunci ? $(`#${kunci} [name="${f.name}"]`) : null; if (b && !$('#lapis').innerHTML) { b.focus({ preventScroll: true }); if (pos && pos[0] !== null) try { b.setSelectionRange(...pos); } catch (e) { /* isian tanpa seleksi */ } }
    const g = induk(); $$('[data-nav]').forEach(a => { a.dataset.nav === g ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    document.body.classList.toggle('layarkasir', S.hal === 'kasir'); document.body.dataset.hal = S.hal;
    if (S.hal === 'kasir') { J.simpanDraf(); if (S.pulih) { S.pulih = 0; toast('Catatan yang tadi belum selesai dibuka kembali.', 'info'); } }
    const h1 = $('#isi h1'); document.title = (h1 && S.hal !== 'beranda' ? h1.textContent : (NAV().find(x => x[0] === S.hal) || ['', 'ANUGRAH JAYA 22'])[1]) + ' | ANUGRAH JAYA 22'; lencana();
  }
  function lencana() {
    const n = AJ.semua('Notifikasi').filter(x => !x.dibacaOleh).length, e = $('#n-notif'); if (e) e.textContent = n > 99 ? '99+' : n || ''; if (!n) Bunyi.henti(); else if (Bunyi.aktif()) Bunyi.goyang(true); document.title = (n ? '(' + n + ') ' : '') + document.title.replace(/^\(\d+\) /, '');
    $$('.hitung').forEach(v => { v.textContent = AJ.semua('Pembayaran').filter(b => b.metode === 'TRANSFER' && b.status === ST.TUNGGU && !b.lokal).length || ''; }); status();
  }
  function status() {
    const e = $('#status'); if (!e) return; const a = Antre.daftar(), g = a.filter(x => x.gagal).length, p = AJApi.putus();
    e.className = g ? 'gagal' : p ? 'putus' : a.length ? 'kirim' : '';
    e.innerHTML = g || p || a.length ? `<span>${g ? `<b>${g} catatan ditolak.</b> Perlu diperiksa.` : p ? '<b>Tanpa internet.</b> Kasir tetap bisa dipakai.' : 'Mengirim catatan…'}</span>${a.length ? `<button type="button" data-aksi="antrean">${a.length} belum terkirim</button>` : ''}` : '';
  }
  function lembarNotif() {
    Bunyi.henti();
    const a = AJ.semua('Notifikasi').sort((x, y) => x.waktu < y.waktu ? 1 : -1).slice(0, 60), W = { MASUK: 'hijau', BELUM: 'merah', PERIKSA: 'oranye', BARU: 'oranye' }, I = { MASUK: 'terima', BELUM: 'tolak', PERIKSA: 'jam', BARU: 'transfer' };
    dialog('Notifikasi', (a.some(n => !n.dibacaOleh) ? btn('baca-semua', 'Tandai semua sudah dibaca', { k: 'kecil' }) : '') + H.daftar(a.map(n => `<button type="button" class="baris notif ${n.dibacaOleh ? '' : 'baru'}" data-aksi="notif" data-id="${n.id}"><i class="bul ${W[n.jenis] || ''}">${ikon(I[n.jenis] || 'lonceng')}</i><span class="kr"><span>${esc(UI.rapiRp(n.pesan))}</span><small>${F.waktu(n.waktu)}</small></span></button>`), 'Belum ada notifikasi.'), { buka: lembarNotif });
  }

  /* ---------- rincian ---------- */
  const riwayat = b => { const a = AJ.semua('RiwayatStatus').filter(r => r.pembayaranId === b.id).sort((x, y) => x.waktu < y.waktu ? -1 : 1); return a.length ? `<ol class="jejak">${a.map(r => `<li>${badge(r.ke)}<small>${esc(r.oleh)}, ${F.waktu(r.waktu)}</small>${r.alasan ? `<p>${esc(r.alasan)}</p>` : ''}</li>`).join('')}</ol>` : ''; };
  const asli = id => Antre.peta[id] || id, notaAda = id => AJ.hitung().notaId.get(asli(id)) || void toast('Nota tidak ditemukan.', 'gagal');
  /** Tombol yang boleh dipakai akun ini untuk satu pembayaran. */
  function aksiBayar(b) {
    if (b.lokal) return ''; const milik = H.sendiri(b.tokoId);
    return [b.bukti && btn('bukti', 'Lihat bukti', { id: b.id, i: 'mata' }), b.metode === 'TRANSFER' && b.status !== ST.MASUK && milik && btn('lengkapi', b.bukti ? 'Ganti bukti' : 'Tambah bukti', { id: b.id, i: 'masuk' }),
      b.metode === 'GIRO' && H.admin() && milik && b.status !== ST.CAIR && btn('giro', 'Sudah cair', { id: b.id, n: ST.CAIR, i: 'terima', k: 'hijau' }), b.metode === 'GIRO' && H.admin() && milik && b.status === ST.GIRO && btn('giro', 'Ditolak bank', { id: b.id, n: ST.TOLAK, i: 'tolak' }),
      H.cekTransfer() && b.metode === 'TRANSFER' && b.status === ST.TUNGGU && btn('ke-verifikasi', 'Verifikasi', { id: b.id, i: 'verifikasi', k: 'utama' }), H.bolehHapusBayar(b) && btn('bayar-hapus', 'Hapus', { id: b.id, k: 'garismerah' })].filter(Boolean).join('');
  }
  function lihatNota(id) {
    id = asli(id); const n = AJ.hitung().notaId.get(id), lokal = String(id).startsWith('L:'); if (!n) return lokal ? tutup() : (tutup(), toast('Transaksi sudah dihapus atau tidak tersedia.', 'gagal'));
    const fee = H.lihatFee();
    dialog('Nota ' + n.kode, `<div class="nota"><div class="kepalanota"><div><h3>${esc(n.nama)}</h3><p>${F.hari(n.tanggal)}, ${F.tglPjg(n.tanggal)}</p><p>${esc(namaToko(n.tokoId))}</p></div>${badge(UI.statusNota(n))}</div>
      ${n.items.map(i => `<section class="muatannota">${n.items.length > 1 ? `<h4>${esc(i.namaBarang)}</h4>` : ''}${H.kilo(i.kg)}${H.tangki(i.stokAwal, i.kg)}<p>${i.langsung ? '' : `${F.num(i.jrg)} ${esc(AJ.atur('wadah'))} × ${F.num(i.isi)} Kg. `}Stok ${F.num(i.stokAwal)} jadi ${F.num(i.stokAkhir)} Kg</p>${angka([['Harga per Kg', F.rp(i.harga)], fee && ['MD per Kg', F.rp(i.md)], fee && ['Fee per Kg', F.rp(i.fee), i.fee < 0 ? 'min' : ''], fee && ['Total Fee', F.rp(i.ttlFee), i.ttlFee < 0 ? 'min' : ''], fee && ['Total modal', F.rp(Math.round(i.md * i.kg))], ['Harga jual', F.rp(i.hargaJual), 'tebal']])}</section>`).join('')}
      ${n.items.length > 1 ? angka([['Total harga jual', F.rp(n.hargaJual), 'besar']]) : ''}<h4>Pembayaran</h4>${n.bayar.length ? n.bayar.map(b => `<div class="satubayar"><div><b>${UI.metode(b)}</b><span>${F.rp(b.nominal)}</span></div>${b.metode === 'CASH' ? '' : badge(b.status)}${b.referensi ? `<small>Ref. ${esc(b.referensi)}</small>` : ''}${b.lokal ? '' : `<button type="button" class="tautan" data-aksi="bayar-lihat" data-id="${b.id}">Rincian</button>`}</div>`).join('') : '<p class="redup">Belum ada pembayaran saat nota dibuat.</p>'}
      ${angka([['Sisa sekarang', F.rp(n.sisa)], ['Sisa nota lama', F.rp(n.lama)], ['Total sisa', F.rp(n.totalSisa), 'besar']], 'kotaksisa')}${n.sisa > 0 && n.terbuka < n.sisa ? `<p class="kabar hijau">${ikon('cek')}<span>${n.terbuka ? `Tinggal ${F.rp(n.terbuka)} setelah pelunasan` : 'Sudah tertutup oleh pelunasan'}</span></p>` : ''}${n.lebih ? `<p class="redup">Kelebihan bayar ${F.rp(n.lebih)} dicatat terpisah.</p>` : ''}
      ${n.lunasi.length ? '<h4>Dibayar lewat Pembayaran piutang</h4>' + n.lunasi.map(x => `<div class="satubayar"><div><b>${F.tglPdk(x.b.tanggal)}, ${UI.metode(x.b)}</b><span>${F.rp(x.nominal)}</span></div><small>Dicatat ${esc(x.b.dibuatOleh)}</small>${x.b.lokal ? '' : `<button type="button" class="tautan" data-aksi="bayar-lihat" data-id="${x.b.id}">Rincian</button>`}</div>`).join('') : ''}
      ${n.catatan ? `<h4>Catatan</h4><p>${esc(n.catatan)}</p>` : ''}<p class="redup">Dicatat ${esc(n.dibuatOleh)}, ${F.waktu(n.dibuat)}${n.diubah ? `. Diubah ${esc(n.diubahOleh)}, ${F.waktu(n.diubah)}` : ''}</p>
      <div class="dua">${btn('kw-form', 'Cetak kuitansi', { id: n.id, i: 'cetak', k: 'utama' })}${btn('nota-wa', 'WhatsApp', { id: n.id, i: 'wa' })}</div><div class="dua">${btn('nota-cetak', 'Struk kecil', { id: n.id, i: 'cetak' })}${btn('nota-unduh', 'Unduh struk', { id: n.id, i: 'excel' })}</div>${lokal ? btn('antre-batal', 'Batalkan nota ini', { id: n.id.slice(2), k: 'garismerah lebar' }) : H.sa() && !H.sendiri(n.tokoId) ? `<p class="redup">Nota cabang hanya bisa dilihat dari Pusat.</p>${n.trf > n.trfTunggu ? btn('nota-hapus', 'Batalkan nota', { id: n.id, k: 'garismerah lebar' }) : ''}` : H.admin() ? `<div class="dua">${btn('nota-ubah', 'Ubah nota', { id: n.id, i: 'pena' })}${btn('nota-hapus', 'Hapus nota', { id: n.id, k: 'garismerah' })}</div>` : ''}</div>`, { buka: () => lihatNota(id) });
  }
  function lihatBayar(id) {
    const b = AJ.ambil('Pembayaran', id); if (!b) return tutup();
    const bk = !b.transaksiId && (AJ.hitung().pel.get(b.pelangganId) || { buku: [] }).buku.find(x => x.b && x.b.id === id), untuk = bk ? bk.b.untuk : [];
    dialog(b.transaksiId ? 'Pembayaran nota ' + b.kode : 'Pelunasan piutang', `<div class="nota"><b class="uangraksasa">${F.rp(b.nominal)}</b>${badge(b.status)}${angka([['Pelanggan', esc(b.pelanggan)], ['Cabang', esc(namaToko(b.tokoId))], ['Metode', UI.metode(b)], ['Tanggal bayar', F.tglPjg(b.tanggal)], b.referensi && [b.metode === 'GIRO' ? 'Nomor cek/giro' : 'Referensi', esc(b.referensi)], ['Dicatat oleh', esc(b.dibuatOleh) + ', ' + F.waktu(b.dibuat)], b.verifikator && ['Diperiksa oleh', esc(b.verifikator)]])}${untuk.length ? '<h4>Untuk nota</h4>' + angka(untuk.map(x => [x.id === 'AWAL' ? 'Sisa nota lama awal' : esc(x.kode), F.rp(x.nominal)])) : ''}${b.alasan ? `<p class="kabar oranye">${ikon('peringatan')}<span>${esc(b.alasan)}</span></p>` : ''}${riwayat(b)}<div class="tumpuk">${!b.transaksiId && !b.lokal && !AJ.GAGAL.has(b.status) ? `<div class="dua">${btn('kw-lunas', 'Cetak kuitansi', { id: b.id, i: 'cetak', k: 'utama' })}${btn('kw-lunas-wa', 'WhatsApp', { id: b.id, i: 'wa' })}</div>` : ''}${b.transaksiId && AJ.hitung().notaId.has(b.transaksiId) ? btn('nota', 'Buka nota', { id: b.transaksiId, i: 'data' }) : ''}${aksiBayar(b)}</div></div>`, { buka: () => lihatBayar(id) });
  }
  /** Nota yang masih punya sisa, paling lama di atas. Yang belum terkirim ke server belum bisa dibayar. */
  const notaBuka = c => c.terbuka.filter(e => !e.n || !e.n.lokal), total = (x, k) => x.reduce((s, y) => s + y[k], 0);
  const pilihNota = c => notaBuka(c).map(e => `<label class="cek"><input type="checkbox" name="nota" value="${esc(e.id)}" checked><span><b>${e.n ? 'Nota ' + esc(e.n.kode) : 'Sisa nota lama awal'}</b><small>${e.n ? F.tglPdk(e.n.tanggal) + ', ' : ''}sisa ${F.rp(e.sisa)}</small><small class="jatah" data-jatah="${esc(e.id)}"></small></span></label>`).join('') || '<p class="redup">Nota pelanggan ini masih menunggu terkirim.</p>';
  /** Membagi jumlah dibayar ke nota yang dicentang, mulai dari yang paling lama. */
  function alokasiLunas(f) {
    const c = AJ.hitung().pel.get(f.pelangganId.value), id = $$('[name=nota]', f).filter(x => x.checked).map(x => x.value), pilih = notaBuka(c).filter(e => id.includes(e.id)); let n = keAngka(f.nominal.value);
    const bagi = pilih.map(e => { const v = Math.min(n, e.sisa); n -= v; return { id: e.id, nominal: v }; }).filter(x => x.nominal > 0); return { pilih, bagi, lebih: n };
  }
  function tulisLunas(f) { const { bagi, lebih } = alokasiLunas(f); $$('[data-jatah]', f).forEach(e => { const x = bagi.find(y => y.id === e.dataset.jatah); e.textContent = x ? 'Dibayar ' + F.rp(x.nominal) : ''; }); $('#lunas-lebih').innerHTML = lebih > 0 ? `<p class="kabar merah">${ikon('peringatan')}<span>Lebih ${F.rp(lebih)} dari sisa nota yang dipilih.</span></p>` : ''; }
  /** Pelunasan dicatat tersendiri dan dialokasikan ke nota yang dipilih. Nota lamanya tidak diubah. */
  function formLunas(id) {
    const tk = H.cakup(), a = [...AJ.hitung().pel.values()].filter(c => c.jalan > 0 && !c.p.lokal && AJ.cocokToko(tk)(c.p)).sort((x, y) => x.p.nama.toLowerCase() < y.p.nama.toLowerCase() ? -1 : 1); if (!a.length) return toast('Tidak ada piutang yang perlu dilunasi.', 'info');
    const c = a.find(x => x.p.id === id) || a[0];
    dialog('Catat pelunasan', `<form id="f-lunas" data-cid="${H.cid()}">${id ? `<input type="hidden" name="pelangganId" value="${c.p.id}"><p class="besarp">${esc(c.p.nama)}</p>` : isian('Pelanggan', 'pelangganId', { pilih: a.map(x => [x.p.id, x.p.nama + (tk ? '' : ' (' + namaToko(x.p.tokoId) + ')')]), nilai: c.p.id })}<div class="kotaksisa" id="lunas-sisa">${angka([['Total sisa', F.rp(c.jalan), 'besar']])}</div><fieldset class="notalunas"><legend>Nota yang dibayar</legend><div class="pilihkw" id="lunas-nota"></div></fieldset>
      <fieldset class="metode"><legend>Dibayar dengan</legend>${[['CASH', 'Cash'], ['TRANSFER', 'Transfer'], ['GIRO', 'Cek/Giro']].map((x, i) => `<label><input type="radio" name="metode" value="${x[0]}" ${i ? '' : 'checked'}><span>${x[1]}</span></label>`).join('')}</fieldset>${isian('Jumlah dibayar', 'nominal', { angka: 'uang', awal: 'Rp.', wajib: 1 })}<div id="lunas-lebih" aria-live="polite"></div>${isian('Tanggal bayar', 'tanggal', { tipe: 'date', nilai: AJ.kini(), wajib: 1 })}
      <div data-mt="TRANSFER GIRO" hidden>${isian('Nomor referensi (boleh kosong)', 'referensi', { maks: 60 })}</div><div data-mt="TRANSFER" hidden>${UI.unggah(0, 'name="bukti"')}<p class="redup">${H.unit() === H.pusatId() ? 'Langsung tercatat diterima.' : 'Dikirim ke Pusat untuk dikonfirmasi.'}</p></div><footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan pelunasan</button></footer></form>`);
    const f = $('#f-lunas'), isiNota = () => { const x = AJ.hitung().pel.get(f.pelangganId.value); $('#lunas-sisa').innerHTML = angka([['Total sisa', F.rp(x.jalan), 'besar']]); $('#lunas-nota').innerHTML = pilihNota(x); f.nominal.value = UI.isiUang(total(alokasiLunas(f).pilih, 'sisa')); tulisLunas(f); };
    if (f.pelangganId.tagName === 'SELECT') f.pelangganId.onchange = isiNota; isiNota();
    $('#lunas-nota').onchange = () => { f.nominal.value = UI.isiUang(total(alokasiLunas(f).pilih, 'sisa')); tulisLunas(f); }; f.nominal.addEventListener('input', () => tulisLunas(f));
    $$('[name=metode]', f).forEach(r => { r.onchange = () => { $$('[data-mt]', f).forEach(e => { e.hidden = !e.dataset.mt.split(' ').includes(f.metode.value); }); }; });
  }

  /** Cetak kuitansi di A4. daftar = kuitansi yang sudah pasti, null = pilih dari Riwayat yang sedang tampil. */
  let kwDaftar = [];
  function formKuitansi(daftar) {
    const banyak = !daftar, pil = (nama, judul, a, v) => `<fieldset class="metode"><legend>${judul}</legend>${a.map(x => `<label><input type="radio" name="${nama}" value="${x}" ${x === v ? 'checked' : ''}><span>${x}</span></label>`).join('')}</fieldset>`;
    kwDaftar = daftar || HL.notaRiwayat().filter(n => !n.lokal).slice(0, 100).map(Ekspor.kuitansiNota); if (!kwDaftar.length) return toast('Belum ada nota pada periode ini.', 'info');
    dialog('Cetak kuitansi', `<form id="f-kw">${banyak ? `<div class="kepalakw"><p class="redup">Dari Riwayat yang sedang tampil</p><button type="button" class="tautan" data-aksi="kw-semua">Pilih semua</button></div><div class="pilihkw">${kwDaftar.map((k, i) => `<label class="cek"><input type="checkbox" name="pilih" value="${i}"><span><b>${esc(k.nama)}</b><small>${esc(k.kode)}, ${F.tglPdk(k.tanggal)}, ${F.rp(k.total)}</small></span></label>`).join('')}</div>` : `<p class="besarp">${esc(kwDaftar[0].nama)}</p>`}
      ${pil('per', 'Kuitansi dalam 1 lembar A4', [3, 4], banyak ? 4 : 3)}${pil('rangkap', 'Rangkap tiap kuitansi', [1, 2, 3, 4], banyak ? 1 : 3)}<p class="redup" id="kw-hitung" aria-live="polite"></p><footer><button type="button" class="btn" data-aksi="kw-unduh"><span>Unduh PDF</span></button><button class="btn utama">Cetak</button></footer></form>`);
    $('#f-kw').onchange = hitungKw; hitungKw();
  }
  const ambilKw = () => { const f = $('#f-kw'), c = $$('[name=pilih]', f); return [c.length ? c.filter(x => x.checked).map(x => kwDaftar[+x.value]) : kwDaftar, +f.per.value, +f.rangkap.value]; };
  function hitungKw() { const [a, per, r] = ambilKw(), n = a.length * r; $('#kw-hitung').textContent = n ? `${n} kuitansi, ${Math.ceil(n / per)} lembar A4. ${r > 1 ? 'Rangkap: ' + ['pelanggan', 'arsip toko', 'arsip pusat', 'salinan'].slice(0, r).join(', ') + '.' : ''}` : 'Pilih nota yang akan dicetak.'; }
  const pilihanKw = () => { const p = ambilKw(); return p[0].length ? p : void toast('Pilih dulu nota yang akan dicetak.', 'info'); };
  const kirim = (aksi, d, ok) => api(aksi, d).then(r => { if (ok) toast(ok); return r; });
  const kirimLuring = (aksi, d, ok) => { d.tokoId = d.tokoId || H.unit(); return kirimAman(aksi, d).then(r => { toast(r.antre ? 'Tersimpan di perangkat. Dikirim saat internet kembali.' : ok); return r; }); };
  async function muatAudit() { try { S.audit = (await api('audit.daftar')).audit; } catch (e) { S.audit = S.audit || []; toast(e.message, 'gagal'); } if (S.user && S.hal === 'aktivitas') gambar(); }
  const tampilSandi = (u, s) => dialog('Kata sandi sementara', `<p>Berikan ke pengguna <b>${esc(u)}</b>. Hanya tampil sekali dan wajib diganti saat pertama masuk.</p><p class="kode">${esc(s)}</p><footer><button type="button" class="btn" data-aksi="salin" data-n="${esc(s)}">Salin</button><button type="button" class="btn utama" data-aksi="tutup">Selesai</button></footer>`);
  const pilihToko = () => H.pusat() ? isian('Cabang', 'tokoId', { pilih: H.cabang().map(t => [t.id, t.nama]), nilai: S.cab || H.unit(), wajib: 1 }) : '';
  const kaki = (teks, lain) => `<footer>${lain || ''}<button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">${teks}</button></footer>`;
  const gantiMode = m => { if (S.mode === m) return; S.mode = m; S.cab = ''; S.lap.cab = null; S.pel = ''; kerangka(); };
  /** Sesudah pembelian dicatat: bila harga belinya berbeda dari MD, tawarkan mengganti MD. Tidak pernah berubah tanpa persetujuan. */
  async function tanyaMd(antre, tokoId, barangId, beli, tanggal) {
    const b = AJ.ambil('Barang', barangId), pusat = tokoId === H.pusatId(), h = AJ.hargaPakai(tokoId, barangId);
    if (!b || !beli || beli === h.md || !H.lihatFee() || (pusat && !H.sa())) return;
    // Pembelian lama yang baru dicatat tidak boleh menimpa MD dari pembelian yang lebih baru
    if (AJ.semua('Stok').some(s => s.jenis === 'MASUK' && s.tokoId === tokoId && s.barangId === barangId && s.hargaBeli && s.tanggal > tanggal)) return;
    if (antre) { toast('Harga beli berbeda dari MD. Periksa menu Harga dan modal saat internet kembali.', 'info'); return; }
    const fee = h.harga - beli, ya = await yakin('Harga beli berbeda dari MD', '', 'Ubah MD', { kelas: 'utama', tidak: 'Biarkan', html: `<p>Pembelian sudah dicatat. Ubah MD menjadi <b>${F.rp(beli)}</b>?</p>` + angka([['MD sekarang', h.md ? F.rp(h.md) : 'Belum diisi'], ['Harga beli', F.rp(beli)], h.harga && ['Harga jual', F.rp(h.harga)], h.harga && ['Fee per Kg menjadi', F.rp(fee), fee < 0 ? 'min' : '']].filter(Boolean)) + (h.harga && fee < 0 ? '<p class="kabar merah">Harga jual lebih kecil dari harga beli. Naikkan harga jual di menu Harga dan modal.</p>' : '') + `<p class="redup">${pusat ? 'Berlaku untuk nota baru di Toko Pusat dan cabang yang belum mengisi harga sendiri.' : 'Berlaku untuk nota baru di ' + esc(namaToko(tokoId)) + '.'} Nota lama tidak berubah.</p>` });
    if (!ya) return;
    sibuk(null, async () => {
      // Cabang yang masih ikut harga jual Pusat tetap ikut: harga 0 berarti memakai harga Pusat
      await (pusat ? kirim('barang.simpan', { id: b.id, nama: b.nama, harga: b.harga, md: beli, isi: b.isi, aktif: b.aktif }) : kirim('harga.cabang', { tokoId, barangId, harga: h.c ? h.c.harga : 0, md: beli }));
      const d = S.draf; if (d && !d.ubah && d.items && d.tokoId === tokoId) { d.items.forEach(x => { if (x.barangId === barangId && x.md === h.md) x.md = beli; }); J.simpanDraf(); if (S.hal === 'kasir') gambar(); }
      toast('MD diubah menjadi ' + F.rp(beli) + '.');
    });
  }
  const el0 = () => (AJ.semua('Barang').find(b => b.aktif) || {}).id || '';

  /* ---------- tindakan tombol ---------- */
  function hasilCari(q) {
    q = q.trim().toLowerCase(); if (!q) return '<p class="redup">Ketik nama pelanggan atau nomor nota.</p>'; const tk = H.cakup(), h = AJ.hitung();
    const p = [...h.pel.values()].filter(c => AJ.cocokToko(tk)(c.p) && c.p.nama.toLowerCase().includes(q)).slice(0, 6), n = h.nota.filter(x => AJ.cocokToko(tk)(x) && (x.kode + ' ' + x.nama).toLowerCase().includes(q)).slice(-6).reverse();
    return (p.length ? '<h3>Pelanggan</h3>' + H.daftar(p.map(c => H.baris({ href: 'pelanggan/' + c.p.id, ikon: 'pelanggan', atas: esc(c.p.nama), bawah: c.nota + ' nota', kanan: F.rp(Math.max(0, c.jalan)), ket: 'total sisa' }))) : '') + (n.length ? '<h3>Nota</h3>' + H.daftar(n.map(H.kartuNota)) : '') || '<p class="redup">Tidak ada yang cocok.</p>';
  }
  const A = {
    cari() { dialog('Cari', `<div class="cepat"><label class="cari">${ikon('cari')}<input type="search" id="q-cepat" autofocus autocomplete="off" placeholder="Nama pelanggan atau nomor nota" aria-label="Nama pelanggan atau nomor nota"></label><div id="q-hasil" aria-live="polite">${hasilCari('')}</div></div>`); $('#q-cepat').oninput = e => { $('#q-hasil').innerHTML = hasilCari(e.target.value); }; },
    tutup, ulang: mulai, 'tutup-tirai'(el, e) { if (e.target === el && !$('#lapis form')) tutup(); }, lompat(el, e) { e.preventDefault(); $('#isi').focus(); },
    intip(el) { const i = $('input', el.parentElement), l = i.type === 'password'; i.type = l ? 'text' : 'password'; el.innerHTML = ikon(l ? 'matatutup' : 'mata'); el.setAttribute('aria-pressed', l); el.setAttribute('aria-label', l ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); i.focus(); },
    kalender(el) { UI.kalender(el); }, sandi() { formSandi(false); }, lonceng: lembarNotif,
    mode(el) { gantiMode(el.dataset.n); location.hash === '#/' + NAV()[0][0] ? rute() : (location.hash = '#/' + NAV()[0][0]); },
    ring(el) { S.ring = el.dataset.n; gambar(); }, 'per-per'(el) { S.per.m = el.dataset.n; S.n = 1; gambar(); }, 'per-lap'(el) { const l = S.lap; if (el.dataset.n === 'rentang' && l.m !== 'rentang') { const r = H.rentang(l), k = AJ.kini(); l.a = r.dari; l.b = r.sampai > k ? k : r.sampai; } l.m = el.dataset.n; S.n = 1; gambar(); }, 'lap-tampil'(el) { S.lap.tampil = el.dataset.n; S.n = 1; gambar(); }, 'lap-saring'() { S.lap.buka = !S.lap.buka; gambar(); }, 'lap-rekap'() { dialog('Rekap ' + H.rentang(S.lap).nama, Laporan.rekap()); },
    'lap-urut'(el) { const l = S.lap, k = el.dataset.n; if (l.urut === k) l.turun = l.turun ? 0 : 1; else { l.urut = k; l.turun = ['nama', 'hari'].includes(k) ? 0 : 1; } S.n = 1; gambar(); },
    'per-stok'(el) { S.stok.m = el.dataset.n; S.n = 1; gambar(); }, geser(el) { H.geserPeriode(S[el.dataset.id], +el.dataset.n); S.n = 1; gambar(); },
    'stok-v'(el) { S.stok.v = el.dataset.n; S.n = 1; if (S.stok.v !== 'riwayat') S.stok.m = 'bulan'; gambar(); }, 'ver-tab'(el) { S.ver = el.dataset.n; S.n = 1; S.cari = ''; gambar(); }, hal(el) { S.n = +el.dataset.n; gambar(); scrollTo(0, 0); },
    'ke-cabang'(el) { S.cab = el.dataset.id; if (el.dataset.n === 'laporan') S.lap.cab = el.dataset.id; if (el.dataset.n === 'verifikasi') S.ver = 'tunggu'; if (el.dataset.n === 'riwayat') S.per = { m: 'bulan', t: AJ.kini() }; location.hash = '#/' + el.dataset.n; }, 'ke-pelanggan'(el) { location.hash = '#/pelanggan/' + el.dataset.id; },
    'ke-verifikasi'(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); tutup(); bukaVer(b); },
    /* kuitansi A4 */
    'kw-form'(el) { const n = notaAda(el.dataset.id); if (n) formKuitansi([Ekspor.kuitansiNota(n)]); },
    'kw-lunas'(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); if (b) formKuitansi([Ekspor.kuitansiLunas(b)]); }, 'kw-lunas-wa'(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); if (b) Ekspor.waLunas(b); },
    'kw-pilih'() { formKuitansi(null); }, 'kw-semua'() { const a = $$('#f-kw [name=pilih]'), semua = a.every(x => x.checked); a.forEach(x => { x.checked = !semua; }); hitungKw(); },
    'kw-unduh'(el) { const p = pilihanKw(); if (p) sibuk(el, () => Ekspor.unduhKuitansi(...p)); },
    nota(el) { lihatNota(el.dataset.id); }, 'bayar-lihat'(el) { lihatBayar(el.dataset.id); }, pelunasan(el) { formLunas(el.dataset.id); }, 'nota-cetak'(el) { const n = notaAda(el.dataset.id); if (n) Ekspor.cetakNota(n); }, 'nota-unduh'(el) { const n = notaAda(el.dataset.id); if (n) sibuk(el, () => Ekspor.unduhNota(n)); }, 'nota-wa'(el) { const n = notaAda(el.dataset.id); if (n) Ekspor.waNota(n); },
    async 'nota-hapus'(el) { const n = AJ.hitung().notaId.get(el.dataset.id); if (await yakin('Hapus nota ' + n.kode + '?', `Nota ${n.nama} sebesar ${F.rp(n.hargaJual)}${n.bayar.length ? ' dan ' + n.bayar.length + ' pembayarannya' : ''} akan dihapus. Stok ${F.num(n.kg)} Kg dikembalikan.`, 'Hapus nota')) sibuk(null, () => kirim('trx.hapus', { id: n.id }, 'Nota ' + n.kode + ' dihapus.')); },
    async 'bayar-hapus'(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); if (await yakin('Hapus pembayaran?', `${UI.metode(b)} ${F.rp(b.nominal)} dari ${b.pelanggan} akan dihapus dan sisa pelanggan dihitung ulang.`, 'Hapus pembayaran')) sibuk(null, () => kirim('bayar.hapus', { id: b.id }, 'Pembayaran dihapus.')); },
    async giro(el) { const b = AJ.ambil('Pembayaran', el.dataset.id), cair = el.dataset.n === ST.CAIR, a = await yakin(cair ? 'Cek/giro sudah cair?' : 'Cek/giro ditolak bank?', `${b.pelanggan}, ${F.rp(b.nominal)}.${cair ? '' : ' Jumlah ini kembali menjadi sisa pelanggan.'}`, cair ? 'Ya, sudah cair' : 'Simpan', cair ? { kelas: 'hijau' } : { alasan: 'Alasan' }); if (a) sibuk(null, () => kirim('giro.status', { id: b.id, status: el.dataset.n, alasan: cair ? '' : a }, 'Status cek/giro disimpan.')); },
    lengkapi(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); dialog('Bukti transfer', `<form id="f-bukti" data-id="${b.id}"><p>${esc(b.pelanggan)}, <b>${F.rp(b.nominal)}</b></p>${isian('Nomor referensi', 'referensi', { nilai: b.referensi, maks: 60, fokus: 1 })}${UI.unggah(b.bukti, 'name="bukti"')}${kaki('Simpan bukti')}</form>`); },
    bukti(el) { sibuk(el, async () => { const r = await api('bukti.lihat', { id: el.dataset.id }), b = AJ.ambil('Pembayaran', el.dataset.id); dialog('Bukti transfer', `<p>${esc(b.pelanggan)}, <b>${F.rp(b.nominal)}</b>${b.referensi ? ', ref. ' + esc(b.referensi) : ''}</p><img class="gambarbukti" src="${r.gambar}" alt="Bukti transfer">`); }); },
    async ver(el) {
      const b = AJ.ambil('Pembayaran', el.dataset.id), k = el.dataset.n, isi = angka([['Cabang', esc(namaToko(b.tokoId))], ['Pelanggan', esc(b.pelanggan)], ['Nota', b.transaksiId ? esc(b.kode) : 'Pelunasan'], ['Nominal', F.rp(b.nominal), 'besar']]);
      const a = k === 'MASUK' ? await yakin('Uang sudah masuk rekening?', '', 'Ya, terima', { kelas: 'hijau', html: isi + '<p class="redup">Pastikan nominalnya cocok dengan mutasi rekening Pusat.</p>' }) : await yakin(k === 'BELUM' ? 'Tolak transfer ini?' : 'Tandai perlu pemeriksaan?', '', k === 'BELUM' ? 'Tolak transfer' : 'Simpan', { html: isi + (k === 'BELUM' ? '<p class="redup">Jumlah ini kembali menjadi sisa pelanggan dan cabang diberi tahu.</p>' : ''), alasan: k === 'BELUM' ? 'Alasan penolakan' : 'Yang perlu diperiksa', kelas: k === 'BELUM' ? 'bahaya' : 'utama' });
      if (a) sibuk(null, () => kirim('transfer.verifikasi', { id: b.id, keputusan: k, alasan: k === 'MASUK' ? '' : a, statusLama: b.status }, { MASUK: 'Transfer diterima.', BELUM: 'Transfer ditolak.', PERIKSA: 'Ditandai perlu pemeriksaan.' }[k] + (b.tokoId === S.user.tokoId ? '' : ' ' + namaToko(b.tokoId) + ' sudah diberi tahu.')));
    },
    'stok-form'(el) {
      const jn = el.dataset.n || 'MASUK', beli = jn === 'MASUK', awal = jn === 'AWAL', brg = AJ.semua('Barang').filter(b => b.aktif), ps = [...new Set(AJ.semua('Stok').map(s => s.pemasok).filter(Boolean))].slice(0, 20);
      dialog(beli ? 'Pembelian minyak' : awal ? 'Isi stok awal' : 'Sesuaikan stok', `<form id="f-stok" data-cid="${H.cid()}" data-jenis="${beli || awal ? jn : ''}">${pilihToko()}${brg.length > 1 ? isian('Barang', 'barangId', { pilih: brg.map(b => [b.id, b.nama]) }) : ''}${beli || awal ? '' : `<fieldset class="metode"><legend>Stok di catatan</legend>${[['KOREKSI-', 'Kurangi'], ['KOREKSI+', 'Tambah']].map((x, i) => `<label><input type="radio" name="jenis" value="${x[0]}" ${i ? '' : 'checked'}><span>${x[1]}</span></label>`).join('')}</fieldset>`}${isian('Jumlah (Kg)', 'kg', { angka: 'num', wajib: 1, fokus: 1, contoh: '0', kelas: 'kgbesar' })}${isian('Tanggal', 'tanggal', { tipe: 'date', nilai: AJ.kini(), wajib: 1 })}${beli ? isian('Pemasok', 'pemasok', { maks: 80, contoh: 'Boleh kosong', attr: 'list="pemasok"' }) + `<datalist id="pemasok">${ps.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` + (H.lihatFee() ? isian('Harga beli per Kg', 'hargaBeli', { angka: 'uang', awal: 'Rp.', contoh: 'Boleh kosong', ket: 'Bila kosong, nilai pembelian tidak dihitung.' }) : '') : ''}${isian(beli || awal ? 'Keterangan' : 'Alasan penyesuaian', 'keterangan', { maks: 200, wajib: !beli && !awal, contoh: beli || awal ? 'Boleh kosong' : 'Contoh: hasil timbang ulang' })}${kaki('Simpan')}</form>`);
    },
    'stok-lihat'(el) { const s = AJ.ambil('Stok', el.dataset.id); if (!s) return; dialog({ AWAL: 'Stok awal', MASUK: 'Pembelian minyak', KOREKSI: 'Penyesuaian stok' }[s.jenis], `<div class="nota">${H.kilo(s.kg, 'raksasa')}${angka([['Tanggal', F.tglPjg(s.tanggal)], ['Cabang', esc(namaToko(s.tokoId))], s.pemasok && ['Pemasok', esc(s.pemasok)], s.hargaBeli && ['Harga beli per Kg', F.rp(s.hargaBeli)], s.hargaBeli && ['Nilai pembelian', F.rp(s.hargaBeli * s.kg)], s.keterangan && ['Keterangan', esc(s.keterangan)], ['Dicatat', esc(s.dibuatOleh) + ', ' + F.waktu(s.dibuat)], s.kode && ['Nomor transaksi', esc(s.kode)]])}${H.admin() && !s.lokal && H.sendiri(s.tokoId) ? `<div class="dua">${btn('stok-ubah', 'Ubah', { id: s.id, i: 'pena' })}${btn('stok-hapus', 'Hapus', { id: s.id, i: 'hapus', k: 'garismerah' })}</div>` : ''}</div>`); },
    'stok-ubah'(el) {
      const s = AJ.ambil('Stok', el.dataset.id); if (!s) return; const beli = s.jenis === 'MASUK', kor = s.jenis === 'KOREKSI';
      dialog(beli ? 'Ubah pembelian minyak' : kor ? 'Ubah penyesuaian stok' : 'Ubah stok awal', `<form id="f-stokubah" data-id="${s.id}">${kor ? `<fieldset class="metode"><legend>Stok di catatan</legend>${[['-', 'Kurangi'], ['+', 'Tambah']].map(x => `<label><input type="radio" name="tanda" value="${x[0]}" ${(s.kg < 0 ? '-' : '+') === x[0] ? 'checked' : ''}><span>${x[1]}</span></label>`).join('')}</fieldset>` : ''}${isian('Jumlah (Kg)', 'kg', { angka: 'num', wajib: 1, fokus: 1, nilai: UI.isiNum(Math.abs(s.kg)), kelas: 'kgbesar' })}${isian('Tanggal', 'tanggal', { tipe: 'date', nilai: s.tanggal, wajib: 1 })}${beli ? isian('Pemasok', 'pemasok', { maks: 80, nilai: s.pemasok, contoh: 'Boleh kosong' }) + (H.lihatFee() ? isian('Harga beli per Kg', 'hargaBeli', { angka: 'uang', awal: 'Rp.', nilai: UI.isiUang(s.hargaBeli), contoh: 'Boleh kosong', ket: 'Bila kosong, nilai pembelian tidak dihitung.' }) : '') : ''}${isian(kor ? 'Alasan penyesuaian' : 'Keterangan', 'keterangan', { maks: 200, wajib: kor, nilai: s.keterangan, contoh: 'Boleh kosong' })}${kaki('Simpan perubahan')}</form>`);
    },
    async 'stok-hapus'(el) { const s = AJ.ambil('Stok', el.dataset.id); if (await yakin('Hapus catatan stok?', `${F.num(s.kg)} Kg tanggal ${F.tglPjg(s.tanggal)} akan dihapus dan stok dihitung ulang.`, 'Hapus')) sibuk(null, () => kirim('stok.hapus', { id: s.id }, 'Catatan stok dihapus.')); },
    'biaya-form'(el) { const b = AJ.ambil('Biaya', el.dataset.id); dialog(b ? 'Ubah pengeluaran' : 'Catat pengeluaran', `<form id="f-biaya" data-id="${b ? b.id : ''}" data-cid="${H.cid()}">${b ? '' : pilihToko()}${isian('Jumlah', 'nominal', { angka: 'uang', awal: 'Rp.', wajib: 1, fokus: 1, nilai: UI.isiUang(b && b.nominal), contoh: '0', kelas: 'kgbesar' })}${isian('Untuk', 'kategori', { pilih: [...new Set(H.KATEGORI.concat(b ? b.kategori : []))].map(x => [x, x]), nilai: b && b.kategori })}${isian('Tanggal', 'tanggal', { tipe: 'date', nilai: b ? b.tanggal : AJ.kini(), wajib: 1 })}${isian('Keterangan', 'keterangan', { maks: 200, nilai: b && b.keterangan, contoh: 'Boleh kosong' })}${kaki(b ? 'Simpan perubahan' : 'Simpan')}</form>`); },
    'biaya-lihat'(el) { const b = AJ.ambil('Biaya', el.dataset.id); if (!b) return; dialog('Pengeluaran', `<div class="nota"><b class="uangraksasa">${F.rp(b.nominal)}</b>${angka([['Untuk', esc(b.kategori)], ['Tanggal', F.tglPjg(b.tanggal)], ['Cabang', esc(namaToko(b.tokoId))], b.keterangan && ['Keterangan', esc(b.keterangan)], ['Dicatat', esc(b.dibuatOleh) + ', ' + F.waktu(b.dibuat)]])}${H.bolehUbah(b) ? `<div class="dua">${btn('biaya-form', 'Ubah', { id: b.id, i: 'pena' })}${btn('biaya-hapus', 'Hapus', { id: b.id, i: 'hapus', k: 'garismerah' })}</div>` : ''}</div>`); },
    async 'biaya-hapus'(el) { const b = AJ.ambil('Biaya', el.dataset.id); if (await yakin('Hapus pengeluaran?', `${b.kategori} ${F.rp(b.nominal)} tanggal ${F.tglPjg(b.tanggal)} akan dihapus.`, 'Hapus pengeluaran')) sibuk(null, () => kirim('biaya.hapus', { id: b.id }, 'Pengeluaran dihapus.')); },
    'pel-form'(el) { const p = AJ.ambil('Pelanggan', el.dataset.id); dialog(p ? 'Ubah pelanggan' : 'Tambah pelanggan', `<form id="f-pel" data-id="${p ? p.id : ''}">${p ? '' : pilihToko()}${isian('Nama', 'nama', { nilai: p && p.nama, wajib: 1, fokus: 1, maks: 80 })}${isian('Telepon', 'telepon', { nilai: p && p.telepon, maks: 30, tipe: 'tel', contoh: 'Untuk kirim nota lewat WhatsApp' })}${isian('Alamat', 'alamat', { nilai: p && p.alamat, maks: 200 })}${H.kasir() ? '' : isian('Sisa nota lama awal', 'saldoAwal', { angka: 'uang', awal: 'Rp.', nilai: UI.isiUang(p && p.saldoAwal), contoh: '0', ket: 'Sisa dari buku lama sebelum memakai aplikasi ini.' })}${kaki('Simpan', p ? btn('pel-hapus', 'Hapus', { id: p.id, k: 'garismerah' }) : '')}</form>`); },
    async 'pel-hapus'(el) { const p = AJ.ambil('Pelanggan', el.dataset.id); if (await yakin('Hapus ' + p.nama + '?', 'Pelanggan yang sudah punya transaksi tidak dapat dihapus.', 'Hapus pelanggan')) sibuk(null, () => kirim('pelanggan.hapus', { id: p.id }, 'Pelanggan dihapus.').then(() => { if (S.arg) location.hash = '#/pelanggan'; })); },
    async 'harga-ikut'(el) { const tk = el.dataset.n; if (await yakin('Ikut harga Pusat?', `Harga sendiri di ${namaToko(tk)} dihapus dan memakai harga Pusat. Nota lama tidak berubah.`, 'Ya, ikut Pusat', { kelas: 'utama' })) sibuk(null, () => kirim('harga.cabang', { tokoId: tk, barangId: el.dataset.id, ikut: 1 }, namaToko(tk) + ' memakai harga Pusat.')); },
    'barang-form'(el) { const b = AJ.ambil('Barang', el.dataset.id); dialog(b ? 'Ubah barang' : 'Tambah barang', `<form id="f-barang" data-id="${b ? b.id : ''}">${isian('Nama barang', 'nama', { nilai: b && b.nama, wajib: 1, fokus: 1, maks: 60 })}<div class="dua">${isian('MD, modal per Kg', 'md', { angka: 'uang', awal: 'Rp.', nilai: UI.isiUang(b && b.md), contoh: '0' })}${isian('Harga per Kg', 'harga', { angka: 'uang', awal: 'Rp.', nilai: UI.isiUang(b && b.harga), contoh: '0' })}</div><div class="dua">${isian('Isi per jerigen (Kg)', 'isi', { angka: 'num', nilai: UI.isiNum(b && b.isi), contoh: '0' })}${isian('Stok minimum (Kg)', 'stokMin', { angka: 'num', nilai: UI.isiNum(b && b.stokMin), contoh: 'Ikut cabang' })}</div><label class="cek"><input type="checkbox" name="aktif" ${!b || b.aktif ? 'checked' : ''}><span><b>Dijual sekarang</b></span></label>${kaki('Simpan barang')}</form>`); },
    'toko-form'(el) { const t = AJ.ambil('Toko', el.dataset.id); dialog(t ? 'Ubah cabang' : 'Tambah cabang', `<form id="f-toko" data-id="${t ? t.id : ''}">${isian('Nama cabang', 'nama', { nilai: t && t.nama, wajib: 1, fokus: 1, maks: 60, contoh: 'Contoh: Cabang Garut' })}<div class="dua">${isian('Kode singkat', 'kode', { nilai: t && t.kode, wajib: 1, maks: 5, contoh: 'Contoh: GRT', attr: 'autocapitalize="characters"' })}${isian('Stok minimum (Kg)', 'stokMin', { angka: 'num', nilai: t ? UI.isiNum(t.stokMin) : '100' })}</div>${isian('Alamat', 'alamat', { nilai: t && t.alamat, maks: 200 })}${isian('Telepon', 'telepon', { nilai: t && t.telepon, maks: 30, tipe: 'tel' })}${t && t.pusat ? '<p class="redup">Toko Pusat adalah pusat penerimaan transfer dan selalu aktif.</p>' : `<label class="cek"><input type="checkbox" name="aktif" ${!t || t.aktif ? 'checked' : ''}><span><b>Cabang aktif</b><small>Bila dimatikan, penggunanya tidak bisa masuk. Datanya tetap tersimpan.</small></span></label>`}${t && !t.pusat ? btn('toko-hapus', 'Hapus cabang ini', { id: t.id, k: 'garismerah lebar' }) : ''}${kaki('Simpan cabang')}</form>`); },
    'user-form'(el) { const u = AJ.ambil('Pengguna', el.dataset.id), peran = u ? (H.ROLE[u.role] ? u.role : 'operator') : 'operator'; dialog(u ? 'Ubah pengguna' : 'Tambah pengguna', `<form id="f-user" data-id="${u ? u.id : ''}">${isian('Nama lengkap', 'nama', { nilai: u && u.nama, wajib: 1, fokus: 1, maks: 60 })}${isian('Nama pengguna untuk masuk', 'username', { nilai: u && u.username, wajib: 1, maks: 40, attr: 'autocapitalize="none" spellcheck="false"' })}${isian('Hak akses', 'role', { pilih: Object.entries(H.ROLE).reverse(), nilai: peran })}<div id="u-toko">${isian('Cabang', 'tokoId', { pilih: H.cabang(true).map(t => [t.id, t.nama]), nilai: u ? u.tokoId : S.hal === 'cabang' ? S.arg : '' })}</div><label class="cek"><input type="checkbox" name="aktif" ${!u || u.aktif ? 'checked' : ''}><span><b>Akun aktif</b></span></label>${u ? btn('user-reset', 'Buat kata sandi baru', { id: u.id, i: 'kunci', k: 'lebar' }) : ''}${u && u.id !== S.user.id ? btn('user-hapus', 'Hapus pengguna ini', { id: u.id, k: 'garismerah lebar' }) : ''}${kaki('Simpan pengguna')}</form>`); const f = $('#f-user'), up = () => { $('#u-toko').hidden = f.role.value === 'superadmin'; }; f.role.onchange = up; up(); },
    async 'toko-hapus'(el) {
      const t = AJ.ambil('Toko', el.dataset.id), n = AJ.semua('Pengguna').filter(u => u.tokoId === t.id).length;
      if (['Transaksi', 'Stok', 'Pelanggan', 'Biaya', 'Pembayaran'].some(k => AJ.semua(k).some(o => o.tokoId === t.id))) return toast(t.nama + ' sudah punya catatan, jadi tidak bisa dihapus. Matikan saja agar laporan lamanya tetap ada.', 'gagal');
      if (await yakin('Hapus ' + t.nama + '?', `Cabang ini belum punya catatan.${n ? ` ${n} akun penggunanya ikut dihapus.` : ''} Tidak bisa dikembalikan.`, 'Hapus cabang')) sibuk(null, () => kirim('toko.hapus', { id: t.id }, t.nama + ' dihapus.').then(() => { if (S.hal === 'cabang' && S.arg === t.id) location.hash = '#/cabang'; }));
    },
    async 'user-hapus'(el) { const u = AJ.ambil('Pengguna', el.dataset.id); if (await yakin('Hapus ' + u.username + '?', 'Akun ini langsung keluar dari semua perangkat dan tidak bisa masuk lagi. Transaksi yang pernah dicatatnya tetap ada.', 'Hapus pengguna')) sibuk(null, () => kirim('user.hapus', { id: u.id }, u.username + ' dihapus.')); },
    async 'user-reset'(el) { const u = AJ.ambil('Pengguna', el.dataset.id); if (await yakin('Buat sandi baru untuk ' + u.username + '?', 'Pengguna ini akan keluar dari semua perangkat dan mendapat sandi sementara.', 'Buat sandi baru', { kelas: 'utama' })) sibuk(null, async () => tampilSandi(u.username, (await api('user.reset', { id: u.id })).sandi)); },
    salin(el) { navigator.clipboard.writeText(el.dataset.n).then(() => toast('Tersalin.'), () => toast('Tidak bisa menyalin otomatis. Salin manual.', 'gagal')); },
    async 'rumus-baku'() { if (await yakin('Pakai rumus Fee per Kg?', 'Fee = Harga − MD, Total Fee = Fee × Kg. Nota yang sudah ada ikut dihitung ulang. Harga jual dan pembayaran tidak berubah.', 'Ya, pakai', { kelas: 'utama' })) sibuk(null, () => kirim('atur.simpan', { modeFee: 'KG', terapkan: true }, 'Rumus Fee diperbarui.')); },
    excel(el) { const k = el.dataset.n; sibuk(el, () => { const l = Laporan.ekspor(k); return l.dua ? Ekspor.excel(l) : Ekspor.tabelExcel(l); }); }, pdf(el) { const k = el.dataset.n; sibuk(el, () => { const l = Laporan.ekspor(k); return l.dua ? Ekspor.pdf(l) : Ekspor.tabelPdf(l); }); }, cetak(el) { const k = el.dataset.n; sibuk(el, () => { const l = Laporan.ekspor(k); return l.dua ? Ekspor.cetak(l) : Ekspor.cetakTabel(l); }); },
    bunyi() { const v = !Bunyi.nyala(); Bunyi.atur(v); toast(v ? 'Dering pemberitahuan dinyalakan.' : 'Dering pemberitahuan dimatikan di perangkat ini.', 'info'); gambar(); },
    'baca-semua'(el) { sibuk(el, () => api('notif.baca', {})); }, notif(el) { const n = AJ.ambil('Notifikasi', el.dataset.id); if (!n.dibacaOleh) api('notif.baca', { id: n.id }).catch(e => toast(e.message, 'gagal')); tutup(); bukaNotif(n); },
    async pasang() { const p = window.AJPasang; if (p) { p.prompt(); await p.userChoice; window.AJPasang = null; gambar(); } },
    async keluar() {
      const n = Antre.daftar().length; if (n) return daftarAntre('Belum bisa keluar. ' + n + ' catatan ini harus terkirim dulu supaya tidak hilang.');
      if (AJApi.putus() && !S.user.wajibGanti && !await yakin('Keluar saat tanpa internet?', 'Untuk masuk lagi dibutuhkan internet.', 'Tetap keluar')) return; await keluar();
    },
    antrean() { daftarAntre(); }, 'antre-ulang'(el) { sibuk(el, async () => { await Antre.ulang(); if ($('#antrean')) Antre.daftar().length ? daftarAntre() : tutup(); }); },
    async 'antre-batal'(el) { const x = Antre.daftar().find(y => y.cid === el.dataset.id); if (x && await yakin('Batalkan catatan ini?', sebutAntre(x) + ' akan dihapus dari perangkat dan tidak dikirim.', 'Ya, batalkan')) { await Antre.batal(x.cid); toast('Catatan dibatalkan.'); } }
  };
  async function keluar() { Bunyi.henti(); const u = S.user, kd = J.kunciDraf(); Sesi.simpan(null); await Gudang.hapus(AJApi.kunciData(u)); await Gudang.hapus(kd); AJ.kosongkan(); S.draf = null; S.hal = ''; layarMasuk(); }
  const sebutAntre = x => { const d = x.data, t = x.aksi === 'bayar.tambah' && (AJ.ambil('Transaksi', d.transaksiId) || {}); return x.aksi === 'trx.simpan' ? `Stok keluar ${F.num(AJ.bulat((d.items || [d]).reduce((s, i) => s + i.isi * i.jrg, 0)))} Kg ke ${d.pelangganNama}` : x.aksi === 'biaya.simpan' ? `Pengeluaran ${d.kategori} ${F.rp(d.nominal)}` : x.aksi === 'stok.simpan' ? `Stok ${d.kg > 0 ? 'masuk' : 'dikurangi'} ${F.num(Math.abs(d.kg))} Kg` : `Pembayaran ${UI.METODE[d.metode]} ${F.rp(d.nominal)} dari ${(AJ.ambil('Pelanggan', t.pelangganId || d.pelangganId) || {}).nama || 'pelanggan'}`; };
  function daftarAntre(pesan) {
    const a = Antre.daftar(); if (!a.length) return toast('Semua catatan sudah terkirim.');
    dialog('Belum terkirim', `<div id="antrean">${pesan ? `<p class="kabar merah">${ikon('peringatan')}<span>${esc(pesan)}</span></p>` : '<p>Tersimpan aman di perangkat ini dan terkirim sendiri saat internet kembali. Jangan hapus data browser sebelum semuanya terkirim.</p>'}${a.map(x => `<div class="satubayar"><div><b>${esc(sebutAntre(x))}</b></div><small>${F.waktu(x.waktu)}</small>${x.gagal ? `<p class="min">${esc(x.gagal)}</p>` : ''}<button type="button" class="tautan" data-aksi="antre-batal" data-id="${x.cid}">Batalkan</button></div>`).join('')}<footer>${btn('antre-ulang', 'Kirim sekarang', { k: 'utama lebar' })}</footer></div>`);
  }
  function bukaVer(b) { if (H.sa()) gantiMode('pusat'); S.ver = b && b.status === ST.PERIKSA ? 'periksa' : b && b.status === ST.MASUK ? 'terima' : b && b.status === ST.BELUM ? 'tolak' : 'tunggu'; S.cab = ''; S.n = 1; if (S.hal === 'verifikasi' && location.hash === '#/verifikasi') gambar(); else location.hash = '#/verifikasi'; S.cari = ''; }
  function bukaNotif(n) { Bunyi.henti(); const b = AJ.ambil('Pembayaran', n.pembayaranId); if (n.tujuan === 'VERIFIKASI' && H.cekTransfer()) bukaVer(b); else if (b) lihatBayar(b.id); else if (n.transaksiId) lihatNota(n.transaksiId); }

  /* ---------- kirim formulir ---------- */
  const ambilBukti = async f => f.bukti && f.bukti.files[0] ? UI.kecilkan(f.bukti.files[0]) : '';
  const K = {
    async 'f-masuk'(f) { const r = await api('auth.login', { username: f.username.value, password: f.password.value }); Sesi.simpan({ token: r.token, user: r.user }); try { localStorage.setItem('aj_nama', r.user.username); } catch (e) { /* mode privat */ } await mulai(); },
    async 'f-sandi'(f) { if (f.baru.value !== f.ulang.value) throw new Error('Ulangan kata sandi tidak sama.'); const w = S.user.wajibGanti, r = await api('auth.ganti', { lama: f.lama.value, baru: f.baru.value }); Sesi.simpan({ token: r.token, user: r.user }); S.user = r.user; tutup(); toast('Kata sandi diganti.'); await (w ? mulai() : kerangkaUlang()); },
    'f-kasir': () => J.kirim(),
    async 'f-kw'() { const p = pilihanKw(); if (p) await Ekspor.cetakKuitansi(...p); },
    async 'f-lunas'(f) { const p = AJ.ambil('Pelanggan', f.pelangganId.value), al = alokasiLunas(f); if (!al.pilih.length) throw new Error('Centang nota yang dibayar.'); if (al.lebih > 0) throw new Error('Jumlah dibayar melebihi sisa nota yang dipilih.'); await kirimLuring('bayar.tambah', { cid: f.dataset.cid, tokoId: p.tokoId, pelangganId: p.id, tanggal: f.tanggal.value, metode: f.metode.value, nominal: keAngka(f.nominal.value), alokasi: al.bagi, referensi: f.metode.value === 'CASH' ? '' : f.referensi.value.trim(), bukti: f.metode.value === 'TRANSFER' ? await ambilBukti(f) : '' }, 'Pelunasan dicatat.'); tutup(); },
    async 'f-bukti'(f) { await kirim('bayar.bukti', { id: f.dataset.id, referensi: f.referensi.value, bukti: await ambilBukti(f) }, 'Bukti disimpan.'); tutup(); },
    async 'f-pel'(f) { await kirim('pelanggan.simpan', { id: f.dataset.id, tokoId: f.tokoId ? f.tokoId.value : H.unit(), nama: f.nama.value, telepon: f.telepon.value, alamat: f.alamat.value, saldoAwal: f.saldoAwal ? keAngka(f.saldoAwal.value) : 0 }, 'Pelanggan disimpan.'); const nm = f.nama.value.trim(); tutup(); if (S.hal === 'kasir' && S.draf && !f.dataset.id) { S.draf.nama = nm; gambar(); } },
    async 'f-stok'(f) { const j = f.dataset.jenis || f.jenis.value, beli = [f.tokoId ? f.tokoId.value : H.unit(), f.barangId ? f.barangId.value : el0(), f.hargaBeli ? keAngka(f.hargaBeli.value) : 0, f.tanggal.value], r = await kirimLuring('stok.simpan', { cid: f.dataset.cid, tokoId: f.tokoId && f.tokoId.value, tanggal: f.tanggal.value, jenis: j.replace(/[-+]$/, ''), barangId: f.barangId ? f.barangId.value : el0(), kg: keAngka(f.kg.value) * (j === 'KOREKSI-' ? -1 : 1), keterangan: f.keterangan.value.trim(), pemasok: f.pemasok ? f.pemasok.value.trim() : '', hargaBeli: f.hargaBeli ? keAngka(f.hargaBeli.value) : 0 }, 'Stok dicatat.'); tutup(); tanyaMd(r.antre, ...beli); },
    async 'f-stokubah'(f) { const s = AJ.ambil('Stok', f.dataset.id), beli = f.hargaBeli ? keAngka(f.hargaBeli.value) : 0, tgl = f.tanggal.value; await kirim('stok.ubah', { id: s.id, tanggal: tgl, kg: keAngka(f.kg.value) * (f.tanda && f.tanda.value === '-' ? -1 : 1), keterangan: f.keterangan.value.trim(), pemasok: f.pemasok ? f.pemasok.value.trim() : '', hargaBeli: f.hargaBeli ? beli : undefined }, 'Catatan stok diubah.'); tutup(); if (beli && beli !== s.hargaBeli) tanyaMd(false, s.tokoId, AJ.barangId(s), beli, tgl); },
    async 'f-biaya'(f) { if (f.dataset.id) { await kirim('biaya.ubah', { id: f.dataset.id, tanggal: f.tanggal.value, kategori: f.kategori.value, nominal: keAngka(f.nominal.value), keterangan: f.keterangan.value.trim() }, 'Pengeluaran diubah.'); return tutup(); } await kirimLuring('biaya.simpan', { cid: f.dataset.cid, tokoId: f.tokoId && f.tokoId.value, tanggal: f.tanggal.value, kategori: f.kategori.value, nominal: keAngka(f.nominal.value), keterangan: f.keterangan.value.trim() }, 'Pengeluaran dicatat.'); tutup(); },
    async harga(f) {
      const b = AJ.ambil('Barang', f.dataset.id), harga = keAngka(f.harga.value), md = f.md ? keAngka(f.md.value) : undefined, tk = f.dataset.toko;
      if (f.md && harga && md > harga && !await yakin('Harga di bawah modal?', `Harga ${F.rp(harga)} lebih kecil dari MD ${F.rp(md)}, jadi Fee menjadi minus.`, 'Tetap simpan')) return;
      await (tk ? kirim('harga.cabang', { tokoId: tk, barangId: b.id, harga, md: md || 0 }, 'Harga ' + namaToko(tk) + ' disimpan.') : kirim('barang.simpan', { id: b.id, nama: b.nama, harga, md, isi: b.isi, aktif: b.aktif }, 'Harga Pusat disimpan.'));
    },
    async 'f-barang'(f) { await kirim('barang.simpan', { id: f.dataset.id, nama: f.nama.value, harga: keAngka(f.harga.value), md: keAngka(f.md.value), isi: keAngka(f.isi.value), stokMin: keAngka(f.stokMin.value), aktif: f.aktif.checked ? 1 : 0 }, 'Barang disimpan.'); tutup(); },
    async 'f-toko'(f) { await kirim('toko.simpan', { id: f.dataset.id, kode: f.kode.value, nama: f.nama.value, alamat: f.alamat.value, telepon: f.telepon.value, stokMin: keAngka(f.stokMin.value), aktif: !f.aktif || f.aktif.checked ? 1 : 0 }, 'Cabang disimpan.'); tutup(); },
    async 'f-user'(f) { const n = f.username.value.trim(), r = await api('user.simpan', { id: f.dataset.id, nama: f.nama.value, username: n, role: f.role.value, tokoId: f.role.value === 'superadmin' ? H.pusatId() : f.tokoId.value, aktif: f.aktif.checked ? 1 : 0 }); if (r.sandi) tampilSandi(n, r.sandi); else { tutup(); toast('Pengguna disimpan.'); } },
    async 'f-atur'(f) { await kirim('atur.simpan', { perusahaan: f.perusahaan.value, feeKaryawan: f.feeKaryawan.checked ? '1' : '0', stokMinus: f.stokMinus.checked ? '1' : '0' }, 'Pengaturan disimpan.'); }
  };
  const kerangkaUlang = () => { kerangka(); gambar(); };
  UI.lompatPel = nama => { A['pel-form']({ dataset: {} }); const f = $('#f-pel'); if (nama) f.nama.value = nama; };
  Object.assign(A, J.aksi); J.pasang({ gambar });

  /* ---------- peristiwa ---------- */
  // Menekan Simpan saat sedang mengetik: fokus tetap di isian sampai ketukan selesai, supaya tombolnya tidak bergeser dari bawah jari
  document.addEventListener('click', e => { const m = e.target.closest('.lipatan summary'); if (m && matchMedia('(pointer:fine)').matches) setTimeout(() => { const i = m.parentNode.open && $('textarea, input:not([type=file])', m.parentNode); if (i) i.focus(); }, 0); });
  document.addEventListener('mousedown', e => { if (e.target.closest('.kasir .aksibawah .btn')) e.preventDefault(); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-aksi]'); if (el && !el.disabled && A[el.dataset.aksi]) A[el.dataset.aksi](el, e); });
  // Menekan menu halaman yang sedang terbuka memulai halaman itu dari awal
  document.addEventListener('click', e => { const m = e.target.closest('a[href^="#/"]'); if (!m) return; if (H.pusat() && m.dataset.nav) S.cab = ''; if (m.getAttribute('href') === '#/kasir' && S.draf && (S.draf.ubah || S.draf.selesai)) S.draf = null; if (location.hash === m.getAttribute('href')) { S.cari = ''; S.n = 1; rute(); } });
  document.addEventListener('submit', e => { const k = e.target.dataset.form || e.target.id; if (!K[k]) return; e.preventDefault(); sibuk(e.submitter || $('button:not([type=button])', e.target), () => K[k](e.target)); });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S.user && $('#isi') && !$('#lapis').innerHTML) { e.preventDefault(); A.cari(); return; }
    if (e.key === 'Escape' && $('#lapis [data-aksi=tutup]')) tutup();
    if (e.key === 'Enter' && e.target.matches('tr[data-aksi]')) e.target.click();
    // Enter di kasir pindah ke isian berikutnya, tidak langsung menyimpan
    if (e.key === 'Enter' && e.target.matches('#f-kasir input')) { e.preventDefault(); const a = $$('#f-kasir input:not([type=hidden]):not([type=file]), #f-kasir select').filter(x => x.offsetParent), n = a[a.indexOf(e.target) + 1]; n ? n.focus() : $('#f-kasir .aksibawah .btn').focus(); }
    if (e.key === 'Tab' && $('#lapis .dialog') && !UI.apung()) { const a = $$('#lapis button, #lapis input, #lapis select, #lapis textarea').filter(x => !x.disabled && x.offsetParent), i = a.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); a[a.length - 1].focus(); } else if (!e.shiftKey && i === a.length - 1) { e.preventDefault(); a[0].focus(); } }
  });
  let tunda;
  document.addEventListener('input', e => {
    const el = e.target; if (el.id === 's-cari') { clearTimeout(tunda); tunda = setTimeout(() => { if (el.isConnected) { S.cari = el.value; S.n = 1; gambar(); } }, 220); return; }
    if (el.form && el.form.dataset.form === 'harga') { const p = $('[data-fee]', el.form); p.innerHTML = el.form.md ? HL.feeHarga(keAngka(el.form.harga.value), keAngka(el.form.md.value)) : ''; return; } J.ketik(el);
  });
  document.addEventListener('change', async e => {
    const el = e.target, ubah = (o, k) => { o[k] = el.value; S.n = 1; gambar(); };
    if (el.id === 's-cab') { S.pel = ''; return ubah(S, 'cab'); } if (el.id === 's-pel') return ubah(S, 'pel'); if (el.id === 's-brg') return ubah(S.stok, 'b'); if (el.id === 's-metode') return ubah(S.byr, 'metode'); if (el.id === 's-status') return ubah(S.byr, 'status');
    if (el.id === 's-lapcab') { S.pel = ''; return ubah(S.lap, 'cab'); } if (el.id === 's-perhal') { S.lap.per = +el.value; S.n = 1; return gambar(); } if (el.id === 's-laput') { [S.lap.urut, S.lap.turun] = el.value.split(':').map((x, i) => i ? +x : x); S.n = 1; return gambar(); }
    if (el.id === 't-lap') return ubah(S.lap, 't'); if (el.id === 't-lap-a' || el.id === 't-lap-b') { const l = S.lap, k = el.id.slice(-1); l[k] = el.value; if (l.a > l.b) l[k === 'a' ? 'b' : 'a'] = el.value; S.n = 1; return gambar(); }
    if (el.id === 't-per' || el.id === 't-stok') return ubah(S[el.id.slice(2)], 't');
    if (/^brg-/.test(el.name) && el.form.id === 'f-kasir') { const i = +el.name.slice(4), l = S.draf.items[i]; S.draf.items[i] = Object.assign(J.itemBaru(el.value, S.draf.tokoId), { jrg: l.jrg }); gambar(); return; }
    if (el.name === 'bukti' && el.type === 'file') { const l = el.closest('.unggah'), f = el.files[0]; l.classList.toggle('ada', !!f); if (f) { $('b', l).textContent = 'Foto siap dikirim'; $('small', l).textContent = f.name; } return; }
    if (el.id === 'k-bukti') { try { S.draf.bukti = el.files[0] ? await UI.kecilkan(el.files[0]) : ''; } catch (x) { S.draf.bukti = ''; toast(x.message, 'gagal'); } gambar(); }
  });
  addEventListener('hashchange', () => { if ($('#lapis').innerHTML && S.user && !S.user.wajibGanti) tutup(); rute(); });
  addEventListener('aj:data', e => {
    if (!S.user || !$('#isi')) return;
    if (S.susunan !== susunan() && !UI.apung()) kerangka();                       // hak akses berubah: susun ulang menu
    const f = document.activeElement && document.activeElement.form;
    if (UI.apung()) { S.tertunda = 1; lencana(); } else if (S.hal === 'kasir' && f && f.id === 'f-kasir') { J.segar(); lencana(); } else if (f && $('#isi').contains(f) && e.detail.aksi === 'sync') lencana(); else gambar();
    if (UI.dialog.buka) { const y = ($('#lapis .isi') || {}).scrollTop; UI.dialog.buka(); if ($('#lapis .isi')) $('#lapis .isi').scrollTop = y; }
    if (e.detail.notif.some(n => !n.dibacaOleh)) Bunyi.mulai($('#lapis .notif') ? 1 : 0);   // daftar sedang terbuka: cukup sekali
    e.detail.notif.filter(n => !n.dibacaOleh).slice(0, 2).forEach(n => toast(n.pesan, { MASUK: 'ok', BELUM: 'gagal' }[n.jenis] || 'info', () => bukaNotif(n)));
  });
  matchMedia('(min-width:1024px)').addEventListener('change', () => { if (S.user && !UI.apung()) gambar(); });
  addEventListener('aj:sesi', e => { Bunyi.henti(); const n = Antre.daftar().length; Sesi.simpan(null); AJ.kosongkan(); S.hal = ''; layarMasuk(e.detail + (n ? ` ${n} catatan yang belum terkirim tetap aman dan dikirim setelah Anda masuk lagi.` : '')); });
  addEventListener('aj:apung', () => { if (S.tertunda) { S.tertunda = 0; if (S.user) gambar(); } });
  addEventListener('aj:status', () => { if (S.user) status(); });
  addEventListener('aj:terkirim', e => toast(e.detail + ' catatan sudah terkirim.'));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.AJPasang = e; if (S.hal === 'akun' && S.user && !(document.activeElement && document.activeElement.form)) gambar(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Mode offline tidak aktif: ' + e.message));

  /* Dibuka tepat saat versi baru sedang dipasang, halaman bisa lama sementara berkasnya baru. Muat ulang sekali supaya sama. */
  const VERSI = '2026.12.23.34';
  function campur() {
    if (document.documentElement.dataset.versi === VERSI || !navigator.onLine) return false;
    try { if (sessionStorage.getItem('aj_muat') === VERSI) return false; sessionStorage.setItem('aj_muat', VERSI); } catch (e) { return false; }
    setTimeout(() => location.reload(), 1500); return true;
  }
  if (campur()) $('#app').innerHTML = '<div class="tungguan" role="status"><img src="img/logo.png" alt="ANUGRAH JAYA 22" width="170" height="104"><p>Memasang versi terbaru…</p><i></i></div>';
  else if (Sesi.data && Sesi.data.token) mulai(); else layarMasuk();
})();
