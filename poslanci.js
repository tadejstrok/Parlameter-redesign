/* Seznam poslancev: poslanci.html
   Kopija parlameter.si/poslanci – kartica misc/members z izbiro analize, iskanjem, filtri po poslanski skupini,
   okraju in spolu, razvrščanjem in stranmi (parlacards: cards/misc/members/card.vue, _components/SortableTable.vue,
   BlueButtonList.vue, SearchDropdown.vue, StripedButton.vue, Pagination.vue). */
(() => {
const {$, esc, get, url, empty, number, personName} = PM;
const PER_PAGE = 10;
const ANALYSES = [
  {id: 'demographics', label: 'Demografija', suffix: ''},
  {id: 'presence_votes', label: 'Prisotnost na glasovanjih', suffix: ' po prisotnosti na glasovanjih', percent: true},
  {id: 'number_of_questions', label: 'Št. poslanskih vprašanj in pobud', suffix: ' po št. poslanskih vprašanj in pobud'},
  {id: 'speeches_per_session', label: 'Št. govorov na sejo', suffix: ' po št. govorov na sejo'},
  {id: 'spoken_words', label: 'Št. izgovorjenih besed', suffix: ' po št. izgovorjenih besed'},
  {id: 'agreement_with_group', label: 'Ujemanje s poslansko skupino', suffix: ' po ujemanju s poslansko skupino', percent: true}
];
const TITLE = 'Seznam poslancev';
const INFO = `<h1>Seznam vseh trenutno aktivnih poslank in poslancev, ki ustrezajo tvojemu vnosu.</h1>
<p>Na vrhu kartice lahko s klikom na želeni filter izbiraš med različnimi analizami (demografija, prisotnost na glasovanjih, aktivnost, ujemanje s poslansko skupino). Z iskalnikom lahko iščeš posamezno poslanko ali poslanca, seznam pa lahko filtriraš tudi po poslanski skupini, volilnem okraju in spolu.</p>
<p>Rezultate lahko razvrščaš s klikom na glave stolpcev.</p>
<p>Stolpec "Analiza" prikazuje skupni rezultat izbrane analize za celoten izbrani mandat (npr. odstotek prisotnosti posamezne poslanke ali poslanca na vseh glasovanjih v izbranem mandatu).</p>`;

const st = {analysis: 'demographics', text: '', groups: [], districts: [], gender: null, sort: 'name', order: 'asc', page: 1, count: 0, max: {}, req: 0};
let front, box, gen;

const selected = list => list.filter(x => x.selected).map(x => x.id);
const path = () => {
  const groups = selected(st.groups), districts = selected(st.districts);
  return `/misc/members/?id=${PM.HOUSE}&members:per_page=${PER_PAGE}&members:page=${st.page}&text=${encodeURIComponent(st.text)}` +
    (st.gender ? `&preferred_pronoun=${st.gender}` : '') + (groups.length ? `&groups=${groups.join(',')}` : '') +
    (districts.length ? `&districts=${districts.join(',')}` : '') + `&current_analysis=${st.analysis}` +
    `&order_by=${st.order === 'desc' ? '-' : ''}${st.sort === 'analysis' ? st.analysis : st.sort}`;
};
/* starost kot na izvirniku: razlika koledarskih let */
const age = date => date ? new Date().getFullYear() - new Date(date).getFullYear() : '';

/* ---------- tabela (SortableTable) ---------- */
function columns() {
  if (st.analysis === 'demographics') return [
    {id: 'image', label: 'image', cls: 'portrait'}, {id: 'name', label: 'Ime', cls: 'wider name'}, {id: 'birth_date', label: 'Starost', cls: ''},
    {id: 'education', label: 'Izobrazba', cls: 'optional'}, {id: 'mandates', label: 'Število mandatov', cls: 'optional'},
    {id: 'group', label: 'Poslanska skupina', cls: 'optional'}, {id: 'district', label: 'Okraj', cls: 'optional no-sort'}];
  return [{id: 'image', label: 'image', cls: 'portrait'}, {id: 'name', label: 'Ime', cls: 'name'}, {id: 'analysis', label: 'Analiza', cls: 'wider barchartcontainer'}];
}
function renderList(members) {
  const cols = columns(), analysis = ANALYSES.find(a => a.id === st.analysis);
  const col = (c, extra = '') => `column${c.cls ? ' ' + c.cls : ''}${extra}`;
  const head = '<li class="headers">' + cols.map(c => {
    const sortable = c.id !== 'image' && !c.cls.includes('no-sort');
    return `<div class="${col(c, (st.sort === c.id ? ' sort' : '') + (st.order === 'desc' ? ' reverse' : ''))}"${sortable ? ` data-sort="${c.id}" role="button" tabindex="0"` : ''}><span>${c.label}</span></div>`;
  }).join('') + '</li>';
  const rows = members.map(m => {
    const link = url.member(m.slug), r = m.results || {};
    const cells = [`<a href="${link}" tabindex="-1"><img src="${esc(m.image || 'assets/icons/null.png')}"${m.group ? ` style="border:2px solid ${esc(m.group.color || '#333')};"` : ''} alt="" loading="lazy"></a>`,
      `<a href="${link}" class="funblue-light-hover">${esc(personName(m))}</a>`];
    if (st.analysis === 'demographics') {
      cells.push(age(r.birth_date), esc(r.education ?? ''), esc(r.mandates ?? ''),
        m.group?.slug ? `<a href="${url.party(m.group.slug)}" class="funblue-light-hover">${esc(m.group.acronym || m.group.name || 'N/A')}</a>` : (m.preferred_pronoun === 'he' ? 'nepovezan' : 'nepovezana'),
        esc((r.districts || []).map(d => d.name).join(', ')));
    } else {
      const score = r[st.analysis] || 0, max = st.max[st.analysis] || 0;
      cells.push(`<div class="value">${number(score, {percent: !!analysis.percent})}</div><div class="barcontainer"><div style="width:${max > 0 ? score / max * 100 : 0}%;" class="bar"></div></div>`);
    }
    const red = st.analysis !== 'demographics' && (r[st.analysis] || 0) <= 0;
    return '<li class="item">' + cells.map((html, i) => `<div class="${col(cols[i], i === 2 && red ? ' red' : '')}">${html}</div>`).join('') + '</li>';
  }).join('');
  front.innerHTML = (members.length ? `<ul class="person-list">${head}${rows}</ul>` : `<div class="empty-container person-list">${empty('Brez zadetkov.')}</div>`) + PM.pagination(st.page, st.count, PER_PAGE);
}
function load(scroll) {
  const req = ++st.req;
  front.innerHTML = '<div class="nalagalnik" style="position:relative"><div class="loading">Nalagam …</div></div>';
  get(path()).then(d => {
    if (req !== st.req) return;
    st.count = d['members:count'] ?? 0; st.page = d['members:page'] ?? st.page; st.max = d.results?.maximum_scores || {};
    renderList(d.results?.members || []);
    if (scroll) box.scrollIntoView();
  }, () => { if (req === st.req) PM.failIn(front, () => load()); });
}
const search = () => { st.page = 1; st.count = 0; load(); };

/* ---------- izbira analize in filtri (generator nad kartico) ---------- */
function renderGenerator() {
  gen.innerHTML = `<div class="row buttons-row"><div class="col-md-12"><div>
      <ul class="blue-button-list">${ANALYSES.map(a => `<li class="blue-button-list-item${a.id === st.analysis ? ' is-selected' : ''}" data-analysis="${a.id}" role="button" tabindex="0" aria-pressed="${a.id === st.analysis}">${a.label}</li>`).join('')}</ul>
      <div class="blue-button-list-mobile"><div class="select"><select aria-label="Analiza">${ANALYSES.map(a => `<option value="${a.id}"${a.id === st.analysis ? ' selected' : ''}>${a.label}</option>`).join('')}</select></div></div>
    </div></div></div>
    <div class="row"><div class="col-md-12 filters">
      <div class="filter text-filter"><input placeholder="" class="search-field search-field--has-icon" type="text" aria-label="Išči po imenu"></div>
      <div class="filter parties"><div class="search-dropdown"></div></div>
      <div class="filter districts"><div class="search-dropdown"></div></div>
      <div class="genders filter">
        <div role="button" tabindex="0" class="striped-button for gender gender-m" data-gender="he" aria-pressed="false" aria-label="Poslanci"><div class="stripe"></div></div>
        <div role="button" tabindex="0" class="striped-button for gender gender-f" data-gender="she" aria-pressed="false" aria-label="Poslanke"><div class="stripe"></div></div>
      </div></div></div>`;
  PM.dropdown(gen.querySelector('.parties .search-dropdown'), {items: st.groups, placeholder: 'Izberi poslansko skupino', label: 'Poslanske skupine', onChange: search});
  PM.dropdown(gen.querySelector('.districts .search-dropdown'), {items: st.districts, placeholder: 'Izberi okraj', label: 'Okraji', onChange: search});
}
function selectAnalysis(id) {
  if (id === st.analysis || !ANALYSES.some(a => a.id === id)) return;
  st.analysis = id;
  if (id === 'demographics') { st.sort = 'name'; st.order = 'asc'; } else { st.sort = 'analysis'; st.order = 'desc'; }
  gen.querySelectorAll('.blue-button-list-item').forEach(li => { const on = li.dataset.analysis === id; li.classList.toggle('is-selected', on); li.setAttribute('aria-pressed', on); });
  gen.querySelector('.blue-button-list-mobile select').value = id;
  box.querySelector('.card-header h1').textContent = TITLE + ANALYSES.find(a => a.id === id).suffix;
  search();
}
function selectGender(id) {
  st.gender = st.gender === id ? null : id;
  gen.querySelectorAll('.gender').forEach(b => { const on = b.dataset.gender === st.gender; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', on); });
  search();
}

/* ---------- nalaganje ---------- */
async function main() {
  const mandate = await PM.mandate();
  front = PM.card('c-members', {name: 'misc/members', id: PM.HOUSE, title: TITLE, full: false, buttons: ['export', 'share', 'embed', 'info'], info: INFO, mandate, cls: 'misc-members'});
  box = front.closest('.card-container');
  box.insertAdjacentHTML('beforebegin', '<div class="party-list-generator"></div>');
  gen = box.previousElementSibling;
  let first;
  try { first = await get(path()); }
  catch { PM.failIn(front, () => location.reload()); return; }
  const opt = g => ({id: (g.slug || '').split('-')[0], label: g.name, selected: false, color: g.color});
  st.groups = (first.results?.groups || []).map(opt);
  st.districts = (first.results?.districts || []).map(opt);
  renderGenerator();
  st.count = first['members:count'] ?? 0; st.page = first['members:page'] ?? 1; st.max = first.results?.maximum_scores || {};
  renderList(first.results?.members || []);

  const key = (e, sel, fn) => { const t = e.target.closest?.(sel); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn(t); } };
  gen.addEventListener('click', e => {
    const li = e.target.closest('.blue-button-list-item'); if (li) { selectAnalysis(li.dataset.analysis); return; }
    const g = e.target.closest('.gender'); if (g) selectGender(g.dataset.gender);
  });
  gen.addEventListener('keydown', e => { key(e, '.blue-button-list-item', t => selectAnalysis(t.dataset.analysis)); key(e, '.gender', t => selectGender(t.dataset.gender)); });
  gen.addEventListener('change', e => { if (e.target.matches('.blue-button-list-mobile select')) selectAnalysis(e.target.value); });
  gen.addEventListener('mouseover', e => { const g = e.target.closest('.gender'); if (g) g.classList.add('is-hovered'); });
  gen.addEventListener('mouseout', e => { const g = e.target.closest('.gender'); if (g && !g.contains(e.relatedTarget)) g.classList.remove('is-hovered'); });
  let timer;
  gen.addEventListener('input', e => { if (e.target.matches('.search-field')) { clearTimeout(timer); timer = setTimeout(() => { st.text = e.target.value; search(); }, 750); } });
  const sortBy = h => { if (st.sort === h.dataset.sort) st.order = st.order === 'desc' ? 'asc' : 'desc'; else { st.sort = h.dataset.sort; st.order = 'asc'; } search(); };
  front.addEventListener('click', e => {
    const h = e.target.closest('.headers .column[data-sort]'); if (h) { sortBy(h); return; }
    const a = e.target.closest('.pagination a'); if (!a) return;
    e.preventDefault();
    if (a.parentElement.classList.contains('disabled') || a.parentElement.classList.contains('active')) return;
    st.page = Number(a.dataset.page); load(true);
  });
  front.addEventListener('keydown', e => key(e, '.headers .column[data-sort]', sortBy));
}
main();
})();
