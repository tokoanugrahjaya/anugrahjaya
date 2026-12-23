/* Halaman kuitansi untuk pelanggan. Tanpa akun; hanya membaca satu kuitansi sesuai kunci di alamat. */
(function () {
  'use strict';
  const K = window.Kuitansi, isi = document.getElementById('isi'), URL_API = (window.AJ_CONFIG || {}).GAS_URL || '', kunci = location.hash.slice(1);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = (a, b, k) => `<div class="${k || ''}"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`;
  const skrip = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('Gagal memuat. Periksa internet Anda.')); document.head.append(s); });
  function batang(teks) { const b = K.code128(teks), L = K.lebar128(b); let x = 10, g = ''; b.forEach((v, i) => { if (!(i % 2)) g += `<rect x="${x}" width="${v}" height="44"/>`; x += v; }); return `<svg class="batang" viewBox="0 0 ${L + 20} 44" preserveAspectRatio="none" role="img" aria-label="Barcode ${esc(teks)}" shape-rendering="crispEdges">${g}</svg>`; }
  function gagal(teks, ulang) { isi.innerHTML = `<div class="tunggu"><img src="img/logo.png" alt="Anugrah Jaya 22" width="170" height="104"><h1>Kuitansi belum bisa dibuka</h1><p>${esc(teks)}</p>${ulang ? '<button type="button" id="ulang">Coba lagi</button>' : ''}</div>`; if (ulang) document.getElementById('ulang').onclick = buka; }
  function tampil(data) {
    data.tautan = location.href; const k = K.rapikan(data); document.title = k.judul.charAt(0) + k.judul.slice(1).toLowerCase() + ' ' + k.nomor;
    isi.innerHTML = `<article class="kw"><header><img src="img/logo.png" alt="${esc(k.perusahaan)}" width="150" height="92"><p><b>${esc(k.toko.nama)}</b>${k.toko.alamat ? '<br>' + esc(k.toko.alamat) : ''}${k.toko.telepon ? '<br>Telp. ' + esc(k.toko.telepon) : ''}</p></header>
      <h1>${k.judul.charAt(0) + k.judul.slice(1).toLowerCase()}</h1><p class="jumlah">${K.rp(k.jumlah)}</p><p class="kata">${esc(k.kata.charAt(0).toUpperCase() + k.kata.slice(1))}</p><p class="status ${k.totalSisa > 0 ? 'sisa' : k.tunggu ? 'cek' : 'lunas'}">${esc(k.status)}</p>
      <dl>${br('Nomor', k.nomor)}${br('Tanggal', k.tanggalKata)}${br(k.dari, k.nama)}</dl>
      ${k.items.length ? `<h2>Pembelian</h2><ul>${k.items.map(i => `<li><span><b>${esc(i.nama)}</b><small>${i.langsung ? '' : `${K.num(i.jrg)} ${esc(k.wadah)} x ${K.num(i.isi)} Kg = `}${K.num(i.kg)} Kg x ${K.rp(i.harga)}</small></span><b>${K.rp(i.jumlah)}</b></li>`).join('')}</ul>` : ''}
      <h2>Pembayaran</h2><dl>${k.rinci.map(x => br(x[0], K.rp(x[1]))).join('')}${br('Total sisa', K.rp(k.totalSisa), 'total')}</dl>
      <footer>${batang(k.nomor)}<p>${esc(k.nomor)}</p><p class="redup">Dicatat oleh ${esc(k.oleh)}</p></footer></article>
      <div class="aksi"><button type="button" id="simpan">Simpan PDF</button></div>`;
    const b = document.getElementById('simpan'); b.onclick = async () => {
      b.disabled = true; b.textContent = 'Menyiapkan…';
      try {
        if (!window.jspdf) await skrip('js/vendor/jspdf.umd.min.js'); if (!window.qrcode) await skrip('js/vendor/qrcode.js');
        const logo = await fetch('img/logo.png').then(r => r.blob()).then(x => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(x); }));
        const a = document.createElement('a'); a.href = URL.createObjectURL(K.pdf([data], 3, 1, logo).output('blob')); a.download = 'Kuitansi ' + k.nomor + '.pdf'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); b.textContent = 'Simpan PDF';
      } catch (e) { b.textContent = 'Gagal, coba lagi'; }
      b.disabled = false;
    };
  }
  async function buka() {
    if (!/^[0-9a-f]{32}$/.test(kunci)) return gagal('Tautannya tidak lengkap. Buka lagi dari pesan WhatsApp.');
    isi.innerHTML = '<div class="tunggu" role="status"><img src="img/logo.png" alt="Anugrah Jaya 22" width="170" height="104"><p>Membuka kuitansi…</p><i></i></div>';
    try {
      const r = await fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'kuitansi.lihat', data: { kunci } }) }).then(x => x.json());
      r.ok ? tampil(r.kuitansi) : gagal(r.pesan, r.kode === 'SERVER');
    } catch (e) { gagal('Periksa internet Anda, lalu coba lagi.', 1); }
  }
  addEventListener('hashchange', () => location.reload()); buka();
})();
