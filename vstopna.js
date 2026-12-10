/* Vstopna stran: sestava DZ, zadnje sprejeto, zadnje v obravnavi, zadnje seje */
(() => {
const {$, esc, get, url, fmtDate, fmtTime, nplural, skelLi, fail, PROC, stepper, finalVote, voteBlock} = PM;
const TOTAL_SEATS = 90, N = 4;
const now = new Date();
const todayISO = `${now.getFullYear()}-${PM.pad(now.getMonth() + 1)}-${PM.pad(now.getDate())}`;
const GLAS = ['glasovanje', 'glasovanji', 'glasovanja', 'glasovanj'];
const PRED = ['predlog', 'predloga', 'predlogi', 'predlogov'];

/* ---------- sestava DZ (parlacards: _components/Seats.vue) ---------- */
/* sedeži v polkrogu: vsaka pika je en poslanec, od leve proti desni po skupinah */
function generateSeats(count, {baseRadius = 180, rowGap = 75, seatArcLength = 70, arcDegrees = 320, maxRows = 12} = {}) {
  const center = 500, arcRad = arcDegrees * Math.PI / 180;
  const capacity = r => Math.max(1, Math.floor(arcRad * (baseRadius + r * rowGap) / seatArcLength));
  let rows = 1;
  while (rows < maxRows) {
    let total = 0;
    for (let r = 0; r < rows; r++) total += capacity(r);
    if (total >= count) break;
    rows++;
  }
  /* sedeže razdelimo po vrstah sorazmerno z dolžino loka, ostanek dobijo vrste z največjim ostankom */
  const radii = Array.from({length: rows}, (_, r) => baseRadius + r * rowGap);
  const sum = radii.reduce((x, y) => x + y, 0);
  const exact = radii.map(radius => count * radius / sum);
  const allocated = exact.map(Math.floor);
  let given = allocated.reduce((x, y) => x + y, 0);
  const rest = exact.map((v, i) => ({i, frac: v - Math.floor(v)})).sort((x, y) => y.frac - x.frac);
  for (let k = 0; given < count; k++, given++) allocated[rest[k % rows].i]++;
  const all = [];
  radii.forEach((radius, r) => {
    const cap = allocated[r], step = cap > 1 ? arcRad / (cap - 1) : 0, start = -Math.PI / 2 - arcRad / 2;
    for (let i = 0; i < cap; i++) {
      const angle = start + i * step;
      all.push({norm: cap > 1 ? i / (cap - 1) : 0.5, r, cx: Math.round(center + radius * Math.cos(angle)), cy: Math.round(center + radius * Math.sin(angle))});
    }
  });
  return all.sort((x, y) => x.norm - y.norm || x.r - y.r);
}
function drawSeats(groups) {
  const DOT = 25, svg = $('seats'), fig = svg.parentElement;
  const members = groups.flatMap(g => g.members.map(m => ({...m, group: g})));
  const seats = generateSeats(Math.max(TOTAL_SEATS, members.length));
  const pad = DOT * 1.25, xs = seats.map(c => c.cx), ys = seats.map(c => c.cy);
  const minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad;
  svg.setAttribute('viewBox', `${minX} ${minY} ${Math.max(...xs) + pad - minX} ${Math.max(...ys) + pad - minY}`);
  svg.innerHTML = seats.map((c, i) => {
    const m = members[i], label = m ? `${m.name} - ${m.group.name}` : '';
    const dot = `<circle class="clickable-seat" cx="${c.cx}" cy="${c.cy}" r="${DOT}" data-index="${i}" fill="${esc(m ? m.group.color : '#ccc')}"></circle>`;
    return m ? `<a href="${esc(url.member(m.slug))}" tabindex="-1" aria-label="${esc(label)}">${dot}</a>` : dot;
  }).join('');
  svg.setAttribute('aria-label', 'Sestava Državnega zbora: ' + groups.map(g => `${g.name} ${g.n}`).join(', '));
  /* namig nad piko: ime poslanca in skupina */
  let tip = fig.querySelector('.seat-tooltip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'seat-tooltip'; fig.prepend(tip); }
  svg.onmouseover = e => {
    const circle = e.target.closest('circle'), m = circle && members[circle.dataset.index];
    if (!m) return;
    tip.innerHTML = `<div class="seat-tooltip-name">${esc(m.name)}</div><div class="seat-tooltip-group">${esc(m.group.name)}</div>`;
    tip.style.left = tip.style.top = '';
    const t = tip.getBoundingClientRect(), r = circle.getBoundingClientRect(), p = fig.getBoundingClientRect();
    tip.style.left = `${Math.min(Math.max(r.left + r.width / 2 - t.width / 2, p.left), p.right - t.width) - p.left}px`;
    tip.style.top = `${r.top - p.top - 4}px`;
    tip.classList.add('visible');
  };
  svg.onmouseout = () => tip.classList.remove('visible');
  $('legend').innerHTML = groups.map(g => `<span><i style="background:${esc(g.color)}"></i><a href="${esc(url.group(g.slug))}">${esc(g.name)}</a> (${g.n})</span>`).join('');
}
async function loadSeats() {
  try {
    const d = await PM.seats();
    drawSeats(d.results.map(g => ({name: g.acronym || g.name, n: g.results.seat_count, color: g.color, slug: g.slug, members: g.results.members || []})).sort((a, b) => b.n - a.n));
  } catch (e) { $('legend').textContent = 'Sestave ni bilo mogoče naložiti.'; }
}

/* ---------- zakonodaja ---------- */
const OK_ICO = '<svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#0a8fc7"/><path d="M5 9.4l2.6 2.4L13 6.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const NO_ICO = '<svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#d9381e"/><path d="M6 6l6 6M12 6l-6 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
async function loadLegislation(mandate) {
  const retry = () => loadLegislation(mandate);
  $('passed').innerHTML = skelLi(N); $('pending').innerHTML = skelLi(N);
  let all;
  try { all = (await get(`/misc/legislation/?id=${mandate}&legislation:per_page=1000`)).results.legislation; }
  catch (e) { fail($('passed'), retry, 'li'); fail($('pending'), retry, 'li'); return; }
  const recent = (st, cls, k) => all.filter(x => [].concat(st).includes(x.status) && x.last_consideration && (!cls || x.classification === cls))
    .sort((a, b) => b.last_consideration.localeCompare(a.last_consideration) || b.id - a.id).slice(0, k);

  /* kandidati za »Zadnje sprejeto ali zavrnjeno«: razvrsti po datumu končnega glasovanja, ki ga kartica tudi prikaže */
  Promise.all(recent(['enacted', 'rejected'], null, N * 2).map(async x => {
    const v = await get(`/legislation/votes/?id=${x.id}`).catch(() => null);
    const fv = v && Array.isArray(v.results) && v.results.length ? finalVote(v.results) : null;
    return {x, fv, when: fv ? fv.timestamp : x.last_consideration};
  })).then(c => Promise.all(c.sort((a, b) => b.when.localeCompare(a.when)).slice(0, N).map(async ({x, fv}) => {
    const p = await get(`/legislation/procedure/?id=${x.id}`).catch(() => null);
    const pt = PROC[p?.results?.procedure_type] || '';
    const no = x.status === 'rejected';
    return `<li><div class="meta"><span class="ok${no ? ' no' : ''}">${no ? NO_ICO + 'Zavrnjen' : OK_ICO + 'Sprejet'}</span><span>${fmtDate(fv ? fv.timestamp : x.last_consideration)}${pt ? ' · ' + esc(pt) : ''}</span></div>
      <a class="ttl" href="${url.law(x.id)}">${esc(x.text)}</a>${voteBlock(fv, no ? 'Glasovanje o predlogu' : undefined)}</li>`;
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
      return `<tr><td><a class="sname" href="${url.session(s)}">${esc(s.name)}</a>${s.date.slice(0, 10) === todayISO ? '<span class="today">DANES</span>' : ''}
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
