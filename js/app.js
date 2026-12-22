/* Kerangka aplikasi, navigasi, dan semua tindakan pengguna. */
(function () {
  'use strict';
  const { F, ST } = AJ, { $, $$, esc, ikon, isian, badge, toast, sibuk, dialog, tutup, yakin, keAngka, namaToko } = UI, { api, kirimAman, Sesi, Gudang, Antre } = AJApi, S = window.S, H = window.Hal;
  const MENU = [
    ['dashboard', 'Dashboard', 'dashboard'], ['input', 'Input Penjualan', 'input'], ['data', 'Data Penjualan', 'data'], ['stok', 'Manajemen Stok', 'stok'], ['bayar', 'Pembayaran', 'bayar'], ['piutang', 'Piutang Pelanggan', 'piutang'],
    ['verifikasi', 'Verifikasi Transfer', 'verifikasi'], ['harian', 'Laporan Harian', 'harian'], ['bulanan', 'Laporan Bulanan', 'bulanan'], ['tahunan', 'Laporan Tahunan', 'tahunan'], ['atur', 'Pengaturan', 'atur']
  ];
  // Petugas toko: istilah sehari-hari, laporan digabung satu menu
  const MENU_TOKO = [
    ['beranda', 'Beranda', 'rumah'], ['input', 'Jual Barang', 'input'], ['verifikasi', 'Cek Transfer', 'verifikasi'], ['piutang', 'Utang Pelanggan', 'piutang'], ['stok', 'Stok Barang', 'stok'],
    ['data', 'Daftar Penjualan', 'data'], ['bayar', 'Uang Masuk', 'bayar'], ['harian', 'Laporan', 'laporan'], ['dashboard', 'Grafik', 'tahunan'], ['atur', 'Akun Saya', 'atur']
  ];
  const LAPORAN = ['harian', 'bulanan', 'tahunan'];
  const menu = () => H.sa() ? MENU : MENU_TOKO.filter(m => m[0] !== 'verifikasi' || H.pusat());
  const boleh = h => menu().some(m => m[0] === h) || LAPORAN.includes(h);

  /* ---------- masuk ---------- */
  function layarMasuk(pesan) {
    AJApi.berhenti(); S.user = null; document.title = 'Masuk | ANUGRAH JAYA'; tutup();
    $('#app').innerHTML = `<main class="masuk"><form id="f-masuk" class="kartu"><img src="img/logo.png" alt="ANUGRAH JAYA" width="230" height="145"><h1>Laporan Penjualan</h1><p class="redup">Masuk dengan akun toko Anda</p>${pesan ? `<p class="galat">${esc(pesan)}</p>` : ''}
      ${isian('Nama pengguna', 'username', { wajib: 1, fokus: 1, nilai: (() => { try { return localStorage.getItem('aj_nama') || ''; } catch (e) { return ''; } })(), contoh: 'Contoh: tokoa', auto: 'username', attr: 'autocapitalize="none" spellcheck="false"' })}${isian('Kata sandi', 'password', { tipe: 'password', wajib: 1, auto: 'current-password' })}<button class="btn utama lebar">Masuk</button></form></main>`;
  }
  function formSandi(wajib) {
    dialog(wajib ? 'Buat kata sandi baru' : 'Ganti kata sandi', `<form id="f-sandi">${wajib ? '<p>Kata sandi awal harus diganti sebelum memakai aplikasi.</p>' : ''}${isian(wajib ? 'Kata sandi awal' : 'Kata sandi lama', 'lama', { tipe: 'password', wajib: 1, fokus: 1, auto: 'current-password' })}${isian('Kata sandi baru', 'baru', { tipe: 'password', wajib: 1, auto: 'new-password', ket: 'Minimal 8 karakter, berisi huruf dan angka.' })}${isian('Ulangi kata sandi baru', 'ulang', { tipe: 'password', wajib: 1, auto: 'new-password' })}<footer>${wajib ? '<button type="button" class="btn" data-aksi="keluar">Keluar</button>' : ''}<button class="btn utama">Simpan</button></footer></form>`, { wajib });
  }
  async function mulai() {
    S.user = Sesi.data.user; S.draf = null; S.audit = null;
    if (S.user.wajibGanti) { layarMasuk(); S.user = Sesi.data.user; return formSandi(true); }
    // Buka dari simpanan perangkat dulu: cepat, dan tetap bisa tanpa internet
    const u = S.user, simpanan = await Gudang.ambil(AJApi.kunciData(u)), draf = await Gudang.ambil('draf:' + u.id); await Antre.muat();
    if (S.user !== u) return;
    if (draf && !draf.selesai && (draf.nama || draf.jrg) && !Antre.daftar().some(x => x.cid === draf.cid)) { S.draf = draf; S.pulih = 1; }
    if (simpanan && simpanan.rev) { AJ.cairkan(simpanan); await Antre.muat(); kerangka(); AJApi.mulai(); rute(); AJApi.cek(); return; }
    $('#app').innerHTML = `<div class="tunggu"><img src="img/logo.png" alt="ANUGRAH JAYA" width="200"><p>Memuat data…</p></div>`;
    AJ.kosongkan();
    try { await api('sync'); } catch (e) { if (e.kode === 'SESI') return; $('#app').innerHTML = `<div class="tunggu"><img src="img/logo.png" alt="ANUGRAH JAYA" width="200"><p class="galat">${esc(e.message)}</p><button class="btn utama" data-aksi="ulang">Coba lagi</button></div>`; return; }
    await Antre.muat(); kerangka(); AJApi.mulai(); rute(); AJApi.cek();
  }

  /* ---------- kerangka ---------- */
  function kerangka() {
    const m = menu(), bawah = (H.sa() ? ['dashboard', 'input', 'data', 'piutang'] : ['beranda', 'input', H.pusat() ? 'verifikasi' : 'stok', 'piutang']).map(k => m.find(x => x[0] === k));
    document.body.classList.toggle('mudah', !H.sa());
    $('#app').innerHTML = `<div class="rangka"><nav class="sisi" id="sisi" aria-label="Menu utama"><a class="merek" href="#/"><img src="img/logo.png" alt="ANUGRAH JAYA" width="150" height="95"></a><div class="menu">${m.map(x => `<a href="#/${x[0]}" data-m="${x[0]}">${ikon(x[2])}<span>${x[1]}</span>${x[0] === 'verifikasi' ? '<b class="hitung"></b>' : ''}</a>`).join('')}</div>
      <div class="saya"><div><b>${esc(S.user.nama)}</b><small>${H.sa() ? 'Super Admin' : esc(namaToko(S.user.tokoId))}</small></div><button class="btn polos" data-aksi="keluar" aria-label="Keluar" title="Keluar">${ikon('keluar')}</button></div></nav><div class="tabir" data-aksi="menu"></div>
      <div class="utama"><header class="atas"><button class="btn polos hp" data-aksi="menu" aria-label="Buka menu">${ikon('menu')}</button><img class="hp" src="img/logo.png" alt="ANUGRAH JAYA" width="60" height="38"><div class="kanan"><div id="pilih-toko"></div><button class="btn polos lonceng" data-aksi="lonceng" aria-label="Notifikasi">${ikon('lonceng')}<b id="n-notif"></b></button></div></header><div id="status" role="status"></div><main id="isi" tabindex="-1"></main></div>
      <nav class="bawah" aria-label="Menu cepat">${bawah.map(x => `<a href="#/${x[0]}" data-m="${x[0]}">${ikon(x[2])}<span>${{ verifikasi: 'Transfer', input: 'Jual' }[x[0]] || x[1].split(' ')[0]}</span>${x[0] === 'verifikasi' ? '<b class="hitung"></b>' : ''}</a>`).join('')}<button data-aksi="menu">${ikon('menu')}<span>Menu</span></button></nav></div><aside id="panel" aria-label="Notifikasi"></aside>`;
  }
  function rute() {
    if (!S.user) return;
    let h = location.hash.replace(/^#\/?/, ''); if (!boleh(h)) { h = H.sa() ? 'dashboard' : 'beranda'; history.replaceState(null, '', '#/' + h); }
    if (h === 'input' && S.draf && S.draf.selesai) S.draf = null;
    S.hal = h; if (LAPORAN.includes(h)) S.lap.jenis = h; if (h === 'atur' && S.atr === 'aktivitas') muatAudit();
    document.body.classList.remove('menu-buka'); $('#panel').className = ''; gambar(); $('#isi').scrollTop = 0; scrollTo(0, 0);
  }
  function gambar() {
    if (!S.user || !$('#isi')) return;
    const f = document.activeElement, id = f && f.id, kunci = f && f.name && f.form && f.form.id, pos = f && 'selectionStart' in f ? (() => { try { return [f.selectionStart, f.selectionEnd]; } catch (e) { return null; } })() : null;
    const gl = $$('#isi [data-gulir]').map(e => [e.dataset.gulir, e.scrollLeft]);
    $('#isi').innerHTML = LAPORAN.includes(S.hal) ? H.laporan() : H[S.hal]();
    gl.forEach(([k, x]) => { const e = $(`[data-gulir="${k}"]`); if (e) e.scrollLeft = x; });
    const b = id ? document.getElementById(id) : kunci ? $(`#${kunci} [name="${f.name}"]`) : null; if (b && !$('#lapis').innerHTML) { b.focus({ preventScroll: true }); if (pos && pos[0] !== null) try { b.setSelectionRange(...pos); } catch (e) { /* tipe tanggal */ } }
    const m = LAPORAN.includes(S.hal) ? (H.sa() ? (LAPORAN.includes(S.lap.jenis) ? S.lap.jenis : S.hal) : 'harian') : S.hal;
    $$('[data-m]').forEach(a => { a.classList.toggle('on', a.dataset.m === m); a.dataset.m === m ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $('#pilih-toko').innerHTML = H.sa() ? `<label class="toko">${ikon('toko')}<select id="s-toko" aria-label="Toko yang ditampilkan"><option value="">Semua toko</option>${H.daftarToko(true).map(t => `<option value="${t.id}" ${t.id === S.toko ? 'selected' : ''}>${esc(t.nama)}${t.aktif ? '' : ' (nonaktif)'}</option>`).join('')}</select></label>` : S.user.tokoId ? `<span class="toko">${ikon('toko')}${esc(namaToko(S.user.tokoId))}</span>` : '';
    if (S.hal === 'input') { simpanDraf(); if (S.pulih) { S.pulih = 0; toast('Penjualan yang tadi belum selesai dibuka kembali.', 'info'); } }
    lencana(); document.title = (menu().find(x => x[0] === m) || ['', ''])[1] + ' | ANUGRAH JAYA';
  }
  function lencana() {
    const n = AJ.semua('Notifikasi').filter(x => !x.dibacaOleh).length, e = $('#n-notif'); e.textContent = n > 99 ? '99+' : n || '';
    $$('.hitung').forEach(v => { v.textContent = AJ.semua('Pembayaran').filter(b => b.metode === 'TRANSFER' && b.status === ST.TUNGGU && !b.lokal).length || ''; }); status();
    if ($('#panel').className) panelNotif();
  }
  function status() {
    const e = $('#status'); if (!e) return;
    const a = Antre.daftar(), g = a.filter(x => x.gagal).length, p = AJApi.putus();
    e.className = g ? 'gagal' : p ? 'putus' : a.length ? 'kirim' : '';
    e.innerHTML = g || p || a.length ? `<span>${g ? `<b>${g} catatan ditolak server.</b> Perlu diperiksa.` : p ? `<b>Tanpa internet.</b> ${H.sa() ? 'Data terakhir tetap bisa dilihat dan dicatat.' : 'Jual Barang, Terima Pembayaran, dan Barang Masuk tetap bisa.'}` : 'Sedang mengirim catatan…'}</span>${a.length ? `<button class="btn kecil" data-aksi="antrean">${a.length} belum terkirim</button>` : ''}` : '';
  }
  let tundaDraf;
  function simpanDraf() { clearTimeout(tundaDraf); tundaDraf = setTimeout(() => { if (S.user) S.draf && !S.draf.selesai ? Gudang.simpan('draf:' + S.user.id, S.draf) : Gudang.hapus('draf:' + S.user.id); }, 200); }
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
      <div class="dl3"><dl>${br('Stok awal', F.kg(n.stokAwal))}${br('Isi × Jrg', F.num(n.isi) + ' × ' + F.num(n.jrg))}${br('Kg', F.kg(n.kg))}${br('Stok akhir', F.kg(n.stokAkhir))}</dl><dl>${br('Harga', F.rp(n.harga))}${br('Md', F.rp(n.md))}${br('Fee', F.rp(n.fee))}${br('TTL Fee', F.rp(n.ttlFee))}</dl><dl>${br('Harga jual', '<b>' + F.rp(n.hargaJual) + '</b>')}${br('Sisa sekarang', F.rp(n.sisa))}${br('Sisa nota lama', F.rp(n.lama))}${br('Total sisa', '<b>' + F.rp(n.totalSisa) + '</b>')}</dl></div>
      <h4>Pembayaran</h4>${n.bayar.length ? n.bayar.map(b => `<div class="satu"><div><b>${UI.METODE[b.metode]} ${F.rp(b.nominal)}</b><small>${F.tgl(b.tanggal)}, ${H.infoBayar(b)}</small></div>${badge(b.status)}<div class="tombol">${H.aksiBayar(b)}</div><ol class="riw">${riwayat(b)}</ol></div>`).join('') : '<p class="redup">Belum ada pembayaran.</p>'}
      ${n.catatan ? `<h4>Catatan</h4><p>${esc(n.catatan)}</p>` : ''}<p class="redup kecilt">Dibuat ${esc(n.dibuatOleh)}, ${F.waktu(n.dibuat)}${n.diubah ? '. Diubah ' + esc(n.diubahOleh) + ', ' + F.waktu(n.diubah) : ''}</p>
      ${lokal ? '<p class="catat">Belum terkirim ke server. Nota ini bisa diubah setelah terkirim.</p>' : ''}<div class="dua2">${H.btn('nota-cetak', 'Cetak nota', { id: n.id, i: 'cetak' })}${H.btn('nota-wa', 'Kirim WhatsApp', { id: n.id, i: 'wa' })}</div><footer>${lokal ? H.btn('antre-batal', 'Batalkan nota ini', { id: n.id.slice(2), k: 'polos merah' }) : H.btn('nota-hapus', 'Hapus', { id: n.id, k: 'polos merah' }) + H.btn('nota-ubah', 'Ubah', { id: n.id })}${n.sisa - n.tunggu > 0 ? H.btn('bayar-form', 'Catat pembayaran', { id: n.pelangganId, n: n.id, k: 'utama' }) : ''}</footer></div>`, { lebar: 1, buka: () => lihatNota(id) });
  }
  function ubahNota(id) {
    const n = AJ.hitung().notaId.get(id), p = AJ.semua('Pelanggan').filter(x => x.tokoId === n.tokoId).sort((a, b) => a.nama < b.nama ? -1 : 1);
    dialog('Ubah ' + n.kode, `<form id="f-ubah" data-id="${id}" data-rev="${n.rev}"><div class="isian2">${isian('Tanggal', 'tanggal', { tipe: 'date', nilai: n.tanggal, wajib: 1 })}${isian('Pelanggan', 'pelangganId', { pilih: p.map(x => [x.id, x.nama]), nilai: n.pelangganId })}${isian('Isi (Kg per jrg)', 'isi', { angka: 'num', nilai: UI.isiNum(n.isi), wajib: 1, fokus: 1 })}${isian('Jrg (jumlah)', 'jrg', { angka: 'num', nilai: UI.isiNum(n.jrg), wajib: 1 })}${isian('Harga per Kg', 'harga', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(n.harga), wajib: 1 })}${isian('Md (modal)', 'md', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(n.md) })}</div>${isian('Catatan', 'catatan', { nilai: n.catatan, maks: 300 })}<p class="hasil" id="u-hasil"></p><footer><button type="button" class="btn" data-aksi="nota" data-id="${id}">Batal</button><button class="btn utama">Simpan perubahan</button></footer></form>`);
    const f = $('#f-ubah'), up = () => { const h = AJ.hitungNota({ isi: keAngka(f.isi.value), jrg: keAngka(f.jrg.value), harga: keAngka(f.harga.value), md: keAngka(f.md.value), modeFee: n.modeFee }); $('#u-hasil').innerHTML = `Kg <b>${F.kg(h.kg)}</b>, Harga jual <b>${F.rp(h.hargaJual)}</b>, TTL Fee <b>${F.rp(h.ttlFee)}</b>`; };
    f.addEventListener('input', up); up();
  }
  function formBayar(pelId, notaId, metode) {
    const tk = H.tokoAktif(), C = AJ.hitung(), pel = [...C.pel.values()].filter(c => c.jalan > 0 && (!tk || c.p.tokoId === tk)).sort((a, b) => a.p.nama < b.p.nama ? -1 : 1);
    if (!pel.length) return toast('Tidak ada tagihan yang perlu dibayar.', 'info');
    const pid = pelId || pel[0].p.id, c = C.pel.get(pid), gagal = AJ.GAGAL, muat = (tag, b) => tag - b.filter(x => !gagal.has(x.status)).reduce((s, x) => s + x.nominal, 0);
    const tag = []; const sl = muat(c.p.saldoAwal, c.bayarLama); if (sl > 0) tag.push(['', 'Nota lama awal, sisa ' + F.rp(sl), sl]);
    C.nota.forEach(n => { if (n.pelangganId === pid) { const s = muat(n.hargaJual, n.bayar); if (s > 0) tag.push([n.id, `${n.kode}, ${F.tgl(n.tanggal)}, sisa ${F.rp(s)}`, s]); } });
    const plh = notaId !== undefined && notaId !== null && tag.some(t => t[0] === notaId) ? notaId : (tag[0] || [''])[0];
    dialog('Catat pembayaran', `<form id="f-bayar" data-cid="${H.cid()}">${isian('Pelanggan', 'pelangganId', { pilih: (pel.some(x => x.p.id === pid) ? pel : [c, ...pel]).map(x => [x.p.id, x.p.nama + (tk ? '' : ' (' + namaToko(x.p.tokoId) + ')')]), nilai: pid, id: 'b-pel' })}${tag.length ? isian('Untuk nota', 'transaksiId', { pilih: tag, nilai: plh }) : '<p class="catat">Seluruh sisa tagihan pelanggan ini sudah tercatat pembayarannya dan sedang menunggu konfirmasi.</p>'}
      <div class="isian2">${isian('Tanggal bayar', 'tanggal', { tipe: 'date', nilai: AJ.kini(), wajib: 1 })}</div><fieldset class="pilih3"><legend>Dibayar pakai apa?</legend>${[['CASH', 'Tunai', 'bayar'], ['TRANSFER', 'Transfer', 'transfer'], ['GIRO', 'Cek/Giro', 'laporan']].map((x, i) => `<label><input type="radio" name="metode" value="${x[0]}" ${i ? '' : 'checked'}>${ikon(x[2])}<span>${x[1]}</span></label>`).join('')}</fieldset>${isian('Jumlah uang', 'nominal', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang((tag.find(t => t[0] === plh) || [0, 0, 0])[2]), wajib: 1, fokus: 1 })}
      <div data-mt="TRANSFER GIRO" hidden>${isian('Nomor referensi', 'referensi', { maks: 60 })}</div><div data-mt="GIRO" hidden class="isian2">${isian('Bank', 'bank', { maks: 60 })}${isian('Jatuh tempo', 'jatuhTempo', { tipe: 'date', bebas: 1 })}</div><div data-mt="TRANSFER" hidden>${UI.unggah(0, 'name="bukti"')}</div>
      <footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama" ${tag.length ? '' : 'disabled'}>Simpan pembayaran</button></footer></form>`);
    const f = $('#f-bayar');
    f.pelangganId.onchange = () => formBayar(f.pelangganId.value);
    if (f.transaksiId) f.transaksiId.onchange = () => { f.nominal.value = UI.isiUang(tag.find(t => t[0] === f.transaksiId.value)[2]); };
    $$('[name=metode]', f).forEach(r => { r.onchange = () => { $$('[data-mt]', f).forEach(e => { e.hidden = !e.dataset.mt.split(' ').includes(f.metode.value); }); $('[name=referensi]', f).closest('label').firstElementChild.textContent = f.metode.value === 'GIRO' ? 'Nomor cek/giro' : 'Nomor referensi'; }; });
  }
  const kirim = (aksi, d, ok) => api(aksi, d).then(r => { if (ok) toast(ok); return r; });
  const kirimLuring = (aksi, d, ok) => { d.tokoId = d.tokoId || S.user.tokoId; return kirimAman(aksi, d).then(r => { toast(r.antre ? 'Tersimpan di perangkat. Dikirim saat internet kembali.' : ok); return r; }); };
  async function muatAudit() { S.audit = null; try { S.audit = (await api('audit.daftar')).audit; } catch (e) { S.audit = []; toast(e.message, 'gagal'); } if (S.hal === 'atur') gambar(); }
  const tampilSandi = (u, s) => dialog('Kata sandi sementara', `<p>Berikan ke pengguna <b>${esc(u)}</b>. Hanya tampil sekali dan wajib diganti saat login pertama.</p><p class="kode">${esc(s)}</p><footer><button class="btn" data-aksi="salin" data-n="${esc(s)}">Salin</button><button class="btn utama" data-aksi="tutup">Selesai</button></footer>`);
  const pilihToko = () => H.sa() ? isian('Toko', 'tokoId', { pilih: H.daftarToko().map(t => [t.id, t.nama]), nilai: S.toko, wajib: 1 }) : '';
  const keFilter = () => ({ dash: S.dash, data: S.data, lap: S.lap, byr: S.byr, piu: S.piu, ver: S.ver, stk: S.stk });
  const filterHal = () => ({ data: S.data, bayar: S.byr, piutang: S.piu, verifikasi: S.ver, stok: S.stk }[S.hal]);

  /* ---------- tindakan tombol ---------- */
  const A = {
    menu() { document.body.classList.toggle('menu-buka'); }, tutup, ulang: mulai,
    'tutup-tirai'(el, e) { if (e.target === el && !$('#lapis form')) tutup(); },
    intip(el) { const i = $('input', el.parentElement), lihat = i.type === 'password'; i.type = lihat ? 'text' : 'password'; el.innerHTML = ikon(lihat ? 'matatutup' : 'mata'); el.setAttribute('aria-pressed', lihat); el.setAttribute('aria-label', lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); i.focus(); },
    kalender(el) { UI.kalender(el); },
    cepat(el) { const d = S.draf, k = el.dataset.k; d[k] = +el.dataset.n; $(`#f-jual [name=${k}]`).value = UI.isiNum(d[k]); $$('.cepat button').forEach(b => b.setAttribute('aria-pressed', b === el)); segar(); },
    buka(el) { location.hash = '#/' + el.dataset.n; },
    async keluar() {
      const n = Antre.daftar().length; if (n) return daftarAntre('Belum bisa keluar. ' + n + ' catatan ini harus terkirim dulu supaya tidak hilang.');
      if (AJApi.putus() && !S.user.wajibGanti && !await yakin('Keluar saat tanpa internet?', 'Untuk masuk lagi dibutuhkan internet.', 'Tetap keluar')) return;
      const u = S.user; Sesi.simpan(null); await Gudang.hapus(AJApi.kunciData(u)); await Gudang.hapus('draf:' + u.id); AJ.kosongkan(); S.toko = ''; S.draf = null; layarMasuk();
    },
    antrean() { daftarAntre(); },
    'antre-ulang'(el) { sibuk(el, async () => { await Antre.ulang(); if ($('#antrean')) Antre.daftar().length ? daftarAntre() : tutup(); }); },
    async 'antre-batal'(el) { const x = Antre.daftar().find(y => y.cid === el.dataset.id); if (x && await yakin('Batalkan catatan ini?', sebutAntre(x) + ' akan dihapus dari perangkat dan tidak dikirim.', 'Ya, hapus')) { await Antre.batal(x.cid); toast('Catatan dibatalkan.'); } },
    terima(el) { S.draf.terima = +el.dataset.n; $('#f-jual [name=terima]').value = UI.isiUang(S.draf.terima); $$('.kembali .cepat button').forEach(b => b.setAttribute('aria-pressed', b === el)); segar(); },
    'nota-cetak'(el) { const n = notaAda(el.dataset.id); if (n) Ekspor.cetakNota(n); },
    'nota-wa'(el) { const n = notaAda(el.dataset.id); if (n) Ekspor.waNota(n); },
    async pasang() { const p = window.AJPasang; if (p) { p.prompt(); await p.userChoice; window.AJPasang = null; gambar(); } },
    sandi() { formSandi(false); },
    hal(el) { filterHal().n = +el.dataset.n; gambar(); },
    'dash-mode'(el) { S.dash.mode = el.dataset.n; gambar(); },
    'lap-jenis'(el) { S.lap.jenis = el.dataset.n; if (LAPORAN.includes(el.dataset.n)) { S.hal = el.dataset.n; history.replaceState(null, '', '#/' + S.hal); } gambar(); },
    'ver-tab'(el) { S.ver.status = el.dataset.n; S.ver.n = 1; gambar(); },
    'atr-tab'(el) { S.atr = el.dataset.n; if (S.atr === 'aktivitas') muatAudit(); gambar(); },
    geser(el) { const f = S.hal === 'dashboard' ? S.dash : S.lap; f.tgl = H.geserPeriode(f.mode || f.jenis, f.tgl, +el.dataset.n); gambar(); },
    lonceng() { const p = $('#panel'); p.className = p.className ? '' : 'buka'; if (p.className) panelNotif(); },
    'baca-semua'(el) { sibuk(el, () => api('notif.baca', {})); },
    notif(el) { const n = AJ.ambil('Notifikasi', el.dataset.id); if (!n.dibacaOleh) api('notif.baca', { id: n.id }).catch(e => toast(e.message, 'gagal')); $('#panel').className = ''; bukaNotif(n); },
    nota(el) { lihatNota(el.dataset.id); }, 'nota-ubah'(el) { ubahNota(el.dataset.id); },
    async 'nota-hapus'(el) { const n = AJ.hitung().notaId.get(el.dataset.id); if (await yakin('Hapus ' + n.kode + '?', `Penjualan ${n.nama} sebesar ${F.rp(n.hargaJual)}${n.bayar.length ? ' beserta ' + n.bayar.length + ' pembayarannya' : ''} akan dihapus. Stok ${F.kg(n.kg)} Kg dikembalikan.`, 'Hapus transaksi')) sibuk(null, () => kirim('trx.hapus', { id: n.id }, n.kode + ' dihapus.')); },
    langkah(el) { S.draf.langkah = +el.dataset.n; gambar(); scrollTo(0, 0); },
    pembeli(el) { S.draf.nama = AJ.ambil('Pelanggan', el.dataset.id).nama; S.draf.langkah = 2; gambar(); scrollTo(0, 0); },
    'ganti-tgl'() { S.draf.bukaTgl = 1; gambar(); UI.kalender($('#j-tgl-b')); },
    tambah(el) { const d = S.draf; d.jrg = Math.max(0, AJ.bulat(d.jrg + +el.dataset.n)); $('#f-jual [name=jrg]').value = UI.isiNum(d.jrg); segar(); },
    cara(el) { const d = S.draf, hj = H.hitungDraf().hargaJual; d.cara = el.dataset.n; d.cash = d.cara === 'lunas' ? hj : 0; d.trf = d.cara === 'transfer' ? hj : 0; d.giro = d.cara === 'giro' ? hj : 0; if (d.cara === 'lunas' || d.cara === 'utang') d.langkah = 4; gambar(); scrollTo(0, 0); },
    'jual-lagi'() { S.draf = H.drafBaru(S.draf); gambar(); scrollTo(0, 0); const e = $('#j-nama'); if (e) e.focus(); },
    'bayar-form'(el) { formBayar(el.dataset.id, el.dataset.n); },
    async 'bayar-hapus'(el) { const b = AJ.ambil('Pembayaran', el.dataset.id); if (await yakin('Hapus pembayaran?', `${UI.METODE[b.metode]} ${F.rp(b.nominal)} dari ${b.pelanggan} akan dihapus dan piutang dihitung ulang.`, 'Hapus pembayaran')) sibuk(null, () => kirim('bayar.hapus', { id: b.id }, 'Pembayaran dihapus.')); },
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
    'pel-form'(el) { if (String(el.dataset.id).startsWith('L:')) return toast('Pelanggan ini bisa diubah setelah terkirim ke server.', 'info'); const p = AJ.ambil('Pelanggan', el.dataset.id); dialog(p ? 'Ubah pelanggan' : 'Tambah pelanggan', `<form id="f-pel" data-id="${p ? p.id : ''}">${p ? '' : pilihToko()}${isian('Nama', 'nama', { nilai: p && p.nama, wajib: 1, fokus: 1, maks: 80 })}${isian('Telepon', 'telepon', { nilai: p && p.telepon, maks: 30, tipe: 'tel' })}${isian('Alamat', 'alamat', { nilai: p && p.alamat, maks: 200 })}${isian('Sisa nota lama awal', 'saldoAwal', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(p && p.saldoAwal), contoh: '0', ket: 'Utang dari pembukuan lama, sebelum memakai aplikasi ini.' })}<footer>${p ? `<button type="button" class="btn polos merah" data-aksi="pel-hapus" data-id="${p.id}">Hapus</button>` : ''}<button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan</button></footer></form>`); },
    async 'pel-hapus'(el) { const p = AJ.ambil('Pelanggan', el.dataset.id); if (await yakin('Hapus ' + p.nama + '?', 'Pelanggan yang masih punya transaksi tidak dapat dihapus.', 'Hapus pelanggan')) sibuk(null, () => kirim('pelanggan.hapus', { id: p.id }, 'Pelanggan dihapus.')); },
    'pel-lihat'(el) { const p = AJ.ambil('Pelanggan', el.dataset.id); Object.assign(S.lap, { jenis: 'pelanggan', pel: p.id, dari: AJ.kini().slice(0, 4) + '-01-01', sampai: AJ.kini() }); S.hal = 'harian'; history.pushState(null, '', '#/harian'); gambar(); scrollTo(0, 0); },
    'stok-form'(el) { const jn = el.dataset.n || 'MASUK'; dialog({ MASUK: 'Barang masuk', AWAL: 'Stok awal' }[jn] || 'Perbaiki stok', `<form id="f-stok" data-cid="${H.cid()}">${pilihToko()}<div class="isian2">${isian('Tanggal', 'tanggal', { tipe: 'date', nilai: AJ.kini(), wajib: 1 })}${isian('Jenis', 'jenis', { pilih: [['MASUK', 'Barang masuk'], ['AWAL', 'Stok awal'], ['KOREKSI-', 'Koreksi: kurangi stok'], ['KOREKSI+', 'Koreksi: tambah stok']], nilai: jn })}</div>${isian('Jumlah (Kg)', 'kg', { angka: 'num', wajib: 1, fokus: 1, contoh: '0' })}${isian('Keterangan', 'keterangan', { maks: 200, contoh: 'Wajib diisi untuk koreksi', ket: '' })}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan stok</button></footer></form>`); },
    async 'stok-hapus'(el) { const s = AJ.ambil('Stok', el.dataset.id); if (await yakin('Hapus catatan stok?', `${F.kg(s.kg)} Kg tanggal ${F.tgl(s.tanggal)} akan dihapus dan stok dihitung ulang.`, 'Hapus')) sibuk(null, () => kirim('stok.hapus', { id: s.id }, 'Catatan stok dihapus.')); },
    'toko-form'(el) { const t = AJ.ambil('Toko', el.dataset.id); dialog(t ? 'Ubah toko' : 'Tambah toko', `<form id="f-toko" data-id="${t ? t.id : ''}"><div class="isian2">${isian('Kode', 'kode', { nilai: t && t.kode, wajib: 1, maks: 5, fokus: 1 })}${isian('Nama toko', 'nama', { nilai: t && t.nama, wajib: 1, maks: 60 })}</div>${isian('Alamat', 'alamat', { nilai: t && t.alamat, maks: 200 })}<div class="isian2">${isian('Telepon', 'telepon', { nilai: t && t.telepon, maks: 30, tipe: 'tel' })}${isian('Batas stok minimum (Kg)', 'stokMin', { angka: 'num', nilai: t ? UI.isiNum(t.stokMin) : '100' })}</div>${t && t.pusat ? '<p class="catat">Toko pusat penerimaan transfer, selalu aktif.</p>' : `<label class="cek"><input type="checkbox" name="aktif" ${!t || t.aktif ? 'checked' : ''}><span>Toko aktif. Bila dimatikan, operatornya tidak bisa masuk.</span></label>`}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan toko</button></footer></form>`); },
    'user-form'(el) { const u = AJ.ambil('Pengguna', el.dataset.id); dialog(u ? 'Ubah pengguna' : 'Tambah pengguna', `<form id="f-user" data-id="${u ? u.id : ''}">${isian('Nama lengkap', 'nama', { nilai: u && u.nama, wajib: 1, fokus: 1, maks: 60 })}${isian('Nama pengguna untuk login', 'username', { nilai: u && u.username, wajib: 1, maks: 40, attr: 'autocapitalize="none"' })}${isian('Role', 'role', { pilih: Object.entries(H.ROLE).reverse(), nilai: u ? u.role : 'operator' })}<div id="u-toko">${isian('Toko', 'tokoId', { pilih: H.daftarToko(true).map(t => [t.id, t.nama]), nilai: u && u.tokoId })}</div><label class="cek"><input type="checkbox" name="aktif" ${!u || u.aktif ? 'checked' : ''}><span>Akun aktif</span></label><footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan pengguna</button></footer></form>`); const f = $('#f-user'), up = () => { $('#u-toko').hidden = f.role.value !== 'operator'; }; f.role.onchange = up; up(); },
    async 'user-reset'(el) { const u = AJ.ambil('Pengguna', el.dataset.id); if (await yakin('Reset sandi ' + u.username + '?', 'Pengguna ini akan keluar dari semua perangkat dan mendapat sandi sementara.', 'Reset sandi', { kelas: 'utama' })) sibuk(null, async () => tampilSandi(u.username, (await api('user.reset', { id: u.id })).sandi)); },
    salin(el) { navigator.clipboard.writeText(el.dataset.n).then(() => toast('Tersalin.'), () => toast('Tidak bisa menyalin otomatis. Salin manual.', 'gagal')); },
    excel(el) { sibuk(el, () => Ekspor.excel(H.isiLaporan())); }, pdf(el) { sibuk(el, () => Ekspor.pdf(H.isiLaporan())); }, cetak(el) { sibuk(el, () => Ekspor.cetak(H.isiLaporan())); }
  };
  const sebutAntre = x => { const d = x.data, t = x.aksi === 'bayar.tambah' && (AJ.ambil('Transaksi', d.transaksiId) || {}); return x.aksi === 'trx.simpan' ? `Jual ke ${d.pelangganNama}, ${F.num(AJ.bulat(d.isi * d.jrg))} Kg, ${F.rp(AJ.hitungNota(d).hargaJual)}` : x.aksi === 'stok.simpan' ? `Stok ${d.kg > 0 ? 'masuk' : 'dikurangi'} ${F.num(Math.abs(d.kg))} Kg` : `Terima ${UI.METODE[d.metode]} ${F.rp(d.nominal)} dari ${(AJ.ambil('Pelanggan', t.pelangganId || d.pelangganId) || {}).nama || 'pelanggan'}`; };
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
    async 'f-jual'() {
      const d = S.draf, h = H.hitungDraf(), bayar = [], salah = H.langkahOk(d.langkah, h);
      if (salah) { tandai(S.salahDi, salah); return; }
      if (d.langkah < 4) { if (d.langkah === 2 && d.cara && d.cara !== 'campur') { const hj = h.hargaJual; if (d.cash + d.trf + d.giro !== hj && d.hjLama !== hj) { d.cash = d.cara === 'lunas' ? hj : 0; d.trf = d.cara === 'transfer' ? hj : 0; d.giro = d.cara === 'giro' ? hj : 0; } } d.hjLama = h.hargaJual; d.langkah++; gambar(); scrollTo(0, 0); return; }
      if (!d.tokoId) throw new Error('Pilih toko terlebih dahulu.');
      if (h.bayar > h.hargaJual) throw new Error('Total pembayaran melebihi harga jual.');
      if (d.cash) bayar.push({ metode: 'CASH', nominal: d.cash });
      if (d.trf) bayar.push({ metode: 'TRANSFER', nominal: d.trf, referensi: d.trfRef, bukti: d.bukti });
      if (d.giro) { if (!d.giroNo.trim()) throw new Error('Nomor cek/giro wajib diisi.'); bayar.push({ metode: 'GIRO', nominal: d.giro, referensi: d.giroNo, bank: d.giroBank, jatuhTempo: d.giroTempo }); }
      const pemilik = S.user.id, r = await kirimAman('trx.simpan', { cid: d.cid, tokoId: d.tokoId, tanggal: d.tanggal, pelangganId: h.p && !h.p.lokal ? h.p.id : '', pelangganNama: d.nama, isi: d.isi, jrg: d.jrg, harga: d.harga, md: d.md, catatan: d.catatan, bayar });
      d.selesai = { id: r.id, kode: r.kode, h, antre: r.antre }; clearTimeout(tundaDraf); Gudang.hapus('draf:' + pemilik); if (S.hal === 'input') { gambar(); scrollTo(0, 0); } else toast(r.kode + ' tersimpan.');
    },
    async 'f-ubah'(f) { await kirim('trx.simpan', { id: f.dataset.id, rev: +f.dataset.rev, tanggal: f.tanggal.value, pelangganId: f.pelangganId.value, isi: keAngka(f.isi.value), jrg: keAngka(f.jrg.value), harga: keAngka(f.harga.value), md: keAngka(f.md.value), catatan: f.catatan.value }, 'Perubahan disimpan.'); lihatNota(f.dataset.id); },
    async 'f-bayar'(f) { await kirimLuring('bayar.tambah', { cid: f.dataset.cid, transaksiId: f.transaksiId.value, pelangganId: f.pelangganId.value, tanggal: f.tanggal.value, metode: f.metode.value, nominal: keAngka(f.nominal.value), referensi: f.referensi.value, bank: f.bank.value, jatuhTempo: f.jatuhTempo.value, bukti: f.metode.value === 'TRANSFER' ? await ambilBukti(f) : '' }, 'Pembayaran dicatat.'); tutup(); },
    async 'f-bukti'(f) { await kirim('bayar.bukti', { id: f.dataset.id, referensi: f.referensi.value, bukti: await ambilBukti(f) }, 'Bukti disimpan.'); tutup(); },
    async 'f-pel'(f) { await kirim('pelanggan.simpan', { id: f.dataset.id, tokoId: f.tokoId && f.tokoId.value, nama: f.nama.value, telepon: f.telepon.value, alamat: f.alamat.value, saldoAwal: keAngka(f.saldoAwal.value) }, 'Pelanggan disimpan.'); tutup(); },
    async 'f-stok'(f) { const j = f.jenis.value; await kirimLuring('stok.simpan', { cid: f.dataset.cid, tokoId: f.tokoId && f.tokoId.value, tanggal: f.tanggal.value, jenis: j.replace(/[-+]$/, ''), kg: keAngka(f.kg.value) * (j === 'KOREKSI-' ? -1 : 1), keterangan: f.keterangan.value }, 'Stok dicatat.'); tutup(); },
    async 'f-toko'(f) { await kirim('toko.simpan', { id: f.dataset.id, kode: f.kode.value, nama: f.nama.value, alamat: f.alamat.value, telepon: f.telepon.value, stokMin: keAngka(f.stokMin.value), aktif: !f.aktif || f.aktif.checked ? 1 : 0 }, 'Toko disimpan.'); tutup(); },
    async 'f-user'(f) { const n = f.username.value, r = await api('user.simpan', { id: f.dataset.id, nama: f.nama.value, username: n, role: f.role.value, tokoId: f.tokoId.value, aktif: f.aktif.checked ? 1 : 0 }); if (r.sandi) tampilSandi(n, r.sandi); else { tutup(); toast('Pengguna disimpan.'); } },
    async 'f-atur'(f) { const r = await api('atur.simpan', { perusahaan: f.perusahaan.value, rekening: f.rekening.value, modeFee: f.modeFee.value, stokMinus: f.stokMinus.checked ? '1' : '0', terapkan: f.terapkan.checked }); toast('Pengaturan disimpan.' + (r.dihitungUlang ? ' ' + r.dihitungUlang + ' transaksi dihitung ulang.' : '')); }
  };

  /* ---------- peristiwa ---------- */
  /** Kesalahan ditampilkan tepat di bawah kolomnya, lalu kursor diarahkan ke sana. */
  function tandai(nama, pesan) {
    const i = $(`#f-jual [name=${nama}]`), l = i && i.closest('.isian'); if (!l) return toast(pesan, 'gagal');
    $$('.keliru .galatkecil').forEach(x => x.remove()); $$('.keliru').forEach(x => x.classList.remove('keliru'));
    const w = l.closest('.jumlah') || l; w.classList.add('keliru'); w.insertAdjacentHTML('beforeend', `<em class="galatkecil" role="alert">${esc(pesan)}</em>`); i.focus();
  }
  function segar() { $$('.keliru').forEach(x => { x.classList.remove('keliru'); const g = $('.galatkecil', x); if (g) g.remove(); }); simpanDraf(); const e = $('#ringkas'); if (e) e.innerHTML = H.ringkasBarang(); const s = $('#saran'); if (s) s.innerHTML = H.saran(); const n = $('#samping'); if (n) n.innerHTML = H.notaSamping(); const k = $('#kembalian'); if (k) k.innerHTML = H.kembalian(); $$('[data-buka]').forEach(x => { x.hidden = !S.draf[x.dataset.buka]; }); }
  document.addEventListener('click', e => { const el = e.target.closest('[data-aksi]'); if (el && !el.disabled && A[el.dataset.aksi]) A[el.dataset.aksi](el, e); });
  // Menekan menu halaman yang sedang terbuka = mulai lagi dari awal halaman itu
  document.addEventListener('click', e => { const m = e.target.closest('a[data-m]'); if (m && location.hash === m.getAttribute('href')) rute(); });
  document.addEventListener('submit', e => { if (!K[e.target.id]) return; e.preventDefault(); sibuk(e.submitter || $('button:not([type=button])', e.target), () => K[e.target.id](e.target)); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('#lapis .btn.polos[data-aksi=tutup]')) tutup(); else if ($('#panel') && $('#panel').className) $('#panel').className = ''; }
    if (e.key === 'Enter' && e.target.matches('tr[data-aksi]')) lihatNota(e.target.dataset.id);
    if (e.key === 'Tab' && $('#lapis .dialog')) { const a = $$('#lapis button, #lapis input, #lapis select, #lapis textarea').filter(x => !x.disabled && x.offsetParent); const i = a.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); a[a.length - 1].focus(); } else if (!e.shiftKey && i === a.length - 1) { e.preventDefault(); a[0].focus(); } }
  });
  let tunda;
  function saring(el) { const w = el.closest('[data-saring]'); if (!w || !el.dataset.k) return; const f = keFilter()[w.dataset.saring]; if (el.type === 'date' && !el.value) return; f[el.dataset.k] = el.value; f.n = 1; if (f.dari && f.sampai && f.dari > f.sampai) f[el.dataset.k === 'dari' ? 'sampai' : 'dari'] = el.value; gambar(); }
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.type === 'search') { clearTimeout(tunda); tunda = setTimeout(() => el.isConnected && saring(el), 220); }
    if (el.form && el.form.id === 'f-jual' && el.name) { S.draf[el.name] = el.dataset.angka ? keAngka(el.value) : el.value; segar(); }
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.id === 's-toko') { S.toko = el.value; Object.values(keFilter()).forEach(f => { if (f.n) f.n = 1; }); return gambar(); }
    if (el.name === 'bukti' && el.type === 'file') { const l = el.closest('.unggah'), f = el.files[0]; l.classList.toggle('ada', !!f); if (f) { $('b', l).textContent = 'Foto siap dikirim'; $('small', l).textContent = f.name; } return; }
    if (el.id === 'j-bukti') { try { S.draf.bukti = el.files[0] ? await UI.kecilkan(el.files[0]) : ''; gambar(); } catch (x) { el.value = ''; S.draf.bukti = ''; toast(x.message, 'gagal'); } return; }
    if (el.name === 'tokoId' && el.form && el.form.id === 'f-jual') { S.draf = Object.assign(H.drafBaru({ tokoId: el.value }), { nama: S.draf.nama, tanggal: S.draf.tanggal }); return gambar(); }
    if (el.name === 'tanggal' && el.form && el.form.id === 'f-jual') return gambar();
    if (el.type !== 'search') saring(el);
  });
  addEventListener('hashchange', rute);
  addEventListener('aj:data', e => {
    if (!S.user || !$('#isi')) return;
    const f = $('#f-atur'), ubah = f && f.contains(document.activeElement) && e.detail.aksi === 'sync';
    if (ubah) lencana(); else if (UI.apung()) { S.tertunda = 1; lencana(); } else gambar();
    if (UI.dialog.buka) UI.dialog.buka();
    e.detail.notif.filter(n => !n.dibacaOleh && (S.user.role !== 'superadmin' || n.tujuan === 'VERIFIKASI')).slice(0, 3).forEach(n => toast(n.pesan, { MASUK: 'ok', BELUM: 'gagal' }[n.jenis] || 'info', () => bukaNotif(n)));
  });
  addEventListener('aj:sesi', e => { const n = Antre.daftar().length; Sesi.simpan(null); AJ.kosongkan(); layarMasuk(e.detail + (n ? ` ${n} catatan yang belum terkirim tetap aman dan dikirim setelah Anda masuk lagi.` : '')); });
  addEventListener('aj:apung', () => { if (S.tertunda) { S.tertunda = 0; if (S.user) gambar(); } });
  addEventListener('aj:status', () => { if (S.user) status(); });
  addEventListener('aj:terkirim', e => toast(e.detail + ' catatan offline sudah terkirim.'));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.AJPasang = e; if (S.hal === 'atur' && S.user) gambar(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Mode offline tidak aktif: ' + e.message));

  if (Sesi.data && Sesi.data.token) mulai(); else layarMasuk();
})();
