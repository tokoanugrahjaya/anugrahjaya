/* Komponen tampilan yang dipakai semua halaman. */
(function () {
  'use strict';
  const { F, ST } = AJ;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const P = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    input: '<path d="M12 5v14M5 12h14"/>', data: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    stok: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    bayar: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    piutang: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.5 3.5 0 010 6.4M18.5 15c1.7.9 2.7 2.6 3 5"/>',
    verifikasi: '<path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    laporan: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', harian: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    bulanan: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', tahunan: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
    atur: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4L5.3 5.3"/>',
    rumah: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', transfer: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M9.5 10h5l-2-2M14.5 14h-5l2 2"/>',
    qris: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5M20 14v6h-6v-2.5"/>', sebagian: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/>',
    masuk: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5M4 15v5h16v-5"/>', utang: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>',
    wa: '<path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-3.8-1z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.7-2-1-1 .9a4.5 4.5 0 01-1.7-1.7l.9-1-1-2z"/>',
    lonceng: '<path d="M6 16V10.5a6 6 0 0112 0V16l1.5 2h-15z"/><path d="M10 21h4"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', tutup: '<path d="M6 6l12 12M18 6L6 18"/>',
    keluar: '<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>', kiri: '<path d="M15 5l-7 7 7 7"/>', kanan: '<path d="M9 5l7 7-7 7"/>', cari: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    excel: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4 20h16"/>', cetak: '<path d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z"/>', kunci: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    bawah: '<path d="M6 9l6 6 6-6"/>', kurang: '<path d="M5 12h14"/>', matatutup: '<path d="M4 4l16 16M9.9 5.8A9.7 9.7 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 01-3 3.7M6.5 7.5A16 16 0 002.5 12S6 18.5 12 18.5a9.6 9.6 0 004-.9M10 10.1a2.8 2.8 0 003.9 3.9"/>',
    mata: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', cek: '<path d="M5 12.5l4.5 4.5L19 7"/>', toko: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0zM10 20v-5h4v5"/>'
  };
  const ikon = n => `<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- badge ---------- */
  const WARNA = {
    [ST.CASH]: 'hijau', [ST.TUNGGU]: 'kuning', [ST.MASUK]: 'hijau', [ST.BELUM]: 'merah', [ST.PERIKSA]: 'oranye',
    [ST.GIRO]: 'kuning', [ST.CAIR]: 'hijau', [ST.TOLAK]: 'merah', LUNAS: 'hijau', SEBAGIAN: 'oranye', 'BELUM BAYAR': 'merah', AKTIF: 'hijau', NONAKTIF: 'abu'
  };
  const JUDUL = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  const badge = s => `<span class="badge ${WARNA[s] || 'abu'}">${esc(JUDUL(s))}</span>`;
  const statusNota = n => n.sisa <= 0 ? 'LUNAS' : n.sisa < n.hargaJual ? 'SEBAGIAN' : 'BELUM BAYAR';
  const METODE = { CASH: 'Cash', TRANSFER: 'Transfer', GIRO: 'Cek/Giro', QRIS: 'QRIS' }, metode = b => METODE[b.bank === 'QRIS' ? 'QRIS' : b.metode];

  /* ---------- 20 kolom sesuai FORMAT LAPORAN PENJUALAN.xlsx ---------- */
  const KOLOM = [
    { k: 'Md', v: n => n.md, t: 'uang' }, { k: 'Fee', v: n => n.fee, t: 'uang' }, { k: 'TTL Fee', v: n => n.ttlFee, t: 'uang', jum: 'fee' },
    { k: 'Hari', v: n => F.hari(n.tanggal), t: 'teks' }, { k: 'Tanggal', v: n => n.tanggal, t: 'tgl' }, { k: 'No', v: (n, i) => i + 1, t: 'no' }, { k: 'Nama', v: n => n.nama, t: 'nama' },
    { k: 'Stok Awal', v: n => n.stokAwal, t: 'kg' }, { k: 'Isi/', v: n => n.isi, t: 'num' }, { k: 'Jrg', v: n => n.jrg, t: 'num' }, { k: 'Kg', v: n => n.kg, t: 'kg', jum: 'kg' }, { k: 'Stok Akhir', v: n => n.stokAkhir, t: 'kg' },
    { k: 'Harga', v: n => n.harga, t: 'uang' }, { k: 'Harga Jual', v: n => n.hargaJual, t: 'uang', jum: 'jual' },
    { k: 'Bayar/Cash', v: n => n.cash, t: 'uang', jum: 'cash' }, { k: 'Transfert', v: n => n.trf, t: 'uang', jum: 'trf', kecil: n => n.trfTunggu || n.trfBelum }, { k: 'Cek/Giro', v: n => n.giro, t: 'uang', jum: 'giro', kecil: n => n.giroTunggu },
    { k: 'Sisa Sekarang', v: n => n.sisa, t: 'uang', jum: 'sisa' }, { k: 'Sisa Nota Lama', v: n => n.lama, t: 'uang' }, { k: 'Total Sisa', v: n => n.totalSisa, t: 'uang' }
  ];
  const fmt = (t, v) => t === 'uang' ? F.rp(v) : t === 'kg' ? F.kg(v) : t === 'num' ? F.num(v) : t === 'tgl' ? F.tgl(v) : v;
  function tabelNota(a, o) {
    o = o || {};
    const r = AJ.rekapNota(o.semua || a), mulai = o.mulai ? o.semua.slice(0, o.mulai).reduce((s, n) => s + n.items.length, 0) : 0, brg = AJ.banyakBarang();
    if (!a.length) return kosong(o.kosong || 'Belum ada penjualan pada periode ini.', o.ajak);
    return `<div class="tabel" data-gulir="nota"><table class="nota"><thead><tr>${KOLOM.map(k => `<th class="${k.t}">${k.k}</th>`).join('')}${brg ? '<th>Barang</th>' : ''}${o.toko ? '<th>Toko</th>' : ''}<th>Kode</th><th>Status</th></tr></thead><tbody>${a.flatMap(AJ.barisNota).map((n, i) =>
      `<tr data-aksi="nota" data-id="${n.id}" tabindex="0">${KOLOM.map(k => {
        const v = k.v(n, i + mulai), kc = k.kecil && k.kecil(n);
        return `<td class="${k.t}${k.k === 'Total Sisa' && v > 0 ? ' utang' : ''}">${esc(fmt(k.t, v))}${kc ? `<small title="Belum dihitung sebagai pembayaran">menunggu ${F.rp(kc)}</small>` : ''}</td>`;
      }).join('')}${brg ? `<td>${esc(n.namaBarang)}</td>` : ''}${o.toko ? `<td>${esc(namaToko(n.tokoId))}</td>` : ''}<td>${esc(n.kode)}</td><td>${badge(statusNota(n))}</td></tr>`).join('')}</tbody>
      <tfoot><tr>${KOLOM.map((k, i) => `<td class="${k.t}">${k.jum ? fmt(k.t, r[k.jum]) : i === 6 ? 'TOTAL' : ''}</td>`).join('')}${brg ? '<td></td>' : ''}${o.toko ? '<td></td>' : ''}<td></td><td></td></tr></tfoot></table></div>`;
  }
  const namaToko = id => (AJ.ambil('Toko', id) || {}).nama || '-';
  const kosong = (t, ajak) => `<div class="kosong"><p>${esc(t)}</p>${ajak || ''}</div>`;
  const tabel = (kepala, baris, o) => baris.length
    ? `<div class="tabel${o && o.kartu ? ' kartuhp' : ''}" data-gulir="${(o && o.id) || 't'}"><table><thead><tr>${kepala.map(k => `<th class="${k[1] || ''}">${k[0]}</th>`).join('')}</tr></thead><tbody>${baris.map(b => `<tr${b.attr || ''}>${b.sel.map((s, i) => `<td class="${kepala[i][1] || ''}" data-l="${kepala[i][0]}">${s}</td>`).join('')}</tr>`).join('')}</tbody>${o && o.kaki ? `<tfoot><tr>${o.kaki.map((s, i) => `<td class="${kepala[i][1] || ''}" data-l="${kepala[i][0]}">${s}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`
    : kosong((o && o.kosong) || 'Belum ada data.', o && o.ajak);
  const kartu = (judul, nilai, o) => { o = o || {}; return `<div class="stat ${o.kelas || ''}"><span>${esc(judul)}</span><b title="${esc(o.penuh || nilai)}">${esc(nilai)}</b>${o.ket ? `<small>${esc(o.ket)}</small>` : ''}</div>`; };
  const PER = 50;
  function halaman(a, hal) { const n = Math.max(1, Math.ceil(a.length / PER)); hal = Math.min(Math.max(1, hal || 1), n); return { hal, n, isi: a.slice((hal - 1) * PER, hal * PER), mulai: (hal - 1) * PER, total: a.length }; }
  const pager = p => p.n < 2 ? '' : `<div class="pager"><button class="btn" data-aksi="hal" data-n="${p.hal - 1}" ${p.hal < 2 ? 'disabled' : ''} aria-label="Halaman sebelumnya">${ikon('kiri')}</button><span>Halaman ${p.hal} dari ${p.n} (${p.total} baris)</span><button class="btn" data-aksi="hal" data-n="${p.hal + 1}" ${p.hal >= p.n ? 'disabled' : ''} aria-label="Halaman berikutnya">${ikon('kanan')}</button></div>`;

  /* ---------- dialog & toast ---------- */
  let fokusAsal = null;
  function dialog(judul, isi, o) {
    o = o || {};
    if (!$('#lapis').innerHTML) fokusAsal = document.activeElement;
    $('#lapis').innerHTML = `<div class="tirai" ${o.wajib ? '' : 'data-aksi="tutup-tirai"'}><div class="dialog ${o.lebar ? 'lebar' : ''}" role="dialog" aria-modal="true" aria-label="${esc(judul)}"><header><h2>${esc(judul)}</h2>${o.wajib ? '' : `<button class="btn polos" data-aksi="tutup" aria-label="Tutup">${ikon('tutup')}</button>`}</header><div class="isi">${isi}</div></div></div>`;
    document.body.classList.add('ada-dialog');
    dialog.buka = o.buka || null;
    const f = $('#lapis [autofocus]') || $('#lapis .dialog button'); if (f) f.focus();
  }
  function tutup() { $('#lapis').innerHTML = ''; dialog.buka = null; document.body.classList.remove('ada-dialog'); if (fokusAsal && fokusAsal.isConnected) fokusAsal.focus(); }
  function yakin(judul, teks, tombol, o) {
    o = o || {};
    return new Promise(ok => {
      dialog(judul, `<form id="f-yakin">${teks ? `<p>${esc(teks)}</p>` : ''}${o.html || ''}${o.alasan ? `<label class="isian"><span>${esc(o.alasan)}</span><textarea name="alasan" rows="3" maxlength="300" ${o.wajibIsi === false ? '' : 'required'} autofocus></textarea></label>` : ''}<footer><button type="button" class="btn" id="tdk">Batal</button><button class="btn ${o.kelas || 'bahaya'}" ${o.alasan ? '' : 'autofocus'}>${esc(tombol)}</button></footer></form>`);
      $('#tdk').onclick = () => { tutup(); ok(null); };
      $('#f-yakin').onsubmit = e => { e.preventDefault(); const a = o.alasan ? e.target.alasan.value.trim() : 'ya'; if (o.alasan && o.wajibIsi !== false && !a) return; tutup(); ok(a || ' '); };
    });
  }
  function toast(t, jenis, aksi) {
    const e = document.createElement('div'); e.className = 'roti ' + (jenis || 'ok'); e.textContent = t;
    if (aksi) { e.classList.add('klik'); e.onclick = () => { e.remove(); aksi(); }; }
    $('#toast').append(e); setTimeout(() => e.classList.add('pergi'), jenis === 'gagal' || aksi ? 6500 : 3200); setTimeout(() => e.remove(), jenis === 'gagal' || aksi ? 6900 : 3600);
  }
  async function sibuk(btn, fn) {
    if (btn && btn.disabled) return; if (btn) { btn.disabled = true; btn.classList.add('muat'); }
    try { return await fn(); } catch (e) { if (e.kode !== 'SESI') toast(e.message, 'gagal'); return null; } finally { if (btn) { btn.disabled = false; btn.classList.remove('muat'); } }
  }

  /* ---------- isian angka ---------- */
  const keAngka = s => { s = String(s ?? '').trim(); if (!s) return 0; return Number(s.replace(/\./g, '').replace(',', '.')) || 0; };
  const isiUang = n => n ? Math.round(n).toLocaleString('id-ID') : '';
  const isiNum = n => n ? n.toLocaleString('id-ID', { maximumFractionDigits: 3 }) : '';
  document.addEventListener('input', e => {
    const el = e.target;
    if (!el.dataset || !el.dataset.angka) return;
    const ekor = el.value.length - el.selectionEnd;
    let s = el.value.replace(el.dataset.angka === 'uang' ? /[^\d]/g : /[^\d,]/g, '');
    if (el.dataset.angka !== 'uang') { const i = s.indexOf(','); if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/,/g, '').slice(0, 3); }
    const [b, d] = s.split(',');
    el.value = b.replace(/^0+(?=\d)/, '').slice(0, 13).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d !== undefined ? ',' + d : '');
    const p = Math.max(0, el.value.length - ekor); try { el.setSelectionRange(p, p); } catch (x) { /* tipe isian tanpa seleksi */ }
  }, true);
  /** Isian tanggal: nilai disimpan tersembunyi, tombolnya membuka kalender aplikasi. */
  const tgl = (nilai, o) => `<span class="isitgl"><input type="hidden" ${o.nama ? `name="${o.nama}"` : ''} ${o.id ? `id="${o.id}"` : ''} ${o.k ? `data-k="${o.k}"` : ''} data-maks="${o.maks || ''}" value="${esc(nilai || '')}"><button type="button" ${o.id ? `id="${o.id}-b"` : ''} data-aksi="kalender" aria-haspopup="dialog" aria-expanded="false" ${o.aria ? `aria-label="${o.aria}"` : ''}>${ikon('harian')}<span>${nilai ? F.tglPjg(nilai) : 'Pilih tanggal'}</span></button></span>`;
  const unggah = (ada, atr) => `<label class="unggah">${ikon('masuk')}<span><b>${ada ? 'Ganti foto bukti transfer' : 'Tambah foto bukti transfer'}</b><small>Foto struk atau tangkapan layar</small></span><input type="file" ${atr} accept="image/*"></label>`;
  const isian = (label, nama, o) => {
    o = o || {};
    if (o.tipe === 'date') return `<label class="isian ${o.kelas || ''}"><span>${label}</span>${tgl(o.nilai, { nama, id: o.id, maks: o.bebas ? '' : AJ.kini() })}</label>`;
    const rahasia = o.tipe === 'password';
    const a = `name="${nama}" ${o.id ? `id="${o.id}"` : ''} ${o.wajib ? 'required' : ''} ${o.fokus ? 'autofocus' : ''} ${o.attr || ''}`;
    const el = o.pilih ? `<select ${a}>${o.pilih.map(p => `<option value="${esc(p[0])}" ${String(p[0]) === String(o.nilai ?? '') ? 'selected' : ''}>${esc(p[1])}</option>`).join('')}</select>`
      : `<input ${a} type="${o.tipe || 'text'}" value="${esc(o.nilai ?? '')}" ${o.angka ? `data-angka="${o.angka}" inputmode="${o.angka === 'uang' ? 'numeric' : 'decimal'}"` : ''} placeholder="${esc(o.contoh || '')}" autocomplete="${o.auto || 'off'}" maxlength="${o.maks || 100}">`;
    return `<label class="isian ${rahasia ? 'rahasia' : ''} ${o.kelas || ''}"><span>${label}</span>${o.awal ? `<i>${o.awal}</i>` : ''}${el}${rahasia ? `<button type="button" class="intip" data-aksi="intip" aria-label="Tampilkan kata sandi" aria-pressed="false">${ikon('mata')}</button>` : ''}${o.ket ? `<small>${o.ket}</small>` : ''}</label>`;
  };

  /* ---------- gambar bukti: diperkecil di HP sebelum dikirim ---------- */
  function kecilkan(file) {
    return new Promise((ok, no) => {
      if (!/^image\//.test(file.type)) return no(new Error('Bukti transfer harus berupa gambar.'));
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => { const s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.75)); };
      im.onerror = () => { URL.revokeObjectURL(u); no(new Error('Gambar tidak dapat dibaca.')); }; im.src = u;
    });
  }

  /* ---------- grafik SVG ---------- */
  function sumbu(maks) { if (maks <= 0) return [0, 1]; const p = Math.pow(10, Math.floor(Math.log10(maks))), l = [1, 2, 2.5, 5, 10].find(x => x * p >= maks / 4 * 1) * p; const s = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5].map(x => x * p).find(x => maks / x <= 4.01) || l; const a = []; for (let v = 0; v < maks + s * 0.999; v += s) a.push(v); return a; }
  /** o: {label[], judul[], seri:[{nama,warna,nilai[]}], bentuk:'batang'|'garis', fmt, fmtPenuh} */
  function grafik(o) {
    const L = 640, T = 230, ki = 62, ka = 8, at = 10, bw = 26, n = o.label.length, dalam = L - ki - ka, tinggi = T - at - bw;
    const semua = o.seri.flatMap(s => s.nilai);
    if (!semua.some(v => v)) return kosong('Belum ada data untuk grafik ini.');
    const min0 = Math.min(0, ...semua), tik = sumbu(Math.max(...semua, 1)), maks = tik[tik.length - 1], y = v => at + tinggi - (v - min0) / (maks - min0) * tinggi, w = dalam / n;
    let g = tik.map(v => `<line x1="${ki}" x2="${L - ka}" y1="${y(v)}" y2="${y(v)}" class="${v ? 'kisi' : 'dasar'}"/><text x="${ki - 8}" y="${y(v) + 4}" text-anchor="end">${o.fmt(v)}</text>`).join('');
    const tiap = Math.ceil(n / 12);
    g += o.label.map((l, i) => i % tiap ? '' : `<text x="${ki + w * (i + 0.5)}" y="${T - 8}" text-anchor="middle">${esc(l)}</text>`).join('');
    if (o.bentuk === 'garis') o.seri.forEach(s => {
      const pt = s.nilai.map((v, i) => v === null ? null : [ki + w * (i + 0.5), y(v)]).filter(Boolean); if (!pt.length) return;
      g += `<path d="M${pt.map(p => p.map(x => x.toFixed(1)).join(',')).join('L')}" fill="none" stroke="${s.warna}" stroke-width="2" stroke-linejoin="round"/><circle cx="${pt[pt.length - 1][0]}" cy="${pt[pt.length - 1][1]}" r="4" fill="${s.warna}" stroke="#fff" stroke-width="2"/>`;
    });
    else {
      const k = o.seri.length, lb = Math.min(22, (w * 0.72 - (k - 1) * 2) / k), grup = lb * k + 2 * (k - 1);
      o.seri.forEach((s, j) => s.nilai.forEach((v, i) => { if (!v) return; const x = ki + w * (i + 0.5) - grup / 2 + j * (lb + 2), a = y(Math.max(v, 0)), h = Math.max(1, Math.abs(y(v) - y(0))), r = Math.min(4, lb / 2, h); g += v > 0 ? `<path d="M${x},${a + h}V${a + r}Q${x},${a} ${x + r},${a}H${x + lb - r}Q${x + lb},${a} ${x + lb},${a + r}V${a + h}Z" fill="${s.warna}"/>` : `<rect x="${x}" y="${y(0)}" width="${lb}" height="${h}" fill="${s.warna}"/>`; }));
    }
    g += o.label.map((l, i) => { const ada = o.seri.some(s => s.nilai[i] !== null); return ada ? `<rect class="sorot" x="${ki + w * i}" y="${at}" width="${w}" height="${tinggi}" tabindex="-1" data-tip="${esc(`${(o.judul || o.label)[i]}|` + o.seri.map(s => `${s.nama}: ${o.fmtPenuh(s.nilai[i])}`).join('|'))}"/>` : ''; }).join('');
    return `${o.seri.length > 1 ? `<div class="legenda">${o.seri.map(s => `<span><i style="background:${s.warna}"></i>${esc(s.nama)}</span>`).join('')}</div>` : ''}<svg class="grafik" viewBox="0 0 ${L} ${T}" role="img" aria-label="${esc(o.nama)}">${g}</svg>`;
  }
  const tip = document.createElement('div'); tip.id = 'tip'; document.body.append(tip);
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) { tip.className = ''; return; }
    const [a, ...b] = t.dataset.tip.split('|'); tip.innerHTML = `<b>${esc(a)}</b>${b.map(x => `<span>${esc(x)}</span>`).join('')}`; tip.className = 'ada';
    const r = tip.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, e.clientX - r.width / 2)) + 'px'; tip.style.top = Math.max(8, e.clientY - r.height - 14) + 'px';
  });

  window.UI = { esc, $, $$, ikon, badge, statusNota, METODE, metode, KOLOM, fmt, tabelNota, namaToko, kosong, tabel, kartu, halaman, pager, dialog, tutup, yakin, toast, sibuk, keAngka, isiUang, isiNum, isian, tgl, unggah, kecilkan, grafik, JUDUL };
})();
