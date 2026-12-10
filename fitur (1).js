/* UPGRADE.ID - Tahap 2: Inventaris, Pembelian, Perbaikan, Penjualan */
(() => {
const STATUS = {baru_dibeli: 'Baru dibeli', dalam_pemeriksaan: 'Dalam pemeriksaan', dalam_perbaikan: 'Dalam perbaikan', siap_dijual: 'Siap dijual', terjual: 'Terjual', dibatalkan: 'Dibatalkan / bermasalah'};
const KAT = ['LCD', 'Baterai', 'Frame', 'Backdoor', 'Kamera', 'Speaker', 'Mikrofon', 'Konektor charger', 'Mesin / motherboard', 'Software', 'Lainnya'];
const PLAT = ['Facebook Marketplace', 'WhatsApp', 'Shopee', 'Tokopedia', 'COD', 'Lainnya'];
const BAYAR = ['Tunai', 'Transfer', 'QRIS', 'E-wallet'];
const opt = a => a.map(x => [x, x]);
const today = () => ymd(new Date());
const F = window.FITUR = {};
let UN = [], q = '', fs = 'semua';

document.head.insertAdjacentHTML('beforeend', `<style>
select{display:block;width:100%;margin-top:6px;min-height:48px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--text)}
.btn.sec{background:transparent;border:1px solid var(--line);color:var(--text)}
.btn.sm{min-height:40px;width:auto;padding:0 14px}
.badge{font-size:12px;padding:2px 10px;border-radius:999px;border:1px solid var(--line);color:var(--mute);white-space:nowrap}
.badge.ok{border-color:var(--good);color:var(--good)}
.toast{position:fixed;left:50%;transform:translateX(-50%);bottom:84px;background:var(--text);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:20;max-width:90%}
.stack>*+*{margin-top:10px}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.kv{display:flex;justify-content:space-between;gap:12px;padding:6px 0}.kv b{font-variant-numeric:tabular-nums}
.back{display:inline-block;color:var(--mute);margin-bottom:8px;min-height:32px}
</style>`);

const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); };
const ok = r => { if (r.error) throw r.error; return r.data; };
const err = e => /duplicate|unique/i.test(e.message || '') ? 'Data ini sudah tercatat, tidak boleh ganda.' : (e.message || String(e));
const fail = (v, e) => { v.innerHTML = `<p class="empty">Data belum bisa dimuat. Periksa koneksi internet, lalu muat ulang.<br><small>${esc(err(e))}</small></p>`; };
const go = (v, id) => location.hash === '#unit/' + id ? F.unit(v, id) : (location.hash = '#unit/' + id);

