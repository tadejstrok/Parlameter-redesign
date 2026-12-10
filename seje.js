/* Seznam sej: seje.html
   Kopija parlameter.si/seje – kartica misc/sessions z izbiro vrste telesa, izbirnikom delovnih teles,
   razvrščanjem po datumu in stranmi (parlacards: cards/misc/sessions/card.vue, _components/SortableTable.vue,
   BlueButtonList.vue, SearchDropdown.vue, Pagination.vue). */
(() => {
const {$, esc, get, url, fmtDate, empty} = PM;
let mandate = 4;
const PER_PAGE = 10;
const CLASS = {root: 'Državni zbor', house: 'Državni zbor', committee: 'Odbori', other: 'Drugo', commission: 'Komisije',
  investigative_commission: 'Preiskovalne komisije', council: 'Kolegij predsednika Državnega zbora'};
const ICON = {regular: 'seja-redna', irregular: 'seja-izredna', correspondent: 'seja-na-daljavo'};
const INFO = `<h1>Seznam vseh sej tega sklica DZ.</h1>
<p>Na vrhu kartice lahko s klikom na želeni filter izbereš prikaz sej DZ ter njegovih odborov, komisij in drugih teles. Rezultate lahko razvrščaš po imenu ali datumu.</p>
<p>Podatke pridobivamo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>`;

const st = {tabs: [], tab: null, bodies: [], sort: 'start_time', order: 'desc', page: 1, count: 0, req: 0};
let front, box, gen;

const path = () => {
  const orgs = st.bodies.filter(b => b.selected).map(b => b.id.split('-')[0]);
  return `/misc/sessions/?id=${mandate}&sessions:per_page=${PER_PAGE}&sessions:page=${st.page}&classification=${encodeURIComponent(st.tab)}` +
    (orgs.length ? `&organizations=${orgs.join(',')}` : '') + `&order_by=${st.order === 'desc' ? '-' : ''}${st.sort}`;
};
const firstTab = () => st.tab === st.tabs[0]?.id;
const sessionName = s => s.joint_data?.length ? 'Skupna seja: ' + s.joint_data.map(j => j.name).join(', ') : s.name;

/* ---------- tabela (SortableTable) in strani (Pagination) ---------- */
function pagesDisplay(page, pages) {
  const all = Array.from({length: pages}, (_, i) => i + 1);
  if (pages <= 7) return all;
  if (page <= 4) return [...all.slice(0, 5), -1, ...all.slice(-1)];
  if (pages - page < 4) return [...all.slice(0, 1), -1, ...all.slice(-5)];
  return [1, -1, page - 1, page, page + 1, -2, pages];
}
function renderList(sessions) {
  const org = !firstTab();
  const head = `<li class="headers"><div class="column name no-sort${st.order === 'desc' ? ' reverse' : ''}"><span>Ime</span></div>` +
    `<div class="column date${st.sort === 'start_time' ? ' sort' : ''}${st.order === 'desc' ? ' reverse' : ''}" data-sort="start_time" role="button" tabindex="0" aria-label="Razvrsti po datumu, zdaj ${st.order === 'desc' ? 'padajoče' : 'naraščajoče'}"><span>Datum</span></div>` +
    (org ? `<div class="column organization optional${st.sort === 'workingBody' ? ' sort' : ''}${st.order === 'desc' ? ' reverse' : ''}" data-sort="workingBody" role="button" tabindex="0"><span>Organizacija</span></div>` : '') + '</li>';
  const rows = sessions.map(s => `<li class="item">
    <div class="column image"><a href="${url.session(s)}" tabindex="-1"><img src="assets/icons/${ICON[s.classification] || 'seja-neznana'}.svg" alt=""></a></div>
    <div class="column name no-sort"><a href="${url.session(s)}" class="funblue-light-hover">${esc(sessionName(s))}</a></div>
    <div class="column date">${s.start_time ? fmtDate(s.start_time) : ' '}</div>` +
    (org ? `<div class="column organization optional">${esc((s.organizations || []).map(o => o.name).join(', '))}</div>` : '') + '</li>').join('');
  const pages = Math.ceil(st.count / PER_PAGE);
  const nav = st.count > PER_PAGE ? `<nav class="pagination-container" aria-label="Strani"><ul class="pagination">
      <li class="prev${st.page === 1 ? ' disabled' : ''}"><a href="#" aria-label="Prejšnja stran" data-page="${st.page - 1}"><span aria-hidden="true">«</span></a></li>` +
    pagesDisplay(st.page, pages).map(n => `<li class="${n === st.page ? 'active' : ''}">${n < 0 ? '<span class="separator">...</span>' : `<a href="#" data-page="${n}"${n === st.page ? ' aria-current="page"' : ''}>${n}</a>`}</li>`).join('') +
    `<li class="next${st.page >= pages ? ' disabled' : ''}"><a href="#" aria-label="Naslednja stran" data-page="${st.page + 1}"><span aria-hidden="true">»</span></a></li></ul></nav>` : '';
  front.innerHTML = (sessions.length ? `<ul class="session-list">${head}${rows}</ul>` : `<div class="empty-container">${empty('Brez zadetkov.')}</div>`) + nav;
}
function load(scroll) {
  const req = ++st.req;
  front.innerHTML = '<div class="nalagalnik" style="position:relative"><div class="loading">Nalagam …</div></div>';
  get(path()).then(d => {
    if (req !== st.req) return;
    st.count = d['sessions:count'] ?? 0; st.page = d['sessions:page'] ?? st.page;
    renderList(d.results?.sessions || []);
    if (scroll) box.scrollIntoView();
  }, () => { if (req === st.req) PM.failIn(front, () => load()); });
}
const search = () => { st.page = 1; st.count = 0; load(); };

/* ---------- izbira vrste telesa (BlueButtonList) in delovnih teles (SearchDropdown) ---------- */
function renderGenerator() {
  if (st.tabs.length < 2) { gen.innerHTML = ''; return; }
  gen.innerHTML = `<div class="row filters-row"><div class="col-md-7"><div>
      <ul class="blue-button-list">${st.tabs.map(t => `<li class="blue-button-list-item${t.id === st.tab ? ' is-selected' : ''}" data-tab="${esc(t.id)}" role="button" tabindex="0" aria-pressed="${t.id === st.tab}">${esc(t.title)}</li>`).join('')}</ul>
      <div class="blue-button-list-mobile"><div class="select"><select aria-label="Vrsta telesa">${st.tabs.map(t => `<option value="${esc(t.id)}"${t.id === st.tab ? ' selected' : ''}>${esc(t.title)}</option>`).join('')}</select></div></div>
    </div></div>${st.bodies.length > 1 ? '<div class="col-md-5 filters"><div class="search-dropdown dropdown-filter"></div></div>' : ''}</div>`;
  const dd = gen.querySelector('.search-dropdown');
  if (dd) dropdown(dd);
}
function selectTab(id) {
  if (id === st.tab) return;
  st.tab = id;
  const tab = st.tabs.find(t => t.id === id);
  st.bodies = tab.orgs.map(o => ({id: o.slug, label: o.name, selected: false}));
  st.sort = 'start_time'; st.order = 'desc';
  renderGenerator(); search();
}
function dropdown(el) {
  const d = {filter: '', active: false, focused: -1};
  el.innerHTML = `<div class="search-dropdown-clear" role="button" tabindex="0" aria-label="Počisti izbiro" hidden>×</div>
    <input class="search-dropdown-input" type="text" role="combobox" aria-expanded="false" aria-controls="wb-list" aria-label="Delovna telesa" autocomplete="off">
    <span class="search-icon-wrapper"></span><ul class="search-dropdown-options" id="wb-list" role="listbox" aria-multiselectable="true"></ul>`;
  const input = el.querySelector('input'), list = el.querySelector('ul'), clear = el.querySelector('.search-dropdown-clear');
  const items = () => st.bodies.filter(b => b.selected || b.label.toLowerCase().includes(d.filter.toLowerCase()))
    .sort((a, b) => a.selected === b.selected ? a.label.localeCompare(b.label, 'sl') : a.selected ? -1 : 1);
  const mark = label => { const i = d.filter ? label.toLowerCase().indexOf(d.filter.toLowerCase()) : -1;
    return i < 0 ? esc(label) : `${esc(label.slice(0, i))}<b>${esc(label.slice(i, i + d.filter.length))}</b>${esc(label.slice(i + d.filter.length))}`; };
  const draw = () => {
    const shown = items(), n = st.bodies.filter(b => b.selected).length;
    input.placeholder = n ? `Izbranih: ${n}` : 'Izberi delovno telo';
    clear.hidden = !n;
    list.className = `search-dropdown-options${d.active ? ' visible' : ''}${shown.length ? '' : ' empty'}`;
    input.setAttribute('aria-expanded', d.active);
    list.innerHTML = shown.map((b, i) => `<li class="${b.selected ? 'selected ' : ''}${i === d.focused ? 'focused' : ''}" data-id="${esc(b.id)}" role="option" aria-selected="${b.selected}">
      <div class="search-dropdown-label"><span class="label-text"><span class="clamp-lines">${mark(b.label)}</span></span></div></li>`).join('');
  };
  const toggle = id => { const b = st.bodies.find(x => x.id === id); if (!b) return; b.selected = !b.selected; draw(); search(); };
  const open = on => { d.active = on; if (!on) d.focused = -1; draw(); };
  const focus = (i, kb) => { d.focused = Math.max(Math.min(items().length - 1, i), -1); draw(); if (kb) list.querySelector('.focused')?.scrollIntoView({block: 'nearest'}); };
  input.addEventListener('input', () => { d.filter = input.value; d.focused = -1; list.scrollTop = 0; draw(); });
  input.addEventListener('focus', () => open(true));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); focus(d.focused + 1, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focus(d.focused - 1, true); }
    else if (e.key === 'Enter') { e.preventDefault(); const it = items()[d.focused]; if (it) toggle(it.id); }
    else if (e.key === 'Escape') { open(false); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('li[data-id]'); if (li) toggle(li.dataset.id); });
  list.addEventListener('mouseover', e => { const li = e.target.closest('li[data-id]'); if (!li) return; list.querySelector('.focused')?.classList.remove('focused'); li.classList.add('focused'); d.focused = [...list.children].indexOf(li); });
  list.addEventListener('mouseleave', () => { list.querySelector('.focused')?.classList.remove('focused'); d.focused = -1; });
  const clearAll = () => { st.bodies.forEach(b => { b.selected = false; }); draw(); search(); };
  clear.addEventListener('click', clearAll);
  clear.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clearAll(); input.focus(); } });
  let downOutside = false;
  const onDown = e => { downOutside = !el.contains(e.target); };
  const onClick = e => { if (!el.isConnected) { document.removeEventListener('mousedown', onDown); document.removeEventListener('click', onClick); return; } if (downOutside && !el.contains(e.target)) open(false); };
  document.addEventListener('mousedown', onDown); document.addEventListener('click', onClick);
  draw();
}

