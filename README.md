# Parlameter – prenova (osnutek)

Osnutek prenove [Parlametra](https://parlameter.si/). Načrt za celotno stran je v [PLAN.md](PLAN.md).

- **Vstopna stran** (`index.html`) – sestava DZ, kartice *Zadnje sprejeto*, *Zadnje v obravnavi* in *Zadnje seje*.
- **Seznam zakonodaje** (`zakonodaja.html`) – brez stolpca EPA, status kot indikator faz postopka (v obravnavi, sprejet, zavrnjen), iskanje, filtri in številčenje strani.
- **Posamezni zakon ali akt** (`zakon.html?id=<id>`) – kopija `parlameter.si/zakonodaja/new/:id`: osnovne informacije, obravnava, povzetek, glasovanja (iskanje, filtra Sprejet/Zavrnjen) in dokumenti.

Strani so statične (HTML, CSS, JavaScript brez knjižnic). Podatke ob vsakem odprtju naložijo v živo iz javnega API-ja `https://data.parlameter.si/v3/cards`.

## Zgradba

- `assets/parlameter.css` – skupni slogi (glava, kartice, indikator faz, izid glasovanja, stanja, noga).
- `assets/parlameter-kartice.css` in `assets/icons/` – slogi in ikone kartic s parlameter.si (Unlicense), za strani, ki so zveste kopije izvirnika.
- `assets/parlameter.js` – skupna koda v objektu `PM`: dostop do API-ja s predpomnilnikom, datumi, slovenske množinske oblike, indikator faz, izid glasovanja, glava in noga ter `PM.url` z naslovi vseh strani (strani, ki jih prenova še nima, vodijo na parlameter.si).
- Vsaka stran ima svoj `.html` in `.js`. Ob spremembi skupnih datotek povečaj oznako `?v=` v vseh `.html`.

## Lokalni zagon

```sh
python -m http.server 8765
```

in odpri `http://localhost:8765`.
