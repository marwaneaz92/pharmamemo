'use strict';
const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
en: { sub:'Medicine Memory', home:'Home', total:'Medicines', today:'Reviewed today', found:'Found', nf:'Not found', unk:'Location unknown', add:'Add Medicine', nb:'Medicine Notebook', rv:'Daily Review', hist:'Review History', st:'Statistics', set:'Settings',
 name:'Trade name *', dci:'DCI / Active ingredient', fam:'Pharmacological family', photo:'Photo', loc:'Pharmacy location', notes:'Personal notes', save:'Save', cancel:'Cancel', del:'Delete', edit:'Edit', cam:'Camera', gal:'Gallery', rmp:'Remove photo',
 search:'Search name, DCI, family…', az:'A → Z', rnd:'Random', bystat:'By status', bydate:'By last review', empty:'No medicines yet. Tap + to add your first one.', nomatch:'No match.',
 new:'New', learning:'Learning', difficult:'Difficult', memorized:'Memorized', never:'Never', dup:'This medicine already exists.', nameReq:'Enter the medicine name.', saved:'Saved', deleted:'Deleted', confirmDel:'Delete this medicine and its history?',
 howMany:'How many medicines?', all:'All', startDue:'Start review (due medicines)', randRev:'Random Review', due:'due now', noDue:'Nothing is due. Try a Random Review.', stop:'Stop', done:'Session finished', again:'Review again', ok:'Found it', no:'Not found', fg:'Don’t remember location',
 succ:'Successful searches', fail:'Failed searches', lastOk:'Last success', status:'Status', log:'Review log', back:'Back', rev:'Reviews',
 memd:'Memorized', hard:'Still difficult', notRev:'Not yet reviewed', totRev:'Total reviews', dprog:'Today’s progress', wprog:'Last 7 days',
 lang:'Language', theme:'Theme', auto:'Auto', light:'Light', dark:'Dark', backup:'Backup & Restore', expMeds:'Export medicines (JSON)', expHist:'Export history (JSON)', expAll:'Export all data (JSON)', expZip:'Backup ZIP with photos', restore:'Restore from backup', restored:'Restore complete', badFile:'Invalid backup file', info:'Restoring merges data and never deletes existing records.' },
ar: { sub:'ذاكرة الأدوية', home:'الرئيسية', total:'الأدوية', today:'مراجَع اليوم', found:'تم إيجادها', nf:'لم توجد', unk:'المكان غير محفوظ', add:'إضافة دواء', nb:'دفتر الأدوية', rv:'المراجعة اليومية', hist:'سجل المراجعة', st:'الإحصائيات', set:'الإعدادات',
 name:'الاسم التجاري *', dci:'المادة الفعالة (DCI)', fam:'العائلة الدوائية', photo:'صورة', loc:'مكان الدواء في الصيدلية', notes:'ملاحظات شخصية', save:'حفظ', cancel:'إلغاء', del:'حذف', edit:'تعديل', cam:'الكاميرا', gal:'المعرض', rmp:'إزالة الصورة',
 search:'ابحث بالاسم أو DCI أو العائلة…', az:'أ → ي', rnd:'عشوائي', bystat:'حسب الحالة', bydate:'حسب آخر مراجعة', empty:'لا توجد أدوية بعد. اضغط + لإضافة أول دواء.', nomatch:'لا نتائج.',
 new:'جديد', learning:'قيد التعلم', difficult:'صعب', memorized:'محفوظ', never:'أبدًا', dup:'هذا الدواء موجود مسبقًا.', nameReq:'أدخل اسم الدواء.', saved:'تم الحفظ', deleted:'تم الحذف', confirmDel:'حذف هذا الدواء وسجله؟',
 howMany:'كم دواءً؟', all:'الكل', startDue:'ابدأ المراجعة (المستحقة)', randRev:'مراجعة عشوائية', due:'مستحق الآن', noDue:'لا شيء مستحق. جرّب مراجعة عشوائية.', stop:'إيقاف', done:'انتهت الجلسة', again:'مراجعة أخرى', ok:'وجدته', no:'لم أجده', fg:'لا أتذكر مكانه',
 succ:'بحث ناجح', fail:'بحث فاشل', lastOk:'آخر نجاح', status:'الحالة', log:'سجل المراجعات', back:'رجوع', rev:'مراجعات',
 memd:'محفوظة', hard:'ما زالت صعبة', notRev:'لم تُراجَع بعد', totRev:'مجموع المراجعات', dprog:'تقدم اليوم', wprog:'آخر 7 أيام',
 lang:'اللغة', theme:'المظهر', auto:'تلقائي', light:'فاتح', dark:'داكن', backup:'النسخ الاحتياطي والاستعادة', expMeds:'تصدير الأدوية (JSON)', expHist:'تصدير السجل (JSON)', expAll:'تصدير كل البيانات (JSON)', expZip:'نسخة ZIP مع الصور', restore:'استعادة من نسخة', restored:'تمت الاستعادة', badFile:'ملف نسخة غير صالح', info:'الاستعادة تدمج البيانات ولا تحذف أي سجل موجود.' } };
