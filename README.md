# ANUGRAH JAYA 22

Sistem penjualan, persediaan, kasir, dan keuangan distributor minyak kelapa curah, multi-cabang.
Frontend HTML/CSS/JS tanpa framework. Backend: Google Apps Script + Google Sheets (berkas `Kode.gs` disimpan terpisah, jangan diunggah ke sini).

- `js/config.js` : alamat Web App (`/exec`). Satu-satunya berkas yang perlu diisi.
- `js/inti.js` : rumus, stok berjalan, buku piutang, rekap
- `js/api.js`, `sw.js` : sinkronisasi dan mode offline. Naikkan `VERSI` di `sw.js` setiap rilis.
- `js/ui.js`, `js/pilih.js`, `js/ikon.js` : komponen, kalender, ikon Phosphor (lisensi MIT)
- `js/bunyi.js` : dering pemberitahuan
- `js/dasar.js` : hak akses, cakupan cabang, periode, potongan tampilan
- `js/halaman.js` : semua halaman selain kasir dan laporan
- `js/kasir.js` : Transaksi stok keluar
- `js/laporan.js`, `js/ekspor.js` : laporan, Excel, PDF, cetak
- `js/app.js` : navigasi dan semua tindakan
- `font/jakarta.woff2` : Plus Jakarta Sans (lisensi OFL)
