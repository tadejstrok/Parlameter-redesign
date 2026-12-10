/* Posamezni zakon ali akt: zakon.html?id=<id> */
(() => {
const {$, esc, get, url, fmtDate, fmtTime, PROC, STATUS, stepper, phaseLong, finalVote, voteBlock} = PM;
const id = new URLSearchParams(location.search).get('id');
const KIND = {law: 'Zakon', act: 'Akt'};
const PDF = '<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1h9l5 5v13H2z" fill="#fff" stroke="#1e6a85" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 1v5h5" fill="none" stroke="#1e6a85" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 11h8M5 14h8M5 8h3" stroke="#9bb8c6" stroke-width="1.4" stroke-linecap="round"/></svg>';
const DOC_TAG = {proposal: 'predlog', enacted: 'sprejeto besedilo'};

function notFound(msg) {
  $('law').removeAttribute('aria-busy');
  $('law').innerHTML = `<div class="notfound"><p>${esc(msg)}</p><p><a href="${url.legislation()}">← Na seznam zakonodaje</a></p></div>`;
  $('lower').hidden = true;
  $('crumb').textContent = 'Ni najden';
}

/* kratko ime glasovanja: del za » - « (npr. »Glasovanje o zakonu v celoti«) */
function shortTitle(t) {
  const i = (t || '').indexOf(' - ');
  return i > 30 ? t.slice(i + 3) : t;
}

function renderHead(x, proc) {
  document.title = `${x.text} – Parlameter`;
  $('title').textContent = x.text;
  $('crumb').textContent = x.epa ? `EPA ${x.epa}` : KIND[x.classification] || 'Predlog';
  const [lbl, col] = STATUS[x.status] || STATUS.in_procedure;
  $('chips').innerHTML = `<span class="chip st" style="background:${col}">${lbl}</span><span class="chip">${KIND[x.classification] || 'Predlog'}</span>` +
    (proc && PROC[proc.procedure_type] ? `<span class="chip">${esc(PROC[proc.procedure_type])}</span>` : '') +
    (x.epa ? `<span class="chip plain">EPA ${esc(x.epa)}</span>` : '') +
    (x.last_consideration ? `<span class="chip plain">Zadnja obravnava: ${fmtDate(x.last_consideration)}</span>` : '');
  if (proc && proc.considerations) {
    $('proc').innerHTML = stepper(x.status, proc, {big: true, head: false});
    const next = proc.future_considerations?.[0]?.name || (x.status === 'in_procedure' ? (PM.TEMPLATE[proc.procedure_type] || [])
      .find(t => !proc.considerations.some(c => PM.phaseLabel(c.name) === PM.phaseLabel(t))) : null);
    $('next').innerHTML = x.status === 'in_procedure' && next ? `Naslednji korak: <b>${esc(phaseLong(next))}</b>`
      : x.status === 'rejected' ? `Postopek se je ustavil${proc.considerations.length ? ' v fazi <b style="color:#b52a12">' + esc(phaseLong(PM.sortConsiderations(proc.considerations).at(-1).name)) + '</b>' : ''}.` : '';
  } else {
    $('proc').innerHTML = '<p class="muted" style="margin:0;font-size:14px">Podatkov o fazah postopka ni.</p>';
  }
  if (x.abstract) { $('absSec').hidden = false; $('abs').innerHTML = `<div style="font-size:15px;line-height:1.6">${x.abstract}</div>`; }
  $('law').removeAttribute('aria-busy');
}

function renderFinal(votes) {
  const fv = votes.length ? finalVote(votes) : null;
  if (!fv) return;
  $('finalSec').hidden = false;
  const a = fv.all_votes;
  $('final').innerHTML = `<div class="final"><p><b class="res" style="color:${fv.passed ? '#1e6a85' : '#b52a12'}">${fv.passed ? 'Sprejeto' : 'Ni sprejeto'}</b><br>
    ${fmtDate(fv.timestamp)}${fmtTime(fv.timestamp)} · ${esc(fv.session?.name || '')}<br>
    <a href="${url.vote(fv.session?.id, fv.id)}">${esc(shortTitle(fv.title))} ›</a></p>${voteBlock(fv)}</div>`;
}

function renderVotes(votes) {
  if (!votes.length) { $('votes').innerHTML = '<li class="empty">O tem predlogu še ni bilo glasovanj.</li>'; return; }
  $('h-votes').textContent = `Glasovanja (${votes.length})`;
  $('votes').innerHTML = [...votes].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map(v => {
    const org = v.session?.organizations?.[0]?.name || '';
    return `<li><div class="meta"><b class="res" style="color:${v.passed ? '#1e6a85' : '#b52a12'}">${v.passed ? 'Sprejeto' : 'Ni sprejeto'}</b>
      <span>${fmtDate(v.timestamp)}${fmtTime(v.timestamp)}</span><span>${esc(v.session?.name || '')}${org ? ' · ' + esc(org) : ''}</span></div>
      <a class="vt" href="${url.vote(v.session?.id, v.id)}" title="${esc(v.title)}">${esc(shortTitle(v.title))}</a>${voteBlock(v, 'Glasovanje')}</li>`;
  }).join('');
}

function renderDocs(docs, proc) {
  if (!docs.length) { $('docs').innerHTML = '<p class="empty">Dokumentov ni.</p>'; return; }
  $('h-docs').textContent = `Dokumenti (${docs.length})`;
  /* razvrsti po skupinah: najprej predlog, nato faze v vrstnem redu postopka, na koncu ostalo */
  const order = PM.sortConsiderations(proc?.considerations || []).map(c => c.name);
  const groups = new Map();
  docs.forEach(d => { const g = d.group || 'drugo'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(d); });
  const rank = g => (g === 'law' || g === 'act') ? -1 : order.includes(g) ? order.indexOf(g) : 99;
  const label = g => g === 'law' ? 'Predlog zakona' : g === 'act' ? 'Predlog akta' : g === 'drugo' ? 'Drugo' : phaseLong(g);
  $('docs').innerHTML = [...groups.entries()].sort((a, b) => rank(a[0]) - rank(b[0])).map(([g, list]) => {
    const when = proc?.considerations?.find(c => c.name === g)?.timestamp;
    return `<h3>${esc(label(g))}${when ? `<span>${fmtDate(when)}</span>` : ''}</h3><ul>${list.map(d => {
      const tags = d.tags.map(t => DOC_TAG[t.slug]).filter(Boolean);
      return `<li><a href="${esc(d.url)}" target="_blank" rel="noopener">${PDF}<span>${esc(d.name)}${tags.map(t => `<span class="tag">${t}</span>`).join('')}<span class="sr"> (odpre se v novem zavihku)</span></span></a></li>`;
    }).join('')}</ul>`;
  }).join('');
}

async function load() {
  if (!id || !/^\d+$/.test(id)) { notFound('Predlog ni določen. Odpri ga s seznama zakonodaje.'); return; }
  $('votes').innerHTML = PM.skelLi(2);
  $('docs').innerHTML = '<div style="padding:16px 20px;display:grid;gap:12px"><div class="sk" style="width:80%"></div><div class="sk" style="width:65%"></div><div class="sk" style="width:75%"></div></div>';
  let x, proc;
  try {
    [x, proc] = await Promise.all([
      get(`/legislation/single/?id=${id}`).then(d => d.results),
      get(`/legislation/procedure/?id=${id}`).then(d => d.results, () => null)
    ]);
  } catch (e) {
    if (String(e.message) === '404') { notFound('Tega predloga ni v bazi Parlametra.'); return; }
    PM.fail($('proc'), load); $('title').textContent = 'Predloga ni bilo mogoče naložiti'; return;
  }
  if (!x || !x.text) { notFound('Tega predloga ni v bazi Parlametra.'); return; }
  renderHead(x, proc);
  const votes = x.votes || [];
  if (x.status !== 'in_procedure') renderFinal(votes);
  renderVotes(votes);
  renderDocs(x.documents || [], proc);
  PM.stamp($('src'));
}
load();
})();
