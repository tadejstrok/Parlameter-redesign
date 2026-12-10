/* Skupni gradniki strani poslanca (poslanec.js) in poslanske skupine (skupina.js).
   Kopije komponent parlacards: QuestionList.vue, Event.vue, Answer.vue, PrisotnostChart.vue, ScoreAvgMax.vue, PersonPin.vue,
   PartyPin.vue, Glasovanja.vue, Ballot.vue, PersonList.vue, Govori.vue, Govor.vue, BarChart.vue.
   Stran pred uporabo pokliče PM.profil.init({kind: 'person' | 'group', id, me}); kind določa pot kartic
   (/person/… ali /group/…) in oblike besedil (spol poslanca ali množina pri skupini). */
(() => {
const {esc, get, url, empty, number, personName} = PM;
const ctx = {kind: 'person', id: 0, me: {}};
const MONTHS = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
const SHORT_MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];
const SPEECHES_PER_PAGE = 10;

/* ---------- pomožne funkcije ---------- */
const form = p => p?.preferred_pronoun === 'she' ? 'f' : 'm';
const portrait = p => p?.image || 'assets/icons/null.png';
/* brez poslanske skupine slika nima obrobe (links.js: getPersonBorder) */
const border = p => p?.group ? `2px solid ${p.group.color || '#333'}` : 'none';
const fmtDay = (iso, missing = 'Invalid Date') => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ''); return m ? `${+m[3]}. ${+m[2]}. ${m[1]}` : missing; };
const sessionInfo = s => `${s?.name || ''}${s?.organizations?.length ? ` (${s.organizations.map(o => o.name).join(', ')})` : ''}`;
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null;
const speechLink = sp => { const sid = sp.session?.id ?? sp.session_id, page = Math.floor((sp.the_order - 1) / SPEECHES_PER_PAGE) + 1;
  return `${url.sessionTab(sid, 'transkript')}${page > 1 ? `&page=${page}` : ''}#${sp.id}`; };
