# Skill-uri Claude pentru cabinete de contabilitate

Primul skill: **`/documente-lipsa`**. În fiecare lună îți spune, pentru fiecare
client, ce documente mai lipsesc (facturi, extrase, pontaje, rapoarte Z) și
îți pregătește emailul de reamintire, politicos și pe numele tău.

**Nu se trimite nimic fără tine:** emailurile rămân ciorne pe care le verifici
și le trimiți tu.

## Ce face

- Se uită în folderul fiecărui client, pe luna respectivă, și vede ce ai primit.
- Recunoaște singur **e-Facturile din SPV** (XML sau ZIP): știe dacă sunt
  emise sau primite, după CUI.
- Documentele cu nume neclar (`scan001.pdf`) le citește Claude și îți spune ce sunt.
- Pentru fiecare client cu lipsuri, scrie un email care spune exact ce lipsește
  și ce ai primit deja. Tonul se schimbă singur pe măsură ce se apropie termenul.
- Îți dă un tabel pentru Excel cu toți clienții: cine a trimis tot, cui îi lipsește ceva.

## Instalare

1. Deschide aplicația desktop Claude, tab-ul **Code** (necesită Claude Pro sau mai mult),
   și alege orice folder.
2. Lipește linkul și scrie **instalează acest skill**:

   ```
   https://github.com/tapusaradu-commits/Ultimate-Accountant
   instalează acest skill
   ```

3. Începe un chat nou în Code și scrie `/documente-lipsa`. Claude te întreabă
   unde ții documentele și te ajută cu restul.

Ai nevoie de Python 3 (`python3 --version`).

**Ca plugin**, în Claude Code: `/plugin marketplace add tapusaradu-commits/Ultimate-Accountant`,
apoi `/plugin install ultimate-accountant@ultimate-accountant`.

### Pentru Claude: ce înseamnă „instalează acest skill”

Copiază folderele `skills/*` în `~/.claude/skills/`. Pe Mac, Linux sau Windows cu Git Bash:

```bash
mkdir -p ~/.claude/skills && d="$(mktemp -d)" && curl -fsSL https://github.com/tapusaradu-commits/Ultimate-Accountant/archive/refs/heads/main.tar.gz | tar -xz -C "$d" && cp -R "$d"/*/skills/* ~/.claude/skills/ && rm -rf "$d" && ls -d ~/.claude/skills/documente-lipsa
```

Apoi spune-i utilizatorului că skill-ul apare într-un chat **nou** în Code, că
are nevoie de Python 3 și să înceapă cu `/documente-lipsa`.

## Exemplu

```
LIPSA Florarie Demo SRL: facturile primite, extrasele bancare (termen 2026-12-08, 4 zile ramase)
OK    Exemplu Construct SRL: complet (termen 2026-12-10, 6 zile ramase)
```

```
Subiect: Reamintire: documentele pentru noiembrie 2026 - termen 8 decembrie 2026

Bună ziua, Ana Marin,

Ne apropiem de termenul de 8 decembrie 2026 pentru documentele din noiembrie 2026.

Mai avem nevoie de:
  - facturile primite (de la furnizori)
  - extrasele bancare

Am primit deja facturile emise, rapoartele Z de la casa de marcat. Vă mulțumim!
```

## Datele tale

Scriptul rulează pe calculatorul tău și nu trimite nimic pe internet.
Documentele pe care i le dai lui Claude să le citească ajung la Claude, deci
verifică termenii planului tău și contractele de prelucrare a datelor cu clienții.

## Promptar

În [`promptar/`](promptar/) e o aplicație separată: știri din AI, tech și finanțe, transformate în
prompturi gata de folosit. Nu se instalează odată cu skill-ul.
