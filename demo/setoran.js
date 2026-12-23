// Subset kontrak POST setoran untuk demo lokal dengan rentang ayat numerik.
const students = [
  { id: 1, nama: 'Ahmad Ziyad' },
  { id: 2, nama: 'Farhan Hakim' },
  { id: 3, nama: 'Fahri Abdullah' },
];
const chapters = [
  [1, 'Al-Fatihah', 7], [19, 'Maryam', 98], [67, 'Al-Mulk', 30],
  [78, 'An-Naba’', 40], [79, 'An-Nazi’at', 46], [80, 'Abasa', 42],
  [81, 'At-Takwir', 29], [82, 'Al-Infitar', 19], [83, 'Al-Mutaffifin', 36],
].map(([id, nama_surat, jumlah_ayat]) => ({
  id, nomor_surat: id, nama_surat, label: 'QS. ' + nama_surat, jumlah_ayat,
}));
const labels = { lancar: 'Lancar', kurang_lancar: 'Kurang lancar', mengulang: 'Mengulang' };
const wib = { timeZone: 'Asia/Jakarta' };

function simulate(input, id, now = new Date()) {
  const santri = students.find(student => student.id === input.santri_id);
  const surat = chapters.find(chapter => chapter.id === input.surat_id);
  const start = input.ayat_mulai;
  const end = input.ayat_selesai ?? start;
  const errors = {};
  if (!surat) errors.surat_id = ['Pilih surat yang tersedia.'];
  if (!Number.isInteger(start) || start < 1) errors.ayat_mulai = ['Ayat mulai harus berupa bilangan bulat minimal 1.'];
  if (!Number.isInteger(end) || end < start) errors.ayat_selesai = ['Ayat selesai harus berupa bilangan bulat dan tidak boleh mendahului ayat mulai.'];
  if (surat && end > surat.jumlah_ayat) errors.ayat_selesai = [surat.nama_surat + ' hanya memiliki ' + surat.jumlah_ayat + ' ayat.'];
  if (!Object.hasOwn(labels, input.status)) errors.status = ['Pilih status hafalan.'];
  if (Object.keys(errors).length) {
    return { code: 422, body: { success: false, message: 'Data yang diberikan tidak valid.', errors } };
  }
  if (!santri) {
    return { code: 403, body: { success: false, message: 'Santri ini bukan merupakan santri binaan Anda.' } };
  }

  const data = {
    id, santri, surat, ustadz: { id: 1, nama: 'Ustadz Demo' },
    ayat: start === end ? String(start) : start + '-' + end,
    ayat_mulai: start, ayat_selesai: end,
    status: input.status, status_label: labels[input.status], catatan: input.catatan || null,
    tanggal_setoran: now.toLocaleDateString('sv-SE', wib),
    tanggal_setoran_label: now.toLocaleDateString('id-ID', { ...wib, dateStyle: 'long' }),
    waktu_setor: now.toLocaleTimeString('id-ID', { ...wib, timeStyle: 'short' }) + ' WIB',
    created_at: now.toISOString(),
  };
  return { code: 201, body: { success: true, message: 'Setoran hafalan berhasil disimpan.', data } };
}

function examples(now) {
  return [
    [1, 67, 16, 30, 'lancar', 'Bacaan sudah stabil. Lanjutkan murajaah rutin.'],
    [1, 67, 1, 15, 'kurang_lancar', 'Perhatikan panjang pendek bacaan.'],
    [1, 78, 21, 40, 'lancar', 'Pelafalan huruf sudah jelas.'],
    [1, 78, 1, 20, 'lancar', 'Pertahankan tempo bacaan.'],
    [1, 78, 1, 20, 'mengulang', 'Ulangi ayat 12 sampai 16.'],
    [2, 81, 1, 29, 'lancar', 'Lanjutkan ke surat berikutnya.'],
    [2, 80, 1, 42, 'lancar', 'Bacaan lancar.'],
  ].map(([santri_id, surat_id, ayat_mulai, ayat_selesai, status, catatan], index) =>
    simulate({ santri_id, surat_id, ayat_mulai, ayat_selesai, status, catatan },
      index + 1, new Date(now - (index + 1) * 86400000)).body.data);
}

function historyFor(records, studentId, query = '', status = '') {
  const term = query.trim().toLowerCase();
  return records.filter(record => record.santri.id === studentId &&
    (!status || record.status === status) &&
    (record.surat.nama_surat.toLowerCase().includes(term) || String(record.surat.nomor_surat) === term));
}

if (typeof module !== 'undefined') module.exports = { simulate, examples, historyFor };
