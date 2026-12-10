/* Seja: seja.html?id=<id seje>[&zavihek=zakonodaja|dnevni-red|glasovanja|transkript|zapisnik][&page=<stran transkripta ali zapisnika>][#<id govora>]
   Kopija parlameter.si/seja/:id/zakonodaja, /glasovanja in /transkript – glava seje ter kartice session/legislation,
   session/group-attendance, session/votes, session/tfidf in session/speeches (parlacards: _components/Legislation.vue,
   cards/session/votes/card.vue, _components/AttendanceByGroups.vue, cards/session/tfidf/card.vue, _components/BarChart.vue,
   cards/session/speeches/card.vue, _components/Speech.vue). Brez zavihka se odpre privzeti, kot na izvirniku:
   Zakonodaja, sicer Glasovanja, sicer Transkript. Citiranja izbranega besedila (gumb z narekovajem) pri nas ni. */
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
const STATUS = {enacted: 'Sprejet', adopted: 'Sprejet', rejected: 'Zavrnjen', retracted: 'Umaknjen', submitted: 'Oddan',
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
  const COLS = [['text', 'Ime', 'name-col'], ['epa', 'EPA', 'epa-col'], ['last_consideration', 'Zadnja obravnava', 'date-col'], ['status', 'Status', 'status-col trail-col']];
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
        <div class="column status-col trail-col">${PM.trail(l, `<div><div class="outcome"><i class="parlaicon ${STATUS[status] ? 'vote-result--' + esc(status) : ''}"></i><div class="text">${esc(STATUS[status] || status)}</div></div></div>`)}</div></li>`;
    }).join('');
    out.innerHTML = (items.length ? `<ul class="legislation-list">${head}${rows}</ul>` : `<div class="empty-container legislation-list">${empty('Brez zadetkov.')}</div>`) + PM.pagination(st.page, st.count, PER_PAGE);
    PM.fillTrails(out);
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

/* ---------- Transkript: besede, ki so zaznamovale sejo (tf-idf) ---------- */
const INFO_TFIDF = `<h1>Izpis 10 besed in besednih zvez, ki so bile na seji uporabljene pogosteje kot na vseh drugih sejah.</h1>
<p>Analizo izvajamo po statistiki <a href="https://en.wikipedia.org/wiki/Tf-idf" target="_blank" rel="noopener">tf-idf</a>. Iz analize umikamo t. i. <em>stopwords</em>, torej tiste besede, ki se pojavljajo zelo pogosto in zato izgubijo svojo reprezentativnost (npr. povedati, napisati, bistvo …), ali pa same zase ne nosijo nobenega pomena (npr. vezniki, mašila …). Seznam teh besed je dostopen <a href="https://github.com/danesjenovdan/parladata/commit/3f6ee924ddd33ce71f392fefa4dde9c4fe64f82a" target="_blank" rel="noopener">tukaj</a>.</p>
<p>Osnovo analize (korpus) predstavljajo vsi govori v DZ, dokument pa vsi govori na obravnavani seji.</p>`;
const INFO_SPEECHES = `<h1>Transkript vseh govorov poslank in poslancev na izbrani seji.</h1>
<p>Transkript seje, ki je v obliki HTML dokumenta objavljen na spletnem mestu <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>, strojno razbijemo na posamezne govorne nastope in jih v izvirnem vrstnem redu združimo v kartico transkript.</p>`;

function renderTfidf(front, results) {
  // API vrne nerazvrščene vrednosti; vzamemo največ 10 najvišjih, širina stolpca je glede na najvišjo
  const top = (results || []).slice().sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, 10);
  if (!top.length) { front.innerHTML = empty('Brez zadetkov.'); return; }
  const max = Math.max(...top.map(t => t.value || 0)) * 5000;
  const rows = top.map(t => ({label: t.token, value: Math.round(t.value * 5000)}));
  const chart = list => `<div class="word-list"><div class="column-label">${list.map(r => `<div class="column chart-label"><div class="label-container"><a href="${url.search(r.label)}" class="funblue-light-hover">${esc(r.label)}</a></div></div>`).join('')}</div>` +
    `<div class="column-bar">${list.map(r => `<div class="column chart"><div class="progress hugebar"><div style="width:${r.value / max * 100}%;" class="progress-bar funblue"></div></div></div>`).join('')}</div></div>`;
  front.innerHTML = `<div class="columns">${chart(rows.slice(0, 5))}${chart(rows.slice(5, 10))}</div>`;
}

/* ---------- Transkript: govori po straneh ---------- */
const personName = p => !p?.name ? 'Unknown Name' : [p.honorific_prefix, p.name, p.honorific_suffix].filter(Boolean).join(' ');
function speechHtml(sp, perPage) {
  const p = sp.person || {}, link = p.slug ? url.member(p.slug) : null;
  const img = `<img src="${esc(p.image || 'assets/icons/null.png')}" class="portrait" alt="" loading="lazy" decoding="async"${p.group ? ` style="border:2px solid ${esc(p.group.color || '#333')};"` : ''}>`;
  const person = link ? `<a href="${link}" tabindex="-1" aria-hidden="true">${img}</a><a href="${link}" class="funblue-light-hover"><span class="name">${esc(personName(p))}</span></a>`
    : `${img}<span class="name">${esc(personName(p))}</span>`;
  const votes = sp.votes?.length ? `<div class="votes">${sp.votes.map(v => {
    const passed = v.result?.passed;
    return `<div class="vote"><div class="title-col"><div class="vote-title">${esc(v.title)}</div><div class="vote-link"><a href="${url.vote(id, v.id)}" class="funblue-light-hover">Poimensko glasovanje &gt;&gt;&gt;</a></div></div><div class="result-col">` +
      (passed === true ? '<i class="accepted glyphicon glyphicon-ok"></i><div class="text">Sprejet</div>'
        : passed === false ? '<i class="not-accepted glyphicon glyphicon-remove"></i><div class="text">Zavrnjen</div>'
        : '<i class="glyphicon parlaicon-unknown"></i><div class="text">Neznano</div>') + '</div></div>';
  }).join('')}</div>` : '';
  const page = Math.floor(((sp.the_order || 1) - 1) / perPage) + 1;
  // .speech-text ima white-space: pre-line, zato med odstavki ne sme biti prelomov vrstic
  return `<div id="${esc(sp.id)}" class="speech-holder"><div class="person-session"><div class="person">${person}</div></div>` +
    `<div class="everything"><div class="speech-text">${String(sp.content || '').split('\n').map(par => `<p>${esc(par)}</p>`).join('')}<div class="quote-button"></div></div>${votes}</div>` +
    `<div class="links"><a href="${url.sessionTab(id, 'transkript')}${page > 1 ? `&page=${page}` : ''}#${esc(sp.id)}" class="link" title="Povezava do govora v transkriptu" aria-label="Povezava do govora v transkriptu"></a>` +
    `<a href="https://kartica.parlameter.si/speech/single/?id=${encodeURIComponent(sp.id)}&locale=sl&template=share" class="share" title="Povezava do kartice govora" aria-label="Povezava do kartice govora"></a></div></div>`;
}
/* citiranje izbranega besedila (parlacards: _directives/quotable.js): izbor v govoru pokaže gumb z narekovajem,
   klik nanj shrani citat prek API-ja in odpre kartico citata */
function textFromRange(container, range) {
  let before = '', text = '', node = container.childNodes[0];
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node === range.startContainer) {
        text += node.textContent.slice(0, range.startOffset); before = text; text = '';
        if (node === range.endContainer) { text += node.textContent.slice(range.startOffset, range.endOffset); break; }
        text += node.textContent.slice(range.startOffset);
      } else if (node === range.endContainer) { text += node.textContent.slice(0, range.endOffset); break; }
      else text += node.textContent;
    } else {
      if (node === range.startContainer) { before = text; text = ''; }
      if (node === range.endContainer) break;
      if (node.nodeType === Node.ELEMENT_NODE && node.nodeName === 'P' && text.length) text += '\n';
      node = node.childNodes[0];
      continue;
    }
    let next = node.nextSibling;
    if (!next && node.parentNode !== range.commonAncestorContainer) next = node.parentNode.nextSibling;
    node = next;
  }
  return [text, before.length];
}
function selectionIn(container) {
  const sel = window.getSelection();
  if (sel && !sel.isCollapsed && sel.rangeCount === 1 && container.contains(sel.anchorNode) && container.contains(sel.focusNode)) {
    const range = sel.getRangeAt(0);
    return [range, ...textFromRange(container, range)];
  }
  return [null, '', 0];
}
function quotable(out) {
  const parts = t => { const el = t.closest?.('.speech-holder'); return el && out.contains(el) ? [el, el.querySelector('.speech-text'), el.querySelector('.everything .quote-button')] : []; };
  out.addEventListener('mouseup', e => {
    const [el, textEl, button] = parts(e.target);
    if (!el || !textEl || !button) return;
    e.preventDefault();
    const [range] = selectionIn(textEl);
    if (range) {
      const textRect = textEl.getBoundingClientRect(), selRect = range.getBoundingClientRect();
      button.style.top = `${selRect.top - textRect.top + selRect.height / 2}px`;
      button.style.display = 'block';
    } else button.style.display = 'none';
  });
  out.addEventListener('mousedown', e => { if (e.target.closest('.quote-button')) e.preventDefault(); });   // klik na gumb ne sme preklicati izbora
  out.addEventListener('click', e => {
    const button = e.target.closest('.quote-button');
    if (!button) return;
    const [el, textEl] = parts(button);
    const [range, quote, start] = el ? selectionIn(textEl) : [null];
    if (!range || !quote) return;
    fetch(`${PM.API}/speech/quote/`, {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({speech: Number(el.id), start_index: start, end_index: start + quote.length, quote_content: quote})})
      .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
      .then(d => { window.open(`https://kartica.parlameter.si/speech/quote/?id=${d.id}&locale=sl&template=share`); }, () => {});
  });
  /* klik zunaj govora skrije njegov gumb */
  let downTarget = null;
  document.addEventListener('mousedown', e => { downTarget = e.target; });
  document.addEventListener('click', e => {
    out.querySelectorAll('.quote-button').forEach(b => {
      if (b.style.display !== 'block') return;
      const el = b.closest('.speech-holder');
      if (downTarget && !el.contains(downTarget) && !el.contains(e.target)) b.style.display = 'none';
    });
  });
}
function renderSpeeches(front, box) {
  const st = {page: Math.max(1, Number(params.get('page')) || 1), count: 0, perPage: 10, req: 0};
  front.innerHTML = '<div class="multiple-speeches"></div>';
  const out = front.firstChild;
  document.body.style.overflowAnchor = 'none';
  function load(scroll) {
    const req = ++st.req, nav = PM.pagination(st.page, st.count, st.perPage);
    out.innerHTML = nav + '<div class="nalagalnik" style="position:relative"><div class="loading">Nalagam …</div></div>';
    get(`/session/speeches/?id=${id}&page=${st.page}`).then(d => {
      if (req !== st.req) return;
      st.count = d.count ?? (d.results || []).length; st.perPage = d.per_page || 10; st.page = d.page || 1;
      const speeches = d.results || [], pager = PM.pagination(st.page, st.count, st.perPage);
      out.innerHTML = pager + (speeches.length ? speeches.map(sp => speechHtml(sp, st.perPage)).join('') + pager : `<div class="empty-container">${empty('Brez zadetkov.')}</div>`);
      if (!toTarget() && scroll) box.scrollIntoView();
    }, () => { if (req === st.req) PM.failIn(out, () => load()); });
  }
  quotable(out);
  out.addEventListener('click', e => {
    const a = e.target.closest('.pagination a');
    if (!a) return;
    e.preventDefault();
    if (a.parentElement.classList.contains('disabled') || a.parentElement.classList.contains('active')) return;
    st.page = Number(a.dataset.page); box.scrollIntoView(); load(true);
  });
  load();
}

