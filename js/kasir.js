/* KASIR: TRANSAKSI STOK KELUAR. Yang diketik hanya pelanggan, jumlah jerigen, dan uang yang dibayar. Sisanya dihitung sendiri. */
(function () {
  'use strict';
  const { F } = AJ, { $, $$, esc, ikon, isian, toast, yakin, keAngka } = UI, S = window.S, H = window.Hal, { btn, angka, tangki, kilo } = H, { kirimAman, Gudang, Antre, api } = AJApi;
  let App = {};
  const wadah = () => esc(AJ.atur('wadah')), sebutWadah = () => /^jrg$/i.test(AJ.atur('wadah')) ? 'jerigen' : wadah(), minus = () => AJ.atur('stokMinus') === '1';
  const barangAktif = () => AJ.semua('Barang').filter(b => b.aktif).sort((a, b) => a.nama < b.nama ? -1 : 1);
  const kunciDraf = () => 'draf3:' + S.user.id;

  /* ---------- draf ---------- */
  /** Harga dan MD diambil dari harga tetap. Bila belum diatur, dari penjualan terakhir barang itu di cabang ini. */
  function itemBaru(barangId, tokoId) {
    const b = AJ.ambil('Barang', barangId) || {}, hp = AJ.hargaPakai(tokoId, barangId); let k = null;
    AJ.hitung().nota.forEach(n => { if (n.tokoId === tokoId && (!k || n.dibuat > k.w)) { const i = n.items.find(x => x.barangId === barangId && !x.langsung) || n.items.find(x => x.barangId === barangId); if (i) k = { i, w: n.dibuat }; } });
    const d = k ? k.i : {}; return { barangId, jrg: 0, isi: (d.langsung ? 0 : d.isi) || b.isi || 0, harga: hp.harga || d.harga || 0, md: hp.md || d.md || 0 };
  }
  function drafBaru() { const tokoId = H.unit(), a = barangAktif(); return { cid: H.cid(), tokoId, tanggal: AJ.kini(), nama: '', items: a.length ? [itemBaru(a[0].id, tokoId)] : [], cash: 0, trf: 0, trfRef: '', bukti: '', giro: 0, giroNo: '', catatan: '' }; }
  const drafUbah = n => Object.assign(drafBaru(), { ubah: n.id, kode: n.kode, rev: n.rev, modeFee: n.modeFee, tokoId: n.tokoId, tanggal: n.tanggal, nama: n.nama, catatan: n.catatan, cash: n.cash, trf: n.trf, giro: n.giro, dulu: n.items.map(i => [i.barangId, i.kg]), items: n.items.map(i => ({ barangId: i.barangId, jrg: i.jrg, isi: i.isi, harga: i.harga, md: i.md })) });
  const cariPel = d => AJ.semua('Pelanggan').find(x => x.tokoId === d.tokoId && x.nama.toLowerCase() === d.nama.trim().toLowerCase());
  /** Seluruh angka nota dihitung di sini dengan rumus yang sama dengan server; tampilan hanya membaca hasilnya. */
  function hitungDraf() {
    const d = S.draf, items = d.items.map(i => Object.assign({}, i, AJ.hitungNota(Object.assign({ modeFee: d.modeFee || AJ.atur('modeFee') }, i)), { nama: (AJ.ambil('Barang', i.barangId) || {}).nama || 'Barang' })), butuh = {};
    items.forEach(i => { i.modal = Math.round(i.md * i.kg); i.stok = AJ.bulat(AJ.stokKini(d.tokoId, i.barangId) + (d.dulu || []).reduce((s, x) => s + (x[0] === i.barangId ? x[1] : 0), 0) - (butuh[i.barangId] || 0)); butuh[i.barangId] = AJ.bulat((butuh[i.barangId] || 0) + i.kg); i.akhir = AJ.bulat(i.stok - i.kg); });
    const jum = k => items.reduce((s, i) => s + i[k], 0), h = { items, kg: AJ.bulat(jum('kg')), jual: jum('hargaJual'), fee: jum('ttlFee'), modal: jum('modal') };
    h.awal = AJ.bulat([...new Set(items.map(i => i.barangId))].reduce((s, b) => s + items.find(i => i.barangId === b).stok, 0)); h.akhir = AJ.bulat(h.awal - h.kg);
    h.p = cariPel(d); h.lama = h.p ? AJ.hitung().pel.get(h.p.id).jalan : 0;
    if (d.ubah) { const n = AJ.hitung().notaId.get(d.ubah); if (n && h.p && n.pelangganId === h.p.id) h.lama = n.lama; }
    h.bayar = d.cash + d.trf + d.giro; h.sisa = Math.max(0, h.jual - h.bayar); h.lebih = h.jual ? Math.max(0, h.bayar - h.jual) : 0; h.total = h.lama + h.sisa; return h;
  }
  /** [nama isian, pesan] untuk kesalahan pertama, atau null bila siap disimpan. */
  function salah(h) {
    const d = S.draf; if (!d.nama.trim()) return ['nama', 'Pilih atau tulis nama pelanggan.'];
    if (!h.items.length) return ['', 'Belum ada barang yang dijual. Hubungi Administrator Pusat.'];
    for (let i = 0; i < h.items.length; i++) { const x = h.items[i]; if (H.lihatFee() && !x.md) return ['md-' + i, 'Isi MD, modal per Kg. Tanpa MD, Fee menjadi salah.']; if (!x.harga) return ['harga-' + i, 'Isi harga per Kg.']; if (!x.isi) return ['isi-' + i, 'Isi berat per ' + sebutWadah() + '.']; if (!x.jrg) return ['jrg-' + i, 'Isi jumlah ' + sebutWadah() + '.']; if (x.akhir < 0 && !minus()) return ['jrg-' + i, `Stok kurang ${F.num(-x.akhir)} Kg. Tersedia ${F.num(Math.max(0, x.stok))} Kg.`]; }
    return null;
  }

  /* ---------- bagian layar ---------- */
  function meter(h) { const kurang = h.items.some(i => i.akhir < 0); return `<header class="kepalapapan"><h2>Total stok keluar</h2>${ikon('paketkurang')}</header>${kilo(h.kg, 'raksasa')}${tangki(h.awal, h.kg)}<div class="ujung"><span>Stok awal<b>${F.num(h.awal)} Kg</b></span><span class="${kurang ? 'kurang' : ''}">${kurang ? 'Stok kurang' : 'Stok akhir'}<b>${F.num(kurang ? Math.min(...h.items.map(i => i.akhir)) : h.akhir)} Kg</b></span></div>`; }
  function hasil(h) {
    const satu = h.items.length === 1 ? h.items[0] : null, fee = H.lihatFee();
    return h.items.filter(i => i.akhir < 0).map(i => `<p class="kabar merah">${ikon('peringatan')}<span><b>Melebihi stok ${F.num(-i.akhir)} Kg</b> Tersedia ${F.num(Math.max(0, i.stok))} Kg${h.items.length > 1 ? ' ' + esc(i.nama) : ''}</span></p>`).join('') + angka([['Total Kg', F.num(h.kg) + ' Kg'], fee && satu && ['Fee per Kg', F.rp(satu.fee), satu.fee < 0 ? 'min' : ''], fee && ['Total Fee', F.rp(h.fee), h.fee < 0 ? 'min' : ''], ['Stok akhir', F.num(h.akhir) + ' Kg'], fee && ['Total modal', F.rp(h.modal)], ['Total harga jual', F.rp(h.jual), 'besar']]) + (fee && h.items.some(i => i.kg && i.harga && i.fee < 0) ? `<p class="kabar oranye">${ikon('peringatan')}<span>Harga jual di bawah modal</span></p>` : '');
  }
  const sisa = h => angka([['Sisa sekarang', F.rp(h.sisa)], ['Sisa nota lama', F.rp(h.lama)], ['Total sisa', F.rp(h.total), 'besar' + (h.total > 0 ? ' min' : '')]]);
  const bawah = h => `<b>${F.num(h.kg)} Kg</b><small>${F.rp(h.jual)}</small><small class="${h.sisa > 0 && h.jual ? 'min' : ''}">${h.lebih ? 'Lebih ' + F.rp(h.lebih) : h.jual && !h.sisa ? 'Lunas' : 'Sisa ' + F.rp(h.sisa)}</small>`;
  const pelToko = q => [...AJ.hitung().pel.values()].filter(c => c.p.tokoId === S.draf.tokoId && (!q || c.p.nama.toLowerCase().includes(q)));
  const barisPel = c => `<button type="button" data-aksi="k-pelanggan" data-id="${c.p.id}"><b>${esc(c.p.nama)}</b>${c.jalan > 0 ? `<small>sisa ${F.rp(c.jalan)}</small>` : ''}</button>`;
  /** Bagian pelengkap yang bisa dibuka-tutup: ikon, judul, keterangan, dan panah. */
  const kepalaLipat = (ik, judul, ket) => `<i class="bul">${ikon(ik)}</i><span class="kr"><b>${judul}</b><small>${ket}</small></span><i class="pnh">${ikon('bawah')}</i>`;
  const lipat = (ik, judul, ket, buka, isinya) => `<details class="lipatan" ${buka ? 'open' : ''}><summary>${kepalaLipat(ik, judul, ket)}</summary>${isinya}</details>`;
  /** Isi Daftar pelanggan: urut abjad, 50 nama sekali tampil supaya tetap ringan walau pelanggannya ratusan. */
  function isiDaftarPel(teks, n) {
    const q = teks.trim().toLowerCase(), a = pelToko(q).sort((x, y) => x.p.nama.toLowerCase() < y.p.nama.toLowerCase() ? -1 : 1);
    if (!a.length) return `<p class="redup">Tidak ada pelanggan bernama "${esc(teks.trim())}".</p>`;
    return `<p class="redup kecilkan">${a.length} pelanggan${q ? ' cocok' : ', urut abjad'}</p><div class="saran">${a.slice(0, n).map(barisPel).join('')}</div>${a.length > n ? `<button type="button" class="btn lebar" data-aksi="k-daftar-lagi" data-n="${n + 50}">Tampilkan lebih banyak</button>` : ''}`;
  }
  function saran() {
    const d = S.draf, q = d.nama.trim().toLowerCase(), pas = cariPel(d);
    if (pas) { const c = AJ.hitung().pel.get(pas.id); return `<p class="infopel ${c.jalan > 0 ? 'utang' : ''}">${ikon(c.jalan > 0 ? 'utang' : 'cek')}<span>${c.jalan > 0 ? `Sisa nota lama <b>${F.rp(c.jalan)}</b>` : c.lebih ? `Kelebihan bayar <b>${F.rp(c.lebih)}</b>` : 'Tidak ada sisa nota lama'}</span></p>`; }
    // Card hanya memuat beberapa nama supaya tingginya tetap; selengkapnya ada di Daftar pelanggan
    const semua = pelToko(q).sort((x, y) => x.akhir < y.akhir ? 1 : x.akhir > y.akhir ? -1 : x.p.nama < y.p.nama ? -1 : 1), a = semua.slice(0, q ? 4 : 3);
    return (a.length ? `${q ? '' : '<p class="redup kecilkan">Terakhir belanja</p>'}<div class="saran" role="group" aria-label="Pilih pelanggan">${a.map(barisPel).join('')}</div>` : '') + (q ? `<p class="redup">${semua.length > a.length ? `${semua.length - a.length} nama lain cocok, ada di Daftar pelanggan.` : a.length ? 'Bukan salah satu di atas? Tulis nama lengkapnya, tersimpan otomatis.' : 'Pelanggan baru, tersimpan otomatis bersama nota ini.'}</p>` : '');
  }
  function barang(x, i, banyak) {
    const seringan = [...new Set(AJ.hitung().nota.filter(n => n.tokoId === S.draf.tokoId).slice(-80).reverse().flatMap(n => n.items.filter(y => y.barangId === x.barangId && !y.langsung).map(y => y.isi)).concat([5, 18, 20].map(k => +AJ.atur('isi' + k)).filter(Boolean)))].slice(0, 4);
    return `<div class="muatan">${banyak ? `<header><label class="isian"><span>Barang ${S.draf.items.length > 1 ? i + 1 : ''}</span><select name="brg-${i}">${AJ.semua('Barang').filter(b => b.aktif || b.id === x.barangId).map(b => `<option value="${b.id}" ${b.id === x.barangId ? 'selected' : ''}>${esc(b.nama)} (stok ${F.num(AJ.stokKini(S.draf.tokoId, b.id))} Kg)</option>`).join('')}</select></label>${S.draf.items.length > 1 ? `<button type="button" class="kotakik" data-aksi="k-buang" data-n="${i}" aria-label="Hapus barang ${i + 1}">${ikon('tutup')}</button>` : ''}</header>` : ''}
      <div class="dua">${H.lihatFee() ? isian('MD per Kg', 'md-' + i, { angka: 'uang', awal: 'Rp.', nilai: UI.isiUang(x.md), contoh: '0' }) : ''}${isian('Harga per Kg', 'harga-' + i, { angka: 'uang', awal: 'Rp.', nilai: UI.isiUang(x.harga), contoh: '0' })}</div>
      ${H.admin() ? `<div data-tetap="${i}">${tetap(x, i)}</div>` : ''}
      <div class="duajrg">${isian(`Isi per ${sebutWadah()} (Kg)`, 'isi-' + i, { angka: 'num', nilai: UI.isiNum(x.isi), contoh: '0' })}<div class="tambahkurang"><button type="button" data-aksi="k-jrg" data-id="${i}" data-n="-1" aria-label="Kurangi satu ${sebutWadah()}">${ikon('kurang')}</button>${isian(`Jumlah ${sebutWadah()}`, 'jrg-' + i, { angka: 'num', nilai: UI.isiNum(x.jrg), contoh: '0' })}<button type="button" data-aksi="k-jrg" data-id="${i}" data-n="1" aria-label="Tambah satu ${sebutWadah()}">${ikon('input')}</button></div></div>
      ${seringan.length > 1 ? `<div class="seringan" role="group" aria-label="Isi yang sering dipakai">${seringan.map(v => `<button type="button" data-aksi="k-isi" data-id="${i}" data-n="${v}" aria-pressed="${v === x.isi}">${F.num(v)} Kg</button>`).join('')}</div>` : ''}</div>`;
  }
  /** Harga yang baru diketik boleh dijadikan harga tetap: di Toko Pusat menjadi harga Pusat, di cabang hanya untuk cabang itu. */
  const kePusat = () => S.draf.tokoId === H.pusatId();
  function tetap(x, i) { const h = AJ.hargaPakai(S.draf.tokoId, x.barangId), fee = H.lihatFee(); return AJ.ambil('Barang', x.barangId) && x.harga && (x.md || !fee) && (h.harga !== x.harga || (fee && h.md !== x.md)) && !S.draf.ubah && (H.sa() || !kePusat()) ? `<button type="button" class="tautan" data-aksi="k-tetap" data-n="${i}">Pakai harga ${fee ? 'dan MD ' : ''}ini untuk seterusnya</button>` : ''; }
  /** Cara bayar: satu kartu dibuka sekali tampil. Jumlah di kartu lain tetap tersimpan, jadi satu nota boleh dibayar campuran. */
  const CARA = [['cash', 'Cash', 'Tunai', 'bayar'], ['trf', 'Transfer', 'Bank / VA', 'transfer'], ['giro', 'Cek/Giro', 'Non Tunai', 'giro']];
  const caraKini = d => d.cara || (CARA.find(c => d[c[0]]) || CARA[0])[0];
  const uang = (d, c, tambahan) => `<div class="panelbayar" data-panel="${c[0]}" ${caraKini(d) === c[0] ? '' : 'hidden'}><div class="bayarbaris"><div>${isian(`Jumlah ${c[1]}`, c[0], { angka: 'uang', awal: 'Rp.', nilai: UI.isiUang(d[c[0]]), contoh: '0' })}</div><button type="button" class="btn kecil" data-aksi="k-lunas" data-n="${c[0]}" aria-label="Isi sisa tagihan ke ${c[1]}">Lunas</button></div>${tambahan}</div>`;
  function bayar(d) {
    if (d.ubah) return angka([['Cash', F.rp(d.cash)], ['Transfer', F.rp(d.trf)], ['Cek/Giro', F.rp(d.giro)]]) + '<p class="redup">Pembayaran yang sudah tercatat tidak berubah saat nota diubah.</p>';
    return `<p class="redup" id="k-caraket">Pilih cara bayar, boleh lebih dari satu</p><div class="carabayar" role="group" aria-labelledby="k-caraket">${CARA.map(c => `<button type="button" data-aksi="k-cara" data-n="${c[0]}" aria-pressed="${caraKini(d) === c[0]}" class="${d[c[0]] ? 'terisi' : ''}">${ikon(c[3])}<b>${c[1]}</b><small>${c[2]}</small><i>${ikon('cek')}</i></button>`).join('')}</div>` +
      uang(d, CARA[0], '') + uang(d, CARA[1], `<div data-buka="trf" ${d.trf ? '' : 'hidden'}><p class="redup">${kePusat() ? 'Langsung tercatat diterima.' : 'Dikonfirmasi oleh Pusat, tidak perlu ditunggu.'}</p><details class="lipatan" ${d.trfRef || d.bukti ? 'open' : ''}><summary>${kepalaLipat('transfer', 'Referensi atau foto bukti', 'Boleh kosong')}</summary>${isian('Nomor referensi', 'trfRef', { nilai: d.trfRef, maks: 60 })}<label class="unggah ${d.bukti ? 'ada' : ''}">${d.bukti ? `<img src="${d.bukti}" alt="">` : ikon('input')}<span><b>${d.bukti ? 'Foto sudah ada' : 'Foto bukti transfer'}</b><small>${d.bukti ? 'Ketuk untuk mengganti' : 'Struk atau tangkapan layar'}</small></span><input type="file" id="k-bukti" accept="image/*"></label></details></div>`) +
      uang(d, CARA[2], `<div data-buka="giro" ${d.giro ? '' : 'hidden'}><details class="lipatan" ${d.giroNo ? 'open' : ''}><summary>${kepalaLipat('giro', 'Nomor cek/giro', 'Boleh kosong')}</summary>${isian('Nomor cek/giro', 'giroNo', { nilai: d.giroNo, maks: 60 })}</details></div>`);
  }
  /** Menyamakan kartu cara bayar dengan isi draf tanpa menggambar ulang isian yang sedang diketik. */
  function segarCara() {
    const d = S.draf, k = caraKini(d);
    CARA.forEach(c => { const b = $(`.carabayar [data-n="${c[0]}"]`), p = $(`[data-panel="${c[0]}"]`); if (!b) return; b.setAttribute('aria-pressed', c[0] === k); b.classList.toggle('terisi', !!d[c[0]]); p.hidden = c[0] !== k; });
  }
  function halaman() {
    const d0 = S.draf; if (!d0 || !d0.items || (!d0.ubah && d0.tokoId !== H.unit())) S.draf = drafBaru();
    const d = S.draf; if (d.selesai) return selesai(d); const h = hitungDraf(), banyak = barangAktif().length > 1 || d.items.length > 1;
    return `<form id="f-kasir" class="kasir" autocomplete="off" novalidate><header class="judul"><button type="button" class="kotakik" data-aksi="k-keluar" aria-label="${d.ubah ? 'Batal mengubah' : 'Kembali'}">${ikon('kiri')}</button><h1>${d.ubah ? 'Ubah nota ' + esc(d.kode) : 'Transaksi stok keluar'}</h1></header>
      <div class="kolom k1"><section class="papan meter" id="k-meter" aria-live="polite">${meter(h)}</section>
      <section class="bagian"><div class="kepalabagian"><h2>Pelanggan</h2>${UI.tgl(d.tanggal, { nama: 'tanggal', id: 'k-tgl', maks: AJ.kini(), k: 'tanggal', aria: 'Tanggal ' + F.tglPjg(d.tanggal) + ', ketuk untuk mengubah' })}</div>${isian('Nama pelanggan', 'nama', { id: 'k-nama', nilai: d.nama, maks: 80, contoh: 'Tulis nama pelanggan' })}<div id="k-saran">${saran()}</div><div class="tombolpel">${pelToko('').length ? `<button type="button" class="btn lebar" data-aksi="k-daftar">${ikon('pelanggan')}<span>Daftar pelanggan (${pelToko('').length})</span></button>` : ''}</div><p class="redup">${d.ubah ? 'Nomor nota tetap ' + esc(d.kode) : 'Nomor nota dibuat otomatis saat disimpan'}</p></section>
      </div><div class="kolom k2"><section class="bagian"><h2>Stok keluar</h2>${d.items.length ? d.items.map((x, i) => barang(x, i, banyak)).join('') : UI.kosong('Belum ada barang yang dijual.')}${banyak ? btn('k-tambah', 'Tambah barang lain', { i: 'input', k: 'lebar' }) : ''}</section>
      <section class="bagian hasil"><h2>Hitungan otomatis</h2><div id="k-hasil">${hasil(h)}</div></section>
      </div><div class="kolom k3"><section class="bagian"><h2>Pembayaran</h2>${bayar(d)}<div id="k-sisa" class="kotaksisa">${sisa(h)}</div></section>
      <section class="bagian lipat">${lipat('catatan', 'Catatan', 'Boleh kosong, ikut tersimpan di nota', d.catatan, `<label class="isian"><span class="sr">Catatan</span><textarea name="catatan" rows="3" maxlength="300" placeholder="Contoh: dikirim sore, titip di gudang">${esc(d.catatan || '')}</textarea></label>`)}</section>
      <footer class="aksibawah"><span id="k-bawah">${bawah(h)}</span><button class="btn merah">${d.ubah ? '' : UI.ikon('kartu')}<span>${d.ubah ? 'Simpan perubahan' : 'Bayar &amp; Simpan'}</span></button></footer></div></form>`;
  }
  const selesai = d => { const s = d.selesai; return `<div class="beres"><i>${ikon('cek')}</i><h1>${d.ubah ? 'Perubahan tersimpan' : 'Stok keluar tercatat'}</h1>${kilo(s.kg, 'raksasa')}<p>${esc(d.nama.trim())}, ${s.antre ? 'nomor nota menyusul' : 'nota ' + esc(s.kode)}</p>${angka([['Total harga jual', F.rp(s.jual)], ['Dibayar', F.rp(s.bayar)], ['Total sisa', F.rp(s.total), s.total > 0 ? 'min' : '']])}${s.antre ? `<p class="kabar oranye">${ikon('jam')}<span>Tersimpan di perangkat ini. Terkirim sendiri saat internet kembali.</span></p>` : s.trf ? `<p class="redup">Transfer ${F.rp(s.trf)} ${kePusat() ? 'langsung tercatat diterima' : 'sudah masuk daftar konfirmasi Pusat'}.</p>` : ''}<div class="tumpuk">${btn('k-lagi', 'Transaksi baru', { i: 'input', k: 'merah lebar' })}<div class="dua">${btn('kw-form', 'Cetak kuitansi', { id: s.id, i: 'cetak', k: 'utama' })}${btn('nota-wa', 'Kirim WhatsApp', { id: s.id, i: 'wa' })}</div><div class="dua">${btn('nota-cetak', 'Struk kecil', { id: s.id, i: 'cetak' })}${btn('nota-unduh', 'Unduh struk', { id: s.id, i: 'excel' })}</div>${btn('nota', 'Lihat nota', { id: s.id, k: 'lebar' })}</div></div>`; };

  /* ---------- pembaruan langsung ---------- */
  const isi = (s, v) => { const e = $(s); if (e) e.innerHTML = v; };
  let tunda;
  function simpanDraf() { clearTimeout(tunda); tunda = setTimeout(() => { const d = S.draf; if (S.user && d && !d.ubah && !d.selesai) Gudang.simpan(kunciDraf(), d); }, 200); }
  function segar() {
    $$('.keliru').forEach(x => { x.classList.remove('keliru'); const g = $('.galatkecil', x); if (g) g.remove(); }); const h = hitungDraf();
    isi('#k-meter', meter(h)); isi('#k-hasil', hasil(h)); isi('#k-sisa', sisa(h)); isi('#k-bawah', bawah(h)); $$('[data-buka]').forEach(e => { e.hidden = !S.draf[e.dataset.buka]; }); segarCara();
    $$('[data-tetap]').forEach(e => { e.innerHTML = tetap(S.draf.items[+e.dataset.tetap], +e.dataset.tetap); }); $$('[data-aksi="k-isi"]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === S.draf.items[+b.dataset.id].isi)); simpanDraf();
  }
  function tandai(nama, pesan) {
    const i = nama && $(`#f-kasir [name="${nama}"]`), l = i && i.closest('.isian'); if (!l) return toast(pesan, 'gagal');
    $$('.galatkecil').forEach(x => x.remove()); $$('.keliru').forEach(x => x.classList.remove('keliru')); l.classList.add('keliru'); l.insertAdjacentHTML('beforeend', `<em class="galatkecil" role="alert">${esc(pesan)}</em>`); i.focus(); l.scrollIntoView({ block: 'center' });
  }
  function ketik(el) {
    if (!el.form || el.form.id !== 'f-kasir' || !S.draf || !el.name) return false; const d = S.draf, [k, i] = el.name.split('-');
    if (i !== undefined && ['md', 'harga', 'isi', 'jrg'].includes(k)) d.items[+i][k] = keAngka(el.value);
    else if (['cash', 'trf', 'giro'].includes(k)) d[k] = keAngka(el.value);
    else if (['nama', 'trfRef', 'giroNo', 'catatan', 'tanggal'].includes(k)) { d[k] = el.value; if (k === 'nama') isi('#k-saran', saran()); }
    else return false; segar(); return true;
  }
  function ringkas(h) {
    const d = S.draf, lebih = h.lebih;
    return `${kilo(h.kg, 'raksasa')}<p class="tengah">${esc(d.nama.trim())}, ${F.tglPjg(d.tanggal)}</p>${angka([...h.items.map(i => [h.items.length > 1 ? esc(i.nama) : 'Muatan', `${F.num(i.jrg)} ${wadah()} × ${F.num(i.isi)} Kg`]), ['Total harga jual', F.rp(h.jual)], d.cash && ['Cash', F.rp(d.cash)], d.trf && ['Transfer', F.rp(d.trf)], d.giro && ['Cek/Giro', F.rp(d.giro)], ['Sisa sekarang', F.rp(h.sisa)], h.lama && ['Sisa nota lama', F.rp(h.lama)], ['Total sisa', F.rp(h.total), 'besar' + (h.total > 0 ? ' min' : '')]])}${lebih > 0 ? `<p class="kabar oranye">${ikon('peringatan')}<span>Pembayaran lebih ${F.rp(lebih)} dari nota ini. ${h.lama > 0 ? 'Kelebihannya tidak mengurangi sisa nota lama. Bila untuk membayar nota lama, kurangi angkanya di sini lalu catat di Pembayaran piutang.' : 'Kelebihannya dicatat terpisah sebagai kelebihan bayar.'}</span></p>` : ''}${H.lihatFee() && h.items.some(i => i.fee < 0) ? `<p class="kabar oranye">${ikon('peringatan')}<span>Harga jual di bawah modal</span></p>` : ''}${h.items.some(i => i.akhir < 0) ? `<p class="kabar oranye">${ikon('peringatan')}<span>Stok akan menjadi minus</span></p>` : ''}`;
  }
  async function kirim() {
    const d = S.draf, h = hitungDraf(), s = salah(h); if (s) return tandai(...s);
    if (!await yakin(d.ubah ? 'Simpan perubahan?' : 'Sudah benar?', '', 'Ya, simpan', { kelas: 'merah', html: ringkas(h) }) || S.draf !== d) return;
    const data = { tokoId: d.tokoId, tanggal: d.tanggal, pelangganId: h.p && !h.p.lokal ? h.p.id : '', pelangganNama: d.nama.trim(), catatan: d.catatan, lebih: h.lebih ? 1 : 0, items: d.items.map(i => ({ barangId: i.barangId, isi: i.isi, jrg: i.jrg, harga: i.harga, md: i.md })) }; let r;
    if (d.ubah) r = await api('trx.simpan', Object.assign(data, { id: d.ubah, rev: d.rev }));
    else { const b = []; if (d.cash) b.push({ metode: 'CASH', nominal: d.cash }); if (d.trf) b.push({ metode: 'TRANSFER', nominal: d.trf, referensi: d.trfRef.trim(), bukti: d.bukti }); if (d.giro) b.push({ metode: 'GIRO', nominal: d.giro, referensi: d.giroNo.trim() }); r = await kirimAman('trx.simpan', Object.assign(data, { cid: d.cid, bayar: b })); clearTimeout(tunda); Gudang.hapus(kunciDraf()); }
    d.selesai = { id: r.id, kode: r.kode, antre: r.antre, kg: h.kg, jual: h.jual, bayar: h.bayar, total: h.total, trf: d.ubah ? 0 : d.trf }; if (S.hal === 'kasir') { App.gambar(); scrollTo(0, 0); }
  }

  const aksi = {
    'k-daftar'() {
      const fokus = matchMedia('(pointer:fine)').matches;      // di HP papan ketik tidak langsung menutupi daftar
      UI.dialog('Daftar pelanggan', `<div class="cepat daftarpel"><label class="cari">${ikon('cari')}<input type="search" id="q-pel" ${fokus ? 'autofocus' : ''} autocomplete="off" placeholder="Cari nama pelanggan" aria-label="Cari nama pelanggan"></label><button type="button" class="btn lebar" data-aksi="k-baru">${ikon('input')}<span>Tambah pelanggan baru</span></button><div id="q-pel-hasil" aria-live="polite">${isiDaftarPel('', 50)}</div></div>`);
      $('#q-pel').oninput = e => { $('#q-pel-hasil').innerHTML = isiDaftarPel(e.target.value, 50); };
    },
    'k-daftar-lagi'(el) { $('#q-pel-hasil').innerHTML = isiDaftarPel($('#q-pel').value, +el.dataset.n); },
    'k-baru'() { const q = $('#q-pel'); UI.lompatPel(q ? q.value.trim() : cariPel(S.draf) ? '' : S.draf.nama.trim()); },
    'k-pelanggan'(el) { S.draf.nama = AJ.ambil('Pelanggan', el.dataset.id).nama; if ($('#q-pel')) UI.tutup(); $('#k-nama').value = S.draf.nama; isi('#k-saran', saran()); segar(); if (matchMedia('(pointer:fine)').matches) { const j = $('#f-kasir [name="jrg-0"]'); if (j) j.focus(); } },
    'k-jrg'(el) { const x = S.draf.items[+el.dataset.id]; x.jrg = Math.max(0, AJ.bulat(x.jrg + +el.dataset.n)); $(`#f-kasir [name="jrg-${el.dataset.id}"]`).value = UI.isiNum(x.jrg); segar(); },
    'k-isi'(el) { S.draf.items[+el.dataset.id].isi = +el.dataset.n; $(`#f-kasir [name="isi-${el.dataset.id}"]`).value = UI.isiNum(+el.dataset.n); segar(); },
    'k-cara'(el) { S.draf.cara = el.dataset.n; segar(); if (matchMedia('(pointer:fine)').matches) { const i = $(`#f-kasir [name="${el.dataset.n}"]`); i.focus(); i.select(); } },
    'k-lunas'(el) {
      const d = S.draf, k = el.dataset.n, h = hitungDraf(), lain = CARA.filter(c => c[0] !== k && d[c[0]]); if (!h.jual) return toast('Isi jumlah stok keluar dulu.', 'info');
      let v = Math.max(0, h.jual - (h.bayar - d[k]));
      // Salah pilih kartu: nota sudah lunas lewat satu cara lain, jadi jumlahnya dipindah ke cara yang baru dipilih
      if (!v && lain.length === 1) { const l = lain[0]; v = h.jual; d[l[0]] = 0; $(`#f-kasir [name="${l[0]}"]`).value = ''; toast(`Dipindah dari ${l[1]} ke ${CARA.find(c => c[0] === k)[1]}.`, 'info'); }
      d[k] = v; $(`#f-kasir [name="${k}"]`).value = UI.isiUang(v); segar();
    },
    'k-tambah'() { const d = S.draf, ada = d.items.map(i => i.barangId), b = barangAktif().find(x => !ada.includes(x.id)) || barangAktif()[0]; d.items.push(itemBaru(b.id, d.tokoId)); App.gambar(); simpanDraf(); },
    'k-buang'(el) { S.draf.items.splice(+el.dataset.n, 1); App.gambar(); simpanDraf(); },
    async 'k-tetap'(el) {
      const d = S.draf, x = d.items[+el.dataset.n], b = AJ.ambil('Barang', x.barangId), p = kePusat(), fee = H.lihatFee(); if (!await yakin('Jadikan harga tetap?', `${b.nama}: harga ${F.rp(x.harga)}${fee ? ' dan MD ' + F.rp(x.md) : ''} per Kg akan terisi sendiri di kasir ${p ? 'Toko Pusat dan cabang yang belum mengisi harga sendiri' : UI.namaToko(d.tokoId)}.`, 'Ya, pakai', { kelas: 'utama' })) return;
      UI.sibuk(null, async () => { await (p ? api('barang.simpan', { id: b.id, nama: b.nama, harga: x.harga, md: x.md, isi: b.isi, aktif: b.aktif }) : api('harga.cabang', { tokoId: d.tokoId, barangId: b.id, harga: x.harga, md: x.md })); toast('Harga tetap disimpan.'); });
    },
    'k-keluar'() { const d = S.draf; if (d && d.ubah) { S.draf = null; history.length > 1 ? history.back() : (location.hash = '#/riwayat'); } else location.hash = '#/beranda'; },
    'k-lagi'() { S.draf = null; if (H.pusat()) return void (location.hash = '#/riwayat'); App.gambar(); scrollTo(0, 0); },
    'nota-ubah'(el) { const n = AJ.hitung().notaId.get(el.dataset.id); UI.tutup(); S.draf = drafUbah(n); if (S.hal === 'kasir') App.gambar(); else location.hash = '#/kasir'; }
  };
  window.Kasir = { halaman, ketik, kirim, aksi, simpanDraf, kunciDraf, itemBaru, segar, pasang(a) { App = a; } };
})();
