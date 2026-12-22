/* Kalender dan daftar pilihan milik aplikasi, pengganti tampilan bawaan Windows/browser. */
(function () {
  'use strict';
  const { F, kini, geser } = AJ, { $, $$, esc, ikon } = UI;
  let buka = null;                                 // {jangkar, el, tutup}
  const dua = n => String(n).padStart(2, '0');
  function tutup(fokus) { if (!buka) return; setTimeout(() => { if (!buka) window.dispatchEvent(new Event('aj:apung')); }, 0); const b = buka; buka = null; b.el.remove(); if (b.tirai) b.tirai.remove(); b.jangkar.setAttribute('aria-expanded', 'false'); if (fokus && b.jangkar.isConnected) b.jangkar.focus({ preventScroll: true }); }
  function pasang(jangkar, el, kelas) {
    tutup(); el.className = 'apung ' + kelas; const hp = innerWidth <= 620; let tirai = null;
    if (hp) { tirai = document.createElement('div'); tirai.className = 'apung-tirai'; tirai.onclick = () => tutup(true); document.body.append(tirai); el.classList.add('lembar'); }
    document.body.append(el); jangkar.setAttribute('aria-expanded', 'true'); buka = { jangkar, el, tirai }; if (!hp) letak();
  }
  function letak() {
    const { jangkar, el } = buka, r = jangkar.getBoundingClientRect(); if (el.classList.contains('daftar-pilih')) el.style.minWidth = r.width + 'px';
    const w = el.offsetWidth, h = el.offsetHeight, bawah = r.bottom + 6 + h <= innerHeight - 8 || r.top < h + 14;
    el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; el.style.top = Math.max(8, Math.min(bawah ? r.bottom + 6 : r.top - h - 6, innerHeight - h - 8)) + 'px';
  }
  const kabari = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };

  /* ---------- kalender ---------- */
  function kalender(tombol) {
    if (buka && buka.jangkar === tombol) return tutup(true);
    const inp = tombol.previousElementSibling, maks = inp.dataset.maks || '9999-12-31', el = document.createElement('div'), hr = kini(); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pilih tanggal');
    let aktif = inp.value || hr, ym = aktif.slice(0, 7), mode = 'hari';
    const pilih = v => { tutup(true); kabari(inp, v); const b = tombol.isConnected ? tombol : inp.id && document.getElementById(inp.id + '-b'); if (tombol.isConnected) tombol.querySelector('span').textContent = v ? F.tglPjg(v) : 'Pilih tanggal'; if (b) b.focus({ preventScroll: true }); };
    const pindah = n => { const d = mode === 'hari' ? new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5) - 1 + n, 1)) : new Date(Date.UTC(+ym.slice(0, 4) + n, +ym.slice(5) - 1, 1)); ym = d.toISOString().slice(0, 7); aktif = ym + '-01'; };
    function gambar(fokus) {
      const th = ym.slice(0, 4), bl = +ym.slice(5), mati = mode === 'hari' ? ym >= maks.slice(0, 7) : th >= maks.slice(0, 4);
      let isi;
      if (mode === 'bulan') isi = `<div class="kal-bulan">${F.BULAN.map((b, i) => { const x = th + '-' + dua(i + 1); return `<button type="button" data-b="${x}" class="${x === ym ? 'pilih' : ''}" ${x > maks.slice(0, 7) ? 'disabled' : ''}>${b.slice(0, 3)}</button>`; }).join('')}</div>`;
      else {
        const awal = ym + '-01', mulai = geser(awal, -((new Date(awal + 'T00:00:00Z').getUTCDay() + 6) % 7));
        isi = `<div class="kal-hari" aria-hidden="true">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => `<span>${x}</span>`).join('')}</div><div class="kal-tgl">${[...Array(42)].map((_, i) => { const t = geser(mulai, i); return t.slice(0, 7) !== ym ? '<span></span>' : `<button type="button" data-t="${t}" tabindex="${t === aktif ? 0 : -1}" class="${t === inp.value ? 'pilih' : ''}${t === hr ? ' kini' : ''}" ${t > maks ? 'disabled' : ''} aria-label="${F.hari(t)} ${F.tglPjg(t)}">${+t.slice(8)}</button>`; }).join('')}</div>`;
      }
      el.innerHTML = `<div class="kal-atas"><button type="button" data-g="-1" aria-label="Sebelumnya">${ikon('kiri')}</button><button type="button" class="kal-judul" data-m>${mode === 'hari' ? F.BULAN[bl - 1] + ' ' + th : th}${ikon('bawah')}</button><button type="button" data-g="1" aria-label="Berikutnya" ${mati ? 'disabled' : ''}>${ikon('kanan')}</button></div>${isi}<div class="kal-kaki">${maks < '9999' ? `<button type="button" data-t="${geser(hr, -1)}">Kemarin</button><button type="button" data-t="${hr}">Hari ini</button>` : `<button type="button" data-t="">Kosongkan</button><button type="button" data-t="${geser(hr, 30)}">30 hari lagi</button>`}</div>`;
      if (fokus) { const f = $(`.kal-tgl [data-t="${aktif}"]`, el) || $('.kal-tgl button:not(:disabled)', el) || $('.kal-bulan .pilih', el); if (f) f.focus(); }
    }
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if ('t' in b.dataset) pilih(b.dataset.t); else if (b.dataset.g) { pindah(+b.dataset.g); gambar(); } else if (b.dataset.b) { ym = b.dataset.b; aktif = ym + '-01'; mode = 'hari'; gambar(true); } else { mode = mode === 'hari' ? 'bulan' : 'hari'; gambar(); } });
    el.addEventListener('keydown', e => { const g = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (g && mode === 'hari' && e.target.closest('.kal-tgl')) { e.preventDefault(); const t = geser(aktif, g); if (t <= maks) { aktif = t; ym = t.slice(0, 7); gambar(true); } } });
    gambar(); pasang(tombol, el, 'kal'); gambar(true);
  }

  /* ---------- daftar pilihan (komputer). Di HP tetap memakai daftar HP yang sudah akrab. ---------- */
  function daftar(sel) {
    if (sel.disabled) return; if (buka && buka.jangkar === sel) return tutup(true);
    const el = document.createElement('div'), cari = sel.options.length > 8; let q = '', i = sel.selectedIndex;
    const ada = () => [...sel.options].map((o, n) => [o.textContent, n]).filter(x => x[0].toLowerCase().includes(q));
    const isi = () => { const a = ada(); if (!a.some(x => x[1] === i)) i = a.length ? a[0][1] : -1; $('.dp', el).innerHTML = a.map(x => `<button type="button" role="option" tabindex="-1" data-i="${x[1]}" aria-selected="${x[1] === sel.selectedIndex}" class="${x[1] === i ? 'sorot2' : ''}"><span>${esc(x[0])}</span>${x[1] === sel.selectedIndex ? ikon('cek') : ''}</button>`).join('') || '<p>Tidak ditemukan</p>'; const s = $('.sorot2', el); if (s) s.scrollIntoView({ block: 'nearest' }); };
    const pilih = n => { tutup(true); if (n >= 0 && n !== sel.selectedIndex) kabari(sel, sel.options[n].value); };
    el.innerHTML = (cari ? `<label class="dp-cari">${ikon('cari')}<input type="text" placeholder="Cari…" aria-label="Cari pilihan"></label>` : '') + '<div class="dp" role="listbox" tabindex="-1"></div>';
    pasang(sel, el, 'daftar-pilih'); isi(); letak(); ($('input', el) || $('.dp', el)).focus();
    el.addEventListener('input', e => { e.stopPropagation(); q = e.target.value.toLowerCase().trim(); isi(); });
    el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pilih(+b.dataset.i); });
    el.addEventListener('keydown', e => { const a = ada(), p = a.findIndex(x => x[1] === i); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (a.length) { i = a[(p + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length][1]; isi(); } } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); pilih(i); } });
  }
  const halus = () => matchMedia('(pointer:fine)').matches;
  document.addEventListener('mousedown', e => { const s = e.target.closest('select'); if (s && e.button === 0 && halus()) { e.preventDefault(); daftar(s); } else if (buka && !buka.el.contains(e.target) && !buka.jangkar.contains(e.target)) tutup(); }, true);
  document.addEventListener('keydown', e => {
    if (buka && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return tutup(true); }
    if (buka && e.key === 'Tab' && buka.el.contains(e.target)) { const a = $$('button:not(:disabled):not([tabindex="-1"]), input', buka.el), i = a.indexOf(e.target); if (e.shiftKey ? i <= 0 : i === a.length - 1) { e.preventDefault(); a[e.shiftKey ? a.length - 1 : 0].focus(); } e.stopImmediatePropagation(); }
    if (e.target.matches('select') && halus() && (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key))) { e.preventDefault(); daftar(e.target); }
  }, true);
  addEventListener('resize', () => { if (buka && !(buka.tirai || buka.el.contains(document.activeElement) && innerWidth <= 620)) tutup(); });
  document.addEventListener('scroll', e => { if (buka && !buka.tirai && !buka.el.contains(e.target)) { if (buka.jangkar.isConnected) letak(); else tutup(); } }, true);
  addEventListener('hashchange', () => tutup());
  UI.kalender = kalender; UI.apung = () => !!buka;
})();
