# Promptar

Știri din AI, tech și finanțe, transformate în prompturi gata de folosit. Plus o bibliotecă de
prompturi pentru firme mici, un atelier care construiește un prompt din șase întrebări și un profil
care intră singur în toate.

E un site static: fără server, fără chei, fără conturi. GitHub Actions aduce știrile în fiecare oră și
îl publică.

## Pornire pe calculatorul tău

```bash
npm install
npm run stiri    # aduce știrile în date/stiri.json
npm run local    # http://localhost:8080
npm test
```

Ai nevoie de Node 22 sau mai nou și de Python 3 (doar pentru serverul local).

## Publicare

1. Pune codul pe `main`.
2. În GitHub: Settings → Pages → Source: **GitHub Actions**.
3. Actions → Promptar → Run workflow. De aici înainte se actualizează singur, din oră în oră.

## Ce schimbi și unde

| Vrei să… | Fișierul |
|---|---|
| adaugi sau scoți o sursă de știri | `date/surse.json` |
| schimbi ce se poate face cu o știre | `date/miscari.js` |
| adaugi un prompt în bibliotecă | `date/prompturi.js` |
| schimbi culorile și fonturile | începutul lui `stil.css` |

Verifică un flux nou înainte să-l adaugi: `npm run stiri -- https://exemplu.ro/feed`.

În prompturi, `{{ceva}}` devine un câmp de completat, iar `{{profil}}` se înlocuiește cu ce a scris
omul la Profil. Testele verifică singure că fiecare câmp are un exemplu.

## Reguli de respectat

- **Cel mult 120 de caractere dintr-un articol de presă.** Atât permite liber art. 94^1 din Legea
  8/1996. Sursele cu `"presa": true` arată numai titlul și linkul; instituțiile și companiile, și un
  extras scurt. Limita e în `scripts/rss.mjs`.
- **Înainte să ceri bani, cere acordul publicațiilor.** Unele permit fluxul RSS doar în scop
  necomercial (Ziarul Financiar) sau cer credit, link și nicio reclamă lângă titluri (TechCrunch).
- **GitHub Pages nu e pentru un serviciu plătit.** E bun pentru lansare și test; când vinzi ceva, mută
  site-ul pe o găzduire care permite asta. Sunt doar fișiere, deci orice găzduire de site-uri statice merge.
- **După 60 de zile fără nicio modificare în repo, GitHub oprește actualizarea din oră în oră.** O
  repornești din Actions.

## Cum e construit

- `scripts/` aduce și curăță știrile (rulează în GitHub Actions).
- `js/logica.js` are regulile: ce intră într-un prompt, ce lipsește, ce știri contează. Fără pagină și
  fără rețea, ca să se poată testa.
- `js/stiri.js`, `prompturi.js`, `atelier.js`, `profil.js` sunt secțiunile; `panou.js` e partea verde,
  comună.
- `js/claude.js` și baza de date din `js/stocare.js` se folosesc numai când pagina e deschisă ca
  artefact în Claude. Pe site, datele rămân în browserul fiecăruia.

Fonturile Space Grotesk și Inter sunt sub licența OFL (în `fonturi/`).
