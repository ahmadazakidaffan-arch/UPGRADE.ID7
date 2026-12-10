/* UPGRADE.ID - Form Tambah/Edit Unit dengan dropdown dan riwayat perubahan */
(() => {
const BRAND = ['Samsung', 'Vivo', 'OPPO', 'Xiaomi', 'Redmi', 'POCO', 'Realme', 'Infinix', 'Tecno', 'ASUS', 'Huawei', 'Apple'];
const MODEL = {Samsung: ['Galaxy A02s', 'Galaxy A03s', 'Galaxy A12', 'Galaxy A32', 'Galaxy A52', 'Galaxy S21', 'Galaxy S22 Ultra'],
  Vivo: ['Y12', 'Y15', 'Y20', 'Y30', 'Y51', 'V21'], OPPO: ['A15', 'A16', 'A31', 'A54', 'Reno 5'], Xiaomi: ['Mi 10T', 'Mi 11', '11T', '12T'],
  Redmi: ['9A', '10C', 'Note 9', 'Note 10', 'Note 11'], POCO: ['M3', 'X3 Pro', 'F3', 'X5 Pro'], Realme: ['C11', 'C15', '5i', '8', '9 Pro'],
  Infinix: ['Hot 10', 'Note 10', 'Smart 5'], Tecno: ['Spark 7', 'Camon 17'], ASUS: ['ROG Phone 5', 'Zenfone 8'], Huawei: ['P30', 'Nova 7i'],
  Apple: ['iPhone 8 Plus', 'iPhone XR', 'iPhone 11', 'iPhone 12', 'iPhone 13']};
const RAM = ['2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB'], STO = ['16 GB', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB'];
const NET = ['3G', '4G LTE', '5G'], SIM = ['Single SIM', 'Dual SIM', 'eSIM', 'Hybrid SIM'], CAT = ['Android', 'iPhone'];
const KEL = ['Unit Only (HP saja)', 'Unit + Charger', 'Unit + Kabel Data', 'Unit + Adaptor Charger + Kabel Data', 'Unit + Dus', 'Unit + Dus + Charger', 'Fullset', 'Fullset + Bonus'];
const KELC = ['Dus original', 'Charger original', 'Kabel data', 'SIM ejector', 'Buku panduan', 'Garansi', 'Aksesori tambahan'];
const FIS = ['Like New', 'Mulus', 'Normal Pemakaian', 'Lecet Ringan', 'Lecet Sedang', 'Banyak Minus', 'Rusak'];
const FUN = ['Normal 100%', 'Normal dengan Minus', 'Perlu Perbaikan', 'Rusak / Mati Total'];
const MIN = ['LCD pernah diganti', 'LCD bergaris / Green Line', 'Burn-in', 'Touchscreen bermasalah', 'Baterai drop', 'Fingerprint rusak', 'Kamera bermasalah', 'Speaker bermasalah',
  'Mic bermasalah', 'Sinyal bermasalah', 'Charging bermasalah', 'Tombol bermasalah', 'Frame lecet / penyok', 'Backdoor retak', 'Mesin pernah diperbaiki'];
const WARNA = ['Black / Hitam', 'White / Putih', 'Blue / Biru', 'Green / Hijau', 'Red / Merah', 'Purple / Ungu', 'Silver', 'Gold', 'Gray / Abu-abu', 'Pink'];
const BAYAR = ['Tunai', 'Transfer', 'QRIS', 'E-wallet'];
const STAT = [['baru_dibeli', 'Baru dibeli'], ['dalam_pemeriksaan', 'Dalam pengecekan'], ['dalam_perbaikan', 'Dalam perbaikan'], ['siap_dijual', 'Siap dijual'],
  ['sudah_diposting', 'Sudah diposting'], ['booking', 'Booking'], ['retur', 'Retur'], ['dibatalkan', 'Dibatalkan']];
const ok = r => { if (r.error) throw r.error; return r.data; };
const tst = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); };

document.head.insertAdjacentHTML('beforeend', `<style>
.ck{display:flex;align-items:center;gap:8px;margin:0;color:var(--text);min-height:44px;font-size:15px}.ck input{width:20px;min-height:20px;height:20px;margin:0}
.chk{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;margin-bottom:14px}.sec-h{font-size:15px;font-weight:700;margin:20px 0 8px;color:var(--text)}
</style>`);

const sel = (n, l, list, v, req) => {
  const known = !v || list.includes(v);
  return `<label>${l}${req ? ' *' : ''}<select name="${n}"><option value="">Pilih...</option>${list.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}
    <option value="__o" ${known ? '' : 'selected'}>Lainnya</option></select></label>
    <input name="${n}_o" placeholder="Tulis manual" value="${known ? '' : esc(v)}" style="${known ? 'display:none;' : ''}margin:-8px 0 14px">`;
};
const chk = (n, list, vals) => `<div class="chk">${list.map(o => `<label class="ck"><input type="checkbox" name="${n}" value="${esc(o)}" ${vals.includes(o) ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div>`;
const inp = (n, l, v = '', t = 'text', x = '') => `<label>${l}<input name="${n}" type="${t}" value="${esc(v ?? '')}" ${t === 'number' ? 'inputmode="numeric" min="0" step="1"' : ''} ${x}></label>`;
const tx = a => (a || []).join(', ');

window.UNITFORM = async (v, ex, back, go) => {
  const u = ex ? ex.u : {}, p = ex ? ex.p : null, edit = !!ex, sold = edit && u.status === 'terjual', buy = !edit || !!p;
  let learned = [];
  try { learned = ok(await sb.from('units').select('brand,model').is('deleted_at', null).limit(1000)) || []; } catch (e) {}
  const models = b => [...new Set([...(MODEL[b] || []), ...learned.filter(x => x.brand === b).map(x => x.model)])].sort();
  const mi = (u.minus_items || []), mOther = mi.find(x => x.startsWith('Lainnya: '));
  v.innerHTML = `<h1>${edit ? 'Edit unit' : 'Tambah unit (pembelian)'}</h1><form id="uf" novalidate>
    <div class="sec-h">Identitas HP</div>
    ${sel('category', 'Kategori HP', CAT, u.category === 'Smartphone' ? 'Android' : (u.category || 'Android'), 1).replace(/<option value="">Pilih...<\/option>/, '').replace(/<option value="__o"[\s\S]*?<\/option>/, '')}
    ${sel('brand', 'Merek HP', BRAND, u.brand, 1)}
    ${inp('model', 'Tipe / model HP *', u.model, 'text', 'list="ml" autocomplete="off" placeholder="Ketik, pilih, atau tulis manual"')}<datalist id="ml"></datalist>
    ${sel('ram', 'RAM', RAM, u.ram)}${sel('storage', 'Penyimpanan internal', STO, u.storage)}${sel('color', 'Warna', WARNA, u.color)}${inp('imei', 'IMEI atau nomor seri (opsional)', u.imei)}
    <div class="sec-h">Jaringan dan SIM</div>${sel('network', 'Jaringan', NET, u.network)}${sel('sim', 'SIM card', SIM, u.sim)}
    <div class="sec-h">Kelengkapan</div>${sel('completeness', 'Kelengkapan unit', KEL, u.completeness)}
    <div class="lbl" style="margin-bottom:4px">Checklist kelengkapan</div>${chk('kc', KELC, u.completeness_items || [])}
    <div class="sec-h">Kondisi</div>${sel('physical_condition', 'Kondisi fisik', FIS, u.physical_condition)}${sel('function_condition', 'Kondisi fungsi', FUN, u.function_condition)}
    <div class="lbl" style="margin-bottom:4px">Checklist minus</div>${chk('km', MIN.concat('Lainnya'), mi.filter(x => MIN.includes(x)).concat(mOther ? ['Lainnya'] : []))}
    <input name="km_o" placeholder="Tulis minus lainnya" value="${esc(mOther ? mOther.slice(9) : '')}" style="${mOther ? '' : 'display:none;'}margin:-8px 0 14px">
    ${inp('minus_notes', 'Catatan minus', u.minus_notes)}
    ${sold ? '' : `<div class="sec-h">Status</div><label>Status unit<select name="status">${STAT.map(s => `<option value="${s[0]}" ${s[0] === (u.status || 'baru_dibeli') ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></label>`}
    <div class="sec-h">Harga dan pembelian</div>
    ${buy ? inp('purchase_date', 'Tanggal pembelian *', p ? p.purchase_date : ymd(new Date()), 'date') + inp('seller_name', 'Nama penjual atau sumber', p && p.seller_name) +
      inp('price', 'Harga beli (Rp) *', p ? p.price : '', 'number') + sel('payment_method', 'Metode pembayaran', BAYAR, p && p.payment_method) : ''}
    ${inp('planned_price', 'Harga jual yang direncanakan (Rp)', u.planned_price || '', 'number')}${inp('extra_cost', 'Biaya tambahan (Rp)', u.extra_cost || '', 'number')}${inp('notes', 'Catatan tambahan', u.notes)}
    <p class="err" id="ue" role="alert"></p>
    <button class="btn" id="us">${edit ? 'Simpan perubahan' : 'Simpan'}</button><button type="button" class="btn sec" id="ub" style="margin-top:10px">Batal</button></form>`;
  const f = $('#uf'), E = f.elements;
  const val = n => { const x = E[n]; if (!x) return ''; return x.value === '__o' ? (E[n + '_o'].value.trim() || 'Lainnya') : x.value.trim(); };
  const fillModels = () => { $('#ml').innerHTML = models(val('brand')).map(m => `<option value="${esc(m)}">`).join(''); };
  fillModels();
  f.addEventListener('change', e => {
    const n = e.target.name;
    if (e.target.tagName === 'SELECT' && E[n + '_o']) E[n + '_o'].style.display = e.target.value === '__o' ? '' : 'none';
    if (n === 'km') E.km_o.style.display = [...f.querySelectorAll('[name=km]')].some(c => c.checked && c.value === 'Lainnya') ? '' : 'none';
    if (n === 'brand') { fillModels(); if (e.target.value === 'Apple') E.category.value = 'iPhone'; }
  });
  $('#ub').onclick = back;
  f.onsubmit = async e => {
    e.preventDefault();
    const er = $('#ue'), num = n => { const s = E[n] ? E[n].value.trim() : ''; return s === '' ? 0 : Number(s); };
    er.textContent = '';
    const bad = m => { er.textContent = m; };
    if (!val('category') || !val('brand') || !E.model.value.trim()) return bad('Isi kategori, merek, dan tipe HP.');
    for (const [n, l] of [['planned_price', 'Harga jual rencana'], ['extra_cost', 'Biaya tambahan'], ['price', 'Harga beli']])
      if (E[n] && (!Number.isInteger(num(n)) || num(n) < 0)) return bad(l + ' harus angka bulat, 0 atau lebih.');
    if (buy && (!E.purchase_date.value || num('price') <= 0)) return bad('Isi tanggal pembelian dan harga beli (lebih dari 0).');
    const minus = [...f.querySelectorAll('[name=km]:checked')].map(c => c.value).filter(x => x !== 'Lainnya');
    if (f.querySelector('[name=km][value=Lainnya]').checked) minus.push('Lainnya: ' + (E.km_o.value.trim() || '-'));
    const n0 = x => x || null;
    const patch = {category: val('category'), brand: val('brand'), model: E.model.value.trim(), ram: n0(val('ram')), storage: n0(val('storage')), color: n0(val('color')),
      imei: n0(E.imei.value.trim()), network: n0(val('network')), sim: n0(val('sim')), completeness: n0(val('completeness')),
      completeness_items: [...f.querySelectorAll('[name=kc]:checked')].map(c => c.value), physical_condition: n0(val('physical_condition')),
      function_condition: n0(val('function_condition')), minus_items: minus, minus_notes: n0(E.minus_notes.value.trim()),
      planned_price: num('planned_price'), extra_cost: num('extra_cost'), notes: n0(E.notes.value.trim())};
    if (E.status) patch.status = E.status.value;
    const pp = buy ? {purchase_date: E.purchase_date.value, seller_name: n0(E.seller_name.value.trim()), price: num('price'), payment_method: n0(val('payment_method'))} : null;
    $('#us').disabled = true;
    try {
      if (!edit) {
        const nu = ok(await sb.from('units').insert({...patch, status: patch.status || 'baru_dibeli'}).select('id').single());
        const r = await sb.from('purchases').insert({unit_id: nu.id, ...pp, condition_notes: patch.physical_condition});
        if (r.error) { await sb.from('units').delete().eq('id', nu.id); throw r.error; }
        tst('Unit dan pembelian tersimpan'); return go(v, nu.id);
      }
      const L = {category: 'Kategori', brand: 'Merek', model: 'Model', ram: 'RAM', storage: 'Penyimpanan', color: 'Warna', imei: 'IMEI', network: 'Jaringan', sim: 'SIM',
        completeness: 'Kelengkapan', completeness_items: 'Checklist kelengkapan', physical_condition: 'Kondisi fisik', function_condition: 'Kondisi fungsi',
        minus_items: 'Daftar minus', minus_notes: 'Catatan minus', planned_price: 'Harga jual rencana', extra_cost: 'Biaya tambahan', notes: 'Catatan', status: 'Status'};
      const S = x => Array.isArray(x) ? tx(x) : (x ?? '') + '';
      const ch = {};
      Object.keys(patch).forEach(k => { if (S(u[k]) !== S(patch[k])) ch[L[k]] = [S(u[k]), S(patch[k])]; });
      if (pp) { const PL = {purchase_date: 'Tanggal pembelian', seller_name: 'Penjual', price: 'Harga beli', payment_method: 'Metode bayar'};
        Object.keys(pp).forEach(k => { if (S(p[k]) !== S(pp[k])) ch[PL[k]] = [S(p[k]), S(pp[k])]; }); }
      if (!Object.keys(ch).length) { tst('Tidak ada perubahan'); return back(); }
      if (!confirm('Simpan perubahan pada unit ini?\n' + Object.keys(ch).join(', '))) { $('#us').disabled = false; return; }
      ok(await sb.from('units').update(patch).eq('id', u.id).select('id'));
      if (pp) ok(await sb.from('purchases').update(pp).eq('id', p.id).select('id'));
      await sb.from('unit_history').insert({unit_id: u.id, changes: ch});
      tst('Perubahan tersimpan'); back();
    } catch (x) { bad('Gagal menyimpan: ' + (x.message || x)); $('#us').disabled = false; }
  };
};

window.UNITHIST = hs => `<section class="card" style="margin-bottom:12px"><h2>Riwayat perubahan</h2>${hs.length ? hs.map(h => `<div class="item" style="display:block">
  <div class="sub">${new Date(h.changed_at).toLocaleString('id-ID')}</div>${Object.entries(h.changes).map(([k, a]) => `<div>${esc(k)}: ${esc(a[0] || '-')} → ${esc(a[1] || '-')}</div>`).join('')}</div>`).join('')
  : '<p class="sub">Belum ada perubahan.</p>'}</section>`;
})();
