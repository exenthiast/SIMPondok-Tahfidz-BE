# 🏗️ Architecture & Engineering Design Decisions

Dokumen ini menjelaskan arsitektur perangkat lunak, pola desain, dan pertimbangan teknis pada **SIMPondok Tahfidz Backend (Laravel 13 & PostgreSQL)**.

---

## 1. Architectural Layers & Separation of Concerns

Untuk menjaga codebase tetap terawat, mudah diuji, dan skalabel, sistem memisahkan tanggung jawab kode ke dalam beberapa lapisan:

```text
HTTP Request
     │
     ▼
[Form Request]        <-- Validasi input & otorisasi request awal (php artisan make:request)
     │
     ▼
[Controller]          <-- "Thin Controller": Hanya mengorkestrasi request, memanggil service,
     │                     dan mengembalikan response
     ▼
[Service Layer]       <-- Tempat seluruh business logic, domain rules, dan DB Transactions
     │
     ▼
[Eloquent Model]      <-- Interaksi database dengan PostgreSQL, scopes, dan relasi tabel
     │
     ▼
[API Resource]        <-- Transformasi data Eloquent menjadi struktur JSON response konsisten
     │
     ▼
HTTP Response JSON
```

### Prinsip Utama yang Diterapkan:
1. **Thin Controllers**: Controller tidak boleh memuat query database langsung atau logika bisnis bercabang. Seluruh logika dialokasikan ke kelas Service terdedikasi (`app/Services/*`).
2. **Strict Validation via Form Request**: Mencegah data tidak valid masuk ke Service layer. Setiap endpoint mutasi (POST/PUT) memiliki kelas Form Request tersendiri.
3. **Pemberantasan N+1 Query Problem**: Penggunaan eksplisit `with()` (eager loading) pada setiap penarikan relasi data (contoh: santri beserta kelasnya, setoran beserta master surat dan ustadznya).

---

## 2. Database Design & Integrity Strategy

* **Normalisasi Master Data (`master_surat`)**:
  * Penulisan surat sering menimbulkan masalah variasi teks (contoh: *An-Naba'*, *An Naba*, *Surat 78*).
  * Dengan memisahkan tabel `master_surat` (114 surat berisi `nomor_surat`, `nama_surat`, `jumlah_ayat`), data setoran terikat via `surat_id` (foreign key) sehingga pencarian dan agregasi data 100% konsisten.
* **Database Level Constraints**:
  * `sesi_halaqah`: Composite unique key `(kelas_id, tanggal)` untuk memastikan tidak terjadi duplikasi sesi terbuka dalam satu hari untuk kelas yang sama.
  * `presensi_santri`: Composite unique key `(santri_id, sesi_halaqah_id)` untuk mencegah double-marking presensi.
* **Database Transactions (`DB::transaction`)**:
  * Setiap proses penyimpanan data yang berdampak ganda (seperti mutasi status sesi, pencatatan setoran bersyarat, dan presensi santri massal) selalu dibungkus di dalam blok transaksi atomik.

---

## 3. Role-Based Access Control (RBAC) Matrix

Otentikasi menggunakan **Laravel Sanctum** dengan token Bearer. Hak akses dikelompokkan ke dalam 3 role utama:

| Fitur / Modul | Admin | Ustadz | Santri |
| :--- | :---: | :---: | :---: |
| Manajemen Akun User & Role | ✅ | ❌ | ❌ |
| Manajemen Master Kelas & Santri | ✅ | ❌ | ❌ |
| Buka / Tutup Sesi Halaqah | ❌ | ✅ (Halaqah binaan) | ❌ |
| Input Setoran Hafalan | ❌ | ✅ (Santri binaan) | ❌ |
| Presensi Santri Harian | ❌ | ✅ (Sesi kelas) | ❌ |
| Melihat Riwayat Setoran Pribadi | ❌ | ❌ | ✅ |
| Unduh Kartu Hafalan (PDF) | ❌ | ❌ | ✅ |
| Laporan Rekapitulasi Presensi Pondok | ✅ | ❌ | ❌ |