/* ---------- nalaganje ---------- */
async function main() {
  mandate = await PM.mandate();
  front = PM.card('c-sessions', {name: 'misc/sessions', id: mandate, title: 'Seznam sej', full: false, buttons: ['export', 'share', 'embed', 'info'], info: INFO, mandate});
  box = front.closest('.card-container');
  box.insertAdjacentHTML('beforebegin', '<div class="session-list-generator"></div>');
  gen = box.previousElementSibling;
  let first;
  try { first = await get(`/misc/sessions/?id=${mandate}`); }
  catch { PM.failIn(front, () => location.reload()); return; }
  /* vrste teles: najprej house, na koncu other; samo telesa s sejami */
  const rank = c => c === 'house' ? 0 : c === 'other' ? 2 : 1;
  const groups = new Map();
  (first.results?.organizations || []).filter(o => o.classification != null).map((o, i) => [o, i])
    .sort(([a, i], [b, j]) => rank(a.classification) - rank(b.classification) || i - j)
    .forEach(([o]) => { if (o.session_count > 0) { if (!groups.has(o.classification)) groups.set(o.classification, []); groups.get(o.classification).push(o); } });
  st.tabs = [...groups].map(([id, orgs]) => ({id, title: CLASS[id] || id, orgs}));
  st.tab = st.tabs[0]?.id ?? null;
  renderGenerator();
  st.count = first['sessions:count'] ?? 0; st.page = first['sessions:page'] ?? 1;
  renderList(first.results?.sessions || []);

  gen.addEventListener('click', e => { const li = e.target.closest('.blue-button-list-item'); if (li) selectTab(li.dataset.tab); });
  gen.addEventListener('keydown', e => { const li = e.target.closest?.('.blue-button-list-item'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectTab(li.dataset.tab); gen.querySelector('.is-selected')?.focus(); } });
  gen.addEventListener('change', e => { if (e.target.matches('.blue-button-list-mobile select')) selectTab(e.target.value); });
  const sortBy = h => { if (st.sort === h.dataset.sort) st.order = st.order === 'asc' ? 'desc' : 'asc'; else { st.sort = h.dataset.sort; st.order = 'asc'; } search(); };
  front.addEventListener('click', e => {
    const h = e.target.closest('.headers .column[data-sort]'); if (h) { sortBy(h); return; }
    const a = e.target.closest('.pagination a'); if (!a) return;
    e.preventDefault();
    const n = +a.dataset.page, pages = Math.ceil(st.count / PER_PAGE);
    if (n < 1 || n > pages || n === st.page) return;
    st.page = n; load(true);
  });
  front.addEventListener('keydown', e => { const h = e.target.closest?.('.headers .column[data-sort]'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sortBy(h); } });
}
main();
})();
