/* UPGRADE.ID - Jual cepat: tombol Jual di kartu unit, isian terisi otomatis */
(() => {
const F = window.FITUR || (window.FITUR = {});
const PLAT = ['Facebook Marketplace', 'WhatsApp', 'Shopee', 'Tokopedia', 'COD', 'Lainnya'];
const BAYAR = ['Tunai', 'Transfer', 'QRIS', 'E-wallet'];
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); };
const ok = r => { if (r.error) throw r.error; return r.data; };
const err = e => /duplicate|unique/i.test(e.message || '') ? 'Unit ini sudah punya penjualan aktif.' : (e.message || String(e));

document.head.insertAdjacentHTML('beforeend', `<style>
.qs-ov{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}
.qs-sheet{width:100%;max-width:480px;max-height:92vh;overflow:auto;background:var(--bg);border:1px solid var(--line);border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));animation:rise .35s cubic-bezier(.22,1,.36,1) both}
@media(min-width:600px){.qs-ov{align-items:center}.qs-sheet{border-radius:20px}}
.qs-sheet h2{margin:0 0 2px}.qs-sheet details{border:1px solid var(--line);border-radius:12px;padding:0 12px;margin-bottom:14px}
.qs-sheet summary{min-height:46px;display:flex;align-items:center;cursor:pointer;color:var(--mute)}
.qs-pv{padding:10px 12px;border-radius:12px;border:1px solid var(--line);margin-bottom:14px}
</style>`);

