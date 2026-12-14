# Načrt: celoten redesign parlameter.si

Stanje (10. 12. 2026): narejene so **vstopna stran** (`index.html`), **seznam zakonodaje** (`zakonodaja.html`) **posamezni zakon** (`zakon.html?id=`), **posamezno glasovanje** (`glasovanje.html?id=`) **seja z zavihki Zakonodaja, Glasovanja in Transkript** (`seja.html?id=`) **seznam sej** (`seje.html`), **seznam poslancev** (`poslanci.html`), **stran poslanca z zavihki Pregled, Glasovanja in Govori** (`poslanec.html?id=`), **seznam poslanskih skupin** (`skupine.html`) **stran poslanske skupine z zavihki Pregled, Glasovanja in Govori** (`skupina.html?id=`), **iskanje** (`iskanje.html?q=`) in **statične strani** (`pravno-obvestilo.html`, `za-medije.html`, `404.html`, `hvala.html`, `ups.html`), vse z živimi podatki. Faza 0 (skupna plast v `assets/`) je končana; naslovi strani so s parametrom (`?id=`). Vse strani delujejo tudi za **starejše sklice** (`?sklic=9`, `8`, `7`), ki jih izbereš v glavi.

## 1. Kaj vse ima parlameter.si

Popis iz predlog v repozitoriju `parlasite` (`views/*.ejs`) in podatkovnih kartic, ki jih vsaka stran kliče (`data.parlameter.si/v3/cards/...`).

| Sklop | Stran (URL) | Podatkovne kartice |
|---|---|---|
| **Vstopna** ✅ | `/` | misc/seats, misc/sessions, misc/legislation, legislation/procedure, legislation/votes |
| **Zakonodaja** | `/zakonodaja` ✅ | misc/legislation |
| | `/zakonodaja/:id` ✅ (`zakon.html?id=`, po zgledu `/zakonodaja/new/:id`) | legislation/info, legislation/procedure, legislation/summary, legislation/votes, legislation/documents |
| **Seje** | `/seje` ✅ (`seje.html`) | misc/sessions |
| | `/seja/:id/glasovanja` ✅ (`seja.html?id=&zavihek=glasovanja`) | session/single, session/group-attendance, session/votes |
| | `/seja/:id/glasovanje/:vid` ✅ (`glasovanje.html?id=`) | vote/single |
| | `/seja/:id/dnevni-red` ✅ (`seja.html?id=&zavihek=dnevni-red[#<id točke>]`); zavihek je v meniju le, če ima seja točke dnevnega reda (v DZ jih zdaj nima nobena, neposredni naslov pa pokaže dokumente seje); preverjeno s sejo mestnega sveta Ljubljana | session/agenda-items |
| | `/seja/:id/zakonodaja` ✅ (`seja.html?id=&zavihek=zakonodaja`; privzeti zavihek, če seja ima zakonodajo) | session/legislation |
| | `/seja/:id/transkript` ✅ (`seja.html?id=&zavihek=transkript[&page=]`), s citiranjem izbranega besedila (POST `speech/quote`, odpre kartico citata) | session/speeches, session/tfidf |
| | `/seja/:id/zapisnik` ✅ (`seja.html?id=&zavihek=zapisnik[&page=]`); zavihek je v meniju le, če seja nima transkripta in ima zapisnik; besedilo točk je Markdown | session/minutes |
| **Poslanci** | `/poslanci` ✅ (`poslanci.html`) | misc/members |
| | `/poslanec/:slug/pregled` ✅ (`poslanec.html?id=<slug>`) | person/basic-information, recent-activity, monthly-vote-attendance, questions, number-of-questions, vote-attendance, memberships |
| | `/poslanec/:slug/glasovanja` ✅ (`poslanec.html?id=<slug>&zavihek=glasovanja`) | person/votes, most-votes-in-common, least-votes-in-common, agreement-with-group |
| | `/poslanec/:slug/govori` ✅ (`poslanec.html?id=<slug>&zavihek=govori`) | person/speeches, tfidf, number-of-spoken-words, average-number-of-speeches-per-session (vocabulary-size in style-scores na živi strani nista prikazana) |
| **Poslanske skupine** | `/poslanske-skupine` ✅ (`skupine.html`) | misc/groups |
| | `/poslanska-skupina/:slug/pregled` ✅ (`skupina.html?id=<slug>`) | group/basic-information, number-of-questions, vote-attendance, monthly-vote-attendance, questions |
| | `/poslanska-skupina/:slug/glasovanja` ✅ (`skupina.html?id=<slug>&zavihek=glasovanja`) | group/votes, most-votes-in-common, least-votes-in-common, agreement-with-group, unity |
| | `/poslanska-skupina/:slug/govori` ✅ (`skupina.html?id=<slug>&zavihek=govori`) | group/speeches, tfidf |
| **Iskanje** | `/seje/isci?q=` ✅ (`iskanje.html?q=<niz>[&mps=&pgs=]`) | misc/search (namigi), search/speeches, search/legislation, search/votes, search/usage-through-time-in-speeches, search/most-used-by-people, search/usage-by-group; kartice iskanja jemljejo id sklica (4), ne doma (590) |
| **Orodja** | `/orodja` + 5 orodij | tool/comparator (primerjalnik glasovanj), tool/discord (raziskovalec neenotnosti), tool/compass (parlamentarni kompas), tool/word-groups (skupine besed), tool/notifications (obvestila) |
| **Statične** | `/pravno-obvestilo` ✅ (`pravno-obvestilo.html`), `/za-medije` ✅ (`za-medije.html`), 404 ✅ (`404.html`, GitHub Pages jo pokaže za neznane naslove), `/hvala` ✅ (`hvala.html`), `/ups` ✅ (`ups.html`); »o projektu« je zunanja stran parlameter.org | – |

