/* Ogrodje kartic po zgledu parlameter.si (parlacards: Card/Wrapper, Footer, Info, Share, Embed, Export).
   PM.card(mesto, {name, id, title, full, buttons, info}) vrne element za vsebino kartice. */
(() => {
const {$, esc} = PM;
const KARTICA = 'https://kartica.parlameter.si';
const EXPORT = 'https://data.parlameter.si/v3/export';
const LABEL = {export: 'Izvozi podatke', share: 'Deli', embed: 'Vdelaj', info: 'Info'};

function card(slot, {name, id, title, full = true, half = false, buttons = ['share', 'embed', 'info'], info = '', mandate = 4, cls = ''}) {
  const el = typeof slot === 'string' ? $(slot) : slot;
  el.innerHTML = `<div class="${esc(cls)}"><div class="card-container" data-card="${esc(name)}">
    <div class="card-header"><div class="card-header-border"></div><h1>${esc(title)}</h1></div>
    <div class="card-content${half ? ' half' : full ? ' full' : ''}"><div class="card-content-front"><div class="loading">Nalagam …</div></div></div>
    <div class="card-footer">${buttons.map(b => `<button type="button" class="card-circle-button-vue card-${b}" data-back="${b}" aria-label="${LABEL[b]}"></button>`).join('')}</div>
  </div></div>`;
  const box = el.querySelector('.card-container'), h1 = box.querySelector('.card-header h1');
  const content = box.querySelector('.card-content'), front = content.firstElementChild;
  let back = null;
  box.querySelector('.card-footer').addEventListener('click', e => {
    const b = e.target.closest('button[data-back]'); if (!b) return;
    const was = b.classList.contains('card-exit');
    box.querySelectorAll('.card-footer button').forEach(x => { x.classList.remove('card-exit'); x.setAttribute('aria-label', LABEL[x.dataset.back]); });
    back?.remove(); back = null; front.hidden = false; h1.textContent = title;
    if (was) return;
    b.classList.add('card-exit'); b.setAttribute('aria-label', 'Zapri');
    const kind = b.dataset.back, link = `${KARTICA}/${name}/?id=${id}&locale=sl&template=`;
    const uid = name.replace('/', '_') + '__' + id;
    back = document.createElement('div');
    h1.textContent = LABEL[kind];
    if (kind === 'info') {
      back.className = 'card-content-info';
      back.innerHTML = `<div class="card-back-content"><div class="card-back-info">${info}</div></div>`;
    } else if (kind === 'export') {
      const q = `?id=${encodeURIComponent(id)}&mandate_id=${mandate}`;
      back.className = 'card-content-export';
      back.innerHTML = `<div class="card-back-content"><div class="export-content">
        <a class="btn-parlameter btn btn-full-width btn-blue" href="${EXPORT}/${name}.csv${q}" target="_blank" rel="noopener"><span>Izvozi v .csv</span></a>
        <a class="btn-parlameter btn btn-full-width btn-blue" href="${EXPORT}/${name}.json${q}" target="_blank" rel="noopener"><span>Izvozi v .json</span></a></div></div>`;
    } else {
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

const empty = (text, small) => `<div class="empty"><div class="circle empty-icon${small ? " small" : ""}">${esc(text)}</div></div>`;
function failIn(front, retry) {
  front.innerHTML = '<div class="state">Podatkov ni bilo mogoče naložiti.<button type="button">Poskusi znova</button></div>';
  front.querySelector('button').onclick = retry;
}
/* naloži podatke v kartico; ob napaki ponudi ponovni poskus */
function run(slot, opts, load, render) {
  const front = card(slot, opts);
  const go = () => { front.innerHTML = '<div class="loading">Nalagam …</div>'; return load().then(d => render(front, d), () => failIn(front, go)); };
  go();
  return front;
}
/* odstotek kot na parlameter.si (Intl, sl): »61 %« */
const percent = n => new Intl.NumberFormat('sl', {style: 'percent', maximumFractionDigits: 0, useGrouping: false}).format((n || 0) / 100);

/* ---------- glava seje (parlasite: views/seja/_header.ejs), podatki iz session/single ---------- */
const SESSION_ICON = {regular: 'seja-redna', irregular: 'seja-izredna', correspondent: 'seja-na-daljavo'};
function sessionHeader(s, active) {
  const joint = s.joint_data?.length ? s.joint_data : null;
  PM.$('s-icon').src = `assets/icons/${SESSION_ICON[s.classification] || 'seja-neznana'}.svg`;
  PM.$('s-name').textContent = joint ? 'Skupna seja' : s.name;
  PM.$('s-info').innerHTML = (joint ? joint.map(j => (j.name ? `<h2 class="session-extra-name">${esc(j.name)}</h2>` : '') + (j.organization?.name ? `<h2>${esc(j.organization.name)}</h2>` : '')).join('')
    : `<h2>${esc(s.organizations?.[0]?.name || '')}</h2>`) + `<h3>${PM.fmtDate(s.start_time)}</h3>`;
  const tab = (path, label, icon) => `<li><a href="${PM.url.sessionTab(s.id, path)}" class="${active === path ? 'active' : ''} nav-icon nav-icon-${icon}"${active === path ? ' aria-current="page"' : ''}>${label}</a></li>`;
  PM.$('s-menu').innerHTML = (s.has_legislation ? tab('zakonodaja', 'Zakonodaja', 'overview') : '') +
    (s.has_agenda_items ? tab('dnevni-red', 'Dnevni red', 'overview') : '') +
    (s.has_votes ? tab('glasovanja', 'Glasovanja', 'votings') : '') +
    (s.has_transcript ? tab('transkript', 'Transkript', 'transcripts') : '') +
    (!s.has_transcript && s.has_minutes ? tab('zapisnik', 'Zapisnik', 'transcripts') : '');
}

/* ---------- vrstica glasovanja v seznamu (parlacards: _components/VoteListItem.vue) ---------- */
function voteItem(v, sessionId) {
  const a = v.all_votes || {}, n = k => a[k] || 0;
  const total = n('for') + n('against') + n('abstain') + n('absent') + n('did not vote') || 1;
  const pct = k => n(k) / total * 100;
  const bar = (k, cls, sr) => `<div style="width:${pct(k)}%;" class="progress-bar ${cls}"><span class="sr-only">${pct(k)}% ${sr}</span></div>`;
  const col = (k, label, cls) => `<div class="col-xs-3">${n(k)} <div class="type">${label}</div><div class="indicator ${cls}"></div></div>`;
  const icon = v.passed === true ? '<div class="accepted aye"><p><i class="gi gi-ok" aria-label="Sprejet"></i></p></div>'
    : v.passed === false ? '<div class="accepted nay"><p><i class="gi gi-remove" aria-label="Zavrnjen"></i></p></div>'
    : '<div class="accepted"><p><i class="parlaicon parlaicon-unknown" aria-label="Neznano"></i></p></div>';
  const badges = (v.is_outlier ? '<div class="fire-badge"></div>' : '') + (v.has_outliers ? '<div class="lightning-badge"></div>' : '') +
    (v.has_named_votes === false ? '<div class="hand-badge"></div>' : '');
  return `<div class="session_voting"><div class="clearfix single_voting"><div class="vote-badges">${badges}</div>
    <a href="${PM.url.vote(sessionId ?? v.session?.id, v.id)}" class="show clearfix">
      <div class="col-md-1 icon-col">${icon}</div>
      <div class="col-md-11 border-left">
        <div class="col-md-6"><div class="session_title"><p>${esc(v.title)}</p></div></div>
        <div class="col-md-6"><div class="session_votes">
          <div class="progress smallbar">${bar('for', 'aye', 'votes for')}${bar('against', 'ney', 'votes against')}${bar('abstain', 'abstention', 'votes abstained')}${bar('absent', 'not', 'not present')}${bar('did not vote', 'none', 'did not vote')}</div>
          <div class="row">${col('for', 'Za', 'aye')}${col('against', 'Proti', 'ney')}${col('abstain', 'Vzdržani', 'abstention')}${col('absent', 'Odsotni', 'not')}</div>
        </div></div>
      </div></a></div></div>`;
}

/* ---------- strani (parlacards: _components/Pagination.vue); povezave nosijo data-page ---------- */
function pagesDisplay(page, pages) {
  const all = Array.from({length: pages}, (_, i) => i + 1);
  if (pages <= 7) return all;
  if (page <= 4) return [...all.slice(0, 5), -1, ...all.slice(-1)];
  if (pages - page < 4) return [...all.slice(0, 1), -1, ...all.slice(-5)];
  return [1, -1, page - 1, page, page + 1, -2, pages];
}
function pagination(page, count, perPage) {
  if (count <= perPage) return '';
  const pages = Math.ceil(count / perPage);
  return `<nav class="pagination-container" aria-label="Strani"><ul class="pagination">
      <li class="prev${page === 1 ? ' disabled' : ''}"><a href="#" aria-label="Prejšnja stran" data-page="${page - 1}"><span aria-hidden="true">«</span></a></li>` +
    pagesDisplay(page, pages).map(n => `<li class="${n === page ? 'active' : ''}">${n < 0 ? '<span class="separator">...</span>' : `<a href="#" data-page="${n}"${n === page ? ' aria-current="page"' : ''}>${n}</a>`}</li>`).join('') +
    `<li class="next${page >= pages ? ' disabled' : ''}"><a href="#" aria-label="Naslednja stran" data-page="${page + 1}"><span aria-hidden="true">»</span></a></li></ul></nav>`;
}

/* ---------- izbirnik z iskanjem in več izbirami (parlacards: _components/SearchDropdown.vue) ----------
   items: [{id, label, selected, color?}] – izbira se zapisuje vanje; onChange se pokliče ob vsaki spremembi */
let ddCount = 0;
function dropdown(el, {items, placeholder, label, onChange, alphabetise = true}) {
  const d = {filter: '', active: false, focused: -1}, listId = `dd-list-${++ddCount}`, large = items.some(b => b.color);
  el.innerHTML = `<div class="search-dropdown-clear" role="button" tabindex="0" aria-label="Počisti izbiro" hidden>×</div>
    <input class="search-dropdown-input" type="text" role="combobox" aria-expanded="false" aria-controls="${listId}" aria-label="${esc(label)}" autocomplete="off">
    <span class="search-icon-wrapper"></span><ul class="search-dropdown-options" id="${listId}" role="listbox" aria-multiselectable="true"></ul>`;
  const input = el.querySelector('input'), list = el.querySelector('ul'), clear = el.querySelector('.search-dropdown-clear');
  const shownItems = () => items.filter(b => b.selected || b.label.toLowerCase().includes(d.filter.toLowerCase()))
    .map((b, i) => [b, i]).sort(([a, i], [b, j]) => !!a.selected === !!b.selected ? (alphabetise ? a.label.localeCompare(b.label, 'sl') : i - j) : a.selected ? -1 : 1).map(([b]) => b);
  const mark = text => { const i = d.filter ? text.toLowerCase().indexOf(d.filter.toLowerCase()) : -1;
    return i < 0 ? esc(text) : `${esc(text.slice(0, i))}<b>${esc(text.slice(i, i + d.filter.length))}</b>${esc(text.slice(i + d.filter.length))}`; };
  const draw = () => {
    const shown = shownItems(), n = items.filter(b => b.selected).length;
    input.placeholder = n ? `Izbranih: ${n}` : placeholder;
    clear.hidden = !n;
    list.className = `search-dropdown-options${d.active ? ' visible' : ''}${shown.length ? '' : ' empty'}`;
    input.setAttribute('aria-expanded', d.active);
    list.innerHTML = shown.map((b, i) => `<li class="${b.selected ? 'selected ' : ''}${i === d.focused ? 'focused ' : ''}${large ? 'large' : ''}" data-id="${esc(b.id)}" role="option" aria-selected="${!!b.selected}">
      <div class="search-dropdown-label">${b.color ? `<span style="background:${esc(b.color)};" class="color"></span>` : ''}<span class="label-text"><span class="clamp-lines">${mark(b.label)}</span></span></div></li>`).join('');
  };
  const toggle = id => { const b = items.find(x => String(x.id) === id); if (!b) return; b.selected = !b.selected; draw(); onChange(); };
  const open = on => { d.active = on; if (!on) d.focused = -1; draw(); };
  const focus = (i, kb) => { d.focused = Math.max(Math.min(shownItems().length - 1, i), -1); draw(); if (kb) list.querySelector('.focused')?.scrollIntoView({block: 'nearest'}); };
  input.addEventListener('input', () => { d.filter = input.value; d.focused = -1; list.scrollTop = 0; draw(); });
  input.addEventListener('focus', () => open(true));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); focus(d.focused + 1, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focus(d.focused - 1, true); }
    else if (e.key === 'Enter') { e.preventDefault(); const it = shownItems()[d.focused]; if (it) toggle(String(it.id)); }
    else if (e.key === 'Escape') { open(false); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('li[data-id]'); if (li) toggle(li.dataset.id); });
  list.addEventListener('mouseover', e => { const li = e.target.closest('li[data-id]'); if (!li) return; list.querySelector('.focused')?.classList.remove('focused'); li.classList.add('focused'); d.focused = [...list.children].indexOf(li); });
  list.addEventListener('mouseleave', () => { list.querySelector('.focused')?.classList.remove('focused'); d.focused = -1; });
  const clearAll = () => { items.forEach(b => { b.selected = false; }); draw(); onChange(); };
  clear.addEventListener('click', clearAll);
  clear.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clearAll(); input.focus(); } });
  let downOutside = false;
  const onDown = e => { downOutside = !el.contains(e.target); };
  const onClick = e => { if (!el.isConnected) { document.removeEventListener('mousedown', onDown); document.removeEventListener('click', onClick); return; } if (downOutside && !el.contains(e.target)) open(false); };
  document.addEventListener('mousedown', onDown); document.addEventListener('click', onClick);
  draw();
}

/* število kot na parlameter.si (parlacards: _helpers/numberFormatter.js) */
function number(n, {precision = 0, percent = false} = {}) {
  let prefix = '';
  const min = 10 ** -precision;
  if (n > 0 && n < min) { n = min; prefix = '< '; }
  return prefix + new Intl.NumberFormat('sl', {style: percent ? 'percent' : 'decimal', minimumFractionDigits: precision, maximumFractionDigits: precision, useGrouping: false}).format(percent ? n / 100 : n);
}
const personName = p => !p?.name ? 'Unknown Name' : [p.honorific_prefix, p.name, p.honorific_suffix].filter(Boolean).join(' ');

Object.assign(PM, {card, empty, failIn, run, percent, sessionHeader, voteItem, pagination, dropdown, number, personName});
})();