async function quickSale(id) {
  let u, f, last;
  try {
    const [a, b, c] = await Promise.all([
      sb.from('units').select('brand,model,planned_price,status').eq('id', id).is('deleted_at', null).maybeSingle(),
      sb.from('unit_financials').select('total_capital').eq('unit_id', id).maybeSingle(),
      sb.from('sales').select('platform,payment_method').order('created_at', {ascending: false}).limit(1)
    ]);
    u = ok(a); f = ok(b); last = (ok(c) || [])[0] || {};
  } catch (e) { return toast('Gagal memuat unit: ' + err(e)); }
  if (!u) return toast('Unit tidak ditemukan.');
  if (u.status === 'terjual') return toast('Unit ini sudah terjual.');
  if (u.status === 'dibatalkan') return toast('Unit berstatus dibatalkan, tidak bisa dijual.');
  const cap = f ? f.total_capital : 0;
  const opt = (a, cur) => a.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const o = document.createElement('div');
  o.className = 'qs-ov';
  o.innerHTML = `<div class="qs-sheet" role="dialog" aria-modal="true" aria-label="Jual unit">
    <h2>Jual ${esc(u.brand)} ${esc(u.model)}</h2><p class="sub" style="margin-bottom:14px">Total modal ${rp(cap)}. Cek harga lalu simpan.</p>
    <form id="qf" novalidate>
      <label>Harga jual (Rp) *<input name="price" type="text" inputmode="numeric" data-rp autocomplete="off" value="${u.planned_price ? fmtNum(u.planned_price) : ''}"></label>
      <div class="qs-pv" id="qp" aria-live="polite"></div>
      <div class="two"><label>Platform<select name="platform">${opt(PLAT, last.platform || PLAT[0])}</select></label>
      <label>Metode bayar<select name="method">${opt(BAYAR, last.payment_method || BAYAR[0])}</select></label></div>
      <label>Tanggal penjualan<input name="date" type="date" value="${ymd(new Date())}"></label>
      <details><summary>Biaya, pembeli, dan catatan (opsional)</summary>
        <label>Biaya admin marketplace (Rp)<input name="fee" type="text" inputmode="numeric" data-rp autocomplete="off"></label>
        <label>Ongkir ditanggung penjual (Rp)<input name="ship" type="text" inputmode="numeric" data-rp autocomplete="off"></label>
        <label>Biaya lainnya (Rp)<input name="other" type="text" inputmode="numeric" data-rp autocomplete="off"></label>
        <label>Nama pembeli<input name="buyer"></label><label>Catatan<input name="notes"></label></details>
      <p class="err" id="qe" role="alert"></p>
      <button class="btn" id="qs">Simpan penjualan</button><button type="button" class="btn sec" id="qc" style="margin-top:10px">Batal</button>
    </form></div>`;
  document.body.appendChild(o);
  const f2 = $('#qf', o), close = () => { o.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  o.addEventListener('click', e => { if (e.target === o) close(); });
  $('#qc', o).onclick = close;
  const val = n => parseRp(f2.elements[n].value);
  const preview = () => {
    const price = val('price'), fees = val('fee') + val('ship') + val('other'), net = price - cap - fees;
    $('#qp', o).innerHTML = price ? `<div class="kv" style="padding:0"><span class="lbl">${net < 0 ? 'Estimasi rugi' : 'Estimasi untung'}</span><b class="num ${net < 0 ? 'bad' : 'good'}">${rp(net)}</b></div>
      <div class="sub">Harga ${rp(price)}, modal ${rp(cap)}, biaya ${rp(fees)}</div>` : '<span class="sub">Isi harga jual untuk melihat estimasi untung.</span>';
  };
  f2.addEventListener('input', preview); preview();
  f2.onsubmit = async e => {
    e.preventDefault();
    const msg = $('#qe', o), price = val('price');
    msg.textContent = '';
    if (price <= 0) { msg.textContent = 'Isi harga jual lebih dari 0.'; return; }
    if (!f2.elements.date.value) { msg.textContent = 'Isi tanggal penjualan.'; return; }
    if (price < cap && !confirm('Harga jual di bawah total modal, hasilnya rugi. Tetap simpan?')) return;
    $('#qs', o).disabled = true;
    try {
      ok(await sb.from('sales').insert({unit_id: id, sale_date: f2.elements.date.value, sale_price: price, platform: f2.elements.platform.value,
        payment_method: f2.elements.method.value, platform_fee: val('fee'), shipping_cost: val('ship'), other_cost: val('other'),
        buyer_name: f2.elements.buyer.value.trim() || null, notes: f2.elements.notes.value.trim() || null}).select('id').single());
      close(); toast('Terjual. Status, kas, dan untung sudah diperbarui.');
      const v = $('#view');
      if (location.hash.startsWith('#unit/')) F.unit(v, id); else F.inventaris(v);
    } catch (x) { msg.textContent = 'Gagal menyimpan: ' + err(x); $('#qs', o).disabled = false; }
  };
  setTimeout(() => { const p = f2.elements.price; if (!p.value) p.focus(); }, 50);
}

/* ---------- Sambungkan ke Inventaris dan detail unit ---------- */
const inv0 = F.inventaris;
F.inventaris = async (v, ...a) => {
  await inv0(v, ...a);
  const ul = $('#ul'); if (!ul) return;
  const add = () => ul.querySelectorAll('a.card:not([data-j])').forEach(c => {
    c.dataset.j = 1;
    const st = (c.querySelector('.badge') || {}).textContent || '';
    if (/^(Terjual|Dibatalkan)/.test(st)) return;
    const html = `<button class="btn sm" data-jual="${c.getAttribute('href').split('/')[1]}" style="margin-right:8px">Jual</button>`;
    const e = c.querySelector('[data-edit]');
    if (e) e.insertAdjacentHTML('beforebegin', html); else c.insertAdjacentHTML('beforeend', html);
  });
  new MutationObserver(add).observe(ul, {childList: true}); add();
  ul.addEventListener('click', e => { const b = e.target.closest('[data-jual]'); if (b) { e.preventDefault(); e.stopPropagation(); quickSale(b.dataset.jual); } });
};
const unit0 = F.unit;
F.unit = async (v, id) => {
  await unit0(v, id);
  const b = $('#asale'); if (b) b.onclick = () => quickSale(id);
};
})();
