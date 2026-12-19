// Spaced repetition core (works in browser and Node)
(function (g) {
  const D = 864e5, INT = [0, 3, 7, 14, 30];
  function newMed(o) {
    return Object.assign({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: '', dci: '', family: '', loc: '', notes: '', photo: null,
      created: Date.now(), stage: 0, due: 0, streak: 0, reviews: 0, ok: 0, fail: 0, forgot: 0, lastReview: null, lastOk: null, lastResult: null }, o);
  }
  function answer(m, res, now) {
    now = now || Date.now();
    m.reviews++; m.lastReview = now; m.lastResult = res;
    if (res === 'ok') { m.ok++; m.lastOk = now; m.streak++; m.stage = Math.min(m.stage + 1, 4); m.due = now + INT[m.stage] * D; }
    else if (res === 'no') { m.fail++; m.streak = 0; m.stage = 0; m.due = now; }          // returns next session
    else { m.forgot++; m.streak = 0; m.stage = 0; m.due = now + D; }                    // returns tomorrow
    return m;
  }
  function status(m) {
    if (!m.reviews) return 'new';
    if (m.streak >= 3) return 'memorized';
    if (m.lastResult !== 'ok' || m.fail + m.forgot > m.ok) return 'difficult';
    return 'learning';
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function pick(meds, mode, n, now) {
    now = now || Date.now();
    const pool = mode === 'due' ? meds.filter(m => m.due <= now) : meds;
    const s = shuffle(pool); return n > 0 ? s.slice(0, n) : s;
  }
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const api = { newMed, answer, status, shuffle, pick, norm, INT };
  if (typeof module !== 'undefined') module.exports = api; else g.SRS = api;
})(this);
