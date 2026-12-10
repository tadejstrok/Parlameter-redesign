/* Ogrodje kartic po zgledu parlameter.si (parlacards: Card/Wrapper, Footer, Info, Share, Embed, Export).
   PM.card(mesto, {name, id, title, full, buttons, info}) vrne element za vsebino kartice. */
(() => {
const {$, esc} = PM;
const KARTICA = 'https://kartica.parlameter.si';
const EXPORT = 'https://data.parlameter.si/v3/export';
const LABEL = {export: 'Izvozi podatke', share: 'Deli', embed: 'Vdelaj', info: 'Info'};

function card(slot, {name, id, title, full = true, buttons = ['share', 'embed', 'info'], info = '', mandate = 4, cls = ''}) {
  const el = typeof slot === 'string' ? $(slot) : slot;
  el.innerHTML = `<div class="${esc(cls)}"><div class="card-container" data-card="${esc(name)}">
    <div class="card-header"><div class="card-header-border"></div><h1>${esc(title)}</h1></div>
    <div class="card-content${full ? ' full' : ''}"><div class="card-content-front"><div class="loading">Nalagam …</div></div></div>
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

const empty = text => `<div class="empty"><div class="circle empty-icon">${esc(text)}</div></div>`;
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

Object.assign(PM, {card, empty, failIn, run, percent});
})();
