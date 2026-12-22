# ANUGRAH JAYA - Laporan Penjualan Multi-Toko

Frontend HTML/CSS/JS tanpa framework. Backend: Google Apps Script + Google Sheets (berkas `Kode.gs` disimpan terpisah, jangan diunggah ke sini).

- `js/config.js` : alamat Web App (`/exec`). Satu-satunya berkas yang perlu diisi.
- `js/inti.js` : perhitungan stok, piutang, dan rekap
- `js/halaman.js` : isi setiap halaman
- `js/bisnis.js` : Beranda, Pelanggan, Fee, Laporan, Laporan Keuangan, pencarian cepat
- `js/ikon.js` : ikon Lucide
- `js/jual.js` : kasir Transaksi Baru (tiga tahap, nota langsung)
- `js/pilih.js` : kalender dan daftar pilihan bertema aplikasi
- `js/ekspor.js` : Excel, PDF, cetak
- `js/api.js`, `sw.js` : mode offline (simpanan perangkat dan antrean kirim). Naikkan `VERSI` di `sw.js` setiap rilis.
