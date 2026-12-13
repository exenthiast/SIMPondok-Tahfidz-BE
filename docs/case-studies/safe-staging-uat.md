# Seeder staging untuk UAT SIMPondok Tahfidz

Saya mengimplementasikan seeder dan feature test di backend Laravel agar tim bisa menyiapkan ulang data untuk *user acceptance testing* (UAT) sambil mempertahankan perubahan yang sudah dibuat selama pengujian. Studi kasus ini mendokumentasikan implementasi di branch pengembangan backend.

## Masalah

Tim perlu data yang saling terhubung untuk menguji alur Ustadz dan Santri, mulai dari login sampai presensi, setoran, dan rekap laporan. Seeder juga perlu bisa dijalankan ulang ketika pengujian berlanjut pada hari lain. Saat itu, perubahan yang dibuat penguji dan sesi login yang masih aktif perlu dipertahankan.

## Keputusan teknis

1. **Batasi eksekusi ke staging.** Seeder memeriksa environment dan memvalidasi konfigurasi password akun uji sebelum membuka transaksi. Data awal mencakup empat ustadz, empat halaqah, 12 santri, serta riwayat presensi dan setoran sintetis.
2. **Gunakan identitas dan tanggal acuan yang tetap.** Seeder menggunakan kembali akun dan data yang sudah ada, lalu mengisi data yang masih kurang. Tanggal pembuatan akun uji pertama menjadi acuan riwayat sehingga menjalankan ulang seeder pada hari berikutnya menghasilkan tanggal acuan yang sama. Password, token aktif, dan perubahan dari sesi UAT tetap dipertahankan.
3. **Batalkan seluruh penulisan saat terjadi benturan.** Jika identitas yang dibutuhkan fixture sudah dimiliki akun atau profil lain, seeder menghentikan proses. Seluruh penulisan berada dalam satu transaksi sehingga benturan yang ditemukan di akhir proses juga membatalkan penulisan sebelumnya.

Tanggal acuan yang konsisten membantu tim membuka kembali laporan untuk periode uji yang sama setelah seeder dijalankan ulang.

## Bukti pengujian

| Kondisi awal | Tindakan | Hasil yang diperiksa |
| --- | --- | --- |
| Environment disetel ke production. | Jalankan seeder dengan opsi force. | Eksekusi ditolak sebelum data ditulis. |
| Penguji sudah mengganti password, membuat token, dan mengubah data setoran serta presensi. | Jalankan ulang seeder dua hari kemudian dengan konfigurasi password yang berbeda. | Snapshot data tetap sama dan password yang dipilih penguji masih berlaku. |
| Identitas salah satu santri sudah dipakai dan benturan ditemukan setelah proses seeding berjalan. | Jalankan seeder, tangkap kesalahan benturan, lalu ambil snapshot database. | Snapshot sebelum dan sesudah percobaan sama. Perubahan yang sudah ditulis di dalam transaksi ikut dibatalkan. |

Saya memverifikasi ulang `StagingSeederTest` pada 13 Desember 2026 dengan SQLite in-memory. **19 tes lulus dengan 151 assertion.** Suite juga memeriksa akses akun uji dan ketersediaan data untuk laporan presensi.
