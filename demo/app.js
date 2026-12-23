const byId = id => document.getElementById(id);
const studentSelect = byId('student');
const chapterSelect = byId('surah');
const query = byId('query');
const filter = byId('filter');
const form = byId('entry');
const records = examples(Date.now());
let lastSave;

byId('today').textContent = new Date().toLocaleDateString('id-ID', { ...wib, dateStyle: 'full' });
for (const student of students) studentSelect.add(new Option(student.nama, student.id));
for (const chapter of chapters) {
  chapterSelect.add(new Option(chapter.nomor_surat + '. ' + chapter.nama_surat + ' · ' + chapter.jumlah_ayat + ' ayat', chapter.id));
}
chapterSelect.value = '19';
for (const [value, label] of Object.entries(labels)) filter.add(new Option(label, value));

function readForm() {
  const input = {
    santri_id: Number(studentSelect.value), surat_id: Number(chapterSelect.value),
    ayat_mulai: byId('start').valueAsNumber,
    status: form.elements.status.value,
  };
  if (byId('end').value || byId('end').validity.badInput) input.ayat_selesai = byId('end').valueAsNumber;
  if (byId('note').value.trim()) input.catatan = byId('note').value.trim();
  return input;
}

function renderHistory() {
  const id = Number(studentSelect.value);
  const name = students.find(s => s.id === id).nama;
  const all = historyFor(records, id);
  byId('avatar').textContent = name.split(' ').map(word => word[0]).join('');
  byId('student-name').textContent = name;
  byId('summary').textContent = all.length + ' setoran  ·  ' + all.filter(r => r.status === 'lancar').length + ' lancar';
  const list = byId('list');
  list.replaceChildren();
  const rows = historyFor(all, id, query.value, filter.value);
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.textContent = all.length ? 'Tidak ada setoran yang cocok. Coba ubah pencarian atau status.' : 'Belum ada setoran. Catat hafalan pertama ' + name + '.';
    list.append(empty);
  }
  for (const row of rows) {
    const item = byId('item').content.cloneNode(true);
    item.querySelector('.number').textContent = row.surat.nomor_surat;
    item.querySelector('strong').textContent = row.surat.nama_surat;
    const date = new Date(row.created_at).toLocaleDateString('id-ID', { ...wib, dateStyle: 'medium' });
    item.querySelector('.muted').textContent = 'Ayat ' + row.ayat + '  ·  ' + date;
    item.querySelector('.badge').textContent = row.status_label;
    item.querySelector('.badge').classList.add(row.status);
    item.querySelector('p').textContent = row.waktu_setor + ' · ' + (row.catatan || 'Tanpa catatan');
    list.append(item);
  }
  list.scrollTop = 0;
}

function showAll() {
  query.value = filter.value = '';
  renderHistory();
}

function clearFeedback() {
  byId('error').textContent = byId('saved').textContent = '';
}

studentSelect.onchange = () => {
  lastSave = null;
  byId('previous').hidden = true;
  byId('note').value = '';
  showAll();
};
chapterSelect.onchange = () => {
  byId('start').value = 1;
  byId('end').value = '';
};
query.oninput = filter.onchange = renderHistory;
form.oninput = clearFeedback;
form.onsubmit = event => {
  event.preventDefault();
  clearFeedback();
  const input = readForm();
  const result = simulate(input, records.length + 1);
  if (!result.body.success) {
    byId('error').textContent = Object.values(result.body.errors || {}).flat().join(' ') || result.body.message;
    byId(result.body.errors?.ayat_mulai ? 'start' : 'end').focus();
    return;
  }
  const row = result.body.data;
  lastSave = { input, result };
  byId('previous').hidden = false;
  records.unshift(row);
  showAll();
  byId('saved').textContent = row.surat.label + ' ayat ' + row.ayat + ' tersimpan untuk ' + row.santri.nama + ' di demo ini.';
  byId('note').value = '';
  byId('start').value = byId('end').value = '';
};

function inspect() {
  const scenario = byId('scenario').value;
  if (scenario === 'previous') return displayApi(lastSave.input, lastSave.result);
  const input = readForm();
  if (scenario !== 'form') {
    input.ayat_mulai = 1;
    input.ayat_selesai = 1;
    if (scenario === 'outside') input.santri_id = 999;
    if (scenario === 'limit') input.ayat_selesai = chapters.find(c => c.id === input.surat_id).jumlah_ayat + 1;
  }
  displayApi(input, simulate(input, records.length + 1));
}

function displayApi(input, result) {
  byId('payload').textContent = JSON.stringify(input, null, 2);
  byId('code-label').textContent = 'HTTP ' + result.code + ' · ' + result.body.message;
  byId('response').textContent = JSON.stringify(result.body, null, 2);
}

byId('scenario').onchange = inspect;
byId('api').onclick = () => {
  byId('scenario').value = lastSave && byId('saved').textContent ? 'previous' : 'form';
  inspect();
  byId('inspector').showModal();
};

byId('card').onclick = () => {
  const rows = historyFor(records, Number(studentSelect.value));
  byId('identity').textContent = byId('student-name').textContent + ' · Halaqah Utsman bin Affan';
  byId('caption').textContent = rows.length + ' setoran · ' + Object.entries(labels).map(([status, label]) =>
    rows.filter(row => row.status === status).length + ' ' + label.toLowerCase()).join(' · ');
  const body = document.querySelector('tbody');
  body.replaceChildren();
  for (const row of rows) {
    const tr = body.insertRow();
    tr.insertCell().textContent = row.tanggal_setoran_label;
    tr.insertCell().textContent = row.surat.nama_surat + ' ' + row.ayat;
    tr.insertCell().textContent = row.status_label;
  }
  byId('report').showModal();
};
byId('print').onclick = () => window.print();
for (const button of document.querySelectorAll('.close')) button.onclick = () => button.closest('dialog').close();
renderHistory();
