# Parlameter – prenova (osnutek)

Osnutek prenove [Parlametra](https://parlameter.si/). Načrt za celotno stran je v [PLAN.md](PLAN.md).

- **Vstopna stran** (`index.html`) – sestava DZ, kartice *Zadnje sprejeto*, *Zadnje v obravnavi* in *Zadnje seje*.
- **Seznam zakonodaje** (`zakonodaja.html`) – brez stolpca EPA, status kot indikator faz postopka (v obravnavi, sprejet, zavrnjen), iskanje, filtri in številčenje strani.
- **Posamezni zakon ali akt** (`zakon.html?id=<id>`) – kopija `parlameter.si/zakonodaja/new/:id`: osnovne informacije, obravnava, povzetek, glasovanja (iskanje, filtra Sprejet/Zavrnjen) in dokumenti.
- **Seznam sej** (`seje.html`) – kopija `parlameter.si/seje`: izbira vrste telesa (Državni zbor, kolegij, komisije, odbori), izbirnik delovnih teles, razvrščanje po datumu, strani po 10 sej, izvoz. Seje z zakonodajo ali glasovanji vodijo na `seja.html`, ostale za zdaj na parlameter.si.
- **Seja** (`seja.html?id=<id>[&zavihek=zakonodaja|glasovanja]`) – kopija `parlameter.si/seja/:id/zakonodaja` in `/glasovanja`. Brez zavihka se odpre privzeti, kot na izvirniku: Zakonodaja, če jo seja ima, sicer Glasovanja. Zavihek *Zakonodaja*: kartica s seznamom zakonov in aktov seje (iskanje po naslovu, filtra Zakon/Akt, razvrščanje po stolpcih, strani po 10, izvoz). Zavihek *Glasovanja*: kartica *Prisotnost poslanskih skupin na glasovanjih seje* in kartica *Glasovanja* (iskanje po naslovu, filtra Sprejet/Zavrnjen, nalaganje ob drsenju, izvoz). Transkript še vodi na parlameter.si; seja brez zakonodaje in glasovanj se tja preusmeri.
- **Posamezno glasovanje** (`glasovanje.html?id=<id>`) – kopija `parlameter.si/seja/:sid/glasovanje/:id`: glava seje in kartica *Glasovanje* z zavihkoma Poslanci (iskanje, filtri po glasu, krožni grafikon) in Poslanske skupine (razširljivi seznami), izvoz v CSV/JSON.

Strani so statične (HTML, CSS, JavaScript brez knjižnic). Podatke ob vsakem odprtju naložijo v živo iz javnega API-ja `https://data.parlameter.si/v3/cards`.

## Zgradba

- `assets/parlameter.css` – skupni slogi (glava, kartice, indikator faz, izid glasovanja, stanja, noga).
- `assets/parlameter-kartice.css` in `assets/icons/` – slogi in ikone kartic s parlameter.si (Unlicense), za strani, ki so zveste kopije izvirnika. Datoteko CSS zgradi `python tools/build_css.py` iz virov v `tools/vir-css/`; ne urejaj je ročno.
- `assets/kartice.css` in `assets/kartice.js` – osnova za kopirane strani: nadomestek za Bootstrap 3 (v kaskadni plasti `@layer bootstrap`, da ga slogi Parlametra vedno preglasijo) in ogrodje kartice `PM.card` (gumbi Izvozi, Deli, Vdelaj, Info), glava seje `PM.sessionHeader` in vrstica glasovanja `PM.voteItem`.
- `assets/parlameter.js` – skupna koda v objektu `PM`: dostop do API-ja s predpomnilnikom, datumi, slovenske množinske oblike, indikator faz, izid glasovanja, glava in noga ter `PM.url` z naslovi vseh strani (strani, ki jih prenova še nima, vodijo na parlameter.si).
- Vsaka stran ima svoj `.html` in `.js`. Ob spremembi skupnih datotek povečaj oznako `?v=` v vseh `.html`.

## Lokalni zagon

```sh
python -m http.server 8765
```

in odpri `http://localhost:8765`.
