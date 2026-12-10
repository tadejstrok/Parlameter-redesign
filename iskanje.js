/* Iskanje: iskanje.html?q=<niz>[&mps=<poslanci>&pgs=<skupine>]
   Kopija parlameter.si/seje/isci (parlasite: views/seje/isci/index.ejs, _partials/search-popup.ejs;
   parlacards: cards/misc/search in cards/search/*). Brez niza je na strani samo iskalnik. */
(() => {
const {$, esc, get, url, empty} = PM;
const {scroller, LOADER, groupBy, fmtDay, sessionInfo, peopleCard, renderSpeeches} = PM.profil;
const {timeChart, timeBarChart, pieChart} = PM.grafi;
const CARDS = {"search/speeches": {"title": "Nastopi, v katerih je bil iskalni niz izrečen", "info": "<h1>Seznam vseh govorov, v katerih je bil izrečen iskalni niz.</h1>\n<p>Po transkriptih vseh sej poiščemo govore, v katerih se pojavi lema iskalnega niza, torej osnovna oblika vpisane besede ali besedne zveze.</p>\n<p>Govore razvrstimo po sejah, te pa od najnovejše proti najstarejši. Pri vsakem govoru izpišemo poslanko ali poslanca in odlomek, v katerem se pojavi iskalni niz.</p>\n<p>Transkripte pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"}, "search/legislation": {"title": "Zakoni, ki vsebujejo iskalni niz", "info": "<h1>Seznam zakonov in aktov, ki ustrezajo iskalnemu nizu.</h1>\n<p>V analizo vključimo vse zakone in akte, o katerih se je glasovalo v tem sklicu. Iskalni niz primerjamo z naslovom akta in z njegovim predlagateljem, zato med zadetki najdeš tudi akte, ki jih je vložila iskana oseba ali poslanska skupina.</p>\n<p>Pri vsakem zadetku izpišemo naslov, številko EPA (evidenca parlamentarnega akta) in status.</p>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"}, "search/votes": {"title": "Glasovanja, ki vsebujejo iskalni niz", "info": "<h1>Pregled glasovanj, ki vsebujejo iskalni niz.</h1>\n<p>Poiščemo glasovanja, v naslovu katerih se pojavi lema iskalnega niza, torej osnovna oblika vpisane besede. Glasovanja razvrstimo po sejah in pri vsakem izpišemo uradni izid ter število glasov ZA, PROTI, VZDRŽANI in ODSOTNI.</p>\n<p>Nabor glasovanj pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"}, "search/usage-through-time-in-speeches": {"title": "Raba skozi čas", "info": "<h1>Pregled pogostosti pojavljanja iskalnega niza v govorih glede na čas.</h1>\n<p>Preštejemo pojavitve iskanega niza skozi mandat in jih seštejemo po mesecih. Rezultate potem prikažemo bodisi v celem mandatu bodisi v zadnjem letu.</p>\n"}, "search/most-used-by-people": {"title": "Največkrat so iskalni niz uporabili", "info": "<h1>Seznam petih poslank in poslancev, ki so iskalni niz uporabili največkrat.</h1>\n<p>Preštejemo, kolikokrat je posamezna oseba izrekla iskalni niz, in na seznam uvrstimo pet oseb, ki so ga izrekle največkrat.</p>\n<p>Pri vsaki izpišemo tudi poslansko skupino in število pojavitev iskalnega niza.</p>\n"}, "search/usage-by-group": {"title": "Raba po poslanskih skupinah", "info": "<h1>Pregled pogostosti pojavljanja iskalnega niza v govorih glede na poslansko skupino.</h1>\n<p>Preverimo, v koliko govorih članic in članov posamezne poslanske skupine se pojavi lema iskalnega niza, nato deleže prikažemo v krožnem grafikonu.</p>\n"}};
const params = new URLSearchParams(location.search);
const slugs = s => (s || '').split(',').map(x => x.trim()).filter(x => /^[\w-]+$/.test(x)).join(',');
const q = (params.get('q') || '').trim(), mps = slugs(params.get('mps')), pgs = slugs(params.get('pgs'));
let mandate = 4;

/* stanje zakona (parlacards: _helpers/legislationStatus.js) */
const LAW_STATUS = {enacted: 'Sprejet', adopted: 'Sprejet', rejected: 'Zavrnjen', retracted: 'Umaknjen', submitted: 'Oddan', received: 'Prejet', in_procedure: 'V obravnavi', suspended: 'Suspended'};

function add(cols, name, opts, path, render) {
  const slot = document.createElement('div');
  slot.className = `col-md-${cols}`;
  $('cards').appendChild(slot);
  const c = CARDS[`search/${name}`];
  return PM.run(slot, {name: `search/${name}`, id: mandate, title: c.title, info: c.info, mandate, state: {text: q, people: mps, groups: pgs}, ...opts}, () => get(path(1)), render);
}

/* ---------- seznam, ki se ob drsenju dopolnjuje (search/legislation, search/votes) ---------- */
function paged(wrapCls, listCls, path, html) {
  return (front, d) => {
    const st = {items: d.results || [], count: d.count ?? 0, page: 1, busy: false};
    front.innerHTML = `<div class="${wrapCls}"><div class="scroll-shadow-top"><div class="${listCls}"></div>${LOADER}</div></div>`;
    const list = front.querySelector('.scroll-shadow-top > div'), loader = front.querySelector('.nalagalnik__wrapper');
    const draw = () => { list.innerHTML = st.items.length ? html(st.items) : empty('Brez zadetkov.'); PM.fillTrails(list); };
    const more = () => {
      if (st.busy || st.items.length >= st.count) return;
      const page = ++st.page, top = list.scrollTop; st.busy = true; loader.hidden = false;
      get(path(page)).then(r => { if (r?.page === page) st.items.push(...(r.results || [])); }, () => { st.page--; })
        .then(() => { st.busy = false; loader.hidden = true; draw(); list.scrollTop = top; });
    };
    scroller(list, more);
    draw();
  };
}
/* vrstica zakona (LegislationListItem.vue) */
const lawItem = law => { const status = law.status || 'in_procedure';
  return `<div class="item"><div class="column name-col"><div><a href="${url.law(law.id)}" class="funblue-light-hover">${esc(law.text)}</a></div></div>` +
    `<div class="column epa-col">${esc(law.epa ?? '')}</div>` +
    `<div class="column result-col trail-col">${PM.trail(law, `<div><div class="outcome"><i class="parlaicon ${LAW_STATUS[status] ? 'vote-result--' + esc(status) : ''}"></i><div class="text">${esc(LAW_STATUS[status] || status)}</div></div></div>`)}</div></div>`; };
/* glasovanja po dnevih in sejah (cards/search/votes) */
const voteDays = votes => [...groupBy(votes, v => `${(v.timestamp || v.session?.start_time || '').split('T')[0]}__${v.session?.id}`).values()].map(day =>
  `<div class="date">${fmtDay(day[0].timestamp)}, ${esc(sessionInfo(day[0].session))}</div>${day.map(v => PM.voteItem(v)).join('')}`).join('');

/* ---------- Raba skozi čas (search/usage-through-time-in-speeches, Tabs.vue) ---------- */
function renderUsage(front, d) {
  const data = (d.results || []).map(o => ({date: new Date(o.timestamp), value: o.value}));
  front.innerHTML = `<div class="p-tabs"><ul class="p-tabs-headers" role="tablist">
      <li class="p-tabs-header dark active" role="tab" tabindex="0" aria-selected="true"><span>Celoten mandat</span></li><li class="p-tabs-header dark" role="tab" tabindex="0" aria-selected="false"><span>Zadnje leto</span></li></ul>
    <div class="p-tabs-content"><div class="tab-content"><div class="time-chart"></div></div><div class="tab-content" style="display: none;"><div class="time-bar-chart"></div></div></div></div>`;
  timeChart(front.querySelector('.time-chart'), data);
  timeBarChart(front.querySelector('.time-bar-chart'), data.slice(-12));
  const headers = [...front.querySelectorAll('.p-tabs-header')], panes = [...front.querySelectorAll('.tab-content')];
  const select = n => { headers.forEach((h, j) => { h.classList.toggle('active', j === n); h.setAttribute('aria-selected', j === n); }); panes.forEach((p, j) => { p.style.display = j === n ? '' : 'none'; }); };
  headers.forEach((h, n) => { h.addEventListener('click', () => select(n)); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(n); } }); });
}

