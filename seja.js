/* Seja: seja.html?id=<id seje>[&zavihek=zakonodaja|glasovanja]
   Kopija parlameter.si/seja/:id/zakonodaja in /glasovanja – glava seje ter kartice session/legislation,
   session/group-attendance in session/votes (parlacards: _components/Legislation.vue,
   cards/session/votes/card.vue, _components/AttendanceByGroups.vue). Brez zavihka se odpre privzeti,
   kot na izvirniku: Zakonodaja, če jo seja ima, sicer Glasovanja. */
(() => {
const {$, esc, get, url, empty, percent, fmtDate} = PM;
const params = new URLSearchParams(location.search), id = params.get('id');

const INFO_ATTENDANCE = `<h1>Pregled prisotnosti poslanskih skupin na glasovanjih izbrane seje.</h1>
<p>Poslanske skupine razvrstimo glede na odstotek, ki je seštevek prisotnosti njihovih poslank in poslancev na glasovanjih izbrane seje.</p>
<p>Nabor glasovanj pridobivamo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>`;
const INFO_VOTES = `<h1>Pregled vseh glasovanj, ki so se zgodila na izbrani seji.</h1>
<p>Za vsa glasovanja na posamezni seji preštejemo vse glasove (ZA, PROTI, VZDRŽANI) ter število poslank in poslancev, ki niso glasovali. Nato izpišemo rezultat glede na najpogostejši glas ali odsotnost.</p>
<p>Z iskalnikom lahko iščeš po naslovu glasovanja, s filtri pa izbereš prikaz samo sprejetih ali samo zavrnjenih glasovanj.</p>
<p>Nabor glasovanj pridobivamo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>
<p>Za pravilnost rezultatov glasovanja skrbimo po najboljših močeh, a je predvsem pri vzdržanih in odsotnih glasovih ne moremo zagotavljati. Prisotnost poslank in poslancev se na sejah DZ ne preverja na vsakem glasovanju, zato se lahko zgodi, da je bila oseba vzdržana, pa je zaradi manjka podatkov v dokumentu z rezultati glasovanja, ki ga uporabljamo kot vir, na Parlametru ta oseba prikazana kot odsotna (rezultat: ni glasoval oz. glasovala).</p>`;

const INFO_LEGISLATION = `<h1>Seznam vseh zakonov in aktov, o katerih se je glasovalo na izbrani seji.</h1>
<p>Z iskalnikom lahko iščeš po naslovu, s klikom na želeni filter pa izbereš prikaz samo zakonov ali samo aktov. Rezultate lahko razvrščaš po imenu, številki EPA (<a href="https://www.dz-rs.si/wps/portal/Home/is/PogostaVprasanja/vprasanje/0baec2b0-8dc3-4943-b897-6f51a6a870c2/!ut/p/z1/vVPJkpswEP0VcuCI1cBgy3PDniqMPd4zMeaSEiBjUSAxsowTf32Ep3JIZbzkkr5o6ffU_bpbKEYRijlpWE4UE5yU-ryNu98Hs5UXTgIb8Kpnw9INZ93XkW2H4KHNBTDuT_xxCwi8AMPy62S-Go8GMMceiq-6MQTOX3xn5cHyxRlM1-DC2oEL_258uGL-g_wbCd7hf0MxiuuUZWgLCaGpk4CFs9S1nvpPrpXgfs_q7jybdAnuQeq06JSrWu3RNjsbmUiPFeXqYEJFM1YwE0R2Zo1em1qSA-EFMbhoGCeyoI3BuCGyXDRCMoNrJzXhoaibe22MbxdxfAFMwvm6P7B9wIHmh_bC92brlR0M7XZOHDkdTnNdDKL2FuM7gaL5izyThtMqToQ8omhBZElavURysRCHUtQFRdGEF-zMWUpCPmSKlO0WbXXKvaspB120aRg9oTcuZKUHdf2PfRj9FnWjKFoUK97fY1_3THBFfygU_cemfV7Th6haWl6K5OMD-zxxsX5E0h2VVHaOUl_vlaoPzyaYcDqdOrkQeUk7qahM-IyyFwet_U8kqqs3bRV2f1rxdlENEzxVXuKVzav_5Rf7k6xH/dz/d5/L2dBISEvZ0FBIS9nQSEh/" target="_blank" rel="noopener">evidenca parlamentarnega akta</a>), datumu ali statusu (sprejet, zavrnjen ali v obravnavi).</p>
<p>Podatke pridobivamo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>`;

/* ---------- Zakonodaja: iskanje, filter, razvrščanje in strani na strežniku ---------- */
const CLASSIFICATION = {law: 'Zakon', act: 'Akt', decree: 'Odlok'};
const STATUS = {enacted: 'Sprejet', adopted: 'Sprejet', rejected: 'Zavrnjen', retracted: 'Umaknjen', submitted: 'Vložen',
  received: 'Prejet', in_procedure: 'V obravnavi', suspended: 'Ustavljen'};
const PER_PAGE = 10;
function renderLegislation(front, box) {
  const st = {text: '', classification: null, classes: null, sort: 'last_consideration', order: 'desc', page: 1, count: 0, req: 0};
  front.innerHTML = `<div class="legislation-list-container"><div class="filters">
      <div class="filter text-filter"><div class="filter-label"><label for="lq">Išči po naslovu</label></div><input id="lq" placeholder="" class="search-field search-field--has-icon" type="text"></div>
      <div class="filter buttons-filter" hidden></div></div><div class="legislation-results"></div></div>`;
  const out = front.querySelector('.legislation-results'), q = front.querySelector('#lq'), filter = front.querySelector('.buttons-filter');
  const path = () => `/session/legislation/?id=${id}&legislation:per_page=${PER_PAGE}&legislation:page=${st.page}&text=${encodeURIComponent(st.text)}` +
    (st.classification ? `&classification=${st.classification}` : '') + `&order_by=${st.order === 'desc' ? '-' : ''}${st.sort}`;
  const COLS = [['text', 'Ime', 'name-col'], ['epa', 'EPA', 'epa-col'], ['last_consideration', 'Zadnja obravnava', 'date-col'], ['status', 'Status', 'status-col']];
  function renderFilter(classes) {
    if (st.classes) return;
    st.classes = classes.slice().sort().reverse();
    if (st.classes.length < 2) return;
    filter.hidden = false;
    filter.innerHTML = st.classes.map(c => `<div role="button" tabindex="0" class="striped-button for" data-class="${esc(c)}" aria-pressed="false"><div class="stripe"></div><div class="small-text is-uppercase">${esc(CLASSIFICATION[c] || c)}</div></div>`).join('');
    const btns = [...filter.children];
    const toggle = b => {
      st.classification = st.classification === b.dataset.class ? null : b.dataset.class;
      btns.forEach(x => { const on = x.dataset.class === st.classification; x.classList.toggle('is-selected', on); x.setAttribute('aria-pressed', on); });
      clearTimeout(timer); st.text = q.value; search();
    };
    btns.forEach(b => {
      b.addEventListener('click', () => toggle(b));
      b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(b); } });
      b.addEventListener('mouseenter', () => b.classList.add('is-hovered')); b.addEventListener('mouseleave', () => b.classList.remove('is-hovered'));
    });
  }
  function renderList(items) {
    const head = '<li class="headers">' + COLS.map(([key, label, cls]) => `<div class="column ${cls}${st.sort === key ? ' sort' : ''}${st.order === 'desc' ? ' reverse' : ''}" data-sort="${key}" role="button" tabindex="0"><span>${label}</span></div>`).join('') + '</li>';
    const rows = items.map(l => {
      const status = l.status || 'in_procedure', date = l.last_consideration ? fmtDate(l.last_consideration) : 'N/A';
      return `<li class="item"><div class="column name-col"><div><a href="${url.law(l.id)}" class="funblue-light-hover">${esc(l.text)}</a></div></div>
        <div class="column epa-col">${esc(l.epa)}</div><div class="column date-col">${date}</div>
        <div class="column status-col"><div><div class="outcome"><i class="parlaicon ${STATUS[status] ? 'vote-result--' + esc(status) : ''}"></i><div class="text">${esc(STATUS[status] || status)}</div></div></div></div></li>`;
    }).join('');
    out.innerHTML = (items.length ? `<ul class="legislation-list">${head}${rows}</ul>` : `<div class="empty-container legislation-list">${empty('Brez zadetkov.')}</div>`) + PM.pagination(st.page, st.count, PER_PAGE);
  }
  function load(scroll) {
    const req = ++st.req;
    out.innerHTML = '<div class="nalagalnik" style="position:relative"><div class="loading">Nalagam …</div></div>';
    get(path()).then(d => {
      if (req !== st.req) return;
      st.count = d['legislation:count'] ?? 0; st.page = d['legislation:page'] ?? st.page;
      renderFilter(d.results?.classifications || []);
      renderList(d.results?.legislation || []);
      if (scroll) box.scrollIntoView();
    }, () => { if (req === st.req) PM.failIn(out, () => load()); });
  }
  const search = () => { st.page = 1; st.count = 0; load(); };
  let timer;
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { st.text = q.value; search(); }, 750); });
  const sortBy = el => {
    const key = el.dataset.sort;
    if (st.sort === key) st.order = st.order === 'asc' ? 'desc' : 'asc'; else { st.sort = key; st.order = 'asc'; }
    search();
  };
  out.addEventListener('click', e => {
    const h = e.target.closest('.headers .column[data-sort]');
    if (h) { sortBy(h); return; }
    const a = e.target.closest('.pagination a');
    if (!a) return;
    e.preventDefault();
    if (a.parentElement.classList.contains('disabled') || a.parentElement.classList.contains('active')) return;
    st.page = Number(a.dataset.page); load(true);
  });
  out.addEventListener('keydown', e => {
    const h = e.target.closest('.headers .column[data-sort]');
    if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sortBy(h); }
  });
  load();
}

