---
name: documente-lipsa
description: >-
  Pentru cabinete de contabilitate: verifică ce documente lipsesc de la fiecare
  client pentru o lună (facturi emise și primite, extrase bancare, pontaje,
  rapoarte Z, deconturi, contracte) și pregătește câte o ciornă de email
  politicoasă pentru fiecare client care mai are de trimis. Recunoaște singur
  e-Facturile din SPV (XML/ZIP). Nu trimite nimic: emailurile rămân ciorne.
  Folosește-l pentru „ce documente lipsesc”, „cine nu mi-a trimis extrasele”,
  „fă-mi emailurile de reamintire”, „am primit documentele de la X”,
  „clientul Y nu a avut mișcări în cont”.
---

# Documente lipsă de la clienți

Totul rulează local cu `documente.py` din acest folder (nu-l găsești?
`find ~/.claude . -path '*documente-lipsa/documente.py' 2>/dev/null | head -1`).
Doar Python 3, fără instalări, fără internet. Nu trimite niciun email: scrie
ciorne `.eml`, pe care omul le deschide, le verifică și le trimite el.

Vorbește cu utilizatorul în română, simplu, fără termeni tehnici.

## Prima dată: configurarea

1. Întreabă unde ține documentele clienților (folderul rădăcină, de exemplu
   `~/Documents/Clienti`). Structura de care e nevoie:
   `RĂDĂCINĂ/<dosarul clientului>/<AAAA-LL>/fișiere` (subfoldere permise).
   Dacă documentele sunt organizate altfel, propune mutarea lor și cere acordul
   înainte să muți sau să redenumești ceva. Nu șterge niciodată fișiere.
2. `python3 documente.py init RĂDĂCINĂ` creează `RĂDĂCINĂ/_cabinet/` cu:
   - `cabinet.ini`: numele cabinetului, cine semnează, telefon, termenul intern
     (ziua din luna următoare, implicit 10) și, opțional, linkul de încărcare.
   - `clienti.csv` (se deschide în Excel): `client;cui;dosar;contact;email;documente;termen_zi`.
     `documente` = codurile așteptate lunar, separate prin spațiu:
     `FE` facturi emise, `FP` facturi primite, `EB` extrase bancare,
     `PO` pontaje, `BZ` rapoarte Z, `DV` deconturi și bonuri, `CT` contracte.
     `dosar` = numele folderului clientului (gol = numele clientului).
     `termen_zi` gol = termenul din `cabinet.ini`.
3. Completează cele două fișiere cu utilizatorul: întreabă datele cabinetului,
   apoi lista de clienți. Dacă are lista într-un Excel sau PDF, citește-l tu și
   scrie `clienti.csv`. Înlocuiește rândurile de exemplu. CUI-ul e important:
   după el se deosebesc e-Facturile emise de cele primite.
4. `python3 documente.py foldere RĂDĂCINĂ --luna AAAA-LL` creează folderul lunii
   pentru fiecare client.

## În fiecare lună

```bash
D=~/.claude/skills/documente-lipsa/documente.py
python3 $D status   RĂDĂCINĂ                 # luna trecută, implicit
python3 $D status   RĂDĂCINĂ --luna 2026-11
python3 $D emailuri RĂDĂCINĂ --luna 2026-11  # ciorne doar pentru cei cu lipsuri
python3 $D emailuri RĂDĂCINĂ --client florarie
python3 $D trimis   RĂDĂCINĂ --client florarie --luna 2026-11
```

`status` scrie și tabelul `_cabinet/rapoarte/status-AAAA-LL.csv`.

### Fișierele neclasificate: aici ajuți tu

Scriptul recunoaște documentele după nume („extras BT”, „facturi emise”) și
e-Facturile după CUI-ul furnizorului. Ce nu recunoaște apare ca
`neclasificat`. Pentru fiecare: deschide fișierul, citește-l și decide codul.
Apoi adaugă un rând în `_cabinet/manual.csv`:

```
client;luna;cod;stare;fisier;nota
Exemplu Construct SRL;2026-11;PO;primit;scan001.pdf;pontaj noiembrie, citit de Claude
```

Dacă nu ești sigur ce document e, întreabă utilizatorul; nu ghici. Rulează
`status` din nou după ce ai scris rândurile.

### Ce spune utilizatorul și ce faci

| utilizatorul spune | faci |
| --- | --- |
| „X nu a avut mișcări în cont în noiembrie” | rând în `manual.csv`: `X;2026-11;EB;nu_are;;fără mișcări` |
| „am primit pontajul de la X pe WhatsApp” | rând cu `stare` = `primit`, fără fișier; propune să salveze fișierul în folderul lunii |
| „fă emailurile” | `emailuri`, arată-i fiecare ciornă, spune unde sunt fișierele `.eml` |
| „le-am trimis” / „am trimis-o pe cea pentru X” | `trimis --client X`; următorul email către X va spune „Revenim” |

## Ciornele de email

Tonul se schimbă singur după câte zile mai sunt până la termenul intern:
peste 5 zile, o cerere obișnuită; 0–5 zile sau o cerere deja trimisă,
o reamintire; după termen, „Urgent”. Fiecare email spune ce lipsește, ce s-a
primit deja și că poate răspunde cu „nu am” pentru ce nu există.

Fișierele `.eml` au marcajul `X-Unsent: 1`: în Outlook se deschid ca mesaj
nou, gata de trimis. Arată-i utilizatorului textul fiecărei ciorne înainte.
Dacă vrea alt ton sau alte cuvinte, rescrie tu textul pentru clientul acela,
dar nu adăuga documente sau termene care nu sunt în `status`.

## Ce nu face

- **Nu trimite emailuri** și nu se conectează la email, SPV sau internet.
- **Nu șterge și nu mută fișiere** fără acordul utilizatorului.
- **Nu inventează:** dacă un document nu e clar, întreabă.
- Datele clienților rămân pe calculatorul cabinetului. Amintește-i
  utilizatorului că fișierele pe care i le citești tu (cele neclasificate)
  sunt trimise către Claude, deci să verifice că planul și contractul de
  prelucrare a datelor cu clienții permit asta.
