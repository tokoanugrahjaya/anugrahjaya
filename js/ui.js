/* Komponen tampilan yang dipakai semua halaman. */
(function () {
  'use strict';
  const { F, ST } = AJ;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const P = window.IKON;
  const ikon = n => `<svg class="ik" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- badge ---------- */
  const WARNA = {
    [ST.CASH]: 'hijau', [ST.TUNGGU]: 'oranye', [ST.MASUK]: 'hijau', [ST.BELUM]: 'merah', [ST.PERIKSA]: 'oranye',
    [ST.GIRO]: 'oranye', [ST.CAIR]: 'hijau', [ST.TOLAK]: 'merah', LUNAS: 'hijau', 'PEMBAYARAN SEBAGIAN': 'oranye', 'BELUM DIBAYAR': 'merah', AKTIF: 'hijau', NONAKTIF: 'abu', AMAN: 'hijau', MENIPIS: 'kuning', HABIS: 'merah'
  };
  /** Sebutan di layar. Nilai yang tersimpan di database tidak berubah. */
  const SEBUT = { [ST.TUNGGU]: 'Menunggu Konfirmasi Pusat', [ST.MASUK]: 'Diterima Pusat', [ST.BELUM]: 'Ditolak', [ST.PERIKSA]: 'Perlu Pemeriksaan', [ST.CASH]: 'Diterima', [ST.GIRO]: 'Belum cair', [ST.CAIR]: 'Sudah cair' };
  const JUDUL = s => SEBUT[s] || s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  const badge = s => `<span class="badge ${WARNA[s] || 'abu'}">${esc(JUDUL(s))}</span>`;
  const statusNota = n => n.terbuka <= 0 ? 'LUNAS' : n.terbuka < n.hargaJual ? 'PEMBAYARAN SEBAGIAN' : 'BELUM DIBAYAR';
  const METODE = { CASH: 'Cash', TRANSFER: 'Transfer', GIRO: 'Cek/Giro', QRIS: 'QRIS' }, metode = b => METODE[b.bank === 'QRIS' ? 'QRIS' : b.metode];

  /* ---------- 20 kolom sesuai FORMAT LAPORAN PENJUALAN.xlsx ---------- */
  const KOLOM = [
    { k: 'Md', v: n => n.md, t: 'uang' }, { k: 'Fee', v: n => n.fee, t: 'uang' }, { k: 'TTL Fee', v: n => n.ttlFee, t: 'uang', jum: 'fee' },
    { k: 'Hari', v: n => F.hari(n.tanggal), t: 'teks' }, { k: 'Tanggal', v: n => n.tanggal, t: 'tgl' }, { k: 'No', v: (n, i) => i + 1, t: 'no' }, { k: 'Nama', v: n => n.nama, t: 'nama' },
    { k: 'Stok Awal', v: n => n.stokAwal, t: 'kg' }, { k: 'Isi/', v: n => n.isi, t: 'num' }, { k: 'Jrg', v: n => n.jrg, t: 'num' }, { k: 'Kg', v: n => n.kg, t: 'kg', jum: 'kg' }, { k: 'Stok Akhir', v: n => n.stokAkhir, t: 'kg' },
    { k: 'Harga', v: n => n.harga, t: 'uang' }, { k: 'Harga Jual', v: n => n.hargaJual, t: 'uang', jum: 'jual' },
    { k: 'Bayar/Cash', v: n => n.cash, t: 'uang', jum: 'cash' }, { k: 'Transfert', v: n => n.trf, t: 'uang', jum: 'trf', kecil: n => n.trfTunggu }, { k: 'Cek/Giro', v: n => n.giro, t: 'uang', jum: 'giro', kecil: n => n.giroTunggu },
    { k: 'Sisa Sekarang', v: n => n.sisa, t: 'uang', jum: 'sisa' }, { k: 'Sisa Nota Lama', v: n => n.lama, t: 'uang' }, { k: 'Total Sisa', v: n => n.totalSisa, t: 'uang' }
  ];
  const fmt = (t, v) => t === 'uang' ? F.rp(v) : t === 'kg' ? F.kg(v) : t === 'num' ? F.num(v) : t === 'tgl' ? F.tgl(v) : v;
  const namaToko = id => (AJ.ambil('Toko', id) || {}).nama || '-';
  const kosong = (t, ajak) => `<div class="kosong"><p>${esc(t)}</p>${ajak || ''}</div>`;
  const PER = 40;
  function halaman(a, hal) { const n = Math.max(1, Math.ceil(a.length / PER)); hal = Math.min(Math.max(1, hal || 1), n); return { hal, n, isi: a.slice((hal - 1) * PER, hal * PER), mulai: (hal - 1) * PER, total: a.length }; }
  const pager = p => p.n < 2 ? '' : `<div class="pager"><button class="btn" data-aksi="hal" data-n="${p.hal - 1}" ${p.hal < 2 ? 'disabled' : ''} aria-label="Halaman sebelumnya">${ikon('kiri')}</button><span>${p.hal} dari ${p.n}</span><button class="btn" data-aksi="hal" data-n="${p.hal + 1}" ${p.hal >= p.n ? 'disabled' : ''} aria-label="Halaman berikutnya">${ikon('kanan')}</button></div>`;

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
      dialog(judul, `<form id="f-yakin">${teks ? `<p>${esc(teks)}</p>` : ''}${o.html || ''}${o.alasan ? `<label class="isian"><span>${esc(o.alasan)}</span><textarea name="alasan" rows="3" maxlength="300" ${o.wajibIsi === false ? '' : 'required'} autofocus></textarea></label>` : ''}<footer><button type="button" class="btn" id="tdk">${esc(o.tidak || 'Batal')}</button><button class="btn ${o.kelas || 'bahaya'}" ${o.alasan ? '' : 'autofocus'}>${esc(tombol)}</button></footer></form>`);
      $('#tdk').onclick = () => { tutup(); ok(null); };
      $('#f-yakin').onsubmit = e => { e.preventDefault(); const a = o.alasan ? e.target.alasan.value.trim() : 'ya'; if (o.alasan && o.wajibIsi !== false && !a) return; tutup(); ok(a || ' '); };
    });
  }
  /** Pesan dari server menulis "Rp100"; di layar selalu "Rp. 100". */
  const rapiRp = t => String(t).replace(/Rp(?=\d)/g, 'Rp.\u00a0');
  function toast(t, jenis, aksi) {
    t = rapiRp(t);
    if (matchMedia('(max-width:1023px)').matches) $('#toast').innerHTML = '';      // HP: satu pesan saja supaya layar tidak tertutup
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
  const tgl = (nilai, o) => `<span class="isitgl"><input type="hidden" ${o.nama ? `name="${o.nama}"` : ''} ${o.id ? `id="${o.id}"` : ''} ${o.k ? `data-k="${o.k}"` : ''} data-maks="${o.maks || ''}" value="${esc(nilai || '')}"><button type="button" ${o.id ? `id="${o.id}-b"` : ''} data-aksi="kalender" aria-haspopup="dialog" aria-expanded="false" ${o.aria ? `aria-label="${o.aria}"` : ''}>${ikon('harian')}<span>${!nilai ? 'Pilih tanggal' : o.k ? F.tglPdk(nilai) : F.tglPjg(nilai)}</span></button></span>`;
  const unggah = (ada, atr) => `<label class="unggah">${ikon('input')}<span><b>${ada ? 'Ganti foto bukti transfer' : 'Tambah foto bukti transfer'}</b><small>Foto struk atau tangkapan layar</small></span><input type="file" ${atr} accept="image/*"></label>`;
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
    const hp = innerWidth < 620, L = o.L || (hp ? 350 : 640), T = hp ? 210 : 230, ki = hp ? 52 : 62, ka = 8, at = (o.bentuk === 'garis' && o.seri.length === 1) || o.jumlah ? 26 : 10, bw = 26, n = o.label.length, dalam = L - ki - ka, tinggi = T - at - bw;
    const semua = o.seri.flatMap(s => s.nilai);
    if (!semua.some(v => v)) return kosong(o.kosong || 'Belum ada data untuk grafik ini.');
    const min0 = Math.min(0, ...semua), tik = sumbu(Math.max(...semua, 1)), maks = tik[tik.length - 1], y = v => at + tinggi - (v - min0) / (maks - min0) * tinggi, w = dalam / n;
    let g = tik.map(v => `<line x1="${ki}" x2="${L - ka}" y1="${y(v)}" y2="${y(v)}" class="${v ? 'kisi' : 'dasar'}"/><text x="${ki - 8}" y="${y(v) + 4}" text-anchor="end">${o.fmt(v)}</text>`).join('');
    const tiap = Math.ceil(n / (hp ? 8 : 12));
    g += o.label.map((l, i) => i % tiap ? '' : `<text x="${ki + w * (i + 0.5)}" y="${T - 8}" text-anchor="middle">${esc(l)}</text>`).join('');
    if (o.bentuk === 'garis') o.seri.forEach(s => {
      const pt = s.nilai.map((v, i) => v === null ? null : [ki + w * (i + 0.5), y(v)]).filter(Boolean); if (!pt.length) return;
const puncak = s.nilai.indexOf(Math.max(...s.nilai)), px = ki + w * (puncak + 0.5), py = y(s.nilai[puncak]), garis = pt.map(p => p.map(x => x.toFixed(1)).join(',')).join('L');
      g += `${o.seri.length > 1 ? '' : `<path d="M${garis}L${pt[pt.length - 1][0].toFixed(1)},${y(0)}L${pt[0][0].toFixed(1)},${y(0)}Z" fill="${s.warna}" opacity=".08"/>`}<path d="M${garis}" fill="none" stroke="${s.warna}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pt.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${s.warna}" stroke="#fff" stroke-width="2"/>`).join('')}`;
      if (o.seri.length === 1) g += `<text class="puncak" x="${puncak > n - 3 ? L - ka : puncak < 2 ? ki + 4 : px}" y="${py - 11}" text-anchor="${puncak > n - 3 ? 'end' : puncak < 2 ? 'start' : 'middle'}">${o.fmt(s.nilai[puncak])}</text>`;
    });
    else {
      const k = o.seri.length, lb = Math.min(o.angka ? 74 : 22, (w * 0.72 - (k - 1) * (o.angka ? 18 : 2)) / k), sela = o.angka ? (hp ? 18 : 44) : 2, grup = lb * k + sela * (k - 1);
      o.seri.forEach((s, j) => s.nilai.forEach((v, i) => { const x = ki + w * (i + 0.5) - grup / 2 + j * (lb + sela); if (o.angka) g += `<text class="puncak" x="${x + lb / 2}" y="${y(Math.max(v, 0)) - 8}" text-anchor="middle">${o.fmt(v)}</text>`; if (!v) return; const a = y(Math.max(v, 0)), h = Math.max(1, Math.abs(y(v) - y(0))), r = Math.min(4, lb / 2, h); g += v > 0 ? `<path d="M${x},${a + h}V${a + r}Q${x},${a} ${x + r},${a}H${x + lb - r}Q${x + lb},${a} ${x + lb},${a + r}V${a + h}Z" fill="${s.warna}"/>` : `<rect x="${x}" y="${y(0)}" width="${lb}" height="${h}" fill="${s.warna}"/>`; }));
    }
    g += o.label.map((l, i) => { const ada = o.seri.some(s => s.nilai[i] !== null); return ada ? `<rect class="sorot" x="${ki + w * i}" y="${at}" width="${w}" height="${tinggi}" tabindex="-1" data-tip="${esc(`${(o.judul || o.label)[i]}|` + o.seri.map(s => `${s.nama}: ${o.fmtPenuh(s.nilai[i])}`).join('|'))}"/>` : ''; }).join('');
    const ket = o.seri.length > 1 ? `<div class="legenda">${o.seri.map(s => `<span><i style="background:${s.warna}"></i>${esc(s.nama)}${o.jumlah ? ` <b>${o.fmtPenuh(s.nilai.reduce((a, b) => a + b, 0))}</b>` : ''}</span>`).join('')}</div>` : '';
    return `<svg class="grafik" viewBox="0 0 ${L} ${T}" role="img" aria-label="${esc(o.nama)}">${g}</svg>${ket}`;
  }
  const tip = document.createElement('div'); tip.id = 'tip'; document.body.append(tip);
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) { tip.className = ''; return; }
    const [a, ...b] = t.dataset.tip.split('|'); tip.innerHTML = `<b>${esc(a)}</b>${b.map(x => `<span>${esc(x)}</span>`).join('')}`; tip.className = 'ada';
    const r = tip.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, e.clientX - r.width / 2)) + 'px'; tip.style.top = Math.max(8, e.clientY - r.height - 14) + 'px';
  });

  window.UI = { rapiRp, esc, $, $$, ikon, badge, statusNota, METODE, metode, KOLOM, fmt, namaToko, kosong, halaman, pager, dialog, tutup, yakin, toast, sibuk, keAngka, isiUang, isiNum, isian, tgl, unggah, kecilkan, grafik, JUDUL };
})();
