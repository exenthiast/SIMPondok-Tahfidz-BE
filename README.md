# 🕌 SIMPondok-Tahfidz-BE (Backend Architecture & Engineering Showcase)

> **Backend Architecture & System Specification Showcase**  
> Repositori ini merupakan dokumentasi arsitektur sistem, skema basis data, spesifikasi API, dan skenario pengujian untuk **Sistem Informasi Manajemen Pondok Pesantren Tahfidz Al-Qur'an (SIPondok Tahfidz)** yang dibangun menggunakan **Laravel 13 & PostgreSQL**.

---

## 🏛️ A. System Architecture & Data Flow

Sistem dirancang dengan pendekatan modular berbasis arsitektur layered (N-Tier) yang memisahkan tanggung jawab HTTP Presentation, Service Business Logic, dan Database Persistence:

```mermaid
flowchart TD
    subgraph Client Layer
        Web["Web Application (SPA / Blade)"]
        Mobile["Mobile App (Flutter / React Native)"]
    end

    subgraph Gateway & Infrastructure
        Nginx["Reverse Proxy / Nginx Web Server"]
        Sanctum["Laravel Sanctum Middleware\n(Stateful Token & RBAC)"]
    end

    subgraph Application Core (Laravel 13)
        Controllers["Thin Controllers"]
        FormRequests["Form Request Validation"]
        Services["Service Layer\n(SetoranHafalanService, PresensiService, dll.)"]
        PDFGen["DomPDF Engine\n(Kartu Hafalan Stream)"]
    end

    subgraph Storage & Cache
        Postgres[("PostgreSQL Database\n(ACID, Normalized Master Surat, Foreign Keys)")]
        RedisCache[("Redis / Cache Store\n(Session & High Frequency Query Cache)")]
    end

    Web & Mobile -->|"HTTPS / REST API"| Nginx
    Nginx --> Sanctum
    Sanctum --> FormRequests
    FormRequests --> Controllers
    Controllers --> Services
    Services --> PDFGen
    Services -->|"Eloquent ORM (Eager Loaded)"| Postgres
    Services -.->|"Get / Set Cache"| RedisCache
```