/* ---------- Prisotnost poslanskih skupin ---------- */
function renderAttendance(front, results) {
  const label = p => p.group?.acronym || p.group?.name || '';
  const rows = (results || []).slice().sort((a, b) => label(a).localeCompare(label(b), 'sl'));
  front.innerHTML = `<div class="group-attendance">${!rows.length ? empty('Brez podatka', true) : `<div class="party-grid">${rows.map(p => `
    <div class="grid-item chart-label"><div class="party-name">${p.group?.slug ? `<a href="${url.party(p.group.slug)}" class="funblue-light-hover">${esc(label(p) || 'N/A')}</a>` : esc(label(p) || 'N/A')}</div></div>
    <div class="grid-item chart-percent"><div class="number-percent">${percent(p.value)}</div></div>
    <div class="grid-item chart"><div class="progress hugebar"><div style="width:${Math.round(p.value)}%;" class="progress-bar funblue" role="progressbar" aria-valuenow="${Math.round(p.value)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label(p))}"></div></div></div>`).join('')}</div>`}</div>`;
}

/* ---------- Glasovanja: iskanje in filter na strežniku, strani se nalagajo ob drsenju ---------- */
function renderVotes(front) {
  front.innerHTML = `<div class="votes-list"><div class="filters">
      <div class="filter text-filter"><div class="filter-label"><label for="vq">Išči po naslovu</label></div><input id="vq" placeholder="" class="search-field search-field--has-icon" type="text"></div>
      <div class="filter" style="flex:1;"></div>
      <div class="filter buttons-filter">
        <div role="button" tabindex="0" class="striped-button binary-for" data-passed="true" aria-pressed="false"><div class="stripe"></div><div class="small-text is-uppercase">Sprejet</div></div>
        <div role="button" tabindex="0" class="striped-button binary-against" data-passed="false" aria-pressed="false"><div class="stripe"></div><div class="small-text is-uppercase">Zavrnjen</div></div>
      </div></div>
    <div class="scroll-shadow-top"><div class="votes-list-shadow has-filters"></div><div class="nalagalnik__wrapper" hidden><div class="loading">Nalagam …</div></div></div></div>`;
  const list = front.querySelector('.votes-list-shadow'), shadow = front.querySelector('.scroll-shadow-top'), loader = front.querySelector('.nalagalnik__wrapper');
  const q = front.querySelector('#vq'), btns = [...front.querySelectorAll('.striped-button')];
  const st = {text: '', passed: null, page: 1, count: 0, shown: 0, loading: false, req: 0};
  const path = () => `/session/votes/?id=${id}&page=${st.page}&text=${encodeURIComponent(st.text)}` + (st.passed ? `&passed=${st.passed}` : '');
  const busy = on => { st.loading = on; loader.hidden = !on; };
  const failed = retry => { list.innerHTML = '<div class="state">Podatkov ni bilo mogoče naložiti.<button type="button">Poskusi znova</button></div>'; list.querySelector('button').onclick = retry; };
  function search() {
    const req = ++st.req; st.page = 1; st.count = 0; st.shown = 0; list.innerHTML = ''; list.scrollTop = 0; shadow.classList.remove('scroll-shadow-top--enabled'); busy(true);
    get(path()).then(d => {
      if (req !== st.req) return;
      const votes = d.results || []; st.count = d.count || 0; st.shown = votes.length;
      list.innerHTML = votes.length ? votes.map(v => PM.voteItem(v, id)).join('') : empty('Brez zadetkov.');
      busy(false); more();
    }, () => { if (req === st.req) { busy(false); failed(search); } });
  }
  function more() {
    if (st.loading || st.shown >= st.count) return;
    if (Math.ceil(list.scrollTop) < list.scrollHeight - list.clientHeight - 4) return;
    const req = st.req; busy(true); st.page += 1;
    get(path()).then(d => {
      if (req !== st.req) return;
      const votes = d.results || []; st.shown += votes.length; if (!votes.length) st.count = st.shown;
      list.insertAdjacentHTML('beforeend', votes.map(v => PM.voteItem(v, id)).join('')); busy(false);
    }, () => { if (req === st.req) { st.page -= 1; busy(false); } });
  }
  let timer;
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { st.text = q.value; search(); }, 750); });
  const toggle = b => {
    st.passed = st.passed === b.dataset.passed ? null : b.dataset.passed;
    btns.forEach(x => { const on = x.dataset.passed === st.passed; x.classList.toggle('is-selected', on); x.setAttribute('aria-pressed', on); });
    clearTimeout(timer); st.text = q.value; search();
  };
  btns.forEach(b => {
    b.addEventListener('click', () => toggle(b));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(b); } });
    b.addEventListener('mouseenter', () => b.classList.add('is-hovered')); b.addEventListener('mouseleave', () => b.classList.remove('is-hovered'));
  });
  list.addEventListener('scroll', () => { shadow.classList.toggle('scroll-shadow-top--enabled', list.scrollTop > 0); more(); }, {passive: true});
  search();
}

