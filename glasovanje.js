/* Posamezno glasovanje: glasovanje.html?id=<id glasovanja>
   Kopija parlameter.si/seja/:sid/glasovanje/:id – glava seje in kartica vote/single
   (parlacards: cards/vote/single/card.vue, Poslanci.vue, PoslanskeSkupine.vue). */
(() => {
const {$, esc, get, url, fmtDate, empty, percent} = PM;
const id = new URLSearchParams(location.search).get('id');

const ICON = {regular: 'seja-redna', irregular: 'seja-izredna', correspondent: 'seja-na-daljavo'};
const OPTION_LABEL = {for: 'Za', against: 'Proti', abstain: 'Vzdržani', absent: 'Odsotni', 'did not vote': 'Brez glasu'};
const RESULT_TEXT = {for: 'Za', against: 'Proti', abstain: 'Vzdržani', absent: 'Odsotni', cant_compute: 'Ni večinskega glasu'};
const VOTED = {
  for: {m: 'ZA', f: 'ZA'}, against: {m: 'PROTI', f: 'PROTI'}, abstain: {m: 'Vzdržan', f: 'Vzdržana'},
  absent: {m: 'Odsoten', f: 'Odsotna'}, 'did not vote': {m: 'Brez glasu', f: 'Brez glasu'}
};
const INFO = `<h1>Pregled posameznega glasovanja na seji.</h1>
<p>Rezultat posameznega glasovanja ima tri različne izpise: na ravni poslank in poslancev, na ravni poslanskih skupin ter glede na stran vlade.</p>
<p>Prvi zavihek omogoča pregled glasov poslank in poslancev, filtriranje glede na vrednost glasovnice (ZA, PROTI, VZDRŽANI, ODSOTNI) ter iskanje posameznih poslank in poslancev. Poleg krožnega grafikona se izpisuje večinski glas DZ na tem glasovanju. "60 % ZA" npr. pomeni, da je ZA glasovalo 60 % vseh poslank in poslancev z glasovalno pravico na tem glasovanju.</p>
<p>Drugi zavihek prikazuje glasove poslanskih skupin. Na koncu vsake vrstice je izpisan večinski glas poslanske skupine, gumbi z vrednostmi glasovnic pa odpirajo sezname poslank in poslancev, ki so oddali tak glas.</p>
<p>Tretji zavihek rezultat izpiše glede na stran vlade. Ponovno je na koncu vsake vrstice izpisan večinski glas, gumbi z vrednostmi glasovnic pa odpirajo sezname poslank in poslancev, ki so oddali tak glas.</p>
<p>Za pravilnost rezultatov glasovanja skrbimo po najboljših močeh, a je predvsem pri vzdržanih in odsotnih glasovih ne moremo zagotavljati. Prisotnost poslank in poslancev se na sejah DZ ne preverja na vsakem glasovanju, zato se lahko zgodi, da je bila oseba vzdržana, pa je zaradi manjka podatkov v dokumentu z rezultati glasovanja, ki ga uporabljamo kot vir, na Parlametru ta oseba prikazana kot odsotna (rezultat: ni glasoval oz. glasovala).</p>
<p>Nabor glasovanj pridobivamo s spletnega mesta DZ RS.</p>`;

/* ---------- pomožni gradniki ---------- */
const cls = o => String(o || '').replace(/ /g, '-');
const personName = p => !p?.name ? 'Unknown Name' : [p.honorific_prefix, p.name, p.honorific_suffix].filter(Boolean).join(' ');
const byName = (a, b) => (a?.person?.name || '').localeCompare(b?.person?.name || '', 'sl');
const sum = v => Object.values(v || {}).reduce((s, n) => s + (+n || 0), 0);
/* vrstni red izsekov kot mapVotes: ključi abecedno, obrnjeno (for, did not vote, against, abstain, absent) */
const mapVotes = votes => { const keys = Object.keys(votes).sort().reverse(), total = sum(votes);
  return keys.map(k => ({type: k, percentage: total ? votes[k] / total : 0})); };
let donutId = 0;
function donut(sections, option) {
  const uid = `donut${++donutId}`;
  let R = 0;
  const paths = sections.map(s => {
    let a = 360 * s.percentage; if (a === 360) a = 359.999;
    const aCalc = a > 180 ? 360 - a : a, aRad = aCalc * Math.PI / 180, z = Math.sqrt(2 - 2 * Math.cos(aRad));
    const x = aCalc <= 90 ? Math.sin(aRad) : Math.sin((180 - aCalc) * Math.PI / 180), y = Math.sqrt(Math.max(0, z * z - x * x));
    const X = a <= 180 ? 1 + x : 1 - x, sweep = a <= 180 ? 0 : 1, rot = R; R += a;
    return `<path class="${s.type}" d="M1,1 L1,0 A1,1 0 ${sweep},1 ${X}, ${y} z" transform="rotate(${rot}, 1, 1)" mask="url(#donut-hole${uid})"></path>`;
  }).join('');
  return `<svg viewBox="0 0 2 2" xmlns="http://www.w3.org/2000/svg" class="donut-chart option-${cls(option)}" aria-hidden="true"><defs><mask id="donut-hole${uid}"><circle cx="1" cy="1" r="1" fill="white"></circle><circle cx="1" cy="1" r="0.7" fill="black"></circle></mask></defs>${paths}</svg>`;
}
const result = (score, option, votes) => `<div class="result-chart">${donut(mapVotes(votes), option)}<div class="text-container">` +
  (option !== 'cant_compute' ? `<div class="percentage">${percent(score)}</div>` : '') + `<div class="text">${esc(RESULT_TEXT[option] || '')}</div></div></div>`;
const striped = (opt, n, {selected = false, data = ''} = {}) =>
  `<div role="button" tabindex="${n === 0 ? -1 : 0}" class="striped-button ${n === 0 ? 'is-disabled ' : ''}${cls(opt)}${selected ? ' is-selected' : ''}" data-opt="${esc(opt)}" ${data} aria-pressed="${selected}"${n === 0 ? ' aria-disabled="true"' : ''}>` +
  `<div class="stripe"></div><div class="small-text is-uppercase">${OPTION_LABEL[opt]}</div><div class="text">${esc(n)}</div></div>`;
const personRow = (m, withVote) => {
  const p = m.person, g = p.group, link = url.member(p.slug);
  return `<li class="item"><div class="column portrait"><a href="${link}" tabindex="-1" aria-hidden="true"><img src="${esc(p.image || 'assets/icons/null.png')}" alt="" loading="lazy" style="border:${g ? `2px solid ${esc(g.color || '#333')}` : 'none'};"></a></div>
    <div class="column wider name"><div class="person-name"><a href="${link}" class="funblue-light-hover">${esc(personName(p))}</a></div>
    <div class="person-party">${g?.slug ? `<a href="${url.party(g.slug)}" class="funblue-light-hover">${esc(g.acronym || g.name || 'N/A')}</a>` : `<span>${p.preferred_pronoun === 'he' ? 'nepovezan' : 'nepovezana'}</span>`}</div></div>` +
    (withVote ? `<div class="column vote"><div class="option option-${cls(m.option)}">${esc(VOTED[m.option]?.[p.preferred_pronoun === 'she' ? 'f' : 'm'] || '')}</div></div>` : '') + '</li>';
};
/* senca ob drsenju (ScrollShadow) in »hover« stanje gumbov (StripedButton) */
function wire(root) {
  root.addEventListener('scroll', e => { const t = e.target; t.closest?.('.scroll-shadow-top')?.classList.toggle('scroll-shadow-top--enabled', t.scrollTop > 0); }, true);
  root.addEventListener('mouseover', e => e.target.closest('.striped-button:not(.is-disabled)')?.classList.add('is-hovered'));
  root.addEventListener('mouseout', e => e.target.closest('.striped-button')?.classList.remove('is-hovered'));
  root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.striped-button')) { e.preventDefault(); e.target.click(); } });
}

/* ---------- glava seje ---------- */
function renderSession(s) {
  document.title = `${s.name} - Glasovanje – Parlameter`;
  $('s-icon').src = `assets/icons/${ICON[s.classification] || 'seja-neznana'}.svg`;
  $('s-name').textContent = s.name;
  $('s-org').textContent = s.organizations?.[0]?.name || '';
  $('s-date').textContent = fmtDate(s.start_time);
  const tab = (path, label, icon) => `<li><a href="${url.sessionTab(s.id, path)}" class=" nav-icon nav-icon-${icon}">${label}</a></li>`;
  $('s-menu').innerHTML = (s.has_legislation ? tab('zakonodaja', 'Zakonodaja', 'overview') : '') +
    (s.has_minutes ? tab('dnevni-red', 'Dnevni red', 'overview') : '') + tab('glasovanja', 'Glasovanja', 'votings') +
    (s.has_transcript ? tab('transkript', 'Transkript', 'transcripts') : '') +
    (!s.has_transcript && s.has_minutes ? tab('zapisnik', 'Zapisnik', 'transcripts') : '');
}

/* ---------- kartica vote/single ---------- */
function renderVote(front, r) {
  if (!r || !r.all_votes) { front.innerHTML = empty('Brez podatka'); return; }
  const all = {};
  ['for', 'against', 'abstain', 'absent', 'did not vote'].forEach(k => { all[k] = typeof r.all_votes[k] === 'number' ? r.all_votes[k] : '?'; });
  const dnv = all['did not vote'] > 0;
  const options = ['for', 'against', 'abstain', 'absent', 'did not vote'].filter(o => dnv ? o !== 'absent' && o !== 'against' : o !== 'did not vote');
  const parts = String(r.title || '').split('#=#');
  const title = parts.length > 1 ? parts.at(-1).trim() : r.title;
  const projects = [...(r.agenda_items || []), ...(parts.length > 1 ? parts[0].split('#+#').map(e => e.trim()) : [])];
  const members = (r.members || []).filter(m => m.person !== null);
  const anonymous = (r.members || []).length > members.length;
  const passed = r.result?.passed;
  const s = r.session || {};

  const head = `<div class="date-and-stuff">${s.name ? `<a href="${url.sessionTab(s.id, 'glasovanja')}" class="funblue-light-hover">${esc(s.name)}</a>` : ''}${s.start_time ? `<span class="date">, ${fmtDate(s.start_time)}</span>` : ''}</div>
    <div class="summary${r.result?.is_outlier ? ' fire-badge' : ''}"><div class="result">` +
    (passed === true ? '<i class="accepted glyphicon gi gi-ok" aria-hidden="true"></i><div class="text">Sprejet</div>'
      : passed === false ? '<i class="not-accepted glyphicon gi gi-remove" aria-hidden="true"></i><div class="text">Zavrnjen</div>'
      : '<i class="glyphicon parlaicon-unknown" aria-hidden="true"></i><div class="text">Neznano</div>') +
    `</div><div class="name">${projects.length ? `<p class="projects">${projects.map((p, i) => i ? `<span class="project project--tooltip" title="${esc(p)}"><span>${i + 1}</span></span>` : `<span class="project">${esc(p)}</span>`).join('')}</p>` : ''}<p>${esc(title)}</p></div></div>`;

  if (!members.length) {
    const n = Object.values(all).filter(v => v > 0).length, types = dnv ? n : 4;
    const col = {5: 'col-xs-2', 4: 'col-xs-3', 3: 'col-xs-4', 2: 'col-xs-6'}[types] || 'col-xs-3';
    const cell = (k, label, ind, first) => dnv && all[k] === 0 ? '' : `<div class="${col}${first && types === 5 ? ' col-xs-offset-1' : ''}">${esc(all[k])}<div class="type">${label}</div><div class="indicator ${ind}">&nbsp;</div></div>`;
    front.innerHTML = head + `<div class="session_voting row"><div class="col-md-6 col-md-offset-3"><div class="session_votes"><div class="row">` +
      cell('for', 'Za', 'aye', true) + cell('against', 'Proti', 'ney') + cell('abstain', 'Vzdržani', 'abstention') + cell('absent', 'Odsotni', 'not') +
      (dnv ? cell('did not vote', 'Brez glasu', 'none') : '') + '</div></div></div></div>';
    return;
  }

  const groups = [...(r.groups || [])];
  const tabs = [{label: 'Poslanci', key: 'mps'}];
  if (!anonymous) tabs.push({label: 'Poslanske skupine', key: 'parties', parties: groups});
  if (r.government_sides?.length) tabs.push({label: 'Stran vlade', key: 'gov', parties: r.government_sides});
  if (r.documents?.length) tabs.push({label: 'Dokumenti', key: 'docs', docs: r.documents});
  if (r.external_analysis?.length) tabs.push({label: 'Analize', key: 'ext', docs: r.external_analysis});

  const state = {tab: 0, name: '', option: null, expanded: {}};
  front.innerHTML = head + `<div class="p-tabs">${tabs.length > 1 ? `<ul class="p-tabs-headers" role="tablist">${tabs.map((t, i) =>
    `<li class="p-tabs-header dark${i ? '' : ' active'}" role="tab" tabindex="0" aria-selected="${!i}" data-tab="${i}"><span>${t.label}</span></li>`).join('')}</ul>` : ''}
    <div class="p-tabs-content">${tabs.map((t, i) => `<div class="tab-content" data-pane="${i}"${i ? ' style="display: none;"' : ''}></div>`).join('')}</div></div>`;
  const panes = [...front.querySelectorAll('.tab-content')];

  /* zavihek Poslanci */
  const mpsPane = panes[0];
  mpsPane.classList.add('vs-mps');
  mpsPane.innerHTML = `<div class="members"><div class="filters">
      <input placeholder="Vsi poslanci" class="search-field search-field--has-icon" type="text" aria-label="Išči poslance">
      <div class="vote-filters">${options.map(o => striped(o, all[o])).join('')}</div>
      ${result(r.result?.max_option_percentage, r.result?.max_option, all)}</div>
    <div class="scroll-shadow-top"><ul class="person-list"></ul></div></div>`;
  const list = mpsPane.querySelector('.person-list'), sorted = members.slice().sort(byName);
  const drawMembers = () => {
    const names = state.name.toLowerCase().split('|');
    const shown = sorted.filter(m => (!state.name || names.some(n => (m.person?.name || '').toLowerCase().includes(n))) && (!state.option || m.option === state.option));
    list.innerHTML = (anonymous ? `<li class="item anonymous-votes-exist"><span>Občinski svet ni objavil vseh individualnih glasovnic.</span></li>` : '') +
      (shown.length ? shown.map(m => personRow(m, true)).join('') : anonymous ? '' : empty('Brez zadetkov.'));
  };
  mpsPane.querySelector('input').addEventListener('input', e => { state.name = e.target.value; drawMembers(); });
  mpsPane.querySelector('.vote-filters').addEventListener('click', e => {
    const b = e.target.closest('.striped-button'); if (!b || b.classList.contains('is-disabled')) return;
    state.option = state.option === b.dataset.opt ? null : b.dataset.opt;
    mpsPane.querySelectorAll('.vote-filters .striped-button').forEach(x => { const on = x.dataset.opt === state.option; x.classList.toggle('is-selected', on); x.setAttribute('aria-pressed', on); });
    drawMembers();
  });
  drawMembers();

  /* zavihka Poslanske skupine in Stran vlade */
  tabs.forEach((t, i) => {
    if (!t.parties) return;
    const pane = panes[i];
    pane.classList.add('vs-parties');
    const key = p => p?.group?.slug || (['coalition', 'opposition'].includes(p?.group?.name) ? p.group.name : null);
    const pname = p => ({coalition: 'koalicija', opposition: 'ostali'})[p.group?.name] || p.group?.acronym || p.group?.name || 'N/A';
    const coalition = t.parties.some(p => p?.group?.name === 'coalition');
    const parties = t.parties.slice().sort(coalition ? (a, b) => (a?.group?.name || '').localeCompare(b?.group?.name || '', 'sl') : (a, b) => sum(b.votes) - sum(a.votes));
    const draw = () => {
      const exp = state.expanded[i] || {};
      pane.innerHTML = `<div class="scroll-shadow-top"><div class="parties">${parties.map(p => {
        const k = key(p), open = k !== null && k === exp.party;
        const expMembers = open ? sorted.filter(m => m.option === exp.option).filter(m => ['coalition', 'opposition'].includes(k)
          ? Boolean(m.person.group?.is_in_coalition) === (k === 'coalition') : m.person.group?.slug === k) : [];
        return `<div class="party"><div class="description"><div class="name">${p.group?.slug ? `<a href="${url.party(p.group.slug)}" class="funblue-light-hover">${esc(pname(p))}</a>` : esc(pname(p))}</div>
          ${result(p.max?.max_option_percentage, p.max?.max_option, p.votes || {})}
          <div class="votes">${options.map(o => striped(o, p.votes?.[o] ?? 0, {selected: open && exp.option === o, data: `data-party="${esc(k ?? '')}"`})
            .replace('class="striped-button', (p.outliers || []).includes(o) ? 'class="lightning-badge striped-button' : 'class="striped-button')).join('')}</div></div>` +
          (open ? `<div class="members"><ul class="person-list">${expMembers.map(m => personRow(m, false)).join('')}</ul></div>` : '') + '</div>';
      }).join('')}</div></div>`;
    };
    pane.addEventListener('click', e => {
      const b = e.target.closest('.striped-button'); if (!b || b.classList.contains('is-disabled')) return;
      const exp = state.expanded[i] || {}, party = b.dataset.party || null, option = b.dataset.opt;
      state.expanded[i] = exp.party === party && exp.option === option ? {} : {party, option};
      const top = pane.querySelector('.parties').scrollTop; draw(); pane.querySelector('.parties').scrollTop = top;
      [...pane.querySelectorAll('.striped-button')].find(x => (x.dataset.party || null) === party && x.dataset.opt === option)?.focus({preventScroll: true});
    });
    draw();
  });

  /* zavihka Dokumenti in Analize */
  tabs.forEach((t, i) => {
    if (!t.docs) return;
    const grouped = new Map(); t.docs.forEach(d => { const g = d.group || ''; if (!grouped.has(g)) grouped.set(g, []); grouped.get(g).push(d); });
    const has = grouped.size > 1 || !grouped.has('');
    panes[i].innerHTML = `<div class="scroll-shadow-top"><div class="documents">${[...grouped].map(([g, docs]) => (has ? `<div class="section-name">${esc(g)}</div>` : '') +
      `<ul class="links">${docs.map(d => `<li class="link"><div class="icon"><div class="parlaicon parlaicon-documents"></div></div><div class="name"><a href="${esc(d.url)}" target="_blank" rel="noopener" class="funblue-light-hover">${esc(d.name)}</a></div></li>`).join('')}</ul>`).join('')}</div></div>`;
  });

  /* preklop zavihkov */
  const headers = [...front.querySelectorAll('.p-tabs-header')];
  const select = n => { state.tab = n; headers.forEach((h, j) => { h.classList.toggle('active', j === n); h.setAttribute('aria-selected', j === n); }); panes.forEach((p, j) => { p.style.display = j === n ? '' : 'none'; }); };
  headers.forEach((h, n) => { h.addEventListener('click', () => select(n)); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(n); } }); });
  wire(front);
}

/* ---------- nalaganje ---------- */
function notFound(msg) {
  $('s-name').textContent = msg;
  $('s-menu').innerHTML = `<li><a href="${url.sessions()}" class=" nav-icon nav-icon-votings">Seje</a></li>`;
  $('c-vote').hidden = true;
}
async function main() {
  if (!id || !/^\d+$/.test(id)) { notFound('Glasovanje ni določeno.'); return; }
  let data;
  const front = PM.card('c-vote', {name: 'vote/single', id, title: 'Glasovanje', full: false, cls: 'vote-single', buttons: ['export', 'share', 'embed', 'info'], info: INFO});
  try { data = await get(`/vote/single/?id=${id}`); }
  catch (e) {
    if (String(e.message) === '404') { notFound('Tega glasovanja ni v bazi Parlametra.'); return; }
    $('s-name').textContent = 'Glasovanja ni bilo mogoče naložiti.'; PM.failIn(front, () => location.reload()); return;
  }
  const r = data.results || {};
  if (r.session) renderSession(r.session);
  renderVote(front, r);
}
main();
})();