const groupBy = (list, key) => { const m = new Map(); list.forEach(x => { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return m; };
const partyLink = p => p?.group?.slug ? `<a href="${url.party(p.group.slug)}" class="funblue-light-hover">${esc(p.group.acronym || p.group.name || 'N/A')}</a>` : `<span>${p?.preferred_pronoun === 'he' ? 'nepovezan' : 'nepovezana'}</span>`;
/* dolg e-naslov skrajšamo (emailShortener.js) */
const shortenEmail = e => { if (e.length < 24) return e; const [addr, domain] = e.split('@'); return addr.length < 18 ? e : `${addr.slice(0, 16)}…@${domain}`; };
const LOADER = '<div class="nalagalnik__wrapper" hidden><div class="loading">Nalagam …</div></div>';
/* senca ob drsenju in nalaganje naslednje strani na dnu seznama (ScrollShadow.vue, infiniteScroll.js) */
function scroller(list, more) {
  const shadow = list.closest('.scroll-shadow-top');
  list.addEventListener('scroll', () => {
    shadow?.classList.toggle('scroll-shadow-top--enabled', list.scrollTop > 0);
    if (more && Math.ceil(list.scrollTop) >= list.scrollHeight - list.clientHeight - 4) more();
  }, {passive: true});
}

/* ---------- seznam dogodkov po dnevih (QuestionList.vue, Event.vue, Answer.vue) ---------- */
const BALLOT_ICON = {'for': 'parlaicon-za', against: 'parlaicon-proti', absent: 'parlaicon-ni', abstain: 'parlaicon-kvorum', 'did not vote': 'parlaicon-brez-glasu'};
const BALLOT_TEXT = {'for': ['Glasoval ZA', 'Glasovala ZA'], against: ['Glasoval PROTI', 'Glasovala PROTI'], absent: ['Ni bil prisoten na glasovanju o', 'Ni bila prisotna na glasovanju o'],
  abstain: ['VZDRŽAL se je glasovanja o', 'VZDRŽALA se je glasovanja o'], 'did not vote': ['BREZ GLASU na glasovanju o', 'BREZ GLASU na glasovanju o']};
const ASKED = {question: ['Zastavil vprašanje', 'Zastavila vprašanje'], initiative: ['Podal pobudo', 'Podala pobudo'], unknown: ['Odprl temo:', 'Odprla temo:']};
/* z imenom avtorja (kartica skupine, show-author): m, f, več avtorjev, avtor je poslanska skupina */
const ASKED_NAMED = {
  question: {m: '{name} je zastavil vprašanje {title}', f: '{name} je zastavila vprašanje {title}', plural: '{name} so zastavili vprašanje {title}', group: 'Poslanska skupina {name} je zastavila vprašanje {title}'},
  initiative: {m: '{name} je podal pobudo {title}', f: '{name} je podala pobudo {title}', plural: '{name} so podali pobudo {title}', group: 'Poslanska skupina {name} je podala pobudo {title}'},
  unknown: {m: '{name} je odprl temo: {title}', f: '{name} je odprla temo: {title}', plural: '{name} so odprli temo: {title}', group: 'Poslanska skupina {name} je odprla temo: {title}'}
};
function eventHtml(e, p) {
  const g = form(p) === 'f' ? 1 : 0;
  let icon = '', motion;
  if (ASKED[e.type]) {
    icon = 'parlaicon-vprasanje';
    const link = safeUrl(e.url);
    const title = link ? `<a href="${esc(link)}" class="funblue-light-hover" target="_blank" rel="noopener">${esc(e.title)}</a>` : `<strong>${esc(e.title)}</strong>`;
    if (ctx.kind === 'person') motion = `${ASKED[e.type][g]} ${title}`;
    else {
      const authors = (e.authors || []).filter(a => a.group || a.classification === 'pg');
      const names = `<span>${authors.map((a, i) => `<span><a href="${a.group ? url.member(a.slug) : url.party(a.slug)}" class="funblue-light-hover">${esc(a.group ? personName(a) : a.name)}</a>${i + 1 < authors.length ? '<span>, </span>' : ''}</span>`).join('')}</span>`;
      const k = !authors.length ? null : authors[0].classification === 'pg' ? 'group' : authors.length > 1 ? 'plural' : authors[0].preferred_pronoun === 'she' ? 'f' : 'm';
      motion = k ? ASKED_NAMED[e.type][k].replace('{name}', () => names).replace('{title}', () => title) : '';
    }
  } else if (e.type === 'ballot') {
    icon = BALLOT_ICON[e.option] || '';
    motion = `${(BALLOT_TEXT[e.option] || ['', ''])[g]} <a href="${url.vote(e.vote?.session?.id, e.vote?.id)}" class="funblue-light-hover">${esc(e.vote?.title)}</a>`;
  } else if (e.type === 'speech') {
    icon = 'parlaicon-govor';
    motion = `${g ? 'Govorila' : 'Govoril'} na <a href="${speechLink(e)}" class="funblue-light-hover">${esc(e.session?.name)}</a> <span>${esc((e.session?.organizations || []).map(o => o.name).join(', '))}</span>`;
  } else {
    const link = safeUrl(e.content_url);
    return `<div class="event"><div class="parlaicon"></div>${link ? `<a href="${esc(link)}" class="funblue-light-hover" target="_blank" rel="noopener">${esc(e.type)}</a>` : esc(e.type)}</div>`;
  }
  return `<div class="event"><div class="parlaicon ${icon}"></div><div class="motion">${motion}</div></div>`;
}
function answerHtml(e) {
  const a = e.answer;
  let authors = (a.person_authors || []).map(x => x.name).join(', ') + (a.organization_authors || []).map(x => x.name).join(', ');
  if (authors) authors += ':';
  return `<div class="show-hide-answer" role="button" tabindex="0" aria-expanded="false"><div class="parlaicon parlaicon-odgovor"></div><span>Prikaži odgovor</span><div class="parlaicon toggle-arrow"></div></div>` +
    `<div class="answer" hidden><p>${esc(authors)} ${esc(a.text)}</p></div>`;
}
function eventList(name, dateOf) {
  return (front, d) => {
    const st = {items: d.results || [], page: 1, count: d.count ?? 0, busy: false}, p = d.person || ctx.me;
    front.innerHTML = `<div class="scroll-shadow-top"><div class="questions date-list"></div>${LOADER}</div>`;
    const list = front.querySelector('.questions'), loader = front.querySelector('.nalagalnik__wrapper');
    const draw = () => {
      const days = [...groupBy(st.items, e => (dateOf(e) || '').split('T')[0])].sort(([a], [b]) => a < b ? 1 : a > b ? -1 : 0);
      list.innerHTML = days.length ? `<div>${days.map(([date, events]) => `<div><div class="date">${fmtDay(date, 'Brez datuma')}</div>${
        events.map(e => `<div>${eventHtml(e, p)}${e.answer ? answerHtml(e) : ''}</div>`).join('')}</div>`).join('')}</div>` : empty('Brez zadetkov.');
    };
    const more = () => {
      if (st.busy || st.items.length >= st.count) return;
      st.busy = true; loader.hidden = false;
      const page = ++st.page, top = list.scrollTop;
      get(`/${ctx.kind}/${name}/?id=${ctx.id}&page=${page}`).then(r => { if (r?.page === page) st.items.push(...(r.results || [])); }, () => { st.page--; })
        .then(() => { st.busy = false; loader.hidden = true; draw(); list.scrollTop = top; });
    };
    const toggle = t => { const open = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', open); t.nextElementSibling.hidden = !open;
      t.querySelector('span').textContent = open ? 'Skrij odgovor' : 'Prikaži odgovor'; t.querySelector('.toggle-arrow').classList.toggle('toggled', open); };
    list.addEventListener('click', e => { const t = e.target.closest('.show-hide-answer'); if (t) toggle(t); });
    list.addEventListener('keydown', e => { const t = e.target.closest?.('.show-hide-answer'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(t); } });
    scroller(list, more);
    draw();
  };
}

/* ---------- Prisotnost skozi čas (PrisotnostChart.vue; graf d3 narisan ročno z enakimi merili) ---------- */
function renderAttendanceChart(front, d) {
  const f = ctx.kind === 'group' ? 'plural' : form(d.person || ctx.me);
  const LABEL = {present: {m: 'Prisoten', f: 'Prisotna', plural: 'Prisotni'}[f], absent: {m: 'Odsoten', f: 'Odsotna', plural: 'Odsotni'}[f], noMandate: 'Brez mandata', noData: 'Brez podatka'};
  const data = (d.results || []).slice().sort((a, b) => a.timestamp.localeCompare(b.timestamp)).map(o => {
    const present = Math.max(0, Math.round(o.present)) || 0, noMandate = Math.max(0, Math.round(o.no_mandate)) || 0, noData = Math.max(0, Math.round(o.no_data)) || 0;
    return {date: o.timestamp, present, noMandate, noData, absent: 100 - (present + noMandate + noData)};
  });
  const KEYS = ['present', 'absent', 'noData', 'noMandate'];
  const W = 940, H = 544, M = {top: 10, right: 10, bottom: 40, left: 40};
  /* scaleBand z razmikom 0,1 in scaleLinear z zaokroženim območjem, kot d3 */
  const n = data.length, r0 = M.left, r1 = W - M.right, step = n ? (r1 - r0) / Math.max(1, n + 0.1) : 0, bw = step * 0.9;
  const start = r0 + (r1 - r0 - step * (n - 0.1)) * 0.5;
  const x = i => start + step * i;
  const top = Math.max(0, ...data.map(o => KEYS.reduce((s, k) => s + o[k], 0))) || 100;
  const y = v => Math.round(H - M.bottom + (v / top) * (M.top - (H - M.bottom)));
  const off = window.devicePixelRatio > 1 ? 0 : 0.5;
  const month = (s, long) => { const [yy, mm] = s.split('-'); return long ? `${MONTHS[+mm - 1]} ${yy}` : `${SHORT_MONTHS[+mm - 1]} ${yy.slice(2)}`; };
  const bars = KEYS.map((k, ki) => `<g>${data.map((o, i) => { const y0 = KEYS.slice(0, ki).reduce((s, kk) => s + o[kk], 0), y1 = y0 + o[k];
    return `<rect class="prisotnost-bar-${k}" data-time="${esc(o.date)}" data-i="${i}" x="${x(i)}" y="${y(y1)}" height="${y(y0) - y(y1)}" width="${bw}"></rect>`; }).join('')}</g>`).join('');
  const gap = Math.ceil(n / 16) || 1;
  const xAxis = data.map((o, i) => i % gap ? '' : `<g class="tick" opacity="1" transform="translate(${x(i) + bw / 2},0)"><line stroke="currentColor" y2="6"></line><text fill="currentColor" y="9" dy="0.71em">${month(o.date)}</text></g>`).join('');
  /* os d3: črtice na »lepih« vrednostih (pri 0–100 na vsakih 10) */
  const stepY = top <= 100 ? 10 : Math.pow(10, Math.floor(Math.log10(top))) / 2, ticks = [];
  for (let v = 0; v <= top + 1e-9; v += stepY) ticks.push(v);
  const yAxis = ticks.map(v => `<g class="tick" opacity="1" transform="translate(0,${y(v) + off})"><line stroke="currentColor" x2="-6"></line><text fill="currentColor" x="-9" dy="0.32em">${v} %</text></g>`).join('');
  front.innerHTML = `<div class="prisotnost-chart"><svg viewBox="0,0,${W},${H}" role="img" aria-label="Prisotnost skozi čas na plenarnih sejah DZ">
    <defs><pattern id="noDataPattern" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect fill="#8a8a8a" x="0" y="0" width="12" height="6"></rect><rect fill="#c8c8c8" x="0" y="6" width="12" height="6"></rect></pattern></defs>
    <g>${bars}</g>
    <g class="axis-bottom" transform="translate(0,${H - M.bottom})" fill="none" font-size="10" font-family="sans-serif" text-anchor="middle">${xAxis}</g>
    <g class="axis-left" transform="translate(${M.left},0)" fill="none" font-size="10" font-family="sans-serif" text-anchor="end">${yAxis}</g>
    <g class="chart-tooltip" style="display: none;"><rect width="140" height="110" y="-35" x="-75" style="rx: 3; yx: 3;"></rect><rect width="130" height="1.5" y="-9" x="-70" style="fill: rgb(255, 255, 255);"></rect></g></svg></div>`;
  const svg = front.querySelector('svg'), tip = svg.querySelector('.chart-tooltip');
  const text = (label, anchor, tx, ty) => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.textContent = label; t.style.fill = '#fff'; t.setAttribute('text-anchor', anchor); t.setAttribute('x', tx); t.setAttribute('y', ty); tip.appendChild(t); };
  const hover = (i, on) => {
    svg.querySelectorAll(`rect[data-i="${i}"]`).forEach(r => r.classList.toggle('hovered', on));
    if (!on) { tip.style.display = 'none'; return; }
    const o = data[i];
    tip.setAttribute('transform', `translate(${x(i) > 748 ? x(i) - 70 : x(i) + 108},${y(80)})`);
    tip.querySelectorAll('text').forEach(t => t.remove());
    text(month(o.date, true), 'start', -70, -18);
    let ty = 10;
    KEYS.slice().reverse().forEach(k => { if (o[k] > 0) { text(LABEL[k], 'start', -70, ty); text(`${o[k]} %`, 'end', 60, ty); ty += 18; } });
    tip.style.display = '';
  };
  svg.addEventListener('mouseover', e => { const r = e.target.closest('rect[data-i]'); if (r) hover(+r.dataset.i, true); });
  svg.addEventListener('mouseout', e => { const r = e.target.closest('rect[data-i]'); if (r) hover(+r.dataset.i, false); });
}

/* ---------- primerjava: poslanec ali skupina, povprečje, največ (ScoreAvgMax.vue, PersonPin.vue, PartyPin.vue) ---------- */
function scoreCard({percent = false, precision = 0, noData = 'Brez podatka'} = {}) {
  return (front, d) => {
    const group = ctx.kind === 'group', r = d.results || {}, p = (group ? d.group : d.person) || ctx.me, max = r.maximum?.score ?? 0;
    if (!max || max <= 0) { front.innerHTML = empty('Brez zadetkov.', true); return; }
    const fmt = v => number(v, {percent, precision}), score = r.score ?? 0;
    const bar = (value, cls, width, inner) => `<div class="progress smallbar"><div aria-valuenow="${value}" style="width:${width}%;" class="progress-bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span class="sr-only">${value}%</span>${inner}</div></div>`;
    const pin = m => `<div class="personpin-container"><div class="personpin-tooltip">${esc(personName(m))}</div><a href="${url.member(m.slug)}" style="background-image:url('${esc(portrait(m))}');border:${esc(border(m))};" class="avgminimg img-circle" aria-label="${esc(personName(m))}"></a></div>`;
    const partyPin = g => `<div class="partypin-container"><div class="partypin-tooltip">${esc(g.name)}</div><a href="${url.party(g.slug)}" class="avgminimg img-circle avgminimg-party img-circle" style="background-color:${esc(g.color || '')};">${esc(g.acronym ?? g.name)}</a></div>`;
    const name = group ? p.acronym || p.name || 'N/A' : personName(p);
    const pins = group ? (r.maximum.groups || []).map(partyPin) : (r.maximum.members || []).map(pin);
    front.innerHTML = `<div class="card-content-front"><div class="progress_flex">
      <div class="column-title progress_title"><div class="me_poslanec"><div class="poslanec_title">${esc(name)}</div></div><div class="other_poslanec"><div class="poslanec_title">Povprečje</div></div><div class="other_poslanec"><div class="poslanec_title">Največ</div></div></div>
      <div class="column-bar progress_bar"><div class="me_poslanec">${r.score != null ? bar(score, 'this', score / max * 100, `<div class="progress_number">${fmt(score)}</div>`) : `<div class="progress smallbar"><div class="no-data">${noData}</div></div>`}</div>
        <div class="other_poslanec">${bar(r.average, 'other', r.average / max * 100, `<div class="progress_number">${fmt(r.average)}</div>`)}</div>
        <div class="other_poslanec">${bar(max, 'other', 100, pins.join(''))}</div></div>
      <div class="column-number"><div class="me_poslanec"><div class="progress_number invisible">&nbsp;</div></div><div class="other_poslanec"><div class="progress_number invisible">&nbsp;</div></div><div class="other_poslanec"><div class="progress_number">${fmt(max)}</div></div></div>
    </div></div>`;
    const tipOf = e => e.target.closest?.('.avgminimg')?.previousElementSibling;
    ['mouseover', 'focusin'].forEach(ev => front.addEventListener(ev, e => tipOf(e)?.classList.add('visible')));
    ['mouseout', 'focusout'].forEach(ev => front.addEventListener(ev, e => tipOf(e)?.classList.remove('visible')));
  };
}

/* ---------- Glasovanja (Glasovanja.vue, Ballot.vue) ---------- */
/* glas: moški, ženska, množina (večinski glas skupine) */
const VOTED = {'for': ['ZA', 'ZA', 'ZA'], against: ['PROTI', 'PROTI', 'PROTI'], abstain: ['Vzdržan', 'Vzdržana', 'Vzdržani'], absent: ['Odsoten', 'Odsotna', 'Odsotni'], 'did not vote': ['Brez glasu', 'Brez glasu', 'Brez glasu']};
function renderVotes(front, d) {
  const person = ctx.kind === 'person', g = !person ? 2 : form(d.person || ctx.me) === 'f' ? 1 : 0;
  const st = {items: d.results?.ballots || [], count: d['ballots:count'] ?? 0, page: 1, text: '', busy: false, req: 0};
  /* filtri po glasu so samo pri poslancu */
  const options = person ? [{id: 'for', color: 'for', label: 'Za'}, {id: 'against', color: 'against', label: 'Proti'}, {id: 'abstain', color: 'abstain', label: 'Vzdržan'}, {id: 'absent', color: 'absent', label: 'Odsoten'}] : [];
  if (person && (d.results?.all_options?.['did not vote'] ?? 0) > 0) options.push({id: 'did not vote', color: 'did-not-vote', label: 'Brez glasu'});
  front.innerHTML = `<div class="votes-list"><div class="filters">
      <div class="filter text-filter"><div class="filter-label">Išči po naslovu</div><input placeholder="" class="search-field search-field--has-icon" type="text" aria-label="Išči po naslovu"></div>
      <div class="filter" style="flex:1;"></div>
      ${person ? `<div class="filter buttons-filter">${options.map(o => `<div role="button" tabindex="0" aria-pressed="false" class="striped-button ${o.color}" data-option="${o.id}"><div class="stripe"></div><div class="small-text is-uppercase">${o.label}</div></div>`).join('')}</div>` : ''}</div>
    <div class="scroll-shadow-top"><div class="votes-list-shadow has-filters date-list"></div>${LOADER}</div></div>`;
  const list = front.querySelector('.votes-list-shadow'), loader = front.querySelector('.nalagalnik__wrapper'), shadow = front.querySelector('.scroll-shadow-top');
  const path = () => { const sel = options.filter(o => o.selected).map(o => o.id);
    return `/${ctx.kind}/votes/?id=${ctx.id}&ballots:page=${st.page}&text=${encodeURIComponent(st.text)}${sel.length ? `&options=${encodeURIComponent(sel.join(','))}` : ''}`; };
  const ballot = b => { const v = b.vote, passed = v.passed === true ? ['glyphicon-ok', 'Sprejet'] : v.passed === false ? ['glyphicon-remove', 'Zavrnjen'] : ['parlaicon-unknown', 'Neznano'];
    return `<a href="${url.vote(v.session?.id, v.id)}" class="ballot"><div class="disunion"><div class="icon ${esc((b.option || '').replace(/\s+/g, '-'))}"></div><div class="text">${(VOTED[b.option] || ['', ''])[g]}</div></div>` +
      `<div class="name"><p>${esc(v.title)}</p></div><div class="outcome"><i class="glyphicon ${passed[0]}"></i><div class="text">${passed[1]}</div></div></a>`; };
  const draw = () => {
    const items = st.items.filter(b => b.option != null);
    if (!st.busy && !st.items.length) { list.innerHTML = empty('Brez zadetkov.'); return; }
    list.innerHTML = [...groupBy(items, b => `${(b.vote?.timestamp || '').split('T')[0]}__${b.vote?.session?.id}`).values()].map(day =>
      `<div class="date">${fmtDay(day[0].vote?.timestamp)}, ${esc(sessionInfo(day[0].vote?.session))}</div>${day.map(b => b.vote ? ballot(b) : '<div>Invalid ballot (no `vote` property)</div>').join('')}`).join('');
  };
  const busy = on => { st.busy = on; loader.hidden = !on; };
  const search = () => {
    const req = ++st.req; st.items = []; st.count = 0; st.page = 1; busy(true); draw(); list.scrollTop = 0; shadow.classList.remove('scroll-shadow-top--enabled');
    get(path()).then(r => { if (req !== st.req) return; st.items = r?.results?.ballots || []; st.count = r?.['ballots:count'] ?? 0; }, () => {})
      .then(() => { if (req === st.req) { busy(false); draw(); } });
  };
  const more = () => {
    if (st.busy || st.items.length >= st.count) return;
    const req = st.req, page = ++st.page, top = list.scrollTop; busy(true);
    get(path()).then(r => { if (req === st.req && r?.['ballots:page'] === page) st.items.push(...(r.results?.ballots || [])); }, () => { st.page--; })
      .then(() => { if (req === st.req) { busy(false); draw(); list.scrollTop = top; } });
  };
  const toggle = b => { const o = options.find(x => x.id === b.dataset.option); o.selected = !o.selected; b.classList.toggle('is-selected', o.selected); b.setAttribute('aria-pressed', !!o.selected); search(); };
  const filters = front.querySelector('.filters');
  filters.addEventListener('click', e => { const b = e.target.closest('.striped-button'); if (b) toggle(b); });
  filters.addEventListener('keydown', e => { const b = e.target.closest?.('.striped-button'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(b); } });
  filters.addEventListener('mouseover', e => e.target.closest('.striped-button')?.classList.add('is-hovered'));
  filters.addEventListener('mouseout', e => { const b = e.target.closest('.striped-button'); if (b && !b.contains(e.relatedTarget)) b.classList.remove('is-hovered'); });
  let timer;
  filters.querySelector('input').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { st.text = e.target.value; search(); }, 750); });
  scroller(list, more);
  draw();
}

