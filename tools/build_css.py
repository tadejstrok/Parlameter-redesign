"""Zgradi assets/parlameter-kartice.css iz slogov parlameter.si (Danes je nov dan, Unlicense).

Zagon iz mape vstopna:  python tools/build_css.py
Viri so v tools/vir-css: style_split.css je files.parlameter.si/scss/style.css z vsakim pravilom
v svoji vrstici (izbor vrstic je spodaj v `ranges`), ostalo so slogi komponent s files.parlameter.si/assets/.
"""
import os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, 'vir-css')
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', 'assets', 'parlameter-kartice.css')
lines = open(src + '/style_split.css', encoding='utf-8').read().split('\n')
ranges = [(6,9),(47,51),(57,59),(70,83),(21,23),(38,40),(85,93),(116,117),(481,506),(594,615),(136,140),(269,275),(289,299),(337,342),(370,388),(396,398),(622,622),(635,635),(651,658),(663,665),(670,675),(817,821),(66,69),(312,312),(420,447),(459,465),(507,534),(568,588),(535,567),(404,406),(466,480),
          # stran poslanca: primerjava povprečje/največ, glava, osnovne informacije, ikone, seznam po dnevih
          (24,26),(261,268),(276,288),(343,345),(407,414),(623,634),(636,650),(697,697),(872,876),(886,891),
          # glava poslanske skupine
          (589,593),
          # iskanje (glava, gumb in okno »Kako iskati?«), statične strani (#about, pravno obvestilo, za medije), 404
          (55,55),(307,307),(400,401),(698,709),(723,727),(804,807),(933,934),(947,973),(1002,1005)]
parts = ['/* Izvlečeno iz https://files.parlameter.si/scss/style.css (Danes je nov dan, Unlicense) */']
for a,b in ranges:
    parts += lines[a-1:b]
base = '\n'.join(parts)
base = base.replace('url(/icons/', 'url(icons/')
comps = ['common-CFrqyOt_','procedure-CVA6kAPq','summary-CObHJl4z','EmptyState-BSH-3TMs','votes-BUWkloUy','ScrollShadow-DS62bp0F','StripedButton-B8Ic15HJ','SearchField-Qm0XgI8U','VoteListItem-CZts76lr','Documents-C_vLQhR1','documents-D2HdBawR','group-attendance-l-rxNRtv','AttendanceByGroups-Cm2uxlaf','BlueButtonList-DW51FgI5','Pagination-DRcfc2mG','SearchDropdown-DDJ04DpB','SortableTable-C2-_X3bv','sessions-DxdoIUng','Legislation-B0AgIgg4','TimeBarChart-BKudksqS']
cs = ['/* Komponente kartic (files.parlameter.si/assets/*.css), brez Vue oznak data-v */']
for c in comps:
    t = open(f'{src}/{c}.css', encoding='utf-8').read()
    if c.startswith('SearchDropdown'):
        # komponenta vsebuje tudi splošna pravila (body, a:focus ...), ki zaradi data-v veljajo le znotraj nje:
        # obdržimo samo pravila za izbirnik
        t = t.replace('.up[data-v', '.search-dropdown-options.up[data-v')
        t = ''.join(r + '}' for r in t.split('}') if 'search-dropdown' in r.split('{')[0])
    # oznako data-v nadomesti selektor enake specifičnosti, ki vedno velja (noben element nima atributa v)
    t = re.sub(r'\[data-v-[0-9a-f]+\]', ':not([v])', t)
    t = t.replace('url(https://files.parlameter.si/icons/', 'url(icons/')
    t = t.replace('url(https://files.parlameter.si/img/loader.gif)', 'none')
    if c.startswith('procedure'):
        t = re.sub(r'(-?\d*\.?\d+)rem', lambda m: f'{float(m.group(1))*10:g}px', t)
        # anchor positioning nadomesti JS (zakon.js: connectors)
        t = re.sub(r'top:anchor\([^;]*\)\);?', '', t)
        t = re.sub(r'bottom:anchor\([^;]*\)\);?', '', t)
        t = re.sub(r'anchor-scope:[^;]*;', '', t)
        t = re.sub(r'anchor-name:[^;]*;', '', t)
    t = t.replace('.session-logo:not([v]){margin-left:0}', '.card-header .session-logo:not([v]){margin-left:0}')
    # stolpec tabele (SortableTable) ne sme veljati za <rect class="bar"> v grafih SVG: CSS širina in višina bi prepisali atributa
    t = t.replace('.bar:not([v]){', 'div.bar:not([v]){')
    # prazno stanje kartice (EmptyState) ne sme veljati za prazen seznam izbirnika (ul.search-dropdown-options.empty), ki bi sicer prekril vnosno polje
    t = t.replace('.empty:not([v]){position:absolute', 'div.empty:not([v]){position:absolute')
    cs.append(t)
