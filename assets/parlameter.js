/* Parlameter – skupna koda za vse strani prenove.
   Podatki v živo z data.parlameter.si/v3/cards. Vse je v globalnem objektu PM. */
(() => {
const API = 'https://data.parlameter.si/v3/cards';
const SITE = 'https://parlameter.si';
const HOUSE = 590;

/* ---------- naslovi strani ----------
   Strani, ki jih prenova že ima, vodijo k nam; ostale (še) na parlameter.si. */
const url = {
  home: () => 'index.html',
  legislation: hash => 'zakonodaja.html' + (hash ? '#' + hash : ''),
  law: id => `zakon.html?id=${encodeURIComponent(id)}`,
  sessions: () => 'seje.html',
  /* seja: seja.html brez zavihka odpre privzetega, kot izvirnik; dnevnega reda in zapisnika pri nas ni */
  session: s => `seja.html?id=${encodeURIComponent(s && typeof s === 'object' ? s.id : s)}`,
  sessionTab: (id, tab) => ['zakonodaja', 'glasovanja', 'transkript'].includes(tab) ? `seja.html?id=${encodeURIComponent(id)}&zavihek=${tab}` : `${SITE}/seja/${id}/${tab}`,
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

/* ---------- pomožne funkcije ---------- */
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const cache = new Map();
const get = path => {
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
const mandate = () => seats().then(d => d.mandate?.id || 4, () => 4);

/* ---------- postopek in faze ---------- */
const PROC = {redni: 'Redni postopek', 'skrajšani': 'Skrajšani postopek', nujni: 'Nujni postopek', enofazni: 'Enofazni postopek', ratifikacija: 'Ratifikacija'};
const STATUS = {in_procedure: ['V obravnavi', '#0a6f9c'], enacted: ['Sprejet', '#1e6a85'], rejected: ['Zavrnjen', '#b52a12']};
function phaseLabel(name) {
  const n = (name || '').toLowerCase();
  if (n.startsWith('prva obravnava')) return '1. obr.';
  if (n.startsWith('obravnava postopka')) return 'Postopek';
  if (n.startsWith('druga obravnava')) return n.includes('mdt') ? '2. obr. MDT' : '2. obr. DZ';
  if (n.startsWith('tretja obravnava')) return '3. obr.';
  if (n.startsWith('obravnava')) return n.includes('mdt') ? 'Obr. MDT' : n.includes('dz') ? 'Obr. DZ' : 'Obravnava';
  if (n.startsWith('sprejet')) return 'Sprejet';
  if (n.startsWith('konec')) return 'Konec';
  return name.length > 10 ? name.slice(0, 9) + '…' : name;
}
/* daljše ime faze za veliko različico indikatorja */
function phaseLong(name) {
  const n = (name || '').toLowerCase();
  if (n.startsWith('prva obravnava')) return 'Prva obravnava';
  if (n.startsWith('obravnava postopka')) return 'Odločitev o postopku';
  if (n.startsWith('druga obravnava')) return n.includes('mdt') ? 'Druga obravnava na odboru' : 'Druga obravnava v DZ';
  if (n.startsWith('tretja obravnava')) return 'Tretja obravnava';
  if (n.startsWith('obravnava')) return n.includes('mdt') ? 'Obravnava na odboru' : n.includes('dz') ? 'Obravnava v DZ' : 'Obravnava';
  if (n.startsWith('sprejet')) return 'Sprejet';
  if (n.startsWith('konec')) return 'Konec postopka';
  return name.replace(/ - (redni|skrajšani|nujni) postopek$/i, '');
}
/* kadar API ne vrne prihodnjih faz, jih dopolnimo po vzorcu postopka */
const TEMPLATE = {
  redni: ['prva obravnava', 'druga obravnava - MDT', 'druga obravnava - DZ', 'tretja obravnava', 'sprejet predlog'],
  'skrajšani': ['obravnava postopka', 'druga obravnava - MDT', 'druga obravnava - DZ', 'tretja obravnava', 'sprejet predlog'],
  nujni: ['obravnava postopka', 'druga obravnava - MDT', 'druga obravnava - DZ', 'tretja obravnava', 'sprejet predlog'],
  enofazni: ['obravnava - MDT', 'obravnava - DZ', 'sprejet predlog']
};
const ICON = {
  done: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#0a8fc7"/><path d="M5 9.4l2.6 2.4L13 6.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  current: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="#fff" stroke="#0a8fc7" stroke-width="3"/><circle cx="9" cy="9" r="3" fill="#0a8fc7"/></svg>',
  future: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="#fff" stroke="#bdbdbd" stroke-width="2"/></svg>',
  rejected: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#d9381e"/><path d="M6 6l6 6M12 6l-6 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
};
const WORD = {done: 'opravljena', current: 'naslednja faza', future: 'še ni na vrsti', rejected: 'postopek se je ustavil'};

/** Indikator faz. status: in_procedure | enacted | rejected; proc: odgovor legislation/procedure.
    opts.big: velika različica s polnimi imeni faz in datumi; opts.head: pokaži vrstico s statusom in postopkom. */
/* opravljene faze v logičnem vrstnem redu postopka (API jih včasih vrne premešane, »sprejet« je lahko brez datuma);
   faze, ki jih ne poznamo, razvrstimo po datumu */
const PHASE_RANK = ['Postopek', '1. obr.', 'Obr. MDT', '2. obr. MDT', 'Obr. DZ', '2. obr. DZ', '3. obr.', 'Sprejet', 'Konec'];
const sortConsiderations = list => [...list].sort((a, b) => {
  const ra = PHASE_RANK.indexOf(phaseLabel(a.name)), rb = PHASE_RANK.indexOf(phaseLabel(b.name));
  if (ra >= 0 && rb >= 0 && ra !== rb) return ra - rb;
  return (a.timestamp || '9999').slice(0, 10).localeCompare((b.timestamp || '9999').slice(0, 10));
});

function stepper(status, proc, opts = {}) {
  const {big = false, head = true} = opts;
  let items = [...sortConsiderations(proc.considerations), ...proc.future_considerations].map(c => ({name: c.name, ts: c.timestamp}));
  const done = proc.considerations.length;
  const tpl = TEMPLATE[proc.procedure_type];
  if (status === 'in_procedure' && !proc.future_considerations.length && tpl) {
    const have = new Set(items.map(c => phaseLabel(c.name)));
    items = items.concat(tpl.filter(t => !have.has(phaseLabel(t))).map(name => ({name})));
  }
  if (!items.length) items = [{name: 'Obravnava'}];
  const n = items.length;
  const stop = status === 'rejected' ? Math.max(0, done - 1) : -1;
  const kind = i => status === 'enacted' ? 'done' : status === 'rejected' ? (i < stop ? 'done' : i === stop ? 'rejected' : 'future')
    : i < done ? 'done' : i === done ? 'current' : 'future';
  const line = k => k === 'future' ? '#dadada' : k === 'rejected' ? '#d9381e' : '#0a8fc7';
  const lis = items.map((c, i) => {
    const k = kind(i);
    const label = big ? phaseLong(c.name) : phaseLabel(c.name);
    const when = big && c.ts && k !== 'future' ? `<span class="when">${fmtDate(c.ts)}</span>` : '';
    return `<li title="${esc(c.name)}" aria-label="${esc(c.name)}${c.ts && k !== 'future' ? ', ' + fmtDate(c.ts) : ''} – ${WORD[k]}"><div class="dot">` +
      (i ? `<span class="ln ln-a" style="background:${line(k)}"></span>` : '') +
      (i < n - 1 ? `<span class="ln ln-b" style="background:${line(kind(i + 1))}"></span>` : '') +
      `${ICON[k]}</div><small style="color:${k === 'future' ? '#6e6e6e' : k === 'rejected' ? '#b52a12' : '#222'};font-weight:${k === 'current' || k === 'rejected' ? 700 : 400}">${esc(label)}${when}</small></li>`;
  }).join('');
  const [lbl, col] = STATUS[status] || STATUS.in_procedure;
  return (head ? `<div class="stp-h"><b style="color:${col}">${lbl}</b><span>${esc(PROC[proc.procedure_type] || '')}</span></div>` : '') +
    `<ol class="stp${big ? ' big' : ''}" aria-label="Faze postopka: ${lbl}">${lis}</ol>`;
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
/* sklici kot v izbirniku na parlameter.si: starejši sklici so ločene strani */
const MANDATES = [['', '2026–2030'], ['https://ix.parlameter.si', '2022–2026'], ['https://viii.parlameter.si', '2018–2022'], ['https://vii.parlameter.si', '2014–2018']];
function chrome() {
  const h = document.querySelector('header.site');
  if (h) {
    const active = h.dataset.active;
    h.innerHTML = `<div class="brand"><a href="${url.home()}" aria-label="Parlameter – domov"><img src="logo-parlameter.svg" alt="Parlameter"></a>
      <div class="period"><select class="mandate-select" id="period" aria-label="Sklic" title="10. sklic DZ">${MANDATES.map(([u, t]) => `<option value="${u}"${u ? '' : ' selected'}>${t}</option>`).join('')}</select></div></div>
      <nav class="main" aria-label="Glavni meni">${NAV.map(([k, t, u]) => `<a href="${u}"${k === active ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
      <a class="iconbtn" href="${url.search()}" aria-label="Iskanje">${SEARCH_ICO}</a>`;
    h.querySelector('.mandate-select').addEventListener('change', e => { if (e.target.value) location.href = e.target.value; });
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

window.PM = {API, SITE, HOUSE, url, $, esc, get, pad, fmtDate, fmtTime, plural, nplural, norm, skelLi, fail, stamp, seats, mandate,
  PROC, STATUS, phaseLabel, phaseLong, TEMPLATE, ICON, sortConsiderations, stepper, VOTE_COLORS, finalVote, voteBlock};
})();
