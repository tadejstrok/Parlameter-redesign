/* Posamezni zakon ali akt: zakon.html?id=<id>
   Po zgledu parlameter.si/zakonodaja/new/:id – iste kartice, isti podatki:
   legislation/info, /procedure, /summary, /votes, /documents. */
(() => {
const {$, esc, get, url, fmtDate, PROC} = PM;
const id = new URLSearchParams(location.search).get('id');
const KARTICA = 'https://kartica.parlameter.si';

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

const empty = text => `<div class="empty"><div class="circle empty-icon">${esc(text)}</div></div>`;

/* ---------- kartica: glava, vsebina, noga z gumbi Info / Vdelaj / Deli ---------- */
function card(slot, name, title, {full = true} = {}) {
  const el = $(slot);
  el.innerHTML = `<div class="card-container" data-card="${name}">
    <div class="card-header"><div class="card-header-border"></div><h1>${esc(title)}</h1></div>
    <div class="card-content${full ? ' full' : ''}"><div class="card-content-front"><div class="loading">Nalagam …</div></div></div>
    <div class="card-footer">
      <button type="button" class="card-circle-button-vue card-share" data-back="share" aria-label="Deli"></button>
      <button type="button" class="card-circle-button-vue card-embed" data-back="embed" aria-label="Vdelaj"></button>
      <button type="button" class="card-circle-button-vue card-info" data-back="info" aria-label="Info"></button>
    </div></div>`;
  const box = el.firstElementChild, h1 = box.querySelector('.card-header h1');
  const content = box.querySelector('.card-content'), front = content.firstElementChild;
  let back = null;
  box.querySelector('.card-footer').addEventListener('click', e => {
    const b = e.target.closest('button[data-back]'); if (!b) return;
    const was = b.classList.contains('card-exit');
    box.querySelectorAll('.card-footer button').forEach(x => { x.classList.remove('card-exit'); x.setAttribute('aria-label', {share: 'Deli', embed: 'Vdelaj', info: 'Info'}[x.dataset.back]); });
    back?.remove(); back = null; front.hidden = false; h1.textContent = title;
    if (was) return;
    b.classList.add('card-exit'); b.setAttribute('aria-label', 'Zapri');
    const kind = b.dataset.back, link = `${KARTICA}/${name}/?id=${id}&locale=sl&template=`;
    const uid = name.replace('/', '_') + '__' + id;
    back = document.createElement('div');
    if (kind === 'info') {
      h1.textContent = 'Info';
      back.className = 'card-content-info';
      back.innerHTML = `<div class="card-back-content"><div class="card-back-info"><p>${esc(INFO[name] || '')}</p>
        <p>Vir podatkov: <a href="https://data.parlameter.si/v3/cards/${name}/?id=${id}" target="_blank" rel="noopener">data.parlameter.si</a>.</p></div></div>`;
    } else {
      h1.textContent = kind === 'share' ? 'Deli' : 'Vdelaj';
      const val = kind === 'share' ? link + 'share'
        : `<iframe id="${uid}" frameborder="0" width="100%" style="max-width:100%;" src="${link}embed"></iframe><script src="https://cdnjs.cloudflare.com/ajax/libs/iframe-resizer/4.3.2/iframeResizer.min.js"></script><script>iFrameResize({checkOrigin:false},'#${uid}');</script>`;
      back.className = kind === 'share' ? 'card-content-share' : 'card-content-embed';
      back.innerHTML = `<div class="card-back-content"><div class="${kind}-content">` +
        (kind === 'share' ? `<label for="u-${uid}">Neposredna povezava do kartice</label><input id="u-${uid}" type="url" class="form-control share-url" readonly>`
          : `<textarea id="u-${uid}" class="form-control" rows="5" readonly aria-label="Koda za vdelavo"></textarea>`) +
        `<button type="button" class="btn-parlameter btn-full-width btn-blue"><span>Kopiraj</span></button></div></div>`;
      const f = back.querySelector('.form-control'); f.value = val;
      back.querySelector('.btn-parlameter').onclick = async ev => {
        const s = ev.currentTarget.firstElementChild;
        try { await navigator.clipboard.writeText(val); } catch { f.select(); document.execCommand?.('copy'); }
        s.textContent = 'Skopirano!'; setTimeout(() => { s.textContent = 'Kopiraj'; }, 1500);
      };
    }
    front.hidden = true; content.append(back);
  });
  return front;
}
const INFO = {
  'legislation/info': 'Osnovni podatki o predlogu: vrsta akta, številka EPA, predlagatelj, vrsta postopka in datum začetka postopka.',
  'legislation/procedure': 'Faze zakonodajnega postopka, ki jih je predlog že prestal, in faze, ki ga še čakajo.',
  'legislation/summary': 'Povzetek je samodejno ustvarjen iz besedila dokumentov predloga z velikim jezikovnim modelom in je lahko nenatančen.',
  'legislation/votes': 'Vsa glasovanja v državnem zboru in na delovnih telesih, povezana s predlogom.',
  'legislation/documents': 'Dokumenti predloga, razvrščeni po fazah postopka. Povezave vodijo na spletno stran državnega zbora.'
};
function failIn(front, retry) {
  front.innerHTML = '<div class="state">Podatkov ni bilo mogoče naložiti.<button type="button">Poskusi znova</button></div>';
  front.querySelector('button').onclick = retry;
}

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
function voteItem(v) {
  const a = v.all_votes || {}, n = k => a[k] || 0;
  const total = n('for') + n('against') + n('abstain') + n('absent') + n('did not vote') || 1;
  const pct = k => n(k) / total * 100;
  const bar = (k, cls, sr) => `<div style="width:${pct(k)}%;" class="progress-bar ${cls}"><span class="sr-only">${pct(k)}% ${sr}</span></div>`;
  const col = (k, label, cls) => `<div class="col-xs-3">${n(k)} <div class="type">${label}</div><div class="indicator ${cls}"></div></div>`;
  const icon = v.passed === true ? '<div class="accepted aye"><p><i class="gi gi-ok" aria-label="Sprejet"></i></p></div>'
    : v.passed === false ? '<div class="accepted nay"><p><i class="gi gi-remove" aria-label="Zavrnjen"></i></p></div>'
    : '<div class="accepted"><p><i class="parlaicon parlaicon-unknown" aria-label="Neznano"></i></p></div>';
  return `<div class="session_voting"><div class="clearfix single_voting"><div class="vote-badges"></div>
    <a href="${url.vote(v.session?.id, v.id)}" class="show clearfix">
      <div class="col-md-1 icon-col">${icon}</div>
      <div class="col-md-11 border-left">
        <div class="col-md-6"><div class="session_title"><p>${esc(v.title)}</p></div></div>
        <div class="col-md-6"><div class="session_votes">
          <div class="progress smallbar">${bar('for', 'aye', 'votes for')}${bar('against', 'ney', 'votes against')}${bar('abstain', 'abstention', 'votes abstained')}${bar('absent', 'not', 'not present')}${bar('did not vote', 'none', 'did not vote')}</div>
          <div class="row">${col('for', 'Za', 'aye')}${col('against', 'Proti', 'ney')}${col('abstain', 'Vzdržani', 'abstention')}${col('absent', 'Odsotni', 'not')}</div>
        </div></div>
      </div></a></div></div>`;
}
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
function run(slot, name, title, load, render, opts) {
  const front = card(slot, name, title, opts);
  const go = () => { front.innerHTML = '<div class="loading">Nalagam …</div>'; return load().then(d => render(front, d), () => failIn(front, go)); };
  return go();
}

async function main() {
  if (!id || !/^\d+$/.test(id)) { notFound('Predlog ni določen.'); return; }
  let info;
  const infoFront = card('c-info', 'legislation/info', 'Osnovne informacije');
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
