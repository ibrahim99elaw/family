// طباعة الشجرة كبوستر للتبرويز: شكل أفقي واضح (الجد يمين والأبناء بعده) أو هرمي، بمقاسات ورق أو لوحة مخصصة
const PAPER = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189], '50x70': [500, 700], '70x100': [700, 1000], '100x150': [1000, 1500] };
const MM = 96 / 25.4, FONT = { h: 36, v: 19 };
const siteUrl = () => new URL('index.html', location.href).href;
function qrImg(text, px) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), s = Math.max(2, Math.floor(px / (n + 8))), c = document.createElement('canvas');
  c.width = c.height = s * (n + 8); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#2a2118';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + 4) * s, (r + 4) * s, s, s);
  return c.toDataURL('image/png');
}
function utree(p, stack = []) {
  const st = [...stack, p.id], sp = (p.spouseIds || []).map(i => P[i]).filter(s => s && !st.includes(s.id));
  const ppl = [p, ...sp].sort((a, b) => (a.gender === 'f') - (b.gender === 'f')), ids = ppl.map(x => x.id), used = [...st, ...sp.map(s => s.id)];
  const ks = Object.values(P).filter(x => !used.includes(x.id) && (ids.includes(x.fatherId) || ids.includes(x.motherId))).sort((a, b) => bk(a) - bk(b));
  return { ppl, kids: ks.map(k => utree(k, used)) };
}
// الشكل الأفقي: كل جيل عمود، الجد على اليمين، والأسماء بخط كبير
function layoutH(root) {
  const CW = 330, CH = 100, PAD = 8, GX = 70, GY = 12, SG = 4, CC = CW + 2 * PAD, T = utree(root);
  const uh = n => n.ppl.length * CH + (n.ppl.length - 1) * SG + 2 * PAD, kt = n => n.kids.length ? n.kids.reduce((a, k) => a + k.sh + GY, -GY) : 0;
  let maxD = 0; const size = n => { n.kids.forEach(size); n.sh = Math.max(uh(n), kt(n)); }; size(T);
  const place = (n, d, top) => {
    maxD = Math.max(maxD, d); n.d = d; let y = top + (n.sh - kt(n)) / 2;
    n.kids.forEach(k => { place(k, d + 1, y); y += k.sh + GY; });
    n.cy = n.kids.length ? (n.kids[0].cy + n.kids[n.kids.length - 1].cy) / 2 : top + n.sh / 2;
  }; place(T, 0, 0);
  const W = (maxD + 1) * CC + maxD * GX, H = T.sh; let cards = '', boxes = '', path = '';
  const draw = n => {
    const x = W - (n.d + 1) * CC - n.d * GX, top = n.cy - uh(n) / 2;
    if (n.ppl.length > 1) boxes += `<div class="hz-box" style="left:${x}px;top:${top}px;width:${CC}px;height:${uh(n)}px"></div>`;
    n.ppl.forEach((p, i) => { cards += `<div class="hz-card ${p.gender === 'f' ? 'f' : 'm'}" style="left:${x + PAD}px;top:${top + PAD + i * (CH + SG)}px;width:${CW}px;height:${CH}px"><div class="hz-av">${p.photo ? `<img src="${esc(p.photo)}">` : esc((p.name || '?')[0])}</div><div class="hz-name"><b>${esc(p.name)}</b>${p.birth ? `<small>${esc(String(p.birth).slice(0, 4))}</small>` : ''}</div></div>`; });
    if (n.kids.length) { const sx = x - GX / 2; path += `M${x} ${n.cy}H${sx}M${sx} ${n.kids[0].cy}V${n.kids[n.kids.length - 1].cy}`; n.kids.forEach(k => { path += `M${sx} ${k.cy}H${W - k.d * (CC + GX)}`; }); n.kids.forEach(draw); }
  }; draw(T);
  return { W, H, html: `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0"><path d="${path}" fill="none" stroke="#b08a3c" stroke-width="4" stroke-linecap="round"/></svg>${boxes}${cards}` };
}
function makeBlock(roots, kind) {
  if (kind === 'h') {
    const ls = roots.map(layoutH), GR = 140, W = Math.max(...ls.map(l => l.W)), H = ls.reduce((a, l) => a + l.H + GR, -GR); let y = 0;
    return { W, H, html: `<div style="position:relative;width:${W}px;height:${H}px">${ls.map(l => { const t = y; y += l.H + GR; return `<div style="position:absolute;right:0;top:${t}px;width:${l.W}px;height:${l.H}px">${l.html}</div>`; }).join('')}</div>` };
  }
  const html = roots.map(r => `<div class="tree"><ul>${unit(r)}</ul></div>`).join('');
  const m = document.createElement('div'); m.className = 'poster'; m.style.cssText = 'display:block;position:absolute;left:-99999px;top:0;width:max-content;height:auto;visibility:hidden';
  m.innerHTML = `<div class="pt">${html}</div>`; document.body.appendChild(m); const r = m.firstChild.getBoundingClientRect(); m.remove();
  return { W: r.width, H: r.height, html };
}
function opts() {
  const pv = $('#prP').value, pid = $('#prRoot').value, br = R.length > 1 ? $('#prB').value : 'cur';
  const paper = pv === 'custom' ? [Math.max(10, +$('#prW').value || 100) * 10, Math.max(10, +$('#prH').value || 150) * 10] : PAPER[pv];
  const roots = (pid ? [P[pid]] : br === 'cur' ? [R[$('#root').value || 0] || R[0]] : R).filter(Boolean);
  let title = $('#prT').value.trim() || 'شجرة العائلة'; if (pid && title === 'شجرة العائلة') title = 'عائلة ' + P[pid].name;
  return { title, kind: $('#prL').value, orient: $('#prO').value, paper, roots, sep: !pid && br === 'sep' };
}
const geom = (Wmm, Hmm) => { const Wp = Wmm * MM, Hp = Hmm * MM, u = Math.min(Wp, Hp) / 100; return { Wmm, Hmm, Wp, Hp, u, edge: 5.2 * u, headH: 11 * u, footH: 15 * u }; };
const scaleOf = (b, g) => Math.min((g.Wp - 2 * g.edge) / b.W, (g.Hp - 2 * g.edge - g.headH - g.footH) / b.H, 3);
function plan(o) {
  const blocks = o.sep ? o.roots.map(r => makeBlock([r], o.kind)) : [makeBlock(o.roots, o.kind)], [a, b] = o.paper;
  const c = { port: geom(Math.min(a, b), Math.max(a, b)), land: geom(Math.max(a, b), Math.min(a, b)) }, sMin = g => Math.min(...blocks.map(bl => scaleOf(bl, g)));
  const g = c[o.orient === 'auto' ? (sMin(c.land) >= sMin(c.port) ? 'land' : 'port') : o.orient];
  return { blocks, g, s: blocks.map(bl => scaleOf(bl, g)), min: sMin(g) };
}
function posterEl(bl, g, s, title) {
  const { u, edge, headH, footH } = g, box = (a, st) => `<div style="position:absolute;top:${a}px;right:${a}px;bottom:${a}px;left:${a}px;${st}"></div>`;
  const el = document.createElement('div'); el.className = 'poster'; el.style.width = g.Wmm + 'mm'; el.style.height = (g.Hmm - 0.8) + 'mm';
  el.innerHTML = box(1.6 * u, `border:${.5 * u}px solid #b08a3c;border-radius:${1.2 * u}px`) + box(2.6 * u, `border:${.15 * u}px solid #b08a3c`) + `
  <div style="position:absolute;top:${edge}px;left:${edge}px;right:${edge}px;height:${headH}px;text-align:center"><div style="font-size:${4.6 * u}px;font-weight:800;color:#7a5a16;line-height:1.25">${esc(title)}</div><div style="font-size:${1.7 * u}px;color:#6b5d4a">${Object.keys(P).length} فرد</div></div>
  <div style="position:absolute;top:${edge + headH}px;left:${edge}px;right:${edge}px;bottom:${edge + footH}px;display:flex;align-items:center;justify-content:center;overflow:hidden"><div style="width:${bl.W * s}px;height:${bl.H * s}px;flex:none;direction:ltr"><div class="pt" style="transform:scale(${s});transform-origin:0 0">${bl.html}</div></div></div>
  <div style="position:absolute;bottom:${edge * .9}px;left:${edge}px;right:${edge}px;height:${footH}px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:${1.5 * u}px;color:#6b5d4a;line-height:1.7">${esc(new URL(siteUrl()).host)}<br>${new Date().toLocaleDateString('ar-EG')}</div><div style="text-align:center"><img src="${qrImg(siteUrl(), 700)}" style="width:${11 * u}px;height:${11 * u}px;display:block"><div style="font-size:${1.3 * u}px;color:#6b5d4a">امسح للدخول للموقع</div></div></div>`;
  return el;
}
function preparePoster(o) {
  const old = document.getElementById('posters'); if (old) old.remove();
  const pl = plan(o), box = document.createElement('div'); box.id = 'posters';
  pl.blocks.forEach((bl, i) => box.appendChild(posterEl(bl, pl.g, pl.s[i], o.sep ? `${o.title} — ${o.roots[i].name}` : o.title)));
  document.body.appendChild(box);
  let st = document.getElementById('pgst'); if (!st) { st = document.createElement('style'); st.id = 'pgst'; document.head.appendChild(st); }
  st.textContent = `@page{size:${pl.g.Wmm}mm ${pl.g.Hmm}mm;margin:0}`;
}
function estimate() {
  if (!R.length) return; const o = opts(); if (!o.roots.length) return;
  const pl = plan(o), mmName = FONT[o.kind] * pl.min / MM, big = pl.blocks.reduce((m, x) => x.W * x.H > m.W * m.H ? x : m), need = 8 * MM / FONT[o.kind];
  const verdict = mmName < 3.5 ? '⚠️ صغير جدًا' : mmName < 5 ? '⚠️ صغير' : mmName < 8 ? '✅ مقروء من قريب (حوالي متر)' : '✅ واضح من بعيد';
  $('#prEst').innerHTML = `حجم الاسم على الورق ≈ <b>${mmName.toFixed(1)} مم</b> ${verdict}<br><small>لاسم واضح من بعيد (8 مم) المحتوى محتاج تقريبًا ${Math.ceil(big.W * need / MM / 10)}×${Math.ceil(big.H * need / MM / 10)} سم، وزوّد 20% للإطار والعنوان. لو كبير، ابدأ من فرع أو شخص معيّن، أو اختار "كل فرع في صفحة".</small>`;
}
function fillRoots() {
  const heads = Object.values(P).filter(p => Object.values(P).some(x => x.fatherId === p.id || x.motherId === p.id)).sort((a, b) => bk(a) - bk(b));
  $('#prRoot').innerHTML = '<option value="">ابدأ من: الجد الأكبر (الشجرة كاملة)</option>' + heads.map(p => `<option value="${p.id}">ابدأ من: ${esc(p.fullName || p.name)}</option>`).join('');
}
$('#prBtn').onclick = () => { $('#prp').hidden = !$('#prp').hidden; if (!$('#prp').hidden) { $('#prB').hidden = R.length < 2; fillRoots(); try { $('#prT').value = localStorage.getItem('ftTitle') || $('#prT').value; } catch (e) { } estimate(); } };
['prL', 'prRoot', 'prP', 'prO', 'prB', 'prW', 'prH'].forEach(id => $('#' + id).addEventListener('input', () => { $('#prC').hidden = $('#prP').value !== 'custom'; estimate(); }));
$('#prGo').onclick = () => {
  if (!R.length) return alert('مفيش بيانات تتطبع لسه');
  const o = opts(); try { localStorage.setItem('ftTitle', $('#prT').value.trim()); } catch (e) { }
  preparePoster(o); setTimeout(() => window.print(), 400);
};
window.addEventListener('afterprint', () => { const e = document.getElementById('posters'); if (e) e.remove(); });