/* ---------- Največkrat / najmanjkrat glasujejo enako (PersonList.vue) ---------- */
function peopleCard(most, {party = true, precision = 2, percent = true} = {}) {
  return (front, d) => {
    const people = (d.results || []).slice().sort((a, b) => most ? b.value - a.value : a.value - b.value);
    if (!people.length) { front.innerHTML = empty('Brez zadetkov.'); return; }
    front.innerHTML = `<div class="scroll-shadow-top"><div class="person-list-shadow"><ul class="person-list">${people.map(({person: m, value}) => { const link = url.member(m.slug);
      return `<li class="person"><a href="${link}" class="portrait column" tabindex="-1"><img src="${esc(portrait(m))}" style="border:${esc(border(m))};" alt="" loading="lazy"></a>` +
        `<div class="column name"><div class="person-name"><a href="${link}" class="funblue-light-hover">${esc(personName(m))}</a></div>${party ? `<div class="person-party">${partyLink(m)}</div>` : ''}</div>` +
        `<div class="column large-number">${number(value, {precision, percent})}</div></li>`; }).join('')}</ul></div></div>`;
    scroller(front.querySelector('.person-list-shadow'));
  };
}

/* ---------- Govori (Govori.vue, Govor.vue) ----------
   searchPath(stran): različica za iskalnik (search/speeches) brez filtrov */
