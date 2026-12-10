/* Seja, zavihek Glasovanja: seja.html?id=<id seje>
   Kopija parlameter.si/seja/:id/glasovanja – glava seje ter kartici session/group-attendance
   in session/votes (parlacards: cards/session/votes/card.vue, _components/AttendanceByGroups.vue). */
(() => {
const {$, esc, get, url, empty, percent} = PM;
const id = new URLSearchParams(location.search).get('id');

const INFO_ATTENDANCE = `<h1>Pregled prisotnosti poslanskih skupin na glasovanjih izbrane seje.</h1>
<p>Poslanske skupine razvrstimo glede na odstotek, ki je seštevek prisotnosti njihovih poslank in poslancev na glasovanjih izbrane seje.</p>
<p>Nabor glasovanj pridobivamo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>`;
const INFO_VOTES = `<h1>Pregled vseh glasovanj, ki so se zgodila na izbrani seji.</h1>
<p>Za vsa glasovanja na posamezni seji preštejemo vse glasove (ZA, PROTI, VZDRŽANI) ter število poslank in poslancev, ki niso glasovali. Nato izpišemo rezultat glede na najpogostejši glas ali odsotnost.</p>
<p>Z iskalnikom lahko iščeš po naslovu glasovanja, s filtri pa izbereš prikaz samo sprejetih ali samo zavrnjenih glasovanj.</p>
<p>Nabor glasovanj pridobivamo s spletnega mesta <a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>.</p>
<p>Za pravilnost rezultatov glasovanja skrbimo po najboljših močeh, a je predvsem pri vzdržanih in odsotnih glasovih ne moremo zagotavljati. Prisotnost poslank in poslancev se na sejah DZ ne preverja na vsakem glasovanju, zato se lahko zgodi, da je bila oseba vzdržana, pa je zaradi manjka podatkov v dokumentu z rezultati glasovanja, ki ga uporabljamo kot vir, na Parlametru ta oseba prikazana kot odsotna (rezultat: ni glasoval oz. glasovala).</p>`;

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
  $('c-attendance').hidden = $('c-votes').hidden = true;
}
async function main() {
  if (!id || !/^\d+$/.test(id)) { notFound('Seja ni določena.'); return; }
  let s;
  try { s = (await get(`/session/single/?id=${id}`)).results; }
  catch (e) {
    notFound(['400', '404'].includes(String(e.message)) ? 'Te seje ni v bazi Parlametra.' : 'Seje ni bilo mogoče naložiti.');
    return;
  }
  document.title = `${s.joint_data?.length ? 'Skupna seja' : s.name} - Glasovanja – Parlameter`;
  PM.sessionHeader({...s, id}, 'glasovanja');
  PM.run('c-attendance', {name: 'session/group-attendance', id, title: 'Prisotnost poslanskih skupin na glasovanjih seje', full: false, info: INFO_ATTENDANCE},
    () => get(`/session/group-attendance/?id=${id}`).then(d => d.results || []), renderAttendance);
  renderVotes(PM.card('c-votes', {name: 'session/votes', id, title: 'Glasovanja', buttons: ['export', 'share', 'embed', 'info'], info: INFO_VOTES}));
}
main();
})();
