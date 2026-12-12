/* UPGRADE.ID - Tahap 3: Keuangan, Laporan, Pengaturan */
(() => {
const F = window.FITUR || (window.FITUR = {});
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const KIN = ['Pemasukan lainnya', 'Modal tambahan'];
const KOUT = ['Biaya operasional', 'Transportasi', 'Ongkos kirim', 'Biaya servis', 'Biaya LCD', 'Biaya baterai', 'Biaya frame atau bezel', 'Biaya sparepart lainnya', 'Pengeluaran pribadi', 'Lain-lain'];
const PRIB = 'Pengeluaran pribadi';
const sum = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0);
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); };
const bad = (v, e) => { v.innerHTML = `<p class="empty">Data belum bisa dimuat. Periksa koneksi internet, lalu muat ulang.<br><small>${esc(e.message || e)}</small></p>`; };
const chips = (list, cur) => `<div class="chips noprint">${list.map(p => `<button class="chip" data-p="${p[0]}" aria-pressed="${p[0] === cur}">${p[1]}</button>`).join('')}</div>`;
const kv = (a, b, c = '') => `<div class="kv"><span class="lbl">${a}</span><b class="${c}">${b}</b></div>`;
const months = () => { const n = new Date(), o = []; for (let i = 5; i >= 0; i--) { const d = new Date(n.getFullYear(), n.getMonth() - i, 1); o.push([d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), MON[d.getMonth()]]); } return o; };

document.head.insertAdjacentHTML('beforeend', `<style>
.meter{height:6px;border-radius:3px;background:var(--line);margin-top:4px}.meter i{display:block;height:6px;border-radius:3px;background:var(--accent)}
.leg{display:flex;gap:14px;font-size:12px;color:var(--mute);margin-top:6px}.leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}
@media print{.top,.tabs,.noprint{display:none!important}body,html{background:#fff;color:#000}.card{border-color:#999}main{padding:0}}
</style>`);

function chart(ms, series) {
  const W = 320, H = 150, P = 14, vals = series.flatMap(s => s.v), hi = Math.max(0, ...vals), lo = Math.min(0, ...vals), sp = (hi - lo) || 1;
  const y = v => P + (hi - v) / sp * (H - 2 * P - 12), gw = (W - 20) / ms.length, bw = Math.min(18, gw / (series.length + 1));
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Grafik enam bulan terakhir"><line x1="10" x2="${W - 10}" y1="${y(0)}" y2="${y(0)}" style="stroke:var(--line)"/>`;
  ms.forEach((m, i) => {
    const x0 = 10 + i * gw + (gw - bw * series.length) / 2;
    series.forEach((se, j) => {
      const v = se.v[i], yy = y(v);
      s += `<rect x="${x0 + j * bw}" y="${Math.min(yy, y(0))}" width="${bw - 2}" height="${Math.max(1, Math.abs(yy - y(0)))}" rx="2" style="fill:${v < 0 ? 'var(--bad)' : se.c}"/>`;
    });
    s += `<text x="${10 + i * gw + gw / 2}" y="${H - 2}" text-anchor="middle" font-size="10" style="fill:var(--mute)">${m[1]}</text>`;
  });
  return s + `</svg><div class="leg">${series.map(se => `<span><i style="background:${se.c}"></i>${se.n}</span>`).join('')}</div>`;
}

/* ---------- Keuangan ---------- */
let kp = 'bulan', kcat = 'semua', kq = '';
function manual(v, dir, back) {
  const cats = dir === 'in' ? KIN : KOUT;
  v.innerHTML = `<h1>${dir === 'in' ? 'Tambah pemasukan' : 'Tambah pengeluaran'}</h1><form id="mf" class="stack" novalidate>
    <label>Tanggal *<input name="d" type="date" value="${ymd(new Date())}"></label>
    <label>Kategori<select name="c">${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
    <label>Nominal (Rp) *<input name="a" type="text" inputmode="numeric" data-rp autocomplete="off"></label>
    <label>Keterangan<input name="n"></label><p class="err" id="me" role="alert"></p>
    <button class="btn" id="mb">Simpan</button><button type="button" class="btn sec" id="mc">Batal</button></form>`;
  $('#mc').onclick = back;
  $('#mf').onsubmit = async e => {
    e.preventDefault();
    const f = e.target.elements, a = parseRp(f.a.value);
    if (!f.d.value || !Number.isInteger(a) || a <= 0) { $('#me').textContent = 'Isi tanggal dan nominal (angka bulat lebih dari 0).'; return; }
    $('#mb').disabled = true;
    const r = await sb.from('cash_transactions').insert({trx_date: f.d.value, direction: dir, category: f.c.value, amount: a, description: f.n.value.trim() || null});
    if (r.error) { $('#me').textContent = 'Gagal menyimpan: ' + r.error.message; $('#mb').disabled = false; return; }
    toast('Catatan kas tersimpan'); back();
  };
}