comp = '\n'.join(cs).replace('}', '}\n')

# komponente z generičnimi imeni razredov (.name, .votes, .filters ...): namesto oznak data-v
# vsako pravilo omejimo na korenski razred svoje komponente (po zgoščenki data-v)
def scope_rules(css, scopes, default):
    out, i = [], 0
    while i < len(css):
        j = css.find('{', i)
        if j < 0:
            out.append(css[i:]); break
        sel = css[i:j].strip()
        if sel.startswith('@media') or sel.startswith('@supports'):
            d, k = 1, j + 1
            while d:
                d += {'{': 1, '}': -1}.get(css[k], 0); k += 1
            out.append(sel + '{' + scope_rules(css[j + 1:k - 1], scopes, default) + '}'); i = k; continue
        k = css.find('}', j)
        parts = []
        for x in sel.split(','):
            m = re.search(r'\[data-v-([0-9a-f]+)\]', x)
            pre = scopes.get(m.group(1), default) if m else default
            if x.strip().startswith(pre):
                # pravilo se že začne s korenskim razredom: ostane, data-v pa nadomesti :not([v]) (enaka specifičnost)
                parts.append(re.sub(r'\[data-v-[0-9a-f]+\]', ':not([v])', x).strip())
            else:
                parts.append(pre + ' ' + re.sub(r'\[data-v-[0-9a-f]+\]', '', x).strip())
        out.append(','.join(parts) + css[j:k + 1]); i = k + 1
    return ''.join(out)

# vote/single: 84ad0ca5 kartica, 6716ac80 Poslanci, 494b6b0d PoslanskeSkupine, 2cf78491 Result, 67480657 DonutChart
VOTE = {'6716ac80': '.vote-single .vs-mps', '494b6b0d': '.vote-single .vs-parties'}
# osnovne informacije zakona (legislation/info) imajo splošna imena razredov (.bordertop, .parlaicon-container),
# ki jih uporabljata tudi kartici poslanca in skupine: omejene so na korenski razred .osnovne-informacije-zakona
scoped = [('info-CSUukZ8R', {}, '.osnovne-informacije-zakona'), ('single-BEtsm7EC', VOTE, '.vote-single'), ('Tabs-DhLzaslh', {}, '.vote-single'),
          # transkript seje: govor (Speech.vue) omejen na .speech-holder, kartica session/speeches na .multiple-speeches,
          # kartica session/tfidf na ovojni razred .session-tfidf
          ('Speech-D8sCyAe1', {}, '.speech-holder'), ('speeches-C6lFl32h', {}, '.multiple-speeches'), ('tfidf-ql2svan3', {}, '.session-tfidf'),
          # dnevni red in zapisnik seje: kartica session/agenda-items je že omejena na .agenda-items in .agenda-links;
          # točka zapisnika (MinutesItem.vue) uporablja ista imena razredov kot govor, zato je omejena na ovojni razred
          # kartice .session-minutes in mora biti za govorom (kartica session/minutes ima enaka pravila kot session/speeches)
          ('agenda-items-0NkyWwA8', {}, '.agenda-'), ('MinutesItem-5_QH0bfd', {}, '.session-minutes'),
          # seznam poslancev (misc/members): ovojni razred .misc-members
          ('members-By5bRn9Z', {}, '.misc-members'),
          # stran poslanca: vsaka kartica ima ovojni razred (PM.card cls)
          ('ScoreAvgMax-LR5VjX2k', {}, '.score-avg-max'), ('basic-information-aK-xkJWk', {}, '.person-basic-information'),
          ('memberships-W215Ul-T', {}, '.person-memberships'), ('tfidf-DxNQeXPC', {}, '.person-tfidf'),
          ('PersonList-CLRAPvN9', {}, '.votes-in-common'), ('QuestionList-B_WBfKjk', {}, '.question-list'),
          ('Glasovanja-CIPX4xut', {}, '.person-votes'), ('Govori-B1wkr1Ax', {}, '.person-speeches'),
          ('PrisotnostChart-Cnt0xrNE', {}, '.prisotnost-chart'),
          # seznam poslanskih skupin (misc/groups) in osnovne informacije skupine (group/basic-information s PersonWithPosition);
          # druge kartice skupine uporabljajo iste komponente in ovojne razrede kot stran poslanca
          ('groups-p-DCS_tj', {}, '.misc-groups'), ('basic-information-C0U83b2_', {}, '.group-basic-information'),
          # iskanje: splošni iskalnik (.global-search), zakoni, glasovanja in raba skozi čas (zavihki) z ovojnimi razredi kartic
          ('GlobalSearch-CCSMAoMg', {}, '.global-search'), ('TransparentWrapper-4-kB6Z7K', {}, '.global-search'),
          ('legislation-BnIrx-wT', {}, '.search-legislation'), ('votes-BFq5s3qv', {}, '.search-votes'),
          ('Tabs-DhLzaslh', {}, '.search-usage'), ('usage-through-time-in-speeches-DFSSHGGH', {}, '.search-usage')]
