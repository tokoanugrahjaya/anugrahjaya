/* Menyimpan aplikasi di perangkat supaya tetap terbuka tanpa internet. */
const VERSI = 'aj-2026.12.23.32';
const BERKAS = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/config.js', 'js/inti.js', 'js/api.js', 'js/ikon.js', 'js/ui.js', 'js/pilih.js', 'js/bunyi.js', 'js/dasar.js', 'js/kuitansi.js', 'js/ekspor.js', 'js/halaman.js', 'js/laporan.js', 'js/kasir.js', 'js/app.js',
  'js/vendor/exceljs.min.js', 'js/vendor/jspdf.umd.min.js', 'js/vendor/jspdf.plugin.autotable.min.js', 'js/vendor/qrcode.js', 'font/jakarta.woff2', 'img/logo.png', 'img/ikon.png', 'img/ikon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(BERKAS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('aj-') && x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/kuitansi(\.html)?$/.test(u.pathname)) return;      // halaman pelanggan berdiri sendiri, jangan tertukar dengan aplikasi
  const kunci = e.request.mode === 'navigate' ? 'index.html' : e.request;
  const simpanan = () => caches.open(VERSI).then(c => c.match(kunci, { ignoreSearch: true }));
  if (/\/(vendor|img|font)\//.test(u.pathname)) { e.respondWith(simpanan().then(r => r || fetch(e.request))); return; }
  // Versi terbaru dari internet; bila 4 detik tidak ada jawaban, pakai simpanan
  e.respondWith(new Promise(ok => {
    let beres = false; const jawab = r => { if (r && !beres) { beres = true; ok(r); } };
    const jam = setTimeout(() => simpanan().then(jawab), 4000);
    fetch(e.request).then(r => { clearTimeout(jam); if (r.ok && !r.redirected) { const s = r.clone(); caches.open(VERSI).then(c => c.put(kunci, s)); } jawab(r); })
      .catch(() => { clearTimeout(jam); simpanan().then(r => jawab(r || Response.error())); });
  }));
});