const t = k => (I[S.lang] && I[S.lang][k]) || I.en[k] || k;
const S = { lang: localStorage.pm_lang || ((navigator.language || '').startsWith('ar') ? 'ar' : 'en'), theme: localStorage.pm_theme || 'auto', meds: [], revs: [], view: 'home', sort: 'az', q: '', n: 10, sess: null, sel: null, form: null, hsel: null };

/* ---------- IndexedDB ---------- */
const DB = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open('pharmamemo', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('meds', { keyPath: 'id' }); r.result.createObjectStore('reviews', { keyPath: 'id', autoIncrement: true }); };
    r.onsuccess = () => { this.db = r.result; res(); }; r.onerror = () => rej(r.error); }); },
  run(s, mode, f) { return new Promise((res, rej) => { const tx = this.db.transaction(s, mode); const q = f(tx.objectStore(s)); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); },
  all: s => DB.run(s, 'readonly', o => o.getAll()), put: (s, v) => DB.run(s, 'readwrite', o => o.put(v)), del: (s, k) => DB.run(s, 'readwrite', o => o.delete(k))
};
async function load() { S.meds = await DB.all('meds'); S.revs = await DB.all('reviews'); }

/* ---------- helpers ---------- */
const fmt = ts => ts ? new Date(ts).toLocaleDateString(S.lang === 'ar' ? 'ar-MA-u-nu-latn' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : t('never');
const sod = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), 1800); };
const tag = m => { const s = SRS.status(m); return `<span class="tag ${s}">${t(s)}</span>`; };
const icon = { ok: '✅', no: '❌', forgot: '❓' };
function applyPrefs() { const r = document.documentElement; r.lang = S.lang; r.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; if (S.theme === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = S.theme; $('#subt').textContent = t('sub'); $('#splashSub').textContent = t('sub'); }
function resize(file) { return new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file);
  img.onload = () => { const k = Math.min(1, 800 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .8)); };
  img.onerror = rej; img.src = u; }); }