sc = ['/* Komponente z generičnimi imeni razredov, omejene na korenski razred: kartica vote/single na .vote-single (.vs-mps = zavihek Poslanci, .vs-parties = Poslanske skupine), govor na .speech-holder, session/speeches na .multiple-speeches, session/tfidf na .session-tfidf */']
for c, scopes, default in scoped:
    t = open(f'{src}/{c}.css', encoding='utf-8').read()
    t = t.replace('url(https://files.parlameter.si/icons/', 'url(icons/')
    t = t.replace('url(https://files.parlameter.si/img/icons/', 'url(icons/')
    # pravilo cilja notranji element podrejene komponente, ki oznake data-v nima: na izvirniku ne velja
    t = t.replace('.blue-button-list-item[data-v-0abdc459]{font-size:12px}', '')
    # .zakon je isti element kot .osnovne-informacije-zakona
    t = t.replace('.zakon h3[data-v-fac733d4]', '.osnovne-informacije-zakona.zakon h3[data-v-fac733d4]')
    if c.startswith('MinutesItem'):
        # govor ima white-space: pre-line (pravilo .speech-holder .speech-text), točka zapisnika na izvirniku ne
        t += '.speech-text[data-v-8de57565]{white-space:normal}'
    sc.append(scope_rules(t, scopes, default))
scoped_css = '\n'.join(sc).replace('}', '}\n')

# Stolpčni graf (BarChart.vue) mora biti za kartico session/tfidf: pravili za .column-label imata
# enako specifičnost in na izvirniku zmaga BarChart, ki se naloži pozneje
t = open(f'{src}/BarChart-CXQ1XVk0.css', encoding='utf-8').read()
t = re.sub(r'\[data-v-[0-9a-f]+\]', ':not([v])', t)
# pravili brez korenskega razreda veljata na izvirniku le znotraj grafa
t = t.replace('.progress_number:not([v])', '.word-list .progress_number').replace('.progress.hugebar:not([v])', '.word-list .progress.hugebar')
scoped_css += '\n/* Stolpčni graf (BarChart.vue) */\n' + t.replace('}', '}\n')

open(out, 'w', encoding='utf-8', newline='\n').write(base + '\n' + comp + '\n' + scoped_css)
s = base + comp + scoped_css
print('bytes', len(s), 'balance', s.count('{') - s.count('}'), 'anchor left:', 'anchor(' in s)
