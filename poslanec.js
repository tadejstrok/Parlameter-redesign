/* Stran poslanca: poslanec.html?id=<slug>[&zavihek=pregled|glasovanja|govori]
   Kopija parlameter.si/poslanec/:slug (parlasite: views/poslanec/*.ejs; parlacards: cards/person/*, MembershipList.vue).
   Kartice, ki jih ima tudi poslanska skupina, so v assets/profil.js. */
(() => {
const {$, esc, get, url, empty} = PM;
const {form, portrait, border, safeUrl, groupBy, partyLink, shortenEmail, scroller, eventList, renderAttendanceChart, scoreCard, renderVotes, peopleCard, renderSpeeches, renderTfidf} = PM.profil;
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
let mandate = 4, me = {};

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
  const birth = r.date_of_birth ? new Date().getFullYear() - new Date(r.date_of_birth).getFullYear() : '';
  const nets = (r.social_networks || []).filter(n => safeUrl(n?.url));
  front.innerHTML = `<div class="poslanec osnovne-informacije-poslanca">${
    row('skupina', `<span>Poslanska skupina</span>: ${partyLink(p)}`)}${
    votes ? row('delaza', p.preferred_pronoun === 'she' ? `Prejela <b>${esc(votes)}</b> glasov v okraju <b>${district}</b>` : p.preferred_pronoun === 'he' ? `Prejel <b>${esc(votes)}</b> glasov v okraju <b>${district}</b>` : `Št. glasov: <b>${esc(votes)}</b>, <b>${district}</b>`) : ''}${
    row('mandat', `<span>Število mandatov</span>: <b>${esc(r.number_of_mandates ?? '')}</b>`)}${
    r.previous_occupation ? row('status', `<span>Prejšnje delovno mesto</span>: <b>${esc(r.previous_occupation)}</b>`) : ''}${
    r.education ? row('izobrazba', `<span>Izobrazba</span>: <b>${esc(r.education)}</b>`) : r.education_level ? row('izobrazba', `<span>Stopnja izobrazbe</span>: <b>${esc(r.education_level)}</b>`) : ''}${
    birth ? row('starost', `<span>Starost</span>: <b>${birth} let</b>`) : ''}${
    emails.length ? row('kontakt', `<span>Kontakt</span>: ${emails.map(e => `<a href="mailto:${esc(e)}" target="_blank" class="funblue-light-hover">${esc(shortenEmail(e))}</a>`).join(', ')}`, ' contact-container') : ''}${
    nets.length ? row('omrezja', `<span>Družbena omrežja</span>: ${nets.map(n => `<a href="${esc(n.url)}" class="socialicon-container" target="_blank" rel="noopener" aria-label="${esc(n.type || '')}"><div class="parlaicon parlaicon-${esc(n.type || '')}"></div></a>`).join('')}`) : ''
  }</div>`;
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
  PM.profil.init({kind: 'person', id, me});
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