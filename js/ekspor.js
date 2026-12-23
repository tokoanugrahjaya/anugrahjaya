/* Ekspor Excel (susunan sama dengan FORMAT LAPORAN PENJUALAN.xlsx: judul kolom di baris 3), PDF, dan cetak. */
(function () {
  'use strict';
  const { F } = AJ, { KOLOM } = UI;
  const muat = {};
  const skrip = u => muat[u] || (muat[u] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete muat[u]; no(new Error('Komponen ekspor gagal dimuat. Periksa koneksi.')); }; document.head.append(s); }));
  let logo;
  const ambilLogo = async () => logo || (logo = await fetch('img/logo.png').then(r => r.blob()).then(b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); })));
  const tanpaFee = i => i < 3 && !Hal.lihatFee();       // Md, Fee, TTL Fee dikosongkan bila akun ini tidak berhak melihatnya
  const namaBerkas = l => ((l.kolom ? l.judul + ' AJ ' : 'Laporan Penjualan AJ ') + l.toko + ' ' + l.periode).replace(/[^\w .-]+/g, '-').replace(/\s+/g, ' ');
  function unduh(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
  const LEBAR = [13, 13, 20, 10, 13, 6, 22, 12, 9, 9, 12, 13, 13, 21, 21, 21, 21, 21, 21, 21];
  const NF = { uang: '"Rp. "#,##0;[Red]-"Rp. "#,##0;"Rp. "-', kg: '#,##0.0##', num: '#,##0.###', tgl: 'dd/mm/yyyy' };

  /** l: {judul, toko, periode, lembar:[{nama, nota[]}], rekap:[[judul,nilai,jenis]]} */
  async function excel(l) {
    await skrip('js/vendor/exceljs.min.js');
    const wb = new ExcelJS.Workbook(); wb.creator = AJ.atur('perusahaan');
    const img = wb.addImage({ base64: await ambilLogo(), extension: 'png' });
    const garis = { style: 'thin', color: { argb: 'FF000000' } }, kotak = { top: garis, left: garis, bottom: garis, right: garis }, font = { name: 'Poppins', size: 11 };
    l.lembar.forEach(b => {
      const ws = wb.addWorksheet(b.nama.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31), { views: [{ state: 'frozen', ySplit: 3 }], pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '3:3' } });
      ws.columns = LEBAR.map(width => ({ width }));
      ws.getRow(1).height = 62; ws.getRow(2).height = 20;
      ws.addImage(img, { tl: { col: 0.15, row: 0.08 }, ext: { width: 124, height: 76 } });
      ws.mergeCells('D1:T1'); ws.getCell('D1').value = l.judul.toUpperCase() + ' - ' + AJ.atur('perusahaan'); ws.getCell('D1').font = { name: 'Poppins', size: 16, bold: true, color: { argb: 'FF00214D' } }; ws.getCell('D1').alignment = { vertical: 'middle' };
      ws.mergeCells('D2:T2'); ws.getCell('D2').value = b.nama + '  |  Periode: ' + l.periode; ws.getCell('D2').font = font;
      const kp = ws.getRow(3); kp.height = 22;
      KOLOM.forEach((k, i) => { const c = kp.getCell(i + 1); c.value = k.k; c.font = Object.assign({ bold: true }, font); c.alignment = { horizontal: 'center', vertical: 'middle' }; c.border = kotak; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFC22E' } }; });
      const hari = Laporan.barisHari(b.nota), brg = AJ.banyakBarang(), TEBAL = Object.assign({ bold: true }, font), WARNA = { 2: 'FF1F2937', 3: 'FFC00000', 4: 'FFC00000', 7: 'FFC00000', 9: 'FF00214D', 10: 'FF0B7040', 11: 'FFC00000', 14: 'FF1F5FBF', 15: 'FF7030A0' }, LATAR = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F5F9' } };
      if (brg) { ws.getColumn(21).width = 22; const c = kp.getCell(21); c.value = 'Barang'; c.font = TEBAL; c.alignment = { horizontal: 'center', vertical: 'middle' }; c.border = kotak; c.fill = kp.getCell(1).fill; }
      // Sama seperti buku: hari dan tanggal sekali saja, nomor mulai 1 tiap hari, lalu baris jumlah hari itu
      let r = 4;
      hari.forEach(h => {
        const dari = r;
        h.baris.forEach(n => {
          const row = ws.getRow(r); row.height = 19; if (brg) { const c = row.getCell(21); c.value = n.namaBarang; c.font = font; c.border = kotak; }
          const rumus = { 2: n.modeFee === 'KG' ? `M${r}-A${r}` : `N${r}-A${r}`, 3: n.modeFee === 'NOTA' ? `B${r}` : `ROUND(B${r}*K${r},0)`, 11: `ROUND(I${r}*J${r},3)`, 12: `H${r}-K${r}`, 14: `ROUND(K${r}*M${r},0)`, 18: `MAX(0,N${r}-O${r}-P${r}-Q${r})`, 20: `R${r}+S${r}` };
          KOLOM.forEach((k, j) => {
            const c = row.getCell(j + 1), v = k.t === 'no' ? n.no : k.v(n, 0);
            c.value = tanpaFee(j) || ((j === 3 || j === 4) && !n.awal) ? null : rumus[j + 1] ? { formula: rumus[j + 1], result: v } : k.t === 'tgl' ? new Date(v + 'T00:00:00Z') : v;
            c.font = WARNA[j] && j !== 2 ? Object.assign({ color: { argb: WARNA[j] } }, font) : font; c.border = kotak; if (NF[k.t]) c.numFmt = NF[k.t];
            c.alignment = { horizontal: k.t === 'nama' ? 'left' : ['uang', 'kg', 'num'].includes(k.t) ? 'right' : 'center' };
          }); r++;
        });
        if (h.baris.length < 2) return;      // hari dengan satu nota tidak perlu baris jumlah
        KOLOM.forEach((k, j) => { const c = ws.getRow(r).getCell(j + 1), hf = ws.getColumn(j + 1).letter; c.value = tanpaFee(j) ? null : k.jum ? { formula: `SUBTOTAL(9,${hf}${dari}:${hf}${r - 1})`, result: h.jum[k.jum] } : j === 6 ? 'Jumlah ' + F.hari(h.t) : null; c.font = WARNA[j] ? Object.assign({ color: { argb: WARNA[j] } }, TEBAL) : TEBAL; c.border = kotak; c.fill = LATAR; if (NF[k.t] && k.jum) c.numFmt = NF[k.t]; if (k.jum) c.alignment = { horizontal: 'right' }; });
        ws.getRow(r).height = 20; r++;
      });
      const t = ws.getRow(r), rk = AJ.rekapNota(b.nota); t.height = 22;
      KOLOM.forEach((k, j) => { const c = t.getCell(j + 1), hf = ws.getColumn(j + 1).letter; if (tanpaFee(j)) c.value = null; else if (k.jum) c.value = hari.length ? { formula: `SUBTOTAL(9,${hf}4:${hf}${r - 1})`, result: rk[k.jum] } : 0; else if (j === 6) c.value = 'JUMLAH SEMUA'; c.font = TEBAL; c.border = kotak; if (NF[k.t] && k.jum) c.numFmt = NF[k.t]; c.fill = kp.getCell(1).fill; if (k.jum) c.alignment = { horizontal: 'right' }; });
    });
    const wr = wb.addWorksheet('Rekapitulasi'); wr.columns = [{ width: 42 }, { width: 24 }];
    wr.addRow(['REKAPITULASI ' + l.toko.toUpperCase()]).font = { name: 'Poppins', size: 14, bold: true, color: { argb: 'FF00214D' } }; wr.addRow(['Periode: ' + l.periode]).font = font; wr.addRow([]);
    l.rekap.forEach(x => { const r = wr.addRow([x[0], x[1]]); r.font = font; r.getCell(2).numFmt = NF[x[2]] || '#,##0'; r.eachCell(c => { c.border = kotak; }); });
    unduh(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), namaBerkas(l) + '.xlsx');
  }

  function kakiPdf(d, L) {
    const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i); d.setFont('helvetica', 'normal').setFontSize(7).setTextColor(120).text('Dicetak ' + new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }) + ' WIB', 6, d.internal.pageSize.getHeight() - 4).text('Halaman ' + i + ' dari ' + n, L - 6, d.internal.pageSize.getHeight() - 4, { align: 'right' }); }
  }
  async function buatPdf(l) {
    await skrip('js/vendor/jspdf.umd.min.js'); await skrip('js/vendor/jspdf.plugin.autotable.min.js');
    const d = new jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true }), gb = await ambilLogo(), L = 297, navy = [0, 33, 77];
    const kepala = nama => { d.addImage(gb, 'PNG', 8, 5, 28.5, 17.5, 'logo', 'FAST'); d.setTextColor(...navy).setFont('helvetica', 'bold').setFontSize(13).text(l.judul.toUpperCase() + ' - ' + AJ.atur('perusahaan'), 41, 12); d.setTextColor(60).setFont('helvetica', 'normal').setFontSize(9).text(nama + '   |   Periode: ' + l.periode, 41, 18); };
    const ang = (t, v) => t === 'uang' ? F.num(Math.round(v)) : F_(t, v), F_ = UI.fmt;
    l.lembar.forEach((b, i) => {
      if (i) d.addPage();
      const rk = AJ.rekapNota(b.nota);
      d.autoTable({
        startY: 27, margin: { top: 27, left: 6, right: 6, bottom: 11 }, theme: 'grid', showFoot: 'lastPage',
        head: [KOLOM.map(k => k.k)], body: b.nota.length ? Laporan.barisHari(b.nota).flatMap(h => h.baris.map(n => KOLOM.map((k, y) => String(tanpaFee(y) || ((y === 3 || y === 4) && !n.awal) ? '' : k.t === 'no' ? n.no : ang(k.t, k.v(n, 0))) + (k.t === 'nama' && AJ.banyakBarang() ? '\n' + n.namaBarang : ''))).concat(h.baris.length < 2 ? [] : [KOLOM.map((k, y) => ({ content: tanpaFee(y) ? '' : k.jum ? String(ang(k.t, h.jum[k.jum])) : y === 6 ? 'Jumlah ' + F.hari(h.t) : '', styles: { fontStyle: 'bold', fillColor: [243, 245, 249] } }))])) : [[{ content: 'Tidak ada penjualan pada periode ini.', colSpan: 20, styles: { halign: 'center' } }]],
        foot: [KOLOM.map((k, x) => tanpaFee(x) ? '' : k.jum ? ang(k.t, rk[k.jum]) : x === 6 ? 'TOTAL' : '')],
        styles: { fontSize: 6.4, cellPadding: { top: 1.1, bottom: 1.1, left: 0.8, right: 0.8 }, lineColor: [190, 190, 190], lineWidth: 0.1, textColor: 30, overflow: 'linebreak' },
        headStyles: { fillColor: [255, 194, 46], textColor: [0, 33, 77], halign: 'center', valign: 'middle' }, footStyles: { fillColor: [230, 236, 245], textColor: 30 },
        columnStyles: Object.fromEntries(KOLOM.map((k, x) => [x, { halign: ['uang', 'kg', 'num'].includes(k.t) ? 'right' : k.t === 'nama' ? 'left' : 'center', cellWidth: [11, 11, 15, 11, 15, 6.5, 'auto', 13.5, 9, 9, 12, 13.5, 11.5, 17, 16, 16, 16, 16.5, 16.5, 16.500][x] }])),
        didParseCell: c => { const k = KOLOM[c.column.index]; if (c.section === 'foot' && k && k.jum) c.cell.styles.halign = 'right'; },
        didDrawPage: () => kepala(b.nama)
      });
    });
    let y = d.lastAutoTable.finalY + 8; if (y + l.rekap.length * 5 > 195) { d.addPage(); y = 27; kepala(l.toko); }
    d.autoTable({ startY: y, margin: { left: 6 }, tableWidth: 105, theme: 'grid', head: [[{ content: 'Rekapitulasi (nilai dalam Rupiah, berat dalam Kg)', colSpan: 2 }]], body: l.rekap.map(x => [x[0], String(ang(x[2], x[1]))]), styles: { fontSize: 7.5, cellPadding: 1.1, textColor: 30, lineColor: [190, 190, 190], lineWidth: 0.1 }, headStyles: { fillColor: [0, 33, 77], textColor: 255 }, columnStyles: { 1: { halign: 'right' } } });
    kakiPdf(d, L);
    return d;
  }
  async function pdf(l) { unduh((await buatPdf(l)).output('blob'), namaBerkas(l) + '.pdf'); }
  /* ---------- laporan bentuk tabel (per barang, piutang, keuangan, dan lainnya) ---------- */
  const ANGKA = new Set(['uang', 'kg', 'num']);
  /** l: {judul, toko, periode, kolom:[[judul,jenis]], baris:[[nilai]], kaki:[nilai]|null} */
  async function tabelExcel(l) {
    await skrip('js/vendor/exceljs.min.js');
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet(l.judul.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31), { views: [{ state: 'frozen', ySplit: 4 }], pageSetup: { orientation: l.kolom.length > 5 ? 'landscape' : 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '4:4' } }), font = { name: 'Poppins', size: 11 }, g = { style: 'thin', color: { argb: 'FFB8C0CC' } }, kotak = { top: g, left: g, bottom: g, right: g };
    ws.columns = l.kolom.map((k, i) => ({ width: k[1] === 'uang' ? 21 : ANGKA.has(k[1]) || k[1] === 'tgl' ? 14 : Math.min(44, Math.max(k[0].length + 4, 14, ...l.baris.slice(0, 400).map(b => String(b[i] ?? '').length + 3))) }));
    ws.getRow(1).height = 62; ws.addImage(wb.addImage({ base64: await ambilLogo(), extension: 'png' }), { tl: { col: 0.1, row: 0.06 }, ext: { width: 124, height: 76 } });
    ws.getCell('A2').value = l.judul.toUpperCase() + ' - ' + AJ.atur('perusahaan'); ws.getCell('A2').font = { name: 'Poppins', size: 14, bold: true, color: { argb: 'FF00214D' } }; ws.getCell('A3').value = l.toko + '  |  ' + l.periode; ws.getCell('A3').font = font;
    const isi = (r, a, tebal, latar) => a.forEach((v, i) => { const c = ws.getRow(r).getCell(i + 1), t = l.kolom[i][1]; c.value = t === 'tgl' && /^\d{4}-/.test(v) ? new Date(v + 'T00:00:00Z') : v; c.font = Object.assign({ bold: !!tebal }, font); c.border = kotak; if (r > 4 && NF[t]) c.numFmt = NF[t]; c.alignment = { horizontal: ANGKA.has(t) ? 'right' : 'left', vertical: 'middle' }; if (latar) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: latar } }; });
    isi(4, l.kolom.map(k => k[0]), 1, 'FFE6ECF5'); l.baris.forEach((b, i) => isi(i + 5, b)); const akhir = l.baris.length + 4;
    // tetap: totalnya tidak menghitung pembayaran yang ditolak, jadi ditulis sebagai angka, bukan SUM
    if (l.kaki) { isi(akhir + 1, l.kaki, 1, 'FFE6ECF5'); l.kaki.forEach((v, i) => { if (i && v !== '' && !l.tetap) { const h = ws.getColumn(i + 1).letter; ws.getRow(akhir + 1).getCell(i + 1).value = { formula: `SUM(${h}5:${h}${akhir})`, result: v }; } }); }
    unduh(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), namaBerkas(l) + '.xlsx');
  }
  async function tabelPdf(l) {
    await skrip('js/vendor/jspdf.umd.min.js'); await skrip('js/vendor/jspdf.plugin.autotable.min.js');
    const lebar = l.kolom.length > 5, d = new jspdf.jsPDF({ orientation: lebar ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true }), L = lebar ? 297 : 210, gb = await ambilLogo(), nilai = (k, v) => v === '' || v == null ? '' : UI.fmt(k[1], v), rata = { fontSize: 9, cellPadding: 1.7, textColor: 30, lineColor: [205, 212, 222], lineWidth: 0.1 };
    d.autoTable({ startY: 29, margin: { top: 29, left: 10, right: 10, bottom: 12 }, theme: 'grid', showFoot: 'lastPage', head: [l.kolom.map(k => k[0])], body: l.baris.length ? l.baris.map(b => b.map((v, i) => String(nilai(l.kolom[i], v)))) : [[{ content: 'Tidak ada data pada periode ini.', colSpan: l.kolom.length }]], foot: l.kaki ? [l.kaki.map((v, i) => i ? String(nilai(l.kolom[i], v)) : v)] : [],
      styles: rata, headStyles: { fillColor: [0, 33, 77], textColor: 255 }, footStyles: { fillColor: [230, 236, 245], textColor: 30 }, columnStyles: Object.fromEntries(l.kolom.map((k, i) => [i, { halign: ANGKA.has(k[1]) ? 'right' : 'left' }])), didParseCell: c => { if (c.section !== 'body' && l.kolom[c.column.index] && ANGKA.has(l.kolom[c.column.index][1])) c.cell.styles.halign = 'right'; },
      didDrawPage: () => { d.addImage(gb, 'PNG', 10, 6, 28.5, 17.5, 'logo', 'FAST'); d.setTextColor(0, 33, 77).setFont('helvetica', 'bold').setFontSize(13).text(l.judul.toUpperCase(), 43, 13); d.setTextColor(60).setFont('helvetica', 'normal').setFontSize(9.5).text(AJ.atur('perusahaan') + ', ' + l.toko + '   |   ' + l.periode, 43, 19); } });
    kakiPdf(d, L); return d;
  }
  const unduhPdf = async l => unduh((await tabelPdf(l)).output('blob'), namaBerkas(l) + '.pdf');
  const cetak = async l => bukaCetak(await buatPdf(l)), cetakTabel = async l => bukaCetak(await tabelPdf(l));
  function bukaCetak(dok) {
    const u = URL.createObjectURL(dok.output('blob'));
    if (matchMedia('(pointer:coarse)').matches) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.click(); return; }
    const f = UI.$('#cetak') || Object.assign(document.createElement('iframe'), { id: 'cetak' }); f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(u); } }; document.body.append(f); f.src = u;
  }
  /* ---------- nota untuk pembeli: tanpa modal dan fee ---------- */
  function barisNota(n) {
    const t = AJ.ambil('Toko', n.tokoId) || {}, b = [['Cash', n.cash], ['Transfer', n.trf], ['Cek/Giro', n.giro]].filter(x => x[1]);
    return { t, kode: n.kode === 'Belum terkirim' ? 'menyusul' : n.kode, tgl: F.hari(n.tanggal) + ', ' + F.tgl(n.tanggal), items: n.items.map(i => ({ nama: AJ.banyakBarang() ? i.namaBarang : 'Minyak kelapa curah', rinci: (i.langsung ? '' : `${F.num(i.jrg)} ${AJ.atur('wadah')} x ${F.num(i.isi)} Kg = `) + `${F.num(i.kg)} Kg x ${F.rp(i.harga)}`, jumlah: F.rp(i.hargaJual) })), b };
  }
  function cetakNota(n) {
    const x = barisNota(n), e = UI.esc, br = (l, v, k) => `<div class="${k || ''}"><span>${l}</span><b>${v}</b></div>`;
    let s = UI.$('#struk'); if (!s) { s = document.createElement('div'); s.id = 'struk'; document.body.append(s); }
    s.innerHTML = `<img src="img/logo.png" alt=""><p class="t">${e(x.t.nama || '')}${x.t.alamat ? '<br>' + e(x.t.alamat) : ''}${x.t.telepon ? '<br>Telp. ' + e(x.t.telepon) : ''}</p><hr>${br('No. nota', e(x.kode))}${br('Tanggal', x.tgl)}${br('Pembeli', e(n.nama))}<hr>${x.items.map(i => br(e(i.nama), i.jumlah) + `<p>${i.rinci}</p>`).join('')}<hr>${br('TOTAL', F.rp(n.hargaJual), 'b')}<hr>${x.b.map(y => br(y[0], F.rp(y[1]))).join('')}${br(n.sisa > 0 ? 'Sisa sekarang' : 'Status', n.sisa > 0 ? F.rp(n.sisa) : 'LUNAS')}${n.lama > 0 ? br('Sisa nota lama', F.rp(n.lama)) + br('Total sisa', F.rp(n.totalSisa), 'b') : ''}<hr><p class="t">Terima kasih</p>`;
    const im = UI.$('img', s), jalan = () => { document.body.classList.add('cetak-nota'); window.print(); setTimeout(() => document.body.classList.remove('cetak-nota'), 800); };
    im.complete ? jalan() : (im.onload = im.onerror = jalan);
  }
  async function unduhNota(n) {
    await skrip('js/vendor/jspdf.umd.min.js'); const x = barisNota(n), L = 80, buat = t => { const d = new jspdf.jsPDF({ unit: 'mm', format: [L, t], compress: true }); return d; }, gb = await ambilLogo();
    const gambar = d => {
      let y = 6; const T = (s, o) => { o = o || {}; d.setFont('helvetica', o.b ? 'bold' : 'normal').setFontSize(o.s || 9).setTextColor(20); d.splitTextToSize(String(s), L - 12).forEach(b => { d.text(b, o.c ? L / 2 : 6, y, { align: o.c ? 'center' : 'left' }); y += (o.s || 9) * 0.45; }); }, dua = (a, b, o) => { o = o || {}; d.setFont('helvetica', o.b ? 'bold' : 'normal').setFontSize(o.s || 9).setTextColor(20); const kn = String(b), lb = d.splitTextToSize(String(a), L - 16 - d.getTextWidth(kn)); d.text(kn, L - 6, y, { align: 'right' }); lb.forEach(z => { d.text(z, 6, y); y += (o.s || 9) * 0.47; }); }, garis = () => { d.setLineDashPattern([1, 1], 0).setLineWidth(0.2).line(6, y - 1.5, L - 6, y - 1.5); y += 3; };
      d.addImage(gb, 'PNG', 24, y, 32, 19.6, 'logo', 'FAST'); y += 25; T(x.t.nama || '', { c: 1, b: 1 }); if (x.t.alamat) T(x.t.alamat, { c: 1, s: 8 }); if (x.t.telepon) T('Telp. ' + x.t.telepon, { c: 1, s: 8 }); y += 1; garis();
      dua('No. nota', x.kode); dua('Tanggal', x.tgl); dua('Pembeli', n.nama); garis(); x.items.forEach(i => { dua(i.nama, i.jumlah, { b: 1 }); T(i.rinci, { s: 8 }); }); garis(); dua('TOTAL', F.rp(n.hargaJual), { b: 1, s: 11 }); garis();
      x.b.forEach(b => dua(b[0], F.rp(b[1]))); dua(n.sisa > 0 ? 'Sisa sekarang' : 'Status', n.sisa > 0 ? F.rp(n.sisa) : 'LUNAS'); if (n.lama > 0) { dua('Sisa nota lama', F.rp(n.lama)); dua('Total sisa', F.rp(n.totalSisa), { b: 1 }); } garis(); T('Terima kasih', { c: 1 }); return y + 4;
    };
    const d = buat(gambar(buat(400))); gambar(d); unduh(d.output('blob'), ('Nota ' + x.kode + ' ' + n.nama).replace(/[^\w .-]+/g, '-') + '.pdf');
  }
  function teksNota(n) {
    const x = barisNota(n), u = tautan(n.kunci);
    return [`*${AJ.atur('perusahaan')}* - ${x.t.nama || ''}`, `Nota: ${x.kode}`, x.tgl, '', `Pembeli: ${n.nama}`, ...x.items.map(i => `${i.nama}: ${i.rinci} = ${i.jumlah}`), `*Total: ${F.rp(n.hargaJual)}*`, ...x.b.map(y => `${y[0]}: ${F.rp(y[1])}`), n.sisa > 0 ? `Sisa sekarang: ${F.rp(n.sisa)}` : 'Status: LUNAS', ...(n.lama > 0 ? [`Sisa nota lama: ${F.rp(n.lama)}`, `*Total sisa: ${F.rp(n.totalSisa)}*`] : []), ...(u ? ['', 'Lihat atau simpan kuitansi:', u] : []), '', 'Terima kasih.'].join('\n');
  }
  /* ---------- kuitansi A4 ---------- */
  /** Alamat kuitansi untuk pelanggan. Kuncinya acak dari server, jadi baru ada setelah nota terkirim. */
  const tautan = kunci => kunci ? new URL('kuitansi.html#' + kunci, location.href.split('#')[0]).href : '';
  const tokoKw = id => { const t = AJ.ambil('Toko', id) || {}; return { nama: t.nama || '', alamat: t.alamat || '', telepon: t.telepon || '' }; };
  const bayarKw = b => ({ metode: b.metode, nominal: b.nominal, final: AJ.FINAL.has(b.status) ? 1 : 0 }), umum = o => ({ id: o.id, tanggal: o.tanggal, dibuat: o.dibuat, oleh: o.dibuatOleh, perusahaan: AJ.atur('perusahaan'), wadah: AJ.atur('wadah'), toko: tokoKw(o.tokoId), tautan: tautan(o.kunci) });
  const kuitansiNota = n => Object.assign(umum(n), { jenis: 'NOTA', kode: n.kode === 'Belum terkirim' ? 'MENYUSUL' : n.kode, nama: n.nama, items: n.items.map(i => ({ nama: i.namaBarang, jrg: i.jrg, isi: i.isi, kg: i.kg, harga: i.harga, jumlah: i.hargaJual, langsung: i.langsung || 0 })), total: n.hargaJual, bayar: n.bayar.filter(b => !AJ.GAGAL.has(b.status)).map(bayarKw), sisa: n.sisa, lebih: n.lebih, lama: n.lama, totalSisa: n.totalSisa });
  function kuitansiLunas(b) { const c = AJ.hitung().pel.get(b.pelangganId), x = c && c.buku.find(y => y.b && y.b.id === b.id), akhir = x ? x.saldo : 0, awal = x ? x.awal : b.nominal; return Object.assign(umum(b), { jenis: 'PELUNASAN', kode: '', nama: b.pelanggan, items: [], total: 0, bayar: [bayarKw(b)], sisa: -b.nominal, untukNota: x ? x.b.untuk.map(y => y.id === 'AWAL' ? 'sisa nota lama awal' : y.kode) : [], lama: awal, totalSisa: akhir }); }
  const siapKw = () => window.Kuitansi ? 0 : skrip('js/kuitansi.js');
  async function pdfKuitansi(daftar, per, rangkap) { await skrip('js/vendor/jspdf.umd.min.js'); await skrip('js/vendor/qrcode.js'); await siapKw(); return Kuitansi.pdf(daftar, per, rangkap, await ambilLogo()); }
  const cetakKuitansi = async (d, per, r) => bukaCetak(await pdfKuitansi(d, per, r));
  const unduhKuitansi = async (d, per, r) => { await siapKw(); const k = d.map(Kuitansi.rapikan); unduh((await pdfKuitansi(d, per, r)).output('blob'), (k.length > 1 ? 'Kuitansi AJ ' + k.length + ' transaksi ' + AJ.kini() : 'Kuitansi ' + k[0].nomor + ' ' + k[0].nama).replace(/[^\w .-]+/g, '-') + '.pdf'); };
  function kirimWa(pelangganId, teks) {
    let h = String((AJ.ambil('Pelanggan', pelangganId) || {}).telepon || '').replace(/\D/g, ''); if (h.startsWith('0')) h = '62' + h.slice(1); else if (h.startsWith('8')) h = '62' + h;
    window.open('https://wa.me/' + h + '?text=' + encodeURIComponent(teks), '_blank', 'noopener');
  }
  const waNota = n => kirimWa(n.pelangganId, teksNota(n));
  async function waLunas(b) { await siapKw(); const k = Kuitansi.rapikan(kuitansiLunas(b)); kirimWa(b.pelangganId, [`*${k.perusahaan}* - ${k.toko.nama}`, `Pelunasan: ${k.nomor}`, k.tanggalKata, '', `Pelanggan: ${k.nama}`, ...k.rinci.map(x => `${x[0]}: ${F.rp(x[1])}`), `*${k.status}*`, ...(k.tautan ? ['', 'Lihat atau simpan kuitansi:', k.tautan] : []), '', 'Terima kasih.'].join('\n')); }
  window.Ekspor = { excel, pdf, cetak, tabelExcel, tabelPdf: unduhPdf, cetakTabel, cetakNota, unduhNota, waNota, waLunas, kuitansiNota, kuitansiLunas, cetakKuitansi, unduhKuitansi };
})();
