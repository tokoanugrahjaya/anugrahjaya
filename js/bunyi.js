/* DERING PEMBERITAHUAN. Nada dibuat langsung oleh perangkat, tanpa berkas suara, jadi tetap jalan saat internet lambat.
   Berdering saat ada pemberitahuan baru, diulang tiap 30 detik sampai lonceng dibuka, paling banyak 5 kali. */
(function () {
  'use strict';
  const JEDA = 30000, MAKS = 5, KUNCI = 'aj_bunyi'; let ctx = null, jam = null, sisa = 0, tunda = false;
  const nyala = () => { try { return localStorage.getItem(KUNCI) !== '0'; } catch (e) { return true; } };
  /** Browser baru mengizinkan suara setelah pengguna menyentuh halaman satu kali. */
  function buka() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!ctx) ctx = new C();
    if (ctx.state !== 'running') ctx.resume().then(() => { if (tunda) { tunda = false; nada(); } }).catch(() => {});
  }
  function ting(f, t, lama) {
    [[1, .32], [2.01, .12], [3.02, .05]].forEach(([k, v]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * k; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + lama); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + lama + .05); });
  }
  function nada() {
    if (!ctx || ctx.state !== 'running') { tunda = true; return false; }
    const t = ctx.currentTime + .03; [0, .75].forEach(j => { ting(1046.5, t + j, .5); ting(1318.5, t + j + .16, .7); });
    if (navigator.vibrate) try { navigator.vibrate([180, 90, 180]); } catch (e) { /* tidak didukung */ }
    window.dispatchEvent(new Event('aj:dering')); return true;
  }
  const goyang = v => { const l = document.querySelector('.lonceng'); if (l) l.classList.toggle('dering', v); };
  function henti() { clearInterval(jam); jam = null; sisa = 0; tunda = false; goyang(false); }
  function mulai(kali) {
    henti(); if (!nyala()) return; sisa = kali || MAKS; goyang(sisa > 1); nada(); sisa--;
    if (sisa > 0) jam = setInterval(() => { goyang(true); nada(); if (--sisa <= 0) { clearInterval(jam); jam = null; } }, JEDA);
  }
  function atur(v) { try { localStorage.setItem(KUNCI, v ? '1' : '0'); } catch (e) { /* mode privat */ } if (v) { buka(); nada(); } else henti(); }
  ['pointerdown', 'keydown'].forEach(e => document.addEventListener(e, buka, { passive: true }));
  window.Bunyi = { mulai, henti, atur, nyala, goyang, aktif: () => !!jam || sisa > 0 };
})();
