/* UPGRADE.ID - Pengecekan Unit: checklist 20 poin, progres, hasil, riwayat per unit */
(() => {
const F = window.FITUR || (window.FITUR = {});
const CATS = [
  {t: 'Identitas dan riwayat unit', items: [
    ['ident_model', 'Model HP, kapasitas RAM, dan penyimpanan sesuai'],
    ['ident_imei', 'IMEI cocok dengan perangkat dan statusnya jelas'],
    ['ident_riwayat', 'Riwayat jatuh, terkena air, dan servis sudah ditanyakan'],
    ['ident_kelengkapan', 'Dus, charger, nota pembelian, dan kelengkapan lain diperiksa']]},
  {t: 'Kondisi fisik dan layar', items: [
    ['fisik_body', 'Backdoor, frame, sudut, dan baut diperiksa'],
    ['fisik_lensa', 'Kamera belakang dan kondisi lensanya bersih'],
    ['fisik_warna', 'Layar diuji warna putih, hitam, merah, hijau, dan biru'],
    ['fisik_layar', 'Tidak ada garis, burn-in, shadow, atau dead pixel'],
    ['fisik_touch', 'Touchscreen berfungsi di seluruh area layar']]},
  {t: 'Komponen dan fungsi', items: [
    ['fungsi_baterai', 'Baterai dan proses charging diperiksa'],
    ['fungsi_kamera', 'Kamera depan dan belakang berfungsi normal'],
    ['fungsi_audio', 'Speaker, mikrofon, dan earpiece berfungsi normal'],
    ['fungsi_biometrik', 'Fingerprint dan Face Unlock berfungsi normal'],
    ['fungsi_konektivitas', 'Wi-Fi, Bluetooth, dan GPS diuji'],
    ['fungsi_sim', 'SIM card, sinyal, panggilan, dan internet diuji']]},
  {t: 'Keamanan dan transaksi', items: [
    ['aman_akun', 'Google Account, Samsung Account, atau Apple ID dapat dilepas'],
    ['aman_frp', 'Tidak ada FRP atau Activation Lock'],
    ['aman_asal', 'Tidak ada indikasi perangkat hasil tindak kejahatan'],
    ['aman_harga', 'Harga beli maksimal sudah dihitung'],
    ['aman_penjual', 'Identitas penjual dan bukti transaksi dicatat']]}
];
const TOTAL = CATS.reduce((s, c) => s + c.items.length, 0);   // 20
const CONC = {normal: ['Normal / Siap Dijual', 'good'], ada_minus: ['Ada Minus / Perlu Pertimbangan', 'warn'],
  perlu_perbaikan: ['Perlu Perbaikan', 'info'], tidak_layak: ['Tidak Layak Dibeli', 'bad']};
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); };
const ok = r => { if (r.error) throw r.error; return r.data; };
const countOf = arr => new Set((arr || []).filter(k => CATS.some(c => c.items.some(i => i[0] === k)))).size;

document.head.insertAdjacentHTML('beforeend', `<style>
.warn{color:#F59E0B}
textarea{display:block;width:100%;margin-top:6px;min-height:84px;padding:10px 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--text);font:inherit;resize:vertical}
.pbar{height:10px;border-radius:5px;background:var(--line);overflow:hidden}
.pbar i{display:block;height:100%;border-radius:5px;background:var(--accent);transition:width .35s cubic-bezier(.22,1,.36,1)}
.cx{display:flex;align-items:flex-start;gap:12px;min-height:48px;padding:10px 0;margin:0;color:var(--text);border-bottom:1px solid var(--line);cursor:pointer}
.cx:last-child{border-bottom:0}.cx input{flex:none;width:22px;height:22px;min-height:0;margin:1px 0 0;accent-color:var(--accent)}
.cprog{position:sticky;top:68px;z-index:4;margin-bottom:12px}
.cprog.done{border-color:var(--accent)}
</style>`);

