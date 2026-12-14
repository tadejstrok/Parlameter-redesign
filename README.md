# Parlameter – prenova (osnutek)

Osnutek prenove [Parlametra](https://parlameter.si/). Načrt za celotno stran je v [PLAN.md](PLAN.md).

- **Vstopna stran** (`index.html`) – sestava DZ kot na parlameter.si (vsaka pika je poslanec: namig z imenom in skupino, klik odpre profil), kartice *Zadnje sprejeto ali zavrnjeno*, *Zadnje v obravnavi* in *Zadnje seje*.
- **Seznam zakonodaje** (`zakonodaja.html`) – brez stolpca EPA, status kot zakonodajna sled: stavek o naslednjem koraku (»Čaka na sejo DZ«), koraki na stalnih mestih po vrsti postopka (Postopek ali 1. obr., Odbor, Seja DZ, 3. obr., Odločitev), korak brez zapisa pred že opravljenim se izpusti (akt ga v postopku ni imel), pri fazi, na katero se čaka, je pobarvana le črta do nje (ista sled je namesto ikone statusa tudi v kartici Zakonodaja na strani seje in v kartici zakonov pri iskanju: `PM.trail`, `PM.fillTrails`); iskanje, filtri in številčenje strani.
- **Posamezni zakon ali akt** (`zakon.html?id=<id>`) – kopija `parlameter.si/zakonodaja/new/:id`: osnovne informacije, obravnava, povzetek, glasovanja (iskanje, filtra Sprejet/Zavrnjen) in dokumenti.
- **Seznam sej** (`seje.html`) – kopija `parlameter.si/seje`: izbira vrste telesa (Državni zbor, kolegij, komisije, odbori), izbirnik delovnih teles, razvrščanje po datumu, strani po 10 sej, izvoz. Vse seje vodijo na `seja.html`.
- **Seja** (`seja.html?id=<id>[&zavihek=zakonodaja|dnevni-red|glasovanja|transkript|zapisnik]`) – kopija `parlameter.si/seja/:id/zakonodaja`, `/dnevni-red`, `/glasovanja`, `/transkript` in `/zapisnik`. Dnevni red in zapisnik sta v meniju le pri sejah, ki ju imajo (v DZ zdaj nobena); neposredni naslov ju odpre vedno, kot na izvirniku. Brez zavihka se odpre privzeti, kot na izvirniku: Zakonodaja, sicer Glasovanja, sicer Transkript; seja brez podatkov pokaže obvestilo. Zavihek *Zakonodaja*: kartica s seznamom zakonov in aktov seje (iskanje po naslovu, filtra Zakon/Akt, razvrščanje po stolpcih, strani po 10, izvoz). Zavihek *Glasovanja*: kartica *Prisotnost poslanskih skupin na glasovanjih seje* in kartica *Glasovanja* (iskanje po naslovu, filtra Sprejet/Zavrnjen, nalaganje ob drsenju, izvoz). Zavihek *Transkript*: kartica *Besede, ki so zaznamovale sejo* in kartica *Transkript seje* (govori po 10 na stran, `&page=<n>#<id govora>` odpre in označi posamezen govor, izvoz; izbor besedila v govoru pokaže gumb z narekovajem, ki citat shrani prek API-ja in odpre kartico citata na kartica.parlameter.si). Dnevnega reda in zapisnika nima nobena seja v nobenem sklicu.
- **Posamezno glasovanje** (`glasovanje.html?id=<id>`) – kopija `parlameter.si/seja/:sid/glasovanje/:id`: glava seje in kartica *Glasovanje* z zavihkoma Poslanci (iskanje, filtri po glasu, krožni grafikon) in Poslanske skupine (razširljivi seznami), izvoz v CSV/JSON.
- **Seznam poslancev** (`poslanci.html`) – kopija `parlameter.si/poslanci`: izbira analize (demografija, prisotnost na glasovanjih, število vprašanj, govori na sejo, izgovorjene besede, ujemanje s poslansko skupino), iskanje po imenu, filtri po poslanski skupini, volilnem okraju in spolu, razvrščanje po stolpcih, strani po 10 poslancev, izvoz.
- **Poslanec** (`poslanec.html?id=<slug>[&zavihek=pregled|glasovanja|govori]`) – kopija `parlameter.si/poslanec/:slug`, `/glasovanja` in `/govori`. Zavihek *Pregled*: osnovne informacije, zadnje aktivnosti, graf prisotnosti skozi čas (SVG, narisan brez knjižnic), poslanska vprašanja, število vprašanj, prisotnost na glasovanjih, članstva. Zavihek *Glasovanja*: seznam glasov z iskanjem in filtri po glasu, kdo glasuje najbolj in najmanj enako, ujemanje s poslansko skupino. Zavihek *Govori*: govori z iskanjem po vsebini in izbiro mesecev, značilne besede, število izgovorjenih besed, povprečno število govorov na sejo. Dolgi seznami se nalagajo sproti ob drsenju.
- **Seznam poslanskih skupin** (`skupine.html`) – kopija `parlameter.si/poslanske-skupine`: skupine s stolpci po izbrani analizi (število sedežev, prisotnost na glasovanjih, število vprašanj in pobud, enotnost glasovanj).
- **Poslanska skupina** (`skupina.html?id=<slug>[&zavihek=pregled|glasovanja|govori]`) – kopija `parlameter.si/poslanska-skupina/:slug`, `/glasovanja` in `/govori`. Zavihek *Pregled*: osnovne informacije (vodja, namestniki, kontakt, omrežja, sedeži, člani), število vprašanj, prisotnost na glasovanjih, graf prisotnosti skozi čas, poslanska vprašanja. Zavihek *Glasovanja*: seznam glasovanj z iskanjem, kdo glasuje najbolj in najmanj enako, ujemanje poslancev s skupino, enotnost glasovanj. Zavihek *Govori*: govori z iskanjem po vsebini in izbiro mesecev, značilne besede.
- **Iskanje** (`iskanje.html?q=<niz>`) – kopija `parlameter.si/seje/isci`: iskalno polje z namigi (poslanci in poslanske skupine), okno *Kako iskati?* in šest kartic z rezultati: nastopi, zakoni, glasovanja (vsi se nalagajo sproti ob drsenju), raba skozi čas (celoten mandat ali zadnje leto), kdo je niz največkrat uporabil in raba po poslanskih skupinah. Nanj vodijo lupa v glavi in značilne besede.
- **Statične strani** – kopije izvirnikov: `pravno-obvestilo.html`, `za-medije.html` (video in slikovno gradivo se nalagata s parlameter.si), `hvala.html`, `ups.html` in `404.html` (z iskalnim poljem; GitHub Pages jo pokaže za neznane naslove).

**Sklici:** vse strani delujejo za sklice 2026–2030 (privzeto), 2022–2026 (`?sklic=9`), 2018–2022 (`?sklic=8`) in 2014–2018 (`?sklic=7`). Sklic izbereš v glavi; izbira odpre vstopno stran tega sklica, vse notranje povezave pa ga nosijo naprej.

Strani so statične (HTML, CSS, JavaScript brez knjižnic). Podatke ob vsakem odprtju naložijo v živo iz javnega API-ja `https://data.parlameter.si/v3/cards`.

## Zgradba

- `assets/parlameter.css` – skupni slogi (glava, kartice, indikator faz, izid glasovanja, stanja, noga).
- `assets/parlameter-kartice.css` in `assets/icons/` – slogi in ikone kartic s parlameter.si (Unlicense), za strani, ki so zveste kopije izvirnika. Datoteko CSS zgradi `python tools/build_css.py` iz virov v `tools/vir-css/`; ne urejaj je ročno.
- `assets/kartice.css` in `assets/kartice.js` – osnova za kopirane strani: nadomestek za Bootstrap 3 (v kaskadni plasti `@layer bootstrap`, da ga slogi Parlametra vedno preglasijo) in ogrodje kartice `PM.card` (gumbi Izvozi, Deli, Vdelaj, Info), glava seje `PM.sessionHeader`, vrstica glasovanja `PM.voteItem`, izbirnik `PM.dropdown`, iskalno polje z namigi `PM.globalSearch`, številčenje strani `PM.pagination` in zapis števil `PM.number`.
- `assets/profil.js` – gradniki kartic, ki si jih delita strani poslanca in poslanske skupine (`PM.profil`): seznam vprašanj, graf prisotnosti, kartica z rezultatom, povprečjem in največ, seznam glasov, seznami poslancev, govori, značilne besede.
- `assets/grafi.js` – grafi SVG brez knjižnic (`PM.grafi`): črtni graf skozi čas z oblačkom, stolpčni graf in tortni graf z oznakami.
- `assets/parlameter.js` – skupna koda v objektu `PM`: dostop do API-ja s predpomnilnikom, datumi, slovenske množinske oblike, indikator faz, izid glasovanja, glava (z izbirnikom sklica) in noga, seznam sklicev `MANDATES` (oznaki doma in sklica v API-ju, datum konca; `PM.get` končanim sklicem doda `&date=`) ter `PM.url` z naslovi vseh strani, ki nosijo izbrani sklic (strani, ki jih prenova še nima, vodijo na parlameter.si).
- Vsaka stran ima svoj `.html` in `.js`. Ob spremembi skupnih datotek povečaj oznako `?v=` v vseh `.html`.

## Lokalni zagon

```sh
python -m http.server 8765
```

in odpri `http://localhost:8765`.
