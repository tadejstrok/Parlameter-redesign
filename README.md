# Parlameter – prenova (osnutek)

Osnutek prenove dveh strani [Parlametra](https://parlameter.si/):

- **Vstopna stran** (`index.html`) – sestava DZ, kartice *Zadnje sprejeto*, *Zadnje v obravnavi* in *Zadnje seje*.
- **Seznam zakonodaje** (`zakonodaja.html`) – brez stolpca EPA, status kot indikator faz postopka (v obravnavi, sprejet, zavrnjen), iskanje, filtri in številčenje strani.

Strani so statične (HTML, CSS, JavaScript brez knjižnic). Podatke ob vsakem odprtju naložijo v živo iz javnega API-ja `https://data.parlameter.si/v3/cards`.

## Lokalni zagon

```sh
python -m http.server 8765
```

in odpri `http://localhost:8765`.