F.keuangan = async v => {
  v.innerHTML = '<p class="empty">Memuat data...</p>';
  let cash;
  try {
    cash = await all(() => sb.from('cash_transactions').select('id,trx_date,direction,category,amount,description,source_type')
      .is('deleted_at', null).order('trx_date', {ascending: false}).order('created_at', {ascending: false}).order('id'));
  } catch (e) { return bad(v, e); }
  const again = () => F.keuangan(v);
  const drawList = per => {
    const l = per.filter(c => (kcat === 'semua' || c.category === kcat) && `${c.description || ''} ${c.category}`.toLowerCase().includes(kq.toLowerCase()));
    $('#kl').innerHTML = l.length ? l.map(c => `<div class="item"><div><div>${esc(c.description || c.category)}</div>
      <div class="sub">${esc(c.category)}, ${tgl(c.trx_date)}${c.source_type === 'manual' ? '' : ', otomatis'}</div>
      ${c.source_type === 'manual' ? `<button class="btn sec sm" data-del="${c.id}" style="margin-top:6px">Hapus</button>` : ''}</div>
      <div class="num ${c.direction === 'in' ? 'good' : 'bad'}">${c.direction === 'in' ? '+' : '−'} ${rp(c.amount)}</div></div>`).join('')
      : '<p class="empty">Tidak ada catatan pada periode dan filter ini.</p>';
    v.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Hapus catatan kas ini?')) return;
      const r = await sb.from('cash_transactions').update({deleted_at: new Date().toISOString()}).eq('id', b.dataset.del).eq('source_type', 'manual');
      if (r.error) return toast('Gagal: ' + r.error.message);
      toast('Catatan dihapus'); again();
    });
  };
  const draw = () => {
    const from = startOf(kp), per = cash.filter(c => c.trx_date >= from), biz = cash.filter(c => c.category !== PRIB);
    const saldo = sum(biz, c => c.direction === 'in' ? c.amount : -c.amount);
    const pin = sum(per.filter(c => c.direction === 'in'), c => c.amount);
    const outs = per.filter(c => c.direction === 'out' && c.category !== PRIB), pout = sum(outs, c => c.amount);
    const ms = months();
    const mIn = ms.map(m => sum(cash.filter(c => c.direction === 'in' && c.trx_date.startsWith(m[0])), c => c.amount));
    const mOut = ms.map(m => sum(cash.filter(c => c.direction === 'out' && c.category !== PRIB && c.trx_date.startsWith(m[0])), c => c.amount));
    const byCat = {}; outs.forEach(c => byCat[c.category] = (byCat[c.category] || 0) + c.amount);
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    v.innerHTML = `<h1>Keuangan</h1>${chips([['hari', 'Hari ini'], ['minggu', 'Minggu ini'], ['bulan', 'Bulan ini'], ['tahun', 'Tahun ini'], ['semua', 'Semua waktu']], kp)}
      <div class="grid"><div class="card"><div class="lbl">Saldo kas bisnis</div><div class="val num ${saldo < 0 ? 'bad' : ''}">${rp(saldo)}</div></div>
      <div class="card"><div class="lbl">Pemasukan</div><div class="val num good">${rp(pin)}</div></div>
      <div class="card"><div class="lbl">Pengeluaran bisnis</div><div class="val num bad">${rp(pout)}</div></div>
      <div class="card"><div class="lbl">Pengeluaran pribadi</div><div class="val num">${rp(sum(per.filter(c => c.category === PRIB), c => c.amount))}</div><div class="sub">Tidak masuk saldo bisnis</div></div></div>
      <div class="two"><button class="btn" id="ai">Tambah pemasukan</button><button class="btn sec" id="ao">Tambah pengeluaran</button></div>
      <h2 style="margin-top:18px">Arus kas 6 bulan</h2><div class="card">${chart(ms, [{n: 'Pemasukan', c: 'var(--good)', v: mIn}, {n: 'Pengeluaran', c: 'var(--info)', v: mOut}])}</div>
      <h2 style="margin-top:18px">Pengeluaran per kategori</h2><div class="card">${cats.length ? cats.map(([k, t]) => `<div style="margin-bottom:10px"><div class="kv" style="padding:0"><span>${esc(k)}</span><b class="num">${rp(t)}</b></div>
        <div class="meter"><i style="width:${Math.round(100 * t / pout)}%"></i></div></div>`).join('') : '<p class="sub">Belum ada pengeluaran bisnis pada periode ini.</p>'}</div>
      <h2 style="margin-top:18px">Riwayat arus kas</h2>
      <div class="two"><input id="kq" placeholder="Cari catatan" value="${esc(kq)}" aria-label="Cari"><select id="kc" aria-label="Kategori"><option value="semua">Semua kategori</option>
      ${[...new Set(cash.map(c => c.category))].map(c => `<option ${c === kcat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
      <div class="card list" id="kl" style="margin-top:10px"></div>`;
    v.querySelectorAll('.chip').forEach(b => b.onclick = () => { kp = b.dataset.p; draw(); });
    $('#ai').onclick = () => manual(v, 'in', again);
    $('#ao').onclick = () => manual(v, 'out', again);
    $('#kq').oninput = e => { kq = e.target.value; drawList(per); };
    $('#kc').onchange = e => { kcat = e.target.value; drawList(per); };
    drawList(per);
  };
  draw();
};

/* ---------- Laporan ---------- */
let lp = 'bulan', lf = '', lt = '';
F.laporan = async v => {
  v.innerHTML = '<p class="empty">Memuat data...</p>';
  let uf;
  try { uf = await all(() => sb.from('unit_financials').select('*').order('unit_id')); } catch (e) { return bad(v, e); }
  const draw = () => {
    const from = lp === 'khusus' ? (lf || '0000-01-01') : startOf(lp), to = lp === 'khusus' ? (lt || '9999-12-31') : '9999-12-31';
    const sold = uf.filter(u => u.sale_date && u.sale_date >= from && u.sale_date <= to).sort((a, b) => b.net_profit - a.net_profit);
    const net = sum(sold, u => u.net_profit), omzet = sum(sold, u => u.sale_price);
    const gain = sum(sold.filter(u => u.net_profit > 0), u => u.net_profit), loss = -sum(sold.filter(u => u.net_profit < 0), u => u.net_profit);
    const n = sold.length, stock = uf.filter(u => AVAILABLE.includes(u.status)).length;
    const ms = months(), inM = m => uf.filter(u => u.sale_date && u.sale_date.startsWith(m[0]));
    const brand = {}; sold.forEach(u => { const b = brand[u.brand] = brand[u.brand] || {n: 0, p: 0}; b.n++; b.p += u.net_profit; });
    v.innerHTML = `<h1>Laporan</h1>${chips([['hari', 'Hari ini'], ['minggu', 'Minggu ini'], ['bulan', 'Bulan ini'], ['tahun', 'Tahun ini'], ['khusus', 'Rentang tanggal']], lp)}
      ${lp === 'khusus' ? `<div class="two noprint" style="margin-bottom:12px"><label>Dari<input id="lf" type="date" value="${lf}"></label><label>Sampai<input id="lt" type="date" value="${lt}"></label></div>` : ''}
      <section class="card" style="margin-bottom:12px"><h2>Ringkasan periode</h2>
        ${kv('Unit terjual', n)}${kv('Stok tersisa', stock)}${kv('Total unit tercatat', uf.length)}${kv('Omzet penjualan', rp(omzet))}
        ${kv('Total modal unit terjual', rp(sum(sold, u => u.total_capital)))}${kv('Biaya perbaikan unit terjual', rp(sum(sold, u => u.repair_cost)))}
        ${kv('Keuntungan bersih', rp(net), net < 0 ? 'bad' : 'good')}${kv('Total untung / total rugi', `${rp(gain)} / ${rp(loss)}`)}
        ${kv('Rata-rata untung per unit', rp(n ? Math.round(net / n) : 0))}${kv('Rata-rata lama terjual', (n ? Math.round(sum(sold, u => u.days_held) / n) : 0) + ' hari')}
        ${n ? kv('Paling menguntungkan', `${esc(sold[0].brand)} ${esc(sold[0].model)}`) : ''}</section>
      <h2>Omzet dan untung 6 bulan</h2><div class="card" style="margin-bottom:12px">${chart(ms, [{n: 'Omzet', c: 'var(--info)', v: ms.map(m => sum(inM(m), u => u.sale_price))}, {n: 'Untung', c: 'var(--good)', v: ms.map(m => sum(inM(m), u => u.net_profit))}])}</div>
      <h2>Performa merek</h2><div class="card" style="margin-bottom:12px">${Object.keys(brand).length ? Object.entries(brand).sort((a, b) => b[1].p - a[1].p).map(([k, b]) =>
        kv(`${esc(k)} (${b.n} unit)`, rp(b.p), b.p < 0 ? 'bad' : 'good')).join('') : '<p class="sub">Belum ada penjualan pada periode ini.</p>'}</div>
      <h2>Untung per unit</h2><div class="card list" style="margin-bottom:12px">${n ? sold.map(u => `<div class="item"><div><div>${esc(u.brand)} ${esc(u.model)}</div>
        <div class="sub">Modal ${rp(u.total_capital)}, jual ${rp(u.sale_price)}, ${tgl(u.sale_date)}</div></div>
        <div class="num ${u.net_profit < 0 ? 'bad' : 'good'}">${rp(u.net_profit)}<div class="sub">${u.profit_percent ?? 0}%</div></div></div>`).join('') : '<p class="empty">Belum ada unit terjual pada periode ini.</p>'}</div>
      <div class="two noprint"><button class="btn" id="ex">Ekspor Excel (CSV)</button><button class="btn sec" id="pr">Cetak atau simpan PDF</button></div>`;
    v.querySelectorAll('.chip').forEach(b => b.onclick = () => { lp = b.dataset.p; draw(); });
    if (lp === 'khusus') { $('#lf').onchange = e => { lf = e.target.value; draw(); }; $('#lt').onchange = e => { lt = e.target.value; draw(); }; }
    $('#pr').onclick = () => window.print();
    $('#ex').onclick = () => {
      const rows = [['Unit', 'Tanggal jual', 'Harga beli', 'Perbaikan', 'Biaya tambahan', 'Total modal', 'Harga jual', 'Biaya penjualan', 'Untung bersih', 'Persen untung', 'Lama simpan (hari)']]
        .concat(sold.map(u => [`${u.brand} ${u.model}`, u.sale_date, u.purchase_price, u.repair_cost, u.extra_cost, u.total_capital, u.sale_price, u.selling_cost, u.net_profit, u.profit_percent, u.days_held]));
      const t = '\ufeff' + rows.map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], {type: 'text/csv;charset=utf-8'}));
      a.download = 'laporan-upgrade-id.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('File CSV dibuat. Buka dengan Excel atau Google Sheets.');
    };
  };
  draw();
};

/* ---------- Pengaturan: nama usaha dan backup ---------- */
const baseSettings = settings;
settings = v => {
  baseSettings(v);
  $('#out').insertAdjacentHTML('beforebegin', `<section class="card stack" style="margin-bottom:16px"><h2>Profil usaha</h2>
    <label>Nama usaha<input id="bn" value="UPGRADE.ID"></label><button class="btn sec" id="bs">Simpan nama usaha</button></section>
    <section class="card stack" style="margin-bottom:20px"><h2>Backup data</h2>
    <p class="sub">Unduh salinan seluruh data usaha (unit, pembelian, perbaikan, penjualan, kas) sebagai file JSON. Simpan di tempat aman. Fitur restore menyusul.</p>
    <button class="btn sec" id="bk">Unduh backup (JSON)</button></section>`);
  sb.from('settings').select('business_name').maybeSingle().then(r => { if (r.data && $('#bn')) $('#bn').value = r.data.business_name; });
  $('#bs').onclick = async () => {
    const n = $('#bn').value.trim();
    if (!n) return toast('Nama usaha tidak boleh kosong.');
    const r = await sb.from('settings').upsert({user_id: session.user.id, business_name: n}, {onConflict: 'user_id'});
    toast(r.error ? 'Gagal: ' + r.error.message : 'Nama usaha tersimpan');
  };
  $('#bk').onclick = async () => {
    try {
      const out = {app: 'UPGRADE.ID', dibuat: new Date().toISOString(), data: {}};
      for (const t of ['settings', 'units', 'purchases', 'repairs', 'sales', 'cash_transactions'])
        out.data[t] = await all(() => sb.from(t).select('*').order(t === 'settings' ? 'user_id' : 'id'));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], {type: 'application/json'}));
      a.download = 'backup-upgrade-id-' + ymd(new Date()) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Backup berhasil diunduh');
    } catch (e) { toast('Backup gagal: ' + (e.message || e)); }
  };
};
})();
