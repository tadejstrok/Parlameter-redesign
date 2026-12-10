/* Vstopna stran: sestava DZ, zadnje sprejeto, zadnje v obravnavi, zadnje seje */
(() => {
const {$, esc, get, url, fmtDate, fmtTime, nplural, skelLi, fail, PROC, stepper, finalVote, voteBlock} = PM;
const TOTAL_SEATS = 90, N = 4;
const now = new Date();
const todayISO = `${now.getFullYear()}-${PM.pad(now.getMonth() + 1)}-${PM.pad(now.getDate())}`;
const GLAS = ['glasovanje', 'glasovanji', 'glasovanja', 'glasovanj'];
const PRED = ['predlog', 'predloga', 'predlogi', 'predlogov'];

/* ---------- sestava DZ ---------- */
function drawSeats(groups) {
  const rows = [62, 80, 98, 116, 134], span = 270, start = 225;
  const total = Math.max(TOTAL_SEATS, groups.reduce((s, g) => s + g.n, 0));
  const sum = rows.reduce((a, b) => a + b, 0);
  const counts = rows.map(a => Math.round(total * a / sum));
  counts[counts.length - 1] += total - counts.reduce((a, b) => a + b, 0);
  const seats = [];
  rows.forEach((r, i) => { for (let k = 0; k < counts[i]; k++) seats.push([start - span * k / (counts[i] - 1), r]); });
  seats.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const colors = groups.flatMap(g => Array(g.n).fill(g.color));
  while (colors.length < total) colors.push('#d4d4d4');
  $('seats').innerHTML = seats.map(([t, r], i) => {
    const a = t * Math.PI / 180;
    return `<circle cx="${(150 + r * Math.cos(a)).toFixed(1)}" cy="${(150 - r * Math.sin(a)).toFixed(1)}" r="7.2" fill="${esc(colors[i])}" stroke="#2b2b2b" stroke-width=".6"/>`;
  }).join('');
  const free = total - groups.reduce((s, g) => s + g.n, 0);
  $('seats').setAttribute('aria-label', 'Sestava Državnega zbora: ' + groups.map(g => `${g.name} ${g.n}`).join(', ') + (free ? `, nepovezani ${free}` : ''));
  $('legend').innerHTML = groups.map(g => `<span><i style="background:${esc(g.color)}"></i><a href="${url.group(esc(g.slug))}">${esc(g.name)}</a> (${g.n})</span>`).join('');
}
async function loadSeats() {
  try {
    const d = await PM.seats();
    drawSeats(d.results.map(g => ({name: g.acronym || g.name, n: g.results.seat_count, color: g.color, slug: g.slug})).sort((a, b) => b.n - a.n));
  } catch (e) { $('legend').textContent = 'Sestave ni bilo mogoče naložiti.'; }
}

/* ---------- zakonodaja ---------- */
const OK_ICO = '<svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#0a8fc7"/><path d="M5 9.4l2.6 2.4L13 6.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
async function loadLegislation(mandate) {
  const retry = () => loadLegislation(mandate);
  $('passed').innerHTML = skelLi(N); $('pending').innerHTML = skelLi(N);
  let all;
  try { all = (await get(`/misc/legislation/?id=${mandate}&legislation:per_page=1000`)).results.legislation; }
  catch (e) { fail($('passed'), retry, 'li'); fail($('pending'), retry, 'li'); return; }
  const recent = (st, cls, k) => all.filter(x => x.status === st && x.last_consideration && (!cls || x.classification === cls))
    .sort((a, b) => b.last_consideration.localeCompare(a.last_consideration) || b.id - a.id).slice(0, k);

  /* kandidati za »Zadnje sprejeto«: razvrsti po datumu končnega glasovanja, ki ga kartica tudi prikaže */
  Promise.all(recent('enacted', null, N * 2).map(async x => {
    const v = await get(`/legislation/votes/?id=${x.id}`).catch(() => null);
    const fv = v && Array.isArray(v.results) && v.results.length ? finalVote(v.results) : null;
    return {x, fv, when: fv ? fv.timestamp : x.last_consideration};
  })).then(c => Promise.all(c.sort((a, b) => b.when.localeCompare(a.when)).slice(0, N).map(async ({x, fv}) => {
    const p = await get(`/legislation/procedure/?id=${x.id}`).catch(() => null);
    const pt = PROC[p?.results?.procedure_type] || '';
    return `<li><div class="meta"><span class="ok">${OK_ICO}Sprejet</span><span>${fmtDate(fv ? fv.timestamp : x.last_consideration)}${pt ? ' · ' + esc(pt) : ''}</span></div>
      <a class="ttl" href="${url.law(x.id)}">${esc(x.text)}</a>${voteBlock(fv)}</li>`;
  }))).then(h => { $('passed').innerHTML = h.join(''); }, () => fail($('passed'), retry, 'li'));

  Promise.all(recent('in_procedure', 'law', N).map(async x => {
    const p = await get(`/legislation/procedure/?id=${x.id}`).catch(() => null);
    const r = p?.results;
    return `<li><div class="meta">Zadnja obravnava: <span style="color:#333">${fmtDate(x.last_consideration)}</span></div>
      <a class="ttl" href="${url.law(x.id)}">${esc(x.text)}</a>${r && r.considerations ? '<div>' + stepper('in_procedure', r) + '</div>' : ''}</li>`;
  })).then(h => { $('pending').innerHTML = h.join(''); }, () => fail($('pending'), retry, 'li'));
}

/* ---------- seje ---------- */
const KIND = {regular: 'redna seja', irregular: 'izredna seja', urgent: 'nujna seja', correspondent: 'dopisna seja'};
async function loadSessions(mandate) {
  const tb = $('ses');
  tb.innerHTML = Array.from({length: 5}, () => '<tr><td colspan="5"><div class="sk" style="width:60%"></div></td></tr>').join('');
  try {
    const list = (await get(`/misc/sessions/?id=${mandate}&sessions:per_page=10`)).results.sessions;
    const withVotes = await Promise.all(list.map(async s => {
      const v = await get(`/session/votes/?id=${s.id}`).catch(() => null);
      const first = v && Array.isArray(v.results) ? v.results.map(x => x.timestamp).sort()[0] : null;
      return {...s, votes: v ? v.count ?? v.results.length : null, date: s.start_time || first || null};
    }));
    const top = withVotes.filter(s => s.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const rows = await Promise.all(top.map(async s => {
      const l = await get(`/session/legislation/?id=${s.id}`).catch(() => null);
      const lr = l ? (Array.isArray(l.results) ? l.results : l.results?.legislation || []) : null;
      const org = s.organizations?.[0]?.name || '';
      const votes = s.votes ? nplural(s.votes, GLAS) : '<span class="muted">še ni glasovanj</span>';
      const laws = lr && lr.length ? nplural(lr.length, PRED) : '<span class="muted">–</span>';
      return `<tr><td><a class="sname" href="${url.session(s.id)}">${esc(s.name)}</a>${s.date.slice(0, 10) === todayISO ? '<span class="today">DANES</span>' : ''}
        <div class="sorg">${esc(org)}${KIND[s.classification] ? ' · ' + KIND[s.classification] : ''}</div></td>
        <td class="num" data-l="Začetek">${fmtDate(s.date)}${s.start_time ? fmtTime(s.start_time) : ''}</td>
        <td class="num" data-l="Glasovanja">${votes}</td><td class="num" data-l="Zakoni in akti">${laws}</td>
        <td class="go" aria-hidden="true" style="color:#26729a;font-size:18px">›</td></tr>`;
    }));
    tb.innerHTML = rows.join('') || '<tr><td colspan="5" class="state">Ni sej.</td></tr>';
  } catch (e) {
    tb.innerHTML = '<tr><td colspan="5" class="state">Podatkov ni bilo mogoče naložiti.<button type="button">Poskusi znova</button></td></tr>';
    tb.querySelector('button').onclick = () => loadSessions(mandate);
  }
}

$('sform').addEventListener('submit', e => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (q) location.href = url.search(q);
});

(async () => {
  loadSeats();
  const mandate = await PM.mandate();
  loadLegislation(mandate);
  loadSessions(mandate);
  PM.stamp($('src'));
})();
})();
