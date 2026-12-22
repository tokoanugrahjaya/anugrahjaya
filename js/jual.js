/* JUAL BARANG: tiga tahap (Pembeli, Barang, Pembayaran) dengan nota langsung di sisi kanan. */
(function () {
  'use strict';
  const { F } = AJ, { $, $$, esc, ikon, isian, namaToko, toast, dialog, tutup, yakin, keAngka } = UI, S = window.S, H = window.Hal, { btn } = H;
  const { kirimAman, Gudang, Antre } = AJApi;
  let App = {};
  const barangAktif = () => AJ.semua('Barang').filter(b => b.aktif).sort((a, b) => a.nama < b.nama ? -1 : 1);
  const minus = () => AJ.atur('stokMinus') === '1';

  /* ---------- draf ---------- */
  /** Harga, isi, dan modal diambil dari penjualan terakhir barang itu di toko ini, atau dari daftar barang. */
  function itemBaru(barangId, tokoId) {
    const b = AJ.ambil('Barang', barangId) || {}; let akhir = null;
    AJ.hitung().nota.forEach(n => { if (n.tokoId === tokoId && (!akhir || n.dibuat > akhir.w)) { const i = n.items.find(x => x.barangId === barangId); if (i) akhir = { i, w: n.dibuat }; } });
    const d = akhir ? akhir.i : b; return { barangId, langsung: 0, jrg: 0, isi: (akhir && akhir.i.langsung ? 0 : d.isi) || b.isi || 0, harga: d.harga || b.harga || 0, md: d.md || b.md || 0 };
  }
  function drafBaru(dari) {
    const tokoId = (H.sa() ? S.toko || (dari || {}).tokoId : S.user.tokoId) || '', a = barangAktif();
    return { cid: H.cid(), tahap: 1, tokoId, tanggal: AJ.kini(), nama: '', items: tokoId && a.length === 1 ? [itemBaru(a[0].id, tokoId)] : [], cara: '', cash: 0, trf: 0, trfRef: '', bukti: '', qris: 0, qrisRef: '', giro: 0, giroNo: '', giroBank: '', giroTempo: '', terima: 0, catatan: '' };
  }
  function drafUbah(n) {
    return Object.assign(drafBaru({ tokoId: n.tokoId }), { ubah: n.id, kode: n.kode, rev: n.rev, modeFee: n.modeFee, tahap: 2, tokoId: n.tokoId, tanggal: n.tanggal, nama: n.nama, catatan: n.catatan, sudahBayar: n.hargaJual - n.sisa + n.tunggu, dulu: n.items.map(i => [i.barangId, i.kg]), items: n.items.map(i => ({ barangId: i.barangId, langsung: i.langsung, jrg: i.jrg, isi: i.isi, harga: i.harga, md: i.md })) });
  }
  const cariPel = d => AJ.semua('Pelanggan').find(x => x.tokoId === d.tokoId && x.nama.toLowerCase() === d.nama.trim().toLowerCase());
  const PENUH = { tunai: 'cash', transfer: 'trf', qris: 'qris', giro: 'giro' };
  /** Semua angka nota dihitung di sini; tampilan hanya membaca hasilnya. */
  function hitungDraf() {
    const d = S.draf, items = d.items.map(i => Object.assign({}, i, AJ.hitungNota(Object.assign({ modeFee: d.modeFee || AJ.atur('modeFee') }, i)), { nama: (AJ.ambil('Barang', i.barangId) || {}).nama || 'Barang' }));
    const butuh = {}; items.forEach(i => { butuh[i.barangId] = AJ.bulat((butuh[i.barangId] || 0) + i.kg); });
    items.forEach(i => { i.stok = AJ.bulat(AJ.stokKini(d.tokoId || '-', i.barangId) + (d.dulu || []).reduce((s, x) => s + (x[0] === i.barangId ? x[1] : 0), 0)); i.sisaStok = AJ.bulat(i.stok - butuh[i.barangId]); });
    const jum = k => items.reduce((s, i) => s + i[k], 0), h = { items, kg: AJ.bulat(jum('kg')), hargaJual: jum('hargaJual'), ttlFee: jum('ttlFee') };
    const b = h.b = { cash: 0, trf: 0, qris: 0, giro: 0 }; if (PENUH[d.cara]) b[PENUH[d.cara]] = h.hargaJual; else if (d.cara === 'sebagian') Object.keys(b).forEach(k => { b[k] = d[k]; });
    h.p = cariPel(d); h.lama = h.p ? AJ.hitung().pel.get(h.p.id).jalan : 0;
    if (d.ubah) { const n = AJ.hitung().notaId.get(d.ubah); if (n && h.p && n.pelangganId === h.p.id) h.lama -= n.sisa; }
    h.bayar = d.ubah ? d.sudahBayar : b.cash + b.trf + b.qris + b.giro; h.sisa = h.hargaJual - h.bayar; h.total = h.lama + Math.max(0, h.sisa);
    return h;
  }
  /** [kolom, pesan] bila tahap belum benar. */
  function salah(t, h) {
    const d = S.draf;
    if (!d.tokoId) return ['tokoId', 'Pilih toko dulu.'];
    if (!d.nama.trim()) return ['nama', 'Tulis atau pilih nama pembeli dulu.'];
    if (t >= 2) {
      if (!d.items.length) return ['cariBarang', 'Pilih barang dulu.'];
      for (let i = 0; i < h.items.length; i++) { const x = h.items[i]; if (x.langsung ? !x.kg : !x.jrg) return [(x.langsung ? 'kg-' : 'jrg-') + i, x.langsung ? 'Isi beratnya dulu.' : 'Isi jumlah Jrg dulu.']; if (!x.isi) return ['isi-' + i, 'Isi berat tiap Jrg dulu.']; if (!x.harga) return ['harga-' + i, 'Isi harga per Kg dulu.']; if (x.sisaStok < 0 && !minus()) return [(x.langsung ? 'kg-' : 'jrg-') + i, `Stok ${x.nama} kurang ${F.num(-x.sisaStok)} Kg.`]; }
      if (d.ubah && h.hargaJual < d.sudahBayar) return ['harga-0', `Tagihan jadi lebih kecil dari yang sudah dibayar (${F.rp(d.sudahBayar)}).`];
    }
    if (t >= 3 && !d.ubah) {
      if (!d.cara) return ['', 'Pilih cara bayarnya dulu.'];
      if (d.cara === 'sebagian' && !h.bayar) return ['cash', 'Isi jumlah yang dibayar dulu.'];
      if (h.sisa < 0) return [d.trf ? 'trf' : d.qris ? 'qris' : d.giro ? 'giro' : 'cash', `Pembayaran lebih ${F.rp(-h.sisa)} dari tagihan.`];
      if (h.b.giro && !d.giroNo.trim()) return ['giroNo', 'Isi nomor cek/giro dulu.'];
    }
    return null;
  }

  /* ---------- tahap 1: pembeli ---------- */
  function saranPembeli() {
    const d = S.draf, q = d.nama.trim().toLowerCase(), pas = cariPel(d);
    if (pas) return utangPembeli(pas);
    const a = [...AJ.hitung().pel.values()].filter(c => c.p.tokoId === d.tokoId && (!q || c.p.nama.toLowerCase().includes(q))).sort((x, y) => x.akhir < y.akhir ? 1 : x.akhir > y.akhir ? -1 : x.p.nama < y.p.nama ? -1 : 1).slice(0, 6);
    return (a.length ? `<div class="saranan" role="listbox" aria-label="Pelanggan">${a.map(c => `<button type="button" role="option" aria-selected="false" data-aksi="pembeli" data-id="${c.p.id}"><b>${esc(c.p.nama)}</b><small>${c.jalan > 0 ? 'Utang ' + F.rp(c.jalan) : 'Tidak ada utang'}</small></button>`).join('')}</div>` : '') + (q ? `<p class="catat">Nama baru: <b>${esc(d.nama.trim())}</b>. Tersimpan otomatis sebagai pelanggan.</p>` : '');
  }
  function utangPembeli(p) {
    const c = AJ.hitung().pel.get(p.id), a = AJ.hitung().nota.filter(n => n.pelangganId === p.id && n.sisa > 0 && n.id !== S.draf.ubah).reverse();
    if (!(c.jalan > 0) || (!a.length && !(c.sisaAwal > 0))) return `<p class="bebas">${ikon('cek')}Tidak ada utang</p>`;
    return `<div class="riwutang"><header><span>Utang sebelumnya</span><b>${F.rp(a.reduce((s, n) => s + n.sisa, 0) + c.sisaAwal)}</b></header>${a.slice(0, 3).map(n => `<div><span>${esc(n.kode)}, ${F.tglPjg(n.tanggal)}</span><b>${F.rp(n.sisa)}</b></div>`).join('')}${c.sisaAwal > 0 ? `<div><span>Nota lama</span><b>${F.rp(c.sisaAwal)}</b></div>` : ''}${a.length > 3 ? `<small>dan ${a.length - 3} nota lainnya</small>` : ''}</div>`;
  }
  const tahap1 = d => `${H.sa() && !S.toko && !d.ubah ? isian('Toko', 'tokoId', { pilih: [['', 'Pilih toko']].concat(H.daftarToko().map(t => [t.id, t.nama])), nilai: d.tokoId }) : ''}
    <div class="baris2"><div>${isian('Nama pembeli', 'nama', { nilai: d.nama, maks: 80, id: 'j-nama', contoh: 'Cari atau ketik nama', attr: 'role="combobox" aria-expanded="true" aria-controls="saran"' })}</div>${isian('Tanggal', 'tanggal', { tipe: 'date', id: 'j-tgl', nilai: d.tanggal })}</div>
    <div id="saran">${saranPembeli()}</div>${btn('pel-baru', 'Tambah pelanggan baru', { k: 'polos biru', i: 'input' })}`;

  /* ---------- tahap 2: barang ---------- */
  function saranBarang(q) {
    const d = S.draf; q = (q || '').trim().toLowerCase(); const a = barangAktif().filter(b => !q || b.nama.toLowerCase().includes(q)).slice(0, 8);
    return a.length ? `<div class="saranan" role="listbox" aria-label="Barang">${a.map(b => { const s = AJ.stokKini(d.tokoId || '-', b.id); return `<button type="button" role="option" aria-selected="false" data-aksi="pilih-barang" data-id="${b.id}"><b>${esc(b.nama)}</b><small class="${s <= 0 ? 'min' : ''}">${s > 0 ? 'Stok ' + F.num(s) + ' Kg' : 'Stok kosong'}</small></button>`; }).join('')}</div>` : '<p class="catat">Barang tidak ditemukan. Daftar barang diatur oleh pemilik di Toko A.</p>';
  }
  function isiCepat(it, i) {
    if (it.langsung) return ''; const v = [...new Set(AJ.hitung().nota.filter(n => n.tokoId === S.draf.tokoId).slice(-60).reverse().flatMap(n => n.items.filter(x => x.barangId === it.barangId && !x.langsung).map(x => x.isi)))].slice(0, 4);
    return v.length > 1 ? `<div class="cepat" role="group" aria-label="Isi cepat"><span>Isi tiap Jrg:</span>${v.map(x => `<button type="button" data-aksi="cepat" data-i="${i}" data-n="${x}" aria-pressed="${x === it.isi}">${F.num(x)} Kg</button>`).join('')}</div>` : '';
  }
  const ketItem = (x) => `<span class="stoknya ${x.sisaStok < 0 ? 'kurang' : ''}">${x.sisaStok < 0 ? `Stok kurang ${F.num(-x.sisaStok)} Kg (ada ${F.num(x.stok)} Kg)` : `Stok ${F.num(x.stok)} Kg${x.kg ? ', sisa ' + F.num(x.sisaStok) + ' Kg' : ''}`}</span>`;
  function kartuItem(x, i) {
    const num = (l, k, v) => isian(l, k + '-' + i, { angka: 'num', nilai: UI.isiNum(v), contoh: '0' }), uang = (l, k, v) => isian(l, k + '-' + i, { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(v), contoh: '0' }), md = AJ.atur('modeFee') === 'KG' ? 'Modal per Kg' : 'Modal (Md)';
    return `<article class="itemjual"><header><div><h3>${esc(x.nama)}</h3><div data-stok="${i}">${ketItem(x)}</div></div><button type="button" class="btn polos" data-aksi="buang-barang" data-i="${i}" aria-label="Hapus ${esc(x.nama)}">${ikon('tutup')}</button></header>
      ${x.stok <= 0 && !minus() && !S.draf.ubah ? `<div class="ingat">${ikon('stok')}<span>Stok masih kosong. Catat stoknya dulu.</span>${btn('stok-form', 'Catat stok', { n: AJ.semua('Stok').some(s => s.tokoId === S.draf.tokoId && s.jenis === 'AWAL' && AJ.barangId(s) === x.barangId) ? 'MASUK' : 'AWAL', id: x.barangId, k: 'utama' })}</div>` : ''}
      <div class="segmen kecil" role="group" aria-label="Cara mengisi berat"><button type="button" data-aksi="cara-berat" data-i="${i}" data-n="0" class="${x.langsung ? '' : 'on'}" aria-pressed="${!x.langsung}">Per Jrg</button><button type="button" data-aksi="cara-berat" data-i="${i}" data-n="1" class="${x.langsung ? 'on' : ''}" aria-pressed="${!!x.langsung}">Langsung Kg</button></div>
      <div class="medan ${x.langsung ? 'tiga' : ''}">${x.langsung ? num('Berat (Kg)', 'kg', x.kg) : `<div class="jumlah kecil"><button type="button" class="btn" data-aksi="tambah" data-i="${i}" data-n="-1" aria-label="Kurangi satu">${ikon('kurang')}</button>${isian('Jumlah Jrg', 'jrg-' + i, { angka: 'num', nilai: UI.isiNum(x.jrg), contoh: '0' })}<button type="button" class="btn" data-aksi="tambah" data-i="${i}" data-n="1" aria-label="Tambah satu">${ikon('input')}</button></div>${num('Isi tiap Jrg (Kg)', 'isi', x.isi)}`}${uang('Harga per Kg', 'harga', x.harga)}${uang(md, 'md', x.md)}</div>${isiCepat(x, i)}
      <footer data-sub="${i}">${subItem(x)}</footer></article>`;
  }
  const subItem = x => `<span>${x.langsung ? F.num(x.kg) + ' Kg' : F.num(x.jrg) + ' × ' + F.num(x.isi) + ' = ' + F.num(x.kg) + ' Kg'}</span><span>Subtotal <b>${F.rp(x.hargaJual)}</b></span>`;
  function tahap2(d, h) {
    const cari = barangAktif().length > 1 || !d.items.length;
    return h.items.map(kartuItem).join('') + (cari ? `<div class="tambahbarang ${d.items.length ? '' : 'kosongan'}">${d.items.length && !d.cariBuka ? btn('buka-cari', 'Tambah barang lain', { i: 'input', k: 'lebar putus2' }) : `${isian('Cari barang', 'cariBarang', { id: 'j-barang', contoh: 'Ketik nama barang', attr: 'role="combobox" aria-expanded="true" aria-controls="saranb"' })}<div id="saranb">${saranBarang('')}</div>`}</div>` : '') + (H.pemilik() ? btn('barang-form', 'Barang baru', { k: 'polos biru', i: 'input' }) : '');
  }

  /* ---------- tahap 3: pembayaran ---------- */
  const CARA = [['tunai', 'Tunai', 'Lunas sekarang', 'bayar'], ['transfer', 'Transfer Bank', 'Ke rekening Toko A', 'transfer'], ['qris', 'QRIS', 'Pindai kode QR', 'qris'], ['utang', 'Utang', 'Bayar nanti', 'utang'], ['sebagian', 'Bayar Sebagian', 'Sisanya jadi utang', 'sebagian'], ['giro', 'Cek/Giro', 'Dicairkan nanti', 'laporan']];
  const uangIn = (l, k) => isian(l, k, { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(S.draf[k]), contoh: '0' });
  const catatCek = '<p class="catat">Dihitung sebagai pembayaran setelah Toko A memastikan uangnya masuk.</p>';
  const isiTrf = d => `<div class="baris2 rata">${isian('Nomor referensi (boleh kosong)', 'trfRef', { nilai: d.trfRef, maks: 60, contoh: 'Ada di struk transfer' })}<label class="unggah ${d.bukti ? 'ada' : ''}">${d.bukti ? `<img src="${d.bukti}" alt=""><span><b>Foto sudah ada</b><small>Ketuk untuk mengganti</small></span>` : `${ikon('masuk')}<span><b>Foto bukti</b><small>Struk atau tangkapan layar</small></span>`}<input type="file" id="j-bukti" accept="image/*"></label></div>`;
  const isiQris = d => isian('Nomor referensi QRIS (boleh kosong)', 'qrisRef', { nilai: d.qrisRef, maks: 60, contoh: 'Ada di notifikasi pembayaran' });
  const isiGiro = d => `<div class="baris3">${isian('Nomor cek/giro', 'giroNo', { nilai: d.giroNo, maks: 60 })}${isian('Bank', 'giroBank', { nilai: d.giroBank, maks: 60 })}${isian('Jatuh tempo', 'giroTempo', { tipe: 'date', bebas: 1, nilai: d.giroTempo })}</div>`;
  const kembalian = () => { const d = S.draf, k = (d.terima || 0) - hitungDraf().b.cash; return !d.terima ? '' : k < 0 ? `<span class="kurang">Uang kurang <b>${F.rp(-k)}</b></span>` : `Kembalian <b>${F.rp(k)}</b>`; };
  function kembali(h) {
    const d = S.draf, c = h.b.cash; if (!c) return '';
    return `<div class="kembali"><div class="cepat"><span>Uang diterima:</span>${[...new Set([c, ...[50000, 100000, 500000, 1000000].map(k => Math.ceil(c / k) * k)])].slice(0, 4).map((v, i) => `<button type="button" data-aksi="terima" data-n="${v}" aria-pressed="${v === d.terima}">${i ? F.rp(v) : 'Uang pas'}</button>`).join('')}</div>${uangIn('Jumlah uang diterima (boleh dilewati)', 'terima')}<p id="kembalian" aria-live="polite">${kembalian()}</p></div>`;
  }
  const kotakTagihan = h => `<div><span>Total tagihan</span><b>${F.rp(h.hargaJual)}</b></div><div><span>Dibayar</span><b>${F.rp(h.bayar)}</b></div><div class="${h.sisa > 0 ? 'sisa' : 'pas'}"><span>${h.sisa < 0 ? 'Kelebihan' : 'Sisa'}</span><b>${F.rp(Math.abs(h.sisa))}</b></div>`;
  function tahap3(d, h) {
    if (d.ubah) return `<div class="tagihan" id="tagihan">${kotakTagihan(h)}</div><p class="catat">Pembayaran yang sudah tercatat tidak berubah. Tambah atau hapus pembayaran lewat rincian nota.</p>`;
    return `<div class="tagihan" id="tagihan">${kotakTagihan(h)}</div><div class="cara tiga">${CARA.map(c => `<button type="button" data-aksi="cara" data-n="${c[0]}" class="${d.cara === c[0] ? 'on' : ''}" aria-pressed="${d.cara === c[0]}">${ikon(c[3])}<span><b>${c[1]}</b><small>${c[2]}</small></span></button>`).join('')}</div><div id="galat-cara"></div>` +
      (d.cara === 'tunai' ? kembali(h) : d.cara === 'transfer' ? `<div class="rincibayar">${isiTrf(d)}${catatCek}</div>` : d.cara === 'qris' ? `<div class="rincibayar">${isiQris(d)}${catatCek}</div>` : d.cara === 'giro' ? `<div class="rincibayar">${isiGiro(d)}<p class="catat">Dihitung sebagai pembayaran setelah dicairkan.</p></div>`
        : d.cara === 'sebagian' ? `<div class="rincibayar"><p class="redup">Isi yang dibayar sekarang saja.</p><div class="baris2 rata">${uangIn('Tunai', 'cash')}${uangIn('Transfer Bank', 'trf')}${uangIn('QRIS', 'qris')}${uangIn('Cek/Giro', 'giro')}</div><div data-buka="trf" ${d.trf ? '' : 'hidden'}>${isiTrf(d)}</div><div data-buka="qris" ${d.qris ? '' : 'hidden'}>${isiQris(d)}</div><div data-buka="giro" ${d.giro ? '' : 'hidden'}>${isiGiro(d)}</div></div>` : '');
  }

  /* ---------- nota langsung ---------- */
  function pratinjau() {
    const d = S.draf, h = hitungDraf(), br = (l, v, k) => `<div class="${k || ''}"><dt>${l}</dt><dd>${v}</dd></div>`, isi = h.items.filter(i => i.kg);
    return `<div class="kop"><img src="img/logo.png" alt="ANUGRAH JAYA"><span>${d.ubah ? '<b>' + esc(d.kode) + '</b><br>' : ''}${esc(d.tokoId ? namaToko(d.tokoId) : 'Pilih toko')}<br>${F.hari(d.tanggal)}, ${F.tgl(d.tanggal)}</span></div>
      <p class="siapa ${d.nama.trim() ? '' : 'kosongan'}">${esc(d.nama.trim() || 'Nama pembeli')}</p>
      ${isi.length ? `<ul class="isinota">${isi.map(i => `<li><div><b>${esc(i.nama)}</b><span>${i.langsung ? '' : F.num(i.jrg) + ' Jrg × ' + F.num(i.isi) + ' = '}${F.num(i.kg)} Kg × ${F.rp(i.harga)}</span></div><b>${F.rp(i.hargaJual)}</b></li>`).join('')}</ul>` : '<p class="notakosong">Barang yang dipilih muncul di sini</p>'}
      <div class="totalnota"><span>Total tagihan${h.kg ? ', ' + F.num(h.kg) + ' Kg' : ''}</span><b>${F.rp(h.hargaJual)}</b></div>
      <dl>${d.ubah ? br('Sudah dibayar', F.rp(h.bayar)) : ''}${h.b.cash ? br('Tunai', F.rp(h.b.cash)) : ''}${h.b.trf ? br('Transfer, menunggu dicek', F.rp(h.b.trf), 'tunda') : ''}${h.b.qris ? br('QRIS, menunggu dicek', F.rp(h.b.qris), 'tunda') : ''}${h.b.giro ? br('Cek/Giro, belum cair', F.rp(h.b.giro), 'tunda') : ''}${d.cara || d.ubah ? br('Sisa pembayaran', F.rp(Math.max(0, h.sisa)), h.sisa > 0 ? 'tebal' : '') : ''}${h.lama > 0 ? br('Utang sebelumnya', F.rp(h.lama)) : ''}${h.lama > 0 && (d.cara || d.ubah) ? br('Total utang', F.rp(h.total), 'tebal') : ''}</dl>
      <p class="feenota">TTL Fee <b class="${h.ttlFee < 0 ? 'min' : ''}">${F.rp(h.ttlFee)}</b><small>tidak ikut tercetak</small></p>`;
  }

  /* ---------- halaman ---------- */
  function halaman() {
    if (!S.draf || !S.draf.items || (!H.sa() && S.draf.tokoId !== S.user.tokoId)) S.draf = drafBaru();
    if (H.sa() && S.toko && S.draf.tokoId !== S.toko && !S.draf.ubah) S.draf = drafBaru();
    const d = S.draf; if (d.selesai) return selesai(d.selesai);
    const h = hitungDraf(), L = d.tahap, maju = S.tahapLalu !== L; S.tahapLalu = L;
    const NM = ['Informasi Pembeli', 'Pemilihan Barang', 'Pembayaran'], isi = [tahap1, tahap2, tahap3], ringkas = [() => `<b>${esc(d.nama)}</b>, ${F.tglPjg(d.tanggal)}`, () => `<b>${h.items.length} barang</b>, ${F.num(h.kg)} Kg, ${F.rp(h.hargaJual)}`, () => ''];
    return `<div class="jualan"><div class="jkepala"><div><h1>${d.ubah ? 'Ubah ' + esc(d.kode) : 'Jual Barang'}</h1></div><ol class="tahap3" aria-label="Tahap ${L} dari 3">${NM.map((t, i) => `<li class="${i + 1 < L ? 'sudah' : i + 1 === L ? 'kini' : ''}"><button type="button" data-aksi="tahap" data-n="${i + 1}" ${i + 1 === L ? 'aria-current="step"' : ''}><i>${i + 1 < L ? ikon('cek') : i + 1}</i><span>${t.split(' ').pop()}</span></button></li>`).join('')}</ol></div>
      <form id="f-jual" autocomplete="off" novalidate>${NM.map((t, i) => { const n = i + 1; return `<section class="bagian ${n === L ? 'buka' + (maju ? ' maju' : '') : n < L ? 'beres' : 'nanti'}" id="tahap-${n}"><header><i>${n < L ? ikon('cek') : n}</i><div><h2>${t}</h2>${n < L ? `<p>${ringkas[i]()}</p>` : ''}</div>${n < L ? btn('tahap', 'Ubah', { n, k: 'kecil' }) : ''}</header>${n === L ? `<div class="tubuh">${isi[i](d, h)}</div>` : ''}</section>`; }).join('')}
        ${L === 3 ? `<details class="lain" ${d.catatan ? 'open' : ''}><summary>Tambah catatan</summary>${isian('Catatan', 'catatan', { nilai: d.catatan, maks: 300 })}</details>` : ''}
        <footer class="aksijual">${L > 1 ? `<button type="button" class="btn besar" data-aksi="tahap" data-n="${L - 1}">${ikon('kiri')}Kembali</button>` : d.ubah ? `<button type="button" class="btn besar" data-aksi="batal-ubah">Batal</button>` : ''}${L < 3 ? `<button class="btn besar utama">Lanjut${ikon('kanan')}</button>` : `<button class="btn besar utama">${ikon('cek')}${d.ubah ? 'Simpan perubahan' : 'Simpan Transaksi'}</button><button class="btn besar" name="cetak" value="1">${ikon('cetak')}Simpan dan Cetak Nota</button>`}</footer></form>
      <aside class="notalangsung" aria-label="Nota langsung"><h2>Nota</h2><div id="pratinjau">${pratinjau()}</div></aside>
      <button type="button" class="bartotal" data-aksi="lihat-pratinjau"><span id="bt">${barTotal(h)}</span><em>Lihat nota</em></button></div>`;
  }
  const barTotal = h => `<small>Total tagihan</small><b>${F.rp(h.hargaJual)}</b>`;
  const selesai = s => `<div class="jual selesai">${ikon('cek')}<h1>${S.draf.ubah ? 'Perubahan tersimpan' : 'Transaksi tersimpan'}</h1>${s.antre ? '' : `<p class="nomor">${esc(s.kode)}</p>`}<p class="untuk">${esc(S.draf.nama)}, <b>${F.rp(s.jual)}</b></p>${s.antre ? '<p class="catat">Tersimpan di perangkat ini. Dikirim otomatis begitu internet kembali, dan nomor transaksi muncul saat itu.</p>' : s.dicek ? '<p class="catat">Pembayaran sudah masuk antrean cek Toko A. Hasilnya muncul di lonceng.</p>' : ''}<div class="tumpuk">${btn('jual-lagi', 'Jual lagi', { k: 'besar utama', i: 'input' })}<div class="dua2">${btn('nota-cetak', 'Cetak nota', { k: 'besar', id: s.id, i: 'cetak' })}${btn('nota-wa', 'Kirim WhatsApp', { k: 'besar', id: s.id, i: 'wa' })}</div>${btn('nota', 'Lihat nota', { k: 'besar', id: s.id, i: 'laporan' })}${btn('buka', 'Selesai', { k: 'besar', n: H.sa() ? 'dashboard' : 'beranda', i: 'rumah' })}</div></div>`;

  /* ---------- pembaruan langsung ---------- */
  const isiHtml = (s, v) => { const e = $(s); if (e) e.innerHTML = v; };
  let tundaDraf;
  function simpanDraf() { clearTimeout(tundaDraf); tundaDraf = setTimeout(() => { if (!S.user) return; const d = S.draf; if (d && d.items && !d.ubah && !d.selesai) Gudang.simpan('draf2:' + S.user.id, d); }, 200); }
  function segar() {
    if (!S.draf || !S.draf.items || S.draf.selesai) return;
    $$('.keliru').forEach(x => { x.classList.remove('keliru'); const g = $('.galatkecil', x); if (g) g.remove(); });
    const h = hitungDraf(); isiHtml('#pratinjau', pratinjau()); isiHtml('#bt', barTotal(h)); isiHtml('#tagihan', kotakTagihan(h)); isiHtml('#kembalian', kembalian()); if ($('#lapis #pratinjau2')) isiHtml('#pratinjau2', pratinjau());
    h.items.forEach((x, i) => { isiHtml(`[data-stok="${i}"]`, ketItem(x)); isiHtml(`[data-sub="${i}"]`, subItem(x)); }); $$('[data-buka]').forEach(x => { x.hidden = !S.draf[x.dataset.buka]; }); simpanDraf();
  }
  function tandai(nama, pesan) {
    const i = nama && $(`#f-jual [name="${nama}"]`), l = i && i.closest('.isian');
    $$('.galatkecil').forEach(x => x.remove()); $$('.keliru').forEach(x => x.classList.remove('keliru'));
    if (!l) { const g = $('#galat-cara'); if (g) { g.innerHTML = `<em class="galatkecil" role="alert">${esc(pesan)}</em>`; return; } return toast(pesan, 'gagal'); }
    const w = l.closest('.jumlah') || l; w.classList.add('keliru'); w.insertAdjacentHTML('beforeend', `<em class="galatkecil" role="alert">${esc(pesan)}</em>`); i.focus();
  }
  function keTahap(n, fokus) {
    const d = S.draf, h = hitungDraf();
    for (let t = 1; t < n; t++) { const s = salah(t, h); if (s) { if (d.tahap !== t) { d.tahap = t; App.gambar(); } tandai(...s); return false; } }
    d.tahap = n; d.cariBuka = 0; App.gambar(); const e = $('#tahap-' + n); if (e) e.scrollIntoView({ block: 'nearest' });
    if (innerWidth <= 900) scrollTo(0, 0); if (fokus !== false && matchMedia('(pointer:fine)').matches) { const f = $(`#tahap-${n} input:not([type=hidden]):not([type=file]), #tahap-${n} .cara button`); if (f) f.focus({ preventScroll: true }); } return true;
  }
  function pilihBarang(id) { const d = S.draf; d.items.push(itemBaru(id, d.tokoId)); d.cariBuka = 0; App.gambar(); const f = $(`#f-jual [name="jrg-${d.items.length - 1}"]`); if (f) f.focus(); }

  function ringkasYakin(h) {
    const d = S.draf, cara = d.ubah ? 'Sudah dibayar ' + F.rp(h.bayar) : [['Tunai', h.b.cash], ['Transfer', h.b.trf], ['QRIS', h.b.qris], ['Cek/Giro', h.b.giro]].filter(x => x[1]).map(x => x[0] + ' ' + F.rp(x[1])).join(', ') || 'Belum dibayar';
    return `<dl class="yakini"><div><dt>Pembeli</dt><dd>${esc(d.nama.trim())}</dd></div><div><dt>Barang</dt><dd>${h.items.map(i => esc(i.nama) + ' ' + F.num(i.kg) + ' Kg').join('<br>')}</dd></div><div class="tebal"><dt>Total tagihan</dt><dd>${F.rp(h.hargaJual)}</dd></div><div><dt>Pembayaran</dt><dd>${cara}</dd></div><div><dt>Dicatat sebagai utang</dt><dd>${F.rp(Math.max(0, h.sisa))}</dd></div></dl>`;
  }
  async function kirim(form, tombol) {
    const d = S.draf, cetak = tombol && tombol.name === 'cetak';
    if (d.tahap < 3) return void keTahap(d.tahap + 1);
    const h = hitungDraf(); for (let t = 1; t <= 3; t++) { const s = salah(t, h); if (s) { if (t < 3 && d.tahap !== t) { d.tahap = t; App.gambar(); } return tandai(...s); } }
    if (!await yakin(d.ubah ? 'Simpan perubahan?' : 'Simpan transaksi ini?', '', cetak ? 'Ya, simpan dan cetak' : 'Ya, simpan', { kelas: 'hijau', html: ringkasYakin(h) }) || S.draf !== d) return;
    const items = d.items.map(i => ({ barangId: i.barangId, langsung: i.langsung, isi: i.isi, jrg: i.jrg, harga: i.harga, md: i.md })), dasar = { tokoId: d.tokoId, tanggal: d.tanggal, pelangganId: h.p && !h.p.lokal ? h.p.id : '', pelangganNama: d.nama, catatan: d.catatan, items };
    let r;
    if (d.ubah) r = await AJApi.api('trx.simpan', Object.assign(dasar, { id: d.ubah, rev: d.rev }));
    else {
      const bayar = []; if (h.b.cash) bayar.push({ metode: 'CASH', nominal: h.b.cash }); if (h.b.trf) bayar.push({ metode: 'TRANSFER', nominal: h.b.trf, referensi: d.trfRef, bukti: d.bukti }); if (h.b.qris) bayar.push({ metode: 'QRIS', nominal: h.b.qris, referensi: d.qrisRef }); if (h.b.giro) bayar.push({ metode: 'GIRO', nominal: h.b.giro, referensi: d.giroNo, bank: d.giroBank, jatuhTempo: d.giroTempo });
      const pemilik = S.user.id; r = await kirimAman('trx.simpan', Object.assign(dasar, { cid: d.cid, bayar })); clearTimeout(tundaDraf); Gudang.hapus('draf2:' + pemilik);
    }
    d.selesai = { id: r.id, kode: r.kode, jual: h.hargaJual, antre: r.antre, dicek: h.b.trf || h.b.qris }; toast(r.antre ? 'Transaksi tersimpan di perangkat.' : `Transaksi ${r.kode} tersimpan.`); if (S.hal === 'input') { App.gambar(); scrollTo(0, 0); }
    if (cetak) { const n = AJ.hitung().notaId.get(Antre.peta[r.id] || r.id); if (n) Ekspor.cetakNota(n); }
  }

  const it = el => S.draf.items[+el.dataset.i];
  const aksi = {
    tahap(el) { keTahap(+el.dataset.n); },
    pembeli(el) { S.draf.nama = AJ.ambil('Pelanggan', el.dataset.id).nama; $('#j-nama').value = S.draf.nama; isiHtml('#saran', saranPembeli()); segar(); $('#f-jual .aksijual .utama').focus({ preventScroll: true }); },
    'pel-baru'() { App.formPelanggan(S.draf.nama.trim(), S.draf.tokoId, n => { S.draf.nama = n; }); },
    'buka-cari'() { S.draf.cariBuka = 1; App.gambar(); $('#j-barang').focus(); }, 'pilih-barang'(el) { pilihBarang(el.dataset.id); },
    'buang-barang'(el) { S.draf.items.splice(+el.dataset.i, 1); App.gambar(); simpanDraf(); },
    'cara-berat'(el) { const i = it(el), kg = AJ.hitungNota(i).kg; i.langsung = +el.dataset.n; if (i.langsung) { i.isiLama = i.isi; i.isi = kg; i.jrg = kg ? 1 : 0; } else { i.isi = i.isiLama || itemBaru(i.barangId, S.draf.tokoId).isi; i.jrg = i.isi && kg ? AJ.bulat(kg / i.isi) : 0; if (i.jrg % 1) i.jrg = 0; } App.gambar(); simpanDraf(); },
    tambah(el) { const i = it(el); i.jrg = Math.max(0, AJ.bulat(i.jrg + +el.dataset.n)); $(`#f-jual [name="jrg-${el.dataset.i}"]`).value = UI.isiNum(i.jrg); segar(); },
    cepat(el) { const i = it(el); i.isi = +el.dataset.n; $(`#f-jual [name="isi-${el.dataset.i}"]`).value = UI.isiNum(i.isi); $$('button', el.parentElement).forEach(b => b.setAttribute('aria-pressed', b === el)); segar(); },
    cara(el) { S.draf.cara = el.dataset.n; App.gambar(); simpanDraf(); const f = $(`.cara [data-n=${el.dataset.n}]`); if (f) f.focus({ preventScroll: true }); },
    terima(el) { S.draf.terima = +el.dataset.n; $('#f-jual [name=terima]').value = UI.isiUang(S.draf.terima); $$('.kembali .cepat button').forEach(b => b.setAttribute('aria-pressed', b === el)); segar(); },
    'jual-lagi'() { S.draf = S.drafLama || drafBaru(S.draf); S.drafLama = null; App.gambar(); scrollTo(0, 0); const e = $('#j-nama'); if (e) e.focus(); },
    'lihat-pratinjau'() { dialog('Nota', `<div id="pratinjau2" class="notalangsung polosan">${pratinjau()}</div>`); },
    'nota-ubah'(el) { const n = AJ.hitung().notaId.get(el.dataset.id); if (!n) return; if (S.draf && S.draf.items && !S.draf.ubah && !S.draf.selesai && S.draf.nama) S.drafLama = S.draf; S.draf = drafUbah(n); tutup(); if (S.hal === 'input') App.gambar(); else location.hash = '#/input'; },
    'batal-ubah'() { S.draf = S.drafLama || null; S.drafLama = null; location.hash = '#/data'; }
  };
  /** Isian di form jual. Mengembalikan true bila sudah ditangani. */
  function ketik(el) {
    if (!el.form || el.form.id !== 'f-jual' || !el.name) return false;
    const d = S.draf, m = /^(jrg|isi|harga|md|kg)-(\d+)$/.exec(el.name), v = el.dataset.angka ? keAngka(el.value) : el.value;
    if (el.name === 'cariBarang') { isiHtml('#saranb', saranBarang(v)); return true; }
    if (m) { const i = d.items[+m[2]]; if (m[1] === 'kg') { i.isi = v; i.jrg = v ? 1 : 0; } else i[m[1]] = v; if (m[1] === 'isi') $$('.cepat button[data-i="' + m[2] + '"]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === v)); } else d[el.name] = v;
    if (el.name === 'nama') isiHtml('#saran', saranPembeli()); segar(); return true;
  }
  /* Panah atas/bawah dan Enter pada pencarian pelanggan dan barang */
  document.addEventListener('keydown', e => {
    const k = { 'j-nama': '#saran', 'j-barang': '#saranb' }[e.target.id]; if (!k) return; const a = $$(k + ' [role=option]'); let i = a.findIndex(x => x.classList.contains('sorot2'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!a.length) return; e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a.forEach((x, j) => { x.classList.toggle('sorot2', j === i); x.setAttribute('aria-selected', j === i); }); a[i].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && (i >= 0 || (e.target.id === 'j-barang' && a.length))) { e.preventDefault(); a[Math.max(0, i)].click(); }
  }, true);

  H.input = halaman;
  window.Jual = { aksi, kirim, ketik, segar, simpanDraf, drafBaru, hitungDraf, pasang(x) { App = x; return window.Jual; } };
})();