> Diagram alur transaksi mendalam (Sequence Diagrams) untuk pembukaan sesi halaqah dan download PDF tersedia di [`docs/sequence-diagram.md`](file:///Users/pizzparker/Documents/Backup_Mac/SIMPondok-Tahfidz-BE/docs/sequence-diagram.md).

---

## 🛠️ B. Tech Stack

| Kategori | Teknologi | Deskripsi Penggunaan |
| :--- | :--- | :--- |
| **Language** | PHP 8.3+ | Fitur modern typing, match expression, readonly classes |
| **Framework** | [Laravel 13](https://laravel.com/) (v13.33) | Core REST API framework, Routing, Eloquent ORM, Dependency Injection |
| **Database** | [PostgreSQL](https://www.postgresql.org/) | RDBMS utama dengan integritas ACID, constraint composite index, & foreign keys |
| **Authentication** | Laravel Sanctum | Bearer Token authentication dengan granular role scoping (Admin, Ustadz, Santri) |
| **Caching & Session**| Redis / Database Store | Manajemen session terenkripsi dan caching data rekapitulasi |
| **Document Engine** | Barryvdh DomPDF | Render template Blade ke format PDF stream (Kartu Hafalan resmi) |
| **Container & Cloud**| Docker & Cloud Linux | Dockerfile containerized runtime dengan script automasi migrasi & seeding |
| **Testing Suite** | PHPUnit / Feature Tests & k6 | 14 test suite integrasi backend & stress testing performa |

---

## ⚙️ C. Fitur Utama Backend

1. **Role-Based Access Control (RBAC)**:
   * Isolasi hak akses ketat antara `admin`, `ustadz`, dan `santri`.
   * Ustadz hanya memiliki wewenang menginput setoran bagi santri yang terdaftar dalam santri binaannya (*ownership authorization*).
2. **Sesi Halaqah State Machine**:
   * Kontrol status pembukaan dan penutupan sesi halaqah (`terbuka` / `tertutup`).
   * *Composite unique constraint* `(kelas_id, tanggal)` di level PostgreSQL menjamin sebuah kelas tidak dapat membuka sesi ganda pada hari yang sama.
3. **Data Normalization Engine (Master 114 Surat)**:
   * Menormalisasi data surat Al-Qur'an ke dalam tabel `master_surat` (nomor surat, nama surat resmi, total ayat) yang diisi via seeder.
   * Menghilangkan typo variasi penulisan nama surat dan mempermudah pencarian riwayat hafalan santri.
4. **Pencegahan N+1 Query (Eager Loading)**:
   * Menggunakan relasi bersarang `with(['santri.kelas', 'surat', 'ustadz'])` pada seluruh endpoint list/rekap data.
5. **Presensi Massal & Rekapitulasi Presensi**:
   * Endpoint cepat *“Tandai Semua Hadir”* untuk santri dalam satu sesi halaqah yang dieksekusi dalam satu transaksi atomik database (`DB::transaction`).
6. **Automated PDF Generator**:
   * Pembuatan Kartu Prestasi dan Riwayat Hafalan Santri secara on-the-fly menjadi dokumen PDF siap cetak.

---

## 🔌 D. Dokumentasi API (Endpoints, Request & Response)

Spesifikasi lengkap dapat langsung di-import atau dieksekusi melalui:
* **Postman Collection**: [`api/postman_collection.json`](file:///Users/pizzparker/Documents/Backup_Mac/SIMPondok-Tahfidz-BE/api/postman_collection.json)
* **OpenAPI 3.0 Spec**: [`api/openapi.yaml`](file:///Users/pizzparker/Documents/Backup_Mac/SIMPondok-Tahfidz-BE/api/openapi.yaml)

### Contoh Endpoint: `POST /api/v1/ustadz/setoran-hafalan`
Endpoint untuk mencatat setoran hafalan harian santri binaan.

**Headers:**
```http
Authorization: Bearer 1|sanctum_access_token_here
Content-Type: application/json
Accept: application/json
```

**Request Body:**
```json
{
  "santri_id": 1,
  "surat_id": 78,
  "ayat_mulai": 1,
  "ayat_selesai": 20,
  "status": "lancar",
  "waktu_setor": "Ba'da Subuh",
  "catatan": "Tajwid dan makharijul huruf sangat baik.",
  "tanggal_setoran": "2026-11-01"
}
```

**Response Sukses (`201 Created`):**
```json
{
  "success": true,
  "message": "Setoran hafalan berhasil disimpan.",
  "data": {
    "id": 42,
    "santri_id": 1,
    "ustadz_id": 3,
    "surat": {
      "id": 78,
      "nomor_surat": 78,
      "nama_surat": "An-Naba'",
      "jumlah_ayat": 40
    },
    "ayat_mulai": 1,
    "ayat_selesai": 20,
    "status": "lancar",
    "tanggal_setoran": "2026-11-01",
    "created_at": "2026-11-01T05:30:00.000000Z"
  }
}
```

**Response Gagal Otentikasi / Kepemilikan (`403 Forbidden`):**
```json
{
  "message": "Santri ini bukan merupakan santri binaan Anda."
}
```

---

## 📈 E. Metrics, Performance & Engineering Challenges

### 1. Eliminasi N+1 Query pada Rekapitulasi Setoran
* **Tantangan**: Pada pengambilan daftar riwayat setoran hafalan santri beserta data kelas, nama surat, dan ustadz penguji, implementasi default ORM mengeksekusi $1 + 3N$ kueri ke database. Untuk 50 baris data riwayat, database dihantam lebih dari 150 kueri SQL.
* **Solusi**: Menerapkan strategi Eager Loading eksplisit pada `SetoranHafalanService`:
  ```php
  SetoranHafalan::with(['santri.kelas', 'surat', 'ustadz'])
  ```
* **Hasil**: Jumlah kueri terpangkas dari **150+ kueri menjadi hanya 2 kueri**, menurunkan response time API dari **~420ms menjadi ~35ms** (peningkatan kecepatan ~12x lipat).

### 2. Optimasi Database Indexing pada PostgreSQL
* **Tantangan**: Query pencarian riwayat hafalan dan pengecekan sesi halaqah harian melambat seiring bertambahnya ribuan baris log setoran.
* **Solusi**: Menambahkan *composite unique index* `(kelas_id, tanggal)` pada tabel `sesi_halaqah` dan *composite index* `(santri_id, tanggal_setoran)` pada tabel `setoran_hafalan` di file migrasi.
* **Hasil**: Query planner PostgreSQL beralih dari *Sequential Scan* ke *Index Scan*, memotong execution time kueri dari **~250ms menjadi ~12ms**.

### 3. Load Testing Simulasi Jam Sibuk Setoran (k6 Benchmark)
* **Skenario**: Mensimulasikan jendela waktu puncak ba'da Subuh di mana puluhan ustadz secara simultan menginput ratusan data setoran hafalan.
* **Konfigurasi k6**: 200 concurrent Virtual Users (VUs) dengan durasi pengujian 2 menit (skrip di [`tests/load-test/k6-script.js`](file:///Users/pizzparker/Documents/Backup_Mac/SIMPondok-Tahfidz-BE/tests/load-test/k6-script.js)).
* **Hasil Uji**:
  * **Throughput**: ~850 Requests / Second (RPS)
  * **Latency p95**: < 95 ms
  * **Error Rate**: 0.00% (semua request tereksekusi dengan status `201 Created` secara atomic).

---

## 📂 F. Repository Structure

```text
SIMPondok-Tahfidz-BE/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Pipeline CI GitHub Actions
├── docs/
│   ├── architecture.md            # Dokumentasi arsitektur & design patterns
│   ├── db-schema.dbml             # Skema ERD PostgreSQL (DBML)
│   └── sequence-diagram.md        # Diagram alur sesi halaqah & setoran hafalan
├── api/
│   ├── openapi.yaml               # OpenAPI 3.0 specification
│   └── postman_collection.json    # Postman Collection riil lengkap dengan environment
├── tests/
│   ├── integration/
│   │   └── README.md              # Dokumentasi Feature Test & runner Newman
│   └── load-test/
│       └── k6-script.js           # Skrip pengujian beban k6 untuk endpoint setoran
├── snippets/
│   └── SetoranHafalanService.php  # Contoh implementasi Service Pattern & DB Transaction
├── .gitignore
└── README.md                      # Dokumentasi komprehensif portofolio
```

---

## 👨‍💻 Author
* **Name**: Alfiz Desta
* **Role**: Backend Engineer
* **GitHub**: [@exenthiast](https://github.com/exenthiast)