Skupaj približno **25 tipov strani** v 8 sklopih. Kartice za poslance, seje, glasovanja, zakone in iskanje sem preizkusil in vračajo podatke. Orodja z mojimi poskusnimi parametri vračajo 404, zato jih je treba posebej raziskati.

### Sklici

Vsi sklici berejo iz istega API-ja. Kartice doma (misc/seats, members, groups, last-session) jemljejo oznako doma, kartice sklica (misc/sessions, legislation, search/*) oznako sklica; končanim sklicem izvirne strani vsaki kartici dodajo `&date=<konec sklica>`. Pri nas to ureja `assets/parlameter.js` (`MANDATES`, `PM.get`, `PM.url`).

| Sklic | Parameter | Dom | Sklic (id) | Datum | Izvirna stran |
|---|---|---|---|---|---|
| 2026–2030 (10.) | brez | 590 | 4 | – | parlameter.si |
| 2022–2026 (9.) | `sklic=9` | 137 | 2 | 2026-04-04 | ix.parlameter.si |
| 2018–2022 (8.) | `sklic=8` | 1 | 1 | 2022-05-11 | viii.parlameter.si |
| 2014–2018 (7.) | `sklic=7` | 293 | 3 | 2018-06-20 | vii.parlameter.si |

Dnevnega reda in zapisnika nima nobena seja v nobenem sklicu (preverjeno 10. 12. 2026 za Državni zbor in vsa delovna telesa), zato teh dveh zavihkov ni.

## 2. Temelji (faza 0), preden gremo naprej

Zdaj ima vsaka od obeh strani svoj CSS in JS. Pri 25 straneh to ne bo vzdržno, zato najprej:

1. **Skupna plast**: `assets/parlameter.css` (barve, tipografija, kartice, gumbi, oznake) in `assets/parlameter.js` (dostop do API s predpomnilnikom, datumi, slovenske množinske oblike, napake in ponovni poskus, skeletoni).
2. **Skupni gradniki**: glava z navigacijo (Poslanci, Poslanske skupine, Seje, Zakonodaja, Orodja) in iskalnikom, noga, indikator faz, vrstica izida glasovanja, oznaka poslanske skupine, kartica poslanca z
   fotografijo, zavihki, paginacija, filtri.
3. **Naslovi strani**: GitHub Pages ne zna prepisovati poti, zato `/poslanec/123/pregled` ne deluje brez trika. Predlog: strani kot `poslanec.html?id=...&tab=pregled`, ali en sam `404.html`, ki prebere pot in naloži pravo stran (pravi URL-ji, a več zapletov). Odločitev potrebna.
4. **Notranje povezave**: vstopna stran in seznam zakonodaje naj vodita na naše nove strani, ne več na parlameter.si.

## 3. Vrstni red faz

**Odločitev (10. 12. 2026):** vse nadaljnje strani so **zveste kopije trenutnega parlameter.si** – ista razporeditev kartic, besedila, ikone in slogi; brez lastnih oblikovnih rešitev. Vstopna stran in seznam zakonodaje ostaneta prenovljeni. Stran zakona sledi novi različici `parlameter.si/zakonodaja/new/:id`.

Vsaka faza gre po istem postopku: **pregled strani na parlameter.si (oznake HTML, slogi, podatkovne kartice) → izvedba z živimi podatki in istimi slogi → primerjava z izvirnikom v brskalniku (namizje, mobilno) → objava na Pages.**

Slogi kartic so v `assets/parlameter-kartice.css`, izvlečeni iz `files.parlameter.si/scss/style.css` in slogov komponent (`files.parlameter.si/assets/*.css`); koda Parlametra je pod licenco Unlicense. Za nove strani se ta datoteka dopolni z njihovimi komponentami.

| Faza | Kaj | Zakaj v tem vrstnem redu |
|---|---|---|
| 0 ✅ | Temelji (zgoraj) | brez tega se vsaka nova stran podvaja |
| 1 ✅ | **Posamezni zakon** (po zgledu `/zakonodaja/new/8729`) | seznam zakonodaje in vstopna stran že vodita nanj |
| 2 ✅ | **Seje**: seznam sej, seja z zavihki, posamezno glasovanje | glasovanje je jedro Parlametra; vstopna stran kaže zadnje seje |
| 3 ✅ | **Poslanci**: seznam in profil (pregled, glasovanja, govori) | glasovanje vodi do poslancev |
| 4 ✅ | **Poslanske skupine**: seznam in profil | ponovno uporabi gradnike iz faze 3 |
| 5 ✅ | **Iskanje** | rabi rezultate (govori, glasovanja, zakoni), ki jih do takrat že znamo prikazati |
| 6 | **Orodja** | najbolj interaktivna, podatkovni dostop še neraziskan |
| 7 | Statične strani ✅, 404 ✅, zaključni pregled ✅ (dostopnost, hitrost, mobilni pogled v vseh sklicih; 10. 12. 2026); deljenje (OG slike) še ne | zaključek |

## 4. Odprta vprašanja

- **Tehnologija**: ostati pri čistem HTML/JS s skupno plastjo (preprosto, brez gradnje) ali preiti na manjše ogrodje (npr. Vite), ko strani postane veliko. Predlog: čisti HTML/JS, dokler gre.
- **Naslovi strani** (glej 2.3).
- **Transkripti** so dolgi: potrebno postopno nalaganje.
- **Fotografije poslancev**: od kod (parlassets / files.parlameter.si) in v kateri velikosti.
- **Orodja**: preveriti pravilne parametre kartic `tool/*`.

## Zaključni pregled (10. 12. 2026)

Pregledanih 26 vrst strani pri širinah 320, 375, 768, 1024 in 1280 px ter v vseh štirih sklicih: brez napak v skriptah, brez vodoravnega prelivanja, nič ne štrli iz kartic.

- **Dostopnost:** vsaka stran ima natanko en naslov prve ravni (naslovi kartic so `<h1 aria-level="2">`, kadar stran že ima svoj naslov), brez preskočenih ravni, povezava »Preskoči na vsebino«, viden obroč fokusa, imena vseh povezav in gumbov. Kontrast besedila lastnega dizajna je vsaj 4,5 : 1.
- **Namenoma nespremenjeno (kopija izvirnika):** bele številke strani na svetlo modrih krogih (2,2 : 1 in 3,1 : 1), aktivni zavihek (3,1 : 1), izbrani modri gumb (4,3 : 1), napisi pod slikami na strani Za medije (1,5 : 1), poudarjeni naslov vstopne strani (3,1 : 1). Točke sedežnega reda niso dosegljive s tipkovnico (poslanci so na seznamu poslancev).
- **Hitrost:** strani ne čakajo več na `misc/seats`, preden začnejo nalagati svoje podatke; zgodnja povezava do API-ja in pisav (`preconnect`); portreti v transkriptu se nalagajo leno. Prostor za vsebino je med nalaganjem rezerviran (glavni del je visok vsaj za zaslon, kartice brez stalne višine in vrstice filtrov imajo začasno višino), zato vsebina ne skače: premik postavitve (CLS) je z 0,25–0,79 padel na približno 0.
- **Mobilni pogled:** koraki zakonodajne sledi se na ozkem zaslonu skrčijo (šest korakov je prej segalo čez rob).

## Besedila Info na hrbtni strani kartic (10. 12. 2026)

Vseh 49 kartic je primerjanih z izvirnimi besedili (`parlacards/cards/_i18n/sl/**.yaml`, pretvorjenimi iz Markdowna): 43 je enakih izvirniku, pri kartici glasovanja je dodana manjkajoča povezava do DZ RS. Pet kartic strani zakona (Osnovne informacije, Obravnava, Povzetek, Glasovanja, Dokumenti) ima v izvirniku samo »TODO«, zato so besedila napisana na novo v slogu izvirnika (`INFO` v `zakon.js`). Kartice lastnega dizajna (vstopna stran, seznam zakonodaje) imajo svoja besedila; seznam zakonodaje je prirejen po izvirnem `misc/legislation`, ker ima drugačne filtre.

## Barve zakonodajne sledi (14. 12. 2026)

Barva pomeni samo status zakona in je enaka kot na gumbih filtra na seznamu zakonodaje: siva (`#5f6368`) = v obravnavi, modra (`#0a7db3`) = sprejet, rdeča (`#d9381e`) = faza, v kateri je bil predlog zavrnjen (pot do nje je siva). Napredek kaže oblika: poln krog s kljukico, prazen krog, križec. Stanja »preskočeno« ni več (14. 12. 2026): faza brez zapisa pred že opravljeno fazo se izpusti, ker je akt v postopku ni imel (43 od 140 aktov v enofaznem postopku tega sklica gre naravnost na sejo DZ). Barva sledi statusu iz podatkov, zato je predlog z napisom »Sprejet v DZ«, ki ima v podatkih še status »v obravnavi«, siv. Gumba Zakon in Akt sta nevtralna (`#333`), ker nista status. Določeno v `STATUS` in `stepper` (`assets/parlameter.js`).

## Oblika sledi v seznamih (14. 12. 2026)

Sled v seznamih (zakonodaja, vstopna stran, iskanje, seja) nima več napisov pod posameznimi krogi. Nad krogi ostane stavek o naslednjem koraku (»Čaka na odbor«), pod njimi je ena vrstica: vrsta postopka in zaporedna številka koraka, npr. »Skrajšani postopek · korak 2 / 5«. Številka pomeni korak, pri katerem je predlog: v obravnavi naslednja faza, pri zavrnjenem faza zavrnitve, pri sprejetem zadnja. Ime faze je še vedno v namigu (`title`) in v `aria-label` vsakega kroga. Krogi so zato bližje skupaj (44 px namesto 66 px), stolpec Status je ožji (280 px).