async function cekForm(v, unitId, inspId, back) {
  v.innerHTML = '<p class="empty">Memuat data...</p>';
  let u, rec = null, lastName = '';
  try {
    const [a, b, c] = await Promise.all([
      sb.from('units').select('brand,model,imei').eq('id', unitId).is('deleted_at', null).maybeSingle(),
      inspId ? sb.from('unit_inspections').select('*').eq('id', inspId).eq('unit_id', unitId).is('deleted_at', null).maybeSingle() : Promise.resolve({data: null}),
      sb.from('unit_inspections').select('inspector_name').order('created_at', {ascending: false}).limit(1)
    ]);
    u = ok(a); rec = ok(b); lastName = ((ok(c) || [])[0] || {}).inspector_name || '';
  } catch (e) { toast('Gagal memuat: ' + (e.message || e)); return back(); }
  if (!u) { toast('Unit tidak ditemukan.'); return back(); }
  if (inspId && !rec) { toast('Hasil pemeriksaan tidak ditemukan.'); return back(); }
  const st = {checked: new Set(rec ? rec.checked : []), id: rec ? rec.id : null, dirty: false};
  const name = `${u.brand} ${u.model}`;
  v.innerHTML = `<a class="back" href="#unit/${unitId}" id="kb">Kembali ke detail unit</a>
    <h1 style="margin-bottom:4px">Pengecekan unit</h1><p class="sub" style="margin-bottom:12px">${esc(name)}</p>
    <section class="card cprog" id="cprog"><div class="kv" style="padding:0"><b id="cn" class="num"></b><b id="cpc" class="num"></b></div>
      <div class="pbar" style="margin:8px 0"><i id="cb"></i></div>
      <div class="sub" id="cok" style="display:none;color:var(--good)">✓ Semua ${TOTAL} pemeriksaan selesai</div><div class="sub" id="cd"></div></section>
    <div id="cl">${CATS.map((c, i) => `<section class="card" style="margin-bottom:12px"><div class="kv" style="padding:0 0 4px"><h2 style="margin:0">${c.t}</h2><span class="badge" id="cc${i}"></span></div>
      ${c.items.map(it => `<label class="cx"><input type="checkbox" data-k="${it[0]}" ${st.checked.has(it[0]) ? 'checked' : ''}><span>${it[1]}</span></label>`).join('')}</section>`).join('')}</div>
    <section class="card" style="margin-bottom:12px"><h2>Hasil pemeriksaan</h2><div class="stack">
      <label>Nama admin pemeriksa *<input id="fn" value="${esc(rec ? rec.inspector_name : lastName)}" autocomplete="off"></label>
      <label>Tanggal pemeriksaan<input id="fd" type="date" value="${rec ? rec.inspected_on : ymd(new Date())}"></label>
      <label>IMEI perangkat<input id="fi" value="${esc(rec ? rec.imei || '' : u.imei || '')}" autocomplete="off"></label>
      <label>Catatan kerusakan atau minus<textarea id="fm">${esc(rec ? rec.damage_notes || '' : '')}</textarea></label>
      <label>Kesimpulan kondisi unit<select id="fc"><option value="">Belum ditentukan</option>${Object.entries(CONC).map(([k, c]) =>
        `<option value="${k}" ${rec && rec.conclusion === k ? 'selected' : ''}>${c[0]}</option>`).join('')}</select></label></div></section>
    <section class="card" style="margin-bottom:12px"><h2>Ringkasan</h2><div id="cs"></div></section>
    <p class="err" id="ce" role="alert"></p>
    <div class="stack"><button class="btn" id="csave">Simpan hasil pemeriksaan</button>
    <button type="button" class="btn sec" id="creset">Reset checklist</button></div>`;
  const kv = (a, b, c = '') => `<div class="kv"><span class="lbl">${a}</span><b class="${c}" style="text-align:right">${b}</b></div>`;
  const refresh = () => {
    const n = st.checked.size, pct = Math.round(n * 100 / TOTAL), cc = $('#fc').value;
    $('#cn').textContent = `${n}/${TOTAL} selesai`; $('#cpc').textContent = pct + '%'; $('#cb').style.width = pct + '%';
    $('#cok').style.display = n === TOTAL ? 'block' : 'none'; $('#cprog').classList.toggle('done', n === TOTAL);
    $('#cd').textContent = st.dirty ? 'Perubahan belum disimpan' : (st.id ? 'Tersimpan' : '');
    CATS.forEach((c, i) => { const k = c.items.filter(it => st.checked.has(it[0])).length; $('#cc' + i).textContent = `${k}/${c.items.length}`; });
    $('#cs').innerHTML = kv('Perangkat', esc(name)) + kv('IMEI', esc($('#fi').value.trim() || '-')) + kv('Tanggal pemeriksaan', $('#fd').value ? tgl($('#fd').value) : '-') +
      kv('Admin pemeriksa', esc($('#fn').value.trim() || '-')) + kv('Pemeriksaan selesai', n) + kv('Belum selesai', TOTAL - n) +
      kv('Catatan minus', esc($('#fm').value.trim() || '-')) + kv('Kesimpulan', cc ? CONC[cc][0] : 'Belum ditentukan', cc ? CONC[cc][1] : '');
  };
  const dirty = () => { st.dirty = true; refresh(); };
  $('#cl').addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; e.target.checked ? st.checked.add(k) : st.checked.delete(k); dirty(); });
  ['#fn', '#fd', '#fi', '#fm', '#fc'].forEach(s => { $(s).addEventListener('input', dirty); $(s).addEventListener('change', dirty); });
  $('#kb').onclick = e => { e.preventDefault(); if (!st.dirty || confirm('Ada perubahan yang belum disimpan. Tetap keluar?')) back(); };
  $('#creset').onclick = () => {
    if (!st.checked.size || !confirm('Reset semua centang pada checklist ini?')) return;
    st.checked.clear(); v.querySelectorAll('[data-k]').forEach(i => i.checked = false); dirty();
  };
  $('#csave').onclick = async () => {
    const msg = $('#ce'), btn = $('#csave'), who = $('#fn').value.trim();
    msg.textContent = '';
    if (!who) { msg.textContent = 'Isi nama admin pemeriksa.'; $('#fn').focus(); return; }
    if (!$('#fd').value) { msg.textContent = 'Isi tanggal pemeriksaan.'; return; }
    const row = {inspector_name: who, inspected_on: $('#fd').value, imei: $('#fi').value.trim() || null, checked: [...st.checked],
      damage_notes: $('#fm').value.trim() || null, conclusion: $('#fc').value || null};
    btn.disabled = true;
    try {
      if (st.id) ok(await sb.from('unit_inspections').update(row).eq('id', st.id).select('id').single());
      else st.id = ok(await sb.from('unit_inspections').insert({unit_id: unitId, ...row}).select('id').single()).id;
      st.dirty = false; refresh(); toast('Hasil pemeriksaan tersimpan');
    } catch (x) { msg.textContent = 'Gagal menyimpan: ' + (x.message || x); }
    btn.disabled = false;
  };
  refresh();
}

