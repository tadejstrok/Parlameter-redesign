/* Stran poslanske skupine: skupina.html?id=<slug>[&zavihek=pregled|glasovanja|govori]
   Kopija parlameter.si/poslanska-skupina/:slug (parlasite: views/poslanska-skupina/*.ejs; parlacards: cards/group/*,
   _components/PersonWithPosition.vue). Kartice, ki jih ima tudi poslanec, so v assets/profil.js. */
(() => {
const {$, esc, get, url, personName} = PM;
const {portrait, border, safeUrl, shortenEmail, scroller, LOADER, eventList, renderAttendanceChart, scoreCard, renderVotes, peopleCard, renderSpeeches, renderTfidf} = PM.profil;
const q = new URLSearchParams(location.search);
const slug = q.get('id') || '', id = parseInt(slug, 10);
const TABS = {pregled: 'Pregled', glasovanja: 'Glasovanja', govori: 'Govori'};
const tab = TABS[q.get('zavihek')] ? q.get('zavihek') : 'pregled';
/* naslovi in pojasnila kartic (prevodi parlameter.si) */
const CARDS = {
  "group/basic-information": {"title": "Osnovne informacije", "info": "<h1>Pregled osnovnih informacij o izbrani poslanski skupini.</h1>\n<p>Vsebine za to kartico pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a> in od služb za odnose z javnostmi posameznih poslanskih skupin, manjkajoče podatke pa najdemo na spletu.</p>\n"},
  "group/number-of-questions": {"title": "Št. poslanskih vprašanj in pobud", "info": "<h1>Število poslanskih vprašanj in pobud vseh članic in članov izbrane poslanske skupine v tem mandatu v primerjavi s povprečno in najvišjo vrednostjo.</h1>\n<p>Vprašanja in pobude pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "group/vote-attendance": {"title": "Prisotnost na glasovanjih sej DZ", "info": "<h1>Prisotnost izbrane poslanske skupine na glasovanjih v primerjavi s povprečjem in najvišjo vrednostjo.</h1>\n<p>Preštejemo vse oddane glasove vseh članic in članov izbrane poslanske skupine, nato pa to število delimo s številom vseh glasov, ki bi jih skupina lahko oddala. Rezultat izrazimo v odstotkih in ga primerjamo s povprečjem in najvišjo vrednostjo.</p>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "group/monthly-vote-attendance": {"title": "Prisotnost skozi čas na plenarnih sejah DZ", "info": "<h1>Prisotnost izbrane poslanske skupine na glasovanjih na plenarnih sejah DZ skozi čas.</h1>\n<p>Za vsak mesec posebej preštejemo vse oddane glasove vseh članic in članov izbrane poslanske skupine, nato pa to število delimo s številom vseh glasov, ki bi jih skupina v tistem mesecu lahko oddala. Rezultat izrazimo v odstotkih in ga prikažemo na grafu.</p>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "group/questions": {"title": "Poslanska vprašanja in pobude", "info": "<h1>Izpis vseh poslanskih vprašanj in pobud članic in članov izbrane poslanske skupine v tem mandatu.</h1>\n<p>Vsa vprašanja in pobude razvrstimo po poslanski skupini, zraven pa povemo, katere članice in člani so jih podali ter kaj je bila tema.</p>\n<p>Vprašanja in pobude pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"},
  "group/votes": {"title": "Glasovanja", "info": "<h1>Pregled vseh glasovanj in večinskega glasu izbrane poslanske skupine.</h1>\n<p>Za vsako glasovanje na seji preštejemo vse glasove (ZA, PROTI, VZDRŽANI) ter število poslank in poslancev, ki niso glasovali. Na podlagi najpogostejšega glasu ali odsotnosti nato izpišemo končni rezultat.</p>\n<p>Z iskalnikom lahko iščeš po naslovu glasovanja.</p>\n<p>Nabor glasovanj pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n<p>Za pravilnost rezultatov glasovanja skrbimo po najboljših močeh, a je predvsem pri vzdržanih in odsotnih glasovih ne moremo zagotavljati. Prisotnost poslank in poslancev se na sejah DZ ne preverja na vsakem glasovanju, zato se lahko zgodi, da je bila oseba vzdržana, pa je zaradi manjka podatkov v dokumentu z rezultati glasovanja, ki ga uporabljamo kot vir, na Parlametru ta oseba prikazana kot odsotna (rezultat: ni glasoval oz. glasovala).</p>\n"},
  "group/most-votes-in-common": {"title": "Največkrat glasujejo enako", "info": "<h1>Seznam petih poslank in poslancev, ki najpogosteje glasujejo enako kot večina v izbrani poslanski skupini. Razvrščeni so glede na odstotek ujemanja od največjega proti najmanjšemu.</h1>\n<p>Za vsako glasovanje najprej izračunamo večinski glas poslanske skupine (ZA, PROTI, VZDRŽANI, ODSOTNI), torej tisti glas, za katerega se je odločilo največ njenih članov in članic. Glasovanja, kjer je odsotna celotna poslanska skupina, umaknemo iz analize.</p>\n<p>Nato izračunamo odstotek ujemanja med rezultati glasovanj poslanske skupine in rezultati vseh poslank in poslancev tega sklica DZ. To storimo tako, da število glasovanj, kjer je posamezna oseba glasovala enako kot večina v skupini, delimo s skupnim številom vseh glasovanj, na katerih sta bila prisotna tako oseba kot vsaj ena članica oz. član skupine. Če takšnih glasovanj ni, je ujemanje 0 %.</p>\n"},
  "group/least-votes-in-common": {"title": "Najmanjkrat glasujejo enako", "info": "<h1>Seznam petih poslank in poslancev, ki najmanjkrat glasujejo enako kot večina v izbrani poslanski skupini. Razvrščeni so glede na odstotek ujemanja od najmanjšega proti največjemu.</h1>\n<p>Za vsako glasovanje najprej izračunamo večinski glas poslanske skupine (ZA, PROTI, VZDRŽANI, ODSOTNI), torej tisti glas, za katerega se je odločilo največ njenih članov in članic. Glasovanja, kjer je odsotna celotna poslanska skupina, umaknemo iz analize.</p>\n<p>Nato izračunamo odstotek ujemanja med rezultati glasovanj poslanske skupine in rezultati vseh poslank in poslancev tega sklica DZ. To storimo tako, da število glasovanj, kjer je posamezna oseba glasovala enako kot večina v skupini, delimo s skupnim številom vseh glasovanj, na katerih sta bila prisotna tako oseba kot vsaj ena članica oz. član skupine. Če takšnih glasovanj ni, je ujemanje 0 %.</p>\n"},
  "group/agreement-with-group": {"title": "Ujemanje s poslansko skupino", "info": "<h1>Seznam članic in članov izbrane poslanske skupine, razvrščen glede na to, kako pogosto glasujejo enako kot večina v poslanski skupini. Večja kot je vrednost, večje je ujemanje.</h1>\n<p>Za vsako glasovanje najprej izračunamo večinski glas izbrane poslanske skupine (ZA, PROTI, VZDRŽANI, ODSOTNI), torej tisti glas, za katerega se je odločilo največ njenih članov in članic.</p>\n<p>Nato za vsako osebo izračunamo odstotek ujemanja tako, da število glasovanj, na katerih je glasovala enako kot večinski glas, delimo s skupnim številom vseh glasovanj. Višji kot je prikazan odstotek, večje je ujemanje članice ali člana z lastno poslansko skupino.</p>\n<p>Rezultati so na seznamu razvrščeni od največjega ujemanja proti najmanjšemu.</p>\n"},
  "group/unity": {"title": "Enotnost glasovanj", "info": "<h1>Enotnost izbrane poslanske skupine na glasovanjih v primerjavi s povprečno in najvišjo stopnjo enotnosti med vsemi poslanskimi skupinami.</h1>\n<p>Pri vsakem glasovanju za vsako poslansko skupino najprej izračunamo, koliko članic in članov je oddalo katero glasovnico (ZA, PROTI, VZDRŽANI, ODSOTNI). Nato izračunamo odstotek tistih, ki so glasovali za večinsko izbiro. Tako dobimo mero enotnosti oz. odstotek poslank in poslancev, ki so se strinjali z večinskim glasom.</p>\n<p>Na podlagi rezultatov individualnih glasovanj izračunamo povprečni odstotek strinjanja, ki ga prikažemo v kartici.</p>\n"},
  "group/speeches": {"title": "Govori", "info": "<h1>Seznam vseh govorov članic in članov izbrane poslanske skupine v tem mandatu, razvrščenih po datumu.</h1>\n<p>Na seznam dodamo povezave do vseh govorov članic in članov izbrane poslanske skupine, ki jih pridobivamo iz transkriptov sej na spletnem mestu <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>. Z iskalnikom lahko iščeš po vsebini govorov, s filtrom pa omejiš prikaz na izbrano časovno obdobje.</p>\n"},
  "group/tfidf": {"title": "Besede, ki jih zaznamujejo", "info": "<h1>Izpis 10 besed in besednih zvez, ki jih izbrana poslanska skupina uporablja pogosteje kot ostale poslanske skupine.</h1>\n<p>Analizo izvajamo po statistiki <a href=\"https://en.wikipedia.org/wiki/Tf-idf\" target=\"_blank\" rel=\"noopener\">tf-idf</a>. Iz analize umikamo t. i. <em>stopwords</em>, torej tiste besede, ki se pojavljajo zelo pogosto in zato izgubijo svojo reprezentativnost (npr. povedati, napisati, bistvo …), ali pa same zase ne nosijo nobenega pomena (npr. vezniki, mašila …). Seznam teh besed je dostopen <a href=\"https://github.com/danesjenovdan/parladata/commit/3f6ee924ddd33ce71f392fefa4dde9c4fe64f82a\" target=\"_blank\" rel=\"noopener\">tukaj</a>.</p>\n<p>Osnovo analize (korpus) predstavljajo vsi govori vseh poslank in poslancev, dokument pa vsi govori članic in članov te poslanske skupine. Zaradi majhnega števila izgovorjenih besed in umika stopwords se lahko pri nekaterih poslanskih skupinah prikaže manj kot 10 rezultatov.</p>\n"}
};
let mandate = 4;

/* ---------- glava (parlasite: views/poslanska-skupina/_header.ejs) ---------- */
function header(g) {
  document.title = `${TABS[tab]} - ${g.name} – Parlameter`;
  $('g-logo').style.backgroundColor = g.color || '#333';
  $('g-name').textContent = g.name || '';
  $('g-coalition').innerHTML = g.is_in_coalition ? 'koalicija' : '&nbsp;';
  const item = (t, icon) => `<li><a href="${url.partyTab(g.slug, t)}" class="${t === tab ? 'active' : ''} nav-icon nav-icon-${icon}"${t === tab ? ' aria-current="page"' : ''}>${TABS[t]}</a></li>`;
  $('g-menu').innerHTML = item('pregled', 'overview') + item('glasovanja', 'votings') + item('govori', 'speeches');
}

/* ---------- kartica v mreži ---------- */
function add(cols, name, opts, load, render) {
  const slot = document.createElement('div');
  slot.className = `col-md-${cols}`;
  $('cards').appendChild(slot);
  const c = CARDS[`group/${name}`];
  return PM.run(slot, {name: `group/${name}`, id, title: c.title, info: c.info, mandate, buttons: ['export', 'share', 'embed', 'info'], ...opts}, load, render);
}
const card = name => () => get(`/group/${name}/?id=${id}`);

/* ---------- Osnovne informacije (group/basic-information, PersonWithPosition.vue) ---------- */
function renderBasic(front, d) {
  const r = d.results || {}, st = {shown: (r.members || []).length, count: d['members:count'] ?? 0, page: 1, busy: false};
  /* naziv člana je na izvirniku vedno v moški obliki (prevod »member«) */
  const ROLE = {president: () => 'Vodja poslanske skupine', deputy: p => p.preferred_pronoun === 'she' ? 'Namestnica' : 'Namestnik', member: () => 'Član'};
  const person = role => p => { const link = url.member(p.slug), name = esc(personName(p));
    return `<div class="verticalmember"><div class="row"><a href="${link}" title="${name}" tabindex="-1"><img src="${esc(portrait(p))}" class="img-circle img-responsive" style="border:${esc(border(p))};" alt="" loading="lazy"></a>` +
      `<div class="member_data"><h3><a href="${link}" class="funblue-light-hover">${name}</a></h3><h4>${ROLE[role](p)}</h4></div></div></div>`; };
  const row = (icon, body, cls = 'bordertop') => `<div class="row"><div class="parlaicon-container${icon ? '' : ' parlaicon-top'}">${icon ? `<span class="parlaicon parlaicon-${icon}" aria-hidden="true"></span>` : ''}</div><div class="${cls}">${body}</div></div>`;
  const emails = (r.email || '').split(';').map(e => e.trim()).filter(Boolean);
  const nets = (r.social_networks || []).filter(n => safeUrl(n?.url));
  front.innerHTML = `<div class="scroll-shadow-top"><div class="poslanec osnovne-informacije-poslanca">${
    r.presidents?.length ? row('vodja', r.presidents.map(person('president')).join('')) : ''}${
    r.deputies?.length ? row('namestnik', r.deputies.map(person('deputy')).join('')) : ''}${
    emails.length ? row('kontakt', `<span class="key"><span>Kontakt</span>: ${emails.map(e => `<a href="mailto:${esc(e)}" target="_blank" class="funblue-light-hover">${esc(shortenEmail(e))}</a>`).join(', ')}</span>`, 'bordertop0 contact-container') : ''}${
    nets.length ? row('omrezja', `<span class="key"><span>Družbena omrežja</span>: ${nets.map(n => `<a href="${esc(n.url)}" class="socialicon-container" target="_blank" rel="noopener" aria-label="${esc(n.type || '')}"><div class="parlaicon parlaicon-${esc(n.type || '')}"></div></a>`).join('')}</span>`) : ''}${
    row('sedezi', `<span class="key"><span>Število poslanskih sedežev</span>: <strong>${esc(r.number_of_members ?? '')}</strong></span>`)}${
    r.members?.length ? row('', r.members.map(person('member')).join('')) : ''
  }</div>${LOADER}</div>`;
  const list = front.querySelector('.osnovne-informacije-poslanca'), loader = front.querySelector('.nalagalnik__wrapper');
  /* člani se nalagajo po straneh ob drsenju (members:page); vrstica članov je zadnja */
  const more = () => {
    if (st.busy || st.shown >= st.count) return;
    st.busy = true; loader.hidden = false;
    const page = ++st.page;
    get(`/group/basic-information/?id=${id}&members:page=${page}`).then(x => {
      if (x?.['members:page'] !== page) return;
      const added = x.results?.members || []; st.shown += added.length;
      list.lastElementChild.lastElementChild.insertAdjacentHTML('beforeend', added.map(person('member')).join(''));
    }, () => { st.page--; }).then(() => { st.busy = false; loader.hidden = true; });
  };
  scroller(list, more);
}

/* ---------- nalaganje ---------- */
async function main() {
  const fail = text => { $('cards').innerHTML = `<div class="col-md-12"><div class="state">${text}</div></div>`; $('g-name').textContent = 'Poslanska skupina'; };
  if (!Number.isFinite(id)) { fail('Manjka oznaka poslanske skupine.'); return; }
  mandate = await PM.mandate();
  let basic;
  try { basic = await get(`/group/basic-information/?id=${id}`); }
  catch (e) { fail(['400', '404'].includes(e?.message) ? 'Te poslanske skupine ni v izbranem sklicu.' : 'Podatkov ni bilo mogoče naložiti. <button type="button" onclick="location.reload()">Poskusi znova</button>'); return; }
  if (!basic?.group?.slug) { fail('Te poslanske skupine ni v izbranem sklicu.'); return; }
  PM.profil.init({kind: 'group', id, me: basic.group});
  header(basic.group);
  const noExport = {buttons: ['share', 'embed', 'info']}, half = {half: true, cls: 'score-avg-max'};
  if (tab === 'pregled') {
    add(6, 'basic-information', {cls: 'group-basic-information'}, () => Promise.resolve(basic), renderBasic);
    add(6, 'number-of-questions', half, card('number-of-questions'), scoreCard());
    add(6, 'vote-attendance', half, card('vote-attendance'), scoreCard({percent: true}));
    add(12, 'monthly-vote-attendance', {}, card('monthly-vote-attendance'), renderAttendanceChart);
    add(12, 'questions', {cls: 'question-list', ...noExport}, card('questions'), eventList('questions', e => e?.timestamp));
  } else if (tab === 'glasovanja') {
    add(12, 'votes', {cls: 'person-votes'}, card('votes'), renderVotes);
    add(6, 'most-votes-in-common', {cls: 'votes-in-common'}, card('most-votes-in-common'), peopleCard(true));
    add(6, 'least-votes-in-common', {cls: 'votes-in-common'}, card('least-votes-in-common'), peopleCard(false));
    add(6, 'agreement-with-group', {cls: 'votes-in-common'}, card('agreement-with-group'), peopleCard(true, {party: false, precision: 0}));
    add(6, 'unity', half, card('unity'), scoreCard({percent: true, precision: 2}));
  } else {
    add(12, 'speeches', {cls: 'person-speeches', ...noExport}, card('speeches'), renderSpeeches);
    add(6, 'tfidf', {cls: 'person-tfidf'}, card('tfidf'), renderTfidf);
  }
}
main();
})();