/* ---------- Dnevni red (parlacards: cards/session/agenda-items) ---------- */
const INFO_AGENDA = `<h1>Dnevni red izbrane seje</h1>
<p>Prikažemo točke dnevnega reda izbrane seje s povezavami na obravnavane dokumente in zapisnik seje. Podatke pridobimo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>`;
const INFO_MINUTES = `<h1>Zapisnik izbrane seje</h1>
<p>Zapisnik seje, razdeljen na posamezne točke dnevnega reda. V zapisnik avtomatsko ali ročno dodamo pripadajoča glasovanja. Podatke pridobimo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>`;
const webUrl = u => /^https?:\/\//i.test(String(u || '')) ? esc(u) : '#';     // povezave iz podatkov: samo spletni naslovi
/* dinamično naložena vsebina: ponastavi :target in se pomakni na element iz naslova (#id) */
function toTarget() {
  const hash = location.hash;
  if (hash.length > 1 && document.getElementById(hash.slice(1))) { location.hash = ''; location.hash = hash; return true; }
  return false;
}
function renderAgenda(front, results) {
  const doc = (d, cls) => `<div class="link"><a href="${webUrl(d.url)}" class="${cls}" target="_blank" rel="noopener">${esc(d.name)}</a></div>`;
  front.innerHTML = `<div class="agenda-items"><div class="agenda-item-headers"><div>Točke dnevnega reda</div><div>Gradivo</div></div>` +
    (results.agenda_items || []).map(a => `<div id="${esc(a.id)}" class="agenda-item"><div class="name">${esc(a.name)}</div><div class="material">${(a.documents || []).map(d => doc(d, 'funblue-light-hover')).join('')}</div></div>`).join('') +
    `</div><div class="agenda-links">${(results.documents || []).map(d => doc(d, 'nav-icon nav-icon-transcripts')).join('')}</div>`;
  toTarget();
}

