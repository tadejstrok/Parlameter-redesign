/* Seznam poslanskih skupin: skupine.html
   Kopija parlameter.si/poslanske-skupine – kartica misc/groups z izbiro analize
   (parlacards: cards/misc/groups/card.vue, _components/BlueButtonList.vue). */
(() => {
const {esc, get, url, empty, number} = PM;
/* analiza št. vloženih amandmajev je na izvirniku skrita */
const ANALYSES = [
  {id: 'seat_count', label: 'Število sedežev', suffix: ' po številu sedežev'},
  {id: 'vote_attendance', label: 'Prisotnost na glasovanjih', suffix: ' glede na prisotnost na glasovanjih', percent: true},
  {id: 'number_of_questions', label: 'Št. poslanskih vprašanj in pobud', suffix: ' glede na število zastavljenih poslanskih vprašanj in pobud'},
  {id: 'group_unity', label: 'Enotnost glasovanj', suffix: ' glede na enotnost glasovanj', percent: true, precision: 2}
];
const CARD = {"title": "Seznam poslanskih skupin", "info": "<h1>Trenutno aktivne poslanske skupine.</h1>\n<p>Pregled delovanja trenutno aktivnih poslanskih skupin v tem mandatu. Na vrhu kartice lahko s klikom na posamezen zavihek izbiraš med različnimi analizami.</p>\n<p><strong>ŠTEVILO SEDEŽEV</strong></p>\n<p>Prikaz števila poslank in poslancev v posamezni poslanski skupini.</p>\n<p><strong>PRISOTNOST NA GLASOVANJIH</strong></p>\n<p>Povprečna prisotnost članic in članov posamezne poslanske skupine na vseh glasovanjih v tem mandatu.</p>\n<p><strong>ŠTEVILO POSLANSKIH VPRAŠANJ IN POBUD</strong></p>\n<p>Seštevek vseh poslanskih vprašanj in pobud, ki so jih vložile članice in člani posamezne poslanske skupine v tem mandatu.</p>\n<p><strong>ENOTNOST GLASOVANJ</strong></p>\n<p>Analiza enotnosti glasovanj za vsako poslansko skupino. Višji kot je prikazan odstotek, bolj usklajeno so članice in člani skupine glasovali na glasovanjih v tem mandatu.</p>\n<p><strong>RAZNOLIKOST BESEDIŠČA</strong></p>\n<p>Primerjava koeficientov raznolikosti besedišča med poslanskimi skupinami. Višji rezultat pomeni bolj raznoliko besedišče, ki ga članice in člani skupine uporabljajo v svojih govorih.</p>\n<p>Podatke pridobivamo s spletnega mesta <a href=\"https://www.dz-rs.si/\" target=\"_blank\" rel=\"noopener\">DZ RS</a>.</p>\n"};
let analysis = 'seat_count', groups = [], front, box, gen;

function renderList() {
  if (!groups.length) { front.innerHTML = empty('Brez zadetkov.'); return; }
  const a = ANALYSES.find(x => x.id === analysis);
  const max = groups.reduce((m, g) => Math.max(m, g.results?.[analysis]), 0);
  /* vrstni red je vedno po številu sedežev, dolžina stolpca po izbrani analizi (največ 85 %) */
  const rows = groups.slice().sort((x, y) => (y.results?.seat_count || 0) - (x.results?.seat_count || 0)).map(g => {
    const value = g.results?.[analysis] || 0;
    return `<li class="labeled-chart"><div class="column chart-label"><a href="${url.party(g.slug)}" class="funblue-light-hover">${esc(g.acronym || g.name || 'N/A')}</a></div>` +
      `<div class="column chart"><div class="progress hugebar"><div style="width:${max > 0 ? value / max * 85 : 0}%;" class="progress-bar funblue" role="progressbar"></div>` +
      `<div class="progress_number">${number(value, {precision: a.precision || 0, percent: !!a.percent})}</div></div></div></li>`;
  }).join('');
  front.innerHTML = `<ul class="party-list">${rows}</ul>`;
}
function renderGenerator() {
  gen.innerHTML = `<div class="row buttons-row"><div class="col-md-12"><div>
      <ul class="blue-button-list">${ANALYSES.map(a => `<li class="blue-button-list-item${a.id === analysis ? ' is-selected' : ''}" data-analysis="${a.id}" role="button" tabindex="0" aria-pressed="${a.id === analysis}">${a.label}</li>`).join('')}</ul>
      <div class="blue-button-list-mobile"><div class="select"><select aria-label="Analiza">${ANALYSES.map(a => `<option value="${a.id}"${a.id === analysis ? ' selected' : ''}>${a.label}</option>`).join('')}</select></div></div>
    </div></div></div>`;
}
function selectAnalysis(id) {
  if (id === analysis || !ANALYSES.some(a => a.id === id)) return;
  analysis = id;
  gen.querySelectorAll('.blue-button-list-item').forEach(li => { const on = li.dataset.analysis === id; li.classList.toggle('is-selected', on); li.setAttribute('aria-pressed', on); });
  gen.querySelector('.blue-button-list-mobile select').value = id;
  box.querySelector('.card-header h1').textContent = CARD.title + ANALYSES.find(a => a.id === id).suffix;
  renderList();
}

async function main() {
  const mandate = await PM.mandate();
  front = PM.card('c-groups', {name: 'misc/groups', id: PM.HOUSE, title: CARD.title + ANALYSES[0].suffix, full: false, buttons: ['export', 'share', 'embed', 'info'], info: CARD.info, mandate, cls: 'misc-groups'});
  box = front.closest('.card-container');
  box.insertAdjacentHTML('beforebegin', '<div class="party-list-generator"></div>');
  gen = box.previousElementSibling;
  renderGenerator();
  gen.addEventListener('click', e => { const li = e.target.closest('.blue-button-list-item'); if (li) selectAnalysis(li.dataset.analysis); });
  gen.addEventListener('keydown', e => { const li = e.target.closest?.('.blue-button-list-item'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectAnalysis(li.dataset.analysis); } });
  gen.addEventListener('change', e => { if (e.target.matches('.blue-button-list-mobile select')) selectAnalysis(e.target.value); });
  const load = () => get(`/misc/groups/?id=${PM.HOUSE}`).then(d => { groups = d.results || []; renderList(); }, () => PM.failIn(front, load));
  load();
}
main();
})();
