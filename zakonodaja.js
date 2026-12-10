/* Seznam zakonodaje: iskanje, filtri, razvrščanje, paginacija, faze postopka */
(() => {
const {$, esc, get, url, fmtDate, norm, plural, STATUS, stepper} = PM;
const PER = 10;
const st = {all: [], status: new Set(), kind: new Set(), q: '', asc: false, page: 1};
const procCache = new Map();

/* stanje filtrov v naslovu (#sprejet, #v-obravnavi, #zavrnjen; več hkrati s +, npr. #sprejet+zavrnjen) */
const HASH = {'v-obravnavi': 'in_procedure', sprejet: 'enacted', zavrnjen: 'rejected'};
function fromHash() {
  st.status = new Set(decodeURIComponent(location.hash.slice(1)).split('+').map(h => HASH[h]).filter(Boolean));
  document.querySelectorAll('#fStatus button').forEach(b => b.setAttribute('aria-pressed', st.status.has(b.dataset.v)));
}

function filtered() {
  const q = norm(st.q);
  return st.all.filter(x => (!st.status.size || st.status.has(x.status)) && (!st.kind.size || st.kind.has(x.classification)) && (!q || norm(x.text).includes(q)))
    .sort((a, b) => {
      if (!a.last_consideration !== !b.last_consideration) return a.last_consideration ? -1 : 1;
      const c = (a.last_consideration || '').localeCompare(b.last_consideration || '') || a.id - b.id;
      return st.asc ? c : -c;
    });
}

function render() {
  const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PER));
  st.page = Math.min(st.page, pages);
  const slice = list.slice((st.page - 1) * PER, st.page * PER);
  $('count').textContent = list.length ? `Prikazano ${(st.page - 1) * PER + 1}–${(st.page - 1) * PER + slice.length} od ${list.length} ${plural(list.length, ['predloga', 'predlogov', 'predlogov', 'predlogov'])}` : '';
  $('rows').innerHTML = slice.length ? slice.map(x => `<tr>
      <td class="t"><a href="${url.law(x.id)}">${esc(x.text)}</a><br><span class="kind">${x.classification === 'law' ? 'ZAKON' : 'AKT'}</span></td>
      <td class="d">${fmtDate(x.last_consideration, '—')}</td>
      <td class="s" id="s${x.id}">${procCache.has(x.id) ? cell(x) : '<div class="sk" style="width:50%;margin-bottom:10px"></div><div class="sk" style="width:90%"></div>'}</td></tr>`).join('')
    : '<tr><td colspan="3" class="state">Ni predlogov, ki bi ustrezali iskanju.</td></tr>';
  renderPages(pages);
  slice.filter(x => !procCache.has(x.id)).forEach(x => {
    get(`/legislation/procedure/?id=${x.id}`).then(d => d.results, () => null).then(p => {
      procCache.set(x.id, p);
      const el = $('s' + x.id); if (el) el.innerHTML = cell(x);
    });
  });
}
function cell(x) {
  const p = procCache.get(x.id);
  if (!p || !p.considerations) { const [l, c] = STATUS[x.status] || STATUS.in_procedure; return `<b style="color:${c};font-size:12px">${l}</b>`; }
  return stepper(x.status, p);
}
function renderPages(n) {
  const p = st.page, show = new Set([1, n, p - 1, p, p + 1].filter(i => i >= 1 && i <= n));
  let h = `<button type="button" class="arr" data-p="${p - 1}" aria-label="Prejšnja stran" ${p === 1 ? 'disabled' : ''}>«</button>`, last = 0;
  [...show].sort((a, b) => a - b).forEach(i => {
    if (i - last > 1) h += '<span style="color:#777" aria-hidden="true">…</span>';
    h += `<button type="button" data-p="${i}" ${i === p ? 'aria-current="page"' : ''} aria-label="Stran ${i}">${i}</button>`; last = i;
  });
  $('pages').innerHTML = h + `<button type="button" class="arr" data-p="${p + 1}" aria-label="Naslednja stran" ${p === n ? 'disabled' : ''}>»</button>`;
}

$('pages').addEventListener('click', e => {
  const b = e.target.closest('button[data-p]'); if (!b || b.disabled) return;
  st.page = +b.dataset.p; render(); $('count').scrollIntoView({block: 'nearest'});
});
const toggle = (grp, set) => $(grp).addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on); on ? set().add(b.dataset.v) : set().delete(b.dataset.v);
  st.page = 1; render();
});
toggle('fStatus', () => st.status); toggle('fKind', () => st.kind);
let t; $('q').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value; st.page = 1; render(); }, 200); });
$('sort').addEventListener('click', () => {
  st.asc = !st.asc; st.page = 1;
  $('thDate').setAttribute('aria-sort', st.asc ? 'ascending' : 'descending');
  $('sortIco').style.transform = st.asc ? 'rotate(180deg)' : '';
  render();
});
addEventListener('hashchange', () => { fromHash(); st.page = 1; render(); });

async function load() {
  $('rows').innerHTML = Array.from({length: PER}, () => '<tr><td colspan="3" style="padding:18px 0"><div class="sk" style="width:70%"></div></td></tr>').join('');
  try {
    const d = await get(`/misc/legislation/?id=${await PM.mandate()}&legislation:per_page=2000`);
    st.all = d.results.legislation;
    PM.stamp($('src'));
    render();
  } catch (e) {
    $('rows').innerHTML = '<tr><td colspan="3" class="state">Podatkov ni bilo mogoče naložiti.<button type="button" id="retry">Poskusi znova</button></td></tr>';
    $('retry').onclick = load;
  }
}
fromHash();
load();
})();