/* ---------- Zapisnik (parlacards: cards/session/minutes, _components/MinutesItem.vue) ---------- */
/* Markdown v HTML za besedilo točke zapisnika (izvirnik: Remarkable s privzetimi nastavitvami, brez HTML-ja v viru):
   naslovi, odstavki, seznami, citati, koda, črte, krepko, ležeče in povezave */
function markdown(src) {
  const inline = t => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, '<strong>$2</strong>')
    .replace(/(^|[^\w*])(\*|_)(?=\S)(.+?)(?<=\S)\2(?![\w*])/g, '$1<em>$3</em>');
  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n'), out = [];
  const item = /^\s{0,3}(?:[-*+]|(\d+)[.)])\s+(.*)$/;
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if (/^\s{0,3}```/.test(l)) {
      const code = []; i++;
      while (i < lines.length && !/^\s{0,3}```/.test(lines[i])) code.push(lines[i++]);
      i++; out.push(`<pre><code>${esc(code.join('\n'))}\n</code></pre>`); continue;
    }
    if ((m = l.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^\s{0,3}>/.test(l)) {
      const q = [];
      while (i < lines.length && /^\s{0,3}>/.test(lines[i])) q.push(lines[i++].replace(/^\s{0,3}>\s?/, ''));
      out.push(`<blockquote>${markdown(q.join('\n'))}</blockquote>`); continue;
    }
    if ((m = l.match(item))) {
      const ordered = m[1] != null, items = [];
      while (i < lines.length && (m = lines[i].match(item)) && (m[1] != null) === ordered) {
        const text = [m[2]]; i++;
        while (i < lines.length && lines[i].trim() && !item.test(lines[i]) && /^\s+/.test(lines[i])) text.push(lines[i++].trim());
        items.push(`<li>${inline(text.join('\n'))}</li>`);
        while (i < lines.length && !lines[i].trim() && item.test(lines[i + 1] || '')) i++;
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    const par = [];
    while (i < lines.length && lines[i].trim() && !/^\s{0,3}(#{1,6}\s|```|>)/.test(lines[i]) && !(par.length && item.test(lines[i]))) par.push(lines[i++].trim());
    out.push(`<p>${inline(par.join('\n'))}</p>`);
  }
  return out.join('');
}
function minutesItemHtml(a) {
  const agendaLink = `${url.sessionTab(id, 'dnevni-red')}#${esc(a.id)}`;
  const votes = a.votes?.length ? `<div class="votes">${a.votes.map(v => {
    const passed = v.result?.passed;
    return `<div class="vote"><div class="title-col"><div class="vote-title">${esc(v.title)}</div><div class="vote-link"><a href="${url.vote(id, v.id)}" class="funblue-light-hover">Poimensko glasovanje &gt;&gt;&gt;</a></div></div><div class="result-col">` +
      (passed === true ? '<i class="accepted glyphicon glyphicon-ok"></i><div class="text">Sprejet</div>'
        : passed === false ? '<i class="not-accepted glyphicon glyphicon-remove"></i><div class="text">Zavrnjen</div>'
        : '<i class="glyphicon parlaicon-unknown"></i><div class="text">Neznano</div>') + '</div></div>';
  }).join('')}</div>` : '';
  return `<div id="${esc(a.id)}" class="speech-holder"><div class="person-session"><div class="person"><a href="${agendaLink}" tabindex="-1" aria-hidden="true"><div class="portrait agenda-item-icon"></div></a></div></div>` +
    `<div class="everything"><div class="title">${esc(a.name)}</div><div class="speech-text markdown-content">${markdown(a.text)}</div>${votes}</div>` +
    `<div class="links"><a href="${agendaLink}" class="link" title="Povezava do dnevnega reda" aria-label="Povezava do dnevnega reda"></a>` +
    `<a href="https://kartica.parlameter.si/minutes/single/?id=${encodeURIComponent(a.id)}&locale=sl&template=share" class="share" title="Povezava do kartice točke zapisnika" aria-label="Povezava do kartice točke zapisnika"></a></div></div>`;
}
function renderMinutes(front, box) {
  const st = {page: Math.max(1, Number(params.get('page')) || 1), count: 0, perPage: 10, req: 0};
  front.innerHTML = '<div class="multiple-speeches"></div>';
  const out = front.firstChild;
  document.body.style.overflowAnchor = 'none';
  function load(scroll) {
    const req = ++st.req, nav = PM.pagination(st.page, st.count, st.perPage);
    out.innerHTML = nav + '<div class="nalagalnik" style="position:relative"><div class="loading">Nalagam …</div></div>';
    get(`/session/minutes/?id=${id}&page=${st.page}`).then(d => {
      if (req !== st.req) return;
      st.count = d.count ?? (d.results || []).length; st.perPage = d.per_page || 10; st.page = d.page || 1;
      const items = d.results || [], pager = PM.pagination(st.page, st.count, st.perPage);
      out.innerHTML = pager + (items.length ? items.map(minutesItemHtml).join('') + pager : `<div class="empty-container">${empty('Brez zadetkov.')}</div>`);
      if (!toTarget() && scroll) box.scrollIntoView();
    }, () => { if (req === st.req) PM.failIn(out, () => load()); });
  }
  out.addEventListener('click', e => {
    const a = e.target.closest('.pagination a');
    if (!a) return;
    e.preventDefault();
    if (a.parentElement.classList.contains('disabled') || a.parentElement.classList.contains('active')) return;
    st.page = Number(a.dataset.page); box.scrollIntoView(); load(true);
  });
  load();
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
  /* zavihek: zahtevani, če ga seja ima, sicer privzeti (vrstni red kot parlasite: routes/seja.js).
     Dnevni red in zapisnik se na neposredni naslov odpreta vedno, kot na izvirniku; zapisnik ni nikoli privzet. */
  const TABS = {zakonodaja: ['Zakonodaja', s.has_legislation], 'dnevni-red': ['Dnevni red', s.has_agenda_items], glasovanja: ['Glasovanja', s.has_votes],
    transkript: ['Transkript', s.has_transcript], zapisnik: ['Zapisnik', false]};
  const wanted = params.get('zavihek');
  const tab = TABS[wanted]?.[1] || ['dnevni-red', 'zapisnik'].includes(wanted) ? wanted : Object.keys(TABS).find(t => TABS[t][1]) || null;
  document.title = `${s.joint_data?.length ? 'Skupna seja' : s.name}${tab ? ' - ' + TABS[tab][0] : ''} – Parlameter`;
  PM.sessionHeader({...s, id}, tab);
  if (!tab) {      // seja brez podatkov (parlasite: views/seja/ni-podatkov.ejs)
    $('c-empty').hidden = false;
    $('c-empty').innerHTML = '<div class="empty-state-session-no-data"><img src="assets/icons/empty.svg" class="no-data-icon" alt=""><p class="no-data-text">Za to sejo (še) nimamo podatkov.</p></div>';
    return;
  }
  if (tab === 'zakonodaja') {
    const slot = $('c-legislation'); slot.hidden = false;
    renderLegislation(PM.card(slot.id, {name: 'session/legislation', id, title: 'Zakonodaja', full: false, buttons: ['export', 'share', 'embed', 'info'], info: INFO_LEGISLATION}), slot);
    return;
  }
  if (tab === 'dnevni-red') {
    $('c-agenda').hidden = false;
    PM.run('c-agenda', {name: 'session/agenda-items', id, title: 'Dnevni red', full: false, info: INFO_AGENDA},
      () => get(`/session/agenda-items/?id=${id}`).then(d => d.results || {}), renderAgenda);
    return;
  }
  if (tab === 'zapisnik') {
    const slot = $('c-minutes'); slot.hidden = false;
    renderMinutes(PM.card(slot.id, {name: 'session/minutes', id, title: 'Zapisnik', full: false, info: INFO_MINUTES, cls: 'session-minutes'}), slot);
    return;
  }
  if (tab === 'transkript') {
    const slot = $('c-speeches'); $('c-tfidf').hidden = slot.hidden = false;
    PM.run('c-tfidf', {name: 'session/tfidf', id, title: 'Besede, ki so zaznamovale sejo', full: false, info: INFO_TFIDF, cls: 'session-tfidf'},
      () => get(`/session/tfidf/?id=${id}`).then(d => d.results || []), renderTfidf);
    renderSpeeches(PM.card(slot.id, {name: 'session/speeches', id, title: 'Transkript seje', full: false, buttons: ['export', 'share', 'embed', 'info'], info: INFO_SPEECHES}), slot);
    return;
  }
  $('c-attendance').hidden = $('c-votes').hidden = false;
  PM.run('c-attendance', {name: 'session/group-attendance', id, title: 'Prisotnost poslanskih skupin na glasovanjih seje', full: false, info: INFO_ATTENDANCE},
    () => get(`/session/group-attendance/?id=${id}`).then(d => d.results || []), renderAttendance);
  renderVotes(PM.card('c-votes', {name: 'session/votes', id, title: 'Glasovanja', buttons: ['export', 'share', 'embed', 'info'], info: INFO_VOTES}));
}
main();
})();
