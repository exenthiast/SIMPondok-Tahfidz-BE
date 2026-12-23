const test = require('node:test');
const assert = require('node:assert/strict');
const { simulate, examples, historyFor } = require('../demo/setoran');
const collection = require('../api/postman_collection.json');

const input = { santri_id: 1, surat_id: 19, ayat_mulai: 1, ayat_selesai: 20, status: 'lancar' };
const time = new Date('2026-12-22T17:01:00Z');
const run = overrides => simulate({ ...input, ...overrides }, 8, time);

test('Setoran berhasil mengikuti tanggal WIB dan memuat catatan', () => {
  const { code, body } = run({ catatan: 'Bacaan stabil.' });
  assert.equal(code, 201);
  assert.equal(body.data.tanggal_setoran, '2026-12-23');
  assert.equal(body.data.catatan, 'Bacaan stabil.');
  assert.equal(body.data.ayat, '1-20');
});

test('Ayat terakhir surat valid dan dapat disetor sendiri', () => {
  const { body } = run({ ayat_mulai: 98, ayat_selesai: undefined });
  assert.equal(body.data.ayat_selesai, 98);
  assert.equal(body.data.ayat, '98');
});

test('Rentang terbalik, pecahan, nol, dan ayat di luar batas ditolak', () => {
  for (const [ayat_mulai, ayat_selesai] of [[5, 4], [1.5, 2], [0, 2], [1, 99]]) {
    assert.equal(run({ ayat_mulai, ayat_selesai }).code, 422);
  }
  assert.equal(run({ surat_id: 1, ayat_selesai: 8 }).code, 422);
});

test('Santri di luar binaan tidak menghasilkan setoran', () => {
  const { code, body } = run({ santri_id: 999 });
  assert.equal(code, 403);
  assert.equal(body.success, false);
  assert.equal(body.data, undefined);
});

test('Riwayat dipisahkan per santri dan bisa difilter dengan nomor, nama, atau status', () => {
  const records = examples(time);
  assert.deepEqual(historyFor(records, 3), []);
  assert.equal(historyFor(records, 2).length, 2);
  assert.deepEqual(historyFor(records, 1, 'mULk'), historyFor(records, 1, '67'));
  assert.equal(historyFor(records, 1, '67', 'kurang_lancar').length, 1);
  assert.equal(historyFor(records, 1, '6').length, 0);
});

test('Struktur respons simulasi selaras dengan contoh POST setoran di Postman', () => {
  const request = collection.item.flatMap(group => group.item).find(item =>
    item.request?.method === 'POST' && item.request.url.raw === '{{base_url}}/ustadz/setoran-hafalan');
  for (const result of [run({}), run({ santri_id: 999 }), run({ ayat_selesai: 99 })]) {
    const example = JSON.parse(request.response.find(r => r.code === result.code).body);
    assert.deepEqual(Object.keys(result.body).sort(), Object.keys(example).sort());
    assert.equal(result.body.success, example.success);
    if (example.data) assert.deepEqual(Object.keys(result.body.data).sort(), Object.keys(example.data).sort());
  }
});
