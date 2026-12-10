/* Stran poslanca: poslanec.html?id=<slug>[&zavihek=pregled|glasovanja|govori]
   Kopija parlameter.si/poslanec/:slug (parlasite: views/poslanec/*.ejs; parlacards: cards/person/*,
   _components/QuestionList.vue, Event.vue, Answer.vue, ScoreAvgMax.vue, PersonPin.vue, MembershipList.vue,
   PrisotnostChart.vue, Glasovanja.vue, Ballot.vue, PersonList.vue, Govori.vue, Govor.vue, BarChart.vue). */
(() => {
const {$, esc, get, url, empty, number, personName} = PM;
const q = new URLSearchParams(location.search);
const slug = q.get('id') || '', id = parseInt(slug, 10);
const TABS = {pregled: 'Pregled', glasovanja: 'Glasovanja', govori: 'Govori'};
const tab = TABS[q.get('zavihek')] ? q.get('zavihek') : 'pregled';
/* naslovi in pojasnila kartic (prevodi parlameter.si) */
const CARDS = {
  "person/basic-information": {"title": "Osnovne informacije", "info": "<h1>Pregled osnovnih informacij o posamezni poslanki ali poslancu.</h1>\n<p>Vsebine za to kartico pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a> in od služb za odnose z javnostmi posameznih poslanskih skupin, manjkajoče podatke pa najdemo na spletu.</p>\n"},
  "person/recent-activity": {"title": "Zadnje aktivnosti", "info": "<h1>Povezave do vseh glasovanj, govorov, vprašanj in pobud te osebe, razvrščenih po datumu od najnovejših do najstarejših.</h1>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "person/monthly-vote-attendance": {"title": "Prisotnost skozi čas na plenarnih sejah DZ", "info": "<h1>Prisotnost poslanke oz. poslanca na glasovanjih na plenarnih sejah DZ skozi čas.</h1>\n<p>Za vsak mesec preštejemo vse oddane glasove poslanke ali poslanca. To število delimo s skupnim številom vseh glasovanj, na katerih je bilo treba glasovati tisti mesec. Če oseba v izbranem mesecu ni imela mandata, prikažemo delež glasovanj, na katerih ni imela pravice glasovati.</p>\n"},
  "person/questions": {"title": "Poslanska vprašanja in pobude", "info": "<h1>Izpis vseh poslanskih vprašanj in pobud izbrane poslanke ali poslanca v tem mandatu.</h1>\n<p>Vprašanja in pobude pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "person/number-of-questions": {"title": "Št. poslanskih vprašanj in pobud", "info": "<h1>Število poslanskih vprašanj in pobud poslanke ali poslanca v tem mandatu v primerjavi s povprečno in največjo vrednostjo.</h1>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "person/vote-attendance": {"title": "Prisotnost na glasovanjih sej DZ", "info": "<h1>Prisotnost poslanke ali poslanca na glasovanjih v primerjavi s povprečno in najvišjo vrednostjo.</h1>\n<p>Preštejemo vse oddane glasove poslanke ali poslanca in to število delimo s skupnim številom vseh glasovanj, na katerih je bilo treba glasovati. Rezultat prikažemo skupaj s povprečno in najvišjo vrednostjo.</p>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "person/memberships": {"title": "Članstva", "info": "<h1>Izpis vseh članstev poslanke ali poslanca v delovnih telesih, stalnih delegacijah in skupinah prijateljstva.</h1>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "person/votes": {"title": "Glasovanja", "info": "<h1>Pregled vseh glasovanj poslanke ali poslanca v tem mandatu.</h1>\n<p>Prikazujemo glasovanja trenutnega mandata skupaj z uradnim izidom in osebnim glasom poslanke ali poslanca.</p>\n<p>Z iskalnikom lahko iščeš po naslovu glasovanja, s filtri pa omejiš prikaz glede na osebni glas poslanke ali poslanca (ZA, PROTI, VZDRŽAN, ODSOTEN).</p>\n<p>Nabor glasovanj pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n<p>Za pravilnost rezultatov glasovanja skrbimo po najboljših močeh, a je predvsem pri vzdržanih in odsotnih glasovih ne moremo zagotavljati. Prisotnost poslank in poslancev se na sejah DZ ne preverja na vsakem glasovanju, zato se lahko zgodi, da je bila oseba vzdržana, pa je zaradi manjka podatkov v dokumentu z rezultati glasovanja, ki ga uporabljamo kot vir, na Parlametru ta oseba prikazana kot odsotna (rezultat: ni glasoval oz. glasovala).</p>\n"},
  "person/most-votes-in-common": {"title": "Največkrat glasujejo enako", "info": "<h1>Seznam petih poslank in poslancev, ki najpogosteje glasujejo enako kot izbrana poslanka ali poslanec. Seznam je razvrščen glede na odstotek ujemanja od največjega proti najmanjšemu.</h1>\n<p>V analizo vključimo le tista glasovanja, na katerih sta bili prisotni in glasovali obe primerjani osebi (ZA, PROTI, VZDRŽANO). Odstotek ujemanja izračunamo tako, da število glasovanj, kjer sta obe osebi glasovali enako, delimo s skupnim številom glasovanj, kjer sta bili obe prisotni.</p>\n"},
  "person/least-votes-in-common": {"title": "Najmanjkrat glasujejo enako", "info": "<h1>Seznam petih poslank in poslancev, ki najmanjkrat glasujejo enako kot izbrana poslanka ali poslanec. Seznam je razvrščen glede na odstotek ujemanja od najmanjšega proti največjemu.</h1>\n<p>V analizo vključimo le tista glasovanja, na katerih sta bili prisotni in glasovali obe primerjani osebi (ZA, PROTI, VZDRŽANO). Odstotek ujemanja izračunamo tako, da število glasovanj, kjer sta obe osebi glasovali enako, delimo s skupnim številom glasovanj, kjer sta bili obe prisotni.</p>\n"},
  "person/agreement-with-group": {"title": "Ujemanje s poslansko skupino", "info": "<h1>Ujemanje poslanke ali poslanca z večinskim glasom lastne poslanske skupine v primerjavi s povprečno in najvišjo vrednostjo.</h1>\n<p>Za vsa glasovanja najprej izračunamo večinski glas vsake poslanske skupine. To je tisti glas (ZA, PROTI, VZDRŽANI, ODSOTNI), za katerega se je odločila večina njenih poslank in poslancev.</p>\n<p>Nato za vsako poslanko ali poslanca ugotovimo, kateri poslanski skupini trenutno pripada. Odstotek ujemanja izračunamo tako, da število glasovanj, na katerih je oseba glasovala enako večinskemu glasu, delimo s skupnim številom vseh glasovanj. Višji kot je prikazan odstotek, večje je ujemanje poslanke ali poslanca z lastno poslansko skupino.</p>\n<p>Rezultat prikažemo skupaj s povprečno in najvišjo vrednostjo.</p>\n"},
  "person/speeches": {"title": "Govori", "info": "<h1>Seznam vseh govorov poslanke ali poslanca v tem mandatu, razvrščenih po datumu.</h1>\n<p>Na seznam dodamo povezave do vseh govorov izbrane osebe, ki jih pridobivamo iz transkriptov sej na spletnem mestu <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>. Z iskalnikom lahko iščeš po vsebini govorov, s filtrom pa omejiš prikaz na izbrano časovno obdobje.</p>\n"},
  "person/tfidf": {"title": "Besede, ki jo/ga zaznamujejo", "info": "<h1>Izpis 10 besed in besednih zvez, ki jih oseba uporablja pogosteje kot ostale poslanke in poslanci.</h1>\n<p>Analizo izvajamo po statistiki <a href=\"https://en.wikipedia.org/wiki/Tf-idf\" target=\"_blank\" rel=\"noopener\">tf-idf</a>. Iz analize umikamo t. i. <em>stopwords</em>, torej tiste besede, ki se pojavljajo zelo pogosto in zato izgubijo svojo reprezentativnost (npr. povedati, napisati, bistvo …), ali pa same zase ne nosijo nobenega pomena (npr. vezniki, mašila …). Seznam teh besed je dostopen <a href=\"https://github.com/danesjenovdan/parladata/commit/3f6ee924ddd33ce71f392fefa4dde9c4fe64f82a\" target=\"_blank\" rel=\"noopener\">tukaj</a>.</p>\n<p>Osnovo analize (korpus) predstavljajo vsi govori vseh poslank in poslancev, dokument pa vsi govori te osebe. Zaradi majhnega števila izgovorjenih besed in umika <em>stopwords</em> se lahko pri nekaterih osebah prikaže manj kot 10 rezultatov.</p>\n"},
  "person/number-of-spoken-words": {"title": "Število izgovorjenih besed", "info": "<h1>Število izgovorjenih besed poslanke ali poslanca v vseh dosedanjih govorih v tem mandatu v primerjavi s povprečno in najvišjo vrednostjo.</h1>\n<p>Preštejemo besede v vseh govorih poslanke ali poslanca na plenarnih sejah in sejah delovnih teles, za katere so na spletnem mestu <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a> objavljeni transkripti. Rezultat prikažemo skupaj s povprečno in najvišjo vrednostjo.</p>\n"},
  "person/average-number-of-speeches-per-session": {"title": "Povprečno število govorov na sejo", "info": "<h1>Povprečno število govorov poslanke ali poslanca na sejo v primerjavi s povprečno in najvišjo vrednostjo.</h1>\n<p>Preštejemo vse govore poslanke ali poslanca v tem mandatu in to število delimo s številom sej, na katerih je bila oseba prisotna. Rezultat prikažemo skupaj s povprečno in najvišjo vrednostjo.</p>\n<p>Povprečno vrednost izračunamo tako, da skupno število vseh govorov najprej delimo s številom vseh poslank in poslancev, nato pa še s številom vseh sej, na katerih so potekale razprave.</p>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"}
};
const ROLES = {"leader": ["Vodja", "Vodja"], "deputy-leader": ["Namestnik", "Namestnica"], "president": ["Predsednik", "Predsednica"], "deputy": ["Podpredsednik", "Podpredsednica"], "member": ["Član", "Članica"], "deputy-member": ["Nadomestni član", "Nadomestna članica"]};
const MONTHS = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
const SHORT_MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];
const SPEECHES_PER_PAGE = 10;
let mandate = 4, me = {};

/* ---------- pomožne funkcije ---------- */
const form = p => p?.preferred_pronoun === 'she' ? 'f' : 'm';
const portrait = p => p?.image || 'assets/icons/null.png';
const border = p => `2px solid ${p?.group?.color || '#333'}`;
const fmtDay = (iso, missing = 'Invalid Date') => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ''); return m ? `${+m[3]}. ${+m[2]}. ${m[1]}` : missing; };
const sessionInfo = s => `${s?.name || ''}${s?.organizations?.length ? ` (${s.organizations.map(o => o.name).join(', ')})` : ''}`;
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null;
const speechLink = sp => { const sid = sp.session?.id ?? sp.session_id, page = Math.floor((sp.the_order - 1) / SPEECHES_PER_PAGE) + 1;
  return `${url.sessionTab(sid, 'transkript')}${page > 1 ? `&page=${page}` : ''}#${sp.id}`; };
const groupBy = (list, key) => { const m = new Map(); list.forEach(x => { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return m; };
const partyLink = p => p?.group?.slug ? `<a href="${url.party(p.group.slug)}" class="funblue-light-hover">${esc(p.group.acronym || p.group.name || 'N/A')}</a>` : `<span>${p?.preferred_pronoun === 'he' ? 'nepovezan' : 'nepovezana'}</span>`;
const LOADER = '<div class="nalagalnik__wrapper" hidden><div class="loading">Nalagam …</div></div>';
/* senca ob drsenju in nalaganje naslednje strani na dnu seznama (ScrollShadow.vue, infiniteScroll.js) */
function scroller(list, more) {
  const shadow = list.closest('.scroll-shadow-top');
  list.addEventListener('scroll', () => {
    shadow?.classList.toggle('scroll-shadow-top--enabled', list.scrollTop > 0);
    if (more && Math.ceil(list.scrollTop) >= list.scrollHeight - list.clientHeight - 4) more();
  }, {passive: true});
}

/* ---------- glava (parlasite: views/poslanec/_header.ejs) ---------- */
function header(p) {
  const name = [p.honorific_prefix, p.name, p.honorific_suffix].filter(Boolean).join(' ');
  document.title = `${TABS[tab]} - ${p.name} – Parlameter`;
  if (!p.is_active) document.documentElement.style.filter = 'grayscale(100%)';
  const photo = $('m-photo'); photo.src = portrait(p); photo.style.border = border(p);
  $('m-name').textContent = name;
  $('m-group').innerHTML = p.group ? `<a href="${url.party(p.group.slug || '')}">${esc(p.group.name || p.group.acronym || '')}</a>` : '<span>nepovezan/a</span>';
  $('m-coalition').innerHTML = p.group?.is_in_coalition ? 'koalicija' : '&nbsp;';
  const item = (t, icon) => `<li><a href="${url.memberTab(p.slug, t)}" class="${t === tab ? 'active' : ''} nav-icon nav-icon-${icon}"${t === tab ? ' aria-current="page"' : ''}>${TABS[t]}</a></li>`;
  $('m-menu').innerHTML = item('pregled', 'overview') + item('glasovanja', 'votings') + item('govori', 'speeches');
}

/* ---------- kartica v mreži ---------- */
function add(cols, name, opts, load, render) {
  const slot = document.createElement('div');
  slot.className = `col-md-${cols}`;
  $('cards').appendChild(slot);
  const c = CARDS[`person/${name}`];
  return PM.run(slot, {name: `person/${name}`, id, title: c.title, info: c.info, mandate, buttons: ['export', 'share', 'embed', 'info'], ...opts}, load, render);
}
const card = name => () => get(`/person/${name}/?id=${id}`);

/* ---------- Osnovne informacije (person/basic-information) ---------- */
function renderBasic(front, d) {
  const r = d.results || {}, p = d.person || {};
  const row = (icon, html, cls = '') => `<div class="row"><div class="parlaicon-container"><span class="parlaicon parlaicon-${icon}" aria-hidden="true"></span></div><div class="bordertop0${cls}"><span class="key">${html}</span></div></div>`;
  const votes = r.number_of_points || r.number_of_voters, district = esc((r.districts || []).map(x => x.name).join(', '));
  const emails = (r.email || '').split(';').map(e => e.trim()).filter(Boolean);
  const shorten = e => { if (e.length < 24) return e; const [addr, domain] = e.split('@'); return addr.length < 18 ? e : `${addr.slice(0, 16)}…@${domain}`; };
  const birth = r.date_of_birth ? new Date().getFullYear() - new Date(r.date_of_birth).getFullYear() : '';
  const nets = (r.social_networks || []).filter(n => safeUrl(n?.url));
  front.innerHTML = `<div class="poslanec osnovne-informacije-poslanca">${
    row('skupina', `<span>Poslanska skupina</span>: ${partyLink(p)}`)}${
    votes ? row('delaza', p.preferred_pronoun === 'she' ? `Prejela <b>${esc(votes)}</b> glasov v okraju <b>${district}</b>` : p.preferred_pronoun === 'he' ? `Prejel <b>${esc(votes)}</b> glasov v okraju <b>${district}</b>` : `Št. glasov: <b>${esc(votes)}</b>, <b>${district}</b>`) : ''}${
    row('mandat', `<span>Število mandatov</span>: <b>${esc(r.number_of_mandates ?? '')}</b>`)}${
    r.previous_occupation ? row('status', `<span>Prejšnje delovno mesto</span>: <b>${esc(r.previous_occupation)}</b>`) : ''}${
    r.education ? row('izobrazba', `<span>Izobrazba</span>: <b>${esc(r.education)}</b>`) : r.education_level ? row('izobrazba', `<span>Stopnja izobrazbe</span>: <b>${esc(r.education_level)}</b>`) : ''}${
    birth ? row('starost', `<span>Starost</span>: <b>${birth} let</b>`) : ''}${
    emails.length ? row('kontakt', `<span>Kontakt</span>: ${emails.map(e => `<a href="mailto:${esc(e)}" target="_blank" class="funblue-light-hover">${esc(shorten(e))}</a>`).join(', ')}`, ' contact-container') : ''}${
    nets.length ? row('omrezja', `<span>Družbena omrežja</span>: ${nets.map(n => `<a href="${esc(n.url)}" class="socialicon-container" target="_blank" rel="noopener" aria-label="${esc(n.type || '')}"><div class="parlaicon parlaicon-${esc(n.type || '')}"></div></a>`).join('')}`) : ''
  }</div>`;
}

/* ---------- seznam dogodkov po dnevih (QuestionList.vue, Event.vue, Answer.vue) ---------- */
const BALLOT_ICON = {'for': 'parlaicon-za', against: 'parlaicon-proti', absent: 'parlaicon-ni', abstain: 'parlaicon-kvorum', 'did not vote': 'parlaicon-brez-glasu'};
const BALLOT_TEXT = {'for': ['Glasoval ZA', 'Glasovala ZA'], against: ['Glasoval PROTI', 'Glasovala PROTI'], absent: ['Ni bil prisoten na glasovanju o', 'Ni bila prisotna na glasovanju o'],
  abstain: ['VZDRŽAL se je glasovanja o', 'VZDRŽALA se je glasovanja o'], 'did not vote': ['BREZ GLASU na glasovanju o', 'BREZ GLASU na glasovanju o']};
const ASKED = {question: ['Zastavil vprašanje', 'Zastavila vprašanje'], initiative: ['Podal pobudo', 'Podala pobudo'], unknown: ['Odprl temo:', 'Odprla temo:']};
function eventHtml(e, p) {
  const g = form(p) === 'f' ? 1 : 0;
  let icon = '', motion;
  if (ASKED[e.type]) {
    icon = 'parlaicon-vprasanje';
    const link = safeUrl(e.url);
    motion = `${ASKED[e.type][g]} ${link ? `<a href="${esc(link)}" class="funblue-light-hover" target="_blank" rel="noopener">${esc(e.title)}</a>` : `<strong>${esc(e.title)}</strong>`}`;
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
    const st = {items: d.results || [], page: 1, count: d.count ?? 0, busy: false}, p = d.person || me;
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
      get(`/person/${name}/?id=${id}&page=${page}`).then(r => { if (r?.page === page) st.items.push(...(r.results || [])); }, () => { st.page--; })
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
  const p = d.person || me, f = form(p);
  const LABEL = {present: f === 'f' ? 'Prisotna' : 'Prisoten', absent: f === 'f' ? 'Odsotna' : 'Odsoten', noMandate: 'Brez mandata', noData: 'Brez podatka'};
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
  front.innerHTML = `<div class="prisotnost-chart"><svg viewBox="0,0,${W},${H}" role="img" aria-label="${esc(CARDS['person/monthly-vote-attendance'].title)}">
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

/* ---------- primerjava: poslanec, povprečje, največ (ScoreAvgMax.vue, PersonPin.vue) ---------- */
function scoreCard({percent = false, noData = 'Brez podatka'} = {}) {
  return (front, d) => {
    const r = d.results || {}, p = d.person || me, max = r.maximum?.score ?? 0;
    if (!max || max <= 0) { front.innerHTML = empty('Brez zadetkov.', true); return; }
    const fmt = v => number(v, {percent}), score = r.score ?? 0;
    const bar = (value, cls, width, inner) => `<div class="progress smallbar"><div aria-valuenow="${value}" style="width:${width}%;" class="progress-bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span class="sr-only">${value}%</span>${inner}</div></div>`;
    const pin = m => `<div class="personpin-container"><div class="personpin-tooltip">${esc(personName(m))}</div><a href="${url.member(m.slug)}" style="background-image:url('${esc(portrait(m))}');border:${esc(border(m))};" class="avgminimg img-circle" aria-label="${esc(personName(m))}"></a></div>`;
    front.innerHTML = `<div class="card-content-front"><div class="progress_flex">
      <div class="column-title progress_title"><div class="me_poslanec"><div class="poslanec_title">${esc(personName(p))}</div></div><div class="other_poslanec"><div class="poslanec_title">Povprečje</div></div><div class="other_poslanec"><div class="poslanec_title">Največ</div></div></div>
      <div class="column-bar progress_bar"><div class="me_poslanec">${r.score != null ? bar(score, 'this', score / max * 100, `<div class="progress_number">${fmt(score)}</div>`) : `<div class="progress smallbar"><div class="no-data">${noData}</div></div>`}</div>
        <div class="other_poslanec">${bar(r.average, 'other', r.average / max * 100, `<div class="progress_number">${fmt(r.average)}</div>`)}</div>
        <div class="other_poslanec">${bar(max, 'other', 100, (r.maximum.members || []).map(pin).join(''))}</div></div>
      <div class="column-number"><div class="me_poslanec"><div class="progress_number invisible">&nbsp;</div></div><div class="other_poslanec"><div class="progress_number invisible">&nbsp;</div></div><div class="other_poslanec"><div class="progress_number">${fmt(max)}</div></div></div>
    </div></div>`;
    const tipOf = e => e.target.closest?.('.avgminimg')?.previousElementSibling;
    ['mouseover', 'focusin'].forEach(ev => front.addEventListener(ev, e => tipOf(e)?.classList.add('visible')));
    ['mouseout', 'focusout'].forEach(ev => front.addEventListener(ev, e => tipOf(e)?.classList.remove('visible')));
  };
}

/* ---------- Članstva (MembershipList.vue) ---------- */
function renderMemberships(front, d) {
  const results = d.results || [], p = d.person || me, g = form(p) === 'f' ? 1 : 0;
  const grouped = groupBy(results, m => m.role || 'member');
  const FIRST = ['leader', 'president', 'deputy', 'member'];
  const order = FIRST.filter(r => grouped.has(r)).concat([...grouped.keys()].filter(r => !FIRST.includes(r)));
  const label = role => ROLES[role.toLowerCase().replaceAll(' ', '-')]?.[g] ?? role;
  front.innerHTML = `<div class="scroll-shadow-top"><div class="membership-list date-list">${results.length ? `<div>${order.map(role => `<div><div class="date">${esc(label(role))}</div><div class="membership-items">${
    grouped.get(role).map(m => `<div class="membership-item">${esc(m?.organization?.name)}</div>`).join('')}</div></div>`).join('')}</div>` : empty('Brez zadetkov.', true)}</div></div>`;
  scroller(front.querySelector('.membership-list'));
}

/* ---------- Glasovanja (Glasovanja.vue, Ballot.vue) ---------- */
const VOTED = {'for': ['ZA', 'ZA'], against: ['PROTI', 'PROTI'], abstain: ['Vzdržan', 'Vzdržana'], absent: ['Odsoten', 'Odsotna'], 'did not vote': ['Brez glasu', 'Brez glasu']};
function renderVotes(front, d) {
  const p = d.person || me, g = form(p) === 'f' ? 1 : 0;
  const st = {items: d.results?.ballots || [], count: d['ballots:count'] ?? 0, page: 1, text: '', busy: false, req: 0};
  const options = [{id: 'for', color: 'for', label: 'Za'}, {id: 'against', color: 'against', label: 'Proti'}, {id: 'abstain', color: 'abstain', label: 'Vzdržan'}, {id: 'absent', color: 'absent', label: 'Odsoten'}];
  if ((d.results?.all_options?.['did not vote'] ?? 0) > 0) options.push({id: 'did not vote', color: 'did-not-vote', label: 'Brez glasu'});
  front.innerHTML = `<div class="votes-list"><div class="filters">
      <div class="filter text-filter"><div class="filter-label">Išči po naslovu</div><input placeholder="" class="search-field search-field--has-icon" type="text" aria-label="Išči po naslovu"></div>
      <div class="filter" style="flex:1;"></div>
      <div class="filter buttons-filter">${options.map(o => `<div role="button" tabindex="0" aria-pressed="false" class="striped-button ${o.color}" data-option="${o.id}"><div class="stripe"></div><div class="small-text is-uppercase">${o.label}</div></div>`).join('')}</div></div>
    <div class="scroll-shadow-top"><div class="votes-list-shadow has-filters date-list"></div>${LOADER}</div></div>`;
  const list = front.querySelector('.votes-list-shadow'), loader = front.querySelector('.nalagalnik__wrapper'), shadow = front.querySelector('.scroll-shadow-top');
  const path = () => { const sel = options.filter(o => o.selected).map(o => o.id);
    return `/person/votes/?id=${id}&ballots:page=${st.page}&text=${encodeURIComponent(st.text)}${sel.length ? `&options=${encodeURIComponent(sel.join(','))}` : ''}`; };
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
function peopleCard(most) {
  return (front, d) => {
    const people = (d.results || []).slice().sort((a, b) => most ? b.value - a.value : a.value - b.value);
    if (!people.length) { front.innerHTML = empty('Brez zadetkov.'); return; }
    front.innerHTML = `<div class="scroll-shadow-top"><div class="person-list-shadow"><ul class="person-list">${people.map(({person: m, value}) => { const link = url.member(m.slug);
      return `<li class="person"><a href="${link}" class="portrait column" tabindex="-1"><img src="${esc(portrait(m))}" style="border:${esc(border(m))};" alt="" loading="lazy"></a>` +
        `<div class="column name"><div class="person-name"><a href="${link}" class="funblue-light-hover">${esc(personName(m))}</a></div><div class="person-party">${partyLink(m)}</div></div>` +
        `<div class="column large-number">${number(value, {precision: 2, percent: true})}</div></li>`; }).join('')}</ul></div></div>`;
    scroller(front.querySelector('.person-list-shadow'));
  };
}

/* ---------- Govori (Govori.vue, Govor.vue) ---------- */
function renderSpeeches(front, d) {
  const st = {items: d.results || [], count: d.count ?? 0, page: 1, text: '', busy: false, req: 0};
  /* meseci od začetka mandata do danes, najnovejši prvi (generateMonths.js) */
  const begin = new Date(d.mandate?.beginning || '2010-01-01T00:00:00Z'), now = new Date(), months = [];
  for (let y = begin.getFullYear(); y <= now.getFullYear(); y++)
    for (let m = y === begin.getFullYear() ? begin.getMonth() + 1 : 1; m <= (y === now.getFullYear() ? now.getMonth() + 1 : 12); m++) months.push({id: `${y}-${m}`, label: `${MONTHS[m - 1]} ${y}`, selected: false});
  months.reverse();
  front.innerHTML = `<div class="filters">
      <div class="filter text-filter"><div class="filter-label">Išči po vsebini govorov</div><input placeholder="" class="search-field search-field--has-icon" type="text" aria-label="Išči po vsebini govorov"></div>
      <div class="filter"><div class="filter-label">Časovno obdobje</div><div class="search-dropdown"></div></div></div>
    <div class="speeches"><div class="scroll-shadow-top"><div class="speeches-list-shadow has-filters"></div>${LOADER}</div></div>`;
  const list = front.querySelector('.speeches-list-shadow'), loader = front.querySelector('.nalagalnik__wrapper'), shadow = front.querySelector('.scroll-shadow-top');
  const path = () => `/person/speeches/?id=${id}&months=${months.filter(m => m.selected).map(m => m.id).join(',')}&text=${encodeURIComponent(st.text)}&page=${st.page}`;
  /* vsebina je lahko okrnjena in ima ob iskanju označene zadetke (<em>) */
  const content = s => esc(s).replace(/&lt;(\/?)em&gt;/g, '<$1em>');
  const speech = sp => { const m = sp.person || {}, link = m.slug ? url.member(m.slug) : '#';
    return `<li class="person-speech"><div class="person-container"><a href="${link}" class="portrait" tabindex="-1"><img src="${esc(portrait(m))}" style="border:${esc(border(m))};" alt=""></a>` +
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
  PM.dropdown(front.querySelector('.search-dropdown'), {items: months, placeholder: 'Celoten mandat', label: 'Časovno obdobje', onChange: search, alphabetise: false});
  let timer;
  front.querySelector('.search-field').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { st.text = e.target.value; search(); }, 750); });
  scroller(list, more);
  draw();
}

/* ---------- Besede, ki jo/ga zaznamujejo (person/tfidf, BarChart.vue) ---------- */
function renderTfidf(front, d) {
  const top = (d.results || []).slice().sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, 10);
  if (!top.length) { front.innerHTML = empty('Brez zadetkov.'); return; }
  const rows = top.map(t => ({label: t.token, value: Math.round(t.value * 5000)})), max = Math.max(...rows.map(r => r.value));
  front.innerHTML = `<div class="word-list"><div class="column-label">${rows.map(r => `<div class="column chart-label"><div class="label-container"><a href="${url.search(r.label)}" class="funblue-light-hover">${esc(r.label)}</a></div></div>`).join('')}</div>` +
    `<div class="column-bar">${rows.map(r => `<div class="column chart"><div class="progress hugebar"><div style="width:${max > 0 ? r.value / max * 100 : 0}%;" class="progress-bar funblue"></div></div></div>`).join('')}</div></div>`;
}

/* ---------- nalaganje ---------- */
async function main() {
  const fail = text => { $('cards').innerHTML = `<div class="col-md-12"><div class="state">${text}</div></div>`; $('m-name').textContent = 'Poslanec'; };
  if (!Number.isFinite(id)) { fail('Manjka oznaka poslanca.'); return; }
  mandate = await PM.mandate();
  let basic;
  try { basic = await get(`/person/basic-information/?id=${id}`); }
  catch (e) { fail(['400', '404'].includes(e?.message) ? 'Tega poslanca ni v izbranem sklicu.' : 'Podatkov ni bilo mogoče naložiti. <button type="button" onclick="location.reload()">Poskusi znova</button>'); return; }
  if (!basic?.person?.slug) { fail('Tega poslanca ni v izbranem sklicu.'); return; }
  me = basic.person;
  header(me);
  const noExport = {buttons: ['share', 'embed', 'info']}, half = {half: true, cls: 'score-avg-max'};
  if (tab === 'pregled') {
    add(6, 'basic-information', {cls: 'person-basic-information'}, () => Promise.resolve(basic), renderBasic);
    add(6, 'recent-activity', {cls: 'question-list', ...noExport}, card('recent-activity'), eventList('recent-activity', e => e?.start_time || e?.vote?.timestamp || e?.timestamp));
    add(12, 'monthly-vote-attendance', {}, card('monthly-vote-attendance'), renderAttendanceChart);
    add(6, 'questions', {cls: 'question-list'}, card('questions'), eventList('questions', e => e?.timestamp));
    add(6, 'number-of-questions', half, card('number-of-questions'), scoreCard());
    add(6, 'vote-attendance', half, card('vote-attendance'), scoreCard({percent: true}));
    add(6, 'memberships', {half: true, cls: 'person-memberships'}, card('memberships'), renderMemberships);
  } else if (tab === 'glasovanja') {
    add(12, 'votes', {cls: 'person-votes'}, card('votes'), renderVotes);
    add(6, 'most-votes-in-common', {cls: 'votes-in-common'}, card('most-votes-in-common'), peopleCard(true));
    add(6, 'least-votes-in-common', {cls: 'votes-in-common'}, card('least-votes-in-common'), peopleCard(false));
    add(6, 'agreement-with-group', half, card('agreement-with-group'), scoreCard({percent: true, noData: 'Trenutno nima poslanske skupine'}));
  } else {
    add(12, 'speeches', {cls: 'person-speeches', ...noExport}, card('speeches'), renderSpeeches);
    add(6, 'tfidf', {cls: 'person-tfidf'}, card('tfidf'), renderTfidf);
    add(6, 'number-of-spoken-words', half, card('number-of-spoken-words'), scoreCard());
    add(6, 'average-number-of-speeches-per-session', half, card('average-number-of-speeches-per-session'), scoreCard());
  }
}
main();
})();
