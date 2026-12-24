// Ce poți face cu o știre. Fiecare mișcare devine un prompt complet: {{stire}} și {{profil}} se
// completează singure, iar regula despre surse se adaugă la final (vezi promptDinStire).
export const MISCARI = [
  {
    id: 'sens',
    nume: 'Ce înseamnă pentru mine',
    text: `{{stire}}

{{profil}}

Spune-mi ce înseamnă știrea asta pentru mine, în cel mult 200 de cuvinte:
1. Ce s-a schimbat concret, într-o propoziție.
2. Ce efect are asupra veniturilor, costurilor, clienților sau timpului meu. Dacă nu are niciunul, spune „nu te privește” și oprește-te aici.
3. Ce aș face săptămâna asta, în ordinea impactului: maximum 3 lucruri, fiecare de făcut într-o oră.

Separă ce scrie în articol de ce presupui tu.`,
  },
  {
    id: 'scenarii',
    nume: 'Scenarii și riscuri',
    categorii: ['finante'],
    text: `{{stire}}

{{profil}}

Analizează știrea ca pentru o ședință financiară:
1. Trei scenarii pentru următoarele 3–6 luni: cel mai probabil, unul bun, unul rău. Pentru fiecare, ce l-ar declanșa și ce indicator îl confirmă.
2. Cum ajunge fiecare scenariu în firma mea: încasări, costuri, credite, curs valutar, cerere.
3. Un tabel cu riscul, cât de probabil e (mic, mediu, mare), cât de mult doare și ce pot face acum, ieftin.
4. O singură cifră de urmărit și de unde o iau.

Separă faptele din articol de presupunerile tale. E pentru informare: nu-mi recomanda să cumpăr sau să vând nimic.`,
  },
  {
    id: 'folosesc',
    nume: 'Cum folosesc asta',
    categorii: ['ai', 'tech'],
    text: `{{stire}}

{{profil}}

Spune-mi dacă și cum pot folosi lucrul despre care e știrea:
1. Ce face, concret, față de ce exista până acum.
2. Cât costă și ce date îi dau. Dacă nu știi, spune-mi unde verific.
3. Un test de 30 de minute pe o sarcină reală din munca mea: pașii, promptul de folosit și cum îmi dau seama că merită.
4. Când nu merită.

Dacă încă nu se poate folosi sau nu mi se potrivește, spune asta din prima propoziție și oprește-te aici.`,
  },
  {
    id: 'clienti',
    nume: 'Email către clienți',
    text: `{{stire}}

{{profil}}

Scrie un email către clienții mei despre știrea asta. Scopul: să vadă că urmăresc ce îi afectează și să-mi răspundă dacă au o întrebare.

- Subiect de maximum 8 cuvinte, fără exagerări.
- Prima propoziție spune ce se schimbă pentru ei, nu ce s-a întâmplat în lume.
- Explică în cuvinte simple, cu un exemplu în lei sau în ore dacă faptele permit.
- Un singur pas de făcut, cu termen dacă există.
- Sub 130 de cuvinte, cu linkul articolului la final.

Nu promite nimic în numele meu și nu speria oamenii. Unde ai presupus ceva, marchează cu [de verificat].`,
  },
  {
    id: 'linkedin',
    nume: 'Postare LinkedIn',
    text: `{{stire}}

{{profil}}

Scrie o postare de LinkedIn pornind de la știrea asta, din perspectiva mea.

- Primele două rânduri au o părere clară, nu rezumatul știrii.
- Apoi: ce cred majoritatea, ce văd eu altfel, un exemplu din munca mea.
- Încheie cu o întrebare la care clienții mei chiar ar vrea să răspundă.
- 120–180 de cuvinte, paragrafe de 1–2 rânduri, fără hashtaguri și fără emoji.

Nu-mi inventa experiențe. Unde e nevoie de un exemplu real, pune [exemplul meu: …] cu o întrebare care mă ajută să-l completez. Dă-mi două variante cu unghiuri diferite.`,
  },
  {
    id: 'video',
    nume: 'Script video de 45 s',
    text: `{{stire}}

{{profil}}

Scrie-mi un script de video vertical de 45 de secunde despre știrea asta, spus de mine la cameră.

Formatul e un tabel cu trei coloane: secundele, ce spun, ce se vede pe ecran.
- 0–3 s: o cifră sau o consecință adevărată din știre, care oprește degetul.
- 3–35 s: ce s-a întâmplat, de ce contează pentru publicul meu, un exemplu concret.
- 35–45 s: un singur lucru de făcut.

Maximum 110 cuvinte rostite, ca într-o discuție. La final, trei variante de primă frază și descrierea clipului, cu sursa știrii.`,
  },
  {
    id: 'oferta',
    nume: 'Idee de ofertă',
    text: `{{stire}}

{{profil}}

Găsește în știrea asta o oportunitate de vânzare pentru mine:
1. Ce problemă nouă sau mai urgentă creează și căror clienți de-ai mei?
2. Trei oferte pe care le-aș putea vinde în 14 zile cu ce știu deja să fac. Pentru fiecare: rezultatul promis, ce primește clientul, prețul de pornire și de ce acela, ce garanție pot da fără risc.
3. Alege una și scrie mesajul de trimis azi unui client existent, sub 80 de cuvinte.

Dacă știrea nu creează nicio oportunitate reală pentru mine, spune-mi direct, nu forța una.`,
  },
  {
    id: 'simplu',
    nume: 'Explică-mi simplu',
    text: `{{stire}}

Explică-mi știrea ca unui om deștept din alt domeniu, în română, în cel mult 250 de cuvinte:
- întâi esența, în două propoziții;
- apoi cei 3–5 termeni fără de care nu se înțelege, fiecare într-o frază, cu un exemplu de zi cu zi;
- ce se știe sigur, ce nu se știe încă, cine are de câștigat și cine de pierdut;
- la final, o întrebare bună de pus cuiva care lucrează în domeniu.`,
  },
];

export const miscariPentru = (categorie) => MISCARI.filter((m) => !m.categorii || m.categorii.includes(categorie));
