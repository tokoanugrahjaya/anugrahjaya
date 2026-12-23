/* Dasar aplikasi: keadaan layar, hak akses, cakupan cabang, periode, dan potongan tampilan yang dipakai berulang. */
(function () {
  'use strict';
  const { F } = AJ, { esc, ikon } = UI;
  /** mode 'toko' = bekerja di toko sendiri. mode 'pusat' = Administrator Pusat melihat semua cabang (cab = penyaring cabang). */
  const S = window.S = { user: null, hal: '', arg: '', mode: 'toko', cab: '', per: { m: 'bulan', t: '' }, ring: 'hari', lap: { m: 'bulan', t: '', a: '', b: '', cab: null, tampil: '', urut: '', turun: 1, per: 25, buka: 0 }, stok: { m: 'hari', t: '', v: 'riwayat', b: '' }, cari: '', n: 1, ver: 'tunggu', byr: { metode: '', status: '' }, pel: '' };
  const ROLE = { superadmin: 'Administrator Pusat', operator: 'Admin Cabang', kasir: 'Kasir' };
  const sa = () => S.user.role === 'superadmin', kasir = () => S.user.role === 'kasir', admin = () => !kasir();
  const pusatId = () => (AJ.semua('Toko').find(t => t.pusat) || {}).id || (sa() ? S.user.tokoId : '') || '';   // akun cabang tidak menerima data toko lain, jadi hasilnya kosong
  const unit = () => sa() ? pusatId() : S.user.tokoId || pusatId();
  /** Catatan hanya diubah oleh tokonya sendiri. Catatan cabang dari Pusat hanya bisa dilihat. */
  const sendiri = tk => tk === unit(), catat = () => S.mode === 'toko';
  const pusat = () => S.mode === 'pusat' && sa(), cakup = () => pusat() ? S.cab : unit();
  const cekTransfer = () => sa() || (S.user.role === 'operator' && !!(AJ.ambil('Toko', S.user.tokoId) || {}).pusat);
  const lihatFee = () => sa() || AJ.atur('feeKaryawan') !== '0';
  const cabang = semua => AJ.semua('Toko').filter(t => semua || t.aktif).sort((a, b) => b.pusat - a.pusat || (a.kode < b.kode ? -1 : 1));
  const cid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

  /* ---------- periode ---------- */
  function rentang(p) {
    const t = p.t || AJ.kini(), y = t.slice(0, 4);
    if (p.m === 'hari') return { dari: t, sampai: t, nama: (t === AJ.kini() ? 'Hari ini, ' : F.hari(t) + ', ') + F.tglPdk(t), berkas: F.tglPjg(t) };
    if (p.m === 'rentang') { const a = p.a || t.slice(0, 8) + '01', b = p.b || AJ.kini(), n = F.tglPdk(a) + ' sampai ' + F.tglPdk(b); return { dari: a, sampai: b, nama: n, berkas: n }; }
    if (p.m === 'minggu') { const a = AJ.geser(t, -((new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7)), b = AJ.geser(a, 6), n = F.tglPdk(a).replace(/ \d{4}$/, '') + ' sampai ' + F.tglPdk(b); return { dari: a, sampai: b, nama: n, berkas: n }; }
    if (p.m === 'bulan') { const n = F.BULAN[+t.slice(5, 7) - 1] + ' ' + y; return { dari: t.slice(0, 8) + '01', sampai: AJ.akhirBulan(t.slice(0, 7)), nama: n, berkas: n }; }
    return { dari: y + '-01-01', sampai: y + '-12-31', nama: 'Tahun ' + y, berkas: 'Tahun ' + y };
  }
  function geserPeriode(p, n) {
    const t = p.t || AJ.kini(), k = AJ.kini(); let b;
    if (p.m === 'hari') b = AJ.geser(t, n); else if (p.m === 'minggu') b = AJ.geser(t, 7 * n);
    else { const d = new Date(Date.UTC(+t.slice(0, 4) + (p.m === 'tahun' ? n : 0), +t.slice(5, 7) - 1 + (p.m === 'bulan' ? n : 0), 1)); b = d.toISOString().slice(0, 10); }
    p.t = b > k ? k : b;
  }
  const pilihan = (aksi, a, aktif, nama) => `<div class="pilihan" role="group" aria-label="${nama}">${a.map(x => `<button type="button" data-aksi="${aksi}" data-n="${x[0]}" aria-pressed="${x[0] === aktif}">${x[1]}</button>`).join('')}</div>`;
  /** Pemilih periode: jenis di atas, geser kiri/kanan di bawah. kunci = nama tempat periode disimpan di S. */
  const periode = (kunci, jenis) => { const p = S[kunci], r = rentang(p), habis = r.sampai >= AJ.kini(); return `<div class="periode">${jenis === 0 ? '' : pilihan('per-' + kunci, jenis || [['hari', 'Harian'], ['minggu', 'Mingguan'], ['bulan', 'Bulanan'], ['tahun', 'Tahunan']], p.m, 'Jenis periode')}<div class="geser"><button type="button" class="kotakik" data-aksi="geser" data-id="${kunci}" data-n="-1" aria-label="Periode sebelumnya">${ikon('kiri')}</button><span class="isitgl"><input type="hidden" id="t-${kunci}" data-maks="${AJ.kini()}" value="${p.t || AJ.kini()}"><button type="button" id="t-${kunci}-b" data-aksi="kalender" aria-haspopup="dialog" aria-label="Pilih tanggal, sekarang ${r.nama}"><span>${r.nama}</span></button></span><button type="button" class="kotakik" data-aksi="geser" data-id="${kunci}" data-n="1" aria-label="Periode berikutnya" ${habis ? 'disabled' : ''}>${ikon('kanan')}</button></div></div>`; };
  const pilihCabang = () => pusat() ? `<label class="saringcab">${ikon('cabang')}<select id="s-cab" aria-label="Cabang"><option value="">Semua cabang</option>${cabang(true).map(t => `<option value="${t.id}" ${t.id === S.cab ? 'selected' : ''}>${esc(t.nama)}${t.aktif ? '' : ' (nonaktif)'}</option>`).join('')}</select></label>` : '';
  const kotakCari = c => `<label class="cari">${ikon('cari')}<input type="search" id="s-cari" value="${esc(S.cari)}" placeholder="${c}" aria-label="${c}" autocomplete="off"></label>`;

  /* ---------- potongan tampilan ---------- */
  const btn = (aksi, teks, o) => { o = o || {}; return `<button type="button" class="btn ${o.k || ''}" data-aksi="${aksi}"${o.id !== undefined ? ` data-id="${esc(o.id)}"` : ''}${o.n !== undefined ? ` data-n="${esc(o.n)}"` : ''}>${o.i ? ikon(o.i) : ''}<span>${teks}</span></button>`; };
  /** Halaman lanjutan: panah kembali, judul, dan satu tombol utama bila ada. */
  const judul = (t, kembali, aksi) => `<header class="judul">${kembali ? `<a class="kotakik" href="#/${kembali}" aria-label="Kembali">${ikon('kiri')}</a>` : ''}<h1>${esc(t)}</h1>${aksi || ''}</header>`;
  /** TANGKI: isi penuh = stok yang tersedia, bagian merah = yang keluar, sisanya = stok akhir. Dipakai di Beranda, Stok, dan Kasir. */
  function tangki(total, keluar) {
    const penuh = Math.max(total, keluar, 0), k = penuh ? Math.min(100, keluar / penuh * 100) : 0, s = penuh ? Math.max(0, 100 - k) : 0;
    return `<div class="tangki" role="img" aria-label="Dari ${F.num(total)} Kg, keluar ${F.num(keluar)} Kg, tersisa ${F.num(AJ.bulat(total - keluar))} Kg"><i class="isi" style="width:${s.toFixed(2)}%"></i><i class="keluar" style="width:${k.toFixed(2)}%"></i></div>`;
  }
  const kilo = (n, k) => `<span class="kilo ${k || ''}">${F.num(n)}<small>Kg</small></span>`;
  /** Daftar angka: label kiri, nilai kanan. a = [[label, nilai, kelas]] */
  const angka = (a, k) => `<dl class="angka ${k || ''}">${a.filter(Boolean).map(x => `<div class="${x[2] || ''}"><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>`;
  /** Satu baris daftar. o: {aksi,id,n,href,ikon,warna,atas,bawah,kanan,ket} */
  const baris = o => { const isi = `${o.ikon ? `<i class="bul ${o.warna || ''}">${ikon(o.ikon)}</i>` : ''}<span class="kr"><b>${o.atas}</b>${o.bawah ? `<small>${o.bawah}</small>` : ''}</span>${o.kanan !== undefined ? `<span class="kn"><b>${o.kanan}</b>${o.ket ? `<small>${o.ket}</small>` : ''}</span>` : ''}${o.href || o.panah ? `<i class="pnh">${ikon('kanan')}</i>` : ''}`; return o.href ? `<a class="baris" href="#/${o.href}">${isi}</a>` : o.aksi ? `<button type="button" class="baris" data-aksi="${o.aksi}"${o.id !== undefined ? ` data-id="${esc(o.id)}"` : ''}${o.n !== undefined ? ` data-n="${esc(o.n)}"` : ''}>${isi}</button>` : `<div class="baris">${isi}</div>`; };
  const daftar = (a, kosong, ajak) => a.length ? `<div class="daftar">${a.join('')}</div>` : UI.kosong(kosong, ajak);
  /** Laptop: panel saringan di kiri, isi di kanan. HP: tersusun ke bawah seperti biasa. */
  const belah = (kiri, kanan) => `<div class="belah"><aside class="sisi">${kiri}</aside><div class="isikanan">${kanan}</div></div>`;
  /** Tabel khusus laptop. kepala = [[judul, jenis]], baris = [{aksi, id, n, sel: [html]}] */
  const tabel = (nama, kepala, a) => `<div class="hanyalebar tabel" tabindex="0" role="region" aria-label="${nama}"><table><thead><tr>${kepala.map(k => `<th class="${k[1] || ''}">${k[0]}</th>`).join('')}</tr></thead><tbody>${a.map(b => `<tr data-aksi="${b.aksi}" data-id="${esc(b.id || '')}"${b.n ? ` data-n="${esc(b.n)}"` : ''} tabindex="0">${b.sel.map((s, i) => `<td class="${kepala[i][1] || ''}">${s}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  /** Kolom Aksi: lihat (mata), ubah (pensil), hapus (tempat sampah). a = [[aksi, id, ikon, sebutan, mati]] */
  const aksiBaris = a => `<div class="ikaksi">${a.filter(Boolean).map(x => `<button type="button" class="${x[2] === 'hapus' ? 'hps' : ''}" data-aksi="${x[0]}" data-id="${esc(x[1])}" title="${x[3]}" aria-label="${x[3]}" ${x[4] ? 'disabled' : ''}>${ikon(x[2])}</button>`).join('')}</div>`;
  const AKSI = ['Aksi', 'tindak'];
  /** Catatan cabang lain hanya bisa dilihat; yang masih menunggu internet belum bisa diubah. */
  const bolehUbah = o => admin() && !o.lokal && !String(o.id).startsWith('L:') && sendiri(o.tokoId);
  const aksiNota = n => aksiBaris([['nota', n.id, 'mata', 'Lihat nota'], bolehUbah(n) && ['nota-ubah', n.id, 'pena', 'Ubah nota'], bolehUbah(n) && ['nota-hapus', n.id, 'hapus', 'Hapus nota']]);
  const aksiStok = s => aksiBaris([['stok-lihat', s.id, 'mata', 'Lihat catatan'], bolehUbah(s) && ['stok-ubah', s.id, 'pena', 'Ubah catatan'], bolehUbah(s) && ['stok-hapus', s.id, 'hapus', 'Hapus catatan']]);
  /** Uang yang sudah dikonfirmasi Pusat hanya bisa dibatalkan Administrator Pusat. */
  const bolehHapusBayar = b => { const final = AJ.FINAL.has(b.status) && b.metode !== 'CASH', milik = sendiri(b.tokoId); return !b.lokal && !!(sa() ? milik || final : admin() && milik && !final); };
  /** Nota yang dibayar oleh satu pelunasan, dari buku besar. */
  const sebutUntuk = b => b.untuk.map(x => (x.id === 'AWAL' ? 'sisa nota lama awal' : UI.esc(x.kode)) + (b.untuk.length > 1 ? ' ' + F.rp(x.nominal) : '')).join(', ');
  const lebar = () => matchMedia('(min-width:1024px)').matches;
  const tandaNota = n => `<span class="badge ${n.terbuka <= 0 ? 'hijau' : n.terbuka < n.hargaJual ? 'oranye' : 'merah'}">${UI.JUDUL(UI.statusNota(n)).replace('Sebagian', 'sebagian').replace('Dibayar', 'dibayar')}</span>${n.terbuka > 0 ? `<small>Sisa ${F.rp(n.terbuka)}</small>` : ''}`;
  const tabelNota = (a, ringkas) => { const cab = !cakup() && pusat(); return tabel('Daftar transaksi', [ringkas ? null : ['Tanggal', 'tgl'], ['Pelanggan', 'nama'], ['Nota', 'tgl'], cab && ['Cabang'], ['Kg keluar', 'kg'], ['Harga jual', 'uang'], ['Status', 'status'], ringkas ? null : AKSI].filter(Boolean), a.map(n => ({ aksi: 'nota', id: n.id, sel: [ringkas ? null : F.tglPdk(n.tanggal), `<b>${esc(n.nama)}</b>`, esc(n.kode), cab ? esc(UI.namaToko(n.tokoId)) : null, `<b>${F.num(n.kg)}</b>`, F.rp(n.hargaJual), tandaNota(n), ringkas ? null : aksiNota(n)].filter(x => x !== null && x !== false) }))); };
  const hariKe = t => t === AJ.kini() ? 'Hari ini' : t === AJ.geser(AJ.kini(), -1) ? 'Kemarin' : F.hari(t) + ', ' + F.tglPjg(t);
  /** Daftar yang dikelompokkan per tanggal, terbaru di atas. */
  function perHari(a, tgl, buat, jumlah) {
    const m = new Map(); a.forEach(x => (m.get(tgl(x)) || m.set(tgl(x), []).get(tgl(x))).push(x));
    return [...m].map(([t, b]) => `<section class="hari"><h2><span>${hariKe(t)}</span>${jumlah ? `<b>${jumlah(b)}</b>` : ''}</h2><div class="daftar">${b.map(buat).join('')}</div></section>`).join('');
  }
  const kartuNota = n => baris({
    aksi: 'nota', id: n.id, atas: esc(n.nama), kanan: F.num(n.kg) + ' Kg', ket: F.rp(n.hargaJual),
    bawah: `${esc(n.kode)}${!cakup() && pusat() ? ', ' + esc(UI.namaToko(n.tokoId)) : ''}<span class="tanda ${n.terbuka <= 0 ? 'hijau' : n.terbuka < n.hargaJual ? 'oranye' : 'merah'}">${n.terbuka <= 0 ? 'Lunas' : (n.terbuka < n.hargaJual ? 'Pembayaran sebagian' : 'Belum dibayar') + ', sisa ' + F.rp(n.terbuka)}</span>`
  });
  /** Grafik penjualan harian n hari terakhir. */
  function grafikHari(n) {
    const k = AJ.kini(), h = [...Array(n)].map((_, i) => AJ.geser(k, i - n + 1)), v = {}; AJ.notaPeriode(cakup(), h[0], k).forEach(x => { v[x.tanggal] = (v[x.tanggal] || 0) + x.hargaJual; });
    return UI.grafik({ bentuk: 'garis', nama: 'Grafik penjualan ' + n + ' hari terakhir', label: h.map(t => n > 7 ? String(+t.slice(8)) : F.hari(t).slice(0, 3)), judul: h.map(t => F.hari(t) + ', ' + F.tglPjg(t)), seri: [{ nama: 'Penjualan', warna: '#06264B', nilai: h.map(t => v[t] || 0) }], fmt: F.ringkas, fmtPenuh: F.rp });
  }
  /** Warna tetap per toko (urutan cabang), dipilih supaya tetap terbeda oleh mata buta warna. */
  const WARNATOKO = ['#1F5FBF', '#D10A18', '#008F8F', '#B87A00', '#7B3FA0'];
  function grafikToko(n, bentuk) {
    const k = AJ.kini(), h = [...Array(n)].map((_, i) => AJ.geser(k, i - n + 1)), v = {}; AJ.notaPeriode('', h[0], k).forEach(x => { const o = v[x.tokoId] || (v[x.tokoId] = {}); o[x.tanggal] = (o[x.tanggal] || 0) + x.hargaJual; });
    const t = cabang(), seri = t.slice(0, t.length > 5 ? 4 : 5).map((x, i) => ({ nama: x.nama, warna: WARNATOKO[i], nilai: h.map(d => (v[x.id] || {})[d] || 0) })); if (t.length > 5) seri.push({ nama: 'Cabang lain', warna: WARNATOKO[4], nilai: h.map(d => t.slice(4).reduce((s, x) => s + ((v[x.id] || {})[d] || 0), 0)) });
    return UI.grafik({ bentuk, nama: (bentuk ? 'Grafik garis penjualan' : 'Grafik batang pendapatan') + ' per toko, ' + (n > 1 ? n + ' hari terakhir' : 'hari ini'), angka: n === 1, kosong: n === 1 ? 'Belum ada penjualan hari ini.' : '', label: h.map(d => n === 1 ? F.hari(d) + ', ' + F.tglPjg(d) : F.hari(d).slice(0, 3) + ' ' + +d.slice(8)), judul: h.map(d => F.hari(d) + ', ' + F.tglPjg(d)), seri, jumlah: 1, fmt: F.ringkas, fmtPenuh: F.rp });
  }
  window.Hal = { grafikToko, pusatId, sendiri, catat, ROLE, sa, kasir, admin, unit, pusat, cakup, cekTransfer, lihatFee, cabang, cid, rentang, geserPeriode, pilihan, periode, pilihCabang, kotakCari, btn, judul, tangki, kilo, angka, baris, daftar, aksiBaris, AKSI, bolehUbah, aksiNota, aksiStok, sebutUntuk, bolehHapusBayar, belah, tabel, tabelNota, lebar, perHari, hariKe, kartuNota, grafikHari, KATEGORI: ['Listrik', 'Transportasi', 'Upah', 'Sewa', 'Perbaikan', 'Lainnya'] };
})();