function renderSpeeches(front, d, {searchPath} = {}) {
  const st = {items: d.results || [], count: d.count ?? 0, page: 1, text: '', busy: false, req: 0};
  /* meseci od začetka mandata do danes, najnovejši prvi (generateMonths.js) */
  const begin = new Date(d.mandate?.beginning || '2010-01-01T00:00:00Z'), now = new Date(), months = [];
  for (let y = begin.getFullYear(); y <= now.getFullYear(); y++)
    for (let m = y === begin.getFullYear() ? begin.getMonth() + 1 : 1; m <= (y === now.getFullYear() ? now.getMonth() + 1 : 12); m++) months.push({id: `${y}-${m}`, label: `${MONTHS[m - 1]} ${y}`, selected: false});
  months.reverse();
  front.innerHTML = (searchPath ? '' : `<div class="filters">
      <div class="filter text-filter"><div class="filter-label">Išči po vsebini govorov</div><input placeholder="" class="search-field search-field--has-icon" type="text" aria-label="Išči po vsebini govorov"></div>
      <div class="filter"><div class="filter-label">Časovno obdobje</div><div class="search-dropdown"></div></div></div>`) +
    `<div class="speeches"><div class="scroll-shadow-top"><div class="speeches-list-shadow${searchPath ? '' : ' has-filters'}"></div>${LOADER}</div></div>`;
  const list = front.querySelector('.speeches-list-shadow'), loader = front.querySelector('.nalagalnik__wrapper'), shadow = front.querySelector('.scroll-shadow-top');
  const path = () => searchPath ? searchPath(st.page) : `/${ctx.kind}/speeches/?id=${ctx.id}&months=${months.filter(m => m.selected).map(m => m.id).join(',')}&text=${encodeURIComponent(st.text)}&page=${st.page}`;
  /* vsebina je lahko okrnjena in ima ob iskanju označene zadetke (<em>) */
  const content = s => esc(s).replace(/&lt;(\/?)em&gt;/g, '<$1em>');
  const speech = sp => { const m = sp.person || {}, link = m.slug ? url.member(m.slug) : '#';
    return `<li class="person-speech"><div class="person-container"><a href="${link}" class="portrait" tabindex="-1"><img src="${esc(portrait(m))}" style="border:${esc(border(m))};" alt="" loading="lazy" decoding="async"></a>` +
      `<div class="name"><a href="${link}" class="funblue-light-hover">${esc(personName(m))}</a></div></div><div class="speech"><a href="${speechLink(sp)}" class="funblue-light-hover">${content(sp.content)}</a></div></li>`; };
  const draw = () => {
    if (!st.busy && !st.items.length) { list.innerHTML = empty('Brez zadetkov.'); return; }
    list.innerHTML = [...groupBy(st.items, sp => `${(sp.start_time || sp.session?.start_time || '').split('T')[0]}__${sp.session?.id}`).values()].map(day =>
      `<div><div class="date">${fmtDay(day[0].start_time)}, ${esc(sessionInfo(day[0].session))}</div><ul class="speeches__list">${day.map(speech).join('')}</ul></div>`).join('');
  };
  const busy = on => { st.busy = on; loader.hidden = !on; };
  const search = () => {
    const req = ++st.req; st.items = []; st.count = 0; st.page = 1; busy(true); draw(); list.scrollTop = 0; shadow.classList.remove('scroll-shadow-top--enabled');
    get(path()).then(r => { if (req !== st.req) return; st.items = r?.results || []; st.count = r?.count ?? 0; }, () => {})
      .then(() => { if (req === st.req) { busy(false); draw(); } });
  };
  const more = () => {
    if (st.busy || st.items.length >= st.count) return;
    const req = st.req, page = ++st.page, top = list.scrollTop; busy(true);
    get(path()).then(r => { if (req === st.req && r?.page === page) st.items.push(...(r.results || [])); }, () => { st.page--; })
      .then(() => { if (req === st.req) { busy(false); draw(); list.scrollTop = top; } });
  };
  if (!searchPath) {
    PM.dropdown(front.querySelector('.search-dropdown'), {items: months, placeholder: 'Celoten mandat', label: 'Časovno obdobje', onChange: search, alphabetise: false});
    let timer;
    front.querySelector('.search-field').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { st.text = e.target.value; search(); }, 750); });
  }
  scroller(list, more);
  draw();
}

