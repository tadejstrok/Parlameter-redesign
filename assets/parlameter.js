/* Parlameter – skupna koda za vse strani prenove.
   Podatki v živo z data.parlameter.si/v3/cards. Vse je v globalnem objektu PM. */
(() => {
const API = 'https://data.parlameter.si/v3/cards';
/* Sklici. Vsi berejo iz istega API-ja: kartice doma (misc/seats, members, groups) jemljejo oznako doma (house),
   kartice sklica (misc/sessions, legislation, search/*) oznako sklica (id). Končanim sklicem izvirne strani
   (ix., viii., vii.parlameter.si) vsaki kartici dodajo datum konca sklica (date). Izbrani sklic je v naslovu: ?sklic=9 */
const MANDATES = [
  {n: 10, name: '2026–2030', id: 4, house: 590, date: null, site: 'https://parlameter.si'},
  {n: 9, name: '2022–2026', id: 2, house: 137, date: '2026-04-04', site: 'https://ix.parlameter.si'},
  {n: 8, name: '2018–2022', id: 1, house: 1, date: '2022-05-11', site: 'https://viii.parlameter.si'},
  {n: 7, name: '2014–2018', id: 3, house: 293, date: '2018-06-20', site: 'https://vii.parlameter.si'}];
const MANDATE = MANDATES.find(m => String(m.n) === new URLSearchParams(location.search).get('sklic')) || MANDATES[0];
const SITE = MANDATE.site;
const HOUSE = MANDATE.house;
/* notranjim naslovom doda izbrani sklic (pred morebitnim #); trenutni sklic in zunanji naslovi ostanejo nespremenjeni */
const withMandate = (u, m = MANDATE) => {
  if (m === MANDATES[0] || /^[a-z][a-z0-9+.-]*:/i.test(u) || /[?&]sklic=/.test(u)) return u;
  const i = u.indexOf('#'), path = i < 0 ? u : u.slice(0, i), hash = i < 0 ? '' : u.slice(i);
  return `${path}${path.includes('?') ? '&' : '?'}sklic=${m.n}${hash}`;
};

/* ---------- naslovi strani ----------
   Strani, ki jih prenova že ima, vodijo k nam; ostale (še) na parlameter.si. */
const url = {
  home: () => 'index.html',
  legislation: hash => 'zakonodaja.html' + (hash ? '#' + hash : ''),
  law: id => `zakon.html?id=${encodeURIComponent(id)}`,
  sessions: () => 'seje.html',
  /* seja: seja.html brez zavihka odpre privzetega, kot izvirnik */
  session: s => `seja.html?id=${encodeURIComponent(s && typeof s === 'object' ? s.id : s)}`,
  sessionTab: (id, tab) => ['zakonodaja', 'dnevni-red', 'glasovanja', 'transkript', 'zapisnik'].includes(tab) ? `seja.html?id=${encodeURIComponent(id)}&zavihek=${tab}` : `${SITE}/seja/${id}/${tab}`,
  vote: (sid, vid) => `glasovanje.html?id=${encodeURIComponent(vid)}`,
  member: slug => `poslanec.html?id=${encodeURIComponent(slug)}`,
  memberTab: (slug, tab) => `poslanec.html?id=${encodeURIComponent(slug)}` + (tab && tab !== 'pregled' ? `&zavihek=${tab}` : ''),
  party: slug => `skupina.html?id=${encodeURIComponent(slug)}`,
  partyTab: (slug, tab) => `skupina.html?id=${encodeURIComponent(slug)}` + (tab && tab !== 'pregled' ? `&zavihek=${tab}` : ''),
  members: () => 'poslanci.html',
  groups: () => 'skupine.html',
  group: slug => `skupina.html?id=${encodeURIComponent(slug)}`,
  tools: () => `${SITE}/orodja`,
  search: q => 'iskanje.html' + (q ? `?q=${encodeURIComponent(q)}` : ''),
  legal: () => 'pravno-obvestilo.html',
  press: () => 'za-medije.html',
  about: () => 'https://parlameter.org/sl/'
};
Object.keys(url).forEach(k => { const f = url[k]; url[k] = (...a) => withMandate(f(...a)); });

/* ---------- pomožne funkcije ---------- */
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const cache = new Map();
const get = path => {
  if (MANDATE.date && !/[?&]date=/.test(path)) path += `${path.includes('?') ? '&' : '?'}date=${MANDATE.date}`;
  if (!cache.has(path)) cache.set(path, fetch(API + path).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch(e => { cache.delete(path); throw e; }));
  return cache.get(path);
};
const pad = n => String(n).padStart(2, '0');
const fmtDate = (iso, empty = '') => { if (!iso) return empty; const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d}. ${+m}. ${y}`; };
const fmtTime = iso => iso && iso.length > 15 && iso.slice(11, 16) !== '00:00' ? ` ob ${+iso.slice(11, 13)}.${iso.slice(14, 16)}` : '';
/* slovenska množina: f = [ednina, dvojina, 3–4, 5+] */
const plural = (n, f) => { const r = n % 100; return r === 1 ? f[0] : r === 2 ? f[1] : (r === 3 || r === 4) ? f[2] : f[3]; };
const nplural = (n, f) => `${n} ${plural(n, f)}`;
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const skelLi = n => Array.from({length: n}, () => '<li><div class="sk" style="width:40%"></div><div class="sk" style="width:90%"></div><div class="sk" style="width:70%"></div></li>').join('');
function fail(el, retry, tag = 'div') {
  el.innerHTML = `<${tag} class="state">Podatkov ni bilo mogoče naložiti.<button type="button">Poskusi znova</button></${tag}>`;
  el.querySelector('button').onclick = retry;
}
function stamp(el) {
  const now = new Date();
  if (el) el.textContent = `Podatki v živo z data.parlameter.si · naloženo ${now.getDate()}. ${now.getMonth() + 1}. ${now.getFullYear()} ob ${now.getHours()}.${pad(now.getMinutes())}`;
}

/* sklic: sestava DZ in opis mandata (enkrat na stran) */
let seatsP;
const seats = () => seatsP || (seatsP = get(`/misc/seats/?id=${HOUSE}`).then(d => {
  const p = $('period'); if (p && d.mandate?.description) p.title = d.mandate.description;
  return d;
}));
/* oznaka mandata je znana iz tabele sklicev: strani zato ne čakajo na misc/seats, preden začnejo nalagati svoje podatke */
const mandate = () => MANDATE.id ? Promise.resolve(MANDATE.id) : seats().then(d => d.mandate?.id, () => undefined);

/* ---------- postopek in faze ---------- */
const PROC = {redni: 'Redni postopek', 'skrajšani': 'Skrajšani postopek', nujni: 'Nujni postopek', enofazni: 'Enofazni postopek', ratifikacija: 'Ratifikacija'};
/* Barva pomeni status zakona, enako kot gumbi filtra na seznamu zakonodaje: siva = v obravnavi, modra = sprejet, rdeča = zavrnjen.
   status: [ime, barva napisa, barva prehojene poti v sledi] */
const STATUS = {in_procedure: ['V obravnavi', '#4a4f54', '#5f6368'], enacted: ['Sprejet', '#0a6f9c', '#0a7db3'], rejected: ['Zavrnjen', '#b52a12', '#5f6368']};
/* Faza postopka -> stalno mesto v sledi (postopek | 1 | mdt | dz | 3 | konec); neznane faze vrnejo null. */
function phaseKey(name) {
  const n = (name || '').toLowerCase();
  if (n.startsWith('obravnava postopka')) return 'postopek';
  if (n.startsWith('prva obravnava')) return '1';
  if (n.startsWith('tretja obravnava')) return '3';
  if (n.startsWith('sprejet') || n.startsWith('konec')) return 'konec';
  if (n.includes('obravnava') && /\bmdt\b/.test(n)) return 'mdt';
  if (n.includes('obravnava') && /\bdz\b/.test(n)) return 'dz';
  return null;
}
/* mesto: [kratko ime, dolgo ime, tožilnik za »Čaka na …«] */
const PHASE = {
  postopek: ['Postopek', 'Odločitev o postopku', 'odločitev o postopku'],
  1: ['1. obr.', 'Prva obravnava', 'prvo obravnavo'],
  mdt: ['Odbor', 'Obravnava na odboru', 'odbor'],
  dz: ['Seja DZ', 'Obravnava v DZ', 'sejo DZ'],
  3: ['3. obr.', 'Tretja obravnava', 'tretjo obravnavo'],
  konec: ['Odločitev', 'Odločitev', 'odločitev']
};
const PHASE_ORDER = ['postopek', '1', 'mdt', 'dz', '3', 'konec'];
/* stalna mesta po vrsti postopka; faza brez zapisa, ki leži pred že opravljeno fazo, se izpusti (glej stepper) */
const TEMPLATE = {
  redni: ['1', 'mdt', 'dz', '3', 'konec'],
  'skrajšani': ['postopek', 'mdt', 'dz', '3', 'konec'],
  nujni: ['postopek', 'mdt', 'dz', '3', 'konec'],
  enofazni: ['mdt', 'dz', 'konec'],
  ratifikacija: ['mdt', 'dz', 'konec']
};
const ICON = {
  done: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="currentColor"/><path d="M5 9.4l2.6 2.4L13 6.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  future: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="#fff" stroke="#bdbdbd" stroke-width="2"/></svg>',
  rejected: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#d9381e"/><path d="M6 6l6 6M12 6l-6 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
};
ICON.next = ICON.future; // faza, na katero se čaka, ni pobarvana: pobarvana je le črta do nje
/* opravljena faza je v barvi statusa (currentColor); napredek kaže oblika: poln krog s kljukico, prazen krog, črtkan krog, križec */
const WORD = {done: 'opravljena', next: 'naslednja faza', future: 'še ni na vrsti', rejected: 'postopek se je ustavil'};

/** Indikator faz (zakonodajna sled). status: in_procedure | enacted | rejected; proc: odgovor legislation/procedure.
    Mala različica (seznami): nad krogi stavek o naslednjem koraku, krogi brez napisov (ime faze je v title in aria-label),
    pod njimi vrsta postopka in v oklepaju zaporedna številka koraka, npr. »Enofazni postopek (2/2)«. opts.big: velika različica s polnimi imeni faz in datumi;
    opts.head: pokaži vrstici nad in pod krogi. */
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
function stepper(status, proc, opts = {}) {
  const {big = false, head = true} = opts;
  const cons = proc.considerations || [], fut = proc.future_considerations || [];
  const ts = c => (c.timestamp || '').slice(0, 10);
  const byKey = new Map(), extra = [];
  cons.forEach(c => {
    const k = phaseKey(c.name);
    if (!k) extra.push(c); else if (!byKey.has(k) || ts(c) >= ts(byKey.get(k))) byKey.set(k, c);
  });
  const tpl = TEMPLATE[proc.procedure_type];
  const keys = PHASE_ORDER.filter(k => byKey.has(k) || (tpl ? tpl.includes(k) : fut.some(f => phaseKey(f.name) === k)));
  let items = keys.map(key => ({key, c: byKey.get(key)}));
  /* opravljene faze, ki jih ne poznamo, gredo na svoje mesto po datumu */
  extra.sort((a, b) => (ts(a) || '9999').localeCompare(ts(b) || '9999')).forEach(c => {
    let at = 0;
    items.forEach((it, i) => { if (it.c && (ts(it.c) || '9999') <= (ts(c) || '9999')) at = i + 1; });
    items.splice(at, 0, {key: null, c});
  });
  if (!tpl) fut.filter(f => !phaseKey(f.name)).forEach(f => items.push({key: null, name: f.name}));
  if (!items.length) items.push({key: null, name: 'obravnava'});
  const final = items.find(it => it.key === 'konec');
  if (status === 'enacted' && final && !final.c) final.c = {name: 'sprejet predlog'};
  const lastDone = () => items.reduce((l, it, i) => it.c ? i : l, -1);
  let last = lastDone();
  /* Faza brez zapisa pred že opravljeno fazo ni bila »preskočena«: akt je v postopku ni imel (sklepi o imenovanjih, interpelacije
     in poročila preiskovalnih komisij gredo naravnost na sejo DZ; API pri enofaznem postopku predvidenih faz ne pove). Zato jo izpustimo. */
  items = items.filter((it, i) => it.c || i > last); last = lastDone();
  const ended = final && final.c;
  const kind = i => items[i].c ? (status === 'rejected' && i === last ? 'rejected' : 'done')
    : status === 'in_procedure' && i === last + 1 ? 'next' : 'future';
  const path = (STATUS[status] || STATUS.in_procedure)[2];
  const line = k => k === 'future' ? '#dadada' : path; // tudi do zavrnjene faze je črta v barvi poti, rdeča je le pika
  const full = it => it.c ? it.c.name : it.key ? PHASE[it.key][1] : it.name;
  const label = (it, k) => {
    if (it.key === 'konec') return k === 'done' ? (/^konec/i.test(it.c.name) ? (big ? 'Konec postopka' : 'Konec') : 'Sprejet') : k === 'rejected' ? 'Zavrnjen' : 'Odločitev';
    if (it.key) return PHASE[it.key][big ? 1 : 0];
    const n = full(it).replace(/ - (redni|skrajšani|nujni) postopek$/i, '');
    return !big && /referendum/i.test(n) ? 'Referendum' : cap(n);
  };
  const n = items.length;
  const lis = items.map((it, i) => {
    const k = kind(i), d = it.c && it.c.timestamp ? fmtDate(it.c.timestamp) : '';
    const sub = big && d ? d : '';
    return `<li title="${esc(full(it))}" aria-label="${esc(full(it))}${d ? ', ' + d : ''} – ${WORD[k]}"><div class="dot" style="color:${path}">` +
      (i ? `<span class="ln ln-a" style="background:${line(k)}"></span>` : '') +
      (i < n - 1 ? `<span class="ln ln-b" style="background:${line(kind(i + 1))}"></span>` : '') +
      `${ICON[k]}</div>` + (big ? `<small style="color:${k === 'future' ? '#6e6e6e' : k === 'rejected' ? '#b52a12' : '#222'};font-weight:${k === 'rejected' ? 700 : 400}">${esc(label(it, k))}` +
      `${sub ? `<span class="when">${sub}</span>` : ''}</small>` : '') + '</li>';
  }).join('');
  let [lbl, col] = STATUS[status] || STATUS.in_procedure;
  if (status === 'in_procedure') {
    const nx = items[last + 1];
    /* sled ima že zadnjo fazo, status pa še ne: verjamemo sledi */
    if (ended) lbl = /^konec/i.test(final.c.name) ? 'Postopek končan' : 'Sprejet v DZ';
    else if (nx && nx.key) lbl = 'Čaka na ' + PHASE[nx.key][2];
  }
  const procName = esc(PROC[proc.procedure_type] || cap(proc.procedure_type || ''));
  if (big) return (head ? `<div class="stp-h"><b style="color:${col}">${lbl}</b><span>${procName}</span></div>` : '') +
    `<ol class="stp big" aria-label="Faze postopka: ${lbl}">${lis}</ol>`;
  /* korak, pri katerem je predlog: v obravnavi naslednja faza, zavrnjen faza zavrnitve, sprejet zadnja */
  const at = status === 'in_procedure' ? (ended ? n : Math.min(last + 2, n)) : status === 'rejected' ? last + 1 : n;
  const step = `${at}/${n}`;
  return (head ? `<div class="stp-h"><b style="color:${col}">${lbl}</b></div>` : '') +
    `<ol class="stp" aria-label="Faze postopka: ${lbl}">${lis}</ol>` +
    (head ? `<div class="stp-f">${procName ? `${procName} (${step})` : step}</div>` : '');
}

/* Zakonodajna sled v seznamih zakonov: celica se izriše takoj, postopek (legislation/procedure) se naloži naknadno.
   fallback: vsebina celice, kadar zakon nima podatkov o postopku ali ima status, ki ga sled ne pozna. */
const trailCache = new Map();
const trailHtml = (id, status) => { const p = trailCache.get(id); return p && p.considerations && STATUS[status] ? stepper(status, p) : ''; };
function trail(law, fallback = '') {
  const id = law.id, st = law.status === 'adopted' ? 'enacted' : law.status || 'in_procedure';
  if (trailCache.has(id)) return `<div class="trail">${trailHtml(id, st) || fallback}</div>`;
  return `<div class="trail" data-trail="${id}" data-status="${esc(st)}"><div class="sk" style="width:50%;margin-bottom:10px"></div><div class="sk" style="width:90%"></div><div hidden>${fallback}</div></div>`;
}
function fillTrails(root = document) {
  root.querySelectorAll('[data-trail]').forEach(el => {
    const id = +el.dataset.trail;
    get(`/legislation/procedure/?id=${id}`).then(d => d.results, () => null).then(p => {
      trailCache.set(id, p);
      if (!el.isConnected || !el.hasAttribute('data-trail')) return;
      const h = trailHtml(id, el.dataset.status);
      if (h) el.innerHTML = h; else { el.querySelectorAll('.sk').forEach(s => s.remove()); el.lastElementChild.hidden = false; }
      el.removeAttribute('data-trail');
    });
  });
}

/* ---------- glasovanja ---------- */
const VOTE_COLORS = {for: '#009cd9', against: '#f76144', abstain: '#8fd6f5', absent: '#0c3853'};
function finalVote(votes) {
  const list = [...votes].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const total = v => Object.values(v.all_votes || {}).reduce((s, x) => s + x, 0);
  return list.find(v => /v celoti/i.test(v.title)) || list.find(v => total(v) >= 80) || list[0];
}
function voteBlock(v, label = 'Končno glasovanje') {
  if (!v) return '';
  const a = v.all_votes, za = a.for, pr = a.against, vz = a.abstain, od = a.absent + (a['did not vote'] || 0);
  const n = za + pr + vz + od || 1, w = x => (100 * x / n).toFixed(2) + '%';
  return `<div role="img" aria-label="${esc(label)}: ${za} za, ${pr} proti, ${vz} vzdržanih, ${od} odsotnih">
    <div class="bar" aria-hidden="true"><span style="width:${w(za)};background:${VOTE_COLORS.for}"></span><span style="width:${w(pr)};background:${VOTE_COLORS.against}"></span><span style="width:${w(vz)};background:${VOTE_COLORS.abstain}"></span><span style="width:${w(od)};background:${VOTE_COLORS.absent}"></span></div>
    <div class="nums" aria-hidden="true"><span><b>${za}</b>ZA</span><span><b>${pr}</b>PROTI</span><span><b>${vz}</b>VZDRŽANI</span><span><b>${od}</b>ODSOTNI</span></div></div>`;
}

/* ---------- glava in noga ---------- */
const SEARCH_ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15.5 15.5 22 22" stroke-linecap="round"/></svg>';
const NAV = [['seje', 'Seje', url.sessions()], ['poslanci', 'Poslanci', url.members()], ['skupine', 'Poslanske skupine', url.groups()],
  ['zakonodaja', 'Zakonodaja', url.legislation()], ['orodja', 'Orodja', url.tools()]];
function chrome() {
  const h = document.querySelector('header.site');
  if (h) {
    const active = h.dataset.active;
    h.innerHTML = `<div class="brand"><a href="${url.home()}" aria-label="Parlameter – domov"><img src="logo-parlameter.svg" alt="Parlameter"></a>
      <div class="period"><select class="mandate-select" id="period" aria-label="Sklic" title="${MANDATE.n}. sklic DZ">${MANDATES.map(m => `<option value="${m.n}"${m === MANDATE ? ' selected' : ''}>${m.name}</option>`).join('')}</select></div></div>
      <nav class="main" aria-label="Glavni meni">${NAV.map(([k, t, u]) => `<a href="${u}"${k === active ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
      <a class="iconbtn" href="${url.search()}" aria-label="Iskanje">${SEARCH_ICO}</a>`;
    /* izbira sklica odpre vstopno stran tega sklica (kot izvirnik, kjer je vsak sklic svoja stran) */
    h.querySelector('.mandate-select').addEventListener('change', e => { location.href = withMandate('index.html', MANDATES.find(m => String(m.n) === e.target.value)); });
    /* povezave, zapisane v HTML strani, dobijo izbrani sklic */
    if (MANDATE !== MANDATES[0]) document.querySelectorAll('a[href]').forEach(a => { const u = a.getAttribute('href'); if (/^[\w-]+\.html/.test(u)) a.setAttribute('href', withMandate(u)); });
    h.insertAdjacentHTML('beforebegin', '<a class="skip" href="#main">Preskoči na vsebino</a>');
  }
  const f = document.querySelector('footer.site');
  if (f) f.innerHTML = `<div><p style="margin:0 0 18px">Parlameter je odprtokodno orodje, ki ga razvija in vzdržuje <a class="u" href="https://danesjenovdan.si/">Danes je nov dan, Inštitut za druga vprašanja</a>. Celotna koda je prosto dostopna na <a class="u" href="https://github.com/danesjenovdan/parlameter">GitHub repozitoriju</a>.</p>
      <nav class="flinks" aria-label="Povezave v nogi"><a class="u" href="${url.about()}">Predstavitev Parlametra</a><a class="u" href="${url.legal()}">Pravno obvestilo in varstvo osebnih podatkov</a><a class="u" href="https://danesjenovdan.si/parlameter/">Finančna podpora</a></nav>
      <a class="u" href="mailto:info@parlameter.si">info@parlameter.si</a></div>
    <div><p style="margin:0 0 10px"><b style="font-weight:500">Podpri naše delo!</b><br>Izberi višino donacije.</p>
      <div class="dn"><a href="https://danesjenovdan.si/doniraj">11 €</a><a href="https://danesjenovdan.si/doniraj">24 €</a><a href="https://danesjenovdan.si/doniraj">Poljubno</a><a href="https://danesjenovdan.si/doniraj">Mesečno</a></div></div>
    <div><b style="font-weight:500">Te zanima, kaj delamo? Naroči se na Občasnik!</b>
      <label for="mail" style="display:block;font-size:13px;margin-top:8px">Vpiši svoj e-naslov</label><input id="mail" type="email">
      <button type="button" disabled title="V osnutku ne deluje">Naroči se</button></div>`;
  seats().catch(() => {});
}
chrome();

/* gumb Info na karticah lastnega dizajna: zamenja vsebino kartice z opisom (.card-i) in nazaj */
document.addEventListener('click', e => {
  const b = e.target.closest('.card-i-btn'); if (!b) return;
  const card = b.closest('.card'), h = card.querySelector('.card-h h1, .card-h h2'), on = !card.classList.contains('info-open');
  if (on) h.dataset.title = h.textContent;
  card.classList.toggle('info-open', on);
  h.textContent = on ? 'Info' : h.dataset.title;
  b.textContent = on ? '×' : 'i';
  b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', on ? 'Zapri info' : 'Info');
  card.scrollIntoView({block: 'nearest'}); // kartica se skrči ali razširi: gumb in opis naj ostaneta na zaslonu
});

window.PM = {API, SITE, HOUSE, MANDATE, MANDATES, withMandate, url, $, esc, get, pad, fmtDate, fmtTime, plural, nplural, norm, skelLi, fail, stamp, seats, mandate,
  PROC, STATUS, phaseKey, PHASE, TEMPLATE, ICON, stepper, trail, fillTrails, VOTE_COLORS, finalVote, voteBlock};
})();