function form(v, title, fields, save, back) {
  v.innerHTML = `<h1>${title}</h1><form id="ff" novalidate class="stack">${fields.map(f => {
    const a = `name="${f.n}"`;
    const c = f.t === 'select'
      ? `<select ${a}>${f.o.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`
      : `<input ${a} type="${f.t || 'text'}" value="${esc(f.v ?? '')}" ${f.t === 'number' ? 'inputmode="numeric" min="0" step="1"' : ''}>`;
    return `<label>${f.l}${f.req ? ' *' : ''}${c}</label>`;
  }).join('')}<p class="err" id="fe" role="alert"></p><button class="btn" id="fs">Simpan</button><button type="button" class="btn sec" id="fb">Batal</button></form>`;
  $('#fb').onclick = back;
  $('#ff').onsubmit = async e => {
    e.preventDefault();
    const fe = $('#fe'), d = {};
    fe.textContent = '';
    for (const f of fields) {
      const raw = e.target.elements[f.n].value.trim();
      if (f.req && !raw) { fe.textContent = 'Isi kolom ' + f.l + '.'; return; }
      if (f.t === 'number') {
        const n = raw === '' ? 0 : Number(raw);
        if (!Number.isInteger(n) || n < 0) { fe.textContent = f.l + ' harus angka bulat, 0 atau lebih.'; return; }
        if (f.pos && n <= 0) { fe.textContent = f.l + ' harus lebih dari 0.'; return; }
        d[f.n] = n;
      } else d[f.n] = raw || null;
    }
    $('#fs').disabled = true;
    try { await save(d); } catch (x) { fe.textContent = 'Gagal menyimpan: ' + err(x); $('#fs').disabled = false; }
  };
}

async function loadUnits() {
  const [u, f] = await Promise.all([
    all(() => sb.from('units').select('*').is('deleted_at', null).order('created_at', {ascending: false}).order('id')),
    all(() => sb.from('unit_financials').select('*').order('unit_id'))
  ]);
  const m = new Map(f.map(x => [x.unit_id, x]));
  return u.map(x => ({...x, ...m.get(x.id), id: x.id}));
}

/* ---------- Form pembelian, perbaikan, penjualan ---------- */
function addUnit(v, back) {
  form(v, 'Pembelian unit baru', [
    {n: 'brand', l: 'Merek', req: 1}, {n: 'model', l: 'Model', req: 1},
    {n: 'ram', l: 'RAM'}, {n: 'storage', l: 'Penyimpanan'}, {n: 'color', l: 'Warna'}, {n: 'imei', l: 'IMEI atau nomor seri (opsional)'},
    {n: 'physical_condition', l: 'Kondisi fisik'}, {n: 'function_condition', l: 'Kondisi fungsi'}, {n: 'completeness', l: 'Kelengkapan'},
    {n: 'purchase_date', l: 'Tanggal pembelian', t: 'date', v: today(), req: 1}, {n: 'seller_name', l: 'Nama penjual atau sumber'},
    {n: 'price', l: 'Harga beli (Rp)', t: 'number', req: 1, pos: 1}, {n: 'payment_method', l: 'Metode pembayaran', t: 'select', o: opt(BAYAR)},
    {n: 'planned_price', l: 'Harga jual yang direncanakan (Rp)', t: 'number'}, {n: 'notes', l: 'Catatan'}
  ], async d => {
    const u = ok(await sb.from('units').insert({brand: d.brand, model: d.model, ram: d.ram, storage: d.storage, color: d.color, imei: d.imei,
      physical_condition: d.physical_condition, function_condition: d.function_condition, completeness: d.completeness,
      planned_price: d.planned_price, notes: d.notes}).select('id').single());
    const r = await sb.from('purchases').insert({unit_id: u.id, purchase_date: d.purchase_date, seller_name: d.seller_name,
      price: d.price, payment_method: d.payment_method, condition_notes: d.physical_condition});
    if (r.error) { await sb.from('units').delete().eq('id', u.id); throw r.error; }
    toast('Unit dan pembelian tersimpan');
    go(v, u.id);
  }, back);
}

function repairForm(v, id, back) {
  form(v, 'Catat perbaikan', [
    {n: 'repair_date', l: 'Tanggal', t: 'date', v: today(), req: 1}, {n: 'category', l: 'Kategori', t: 'select', o: opt(KAT)},
    {n: 'damage', l: 'Jenis kerusakan'}, {n: 'part_name', l: 'Komponen yang diganti'}, {n: 'supplier', l: 'Toko atau pemasok sparepart'},
    {n: 'part_cost', l: 'Harga komponen (Rp)', t: 'number'}, {n: 'service_cost', l: 'Biaya jasa servis (Rp)', t: 'number'},
    {n: 'extra_cost', l: 'Biaya tambahan (Rp)', t: 'number'}, {n: 'notes', l: 'Catatan'}
  ], async d => {
    if (d.part_cost + d.service_cost + d.extra_cost <= 0) throw new Error('Isi minimal satu biaya.');
    ok(await sb.from('repairs').insert({unit_id: id, ...d}).select('id').single());
    toast('Perbaikan tersimpan'); go(v, id);
  }, back);
}

function saleForm(v, id, back) {
  form(v, 'Catat penjualan', [
    {n: 'sale_date', l: 'Tanggal penjualan', t: 'date', v: today(), req: 1}, {n: 'sale_price', l: 'Harga jual (Rp)', t: 'number', req: 1, pos: 1},
    {n: 'buyer_name', l: 'Nama pembeli (opsional)'}, {n: 'platform', l: 'Platform penjualan', t: 'select', o: opt(PLAT)},
    {n: 'payment_method', l: 'Metode pembayaran', t: 'select', o: opt(BAYAR)}, {n: 'platform_fee', l: 'Biaya admin marketplace (Rp)', t: 'number'},
    {n: 'shipping_cost', l: 'Ongkir ditanggung penjual (Rp)', t: 'number'}, {n: 'other_cost', l: 'Biaya lainnya (Rp)', t: 'number'}, {n: 'notes', l: 'Catatan'}
  ], async d => {
    ok(await sb.from('sales').insert({unit_id: id, ...d}).select('id').single());
    toast('Penjualan tersimpan, status unit menjadi Terjual'); go(v, id);
  }, back);
}

async function pickUnit(v, kind) {
  try {
    const list = (await loadUnits()).filter(u => u.status !== 'terjual' && u.status !== 'dibatalkan');
    if (!list.length) return toast('Belum ada unit yang tersedia. Catat pembelian dulu.');
    const back = () => F.transaksi(v);
    form(v, kind === 'repair' ? 'Pilih unit yang diperbaiki' : 'Pilih unit yang dijual',
      [{n: 'unit', l: 'Unit', t: 'select', o: list.map(u => [u.id, `${u.brand} ${u.model} (${STATUS[u.status]})`])}],
      async d => (kind === 'repair' ? repairForm : saleForm)(v, d.unit, back), back);
  } catch (e) { toast(err(e)); }
}

/* ---------- Inventaris ---------- */
F.inventaris = async v => {
  v.innerHTML = '<p class="empty">Memuat data...</p>';
  try { UN = await loadUnits(); } catch (e) { return fail(v, e); }
  v.innerHTML = `<h1>Inventaris</h1><button class="btn" id="add">Tambah unit (pembelian)</button>
    <div class="two" style="margin-top:12px"><input id="sq" placeholder="Cari merek atau model" value="${esc(q)}" aria-label="Cari">
    <select id="sf" aria-label="Filter status"><option value="semua">Semua status</option>${Object.entries(STATUS).map(([k, t]) =>
      `<option value="${k}" ${k === fs ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="stack" id="ul" style="margin-top:12px"></div>`;
  const draw = () => {
    const l = UN.filter(u => (fs === 'semua' || u.status === fs) && `${u.brand} ${u.model}`.toLowerCase().includes(q.toLowerCase()));
    $('#ul').innerHTML = l.length ? l.map(u => {
      const est = u.status === 'terjual' ? u.net_profit : (u.planned_price || 0) - (u.total_capital || 0);
      return `<a class="card" href="#unit/${u.id}" style="display:block"><div class="kv"><b>${esc(u.brand)} ${esc(u.model)}</b>
        <span class="badge ${u.status === 'terjual' ? 'ok' : ''}">${STATUS[u.status]}</span></div>
        <div class="sub">${esc([u.ram, u.storage, u.color].filter(Boolean).join(', ') || 'Spesifikasi belum diisi')}</div>
        <div class="kv"><span class="lbl">Total modal</span><b>${rp(u.total_capital)}</b></div>
        <div class="kv"><span class="lbl">${u.status === 'terjual' ? 'Keuntungan bersih' : 'Estimasi untung'}</span>
        <b class="${est < 0 ? 'bad' : 'good'}">${rp(est)}</b></div></a>`;
    }).join('') : '<p class="empty">Tidak ada unit yang cocok. Tekan Tambah unit untuk mencatat pembelian.</p>';
  };
  $('#sq').oninput = e => { q = e.target.value; draw(); };
  $('#sf').onchange = e => { fs = e.target.value; draw(); };
  $('#add').onclick = () => addUnit(v, () => F.inventaris(v));
  draw();
};

/* ---------- Detail unit ---------- */
F.unit = async (v, id) => {
  v.innerHTML = '<p class="empty">Memuat data...</p>';
  try {
    const [u, f, p, r, s] = (await Promise.all([
      sb.from('units').select('*').eq('id', id).is('deleted_at', null).maybeSingle(),
      sb.from('unit_financials').select('*').eq('unit_id', id).maybeSingle(),
      sb.from('purchases').select('*').eq('unit_id', id).is('deleted_at', null).maybeSingle(),
      sb.from('repairs').select('*').eq('unit_id', id).is('deleted_at', null).order('repair_date', {ascending: false}),
      sb.from('sales').select('*').eq('unit_id', id).is('deleted_at', null).maybeSingle()
    ])).map(ok);
    if (!u) { v.innerHTML = '<p class="empty">Unit tidak ditemukan.</p><a class="back" href="#inventaris">Kembali ke Inventaris</a>'; return; }
    const sold = !!s, cap = f ? f.total_capital : 0, back = () => go(v, id);
    const kv = (a, b, c = '') => `<div class="kv"><span class="lbl">${a}</span><b class="${c}">${b}</b></div>`;
    const spec = [['Merek', u.brand], ['Model', u.model], ['RAM', u.ram], ['Penyimpanan', u.storage], ['Warna', u.color], ['IMEI', u.imei],
      ['Kondisi fisik', u.physical_condition], ['Kondisi fungsi', u.function_condition], ['Kelengkapan', u.completeness], ['Catatan', u.notes]]
      .filter(x => x[1]).map(x => kv(x[0], esc(x[1]))).join('');
    v.innerHTML = `<a class="back" href="#inventaris">Kembali ke Inventaris</a>
      <div class="kv"><h1 style="margin:0">${esc(u.brand)} ${esc(u.model)}</h1><span class="badge ${sold ? 'ok' : ''}">${STATUS[u.status]}</span></div>
      <section class="card" style="margin:12px 0">${spec}</section>
      <section class="card" style="margin-bottom:12px"><h2>Modal dan keuntungan</h2>
        ${kv('Harga beli' + (p ? ', ' + tgl(p.purchase_date) : ''), rp(f && f.purchase_price))}${kv('Biaya perbaikan', rp(f && f.repair_cost))}
        ${kv('Biaya tambahan', rp(u.extra_cost))}${kv('Total modal', rp(cap))}
        ${sold ? kv('Harga jual, ' + tgl(s.sale_date), rp(s.sale_price)) + kv('Biaya penjualan', rp(s.selling_cost)) +
          kv(f.net_profit < 0 ? 'Kerugian' : 'Keuntungan bersih', rp(f.net_profit), f.net_profit < 0 ? 'bad' : 'good') +
          kv('Persentase untung / margin', `${f.profit_percent ?? 0}% / ${f.margin_percent ?? 0}%`) + kv('Lama tersimpan', (f.days_held ?? 0) + ' hari')
        : kv('Harga jual rencana', rp(u.planned_price)) + kv('Estimasi untung', rp((u.planned_price || 0) - cap), (u.planned_price || 0) - cap < 0 ? 'bad' : 'good') +
          '<p class="note">Estimasi saja. Keuntungan baru terealisasi setelah unit terjual.</p>'}</section>
      <section class="card" style="margin-bottom:12px"><h2>Riwayat perbaikan</h2>${r.length ? r.map(x => `<div class="item kv">
        <div><div>${esc(x.category)}${x.part_name ? ', ' + esc(x.part_name) : ''}</div><div class="sub">${tgl(x.repair_date)}${x.supplier ? ', ' + esc(x.supplier) : ''}</div></div>
        <div><b>${rp(x.total_cost)}</b><br><button class="btn sec sm" data-rd="${x.id}">Hapus</button></div></div>`).join('')
        : '<p class="sub">Belum ada perbaikan.</p>'}</section>
      <div class="stack">
        ${sold ? '<button class="btn sec" id="csale">Batalkan penjualan</button>' : `<button class="btn" id="arep">Tambah perbaikan</button>
        <button class="btn" id="asale">Jual unit</button><label>Ubah status<select id="st">${Object.entries(STATUS).filter(k => k[0] !== 'terjual')
          .map(([k, t]) => `<option value="${k}" ${k === u.status ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <button class="btn ghost" id="del">Hapus unit</button>`}</div>`;
    const run = async (fn, msg) => { try { await fn(); toast(msg); F.unit(v, id); } catch (e) { toast('Gagal: ' + err(e)); } };
    v.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => confirm('Hapus biaya perbaikan ini? Catatan kas ikut dikoreksi.') &&
      run(async () => ok(await sb.from('repairs').update({deleted_at: new Date().toISOString()}).eq('id', b.dataset.rd).select('id')), 'Perbaikan dihapus'));
    if (sold) $('#csale').onclick = () => confirm('Batalkan penjualan? Status kembali Siap dijual dan pemasukan kas dikoreksi.') &&
      run(async () => ok(await sb.from('sales').update({deleted_at: new Date().toISOString()}).eq('id', s.id).select('id')), 'Penjualan dibatalkan');
    else {
      $('#arep').onclick = () => repairForm(v, id, back);
      $('#asale').onclick = () => saleForm(v, id, back);
      $('#st').onchange = e => run(async () => ok(await sb.from('units').update({status: e.target.value}).eq('id', id).select('id')), 'Status diperbarui');
      $('#del').onclick = () => confirm('Hapus unit ini beserta pembelian dan perbaikannya? Catatan kas ikut dikoreksi.') && (async () => {
        try {
          const t = new Date().toISOString();
          for (const tb of ['repairs', 'purchases']) { const x = await sb.from(tb).update({deleted_at: t}).eq('unit_id', id).is('deleted_at', null); if (x.error) throw x.error; }
          ok(await sb.from('units').update({deleted_at: t}).eq('id', id).select('id'));
          toast('Unit dihapus'); location.hash = '#inventaris';
        } catch (e) { toast('Gagal: ' + err(e)); }
      })();
    }
  } catch (e) { fail(v, e); }
};

/* ---------- Transaksi ---------- */
F.transaksi = async v => {
  v.innerHTML = `<h1>Transaksi</h1><div class="stack"><button class="btn" id="tb">Pembelian unit baru</button>
    <button class="btn sec" id="tr">Catat perbaikan</button><button class="btn sec" id="ts">Catat penjualan</button></div>
    <h2 style="margin-top:20px">Riwayat terbaru</h2><div class="card list" id="th"><p class="empty">Memuat data...</p></div>`;
  $('#tb').onclick = () => addUnit(v, () => F.transaksi(v));
  $('#tr').onclick = () => pickUnit(v, 'repair');
  $('#ts').onclick = () => pickUnit(v, 'sale');
  try {
    const h = ok(await sb.from('cash_transactions').select('trx_date,direction,category,amount,description,source_type')
      .is('deleted_at', null).order('trx_date', {ascending: false}).order('created_at', {ascending: false}).limit(30));
    $('#th').innerHTML = h.length ? h.map(c => `<div class="item"><div><div>${esc(c.description || c.category)}</div>
      <div class="sub">${esc(c.category)}, ${tgl(c.trx_date)}</div></div><div class="num ${c.direction === 'in' ? 'good' : 'bad'}">${c.direction === 'in' ? '+' : '−'} ${rp(c.amount)}</div></div>`).join('')
      : '<p class="empty">Belum ada transaksi. Mulai dengan Pembelian unit baru.</p>';
  } catch (e) { $('#th').innerHTML = `<p class="empty">${esc(err(e))}</p>`; }
};
})();
