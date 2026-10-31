<?php

namespace App\Services;

use App\Enums\StatusAktif;
use App\Enums\StatusSetoran;
use App\Models\MasterSurat;
use App\Models\Santri;
use App\Models\SetoranHafalan;
use App\Models\Ustadz;
use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdfWrapper;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class SetoranHafalanService
{
    /**
     * C.3b — Ambil daftar setoran hafalan masuk hari ini milik ustadz yang login.
     *
     * @return array{tanggal: string, tanggal_label: string, total_setoran: int, setoran: Collection<int, SetoranHafalan>}
     */
    public function getSetoranHariIni(Ustadz $ustadz, ?string $tanggal = null): array
    {
        $targetTanggal = $tanggal ?: Carbon::today()->toDateString();

        $setoranList = SetoranHafalan::with(['santri.kelas', 'surat'])
            ->where('ustadz_id', $ustadz->id)
            ->whereDate('tanggal_setoran', $targetTanggal)
            ->orderBy('created_at', 'desc')
            ->get();

        $tanggalLabel = Carbon::parse($targetTanggal)
            ->locale('id')
            ->isoFormat('dddd, D MMMM Y');

        return [
            'tanggal' => $targetTanggal,
            'tanggal_label' => $tanggalLabel,
            'total_setoran' => $setoranList->count(),
            'setoran' => $setoranList,
        ];
    }

    /**
     * C.3b — Simpan setoran hafalan baru untuk santri binaan ustadz.
     *
     * @param  array<string, mixed>  $data
     */
    public function storeSetoran(Ustadz $ustadz, array $data): SetoranHafalan
    {
        // 1. Verifikasi status keaktifan ustadz
        if ($ustadz->status !== StatusAktif::AKTIF) {
            throw new HttpException(403, 'Akun ustadz Anda tidak aktif. Tidak dapat menginput setoran.');
        }

        // 2. Verifikasi kepemilikan santri binaan
        $santri = Santri::find($data['santri_id']);
        if (! $santri || $santri->ustadz_id !== $ustadz->id) {
            throw new HttpException(403, 'Santri ini bukan merupakan santri binaan Anda.');
        }

        // 3. Set default tanggal_setoran jika tidak diisi
        $data['ustadz_id'] = $ustadz->id;
        $data['tanggal_setoran'] = $data['tanggal_setoran'] ?? Carbon::today()->toDateString();

        // 4. Simpan dalam database transaction
        return DB::transaction(function () use ($data) {
            $setoran = SetoranHafalan::create($data);
            $setoran->load(['santri.kelas', 'surat']);

            return $setoran;
        });
    }

    /**
     * C.3b — Ambil daftar santri binaan ustadz untuk opsi dropdown formulir setoran.
     *
     * @return Collection<int, Santri>
     */
    public function getSantriBinaan(Ustadz $ustadz): Collection
    {
        return Santri::with('kelas')
            ->where('ustadz_id', $ustadz->id)
            ->orderBy('nama', 'asc')
            ->get();
    }

    /**
     * Ambil daftar master surat Al-Quran untuk referensi/dropdown form.
     *
     * @return Collection<int, MasterSurat>
     */
    public function getMasterSurat(?string $search = null): Collection
    {
        $query = MasterSurat::query();

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('nama_surat', 'like', "%{$search}%")
                    ->orWhere('nomor_surat', $search);
            });
        }

        return $query->orderBy('nomor_surat', 'asc')->get();
    }

    /**
     * C.4b — Ambil daftar riwayat setoran hafalan milik santri yang login.
     * Mendukung pencarian nama surat / nomor surat, filter status, filter tanggal, dan paginasi.
     *
     * @param  array<string, mixed>  $filters
     */
    public function getRiwayatSetoranSantri(Santri $santri, array $filters = []): LengthAwarePaginator
    {
        $query = SetoranHafalan::with(['surat', 'ustadz'])
            ->where('santri_id', $santri->id);

        // Search Bar (pencarian nama surat / nomor surat)
        $search = $filters['search'] ?? $filters['q'] ?? $filters['surat'] ?? null;
        if (! empty($search)) {
            $query->whereHas('surat', function ($q) use ($search) {
                $q->where('nama_surat', 'like', "%{$search}%")
                    ->orWhere('nomor_surat', $search);
            });
        }

        // Filter status / predikat (lancar, kurang_lancar, mengulang)
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        // Filter tanggal spesifik tunggal
        if (! empty($filters['tanggal'])) {
            $query->whereDate('tanggal_setoran', $filters['tanggal']);
        }

        // Filter rentang tanggal (tanggal_mulai dan tanggal_selesai)
        if (! empty($filters['tanggal_mulai'])) {
            $query->whereDate('tanggal_setoran', '>=', $filters['tanggal_mulai']);
        }
        if (! empty($filters['tanggal_selesai'])) {
            $query->whereDate('tanggal_setoran', '<=', $filters['tanggal_selesai']);
        }

        $perPage = isset($filters['per_page']) ? (int) $filters['per_page'] : 10;

        return $query->orderBy('tanggal_setoran', 'desc')
            ->orderBy('id', 'desc')
            ->paginate($perPage);
    }

    /**
     * C.4b — Ambil data terstruktur untuk Kartu Hafalan Santri (profil, statistik, dan riwayat).
     *
     * @return array{santri: Santri, ringkasan: array<string, mixed>, riwayat_setoran: Collection<int, SetoranHafalan>}
     */
    public function getKartuHafalanData(Santri $santri): array
    {
        $santri->load(['user', 'kelas', 'ustadz']);

        $riwayatSetoran = SetoranHafalan::with(['surat', 'ustadz'])
            ->where('santri_id', $santri->id)
            ->orderBy('tanggal_setoran', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $totalSetoran = $riwayatSetoran->count();
        $lancar = $riwayatSetoran->where('status', StatusSetoran::LANCAR)->count();
        $kurangLancar = $riwayatSetoran->where('status', StatusSetoran::KURANG_LANCAR)->count();
        $mengulang = $riwayatSetoran->where('status', StatusSetoran::MENGULANG)->count();

        $now = Carbon::now();

        return [
            'santri' => $santri,
            'ringkasan' => [
                'total_setoran' => $totalSetoran,
                'lancar' => $lancar,
                'kurang_lancar' => $kurangLancar,
                'mengulang' => $mengulang,
                'tanggal_cetak' => $now->toDateString(),
                'tanggal_cetak_label' => $now->locale('id')->isoFormat('D MMMM Y'),
            ],
            'riwayat_setoran' => $riwayatSetoran,
        ];
    }

    /**
     * C.4b — Generate file PDF Kartu Prestasi dan Riwayat Hafalan Santri.
     */
    public function generateKartuHafalanPdf(Santri $santri): DomPdfWrapper
    {
        $data = $this->getKartuHafalanData($santri);

        $pdf = Pdf::loadView('pdf.kartu_hafalan', $data);
        $pdf->setPaper('a4', 'portrait');

        return $pdf;
    }
}