const b64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob); });
async function saveFile(name, blob) {
  const C = window.Capacitor, P = C && C.Plugins;
  if (C && C.isNativePlatform && C.isNativePlatform() && P.Filesystem && P.Share) {
    try { const r = await P.Filesystem.writeFile({ path: name, data: await b64(blob), directory: 'CACHE' }); await P.Share.share({ title: name, url: r.uri, dialogTitle: name }); return; } catch (e) { if (/cancel/i.test(String(e))) return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- views ---------- */
const V = {};
V.home = () => {
  const d0 = sod(Date.now()), today = S.revs.filter(r => r.ts >= d0), c = k => today.filter(r => r.res === k).length;
  const unk = S.meds.filter(m => !m.loc).length;
  const items = [['add', '➕', 'add'], ['notebook', '📒', 'nb'], ['review', '🔄', 'rv'], ['history', '🕘', 'hist'], ['stats', '📊', 'st'], ['settings', '⚙️', 'set']];
  return `<div class="grid"><div class="kpi"><b>${S.meds.length}</b><span>${t('total')}</span></div><div class="kpi"><b>${today.length}</b><span>${t('today')}</span></div>
  <div class="kpi g"><b>${c('ok')}</b><span>${t('found')}</span></div><div class="kpi r"><b>${c('no')}</b><span>${t('nf')}</span></div></div>
  <div class="kpi y gap"><b>${unk}</b><span>${t('unk')}</span></div>
 <div class="grid menu gap">${items.map(([v, i, k]) => `<button data-a="${v === 'add' ? 'add' : 'go'}" data-v="${v}"><i>${i}</i>${t(k)}</button>`).join('')}</div>`;
};
V.form = () => { const f = S.form, m = f.med || {};
  return `<h2>${m.id ? t('edit') : t('add')}</h2><div class="card">
  <label>${t('name')}</label><input id="f_name" value="${E(m.name)}" autocomplete="off">
  <label>${t('dci')}</label><input id="f_dci" value="${E(m.dci)}">
  <label>${t('fam')}</label><input id="f_family" value="${E(m.family)}">
  <label>${t('loc')}</label><input id="f_loc" value="${E(m.loc)}">
  <label>${t('notes')}</label><textarea id="f_notes" rows="3">${E(m.notes)}</textarea>
  <label>${t('photo')}</label><div id="prev">${f.photo ? `<img class="big" src="${f.photo}">` : ''}</div>
  <div class="row gap"><button class="btn sec sm" data-a="pick" data-v="pc">📷 ${t('cam')}</button><button class="btn sec sm" data-a="pick" data-v="pg">🖼️ ${t('gal')}</button>${f.photo ? `<button class="btn sec sm" data-a="nophoto">${t('rmp')}</button>` : ''}</div></div>
  <div class="row"><button class="btn sec" data-a="go" data-v="${m.id ? 'detail' : 'notebook'}">${t('cancel')}</button><button class="btn" data-a="save">${t('save')}</button></div>`; };
function medCard(m) { return `<div class="card med" data-a="open" data-v="${m.id}">${m.photo ? `<img class="thumb" src="${m.photo}">` : '<div class="thumb"></div>'}<div><b>${E(m.name)}</b><small>${E([m.dci, m.family].filter(Boolean).join(' • '))}</small></div>${tag(m)}</div>`; }
function listHTML() {
  const q = SRS.norm(S.q), ord = { difficult: 0, new: 1, learning: 2, memorized: 3 };
  let a = S.meds.filter(m => !q || SRS.norm(m.name + ' ' + m.dci + ' ' + m.family).includes(q));
  if (S.sort === 'az') a.sort((x, y) => x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }));
  else if (S.sort === 'rnd') a = SRS.shuffle(a);
  else if (S.sort === 'st') a.sort((x, y) => ord[SRS.status(x)] - ord[SRS.status(y)] || x.name.localeCompare(y.name));
  else a.sort((x, y) => (y.lastReview || 0) - (x.lastReview || 0));
  return a.length ? a.map(medCard).join('') : `<div class="empty">${S.meds.length ? t('nomatch') : t('empty')}</div>`;
}
V.notebook = () => `<h2>${t('nb')}</h2><input id="q" type="search" placeholder="${t('search')}" value="${E(S.q)}">
  <select id="sort" class="gap">${[['az', 'az'], ['rnd', 'rnd'], ['st', 'bystat'], ['dt', 'bydate']].map(([v, k]) => `<option value="${v}" ${S.sort === v ? 'selected' : ''}>${t(k)}</option>`).join('')}</select>
  <div id="list" class="gap">${listHTML()}</div><button class="fab" data-a="add">+</button>`;
V.detail = () => { const m = S.meds.find(x => x.id === S.sel); if (!m) return V.notebook();
  const row = (k, v) => v ? `<label>${t(k)}</label><div>${E(v)}</div>` : '';
  return `<div class="card">${m.photo ? `<img class="big" src="${m.photo}">` : ''}<h2>${E(m.name)} ${tag(m)}</h2>${row('dci', m.dci)}${row('fam', m.family)}${row('loc', m.loc)}${row('notes', m.notes)}
  <label>${t('succ')} / ${t('fail')}</label><div>✅ ${m.ok} &nbsp; ❌ ${m.fail} &nbsp; ❓ ${m.forgot}</div><label>${t('lastOk')}</label><div>${fmt(m.lastOk)}</div></div>
  <div class="row"><button class="btn sec" data-a="go" data-v="notebook">${t('back')}</button><button class="btn" data-a="edit">${t('edit')}</button><button class="btn dng" data-a="del">${t('del')}</button></div>`; };
V.review = () => {
  const s = S.sess;
  if (s && s.i < s.list.length) { const m = s.list[s.i];
    return `<div class="rev"><div class="row"><span class="mut">${s.i + 1} / ${s.list.length}</span><button class="btn sec sm" data-a="stop" style="flex:0">${t('stop')}</button></div>
    <div class="bar gap"><i style="width:${s.i / s.list.length * 100}%"></i></div><div class="name">${E(m.name)}</div>
    <div class="rb"><button class="ok" data-a="ans" data-v="ok">✓ <small>${t('ok')}</small></button><button class="no" data-a="ans" data-v="no">✕ <small>${t('no')}</small></button><button class="wa" data-a="ans" data-v="forgot">? <small>${t('fg')}</small></button></div></div>`; }
  if (s) { const c = k => s.res.filter(x => x === k).length;
    return `<div class="rev"><h2>🎉 ${t('done')}</h2><div class="grid"><div class="kpi g"><b>${c('ok')}</b><span>${t('found')}</span></div><div class="kpi r"><b>${c('no')}</b><span>${t('nf')}</span></div></div>
    <div class="kpi y gap"><b>${c('forgot')}</b><span>${t('fg')}</span></div><button class="btn gap" data-a="again">${t('again')}</button><button class="btn sec gap" data-a="go" data-v="home">${t('home')}</button></div>`; }
  const due = S.meds.filter(m => m.due <= Date.now()).length;
  return `<h2>${t('rv')}</h2><div class="card"><b>${t('howMany')}</b><div>${[10, 20, 30, 50, 0].map(n => `<span class="chip ${S.n === n ? 'on' : ''}" data-a="num" data-v="${n}">${n || t('all')}</span>`).join('')}</div></div>
  <div class="mut" style="margin:6px 4px">${due} / ${S.meds.length} ${t('due')}</div>
  <button class="btn gap" data-a="start" data-v="due">${t('startDue')}</button><button class="btn sec gap" data-a="start" data-v="any">🎲 ${t('randRev')}</button>`;
};
V.history = () => {
  if (S.hsel) { const m = S.meds.find(x => x.id === S.hsel), log = S.revs.filter(r => r.medId === S.hsel).sort((a, b) => b.ts - a.ts);
    return `<h2>${E(m ? m.name : '')}</h2>${m ? `<div class="card">✅ ${m.ok} &nbsp; ❌ ${m.fail} &nbsp; ❓ ${m.forgot}<br><span class="mut">${t('lastOk')}: ${fmt(m.lastOk)} • ${t('status')}: </span>${tag(m)}</div>` : ''}
    ${log.map(r => `<div class="card row"><span>${icon[r.res]}</span><span>${fmt(r.ts)}</span></div>`).join('')}<button class="btn sec" data-a="hback">${t('back')}</button>`; }
  const a = S.meds.filter(m => m.reviews).sort((x, y) => y.lastReview - x.lastReview);
  return `<h2>${t('hist')}</h2>${a.length ? a.map(m => `<div class="card med" data-a="hopen" data-v="${m.id}"><div><b>${E(m.name)}</b><small>✅ ${m.ok} ❌ ${m.fail} ❓ ${m.forgot} • ${t('lastOk')}: ${fmt(m.lastOk)}</small><br><small>${fmt(m.lastReview)}</small></div>${tag(m)}</div>`).join('') : `<div class="empty">${t('empty')}</div>`}`;
};
V.stats = () => {
  const n = S.meds.length, st = k => S.meds.filter(m => SRS.status(m) === k).length, c = k => S.revs.filter(r => r.res === k).length, d0 = sod(Date.now());
  const today = S.revs.filter(r => r.ts >= d0), tf = today.filter(r => r.res === 'ok').length, bar = (v, mx) => `<div class="bar"><i style="width:${mx ? Math.round(v / mx * 100) : 0}%"></i></div>`;
  const days = [...Array(7)].map((_, i) => { const s = d0 - (6 - i) * 864e5, r = S.revs.filter(x => x.ts >= s && x.ts < s + 864e5); return { l: new Date(s).toLocaleDateString(S.lang === 'ar' ? 'ar-u-nu-latn' : 'en', { weekday: 'short' }), v: r.length, ok: r.filter(x => x.res === 'ok').length }; });
  const mx = Math.max(1, ...days.map(d => d.v));
  const line = (k, v) => `<div class="row" style="margin:10px 0 4px"><span>${t(k)}</span><b style="flex:0">${v}</b></div>${bar(v, n)}`;
  return `<h2>${t('st')}</h2><div class="card">${line('total', n).replace(bar(n, n), '')}${line('memd', st('memorized'))}${line('hard', st('difficult'))}${line('notRev', st('new'))}</div>
  <div class="grid"><div class="kpi"><b>${S.revs.length}</b><span>${t('totRev')}</span></div><div class="kpi g"><b>${c('ok')}</b><span>${t('succ')}</span></div><div class="kpi r"><b>${c('no') + c('forgot')}</b><span>${t('fail')}</span></div><div class="kpi"><b>${today.length}</b><span>${t('today')}</span></div></div>
  <div class="card gap"><b>${t('dprog')}</b><div class="mut">${tf} / ${today.length}</div>${bar(tf, today.length)}</div>
  <div class="card"><b>${t('wprog')}</b><div class="chart gap">${days.map(d => `<div><span style="height:${d.v / mx * 90}px"></span>${d.v}<br>${d.l}</div>`).join('')}</div></div>`;
};
V.settings = () => `<h2>${t('set')}</h2><div class="card"><label>${t('lang')}</label><select id="s_lang"><option value="en" ${S.lang === 'en' ? 'selected' : ''}>English</option><option value="ar" ${S.lang === 'ar' ? 'selected' : ''}>العربية</option></select>
  <label>${t('theme')}</label><select id="s_theme">${['auto', 'light', 'dark'].map(k => `<option value="${k}" ${S.theme === k ? 'selected' : ''}>${t(k)}</option>`).join('')}</select></div>
  <div class="card"><b>${t('backup')}</b><p class="mut">${t('info')}</p>${[['expMeds', 'meds'], ['expHist', 'hist'], ['expAll', 'all'], ['expZip', 'zip']].map(([k, v]) => `<button class="btn sec gap" data-a="exp" data-v="${v}">${t(k)}</button>`).join('')}<button class="btn gap" data-a="restore">${t('restore')}</button></div>`;

function render() {
  const v = V[S.view] ? S.view : 'home'; $('#app').innerHTML = V[v](); $('#app').scrollTop = 0; window.scrollTo(0, 0);
  const nav = [['home', '🏠'], ['notebook', '📒'], ['review', '🔄'], ['history', '🕘'], ['stats', '📊'], ['settings', '⚙️']];
  const on = v === 'form' || v === 'detail' ? 'notebook' : v;
  $('#nav').innerHTML = nav.map(([k, i]) => `<button class="${on === k ? 'on' : ''}" data-a="go" data-v="${k}"><i>${i}</i>${t(k === 'notebook' ? 'nb' : k === 'review' ? 'rv' : k === 'history' ? 'hist' : k === 'stats' ? 'st' : k === 'settings' ? 'set' : 'home').split(' ').pop()}</button>`).join('');
}

/* ---------- backup ---------- */
async function exportData(kind) {
  const stamp = new Date().toISOString().slice(0, 10), meta = { app: 'PharmaMemo', version: 1, exported: Date.now() };
  const J = o => new Blob([JSON.stringify(o)], { type: 'application/json' });
  if (kind === 'meds') return saveFile(`pharmamemo-medicines-${stamp}.json`, J({ ...meta, meds: S.meds }));
  if (kind === 'hist') return saveFile(`pharmamemo-history-${stamp}.json`, J({ ...meta, reviews: S.revs, summary: S.meds.map(m => ({ id: m.id, name: m.name, ok: m.ok, fail: m.fail, forgot: m.forgot, lastOk: m.lastOk, status: SRS.status(m) })) }));
  if (kind === 'all') return saveFile(`pharmamemo-all-${stamp}.json`, J({ ...meta, meds: S.meds, reviews: S.revs }));
  const z = new JSZip(); const meds = S.meds.map(m => { const c = { ...m }; if (m.photo) { z.file(`photos/${m.id}.jpg`, m.photo.split(',')[1], { base64: true }); c.photo = `photos/${m.id}.jpg`; } return c; });
  z.file('data.json', JSON.stringify({ ...meta, meds, reviews: S.revs }));
  saveFile(`pharmamemo-backup-${stamp}.zip`, await z.generateAsync({ type: 'blob' }));
}
async function restore(file) {
  try { let d;
    if (/\.zip$/i.test(file.name)) { const z = await JSZip.loadAsync(file); d = JSON.parse(await z.file('data.json').async('string'));
      for (const m of d.meds || []) if (m.photo && !m.photo.startsWith('data:')) { const f = z.file(m.photo); m.photo = f ? 'data:image/jpeg;base64,' + await f.async('base64') : null; } }
    else d = JSON.parse(await file.text());
    if (!d || (!d.meds && !d.reviews)) throw 0;
    for (const m of d.meds || []) if (m.id && m.name) await DB.put('meds', SRS.newMed(m));
    for (const r of d.reviews || []) if (r.id != null && r.medId) await DB.put('reviews', r);
    await load(); toast(t('restored')); render();
  } catch (e) { toast(t('badFile')); }
}

/* ---------- actions ---------- */
const A = {
  go: v => { S.sess = null; S.hsel = null; S.view = v; render(); },
  add: () => { S.form = { med: null, photo: null }; S.view = 'form'; render(); },
  open: v => { S.sel = v; S.view = 'detail'; render(); },
  edit: () => { const m = S.meds.find(x => x.id === S.sel); S.form = { med: m, photo: m.photo }; S.view = 'form'; render(); },
  pick: v => $('#' + v).click(),
  nophoto: () => { S.form.photo = null; keepForm(); },
  async save() {
    const g = k => $('#f_' + k).value.trim(), name = g('name'); if (!name) return toast(t('nameReq'));
    const ex = S.form.med && S.form.med.id ? S.meds.find(x => x.id === S.form.med.id) : null; if (S.meds.some(m => SRS.norm(m.name) === SRS.norm(name) && (!ex || m.id !== ex.id))) return toast(t('dup'));
    const m = ex ? ex : SRS.newMed(); Object.assign(m, { name, dci: g('dci'), family: g('family'), loc: g('loc'), notes: g('notes'), photo: S.form.photo });
    await DB.put('meds', m); await load(); S.sel = m.id; S.view = ex ? 'detail' : 'notebook'; toast(t('saved')); render();
  },
  async del() { if (!confirm(t('confirmDel'))) return; await DB.del('meds', S.sel); for (const r of S.revs.filter(r => r.medId === S.sel)) await DB.del('reviews', r.id); await load(); S.view = 'notebook'; toast(t('deleted')); render(); },
  num: v => { S.n = +v; render(); },
  start(mode) { const list = SRS.pick(S.meds, mode, S.n); if (!list.length) return toast(S.meds.length ? t('noDue') : t('empty')); S.mode = mode; S.sess = { list, i: 0, res: [] }; render(); },
  again: () => A.start(S.mode || 'any'),
  stop: () => { S.sess = null; render(); },
  async ans(res) { const s = S.sess, m = s.list[s.i]; if (!m || s.busy) return; s.busy = 1; const now = Date.now(); SRS.answer(m, res, now);
    await DB.put('meds', m); await DB.put('reviews', { medId: m.id, name: m.name, res, ts: now }); s.res.push(res); s.i++; s.busy = 0; if (s.i >= s.list.length) await load(); render(); },
  hopen: v => { S.hsel = v; render(); }, hback: () => { S.hsel = null; render(); },
  exp: v => exportData(v), restore: () => $('#rf').click()
};
function keepForm() { const f = S.form, v = {}; ['name', 'dci', 'family', 'loc', 'notes'].forEach(k => v[k] = $('#f_' + k).value); f.med = Object.assign({}, f.med, v); render(); }
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && A[a.dataset.a]) A[a.dataset.a](a.dataset.v); });
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; $('#list').innerHTML = listHTML(); } });
document.addEventListener('change', async e => { const el = e.target;
  if (el.id === 'sort') { S.sort = el.value; $('#list').innerHTML = listHTML(); }
  else if (el.id === 's_lang') { S.lang = el.value; localStorage.pm_lang = S.lang; applyPrefs(); render(); }
  else if (el.id === 's_theme') { S.theme = el.value; localStorage.pm_theme = S.theme; applyPrefs(); render(); }
  else if (el.id === 'pc' || el.id === 'pg') { const f = el.files[0]; el.value = ''; if (f) { try { S.form.photo = await resize(f); keepForm(); } catch (_) {} } }
  else if (el.id === 'rf') { const f = el.files[0]; el.value = ''; if (f) restore(f); } });

(async function init() {
  applyPrefs();
  try { await DB.open(); await load(); } catch (e) { toast('Database error'); }
  render(); setTimeout(() => $('#splash').classList.add('off'), 1100);
})();