/* ---------- Bagian Pengecekan di detail unit ---------- */
const unit0 = F.unit;
F.unit = async (v, id) => {
  await unit0(v, id);
  const box = v.querySelector('.stack'); if (!box || !v.querySelector('#arep,#csale')) return;
  const back = () => F.unit(v, id);
  let list = null;
  try { list = ok(await sb.from('unit_inspections').select('id,inspected_on,inspector_name,checked,conclusion,created_at')
    .eq('unit_id', id).is('deleted_at', null).order('created_at', {ascending: false})); } catch (e) { list = null; }
  const badge = c => c ? `<span class="badge ${CONC[c][1]}">${CONC[c][0]}</span>` : '<span class="badge">Belum ada kesimpulan</span>';
  let html;
  if (list === null) html = '<p class="sub">Fitur pengecekan belum aktif di database. Jalankan SQL pengecekan di Supabase terlebih dahulu.</p>';
  else {
    const l = list[0], n = l ? countOf(l.checked) : 0;
    html = (l ? `<div class="kv" style="padding:0"><span class="lbl">Terakhir: ${tgl(l.inspected_on)}, ${esc(l.inspector_name)}</span><b class="num">${n}/${TOTAL}</b></div>
      <div class="pbar" style="margin:8px 0"><i style="width:${Math.round(n * 100 / TOTAL)}%"></i></div>${badge(l.conclusion)}${n === TOTAL ? ' <span class="badge ok">Selesai</span>' : ''}`
      : '<p class="sub">Unit ini belum pernah dicek.</p>') +
      `<div class="two" style="margin-top:12px"><button class="btn" id="cekN">Pengecekan baru</button>${l ? '<button class="btn sec" id="cekO">Buka yang terakhir</button>' : ''}</div>` +
      (list.length > 1 ? `<h2 style="margin-top:16px">Riwayat pengecekan</h2>${list.slice(1).map(r => `<div class="item kv"><div><div>${tgl(r.inspected_on)}, ${esc(r.inspector_name)}</div>
        <div class="sub">${countOf(r.checked)}/${TOTAL} selesai</div></div><div><button class="btn sec sm" data-cek="${r.id}">Buka</button> <button class="btn sec sm" data-cdel="${r.id}">Hapus</button></div></div>`).join('')}` : '');
  }
  box.insertAdjacentHTML('beforebegin', `<section class="card" style="margin-bottom:12px"><h2>Pengecekan unit</h2>${html}</section>`);
  const n = $('#cekN'); if (n) n.onclick = () => cekForm(v, id, null, back);
  const o = $('#cekO'); if (o) o.onclick = () => cekForm(v, id, list[0].id, back);
  v.querySelectorAll('[data-cek]').forEach(b => b.onclick = () => cekForm(v, id, b.dataset.cek, back));
  v.querySelectorAll('[data-cdel]').forEach(b => b.onclick = async () => {
    if (!confirm('Hapus hasil pemeriksaan ini?')) return;
    const r = await sb.from('unit_inspections').update({deleted_at: new Date().toISOString()}).eq('id', b.dataset.cdel);
    if (r.error) return toast('Gagal: ' + r.error.message);
    toast('Hasil pemeriksaan dihapus'); back();
  });
};
})();
