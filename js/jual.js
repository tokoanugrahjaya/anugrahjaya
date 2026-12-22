/* JUAL BARANG: tiga tahap (Pembeli, Barang, Pembayaran) dengan nota langsung di sisi kanan. */
(function () {
  'use strict';
  const { F } = AJ, { $, $$, esc, ikon, isian, namaToko, toast, dialog, tutup, yakin, keAngka } = UI, S = window.S, H = window.Hal, { btn } = H;
  const { kirimAman, Gudang, Antre } = AJApi;
  let App = {}; const K = () => esc(AJ.atur('wadah'));
  const barangAktif = () => AJ.semua('Barang').filter(b => b.aktif).sort((a, b) => a.nama < b.nama ? -1 : 1);
  const minus = () => AJ.atur('stokMinus') === '1';

  /* ---------- draf ---------- */
  /** Harga dan modal dibaca dari harga tetap (diatur sekali oleh pemilik). Bila belum diatur, dari penjualan terakhir. */
  function itemBaru(barangId, tokoId) {
    const b = AJ.ambil('Barang', barangId) || {}; let akhir = null;
    AJ.hitung().nota.forEach(n => { if (n.tokoId === tokoId && (!akhir || n.dibuat > akhir.w)) { const i = n.items.find(x => x.barangId === barangId); if (i) akhir = { i, w: n.dibuat }; } });
    const d = akhir ? akhir.i : b; return { barangId, langsung: 0, jrg: 0, isi: (akhir && akhir.i.langsung ? 0 : d.isi) || b.isi || 0, harga: b.harga || d.harga || 0, md: b.md || d.md || 0 };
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
    items.forEach(i => { const t = (AJ.ambil('Barang', i.barangId) || {}).harga; i.potong = t > i.harga && i.harga ? Math.round((t - i.harga) * i.kg) : 0; });
    const butuh = {}; items.forEach(i => { butuh[i.barangId] = AJ.bulat((butuh[i.barangId] || 0) + i.kg); });
    items.forEach(i => { i.lain = AJ.bulat(butuh[i.barangId] - i.kg); i.stok = AJ.bulat(AJ.stokKini(d.tokoId || '-', i.barangId) + (d.dulu || []).reduce((s, x) => s + (x[0] === i.barangId ? x[1] : 0), 0)); i.sisaStok = AJ.bulat(i.stok - butuh[i.barangId]); });
    const jum = k => items.reduce((s, i) => s + i[k], 0), h = { items, kg: AJ.bulat(jum('kg')), hargaJual: jum('hargaJual'), ttlFee: jum('ttlFee'), potong: jum('potong') };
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
      for (let i = 0; i < h.items.length; i++) { const x = h.items[i]; if (x.langsung ? !x.kg : !x.jrg) return [(x.langsung ? 'kg-' : 'jrg-') + i, x.langsung ? 'Isi beratnya dulu.' : `Isi jumlah ${AJ.atur('wadah')} dulu.`]; if (!x.isi) return ['isi-' + i, `Isi berat (Kg) tiap ${AJ.atur('wadah')} dulu.`]; if (!x.harga) return ['harga-' + i, 'Isi harga per Kg dulu.']; if (x.sisaStok < 0 && !minus()) return [(x.langsung ? 'kg-' : 'jrg-') + i, `Stok ${x.nama} kurang ${F.num(-x.sisaStok)} Kg.`]; }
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
    const a = [...AJ.hitung().pel.values()].filter(c => c.p.tokoId === d.tokoId && (!q || c.p.nama.toLowerCase().includes(q))).sort((x, y) => x.akhir < y.akhir ? 1 : x.akhir > y.akhir ? -1 : x.p.nama < y.p.nama ? -1 : 1).slice(0, q ? 6 : 4);
    return (a.length ? `<div class="saranan" role="listbox" aria-label="Pelanggan">${a.map(c => `<button type="button" role="option" aria-selected="false" data-aksi="pembeli" data-id="${c.p.id}"><b>${esc(c.p.nama)}</b><small>${c.jalan > 0 ? 'Utang ' + F.rp(c.jalan) : 'Tidak ada utang'}</small></button>`).join('')}</div>` : '') + (q ? `<p class="catat">Nama baru: <b>${esc(d.nama.trim())}</b>. Tersimpan otomatis sebagai pelanggan.</p>` : '');
  }
  function utangPembeli(p) {
    const c = AJ.hitung().pel.get(p.id), a = AJ.hitung().nota.filter(n => n.pelangganId === p.id && n.sisa > 0 && n.id !== S.draf.ubah).reverse();
    if (!(c.jalan > 0) || (!a.length && !(c.sisaAwal > 0))) return `<p class="bebas">${ikon('cek')}Tidak ada utang</p>`;
    return `<div class="riwutang"><header><span>Sisa Nota Lama</span><b>${F.rp(a.reduce((s, n) => s + n.sisa, 0) + c.sisaAwal)}</b></header>${a.slice(0, 3).map(n => `<div><span>${esc(n.kode)}, ${F.tglPjg(n.tanggal)}</span><b>${F.rp(n.sisa)}</b></div>`).join('')}${c.sisaAwal > 0 ? `<div><span>Nota lama</span><b>${F.rp(c.sisaAwal)}</b></div>` : ''}${a.length > 3 ? `<small>dan ${a.length - 3} nota lainnya</small>` : ''}</div>`;
  }
  const tahap1 = d => `${H.sa() && !S.toko && !d.ubah ? isian('Toko', 'tokoId', { pilih: [['', 'Pilih toko']].concat(H.daftarToko().map(t => [t.id, t.nama])), nilai: d.tokoId }) : ''}
    <div class="pembeli"><div class="pn">${isian('Nama pembeli', 'nama', { nilai: d.nama, maks: 80, id: 'j-nama', contoh: 'Cari atau ketik nama', attr: 'role="combobox" aria-expanded="true" aria-controls="saran"' })}</div><div class="pt">${isian('Tanggal', 'tanggal', { tipe: 'date', id: 'j-tgl', nilai: d.tanggal })}</div>
    <div class="ps"><div id="saran">${saranPembeli()}</div>${btn('pel-baru', 'Tambah pelanggan baru', { k: 'polos biru', i: 'input' })}</div></div>`;

  /* ---------- tahap 2: barang ---------- */
  function saranBarang(q) {
    const d = S.draf; q = (q || '').trim().toLowerCase(); const a = barangAktif().filter(b => !q || b.nama.toLowerCase().includes(q)).slice(0, 8);
    return a.length ? `<div class="saranan" role="listbox" aria-label="Barang">${a.map(b => { const s = AJ.stokKini(d.tokoId || '-', b.id); return `<button type="button" role="option" aria-selected="false" data-aksi="pilih-barang" data-id="${b.id}"><b>${esc(b.nama)}</b>${b.harga ? `<em>${F.rp(b.harga)}</em>` : ''}<small class="${s <= 0 ? 'min' : ''}">${s > 0 ? 'Stok ' + F.num(s) + ' Kg' : 'Stok kosong'}</small></button>`; }).join('')}</div>` : '<p class="catat">Barang tidak ditemukan. Daftar barang diatur oleh pemilik di Toko A.</p>';
  }
  const KAP = [5, 18, 20], isiKap = k => +AJ.atur('isi' + k) || 0;
  /** Kapasitas jerigen yang sedang dipakai: dari pilihan, atau dikenali dari Isi (Kg)-nya. */
  const kapItem = x => { const k = KAP.find(y => isiKap(y) && isiKap(y) === x.isi); return x.langsung ? 0 : k || (x.kap && !isiKap(x.kap) ? x.kap : 0); };
  function isiCepat(it, i) {
    if (it.langsung) return ''; const aktif = kapItem(it), v = [...new Set(AJ.hitung().nota.filter(n => n.tokoId === S.draf.tokoId).slice(-60).reverse().flatMap(n => n.items.filter(x => x.barangId === it.barangId && !x.langsung).map(x => x.isi)))].filter(x => !KAP.some(k => isiKap(k) === x)).slice(0, 3);
    return `<div class="kapasitas" role="group" aria-label="Kapasitas jerigen"><span>Jerigen</span>${KAP.map(k => `<button type="button" data-aksi="kapasitas" data-i="${i}" data-n="${k}" aria-pressed="${aktif === k}"><b>${k}L</b><small>${isiKap(k) ? F.num(isiKap(k)) + ' Kg' : 'atur Kg'}</small></button>`).join('')}</div>${v.length ? `<div class="cepat" role="group" aria-label="Isi yang sering dipakai"><span>Sering dipakai:</span>${v.map(x => `<button type="button" data-aksi="cepat" data-i="${i}" data-n="${x}" aria-pressed="${x === it.isi}">${F.num(x)} Kg</button>`).join('')}</div>` : ''}`;
  }
  /** Setelah pemilik menyimpan isi jerigen, langsung dipakai di barang yang tadi dipilih. */
  function pakaiKap() { const d = S.draf; if (S.hal !== 'input' || !d || !d.items) return; d.items.forEach(x => { if (x.kap && isiKap(x.kap)) x.isi = isiKap(x.kap); }); App.gambar(); simpanDraf(); }
  /** Rumus perusahaan dengan angka nyata, supaya bisa dicek siapa saja. */
  function rumus(i, mode) {
    const r = (a, b, c) => `<div><dt>${a}</dt><dd>${b}<b>${c}</b></dd></div>`, kg = F.num(i.kg);
    const fee = mode === 'NOTA' ? [r('Fee = Harga Jual − Md', `${F.rp(i.hargaJual)} − ${F.rp(i.md)}`, F.rp(i.fee)), r('TTL Fee = Fee', '', F.rp(i.ttlFee))] : mode === 'DOKUMEN' ? [r('Fee = Harga Jual − Md', `${F.rp(i.hargaJual)} − ${F.rp(i.md)}`, F.rp(i.fee)), r('TTL Fee = Fee × Kg', `${F.rp(i.fee)} × ${kg}`, F.rp(i.ttlFee))] : [r('Fee per Kg = Harga − Md', `${F.rp(i.harga)} − ${F.rp(i.md)}`, F.rp(i.fee)), r('TTL Fee = Fee × Kg', `${F.rp(i.fee)} × ${kg}`, F.rp(i.ttlFee))];
    return `<details class="rumus"><summary>Lihat hitungan</summary><dl>${r(`Total Kg = Jumlah ${K()} × Isi per ${K()} (Kg)`, `${F.num(i.jrg)} × ${F.num(i.isi)} Kg`, kg + ' Kg')}${r('Subtotal = Total Kg × Harga per Kg', `${kg} × ${F.rp(i.harga)}`, F.rp(i.hargaJual))}${H.lihatFee() ? fee.join('') : ''}${r('Stok Akhir = Stok Awal − Kg', `${F.num(i.stokAwal)} − ${kg}`, F.num(i.stokAkhir) + ' Kg')}</dl></details>`;
  }
  /** Stok kurang: jelaskan selisihnya dan beri jalan keluar, bukan sekadar menolak. */
  function kurangStok(x, i) {
    if (x.sisaStok >= 0 || minus()) return x.kg && x.fee < 0 && H.lihatFee() ? `<div class="soal rugi"><b>Harga di bawah modal.</b> Rugi ${F.rp(-x.ttlFee)} untuk barang ini.</div>` : '';
    const ada = Math.max(0, AJ.bulat(x.stok - x.lain)), jr = x.isi ? Math.floor(ada / x.isi + 1e-9) : 0, muat = x.langsung ? ada : jr;
    return `<div class="soal"><b>Stok kurang ${F.num(-x.sisaStok)} Kg.</b> Dibutuhkan ${F.num(x.kg + x.lain)} Kg, tersedia ${F.num(Math.max(0, x.stok))} Kg.<div>${muat > 0 ? btn('pas-stok', `Jual ${F.num(muat)} ${x.langsung ? 'Kg' : K()} saja`, { n: muat, id: String(i), k: 'kecil utama' }) : ''}${btn('stok-form', 'Catat barang masuk', { n: AJ.semua('Stok').some(s => s.tokoId === S.draf.tokoId && s.jenis === 'AWAL' && AJ.barangId(s) === x.barangId) ? 'MASUK' : 'AWAL', id: x.barangId, k: 'kecil' })}</div></div>`;
  }
  const hargaItem = (x, i) => x.harga ? `<span><b>${F.rp(x.harga)}</b> per Kg${!H.lihatFee() ? '' : x.md ? `<small>Modal (MD) ${F.rp(x.md)}, Fee ${F.rp(x.fee)}</small>` : '<small class="min">Modal (MD) belum diisi</small>'}</span>${btn('ubah-harga', 'Ubah harga', { id: String(i), k: 'kecil polos biru', i: 'pena' })}` : `<span class="min"><b>Harga belum ada</b></span>${btn('ubah-harga', 'Isi harga', { id: String(i), k: 'kecil utama' })}`;
  const ketItem = (x) => `<span class="stoknya ${x.sisaStok < 0 ? 'kurang' : ''}">${x.sisaStok < 0 ? `Stok kurang ${F.num(-x.sisaStok)} Kg (ada ${F.num(x.stok)} Kg)` : `Stok ${F.num(x.stok)} Kg${x.kg ? ', sisa ' + F.num(x.sisaStok) + ' Kg' : ''}`}</span>`;
  function kartuItem(x, i) {
    const num = (l, k, v) => isian(l, k + '-' + i, { angka: 'num', nilai: UI.isiNum(v), contoh: '0' });
    return `<article class="itemjual"><header><div><h3>${esc(x.nama)}</h3><div data-stok="${i}">${ketItem(x)}</div></div><button type="button" class="btn polos" data-aksi="buang-barang" data-i="${i}" aria-label="Hapus ${esc(x.nama)}">${ikon('tutup')}</button></header>
      <div class="hargaitem">${hargaItem(x, i)}</div>
      ${isiCepat(x, i)}<div class="medan ${x.langsung ? 'satu1' : ''}">${x.langsung ? num('Berat (Kg)', 'kg', x.kg) : `<div class="jumlah kecil"><button type="button" class="btn" data-aksi="tambah" data-i="${i}" data-n="-1" aria-label="Kurangi satu">${ikon('kurang')}</button>${isian('Jumlah ' + K(), 'jrg-' + i, { angka: 'num', nilai: UI.isiNum(x.jrg), contoh: '0' })}<button type="button" class="btn" data-aksi="tambah" data-i="${i}" data-n="1" aria-label="Tambah satu">${ikon('input')}</button></div>${num('Isi/' + K() + ' (Kg)', 'isi', x.isi)}`}</div>
      <button type="button" class="tautan" data-aksi="cara-berat" data-i="${i}" data-n="${x.langsung ? 0 : 1}">${x.langsung ? 'Hitung per ' + K() : 'Isi langsung Kg'}</button><div data-kurang="${i}">${kurangStok(x, i)}</div><footer data-sub="${i}">${subItem(x)}</footer></article>`;
  }
  const subItem = x => `<span>Total berat${x.langsung ? '' : `<small>${F.num(x.jrg)} ${K()} × ${F.num(x.isi)} Kg</small>`}<b>${F.num(x.kg)} Kg</b></span><span>Subtotal<small>${F.num(x.kg)} Kg × ${F.rp(x.harga)}</small><b>${F.rp(x.hargaJual)}</b></span>`;
  function tahap2(d, h) {
    const cari = barangAktif().length > 1 || !d.items.length;
    return h.items.map(kartuItem).join('') + (cari ? `<div class="tambahbarang ${d.items.length ? '' : 'kosongan'}">${d.items.length && !d.cariBuka ? btn('buka-cari', 'Tambah barang lain', { i: 'input', k: 'lebar putus2' }) : `${isian('Cari barang', 'cariBarang', { id: 'j-barang', contoh: 'Ketik nama barang', attr: 'role="combobox" aria-expanded="true" aria-controls="saranb"' })}<div id="saranb">${saranBarang('')}</div>`}</div>` : '') + (H.pemilik() ? btn('barang-form', 'Barang baru', { k: 'polos biru', i: 'input' }) : '');
  }

  /* ---------- tahap 3: pembayaran ---------- */
  const CARA = [['tunai', 'Tunai (Cash)', 'Lunas sekarang', 'bayar'], ['transfer', 'Transfer Bank', 'Dicek Toko A', 'transfer'], ['qris', 'QRIS', 'Pindai kode QR', 'qris'], ['giro', 'Cek/Giro', 'Dicairkan nanti', 'giro'], ['sebagian', 'Bayar sebagian', 'Sisanya jadi utang', 'sebagian'], ['utang', 'Utang', 'Bayar nanti', 'utang']];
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
  function tahap3(d, h) {
    if (d.ubah) return `<p class="catat">Pembayaran yang sudah tercatat tidak berubah. Tambah atau hapus pembayaran lewat rincian nota.</p>`;
    return `<div class="cara tiga">${CARA.map(c => `<button type="button" data-aksi="cara" data-n="${c[0]}" class="${d.cara === c[0] ? 'on' : ''}" aria-pressed="${d.cara === c[0]}">${ikon(c[3])}<span><b>${c[1]}</b><small>${c[2]}</small></span></button>`).join('')}</div><div id="galat-cara"></div>` +
      (d.cara === 'tunai' ? `<div id="wadahkembali">${kembali(h)}</div>` : d.cara === 'transfer' ? `<div class="rincibayar">${isiTrf(d)}${catatCek}</div>` : d.cara === 'qris' ? `<div class="rincibayar">${isiQris(d)}${catatCek}</div>` : d.cara === 'giro' ? `<div class="rincibayar">${isiGiro(d)}<p class="catat">Dihitung sebagai pembayaran setelah dicairkan.</p></div>`
        : d.cara === 'sebagian' ? `<div class="rincibayar"><p class="redup">Isi yang dibayar sekarang saja.</p><div class="baris2 rata">${uangIn('Tunai', 'cash')}${uangIn('Transfer Bank', 'trf')}${uangIn('QRIS', 'qris')}${uangIn('Cek/Giro', 'giro')}</div><div data-buka="trf" ${d.trf ? '' : 'hidden'}>${isiTrf(d)}</div><div data-buka="qris" ${d.qris ? '' : 'hidden'}>${isiQris(d)}</div><div data-buka="giro" ${d.giro ? '' : 'hidden'}>${isiGiro(d)}</div></div>` : '');
  }

  /* ---------- nota langsung ---------- */
  function pratinjau() {
    const d = S.draf, h = hitungDraf(), br = (l, v, k) => `<div class="${k || ''}"><dt>${l}</dt><dd>${v}</dd></div>`, isi = h.items.filter(i => i.kg);
    return `<div class="kop"><img src="img/logo.png" alt="ANUGRAH JAYA"><span>${d.ubah ? '<b>' + esc(d.kode) + '</b><br>' : ''}${esc(d.tokoId ? namaToko(d.tokoId) : 'Pilih toko')}<br>${F.hari(d.tanggal)}, ${F.tgl(d.tanggal)}</span></div>
      <p class="siapa ${d.nama.trim() ? '' : 'kosongan'}">${esc(d.nama.trim() || 'Nama pembeli')}</p>
      ${isi.length ? `<ul class="isinota">${isi.map(i => `<li><div><b>${esc(i.nama)}</b><span>${i.langsung ? '' : F.num(i.jrg) + ' ' + K() + ' × ' + F.num(i.isi) + ' Kg = '}${F.num(i.kg)} Kg × ${F.rp(i.harga)}</span></div><b>${F.rp(i.hargaJual)}</b></li>`).join('')}</ul>` : '<p class="notakosong">Barang yang dipilih muncul di sini</p>'}
      <div class="totalnota"><span>Total tagihan${h.kg ? ', ' + F.num(h.kg) + ' Kg' : ''}</span><b>${F.rp(h.hargaJual)}</b></div>
      <dl>${d.ubah ? br('Sudah dibayar', F.rp(h.bayar)) : ''}${h.b.cash ? br('Tunai', F.rp(h.b.cash)) : ''}${h.b.trf ? br('Transfer, menunggu dicek', F.rp(h.b.trf), 'tunda') : ''}${h.b.qris ? br('QRIS, menunggu dicek', F.rp(h.b.qris), 'tunda') : ''}${h.b.giro ? br('Cek/Giro, belum cair', F.rp(h.b.giro), 'tunda') : ''}${d.cara || d.ubah ? br('Sisa Sekarang', F.rp(Math.max(0, h.sisa)), h.sisa > 0 ? 'tebal' : '') : ''}${h.lama > 0 ? br('Sisa Nota Lama', F.rp(h.lama)) : ''}${h.lama > 0 && (d.cara || d.ubah) ? br('Total Sisa', F.rp(h.total), 'tebal') : ''}</dl>
      ${h.potong ? `<p class="feenota">Sudah termasuk potongan <b>${F.rp(h.potong)}</b></p>` : ''}${!H.lihatFee() ? '' : `<p class="feenota">TTL Fee <b class="${h.ttlFee < 0 ? 'min' : ''}">${F.rp(h.ttlFee)}</b><small>tidak ikut tercetak</small></p>`}`;
  }

  /* ---------- halaman ---------- */
  /** Ringkasan otomatis: istilah dan urutannya sama dengan kolom laporan. */
  function ringkas(h) {
    const d = S.draf, br = (l, v, k) => `<div class="${k || ''}"><dt>${l}</dt><dd>${v}</dd></div>`, ada = d.cara || d.ubah;
    return `<div class="besarnya"><span>Harga Jual</span><b>${F.rp(h.hargaJual)}</b><small>${h.kg ? F.num(h.kg) + ' Kg' : 'Belum ada barang'}${h.potong ? ', termasuk potongan ' + F.rp(h.potong) : ''}</small></div><dl>${br(d.ubah ? 'Sudah dibayar' : 'Dibayar', F.rp(h.bayar))}${br('Sisa Sekarang', F.rp(ada || !h.hargaJual ? Math.max(0, h.sisa) : h.hargaJual))}${br('Sisa Nota Lama', F.rp(h.lama), h.lama > 0 ? 'min' : '')}${br('Total Sisa', F.rp(ada ? h.total : h.lama + h.hargaJual), 'tebal')}${H.lihatFee() ? br('TTL Fee', F.rp(h.ttlFee), 'fee' + (h.ttlFee < 0 ? ' min' : '')) : ''}</dl>`;
  }
  /** Satu layar: pembeli dan barang di kiri, pembayaran di kanan. Di HP tersusun ke bawah dengan total menempel. */
  function halaman() {
    if (!S.draf || !S.draf.items || (!H.sa() && S.draf.tokoId !== S.user.tokoId)) S.draf = drafBaru();
    if (H.sa() && S.toko && S.draf.tokoId !== S.toko && !S.draf.ubah) S.draf = drafBaru();
    const d = S.draf; if (d.selesai) return selesai(d.selesai); d.tahap = 3; const h = hitungDraf();
    return `<form id="f-jual" class="kasir" autocomplete="off" novalidate><div class="kiri"><header class="kepala"><div><h1>${d.ubah ? 'Ubah ' + esc(d.kode) : 'Transaksi Baru'}</h1></div>${d.ubah ? btn('batal-ubah', 'Batal ubah', {}) : ''}</header>
      <section class="blok" id="tahap-1"><h2>Pembeli</h2>${tahap1(d)}</section>
      <section class="blok" id="tahap-2"><h2>Barang</h2>${tahap2(d, h)}</section></div>
      <aside class="bayarnya" aria-label="Pembayaran"><div id="ringkas" aria-live="polite">${ringkas(h)}</div>
      <section id="tahap-3"><h2>${d.ubah ? 'Pembayaran' : 'Cara bayar'}</h2>${tahap3(d, h)}</section>
      <details class="lain" ${d.catatan ? 'open' : ''}><summary>Tambah catatan</summary>${isian('Catatan', 'catatan', { nilai: d.catatan, maks: 300 })}</details>
      <footer class="aksijual"><button type="button" class="bartotal" data-aksi="lihat-pratinjau"><span id="bt">${barTotal(h)}</span><em>Lihat nota</em></button><button class="btn besar" name="cetak" value="1" title="F9">${ikon('cetak')}Simpan &amp; cetak</button><button class="btn besar utama" title="F8">${d.ubah ? 'Simpan perubahan' : 'Simpan'}</button></footer></aside></form>`;
  }
  const barTotal = h => `<small>Total</small><b>${F.rp(h.hargaJual)}</b>`;
  const selesai = s => `<div class="jual selesai">${ikon('cek')}<h1>${S.draf.ubah ? 'Perubahan tersimpan' : 'Transaksi tersimpan'}</h1>${s.antre ? '' : `<p class="nomor">${esc(s.kode)}</p>`}<p class="untuk">${esc(S.draf.nama)}, <b>${F.rp(s.jual)}</b></p>${s.antre ? '<p class="catat">Tersimpan di perangkat ini. Dikirim otomatis begitu internet kembali, dan nomor transaksi muncul saat itu.</p>' : s.dicek ? '<p class="catat">Pembayaran sudah masuk antrean cek Toko A. Hasilnya muncul di lonceng.</p>' : ''}<div class="tumpuk">${btn('jual-lagi', 'Transaksi baru', { k: 'besar utama', i: 'input' })}<div class="dua2">${btn('nota-cetak', 'Cetak nota', { k: 'besar', id: s.id, i: 'cetak' })}${btn('nota-wa', 'Kirim WhatsApp', { k: 'besar', id: s.id, i: 'wa' })}</div>${btn('nota', 'Lihat nota', { k: 'besar', id: s.id, i: 'laporan' })}${btn('buka', 'Selesai', { k: 'besar', n: 'beranda', i: 'rumah' })}</div></div>`;

  /* ---------- pembaruan langsung ---------- */
  const isiHtml = (s, v) => { const e = $(s); if (e) e.innerHTML = v; };
  let tundaDraf;
  function simpanDraf() { clearTimeout(tundaDraf); tundaDraf = setTimeout(() => { if (!S.user) return; const d = S.draf; if (d && d.items && !d.ubah && !d.selesai) Gudang.simpan('draf2:' + S.user.id, d); }, 200); }
  function segar() {
    if (!S.draf || !S.draf.items || S.draf.selesai) return;
    $$('.keliru').forEach(x => { x.classList.remove('keliru'); const g = $('.galatkecil', x); if (g) g.remove(); });
    const h = hitungDraf(); isiHtml('#pratinjau', pratinjau()); isiHtml('#bt', barTotal(h)); isiHtml('#ringkas', ringkas(h)); if (S.draf.cara === 'tunai' && (document.activeElement || {}).name !== 'terima') isiHtml('#wadahkembali', kembali(h)); isiHtml('#kembalian', kembalian()); if ($('#lapis #pratinjau2')) isiHtml('#pratinjau2', pratinjau());
    h.items.forEach((x, i) => { isiHtml(`[data-stok="${i}"]`, ketItem(x)); isiHtml(`[data-kurang="${i}"]`, kurangStok(x, i)); isiHtml(`[data-sub="${i}"]`, subItem(x)); }); $$('[data-buka]').forEach(x => { x.hidden = !S.draf[x.dataset.buka]; }); simpanDraf();
  }
  function tandai(nama, pesan) {
    if (/^harga-/.test(nama)) return aksi['ubah-harga']({ dataset: { id: nama.slice(6) } });
    const i = nama && $(`#f-jual [name="${nama}"]`), l = i && i.closest('.isian');
    $$('.galatkecil').forEach(x => x.remove()); $$('.keliru').forEach(x => x.classList.remove('keliru'));
    if (!l) { const g = $('#galat-cara'); if (g) { g.innerHTML = `<em class="galatkecil" role="alert">${esc(pesan)}</em>`; return; } return toast(pesan, 'gagal'); }
    const w = l.closest('.jumlah') || l; w.classList.add('keliru'); w.insertAdjacentHTML('beforeend', `<em class="galatkecil" role="alert">${esc(pesan)}</em>`); i.focus();
  }
  function keTahap(n) { const e = $('#tahap-' + n); if (e) e.scrollIntoView({ block: 'start', behavior: 'smooth' }); return true; }
  function pilihBarang(id) { const d = S.draf; d.items.push(itemBaru(id, d.tokoId)); d.cariBuka = 0; App.gambar(); const f = $(`#f-jual [name="jrg-${d.items.length - 1}"]`); if (f) f.focus(); }

  function ringkasYakin(h) {
    const d = S.draf, cara = d.ubah ? 'Sudah dibayar ' + F.rp(h.bayar) : [['Tunai', h.b.cash], ['Transfer', h.b.trf], ['QRIS', h.b.qris], ['Cek/Giro', h.b.giro]].filter(x => x[1]).map(x => x[0] + ' ' + F.rp(x[1])).join(', ') || 'Belum dibayar';
    return `<dl class="yakini"><div><dt>Pembeli</dt><dd>${esc(d.nama.trim())}</dd></div><div><dt>Barang</dt><dd>${h.items.map(i => esc(i.nama) + ' ' + F.num(i.kg) + ' Kg').join('<br>')}</dd></div><div class="tebal"><dt>Total tagihan</dt><dd>${F.rp(h.hargaJual)}</dd></div><div><dt>Pembayaran</dt><dd>${cara}</dd></div><div><dt>Dicatat sebagai utang</dt><dd>${F.rp(Math.max(0, h.sisa))}</dd></div></dl>${H.lihatFee() && h.items.some(i => i.fee < 0) ? '<p class="soal rugi"><b>Ada harga di bawah modal.</b> Pastikan memang disengaja.</p>' : ''}${h.items.some(i => i.sisaStok < 0) ? '<p class="soal"><b>Stok akan menjadi minus.</b></p>' : ''}`;
  }
  async function kirim(form, tombol) {
    const d = S.draf, cetak = tombol && tombol.name === 'cetak';
    const h = hitungDraf(); for (let t = 1; t <= 3; t++) { const s = salah(t, h); if (s) return tandai(...s); }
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
    pembeli(el) { S.draf.nama = AJ.ambil('Pelanggan', el.dataset.id).nama; $('#j-nama').value = S.draf.nama; isiHtml('#saran', saranPembeli()); segar(); { const f = $('#f-jual [name="jrg-0"]') || $('#j-barang'); if (f && matchMedia('(pointer:fine)').matches) f.focus(); } },
    'pel-baru'() { App.formPelanggan(S.draf.nama.trim(), S.draf.tokoId, n => { S.draf.nama = n; }); },
    'buka-cari'() { S.draf.cariBuka = 1; App.gambar(); $('#j-barang').focus(); }, 'pilih-barang'(el) { pilihBarang(el.dataset.id); },
    'buang-barang'(el) { S.draf.items.splice(+el.dataset.i, 1); App.gambar(); simpanDraf(); },
    'cara-berat'(el) { const i = it(el), kg = AJ.hitungNota(i).kg; i.langsung = +el.dataset.n; if (i.langsung) { i.isiLama = i.isi; i.isi = kg; i.jrg = kg ? 1 : 0; } else { i.isi = i.isiLama || itemBaru(i.barangId, S.draf.tokoId).isi; i.jrg = i.isi && kg ? AJ.bulat(kg / i.isi) : 0; if (i.jrg % 1) i.jrg = 0; } App.gambar(); simpanDraf(); },
    tambah(el) { const i = it(el); i.jrg = Math.max(0, AJ.bulat(i.jrg + +el.dataset.n)); $(`#f-jual [name="jrg-${el.dataset.i}"]`).value = UI.isiNum(i.jrg); segar(); },
    'pas-stok'(el) { const i = S.draf.items[+el.dataset.id], v = +el.dataset.n; if (i.langsung) { i.isi = v; i.jrg = v ? 1 : 0; } else i.jrg = v; App.gambar(); simpanDraf(); },
    'ubah-harga'(el) {
      const n = +el.dataset.id, i = S.draf.items[n], b = AJ.ambil('Barang', i.barangId) || {}, kg = (S.draf.modeFee || AJ.atur('modeFee')) === 'KG';
      dialog(i.harga ? 'Ubah harga' : 'Isi harga', `<form id="f-harga" data-i="${n}"><p><b>${esc(b.nama)}</b></p>${isian('Harga per Kg', 'harga', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(i.harga), contoh: '0', wajib: 1, fokus: 1 })}${H.lihatFee() ? isian(kg ? 'Modal per Kg (Md)' : 'Modal (Md)', 'md', { angka: 'uang', awal: 'Rp', nilai: UI.isiUang(i.md), contoh: '0' }) : '<input type="hidden" name="md" value="">'}<p class="hasil" id="h-hasil"></p>${H.pemilik() && kg ? `<label class="cek"><input type="checkbox" name="tetap" ${b.harga && b.md ? '' : 'checked'}><span><b>Simpan sebagai harga tetap</b><br>Terisi otomatis di penjualan berikutnya, untuk semua toko.</span></label>` : '<p class="redup">Hanya berlaku untuk nota ini.</p>'}<footer><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Pakai harga ini</button></footer></form>`);
      const f = $('#f-harga'), up = () => { const a = keAngka(f.harga.value), m = keAngka(f.md.value); const tp = b.harga > a && a ? `Potongan ${F.rp(b.harga - a)} per Kg dari harga tetap. ` : ''; $('#h-hasil').innerHTML = !H.lihatFee() ? tp || 'Harga tetap ' + F.rp(b.harga || 0) + ' per Kg.' : tp + (!kg ? '' : !a ? 'Isi harga untuk melihat Fee.' : `Fee per Kg <b class="${a < m ? 'min' : ''}">${F.rp(a - m)}</b>${a < m ? ', rugi' : ''}`); }; f.addEventListener('input', up); up();
    },
    kapasitas(el) {
      const i = it(el), k = +el.dataset.n; i.kap = k;
      if (isiKap(k)) { i.isi = isiKap(k); App.gambar(); simpanDraf(); const f = $(`#f-jual [name="jrg-${el.dataset.i}"]`); if (f && matchMedia('(pointer:fine)').matches) { f.focus(); f.select(); } return; }
      if (H.pemilik()) return App.formJerigen(k);
      App.gambar(); toast(`Isi jerigen ${k}L belum diatur pemilik. Ketik isinya dalam Kg.`, 'info'); const f = $(`#f-jual [name="isi-${el.dataset.i}"]`); if (f) { f.focus(); f.select(); }
    },
    cepat(el) { const i = it(el); i.isi = +el.dataset.n; i.kap = 0; $(`#f-jual [name="isi-${el.dataset.i}"]`).value = UI.isiNum(i.isi); $$('button', el.parentElement).forEach(b => b.setAttribute('aria-pressed', b === el)); segar(); },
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
    if (m) { const i = d.items[+m[2]]; if (m[1] === 'kg') { i.isi = v; i.jrg = v ? 1 : 0; } else i[m[1]] = v; if (m[1] === 'isi') { const kp = kapItem(i); $$('.kapasitas button[data-i="' + m[2] + '"]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === kp)); } if (m[1] === 'isi') $$('.cepat button[data-i="' + m[2] + '"]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === v)); } else d[el.name] = v;
    if (el.name === 'nama') isiHtml('#saran', saranPembeli()); segar(); return true;
  }
  /* Panah atas/bawah dan Enter pada pencarian pelanggan dan barang */
  document.addEventListener('keydown', e => {
    const k = { 'j-nama': '#saran', 'j-barang': '#saranb', 'q-cepat': '#hasil-q' }[e.target.id]; if (!k) return; const a = $$(k + ' [role=option]'); let i = a.findIndex(x => x.classList.contains('sorot2'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!a.length) return; e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a.forEach((x, j) => { x.classList.toggle('sorot2', j === i); x.setAttribute('aria-selected', j === i); }); a[i].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && (i >= 0 || (e.target.id !== 'j-nama' && a.length))) { e.preventDefault(); a[Math.max(0, i)].click(); }
  }, true);

  async function simpanHarga(f) {
    const n = +f.dataset.i, i = S.draf.items[n], harga = keAngka(f.harga.value), md = keAngka(f.md.value); if (!harga) throw new Error('Isi harga per Kg dulu.');
    const pakai = x => { x.harga = harga; x.md = md; };
    if (f.tetap && f.tetap.checked) { const b = AJ.ambil('Barang', i.barangId); await AJApi.api('barang.simpan', { id: b.id, nama: b.nama, harga, md, isi: b.isi, aktif: b.aktif }); S.draf.items.filter(x => x.barangId === i.barangId).forEach(pakai); toast('Harga tetap disimpan.'); } else pakai(i);
    tutup(); App.gambar(); simpanDraf();
  }
  H.input = halaman;
  window.Jual = { pakaiKap, aksi, simpanHarga, rumus, kirim, ketik, segar, simpanDraf, drafBaru, hitungDraf, pasang(x) { App = x; return window.Jual; } };
})();
