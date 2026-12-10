/* Posamezni zakon ali akt: zakon.html?id=<id>
   Po zgledu parlameter.si/zakonodaja/new/:id – iste kartice, isti podatki:
   legislation/info, /procedure, /summary, /votes, /documents. */
(() => {
const {$, esc, get, url, fmtDate, PROC, empty, failIn} = PM;
const id = new URLSearchParams(location.search).get('id');

/* prevodi s parlameter.si */
const CLASSIFICATION = {act: 'Akt', decree: 'Odlok', law: 'Zakon'};
const RESULT = {enacted: 'Sprejet', adopted: 'Sprejet', rejected: 'Zavrnjen', retracted: 'Umaknjen', submitted: 'Oddan',
  received: 'Prejet', in_procedure: 'V obravnavi', suspended: 'Suspended'};
const PHASES = {
  'unknown': 'Neznana faza', 'druga faza': 'Druga faza', 'obravnava': 'Obravnava', 'dopolnjen predlog': 'Dopolnjen predlog',
  'zaključena obravnava na mdt': 'Zaključena obravnava na matičnem delovnem telesu',
  'obravnava DZ - predlog za razpravo o odgovoru': 'Obravnava državnega zbora - predlog za razpravo o odgovoru',
  'zahteva za ponovno odločanje': 'Zahteva za ponovno odločanje',
  'tretja obravnava - skrajšani postopek': 'Tretja obravnava', 'tretja obravnava - nujni postopek': 'Tretja obravnava',
  'tretja obravnava': 'Tretja obravnava', 'sprejet sklep': 'Sprejet sklep', 'sprejet predlog': 'Sprejet predlog',
  'prva obravnava': 'Prva obravnava', 'prva faza': 'Prva faza',
  'obravnava postopka - skrajšani postopek': 'Obravnava postopka', 'obravnava postopka - nujni postopek': 'Obravnava postopka',
  'obravnava pobude': 'Obravnava pobude', 'obravnava MDT - ratifikacija': 'Obravnava matičnega delovnega telesa',
  'obravnava DZ - ratifikacija': 'Obravnava državnega zbora', 'obravnava - MDT': 'Obravnava matičnega delovnega telesa',
  'obravnava - DZ': 'Obravnava državnega zbora', 'konec postopka - seznanitev': 'Konec postopka',
  'konec postopka - predstavitev': 'Konec postopka', 'konec postopka': 'Konec postopka',
  'druga obravnava MDT - skrajšani postopek': 'Druga obravnava matičnega delovnega telesa',
  'druga obravnava MDT - nujni postopek': 'Druga obravnava matičnega delovnega telesa',
  'druga obravnava DZ - skrajšani postopek': 'Druga obravnava državnega zbora',
  'druga obravnava DZ - nujni postopek': 'Druga obravnava državnega zbora',
  'druga obravnava - MDT': 'Druga obravnava matičnega delovnega telesa', 'druga obravnava - DZ': 'Druga obravnava državnega zbora',
  'zakonodajni referendum': 'Zakonodajni referendum'
};
const phase = n => PHASES[n] || (n ? n[0].toUpperCase() + n.slice(1) : PHASES.unknown);

const CHECK = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 46 37" aria-hidden="true"><path stroke-width="1.667" d="M38.385.833c.302 0 .591.106.822.295l.095.087 5.188 5.202.001.001c.517.516.51 1.335.006 1.83L43.36 9.365l.017.003-25.629 25.644c-.275.266-.61.391-.928.391a1.3 1.3 0 0 1-.917-.381L1.218 20.337l-.005-.005-.088-.097c-.414-.5-.39-1.25.094-1.734V18.5l5.188-5.202c.47-.47 1.364-.47 1.835 0l7.99 7.99.588.589.59-.59L37.468 1.214c.243-.244.573-.381.917-.381Z"/></svg>';
const DOTS = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 49 14" aria-hidden="true"><circle cx="6.667" cy="6.667" r="5.833" stroke-width="1.667"/><circle cx="24.167" cy="6.667" r="5.833" stroke-width="1.667"/><circle cx="41.667" cy="6.667" r="5.833" stroke-width="1.667"/></svg>';
const CROSS = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 134 134" aria-hidden="true"><path d="M0 21L21 0l46 46 46-46 21 21-47 46 47 46-21 21-46-47-46 47-21-21 46-46z"/></svg>';

/* Besedila Info: parlameter.si ima pri teh petih karticah samo »TODO«, zato so napisana na novo v slogu izvirnika. */
const DZ = '<a href="https://www.dz-rs.si/" target="_blank" rel="noopener">DZ RS</a>';
const INFO = {
  'legislation/info': `<h1>Pregled osnovnih informacij o izbranem zakonu ali aktu.</h1>
<p>Kartica izpiše vrsto akta, številko EPA (evidenca parlamentarnega akta), predlagatelja, vrsto postopka in datum začetka postopka. Podatek, ki ga za izbrani predlog nimamo, izpustimo.</p>
<p>Podatke pridobivamo s spletnega mesta ${DZ}.</p>`,
  'legislation/procedure': `<h1>Potek obravnave izbranega zakona ali akta v DZ.</h1>
<p>Na vrhu kartice je izpisana vrsta postopka, pod njo pa so po vrsti nanizane faze zakonodajnega postopka. Kljukica označuje faze, ki jih je predlog že prestal; ob njih je datum obravnave. Tri pike označujejo faze, ki ga še čakajo.</p>
<p>Če je bil predlog zavrnjen, je faza, v kateri se je postopek končal, označena s križcem.</p>
<p>Podatke pridobivamo s spletnega mesta ${DZ}.</p>`,
  'legislation/summary': `<h1>Kratek povzetek vsebine izbranega zakona ali akta.</h1>
<p>Povzetek pripravimo samodejno z velikim jezikovnim modelom iz besedila dokumentov predloga. Pod povzetkom je izpisano, kdaj in s katerim modelom je bil ustvarjen ter iz katerih dokumentov; povezave vodijo do izvirnikov.</p>
<p>Povzetek je namenjen hitremu pregledu in je lahko nenatančen ali nepopoln, zato ne nadomešča besedila predloga.</p>
<p>Dokumente pridobivamo s spletnega mesta ${DZ}.</p>`,
  'legislation/votes': `<h1>Pregled vseh glasovanj, povezanih z izbranim zakonom ali aktom.</h1>
<p>Za vsako glasovanje preštejemo vse glasove (ZA, PROTI, VZDRŽANI) ter število poslank in poslancev, ki niso glasovali. Nato izpišemo rezultat glede na najpogostejši glas ali odsotnost.</p>
<p>Z iskalnikom lahko iščeš po naslovu glasovanja, s filtri pa izbereš prikaz samo sprejetih ali samo zavrnjenih glasovanj.</p>
<p>Nabor glasovanj pridobivamo s spletnega mesta ${DZ}.</p>
<p>Za pravilnost rezultatov glasovanja skrbimo po najboljših močeh, a je predvsem pri vzdržanih in odsotnih glasovih ne moremo zagotavljati. Prisotnost poslank in poslancev se na sejah DZ ne preverja na vsakem glasovanju, zato se lahko zgodi, da je bila oseba vzdržana, pa je zaradi manjka podatkov v dokumentu z rezultati glasovanja, ki ga uporabljamo kot vir, na Parlametru ta oseba prikazana kot odsotna (rezultat: ni glasoval oz. glasovala).</p>`,
  'legislation/documents': `<h1>Seznam vseh zbranih dokumentov, vezanih na zakonodajni postopek izbranega zakona ali akta.</h1>
<p>Dokumenti so združeni po fazah postopka, v katerih so bili objavljeni. Klik na ime dokumenta odpre izvirnik na spletnem mestu DZ RS.</p>
<p>Podatke pridobivamo s spletnega mesta ${DZ}.</p>`
};

/* ---------- glava strani ---------- */
function renderHead(leg) {
  document.title = `${leg.text} – Parlameter`;
  $('title').textContent = leg.text;
  const st = leg.status || 'in_procedure';
  $('result').innerHTML = `<div class="parlaicon vote-result--${esc(st)}" aria-hidden="true"></div><div class="text">${esc(RESULT[st] || RESULT.in_procedure)}</div>`;
}

/* ---------- Osnovne informacije ---------- */
function renderInfo(front, r) {
  const row = (icon, key, val) => `<div class="row"><div class="parlaicon-container"><span class="parlaicon parlaicon-legislation-${icon}" aria-hidden="true"></span></div>
    <div class="bordertop0"><span class="key"><span>${key}: </span>${val}</span></div></div>`;
  const rows = [];
  if (r.classification) rows.push(row('act', 'Vrsta akta', `<b>${esc(CLASSIFICATION[r.classification] || r.classification)}</b>`));
  if (r.epa) rows.push(row('epa', 'EPA', `<b>${esc(r.epa)}</b>`));
  if (r.proposed_by) rows.push(row('proposer', 'Predlagatelj', `<b>${esc(r.proposed_by)}</b>`));
  if (r.procedure_type) rows.push(row('procedure', 'Vrsta postopka', `<b>${esc(PROC[r.procedure_type] || r.procedure_type)}</b>`));
  if (r.timestamp) rows.push(row('date', 'Začetek postopka', `<b>${fmtDate(r.timestamp)}</b>`));
  if (r.tags?.length) rows.push(row('tags', 'Oznake', r.tags.map(t => `<span class="badge">${esc(t.name || t)}</span>`).join('')));
  front.innerHTML = `<div class="zakon osnovne-informacije-zakona">${rows.join('')}</div>`;
}

/* ---------- Obravnava ---------- */
function renderProcedure(front, r, status) {
  const done = r.considerations || [], future = r.future_considerations || [];
  const item = (c, cls, icon) => `<div class="consideration${cls}"><div class="consideration-icon-col"><div class="consideration-circle">${icon}</div></div>
    <div class="consideration-text-col"><div class="consideration-name">${esc(phase(c.name))}</div>${c.timestamp ? `<div class="consideration-timestamp">${fmtDate(c.timestamp)}</div>` : ''}</div>
    <div class="consideration-connector"><div class="consideration-connector-line"></div></div></div>`;
  const items = done.map((c, i) => status === 'rejected' && i === done.length - 1 ? item(c, ' consideration--rejected', CROSS) : item(c, '', CHECK))
    .concat(future.map(c => item(c, ' consideration--future', DOTS)));
  front.innerHTML = `<div class="legislation-procedure-card"><div class="procedure-info"><span>${esc(PROC[r.procedure_type] || r.procedure_type || '')}</span></div>
    <div class="procedure-timeline"><div class="considerations">${items.join('')}</div></div></div>`;
  const list = front.querySelector('.considerations');
  /* povezave med krogi (parlameter.si uporablja CSS anchor positioning) */
  const place = () => {
    const nodes = [...list.children], base = list.getBoundingClientRect().top;
    const mid = n => { const c = n.querySelector('.consideration-circle').getBoundingClientRect(); return c.top + c.height / 2 - base; };
    nodes.forEach((n, i) => { const k = n.querySelector('.consideration-connector'); if (!nodes[i + 1]) return; const a = mid(n);
      k.style.top = a + 'px'; k.style.height = (mid(nodes[i + 1]) - a) + 'px'; });
  };
  place(); addEventListener('resize', place); document.fonts?.ready.then(place);
}

/* ---------- Povzetek: markdown → HTML ---------- */
function inline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}
function markdown(md) {
  const out = []; let para = [], stack = [];
  const flushP = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const closeTo = d => { while (stack.length > d) out.push(`</li></${stack.pop().t}>`); };
  for (const raw of md.replace(/\r/g, '').split('\n')) {
    const line = raw.replace(/\s+$/, '');
    const li = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/), h = line.match(/^(#{1,6})\s+(.*)$/);
    if (!line.trim()) { flushP(); closeTo(0); continue; }
    if (h) { flushP(); closeTo(0); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (li) {
      flushP();
      const depth = Math.floor(li[1].replace(/\t/g, '  ').length / 2) + 1, t = /\d/.test(li[2]) ? 'ol' : 'ul';
      if (depth > stack.length) { while (stack.length < depth) { out.push(`<${t}><li>`); stack.push({t}); } }
      else { closeTo(depth); out.push('</li><li>'); }
      out.push(inline(li[3])); continue;
    }
    if (stack.length) { out.push(' ' + inline(line.trim())); continue; }
    para.push(line.trim());
  }
  flushP(); closeTo(0);
  return out.join('').replace(/<li><\/li>/g, '');
}
const middle = s => s.length > 52 ? `${s.slice(0, 24)}…${s.slice(-25)}` : s;
function renderSummary(front, s) {
  if (!s || !s.text) {
    const msg = s?.error ? `Za ta zakon ni bilo mogoče ustvariti povzetka. (${s.error})`
      : !s?.links?.length ? 'Za ta zakon še nimamo dokumenta za povzetek.' : 'Za ta zakon žal nimamo povzetka.';
    front.innerHTML = `<div class="legislation-summary"><div class="summary-empty">${empty(msg)}</div></div>`;
    return;
  }
  const docs = (s.links || []).map(l => `<a class="document" href="${esc(l.url)}" title="${esc(l.name)}" target="_blank" rel="noopener noreferrer">${esc(middle(l.name))}</a>`).join(', ');
  const date = `<span class="date">${fmtDate(s.updated_at)}</span>`;
  const info = s.ai_model_version ? `Povzetek ustvarjen ${date} z modelom <code>${esc(s.ai_model_version)}</code> iz besedila dokumentov: ${docs}.`
    : `Povzetek ustvarjen ${date} ročno iz besedila dokumentov: ${docs}.`;
  front.innerHTML = `<div class="legislation-summary"><div class="excerpt"><div class="rich-text"><div class="markdown-content">${markdown(s.text)}</div></div></div>
    <div class="summary-info"><div>${info}</div></div></div>`;
}

/* ---------- Glasovanja ---------- */
const voteItem = v => PM.voteItem(v);
function renderVotes(front, votes) {
  front.innerHTML = `<div class="votes-list"><div class="filters">
      <div class="filter text-filter"><div class="filter-label"><label for="vq">Išči po naslovu</label></div><input id="vq" placeholder="" class="search-field search-field--has-icon" type="text"></div>
      <div class="filter" style="flex:1;"></div>
      <div class="filter buttons-filter">
        <button type="button" class="striped-button binary-for" data-passed="1" aria-pressed="false"><div class="stripe"></div><div class="small-text is-uppercase">Sprejet</div></button>
        <button type="button" class="striped-button binary-against" data-passed="0" aria-pressed="false"><div class="stripe"></div><div class="small-text is-uppercase">Zavrnjen</div></button>
      </div></div>
    <div class="scroll-shadow-top"><div class="votes-list-shadow has-filters"></div></div></div>`;
  const list = front.querySelector('.votes-list-shadow'), shadow = front.querySelector('.scroll-shadow-top');
  const q = front.querySelector('#vq'), btns = [...front.querySelectorAll('.striped-button')];
  const draw = () => {
    const words = PM.norm(q.value).split(/\s+/).filter(Boolean);
    const sel = btns.filter(b => b.classList.contains('is-selected')).map(b => b.dataset.passed === '1');
    const shown = votes.filter(v => (!sel.length || sel.includes(!!v.passed)) && words.every(w => PM.norm(v.title).includes(w)));
    list.innerHTML = shown.length ? shown.map(voteItem).join('') : empty('Brez zadetkov.');
    list.scrollTop = 0; shadow.classList.remove('scroll-shadow-top--enabled');
  };
  q.addEventListener('input', draw);
  btns.forEach(b => b.addEventListener('click', () => { const on = b.classList.toggle('is-selected'); b.setAttribute('aria-pressed', on); draw(); }));
  list.addEventListener('scroll', () => shadow.classList.toggle('scroll-shadow-top--enabled', list.scrollTop > 0), {passive: true});
  draw();
}
async function loadVotes() {
  const first = await get(`/legislation/votes/?id=${id}&page=1`);
  const rest = await Promise.all(Array.from({length: Math.max(0, (first.pages || 1) - 1)}, (_, i) => get(`/legislation/votes/?id=${id}&page=${i + 2}`)));
  return [first, ...rest].flatMap(p => p.results || []);
}

/* ---------- Dokumenti ---------- */
function renderDocuments(front, docs) {
  if (!docs.length) { front.innerHTML = `<div class="legislation-documents"><div class="scroll-shadow-top"><div class="documents">${empty('Brez zadetkov.')}</div></div></div>`; return; }
  const groups = new Map();
  docs.forEach(d => { const g = d.group || 'unknown'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(d); });
  const label = g => g === 'law' || g === 'act' || g === 'decree' ? CLASSIFICATION[g] : phase(g);
  front.innerHTML = `<div class="legislation-documents"><div class="scroll-shadow-top"><div class="documents">${[...groups].map(([g, list]) =>
    `<div class="section-name">${esc(label(g))}</div><ul class="links">${list.map(d => `<li class="link"><div class="icon"><div class="parlaicon parlaicon-documents"></div></div>
      <div class="name"><a href="${esc(d.url)}" target="_blank" rel="noopener" class="funblue-light-hover">${esc(d.name)}</a></div></li>`).join('')}</ul>`).join('')}</div></div></div>`;
  const box = front.querySelector('.documents'), shadow = front.querySelector('.scroll-shadow-top');
  box.addEventListener('scroll', () => shadow.classList.toggle('scroll-shadow-top--enabled', box.scrollTop > 0), {passive: true});
}

/* ---------- nalaganje ---------- */
function notFound(msg) {
  $('title').textContent = msg;
  $('result').innerHTML = `<div class="text"><a href="${url.legislation()}">Na seznam zakonodaje</a></div>`;
  $('cards').hidden = true;
}
const run = (slot, name, title, load, render, opts = {}) =>
  PM.run(slot, {name, id, title, info: INFO[name], ...opts}, load, render);

async function main() {
  if (!id || !/^\d+$/.test(id)) { notFound('Predlog ni določen.'); return; }
  let info;
  const infoFront = PM.card('c-info', {name: 'legislation/info', id, title: 'Osnovne informacije', info: INFO['legislation/info']});
  try { info = await get(`/legislation/info/?id=${id}`); }
  catch (e) {
    if (String(e.message) === '404') { notFound('Tega predloga ni v bazi Parlametra.'); return; }
    $('title').textContent = 'Predloga ni bilo mogoče naložiti.'; failIn(infoFront, () => location.reload()); return;
  }
  if (!info?.legislation?.text) { notFound('Tega predloga ni v bazi Parlametra.'); return; }
  renderHead(info.legislation);
  renderInfo(infoFront, info.results || {});
  const status = info.legislation.status;
  run('c-procedure', 'legislation/procedure', 'Obravnava', () => get(`/legislation/procedure/?id=${id}`).then(d => d.results), (f, r) => renderProcedure(f, r, status));
  run('c-summary', 'legislation/summary', 'Povzetek', () => get(`/legislation/summary/?id=${id}`).then(d => d.results?.summary), renderSummary, {full: false});
  run('c-votes', 'legislation/votes', 'Glasovanja', loadVotes, renderVotes);
  run('c-documents', 'legislation/documents', 'Dokumenti', () => get(`/legislation/documents/?id=${id}`).then(d => d.results || []), renderDocuments);
}
main();
})();
