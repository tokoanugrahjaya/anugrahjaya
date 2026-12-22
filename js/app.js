/* Kerangka aplikasi, navigasi, dan semua tindakan pengguna. */
(function () {
  'use strict';
  const { F, ST } = AJ, { $, $$, esc, ikon, isian, badge, toast, sibuk, dialog, tutup, yakin, keAngka, namaToko } = UI, { api, kirimAman, Sesi, Gudang, Antre } = AJApi, S = window.S, H = window.Hal, J = window.Jual;
  /** Lima kelompok menu + Pengaturan. Isi kelompok tampil sebagai tab di dalam halaman: [alamat, nama, ikon, keterangan, siapa yang boleh]. */
  const P = () => H.pemilik(), GRUP = [
    ['Beranda', 'rumah', [['beranda', 'Beranda', 'rumah', 'Ringkasan usaha']]],
    ['Penjualan & Kasir', 'kasir', [['input', 'Transaksi Baru', 'input', 'Kasir penjualan'], ['data', 'Riwayat Penjualan', 'data', 'Semua transaksi dan detail nota']]],
    ['Pembayaran', 'bayar', [['bayar', 'Uang Masuk', 'bayar', 'Uang yang sudah diterima'], ['verifikasi', 'Verifikasi Transfer', 'verifikasi', 'Cocokkan dengan mutasi rekening', () => H.pusat() || H.sa()], ['piutang', 'Pembayaran Piutang', 'utang', 'Pelanggan yang belum lunas'], ['riwayat', 'Riwayat Pembayaran', 'aktivitas', 'Termasuk yang menunggu dan ditolak']]],
    ['Data Usaha', 'stok', [['harga', 'Barang dan Harga', 'label', 'Harga jual dan modal (MD)'], ['stok', 'Stok Barang', 'stok', 'Barang masuk dan riwayat stok'], ['pelanggan', 'Pelanggan', 'pelanggan', 'Profil dan riwayat pelanggan']]],
    ['Laporan & Fee', 'bulanan', [['semualaporan', 'Semua laporan', 'bulanan', ''], ['laporan', 'Laporan Penjualan', 'laporan', 'Format 20 kolom, Excel, PDF'], ['keuangan', 'Laporan Keuangan', 'keuangan', 'Omzet, uang masuk, dan biaya'], ['fee', 'Rekap Fee', 'fee', 'Harian, bulanan, per pelanggan', () => H.lihatFee()], ['lappiutang', 'Rekap Piutang', 'utang', 'Sisa tagihan tiap pelanggan'], ['lapuang', 'Penerimaan Uang', 'bayar', 'Tunai, transfer, cek/giro'], ['lapstok', 'Pergerakan Stok', 'stok', 'Stok awal, masuk, keluar, akhir'], ['dashboard', 'Grafik Penjualan', 'tahunan', 'Perkembangan penjualan']]],
    ['Pengaturan', 'atur', [['semuaatur', 'Semua pengaturan', 'atur', '', P], ['akun', 'Profil Saya', 'profil', 'Kata sandi dan pasang aplikasi'], ['pengguna', 'Pengguna dan Hak Akses', 'pengguna', 'Akun karyawan', P], ['toko', 'Toko', 'toko', 'Nama, alamat, batas stok', P], ['sistem', 'Pengaturan Sistem', 'atur', 'Perusahaan, rumus, dan kasir', P], ['aktivitas', 'Riwayat Aktivitas', 'aktivitas', 'Siapa mengubah apa', P]]]
  ];
  const grup = () => GRUP.map(([j, i, a]) => [j, i, a.filter(x => !x[4] || x[4]())]), menu = () => grup().flatMap(g => g[2]), boleh = h => menu().some(m => m[0] === h), grupHal = () => grup().find(g => g[2].some(x => x[0] === S.hal));
  // Alamat lama tetap berfungsi
  const LAMA = { harian: 'laporan', bulanan: 'laporan', tahunan: 'laporan', atur: 'akun', lainnya: 'beranda' };
  /** Kelompok yang isinya banyak dibuka lewat satu daftar, bukan deretan tab. */
  const daftarIsi = (j, h) => () => { const g = grup().find(x => x[2].some(y => y[0] === h)); return `<div class="kepala"><div><h1>${j}</h1></div></div><div class="direktori">${g[2].slice(1).map(x => `<a href="#/${x[0]}">${ikon(x[2])}<span><b>${x[1]}</b><small>${x[3]}</small></span>${ikon('kanan')}</a>`).join('')}</div>`; };
  H.semualaporan = daftarIsi('Laporan & Fee', 'semualaporan'); H.semuaatur = daftarIsi('Pengaturan', 'semuaatur');
  const lencanaVer = g => g[2].some(x => x[0] === 'verifikasi') ? '<b class="hitung"></b>' : '';
  /** Tab isi kelompok. Saat mengisi nota di HP, tab hanya tampil di tahap pertama supaya layar tidak penuh. */
  function tabHal() {
    const g = grupHal(); if (!g || g[2].length < 2) return ''; const awal = g[2][0][0];
    if (/^semua/.test(awal)) return S.hal === awal ? '' : `<a class="kembalike" href="#/${awal}">${ikon('kiri')}${g[2][0][1]}</a>`;
    return `<nav class="tabhal" aria-label="${esc(g[0])}">${g[2].map(x => `<a href="#/${x[0]}" data-m="${x[0]}">${x[1]}${x[0] === 'verifikasi' ? '<b class="hitung"></b>' : ''}</a>`).join('')}</nav>`;
  }

  /* ---------- masuk ---------- */
  function layarMasuk(pesan) {
    AJApi.berhenti(); S.user = null; document.title = 'Masuk | ANUGRAH JAYA'; tutup();
    $('#app').innerHTML = `<main class="masuk"><form id="f-masuk" class="kartu"><img src="img/logo.png" alt="ANUGRAH JAYA" width="230" height="145"><h1>Kasir dan pencatatan penjualan</h1><p class="redup">Masuk dengan akun toko Anda</p>${pesan ? `<p class="galat">${esc(pesan)}</p>` : ''}
      ${isian('Nama pengguna', 'username', { wajib: 1, fokus: 1, nilai: (() => { try { return localStorage.getItem('aj_nama') || ''; } catch (e) { return ''; } })(), contoh: 'Contoh: tokoa', auto: 'username', attr: 'autocapitalize="none" spellcheck="false"' })}${isian('Kata sandi', 'password', { tipe: 'password', wajib: 1, auto: 'current-password' })}<button class="btn utama lebar">Masuk</button></form></main>`;
  }
  function formSandi(wajib) {
    dialog(wajib ? 'Buat kata sandi baru' : 'Ganti kata sandi', `<form id="f-sandi">${wajib ? '<p>Kata sandi awal harus diganti sebelum memakai aplikasi.</p>' : ''}${isian(wajib ? 'Kata sandi awal' : 'Kata sandi lama', 'lama', { tipe: 'password', wajib: 1, fokus: 1, auto: 'current-password' })}${isian('Kata sandi baru', 'baru', { tipe: 'password', wajib: 1, auto: 'new-password', ket: 'Minimal 8 karakter, berisi huruf dan angka.' })}${isian('Ulangi kata sandi baru', 'ulang', { tipe: 'password', wajib: 1, auto: 'new-password' })}<footer>${wajib ? '<button type="button" class="btn" data-aksi="keluar">Keluar</button>' : ''}<button class="btn utama">Simpan</button></footer></form>`, { wajib });
  }
  async function mulai() {
    S.user = Sesi.data.user; S.kelola = false; S.toko = ''; S.draf = null; S.audit = null;
    if (S.user.wajibGanti) { layarMasuk(); S.user = Sesi.data.user; return formSandi(true); }
    // Buka dari simpanan perangkat dulu: cepat, dan tetap bisa tanpa internet
    const u = S.user, simpanan = await Gudang.ambil(AJApi.kunciData(u)), draf = await Gudang.ambil('draf2:' + u.id); await Antre.muat();
    if (S.user !== u) return;
    if (draf && !draf.selesai && draf.items && (draf.nama || draf.items.some(i => i.jrg)) && !Antre.daftar().some(x => x.cid === draf.cid)) { S.draf = draf; S.pulih = 1; }
    if (simpanan && simpanan.rev) { AJ.cairkan(simpanan); await Antre.muat(); kerangka(); AJApi.mulai(); rute(); AJApi.cek(); return; }
    $('#app').innerHTML = `<div class="rangkamuat" role="status" aria-label="Memuat data"><aside></aside><div><header></header><main><i class="p"></i><div>${'<i></i>'.repeat(6)}</div><section>${'<i></i>'.repeat(2)}</section></main></div></div>`;
    AJ.kosongkan();
    try { await api('sync'); } catch (e) { if (e.kode === 'SESI') return; $('#app').innerHTML = `<div class="tunggu"><img src="img/logo.png" alt="ANUGRAH JAYA" width="200"><p class="galat">${esc(e.message)}</p><button class="btn utama" data-aksi="ulang">Coba lagi</button></div>`; return; }
    await Antre.muat(); kerangka(); AJApi.mulai(); rute(); AJApi.cek();
  }

  /* ---------- kerangka ---------- */
  function kerangka() {
    // Pemilik selalu menjadi bagian dari toko pusat (Toko A)
    if (H.pemilik() && !S.user.tokoId) S.user = Object.assign({}, S.user, { tokoId: (AJ.semua('Toko').find(t => t.pusat) || {}).id || '' });
    S.susunan = menu().map(x => x[0]).join(); const gs = grup(), tautan = g => `<a href="#/${g[2][0][0]}" data-g="${esc(g[0])}" title="${esc(g[0])}">${ikon(g[1])}<span>${esc(g[0])}</span>${lencanaVer(g)}</a>`;
    document.body.classList.toggle('mudah', innerWidth <= 767);
    let lp = null; try { lp = localStorage.getItem('aj_lipat'); } catch (e) { /* mode privat */ } document.body.classList.toggle('lipat', lp === null ? innerWidth <= 1180 : lp === '1');
    const bw = [['Beranda', 'beranda', 'rumah'], ['Pembayaran', 'bayar', 'bayar'], ['Penjualan & Kasir', 'input', 'input', 'Kasir'], ['Data Usaha', gs[3][2][0][0], 'stok', 'Data'], ['Laporan & Fee', 'semualaporan', 'bulanan', 'Laporan']];
    $('#app').innerHTML = `<a class="lompat" href="#isi" data-aksi="lompat">Langsung ke isi</a><div class="rangka"><nav class="sisi" id="sisi" aria-label="Menu utama"><a class="merek" href="#/beranda"><img src="img/logo.png" alt="ANUGRAH JAYA" width="150" height="95"></a><div class="menu">${gs.slice(0, 5).map(tautan).join('')}</div><div class="menu kaki">${tautan(gs[5])}</div></nav>
      <div class="utama"><header class="atas"><button class="btn polos lipatan" data-aksi="lipat" aria-label="Lipat atau buka menu" title="Lipat atau buka menu">${ikon('lipat')}</button><a class="logochip" href="#/beranda" aria-label="Beranda"><img src="img/logo.png" alt="ANUGRAH JAYA" width="54" height="34"></a><div id="pilih-toko"></div>
      <div class="kanan"><button class="caricepat" data-aksi="cari-cepat" aria-label="Cari">${ikon('cari')}<span>Cari pelanggan atau nota</span><kbd>Ctrl K</kbd></button><button class="btn polos lonceng" data-aksi="lonceng" aria-label="Notifikasi" title="Notifikasi">${ikon('lonceng')}<b id="n-notif"></b></button><div class="profil"><button class="btn polos" data-aksi="menu-profil" aria-haspopup="true" aria-expanded="false" aria-label="Akun ${esc(S.user.nama)}"><i>${esc(S.user.nama.charAt(0).toUpperCase())}</i><span><b>${esc(S.user.nama)}</b><small>${H.ROLE[S.user.role] || 'Petugas Toko'}</small></span>${ikon('bawah')}</button><div class="apungan" hidden>${H.btn('buka', 'Pengaturan', { n: 'akun', i: 'atur', k: 'polos' })}${H.btn('sandi', 'Ganti kata sandi', { i: 'kunci', k: 'polos' })}${H.btn('keluar', 'Keluar', { i: 'keluar', k: 'polos merah' })}</div></div></div></header><div id="status" role="status"></div><main id="isi" tabindex="-1"></main></div>
      <nav class="bawah" aria-label="Menu cepat">${bw.map(x => `<a href="#/${x[1]}" data-g="${esc(x[0])}" class="${x[1] === 'input' ? 'tengah' : ''}"><i>${ikon(x[2])}</i><span>${x[3] || x[0]}</span>${x[1] === 'bayar' && (H.pusat() || H.sa()) ? '<b class="hitung"></b>' : ''}</a>`).join('')}</nav></div><aside id="panel" aria-label="Notifikasi"></aside>`;
  }
  function rute() {
    if (!S.user) return;
    let h = location.hash.replace(/^#\/?/, ''); if (LAMA[h]) { if (h !== 'atur') { S.isiLap = 'penjualan'; S.lap.jenis = h; } h = LAMA[h]; history.replaceState(null, '', '#/' + h); }
    if (!boleh(h)) { h = 'beranda'; history.replaceState(null, '', '#/' + h); }
    if (h === 'input' && S.draf && S.draf.selesai) S.draf = null;
    if (h !== S.hal) S.saringBuka = false; S.hal = h; if (P() && (h === 'aktivitas' || (h === 'beranda' && Date.now() - (S.auditJam || 0) > 60000))) muatAudit();
    $('#panel').className = ''; tutupProfil(); gambar(); $('#isi').scrollTop = 0; scrollTo(0, 0);
  }
  function gambar() {
    if (!S.user || !$('#isi')) return; if (!boleh(S.hal)) return rute();
    const f = document.activeElement, id = f && f.id, kunci = f && f.name && f.form && f.form.id, pos = f && 'selectionStart' in f ? (() => { try { return [f.selectionStart, f.selectionEnd]; } catch (e) { return null; } })() : null;
    const gl = $$('#isi [data-gulir]').map(e => [e.dataset.gulir, e.scrollLeft]);
    $('#isi').innerHTML = tabHal() + H[S.hal]();
    gl.forEach(([k, x]) => { const e = $(`[data-gulir="${k}"]`); if (e) e.scrollLeft = x; });
    const b = id ? document.getElementById(id) : kunci ? $(`#${kunci} [name="${f.name}"]`) : null; if (b && !$('#lapis').innerHTML) { b.focus({ preventScroll: true }); if (pos && pos[0] !== null) try { b.setSelectionRange(...pos); } catch (e) { /* tipe tanggal */ } }
    $$('[data-m]').forEach(a => { a.classList.toggle('on', a.dataset.m === S.hal); a.dataset.m === S.hal ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    const g = grupHal(); $$('[data-g]').forEach(a => { const on = a.dataset.g === g[0]; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    const at = $('.tabhal .on'); if (at) at.parentElement.scrollLeft = at.offsetLeft - 40;
    const milik = S.user.tokoId, nt = H.sa() ? (S.toko ? namaToko(S.toko) : 'Semua toko') : namaToko(milik);
    $('#pilih-toko').innerHTML = P() ? `<label class="toko">${ikon('toko')}<select id="s-toko" aria-label="Toko yang ditampilkan">${H.daftarToko(true).map(t => `<option value="${t.id}" ${t.id === (H.sa() ? S.toko : milik) ? 'selected' : ''}>${esc(t.nama)}${t.aktif ? '' : ' (nonaktif)'}</option>`).join('')}<option value="" ${H.sa() && !S.toko ? 'selected' : ''}>Semua toko</option></select></label>` : `<span class="toko">${ikon('toko')}${esc(nt)}</span>`;
    if (S.hal === 'input') { J.simpanDraf(); if (S.pulih) { S.pulih = 0; toast('Penjualan yang tadi belum selesai dibuka kembali.', 'info'); } }
    // Judul di bilah atas (HP) dan mode layar penuh saat berjualan
    const nama = g[2].find(y => y[0] === S.hal)[1], jual = S.hal === 'input' && !(S.draf && S.draf.selesai);
    document.body.classList.toggle('mode-jual', jual); document.body.classList.toggle('satutoko', !(H.sa() && !S.toko)); document.body.dataset.hal = S.hal;
    lencana(); document.title = nama + ' | ANUGRAH JAYA';
  }
  function tutupProfil() { const e = $('.apungan'); if (e && !e.hidden) { e.hidden = true; $('.profil>.btn').setAttribute('aria-expanded', 'false'); } }
  function lencana() {
    const n = AJ.semua('Notifikasi').filter(x => !x.dibacaOleh).length, e = $('#n-notif'); e.textContent = n > 99 ? '99+' : n || '';
    $$('.hitung').forEach(v => { v.textContent = AJ.semua('Pembayaran').filter(b => b.metode === 'TRANSFER' && b.status === ST.TUNGGU && !b.lokal).length || ''; }); status();
    if ($('#panel').className) panelNotif();
  }
  function status() {
    const e = $('#status'); if (!e) return;
    const a = Antre.daftar(), g = a.filter(x => x.gagal).length, p = AJApi.putus();
    e.className = g ? 'gagal' : p ? 'putus' : a.length ? 'kirim' : '';
    e.innerHTML = g || p || a.length ? `<span>${g ? `<b>${g} catatan ditolak server.</b> Perlu diperiksa.` : p ? `<b>Tanpa internet.</b> Penjualan, pembayaran, barang masuk, dan biaya tetap bisa dicatat.` : 'Sedang mengirim catatan…'}</span>${a.length ? `<button class="btn kecil" data-aksi="antrean">${a.length} belum terkirim</button>` : ''}` : '';
  }
  function panelNotif() {
    const a = AJ.semua('Notifikasi').sort((x, y) => x.waktu < y.waktu ? 1 : -1).slice(0, 100), W = { MASUK: 'hijau', BELUM: 'merah', PERIKSA: 'oranye', BARU: 'kuning' };
    $('#panel').innerHTML = `<header><h2>Notifikasi</h2><button class="btn kecil" data-aksi="baca-semua">Tandai semua dibaca</button><button class="btn polos" data-aksi="lonceng" aria-label="Tutup">${ikon('tutup')}</button></header><div class="daftar">${a.length ? a.map(n => `<button class="notif ${n.dibacaOleh ? '' : 'baru'}" data-aksi="notif" data-id="${n.id}"><i class="${W[n.jenis] || ''}"></i><span>${esc(n.pesan)}<small>${F.waktu(n.waktu)}</small></span></button>`).join('') : UI.kosong('Belum ada notifikasi.')}</div>`;
  }

  /* ---------- rincian ---------- */
  const riwayat = b => AJ.semua('RiwayatStatus').filter(r => r.pembayaranId === b.id).sort((x, y) => x.waktu < y.waktu ? -1 : 1).map(r => `<li><small>${F.waktu(r.waktu)}, ${esc(r.oleh)}</small>${badge(r.ke)}${r.alasan ? `<p>${esc(r.alasan)}</p>` : ''}</li>`).join('');
  const notaAda = id => AJ.hitung().notaId.get(Antre.peta[id] || id) || void toast('Nota tidak ditemukan.', 'gagal');
  function lihatNota(id) {
    id = Antre.peta[id] || id; const n = AJ.hitung().notaId.get(id), lokal = String(id).startsWith('L:'); if (!n && lokal) return tutup(); if (!n) return toast('Transaksi sudah dihapus atau tidak tersedia.', 'gagal');
    const br = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`;
    dialog(n.kode, `<div class="rinci"><div class="atasrinci"><div><h3>${esc(n.nama)}</h3><p class="redup">${esc(namaToko(n.tokoId))}, ${F.hari(n.tanggal)} ${F.tglPjg(n.tanggal)}</p></div>${badge(UI.statusNota(n))}</div>
      <ul class="isinota">${n.items.map(i => `<li><div><b>${esc(i.namaBarang)}</b><span>${i.langsung ? '' : F.num(i.jrg) + ' ' + esc(AJ.atur('wadah')) + ' × ' + F.num(i.isi) + ' Kg = '}${F.num(i.kg)} Kg × ${F.rp(i.harga)}</span><span>${H.lihatFee() ? `Modal ${F.rp(i.md)}, Fee ${F.rp(i.fee)}, stok` : 'Stok'} ${F.num(i.stokAwal)} jadi ${F.num(i.stokAkhir)} Kg</span></div><b>${F.rp(i.hargaJual)}</b>${J.rumus(i, n.modeFee)}</li>`).join('')}</ul>
      <div class="dl3 dl2"><dl>${br('Berat', F.num(n.kg) + ' Kg')}${br('Harga jual', '<b>' + F.rp(n.hargaJual) + '</b>')}${H.lihatFee() ? br('TTL Fee', F.rp(n.ttlFee)) : ''}</dl><dl>${br('Sisa sekarang', F.rp(n.sisa))}${br('Sisa nota lama', F.rp(n.lama))}${br('Total sisa', '<b>' + F.rp(n.totalSisa) + '</b>')}</dl></div>
      <h4>Pembayaran</h4>${n.bayar.length ? n.bayar.map(b => `<div class="satu"><div><b>${UI.metode(b)} ${F.rp(b.nominal)}</b><small>${F.tgl(b.tanggal)}, ${H.infoBayar(b)}</small></div>${badge(b.status)}<div class="tombol">${H.aksiBayar(b)}</div><ol class="riw">${riwayat(b)}</ol></div>`).join('') : '<p class="redup">Belum ada pembayaran.</p>'}
      ${n.catatan ? `<h4>Catatan</h4><p>${esc(n.catatan)}</p>` : ''}<p class="redup kecilt">Dibuat ${esc(n.dibuatOleh)}, ${F.waktu(n.dibuat)}${n.diubah ? '. Diubah ' + esc(n.diubahOleh) + ', ' + F.waktu(n.diubah) : ''}</p>
      ${lokal ? '<p class="catat">Belum terkirim ke server. Nota ini bisa diubah setelah terkirim.</p>' : ''}<div class="dua2">${H.btn('nota-cetak', 'Cetak nota', { id: n.id, i: 'cetak' })}${H.btn('nota-wa', 'Kirim WhatsApp', { id: n.id, i: 'wa' })}</div><footer>${lokal ? H.btn('antre-batal', 'Batalkan nota ini', { id: n.id.slice(2), k: 'polos merah' }) : H.btn('nota-hapus', 'Hapus', { id: n.id, k: 'polos merah' }) + H.btn('nota-ubah', 'Ubah', { id: n.id })}${n.sisa - n.tunggu > 0 ? H.btn('bayar-form', 'Catat pembayaran', { id: n.pelangganId, n: n.id, k: 'utama' }) : ''}</footer></div>`, { lebar: 1, buka: () => lihatNota(id) });
  }
  function formBayar(pelId, notaId, metode) {
    const tk = H.tokoAktif(), C = AJ.hitung(), pel = [...C.pel.values()].filter(c => c.jalan > 0 && (!tk || c.p.tokoId === tk)).sort((a, b) => a.p.nama < b.p.nama ? -1 : 1);
    if (!pel.length) return toast('Tidak ada tagihan yang perlu dibayar.', 'info');
    const pid = pelId || pel[0].p.id, c = C.pel.get(pid), gagal = AJ.GAGAL, muat = (tag, b) => tag - b.filter(x => !gagal.has(x.status)).reduce((s, x) => s + x.nominal, 0);
    const tag = []; const sl = muat(c.p.saldoAwal, c.bayarLama); if (sl > 0) tag.push(['', 'Nota lama awal, sisa ' + F.rp(sl), sl]);
    C.nota.forEach(n => { if (n.pelangganId === pid) { const s = muat(n.hargaJual, n.bayar); if (s > 0) tag.push([n.id, `${n.kode}, ${F.tgl(n.tanggal)}, sisa ${F.rp(s)}`, s]); } });
    const plh = notaId !== undefined && notaId !== null && tag.some(t => t[0] === notaId) ? notaId : (tag[0] || [''])[0];
    dialog('Catat pembayaran', `<form id="f-bayar" data-cid="${H.cid()}">${isian('Pelanggan', 'pelangganId', { pilih: (pel.some(x => x.p.id === pid) ? pel : [c, ...pel]).map(x => [x.p.id, x.p.nama + (tk ? '' : ' (' + namaToko(x.p.tokoId) + ')')]), nilai: pid, id: 'b-pel' })}${tag.length ? isian('Untuk nota', 'transaksiId', { pilih: tag, nilai: plh }) : '<p class="catat">Seluruh sisa tagihan pelanggan ini sudah tercatat pembayarannya dan sedang menunggu konfirmasi.</p>'}
      <div class="isian2">${isian('Tanggal bayar', 'tanggal', { tipe: 'date', nilai: AJ.kini(), wajib: 1 })}</div><fieldset class="pilih3"><legend>Dibayar pakai apa?</legend>${[['CASH', 'Tunai', 'bayar'], ['TRANSFER', 'Transfer', 'transfer'], ['QRIS', 'QRIS', 'qris'], ['GIRO', 'Cek/Giro', 'laporan']].map((x, i) => `<label><input type="radio" name="metode" value="${x[0]}" ${i ? '' : 'checked'}>${ikon(x[2])}<span>${x[1]}</span></label>`).join('')}</fieldset>${isian('Jumlah uang', 'nominal', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang((tag.find(t => t[0] === plh) || [0, 0, 0])[2]), wajib: 1, fokus: 1 })}
      <div data-mt="TRANSFER QRIS GIRO" hidden>${isian('Nomor referensi', 'referensi', { maks: 60 })}</div><div data-mt="GIRO" hidden class="isian2">${isian('Bank', 'bank', { maks: 60 })}${isian('Jatuh tempo', 'jatuhTempo', { tipe: 'date', bebas: 1 })}</div><div data-mt="TRANSFER" hidden>${UI.unggah(0, 'name="bukti"')}</div>
      <footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama" ${tag.length ? '' : 'disabled'}>Simpan pembayaran</button></footer></form>`);
    const f = $('#f-bayar');
    f.pelangganId.onchange = () => formBayar(f.pelangganId.value);
    if (f.transaksiId) f.transaksiId.onchange = () => { f.nominal.value = UI.isiUang(tag.find(t => t[0] === f.transaksiId.value)[2]); };
    $$('[name=metode]', f).forEach(r => { r.onchange = () => { $$('[data-mt]', f).forEach(e => { e.hidden = !e.dataset.mt.split(' ').includes(f.metode.value); }); $('[name=referensi]', f).closest('label').firstElementChild.textContent = f.metode.value === 'GIRO' ? 'Nomor cek/giro' : 'Nomor referensi'; }; });
  }
  /** Berat bersih satu jerigen, dipakai kasir untuk mengisi Isi (Kg) otomatis. */
  function formJerigen(fokus) { dialog('Isi satu jerigen (Kg)', `<form id="f-jerigen"><p>Berapa kilogram isi bersih satu jerigen? Cukup diisi sekali, berlaku untuk semua toko.</p><div class="isian3">${[5, 18, 20].map(k => isian(`Jerigen ${k}L (Kg)`, 'isi' + k, { angka: 'num', nilai: UI.isiNum(+AJ.atur('isi' + k)), contoh: '0', fokus: String(k) === String(fokus) })).join('')}</div><p class="redup">Liter tidak sama dengan kilogram. Pakai angka yang biasa Anda catat di buku.</p><footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan</button></footer></form>`); }
  /** Tambah pelanggan dari layar jual: setelah tersimpan, langsung terpilih di nota. */
  function formPelanggan(nama, tokoId, selesai) { if (!tokoId) return toast('Pilih toko dulu.', 'gagal'); dialog('Tambah pelanggan baru', `<form id="f-pel" data-toko="${tokoId}">${isian('Nama', 'nama', { nilai: nama, wajib: 1, fokus: 1, maks: 80 })}${isian('Telepon (untuk kirim nota WhatsApp)', 'telepon', { maks: 30, tipe: 'tel' })}${isian('Alamat', 'alamat', { maks: 200 })}${isian('Sisa nota lama awal', 'saldoAwal', { angka: 'uang', awal: 'Rp', contoh: '0', ket: 'Utang dari pembukuan lama. Kosongkan bila tidak ada.' })}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan pelanggan</button></footer></form>`); $('#f-pel').addEventListener('submit', e => selesai(e.target.nama.value.trim())); }
  const kirim = (aksi, d, ok) => api(aksi, d).then(r => { if (ok) toast(ok); return r; });
  /** Menu Jual selalu membuka penjualan baru, bukan nota yang sedang diubah. */
  const tinggalkanUbah = () => { if (S.draf && S.draf.ubah) { S.draf = S.drafLama || null; S.drafLama = null; } };
  const el0 = () => (AJ.semua('Barang')[0] || {}).id || '';
  const kirimLuring = (aksi, d, ok) => { d.tokoId = d.tokoId || S.user.tokoId; return kirimAman(aksi, d).then(r => { toast(r.antre ? 'Tersimpan di perangkat. Dikirim saat internet kembali.' : ok); return r; }); };
  async function muatAudit() { S.auditJam = Date.now(); try { S.audit = (await api('audit.daftar')).audit; } catch (e) { S.auditJam = 0; if (S.hal === 'aktivitas') { S.audit = S.audit || []; toast(e.message, 'gagal'); } } if (S.user && (S.hal === 'aktivitas' || S.hal === 'beranda') && !UI.apung()) gambar(); }
  const tampilSandi = (u, s) => dialog('Kata sandi sementara', `<p>Berikan ke pengguna <b>${esc(u)}</b>. Hanya tampil sekali dan wajib diganti saat login pertama.</p><p class="kode">${esc(s)}</p><footer><button class="btn" data-aksi="salin" data-n="${esc(s)}">Salin</button><button class="btn utama" data-aksi="tutup">Selesai</button></footer>`);
  const pilihToko = () => H.sa() ? isian('Toko', 'tokoId', { pilih: H.daftarToko().map(t => [t.id, t.nama]), nilai: S.toko, wajib: 1 }) : '';
  const keFilter = () => ({ dash: S.dash, data: S.data, lap: S.lap, byr: S.byr, piu: S.piu, ver: S.ver, stk: S.stk, fee: S.fee, keu: S.keu, plg: S.plg, brg: S.brg });
  const filterHal = () => ({ data: S.data, bayar: S.byr, riwayat: S.byr, piutang: S.piu, verifikasi: S.ver, stok: S.stk, fee: S.fee, pelanggan: S.plg }[S.hal]);

  /* ---------- tindakan tombol ---------- */
  const A = {
    'buka-saring'() { S.saringBuka = !S.saringBuka; gambar(); if (S.saringBuka && $('#s-cari')) $('#s-cari').focus(); },
    tampil(el) { S.lap.tampil = el.dataset.n; gambar(); },
    lipat() { const l = document.body.classList.toggle('lipat'); try { localStorage.setItem('aj_lipat', l ? '1' : '0'); } catch (e) { /* mode privat */ } },
    lompat(el, e) { e.preventDefault(); $('#isi').focus(); },
    'menu-profil'(el) { const m = $('.apungan'), b = m.hidden; m.hidden = !b; el.setAttribute('aria-expanded', b); if (b) $('button', m).focus(); },
    'cari-cepat'() { dialog('Cari', `<label class="cariq">${ikon('cari')}<input id="q-cepat" type="text" autocomplete="off" autofocus placeholder="Nama pelanggan, nomor transaksi, barang, atau menu" role="combobox" aria-expanded="true" aria-controls="hasil-q" aria-label="Cari"></label><div id="hasil-q" class="hasilq" role="listbox" aria-label="Hasil">${H.hasilCari('', menu())}</div>`); $('#q-cepat').oninput = e => { $('#hasil-q').innerHTML = H.hasilCari(e.target.value, menu()); }; },
    kpi(el) {
      const n = el.dataset.n, t = AJ.kini(), f = { data: S.data, bayar: S.byr, fee: S.fee }[n];
      if (f) { f.sampai = t; f.dari = S.ber === 'bulan' ? t.slice(0, 8) + '01' : S.ber === 'tahun' ? t.slice(0, 5) + '01-01' : t; f.n = 1; if ('cari' in f) f.cari = ''; if ('status' in f) f.status = ''; if ('metode' in f) f.metode = ''; if (n === 'fee') f.v = 'detail'; } location.hash = '#/' + n;
    },
    ber(el) { S.ber = el.dataset.n; gambar(); },
    'fee-v'(el) { const f = S.fee, t = AJ.kini(); f.v = el.dataset.n; if (f.v === 'bulanan' && f.dari.slice(0, 7) === f.sampai.slice(0, 7)) { f.dari = t.slice(0, 5) + '01-01'; f.sampai = t; } gambar(); },
    'fee-hari'(el) { S.fee.dari = S.fee.sampai = el.dataset.n; S.fee.v = 'detail'; gambar(); scrollTo(0, 0); },
    'isi-jerigen'(el) { formJerigen(el.dataset.n); },
    profil(el) { const id = AJApi.Antre.peta[el.dataset.id] || el.dataset.id, c = AJ.hitung().pel.get(id); if (!c) return tutup(); dialog(c.p.nama, H.profil(id), { lebar: 1, buka: () => A.profil(el) }); },
    'jenis-lap'(el) { S.isiLap = el.dataset.n; gambar(); }, 'keu-mode'(el) { S.keu.mode = el.dataset.n; gambar(); },
    'lap-pelanggan'(el) { S.isiLap = 'penjualan'; Object.assign(S.lap, { jenis: 'pelanggan', pel: el.dataset.id, dari: AJ.kini().slice(0, 4) + '-01-01', sampai: AJ.kini() }); tutup(); if (S.hal === 'laporan') gambar(); else location.hash = '#/laporan'; },
    'biaya-form'() { dialog('Catat biaya', `<form id="f-biaya" data-cid="${H.cid()}">${pilihToko()}<div class="isian2">${isian('Tanggal', 'tanggal', { tipe: 'date', nilai: AJ.kini(), wajib: 1 })}${isian('Kategori', 'kategori', { pilih: H.KATEGORI.map(x => [x, x]) })}</div>${isian('Jumlah', 'nominal', { angka: 'uang', awal: 'Rp', wajib: 1, fokus: 1, contoh: '0' })}${isian('Keterangan', 'keterangan', { maks: 200, contoh: 'Boleh kosong' })}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan biaya</button></footer></form>`); },
    async 'biaya-hapus'(el) { const b = AJ.ambil('Biaya', el.dataset.id); if (await yakin('Hapus biaya?', `${b.kategori} ${F.rp(b.nominal)} tanggal ${F.tgl(b.tanggal)} akan dihapus.`, 'Hapus biaya')) sibuk(null, () => kirim('biaya.hapus', { id: b.id }, 'Biaya dihapus.')); },
    tutup, ulang: mulai,
    'tutup-tirai'(el, e) { if (e.target === el && !$('#lapis form')) tutup(); },
    intip(el) { const i = $('input', el.parentElement), lihat = i.type === 'password'; i.type = lihat ? 'text' : 'password'; el.innerHTML = ikon(lihat ? 'matatutup' : 'mata'); el.setAttribute('aria-pressed', lihat); el.setAttribute('aria-label', lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); i.focus(); },
    kalender(el) { UI.kalender(el); },
    buka(el) { if (el.dataset.n === 'input') tinggalkanUbah(); if ($('#lapis').innerHTML) tutup(); tutupProfil(); location.hash = '#/' + el.dataset.n; },
    async keluar() {
      const n = Antre.daftar().length; if (n) return daftarAntre('Belum bisa keluar. ' + n + ' catatan ini harus terkirim dulu supaya tidak hilang.');
      if (AJApi.putus() && !S.user.wajibGanti && !await yakin('Keluar saat tanpa internet?', 'Untuk masuk lagi dibutuhkan internet.', 'Tetap keluar')) return;
      const u = S.user; Sesi.simpan(null); await Gudang.hapus(AJApi.kunciData(u)); await Gudang.hapus('draf2:' + u.id); AJ.kosongkan(); S.toko = ''; S.draf = null; layarMasuk();
    },
    antrean() { daftarAntre(); },
    'antre-ulang'(el) { sibuk(el, async () => { await Antre.ulang(); if ($('#antrean')) Antre.daftar().length ? daftarAntre() : tutup(); }); },
    async 'antre-batal'(el) { const x = Antre.daftar().find(y => y.cid === el.dataset.id); if (x && await yakin('Batalkan catatan ini?', sebutAntre(x) + ' akan dihapus dari perangkat dan tidak dikirim.', 'Ya, hapus')) { await Antre.batal(x.cid); toast('Catatan dibatalkan.'); } },
    'nota-cetak'(el) { const n = notaAda(el.dataset.id); if (n) Ekspor.cetakNota(n); },
    'nota-wa'(el) { const n = notaAda(el.dataset.id); if (n) Ekspor.waNota(n); },
    async pasang() { const p = window.AJPasang; if (p) { p.prompt(); await p.userChoice; window.AJPasang = null; gambar(); } },
    sandi() { formSandi(false); },
    hal(el) { filterHal().n = +el.dataset.n; gambar(); },
    'dash-mode'(el) { S.dash.mode = el.dataset.n; gambar(); },
    'lap-jenis'(el) { S.lap.jenis = el.dataset.n; gambar(); },
    'ver-tab'(el) { S.ver.status = el.dataset.n; S.ver.n = 1; gambar(); },
    geser(el) { const f = { dashboard: S.dash, keuangan: S.keu }[S.hal] || S.lap; f.tgl = H.geserPeriode(f.mode || f.jenis, f.tgl, +el.dataset.n); gambar(); },
    lonceng() { const p = $('#panel'); p.className = p.className ? '' : 'buka'; if (p.className) panelNotif(); },
    'baca-semua'(el) { sibuk(el, () => api('notif.baca', {})); },
    notif(el) { const n = AJ.ambil('Notifikasi', el.dataset.id); if (!n.dibacaOleh) api('notif.baca', { id: n.id }).catch(e => toast(e.message, 'gagal')); $('#panel').className = ''; bukaNotif(n); },
    nota(el) { lihatNota(el.dataset.id); },
    async 'nota-hapus'(el) { const n = AJ.hitung().notaId.get(el.dataset.id); if (await yakin('Hapus ' + n.kode + '?', `Penjualan ${n.nama} sebesar ${F.rp(n.hargaJual)}${n.bayar.length ? ' beserta ' + n.bayar.length + ' pembayarannya' : ''} akan dihapus. Stok ${F.kg(n.kg)} Kg dikembalikan.`, 'Hapus transaksi')) sibuk(null, () => kirim('trx.hapus', { id: n.id }, n.kode + ' dihapus.')); },
    'bayar-form'(el) { formBayar(el.dataset.id, el.dataset.n); },
    async 'bayar-hapus'(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); if (await yakin('Hapus pembayaran?', `${UI.metode(b)} ${F.rp(b.nominal)} dari ${b.pelanggan} akan dihapus dan piutang dihitung ulang.`, 'Hapus pembayaran')) sibuk(null, () => kirim('bayar.hapus', { id: b.id }, 'Pembayaran dihapus.')); },
    async giro(el) { const b = AJ.ambil('Pembayaran', el.dataset.id), s = el.dataset.n, cair = s === ST.CAIR, a = await yakin(cair ? 'Cek/giro sudah cair?' : UI.JUDUL(s), `Cek/giro ${b.referensi} dari ${b.pelanggan} sebesar ${F.rp(b.nominal)}.`, cair ? 'Ya, sudah cair' : 'Simpan status', cair ? { kelas: 'hijau' } : { alasan: 'Alasan', kelas: 'utama' }); if (a) sibuk(null, () => kirim('giro.status', { id: b.id, status: s, alasan: cair ? '' : a }, 'Status cek/giro diperbarui.')); },
    lengkapi(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); dialog('Lengkapi bukti transfer', `<form id="f-bukti" data-id="${b.id}"><p>${F.rp(b.nominal)} dari ${esc(b.pelanggan)}. Status tetap ditentukan oleh Toko A.</p>${isian('Nomor referensi', 'referensi', { nilai: b.referensi, maks: 60, fokus: 1 })}${UI.unggah(b.bukti, 'name="bukti"')}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan</button></footer></form>`); },
    bukti(el) { sibuk(el, async () => { const r = await api('bukti.lihat', { id: el.dataset.id }), b = AJ.ambil('Pembayaran', el.dataset.id); dialog('Bukti transfer ' + b.kode, `<p>${esc(b.pelanggan)}, <b>${F.rp(b.nominal)}</b>, ref. ${esc(b.referensi || '-')}</p><img class="buktig" src="${r.gambar}" alt="Bukti transfer">`, { lebar: 1 }); }); },
    riwayat(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); dialog('Riwayat ' + b.kode, `<p>${esc(namaToko(b.tokoId))}, ${esc(b.pelanggan)}, <b>${F.rp(b.nominal)}</b></p><ol class="riw">${riwayat(b)}</ol>`); },
    async ver(el) {
      if (el.dataset.n === 'BELUM') return formBelum(AJ.ambil('Pembayaran', el.dataset.id));
      const b = AJ.ambil('Pembayaran', el.dataset.id), k = el.dataset.n, isi = `${b.kode} dari ${namaToko(b.tokoId)}, ${b.pelanggan}, sebesar ${F.rp(b.nominal)}.`;
      const a = k === 'MASUK' ? await yakin('Dana sudah masuk?', isi + ' Pastikan nominal cocok dengan mutasi rekening.', 'Ya, SUDAH MASUK', { kelas: 'hijau' }) : await yakin('Perlu pemeriksaan', isi, 'Simpan', { alasan: 'Keterangan atau alasan', kelas: 'utama' });
      if (a) sibuk(null, () => kirim('transfer.verifikasi', { id: b.id, keputusan: k, alasan: k === 'MASUK' ? '' : a, statusLama: b.status }, pesanVer(b)));
    },
    'barang-form'(el) { const b = AJ.ambil('Barang', el.dataset.id); dialog(b ? 'Ubah barang' : 'Tambah barang', `<form id="f-barang" data-id="${b ? b.id : ''}"><div class="isian2 lebar1">${isian('Nama barang', 'nama', { nilai: b && b.nama, wajib: 1, fokus: 1, maks: 60 })}${isian('Kode', 'kode', { nilai: b && b.kode, maks: 20, contoh: 'Boleh kosong' })}</div><div class="isian2">${isian('Harga per Kg', 'harga', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(b && b.harga), contoh: '0' })}${isian('Modal per Kg', 'md', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(b && b.md), contoh: '0' })}</div><div class="isian2">${isian('Isi per ' + esc(AJ.atur('wadah')) + ' (Kg)', 'isi', { angka: 'num', nilai: UI.isiNum(b && b.isi), contoh: '0' })}${isian('Stok minimum (Kg)', 'stokMin', { angka: 'num', nilai: UI.isiNum(b && b.stokMin), contoh: 'Ikut batas toko' })}</div><p class="redup">Angka ini hanya isian awal dan bisa diubah saat berjualan.</p><label class="cek"><input type="checkbox" name="aktif" ${!b || b.aktif ? 'checked' : ''}><span>Dijual sekarang</span></label><footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan barang</button></footer></form>`); },
    'pel-form'(el) { if (String(el.dataset.id).startsWith('L:')) return toast('Pelanggan ini bisa diubah setelah terkirim ke server.', 'info'); const p = AJ.ambil('Pelanggan', el.dataset.id); dialog(p ? 'Ubah pelanggan' : 'Tambah pelanggan', `<form id="f-pel" data-id="${p ? p.id : ''}">${p ? '' : pilihToko()}${isian('Nama', 'nama', { nilai: p && p.nama, wajib: 1, fokus: 1, maks: 80 })}${isian('Telepon', 'telepon', { nilai: p && p.telepon, maks: 30, tipe: 'tel' })}${isian('Alamat', 'alamat', { nilai: p && p.alamat, maks: 200 })}${isian('Sisa nota lama awal', 'saldoAwal', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(p && p.saldoAwal), contoh: '0', ket: 'Utang dari pembukuan lama, sebelum memakai aplikasi ini.' })}<footer>${p ? `<button type="button" class="btn polos merah" data-aksi="pel-hapus" data-id="${p.id}">Hapus</button>` : ''}<button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan</button></footer></form>`); },
    async 'pel-hapus'(el) { const p = AJ.ambil('Pelanggan', el.dataset.id); if (await yakin('Hapus ' + p.nama + '?', 'Pelanggan yang masih punya transaksi tidak dapat dihapus.', 'Hapus pelanggan')) sibuk(null, () => kirim('pelanggan.hapus', { id: p.id }, 'Pelanggan dihapus.')); },
    'stok-form'(el) { const jn = el.dataset.n || 'MASUK'; dialog({ MASUK: 'Barang masuk', AWAL: 'Stok awal' }[jn] || 'Perbaiki stok', `<form id="f-stok" data-cid="${H.cid()}">${pilihToko()}${AJ.banyakBarang() ? isian('Barang', 'barangId', { pilih: AJ.semua('Barang').filter(b => b.aktif).sort((a, b) => a.nama < b.nama ? -1 : 1).map(b => [b.id, b.nama]), nilai: el.dataset.id }) : ''}<div class="isian2">${isian('Tanggal', 'tanggal', { tipe: 'date', nilai: AJ.kini(), wajib: 1 })}${isian('Jenis', 'jenis', { pilih: [['MASUK', 'Barang masuk'], ['AWAL', 'Stok awal'], ['KOREKSI-', 'Koreksi: kurangi stok'], ['KOREKSI+', 'Koreksi: tambah stok']], nilai: jn })}</div>${isian('Jumlah (Kg)', 'kg', { angka: 'num', wajib: 1, fokus: 1, contoh: '0' })}${isian('Keterangan', 'keterangan', { maks: 200, contoh: 'Wajib diisi untuk koreksi', ket: '' })}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan stok</button></footer></form>`); },
    async 'stok-hapus'(el) { const s = AJ.ambil('Stok', el.dataset.id); if (await yakin('Hapus catatan stok?', `${F.kg(s.kg)} Kg tanggal ${F.tgl(s.tanggal)} akan dihapus dan stok dihitung ulang.`, 'Hapus')) sibuk(null, () => kirim('stok.hapus', { id: s.id }, 'Catatan stok dihapus.')); },
    'toko-form'(el) { const t = AJ.ambil('Toko', el.dataset.id); dialog(t ? 'Ubah toko' : 'Tambah toko', `<form id="f-toko" data-id="${t ? t.id : ''}"><div class="isian2">${isian('Kode', 'kode', { nilai: t && t.kode, wajib: 1, maks: 5, fokus: 1 })}${isian('Nama toko', 'nama', { nilai: t && t.nama, wajib: 1, maks: 60 })}</div>${isian('Alamat', 'alamat', { nilai: t && t.alamat, maks: 200 })}<div class="isian2">${isian('Telepon', 'telepon', { nilai: t && t.telepon, maks: 30, tipe: 'tel' })}${isian('Batas stok minimum (Kg)', 'stokMin', { angka: 'num', nilai: t ? UI.isiNum(t.stokMin) : '100' })}</div>${t && t.pusat ? '<p class="catat">Toko pusat penerimaan transfer, selalu aktif.</p>' : `<label class="cek"><input type="checkbox" name="aktif" ${!t || t.aktif ? 'checked' : ''}><span>Toko aktif. Bila dimatikan, operatornya tidak bisa masuk.</span></label>`}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan toko</button></footer></form>`); },
    'user-form'(el) { const u = AJ.ambil('Pengguna', el.dataset.id); dialog(u ? 'Ubah pengguna' : 'Tambah pengguna', `<form id="f-user" data-id="${u ? u.id : ''}">${isian('Nama lengkap', 'nama', { nilai: u && u.nama, wajib: 1, fokus: 1, maks: 60 })}${isian('Nama pengguna untuk login', 'username', { nilai: u && u.username, wajib: 1, maks: 40, attr: 'autocapitalize="none"' })}${isian('Role', 'role', { pilih: Object.entries(H.ROLE).reverse(), nilai: u ? u.role : 'operator' })}<div id="u-toko">${isian('Toko', 'tokoId', { pilih: H.daftarToko(true).map(t => [t.id, t.nama]), nilai: u && u.tokoId })}</div><label class="cek"><input type="checkbox" name="aktif" ${!u || u.aktif ? 'checked' : ''}><span>Akun aktif</span></label><footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan pengguna</button></footer></form>`); const f = $('#f-user'), up = () => { $('#u-toko').hidden = f.role.value !== 'operator'; }; f.role.onchange = up; up(); },
    async 'user-reset'(el) { const u = AJ.ambil('Pengguna', el.dataset.id); if (await yakin('Reset sandi ' + u.username + '?', 'Pengguna ini akan keluar dari semua perangkat dan mendapat sandi sementara.', 'Reset sandi', { kelas: 'utama' })) sibuk(null, async () => tampilSandi(u.username, (await api('user.reset', { id: u.id })).sandi)); },
    salin(el) { navigator.clipboard.writeText(el.dataset.n).then(() => toast('Tersalin.'), () => toast('Tidak bisa menyalin otomatis. Salin manual.', 'gagal')); },
    excel(el) { const j = el.dataset.n; sibuk(el, () => j ? Ekspor.tabelExcel(H.untukEkspor(j)) : Ekspor.excel(H.isiLaporan())); }, pdf(el) { const j = el.dataset.n; sibuk(el, () => j ? Ekspor.tabelPdf(H.untukEkspor(j)) : Ekspor.pdf(H.isiLaporan())); }, cetak(el) { const j = el.dataset.n; sibuk(el, () => j ? Ekspor.cetakTabel(H.untukEkspor(j)) : Ekspor.cetak(H.isiLaporan())); }
  };
  const sebutAntre = x => { const d = x.data, t = x.aksi === 'bayar.tambah' && (AJ.ambil('Transaksi', d.transaksiId) || {}); return x.aksi === 'trx.simpan' ? `Jual ke ${d.pelangganNama}, ${F.num(AJ.bulat((d.items || [d]).reduce((s, i) => s + i.isi * i.jrg, 0)))} Kg, ${F.rp((d.items || [d]).reduce((s, i) => s + AJ.hitungNota(i).hargaJual, 0))}` : x.aksi === 'biaya.simpan' ? `Biaya ${d.kategori} ${F.rp(d.nominal)}` : x.aksi === 'stok.simpan' ? `Stok ${d.kg > 0 ? 'masuk' : 'dikurangi'} ${F.num(Math.abs(d.kg))} Kg` : `Terima ${UI.METODE[d.metode]} ${F.rp(d.nominal)} dari ${(AJ.ambil('Pelanggan', t.pelangganId || d.pelangganId) || {}).nama || 'pelanggan'}`; };
  function daftarAntre(pesan) {
    const a = Antre.daftar(); if (!a.length) return toast('Semua catatan sudah terkirim.');
    dialog('Belum terkirim', `<div id="antrean">${pesan ? `<p class="galat">${esc(pesan)}</p>` : '<p>Tersimpan aman di perangkat ini dan dikirim otomatis begitu internet kembali. Jangan hapus data browser sebelum semua terkirim.</p>'}${a.map(x => `<div class="satu"><div><b>${esc(sebutAntre(x))}</b><small>${F.waktu(x.waktu)}</small></div>${H.btn('antre-batal', 'Batalkan', { id: x.cid, k: 'kecil polos merah' })}${x.gagal ? `<p class="galat">${esc(x.gagal)}</p>` : ''}</div>`).join('')}<footer>${H.btn('antre-ulang', 'Kirim sekarang', { k: 'utama' })}</footer></div>`);
  }
  const pesanVer = b => b.tokoId === S.user.tokoId ? 'Tersimpan.' : 'Tersimpan. ' + namaToko(b.tokoId) + ' sudah diberi tahu.';
  function formBelum(b) {
    const a = [['BELUM', 'Uang belum ada di mutasi rekening'], ['PERIKSA', 'Jumlah uang tidak sama'], ['PERIKSA', 'Nama pengirim tidak cocok'], ['BELUM', '']];
    dialog('Kenapa belum masuk?', `<form id="f-belum" data-id="${b.id}"><p>${esc(namaToko(b.tokoId))}, ${esc(b.pelanggan)}, <b>${F.rp(b.nominal)}</b></p>${a.map((x, i) => `<label class="radio"><input type="radio" name="sebab" value="${x[0]}|${x[1]}" ${i ? '' : 'checked'}><span><b>${x[1] || 'Alasan lain'}</b></span></label>`).join('')}${isian('Keterangan tambahan', 'ket', { maks: 200, contoh: 'Contoh: yang masuk hanya Rp900.000' })}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn bahaya">Kirim ke toko</button></footer></form>`);
  }
  function bukaNotif(n) {
    if (n.tujuan === 'VERIFIKASI') { const b = AJ.ambil('Pembayaran', n.pembayaranId); S.ver.status = H.sa() ? 'semua' : b && b.status === ST.MASUK ? 'masuk' : b && b.status !== ST.TUNGGU ? 'belum' : 'antre'; S.ver.cari = b && b.transaksiId ? b.kode : b ? b.pelanggan : ''; S.ver.n = 1; if (S.hal === 'verifikasi') gambar(); else location.hash = '#/verifikasi'; }
    else if (n.transaksiId) lihatNota(n.transaksiId); else location.hash = '#/piutang';
  }

  /* ---------- kirim formulir ---------- */
  const ambilBukti = async f => f.bukti && f.bukti.files[0] ? UI.kecilkan(f.bukti.files[0]) : '';
  const K = {
    async 'f-masuk'(f) { const r = await api('auth.login', { username: f.username.value, password: f.password.value }); Sesi.simpan({ token: r.token, user: r.user }); try { localStorage.setItem('aj_nama', r.user.username); } catch (e) { /* mode privat */ } await mulai(); },
    async 'f-belum'(f) { const b = AJ.ambil('Pembayaran', f.dataset.id), [k, t] = f.sebab.value.split('|'), al = [t, f.ket.value.trim()].filter(Boolean).join('. '); if (!al) throw new Error('Tulis alasannya di kolom keterangan.'); await kirim('transfer.verifikasi', { id: b.id, keputusan: k, alasan: al, statusLama: b.status }, pesanVer(b)); tutup(); },
    async 'f-sandi'(f) { if (f.baru.value !== f.ulang.value) throw new Error('Ulangan kata sandi tidak sama.'); const w = S.user.wajibGanti, r = await api('auth.ganti', { lama: f.lama.value, baru: f.baru.value }); Sesi.simpan({ token: r.token, user: r.user }); S.user = r.user; tutup(); toast('Kata sandi diganti.'); if (w) await mulai(); },
    'f-jual': (f, t) => J.kirim(f, t),
    async 'f-bayar'(f) { await kirimLuring('bayar.tambah', { cid: f.dataset.cid, transaksiId: f.transaksiId.value, pelangganId: f.pelangganId.value, tanggal: f.tanggal.value, metode: f.metode.value, nominal: keAngka(f.nominal.value), referensi: f.referensi.value, bank: f.bank.value, jatuhTempo: f.jatuhTempo.value, bukti: f.metode.value === 'TRANSFER' ? await ambilBukti(f) : '' }, 'Pembayaran dicatat.'); tutup(); },
    async 'f-bukti'(f) { await kirim('bayar.bukti', { id: f.dataset.id, referensi: f.referensi.value, bukti: await ambilBukti(f) }, 'Bukti disimpan.'); tutup(); },
    async 'f-pel'(f) { await kirim('pelanggan.simpan', { id: f.dataset.id, tokoId: f.tokoId ? f.tokoId.value : f.dataset.toko || S.user.tokoId, nama: f.nama.value, telepon: f.telepon.value, alamat: f.alamat.value, saldoAwal: keAngka(f.saldoAwal.value) }, 'Pelanggan disimpan.'); tutup(); },
    async 'f-stok'(f) { const j = f.jenis.value; await kirimLuring('stok.simpan', { cid: f.dataset.cid, tokoId: f.tokoId && f.tokoId.value, tanggal: f.tanggal.value, jenis: j.replace(/[-+]$/, ''), barangId: f.barangId ? f.barangId.value : el0(), kg: keAngka(f.kg.value) * (j === 'KOREKSI-' ? -1 : 1), keterangan: f.keterangan.value }, 'Stok dicatat.'); tutup(); },
    'f-harga': f => J.simpanHarga(f),
    async 'f-barang'(f) { await kirim('barang.simpan', { id: f.dataset.id, nama: f.nama.value, harga: keAngka(f.harga.value), md: keAngka(f.md.value), isi: keAngka(f.isi.value), kode: f.kode.value, stokMin: keAngka(f.stokMin.value), aktif: f.aktif.checked ? 1 : 0 }, 'Barang disimpan.'); tutup(); },
    async 'f-biaya'(f) { await kirimLuring('biaya.simpan', { cid: f.dataset.cid, tokoId: f.tokoId && f.tokoId.value, tanggal: f.tanggal.value, kategori: f.kategori.value, nominal: keAngka(f.nominal.value), keterangan: f.keterangan.value }, 'Biaya dicatat.'); tutup(); },
    async 'f-jerigen'(f) { const d = {}; [5, 18, 20].forEach(k => { const v = keAngka(f['isi' + k].value); d['isi' + k] = v ? String(v) : ''; }); await kirim('atur.simpan', d, 'Isi jerigen disimpan.'); tutup(); J.pakaiKap(); },
    async 'f-toko'(f) { await kirim('toko.simpan', { id: f.dataset.id, kode: f.kode.value, nama: f.nama.value, alamat: f.alamat.value, telepon: f.telepon.value, stokMin: keAngka(f.stokMin.value), aktif: !f.aktif || f.aktif.checked ? 1 : 0 }, 'Toko disimpan.'); tutup(); },
    async 'f-user'(f) { const n = f.username.value, r = await api('user.simpan', { id: f.dataset.id, nama: f.nama.value, username: n, role: f.role.value, tokoId: f.tokoId.value, aktif: f.aktif.checked ? 1 : 0 }); if (r.sandi) tampilSandi(n, r.sandi); else { tutup(); toast('Pengguna disimpan.'); } },
    async 'f-atur'(f) { const r = await api('atur.simpan', { perusahaan: f.perusahaan.value, rekening: f.rekening.value, modeFee: f.modeFee.value, stokMinus: f.stokMinus.checked ? '1' : '0', wadah: f.wadah.value.trim(), tempoPiutang: String(keAngka(f.tempoPiutang.value)), feeKaryawan: f.feeKaryawan.checked ? '1' : '0', terapkan: f.terapkan.checked }); toast('Pengaturan disimpan.' + (r.dihitungUlang ? ' ' + r.dihitungUlang + ' transaksi dihitung ulang.' : '')); }
  };

  Object.assign(A, J.aksi); J.pasang({ gambar, formPelanggan, formJerigen });

  /* ---------- peristiwa ---------- */
  document.addEventListener('click', e => { const el = e.target.closest('[data-aksi]'); if (el && !el.disabled && A[el.dataset.aksi]) A[el.dataset.aksi](el, e); });
  // Menekan menu halaman yang sedang terbuka = mulai lagi dari awal halaman itu
  document.addEventListener('click', e => { const m = e.target.closest('a[href^="#/"]'); if (m && m.getAttribute('href') === '#/input') tinggalkanUbah(); if (m && location.hash === m.getAttribute('href')) rute(); });
  document.addEventListener('click', e => { if (!e.target.closest('.profil')) tutupProfil(); });
  document.addEventListener('submit', e => { if (!K[e.target.id]) return; e.preventDefault(); sibuk(e.submitter || $('button:not([type=button])', e.target), () => K[e.target.id](e.target, e.submitter)); });
  document.addEventListener('keydown', e => {
    // Pintasan kasir: F2 transaksi baru, F8 lanjut/simpan, F9 simpan dan cetak, Ctrl+K cari
    if (S.user && $('#isi') && !S.user.wajibGanti) {
      const dlg = !!$('#lapis').innerHTML, tekan = q => { const b = $(q); if (b && !b.disabled) b.click(); };
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!dlg) A['cari-cepat'](); return; }
      if (e.key === 'F2') { e.preventDefault(); if (!dlg) { if (S.hal === 'input' && S.draf && S.draf.selesai) J.aksi['jual-lagi'](); else A.buka({ dataset: { n: 'input' } }); } return; }
      if ((e.key === 'F8' || e.key === 'F9') && S.hal === 'input') { e.preventDefault(); if (!e.repeat) tekan(dlg ? '#f-yakin footer .btn:last-child' : e.key === 'F9' ? '#f-jual [name=cetak]' : '#f-jual .aksijual .btn.utama'); return; }
    }
    if (e.key === 'Escape') { tutupProfil(); if ($('#lapis .btn.polos[data-aksi=tutup]')) tutup(); else if ($('#panel') && $('#panel').className) $('#panel').className = ''; }
    if (e.key === 'Enter' && e.target.matches('tr[data-aksi]')) e.target.click();
    if (e.key === 'Tab' && $('#lapis .dialog')) { const a = $$('#lapis button, #lapis input, #lapis select, #lapis textarea').filter(x => !x.disabled && x.offsetParent); const i = a.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); a[a.length - 1].focus(); } else if (!e.shiftKey && i === a.length - 1) { e.preventDefault(); a[0].focus(); } }
  });
  let tunda;
  function saring(el) { const w = el.closest('[data-saring]'); if (!w || !el.dataset.k) return; const f = keFilter()[w.dataset.saring]; if (el.type === 'date' && !el.value) return; f[el.dataset.k] = el.value; f.n = 1; if (f.dari && f.sampai && f.dari > f.sampai) f[el.dataset.k === 'dari' ? 'sampai' : 'dari'] = el.value; gambar(); }
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.type === 'search') { clearTimeout(tunda); tunda = setTimeout(() => el.isConnected && saring(el), 220); }
    J.ketik(el);
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.id === 's-toko') { S.kelola = el.value !== S.user.tokoId; S.toko = S.kelola ? el.value : ''; S.data.toko = ''; Object.values(keFilter()).forEach(f => { if (f.n) f.n = 1; }); return gambar(); }
    if (el.id === 's-per') { const f = filterHal(), t = AJ.kini(), bl = AJ.geser(t.slice(0, 8) + '01', -1), p = { hari: [t, t], 7: [AJ.geser(t, -6), t], bulan: [t.slice(0, 8) + '01', t], lalu: [bl.slice(0, 8) + '01', bl], tahun: [t.slice(0, 5) + '01-01', t] }[el.value]; if (p) { [f.dari, f.sampai] = p; f.n = 1; S.saringBuka = false; } else S.saringBuka = true; return gambar(); }
    if (el.id === 's-jenis') { S.lap.jenis = el.value; return gambar(); } if (el.id === 's-isilap') { S.isiLap = el.value; return gambar(); } if (el.id === 's-keu') { S.keu.mode = el.value; return gambar(); }
    if (el.name === 'bukti' && el.type === 'file') { const l = el.closest('.unggah'), f = el.files[0]; l.classList.toggle('ada', !!f); if (f) { $('b', l).textContent = 'Foto siap dikirim'; $('small', l).textContent = f.name; } return; }
    if (el.id === 'j-bukti') { try { S.draf.bukti = el.files[0] ? await UI.kecilkan(el.files[0]) : ''; gambar(); } catch (x) { el.value = ''; S.draf.bukti = ''; toast(x.message, 'gagal'); } return; }
    if (el.name === 'tokoId' && el.form && el.form.id === 'f-jual') { S.draf = Object.assign(J.drafBaru({ tokoId: el.value }), { nama: S.draf.nama, tanggal: S.draf.tanggal }); return gambar(); }
    if (el.name === 'tanggal' && el.form && el.form.id === 'f-jual') return gambar();
    if (el.type !== 'search') saring(el);
  });
  addEventListener('hashchange', rute);
  matchMedia('(max-width:767px)').addEventListener('change', e => { document.body.classList.toggle('mudah', e.matches); if (S.user && !UI.apung()) gambar(); });
  addEventListener('aj:data', e => {
    if (!S.user || !$('#isi')) return;
    if (S.susunan !== menu().map(x => x[0]).join() && !UI.apung()) kerangka();       // hak akses berubah: susun ulang menu
    const f = $('#f-atur'), ubah = f && f.contains(document.activeElement) && e.detail.aksi === 'sync';
    if (ubah) lencana(); else if (UI.apung()) { S.tertunda = 1; lencana(); } else gambar();
    if (UI.dialog.buka) UI.dialog.buka();
    e.detail.notif.filter(n => !n.dibacaOleh && (!H.pemilik() || n.tujuan === 'VERIFIKASI')).slice(0, 3).forEach(n => toast(n.pesan, { MASUK: 'ok', BELUM: 'gagal' }[n.jenis] || 'info', () => bukaNotif(n)));
  });
  addEventListener('aj:sesi', e => { const n = Antre.daftar().length; Sesi.simpan(null); AJ.kosongkan(); layarMasuk(e.detail + (n ? ` ${n} catatan yang belum terkirim tetap aman dan dikirim setelah Anda masuk lagi.` : '')); });
  addEventListener('aj:apung', () => { if (S.tertunda) { S.tertunda = 0; if (S.user) gambar(); } });
  addEventListener('aj:status', () => { if (S.user) status(); });
  addEventListener('aj:terkirim', e => toast(e.detail + ' catatan offline sudah terkirim.'));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.AJPasang = e; if (S.hal === 'akun' && S.user) gambar(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Mode offline tidak aktif: ' + e.message));

  if (Sesi.data && Sesi.data.token) mulai(); else layarMasuk();
})();
