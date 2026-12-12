/* UPGRADE.ID - Tahap 4: form unit dengan dropdown, edit unit, riwayat perubahan (versi 4b) */
(() => {
const F = window.FITUR || (window.FITUR = {});
const L = {
  kategori: ['Android', 'iPhone'],
  merek: ['Samsung', 'Vivo', 'OPPO', 'Xiaomi', 'Redmi', 'POCO', 'Realme', 'Infinix', 'Tecno', 'ASUS', 'Huawei', 'Apple'],
  ram: ['2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB'],
  storage: ['16 GB', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB'],
  net: ['3G', '4G LTE', '5G'],
  sim: ['Single SIM', 'Dual SIM', 'eSIM', 'Hybrid SIM'],
  lengkap: ['Unit Only (HP saja)', 'Unit + Charger', 'Unit + Kabel Data', 'Unit + Adaptor Charger + Kabel Data', 'Unit + Dus', 'Unit + Dus + Charger', 'Fullset', 'Fullset + Bonus'],
  acc: ['Dus original', 'Charger original', 'Kabel data', 'SIM ejector', 'Buku panduan', 'Garansi', 'Aksesori tambahan'],
  fisik: ['Like New', 'Mulus', 'Normal Pemakaian', 'Lecet Ringan', 'Lecet Sedang', 'Banyak Minus', 'Rusak'],
  fungsi: ['Normal 100%', 'Normal dengan Minus', 'Perlu Perbaikan', 'Rusak / Mati Total'],
  minus: ['LCD pernah diganti', 'LCD bergaris / Green Line', 'Burn-in', 'Touchscreen bermasalah', 'Baterai drop', 'Fingerprint rusak', 'Kamera bermasalah', 'Speaker bermasalah', 'Mic bermasalah', 'Sinyal bermasalah', 'Charging bermasalah', 'Tombol bermasalah', 'Frame lecet / penyok', 'Backdoor retak', 'Mesin pernah diperbaiki', 'Lainnya'],
  warna: ['Black / Hitam', 'White / Putih', 'Blue / Biru', 'Green / Hijau', 'Red / Merah', 'Purple / Ungu', 'Silver', 'Gold', 'Gray / Abu-abu', 'Pink'],
  status: [['baru_dibeli', 'Baru dibeli'], ['dalam_pemeriksaan', 'Dalam pengecekan'], ['dalam_perbaikan', 'Dalam perbaikan'], ['siap_dijual', 'Siap dijual'],
    ['sudah_diposting', 'Sudah diposting'], ['booking', 'Booking'], ['terjual', 'Terjual'], ['retur', 'Retur'], ['dibatalkan', 'Dibatalkan']],
  bayar: ['Tunai', 'Transfer', 'QRIS', 'E-wallet']
};
const MODEL = {
  Samsung: ['Samsung Galaxy A02s', 'Samsung Galaxy A03s', 'Samsung Galaxy A12', 'Samsung Galaxy A32', 'Samsung Galaxy A52', 'Samsung Galaxy S21', 'Samsung S22 Ultra'],
  Vivo: ['Vivo Y12', 'Vivo Y15', 'Vivo Y20', 'Vivo Y30', 'Vivo Y51', 'Vivo V20'],
  OPPO: ['OPPO A15', 'OPPO A16', 'OPPO A53', 'OPPO A54', 'OPPO Reno5'],
  Xiaomi: ['Xiaomi Mi 10T', 'Xiaomi 11T', 'Xiaomi 12'],
  Redmi: ['Redmi 9A', 'Redmi 9C', 'Redmi Note 8', 'Redmi Note 9', 'Redmi Note 10', 'Redmi Note 11'],
  POCO: ['POCO M3', 'POCO X3 NFC', 'POCO X3 Pro', 'POCO F3'],
  Realme: ['Realme C11', 'Realme C15', 'Realme C25', 'Realme 6', 'Realme 8'],
  Infinix: ['Infinix Hot 10', 'Infinix Hot 11', 'Infinix Note 10'],
  Tecno: ['Tecno Spark 7', 'Tecno Spark 8', 'Tecno Camon 17'],
  ASUS: ['ASUS ROG Phone 5', 'ASUS Zenfone 8'],
  Huawei: ['Huawei Nova 7i', 'Huawei P30'],
  Apple: ['iPhone 8', 'iPhone X', 'iPhone XR', 'iPhone 11', 'iPhone 12', 'iPhone 13']
};
const LBL = {category: 'Kategori', brand: 'Merek', model: 'Model', ram: 'RAM', storage: 'Penyimpanan', color: 'Warna', network: 'Jaringan', sim_type: 'SIM',
  completeness: 'Kelengkapan', accessories: 'Checklist kelengkapan', physical_condition: 'Kondisi fisik', function_condition: 'Kondisi fungsi',
  minus_list: 'Daftar minus', minus_notes: 'Catatan minus', status: 'Status', planned_price: 'Harga jual rencana', extra_cost: 'Biaya tambahan', imei: 'IMEI',
  notes: 'Catatan', 'purchases.price': 'Harga beli', 'purchases.purchase_date': 'Tanggal beli', 'purchases.seller_name': 'Sumber pembelian', 'purchases.payment_method': 'Metode bayar'};
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); };
const ok = r => { if (r.error) throw r.error; return r.data; };

document.head.insertAdjacentHTML('beforeend', `<style>
.chk{border:1px solid var(--line);border-radius:12px;padding:6px 12px;margin-bottom:14px}.chk legend{font-size:14px;color:var(--mute);padding:0 6px}
.ck{display:flex;align-items:center;min-height:44px;margin:0;color:var(--text)}.ck input{display:inline-block;width:auto;min-height:0;margin:0 10px 0 0}
[hidden]{display:none!important}
.fh{font-size:13px;margin-top:10px}.fh s{color:var(--mute)}
</style>`);

const sel = (n, l, opts, val, other) => {
  val = val || '';
  const known = opts.includes(val), useOther = other && val && !known, o = opts.slice();
  if (!other && val && !known) o.push(val);
  if (other) o.push('Lainnya');
  const cur = useOther ? 'Lainnya' : val;
  return `<label>${l}<select name="${n}" data-o="${other ? 1 : 0}"><option value="">Pilih...</option>${o.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` +
    (other ? `<label class="ox" data-for="${n}" style="${useOther ? '' : 'display:none'}">${l.replace(' *', '')}, tulis sendiri<input name="${n}_x" value="${useOther ? esc(val) : ''}"></label>` : '');
};
const chk = (n, l, opts, vals) => `<fieldset class="chk"><legend>${l}</legend>${opts.map(x =>
  `<label class="ck"><input type="checkbox" name="${n}" value="${esc(x)}" ${(vals || []).includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}</fieldset>`;
const money = (n, l, val) => `<label>${l}<input name="${n}" type="text" inputmode="numeric" data-rp autocomplete="off" value="${val ? fmtNum(val) : ''}"></label>`;
const inp = (n, l, val, t = 'text', extra = '') => `<label>${l}<input name="${n}" type="${t}" value="${esc(val ?? '')}" ${extra}></label>`;

F.formUnit = async (v, id, back) => {
  v.innerHTML = '<p class="empty">Memuat data...</p>';
  let u = {}, p = {}, rows = [];
  try {
    if (id) {
      const [a, b] = await Promise.all([sb.from('units').select('*').eq('id', id).is('deleted_at', null).maybeSingle(),
        sb.from('purchases').select('*').eq('unit_id', id).is('deleted_at', null).maybeSingle()]);
      u = ok(a); p = ok(b) || {};
      if (!u) { toast('Unit tidak ditemukan'); return back(); }
    }
    rows = ok(await sb.from('units').select('brand,model').is('deleted_at', null)) || [];
  } catch (e) { toast('Gagal memuat: ' + (e.message || e)); return back(); }
  const sold = u.status === 'terjual';
  const stat = L.status.filter(s => s[0] !== 'terjual' || sold);
  v.innerHTML = `<h1>${id ? 'Edit unit' : 'Tambah unit (pembelian)'}</h1><form id="uf" class="stack" novalidate>
    <h2>Identitas HP</h2>${sel('category', 'Kategori *', L.kategori, u.category)}${sel('brand', 'Merek *', L.merek, u.brand, 1)}
    <label>Tipe / model *<input name="model" list="ml" autocomplete="off" value="${esc(u.model || '')}" placeholder="Ketik atau pilih model"></label><datalist id="ml"></datalist>
    ${sel('ram', 'RAM', L.ram, u.ram, 1)}${sel('storage', 'Penyimpanan internal', L.storage, u.storage, 1)}${sel('color', 'Warna', L.warna, u.color, 1)}${inp('imei', 'IMEI atau nomor seri (opsional)', u.imei)}
    <h2>Jaringan</h2>${sel('network', 'Jaringan', L.net, u.network)}${sel('sim_type', 'SIM card', L.sim, u.sim_type)}
    <h2>Kelengkapan</h2>${sel('completeness', 'Kelengkapan', L.lengkap, u.completeness, 1)}${chk('accessories', 'Checklist kelengkapan', L.acc, u.accessories)}
    <h2>Kondisi</h2>${sel('physical_condition', 'Kondisi fisik', L.fisik, u.physical_condition)}${sel('function_condition', 'Kondisi fungsi', L.fungsi, u.function_condition)}
    ${chk('minus_list', 'Daftar minus', L.minus, u.minus_list)}${inp('minus_notes', 'Catatan minus', u.minus_notes)}
    <h2>Pembelian dan harga</h2>${inp('purchase_date', 'Tanggal pembelian *', p.purchase_date || ymd(new Date()), 'date')}${inp('seller_name', 'Sumber atau nama penjual', p.seller_name)}
    ${money('price', 'Harga beli (Rp) *', p.price)}${sel('payment_method', 'Metode pembayaran', L.bayar, p.payment_method)}
    ${money('planned_price', 'Harga jual rencana (Rp)', u.planned_price)}
    ${money('extra_cost', 'Biaya tambahan (Rp)', u.extra_cost)}
    <label>Status unit<select name="status" ${sold ? 'disabled' : ''}>${stat.map(s => `<option value="${s[0]}" ${s[0] === (u.status || 'baru_dibeli') ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></label>
    ${inp('notes', 'Catatan tambahan', u.notes)}<p class="err" id="fe" role="alert"></p>
    <button class="btn" id="fs">${id ? 'Simpan perubahan' : 'Simpan'}</button><button type="button" class="btn sec" id="fb">Batal</button></form>`;
  const f = $('#uf');
  const g = n => { const e = f.elements[n]; return e.dataset.o === '1' && e.value === 'Lainnya' ? f.elements[n + '_x'].value.trim() : e.value.trim(); };
  const ga = n => [...f.querySelectorAll(`input[name="${n}"]:checked`)].map(x => x.value);
  const models = () => { const b = f.elements.brand.value === 'Lainnya' ? f.elements.brand_x.value.trim() : f.elements.brand.value;
    $('#ml').innerHTML = [...new Set([...(MODEL[b] || []), ...rows.filter(r => !b || r.brand === b).map(r => r.model)])].map(m => `<option value="${esc(m)}">`).join(''); };
  f.onchange = e => { const o = f.querySelector(`.ox[data-for="${e.target.name}"]`); if (o) o.style.display = e.target.value === 'Lainnya' ? '' : 'none'; if (e.target.name === 'brand') models(); };
  models();
  $('#fb').onclick = back;
  f.onsubmit = async e => {
    e.preventDefault();
    const fe = $('#fe'), num = n => parseRp(f.elements[n].value);
    const price = num('price'), plan = num('planned_price'), extra = num('extra_cost');
    fe.textContent = '';
    if (!g('category')) return fe.textContent = 'Pilih kategori.';
    if (!g('brand')) return fe.textContent = 'Isi merek.';
    if (!g('model')) return fe.textContent = 'Isi tipe atau model.';
    if (!f.elements.purchase_date.value) return fe.textContent = 'Isi tanggal pembelian.';
    if (![price, plan, extra].every(Number.isInteger) || price <= 0 || plan < 0 || extra < 0) return fe.textContent = 'Harga beli harus lebih dari 0, dan semua nominal harus angka bulat.';
    const U = {category: g('category'), brand: g('brand'), model: g('model'), ram: g('ram') || null, storage: g('storage') || null, color: g('color') || null,
      imei: g('imei') || null, network: g('network') || null, sim_type: g('sim_type') || null, completeness: g('completeness') || null, accessories: ga('accessories'),
      physical_condition: g('physical_condition') || null, function_condition: g('function_condition') || null, minus_list: ga('minus_list'),
      minus_notes: g('minus_notes') || null, planned_price: plan, extra_cost: extra, notes: g('notes') || null};
    if (!sold) U.status = f.elements.status.value;
    const P = {purchase_date: f.elements.purchase_date.value, seller_name: g('seller_name') || null, price, payment_method: g('payment_method') || null};
    if (id && !confirm('Simpan perubahan data unit ini?')) return;
    $('#fs').disabled = true;
    try {
      if (id) {
        if (!ok(await sb.from('units').update(U).eq('id', id).select('id')).length) throw new Error('Perubahan tidak tersimpan.');
        if (p.id) ok(await sb.from('purchases').update(P).eq('id', p.id).select('id'));
        toast('Perubahan tersimpan'); back();
      } else {
        const n = ok(await sb.from('units').insert(U).select('id').single());
        const r = await sb.from('purchases').insert({unit_id: n.id, condition_notes: U.physical_condition, ...P});
        if (r.error) { await sb.from('units').delete().eq('id', n.id); throw r.error; }
        toast('Unit dan pembelian tersimpan'); location.hash = '#unit/' + n.id;
      }
    } catch (x) { fe.textContent = 'Gagal menyimpan: ' + (x.message || x); $('#fs').disabled = false; }
  };
};

/* ---------- Sambungkan ke halaman yang sudah ada ---------- */
const inv0 = F.inventaris;
F.inventaris = async (v, ...a) => {
  await inv0(v, ...a);
  const ul = $('#ul'); if (!ul) return;
  const add = () => ul.querySelectorAll('a.card:not([data-x])').forEach(c => {
    c.dataset.x = 1; c.insertAdjacentHTML('beforeend', `<button class="btn sec sm" data-edit="${c.getAttribute('href').split('/')[1]}">Edit</button>`);
  });
  new MutationObserver(add).observe(ul, {childList: true}); add();
  ul.addEventListener('click', e => { const b = e.target.closest('[data-edit]'); if (b) { e.preventDefault(); F.formUnit(v, b.dataset.edit, () => F.inventaris(v)); } });
  $('#add').onclick = () => F.formUnit(v, null, () => F.inventaris(v));
};
const trx0 = F.transaksi;
F.transaksi = v => { const r = trx0(v); $('#tb').onclick = () => F.formUnit(v, null, () => F.transaksi(v)); return r; };

const unit0 = F.unit;
F.unit = async (v, id) => {
  await unit0(v, id);
  const box = v.querySelector('.stack'); if (!box || !v.querySelector('#arep,#csale')) return;
  box.insertAdjacentHTML('afterbegin', '<button class="btn sec" id="edt">Edit data unit</button>');
  $('#edt').onclick = () => F.formUnit(v, id, () => F.unit(v, id));
  try {
    const [d, h] = await Promise.all([sb.from('units').select('network,sim_type,accessories,minus_list,minus_notes,completeness').eq('id', id).maybeSingle(),
      sb.from('unit_history').select('changed_at,changes').eq('unit_id', id).order('changed_at', {ascending: false}).limit(15)]);
    const x = ok(d) || {}, hist = ok(h) || [], row = (a, b) => b && b.length ? `<div class="kv"><span class="lbl">${a}</span><b>${esc(Array.isArray(b) ? b.join(', ') : b)}</b></div>` : '';
    const fmt = (k, val) => val == null || val === '' ? '(kosong)' : Array.isArray(val) ? (val.length ? val.join(', ') : '(kosong)') : /price|cost/.test(k) && typeof val === 'number' ? rp(val) : String(val);
    v.insertAdjacentHTML('beforeend', `<section class="card" style="margin-top:12px"><h2>Detail tambahan</h2>${row('Jaringan', x.network)}${row('SIM', x.sim_type)}
      ${row('Kelengkapan', x.completeness)}${row('Checklist kelengkapan', x.accessories)}${row('Minus', x.minus_list)}${row('Catatan minus', x.minus_notes)}
      ${[x.network, x.sim_type, x.completeness, (x.accessories || []).length, (x.minus_list || []).length, x.minus_notes].some(Boolean) ? '' : '<p class="sub">Belum diisi. Tekan Edit data unit untuk melengkapi.</p>'}</section>
      <section class="card" style="margin-top:12px"><h2>Riwayat perubahan</h2>${hist.length ? hist.map(r => `<div class="item" style="display:block"><div class="sub">${new Date(r.changed_at).toLocaleString('id-ID', {dateStyle: 'medium', timeStyle: 'short'})}</div>
      ${Object.entries(r.changes).map(([k, c]) => `<div class="fh"><b>${esc(LBL[k] || k)}</b>: <s>${esc(fmt(k, c.sebelum))}</s> → ${esc(fmt(k, c.sesudah))}</div>`).join('')}</div>`).join('') : '<p class="sub">Belum ada perubahan data.</p>'}</section>`);
  } catch (e) { /* bagian tambahan gagal dimuat, halaman utama tetap tampil */ }
};
})();