/* ---------- nalaganje ---------- */
function notFound(msg) {
  $('s-name').textContent = msg;
  $('s-menu').innerHTML = `<li><a href="${url.sessions()}" class=" nav-icon nav-icon-votings">Seje</a></li>`;
}
async function main() {
  if (!id || !/^\d+$/.test(id)) { notFound('Seja ni določena.'); return; }
  let s;
  try { s = (await get(`/session/single/?id=${id}`)).results; }
  catch (e) {
    notFound(['400', '404'].includes(String(e.message)) ? 'Te seje ni v bazi Parlametra.' : 'Seje ni bilo mogoče naložiti.');
    return;
  }
  /* zavihek: zahtevani, če ga seja ima, sicer privzeti (vrstni red kot parlasite: routes/seja.js) */
  const has = {zakonodaja: s.has_legislation, glasovanja: s.has_votes};
  const tab = has[params.get('zavihek')] ? params.get('zavihek') : has.zakonodaja ? 'zakonodaja' : has.glasovanja ? 'glasovanja' : null;
  if (!tab) { location.replace(`${PM.SITE}/seja/${id}`); return; }   // npr. seja s samim transkriptom: teh zavihkov pri nas še ni
  document.title = `${s.joint_data?.length ? 'Skupna seja' : s.name} - ${tab === 'zakonodaja' ? 'Zakonodaja' : 'Glasovanja'} – Parlameter`;
  PM.sessionHeader({...s, id}, tab);
  if (tab === 'zakonodaja') {
    const slot = $('c-legislation'); slot.hidden = false;
    renderLegislation(PM.card(slot.id, {name: 'session/legislation', id, title: 'Zakonodaja', full: false, buttons: ['export', 'share', 'embed', 'info'], info: INFO_LEGISLATION}), slot);
    return;
  }
  $('c-attendance').hidden = $('c-votes').hidden = false;
  PM.run('c-attendance', {name: 'session/group-attendance', id, title: 'Prisotnost poslanskih skupin na glasovanjih seje', full: false, info: INFO_ATTENDANCE},
    () => get(`/session/group-attendance/?id=${id}`).then(d => d.results || []), renderAttendance);
  renderVotes(PM.card('c-votes', {name: 'session/votes', id, title: 'Glasovanja', buttons: ['export', 'share', 'embed', 'info'], info: INFO_VOTES}));
}
main();
})();
