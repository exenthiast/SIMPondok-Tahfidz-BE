import http from 'k6/http';
import { check, sleep } from 'k6';

// Konfigurasi skenario pengujian beban (Load Testing Scenario)
export const options = {
  stages: [
    { duration: '30s', target: 50 },   // Ramp-up ke 50 VUs
    { duration: '1m', target: 200 },    // Spike ke 200 concurrent users (simulasi jam setoran ba'da subuh/ashar)
    { duration: '30s', target: 0 },     // Ramp-down
  ],
  thresholds: {
    http_req_duration: ['p(95)<150'],  // 95% request harus selesai di bawah 150ms
    http_req_failed: ['rate<0.01'],    // Error rate harus di bawah 1%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000/api/v1';

export default function () {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': 'Bearer 1|dummy-sanctum-token-for-loadtest',
  };

  const payload = JSON.stringify({
    santri_id: 1,
    surat_id: Math.floor(Math.random() * 37) + 78, // Surat nomor 78 s.d 114 (Juz 30)
    ayat_mulai: 1,
    ayat_selesai: 20,
    status: 'lancar',
    waktu_setor: "Ba'da Subuh",
    catatan: 'Benchmark k6 simulated run',
    tanggal_setoran: new Date().toISOString().slice(0, 10),
  });

  const res = http.post(`${BASE_URL}/ustadz/setoran-hafalan`, payload, { headers });

  check(res, {
    'status is 201': (r) => r.status === 201,
    'response has success true': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.success === true;
      } catch (e) {
        return false;
      }
    },
  });

  sleep(0.5); // Simulasi jeda antar input ustadz
}