/* ---------- Besede, ki jo/ga/jih zaznamujejo (person/tfidf, group/tfidf, BarChart.vue) ---------- */
function renderTfidf(front, d) {
  const top = (d.results || []).slice().sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, 10);
  if (!top.length) { front.innerHTML = empty('Brez zadetkov.'); return; }
  const rows = top.map(t => ({label: t.token, value: Math.round(t.value * 5000)})), max = Math.max(...rows.map(r => r.value));
  front.innerHTML = `<div class="word-list"><div class="column-label">${rows.map(r => `<div class="column chart-label"><div class="label-container"><a href="${url.search(r.label)}" class="funblue-light-hover">${esc(r.label)}</a></div></div>`).join('')}</div>` +
    `<div class="column-bar">${rows.map(r => `<div class="column chart"><div class="progress hugebar"><div style="width:${max > 0 ? r.value / max * 100 : 0}%;" class="progress-bar funblue"></div></div></div>`).join('')}</div></div>`;
}

PM.profil = {init: o => Object.assign(ctx, o), form, portrait, border, fmtDay, sessionInfo, safeUrl, groupBy, partyLink, shortenEmail, scroller, LOADER,
  eventList, renderAttendanceChart, scoreCard, renderVotes, peopleCard, renderSpeeches, renderTfidf};
})();