/* ---------- Raba po poslanskih skupinah (search/usage-by-group, PieChart.vue) ---------- */
function renderGroups(front, d) {
  const data = d.results || [];
  if (!data.length) { front.innerHTML = empty('Brez zadetkov.'); return; }
  front.innerHTML = '<div class="pie-chart"></div>';
  const chart = front.firstElementChild, draw = () => pieChart(chart, data);
  draw();
  /* oznake se merijo s pisavo strani: ko se ta naloži, graf narišemo znova */
  if (document.fonts?.status !== 'loaded') document.fonts?.ready.then(() => { if (chart.isConnected) draw(); });
}

/* ---------- okno »Kako iskati?« (Bootstrap modal na izvirniku) ---------- */
function modal() {
  const m = $('modal-search-how'), btn = document.querySelector('.searchinfo');
  let backdrop = null;
  const close = () => {
    if (!backdrop) return;
    m.classList.remove('in'); backdrop.classList.remove('in'); document.removeEventListener('keydown', onKey);
    const b = backdrop; backdrop = null;
    setTimeout(() => { m.style.display = 'none'; b.remove(); document.body.classList.remove('modal-open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }, 300);
  };
  const onKey = e => {
    if (e.key === 'Escape') close();
    /* tabulator ostane v oknu: edini gumb je zapiranje */
    else if (e.key === 'Tab') { e.preventDefault(); m.querySelector('.close').focus(); }
  };
  const open = () => {
    if (backdrop) return;
    backdrop = document.createElement('div'); backdrop.className = 'modal-backdrop fade'; document.body.append(backdrop);
    document.body.classList.add('modal-open'); m.style.display = 'block'; btn.setAttribute('aria-expanded', 'true');
    void m.offsetWidth; m.classList.add('in'); backdrop.classList.add('in');
    document.addEventListener('keydown', onKey); m.querySelector('.close').focus();
  };
  btn.addEventListener('click', open);
  m.addEventListener('click', e => { if (e.target.closest('.close') || !e.target.closest('.modal-content')) close(); });
}

async function main() {
  mandate = await PM.mandate();
  PM.globalSearch('search', {text: q, mandate});
  modal();
  if (!q) return;
  $('session-search-results').hidden = false;
  const path = (name, filters) => page => `/search/${name}/?id=${mandate}&text=${encodeURIComponent(q)}` +
    (filters && mps ? `&people=${mps}` : '') + (filters && pgs ? `&groups=${pgs}` : '') + (page > 1 ? `&page=${page}` : '');
  const speeches = path('speeches', true), laws = path('legislation'), votes = path('votes');
  add(12, 'speeches', {cls: 'person-speeches'}, speeches, (front, d) => renderSpeeches(front, d, {searchPath: speeches}));
  add(12, 'legislation', {cls: 'search-legislation'}, laws, paged('legislation-list', 'legislation-list-shadow', laws, items => items.map(lawItem).join('')));
  add(12, 'votes', {cls: 'search-votes'}, votes, paged('votes-list', 'votes-list-shadow date-list', votes, voteDays));
  add(12, 'usage-through-time-in-speeches', {cls: 'search-usage'}, path('usage-through-time-in-speeches', true), renderUsage);
  add(6, 'most-used-by-people', {cls: 'votes-in-common'}, path('most-used-by-people', true), peopleCard(true, {precision: 0, percent: false}));
  add(6, 'usage-by-group', {cls: 'search-usage-by-group'}, path('usage-by-group', true), renderGroups);
}
main();
})();
