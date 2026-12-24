// Biblioteca. În text, {{ceva}} e un câmp de completat, iar {{profil}} devine blocul „Despre mine”.
// `exemple` dă textul gri din fiecare câmp: cheile trebuie să fie exact câmpurile din text (verificat în teste).

export const CATEGORII = [
  { id: 'vanzari', nume: 'Vânzări' },
  { id: 'marketing', nume: 'Marketing' },
  { id: 'bani', nume: 'Bani' },
  { id: 'contabilitate', nume: 'Contabilitate' },
  { id: 'echipa', nume: 'Echipă' },
  { id: 'invatare', nume: 'AI și învățare' },
];

export const PROMPTURI = [
  // ---------- vânzări ----------
  {
    id: 'oferta',
    categorie: 'vanzari',
    titlu: 'Ofertă greu de refuzat',
    descriere: 'Din „ce fac” în „ce primești”: rezultat, termen, garanție, preț.',
    exemple: {
      'ce vinzi': 'Mentenanță pentru centrale termice',
      'cui vinzi': 'Asociații de proprietari cu peste 40 de apartamente',
      'prețul de acum': '900 lei pe lună',
    },
    text: `Vreau o ofertă pe care clientul potrivit s-ar simți prost s-o refuze.

Ce vând: {{ce vinzi}}
Cui: {{cui vinzi}}
Cât cer acum: {{prețul de acum}}

{{profil}}

Lucrează în ordinea asta:
1. Scrie rezultatul pe care îl cumpără de fapt clientul, în cuvintele lui.
2. Listează tot ce îl face să ezite: nu crede că merge, durează, îi cere efort, e riscant, e scump.
3. Pentru fiecare ezitare, propune ceva ce pot adăuga, scoate sau garanta. Notează cât mă costă pe mine: mic, mediu, mare.
4. Compune oferta doar din lucrurile cu valoare mare pentru client și cost mic pentru mine: nume, rezultat, termen, ce include, garanție, preț.
5. Scrie oferta într-un mesaj de maximum 120 de cuvinte, gata de trimis.

Garanția trebuie să fie una pe care o pot respecta și dacă lucrurile merg prost. Dacă prețul e prea mic pentru rezultat, spune-mi și propune altul, cu motivul. Dacă îți lipsește ceva esențial, întreabă-mă înainte.`,
  },
  {
    id: 'email-rece',
    categorie: 'vanzari',
    titlu: 'Primul email către un client nou',
    descriere: 'Scurt, despre el, cu o singură întrebare la final.',
    exemple: {
      'cine e destinatarul': 'Directorul unei firme de transport cu 20 de camioane',
      'ce ai observat': 'Caută de două luni un contabil pe site-urile de joburi',
      'ce îi oferi': 'Preluarea contabilității în 14 zile, fără să angajeze',
    },
    text: `Scrie un prim email către un posibil client care nu mă cunoaște.

Destinatarul: {{cine e destinatarul}}
Ce am observat la firma lui: {{ce ai observat}}
Ce îi pot oferi: {{ce îi oferi}}

{{profil}}

- Începe cu ce am observat, nu cu cine sunt eu.
- O singură idee: problema lui și rezultatul pe care i-l pot aduce.
- Încheie cu o întrebare la care se răspunde cu da sau nu.
- Sub 90 de cuvinte, fără complimente generale și fără „sper că ești bine”.
- Nu inventa rezultate, clienți sau cifre. Dacă mesajul are nevoie de o dovadă, întreabă-mă ce dovadă am.

Dă-mi două variante cu unghiuri diferite, trei subiecte de maximum 5 cuvinte și mesajul de revenire de peste 4 zile.`,
  },
  {
    id: 'revenire',
    categorie: 'vanzari',
    titlu: 'Revenire după o ofertă fără răspuns',
    descriere: 'Trei mesaje care aduc ceva nou, nu „revin la oferta trimisă”.',
    exemple: {
      'ce ai ofertat': 'Site de prezentare, 1.800 euro, gata în 4 săptămâni',
      'cui și când': 'O clinică stomatologică, acum 6 zile',
      'ultima discuție': 'A zis că vorbește cu asociatul',
    },
    text: `Am trimis o ofertă și nu mi s-a răspuns. Scrie-mi trei mesaje de revenire, pentru ziua 3, ziua 7 și ziua 14.

Ce am ofertat: {{ce ai ofertat}}
Cui și când: {{cui și când}}
Ce mi-a spus ultima dată: {{ultima discuție}}

{{profil}}

- Fiecare mesaj aduce ceva nou: un exemplu, un răspuns la o ezitare, o variantă mai mică. Niciunul nu spune doar „revin la oferta trimisă”.
- Ultimul închide politicos subiectul și îi lasă ușa deschisă.
- Sub 60 de cuvinte fiecare, cu tonul unui om ocupat care respectă timpul celuilalt.
- Nu inventa exemple sau clienți: unde ai nevoie de unul, întreabă-mă.

Înainte de mesaje, spune-mi în două rânduri care e motivul cel mai probabil al tăcerii și cum îl verific cu un telefon de două minute.`,
  },
  {
    id: 'prea-scump',
    categorie: 'vanzari',
    titlu: 'Răspunsuri la „e prea scump”',
    descriere: 'Pregătire pentru obiecții, apoi repetiție cu notă.',
    exemple: {
      'ce vinzi și cu cât': 'Curs de Excel pentru firme, 400 lei de persoană',
      'obiecțiile pe care le auzi': 'E scump. Mă mai gândesc. Avem deja pe cineva.',
    },
    text: `Pregătește-mă pentru obiecțiile clienților.

Ce vând și cu cât: {{ce vinzi și cu cât}}
Obiecțiile pe care le aud des: {{obiecțiile pe care le auzi}}

{{profil}}

Fă întâi un tabel, câte un rând pentru fiecare obiecție:
- ce vrea să spună de fapt clientul;
- întrebarea pe care i-o pun înainte să răspund;
- răspunsul meu, de spus în 15 secunde;
- când e mai bine să renunț la client.

Apoi joacă rolul clientului: spune o obiecție, așteaptă răspunsul meu, dă-mi o notă de la 1 la 10 și un singur lucru de îmbunătățit. Continuă cu următoarea.

Nu folosi trucuri de manipulare și nu-mi sugera reduceri ca primă soluție. Dacă nu știi ce dovezi am, întreabă-mă, nu inventa.`,
  },
  {
    id: 'intalnire',
    categorie: 'vanzari',
    titlu: 'Pregătire pentru o întâlnire de vânzare',
    descriere: 'Ipoteze, întrebări în ordinea bună și pasul următor.',
    exemple: {
      'firma și persoana': 'Directorul comercial al unui depozit de materiale',
      'ce știi deja': 'Au deschis al doilea punct de lucru în toamnă',
      'ce vrei să obții': 'O probă plătită de o lună',
    },
    text: `Am o întâlnire cu un posibil client și vreau să intru pregătit.

Cu cine: {{firma și persoana}}
Ce știu deja: {{ce știi deja}}
Ce vreau să obțin la final: {{ce vrei să obții}}

{{profil}}

Dă-mi, pe o pagină:
1. Trei ipoteze despre problema lui și întrebarea cu care o verific pe fiecare.
2. Zece întrebări în ordinea în care le-aș pune, de la simplu la bani și termene.
3. Ce să arăt și ce să nu arăt la prima întâlnire.
4. Trei semne că nu e clientul potrivit.
5. Fraza cu care propun pasul următor.

Dacă poți căuta pe web, caută firma și spune-mi ce ai găsit și unde. Dacă nu poți, nu inventa nimic despre ea.`,
  },
  {
    id: 'pagina-serviciu',
    categorie: 'vanzari',
    titlu: 'Pagina de prezentare a unui serviciu',
    descriere: 'Text de pagină cu cifre și dovezi, fără „soluții inovatoare”.',
    exemple: {
      'serviciul': 'Salarizare pentru firme cu 5–50 de angajați',
      'pentru cine': 'Patroni care o fac acum singuri, în Excel',
      'dovezile tale': '34 de firme în grijă, două păreri scrise',
      'ce să facă vizitatorul': 'Să ceară o ofertă în 2 minute',
    },
    text: `Scrie textul unei pagini de prezentare pentru un serviciu.

Serviciul: {{serviciul}}
Pentru cine: {{pentru cine}}
Dovezile pe care le am: {{dovezile tale}}
Ce vreau să facă vizitatorul: {{ce să facă vizitatorul}}

{{profil}}

Secțiunile, în ordine: titlul cu rezultatul (maximum 10 cuvinte), problema în cuvintele clientului, ce primește, cum decurge în 3 pași, dovezile, prețul sau de la cât pornește, 5 întrebări frecvente, îndemnul final.

Scrie ca un om, cu verbe și cifre. Fără „soluții inovatoare”, „servicii de calitate” sau „echipă dedicată”.
Folosește doar dovezile de la mine, nu inventa altele. Unde lipsește una, lasă un loc marcat cu [dovadă: …] și spune-mi ce să cer unui client.`,
  },

  // ---------- marketing ----------
  {
    id: 'idei-din-intrebari',
    categorie: 'marketing',
    titlu: '30 de idei din întrebările clienților',
    descriere: 'Ce te întreabă oamenii oricum devine conținut pe o lună.',
    exemple: {
      'întrebările clienților': 'Cât durează? Ce pățesc dacă întârzii? De ce să nu fac singur?',
      'unde publici': 'LinkedIn și Facebook',
    },
    text: `Transformă întrebările clienților mei în idei de postări.

Întrebările pe care le primesc: {{întrebările clienților}}
Unde public: {{unde publici}}

{{profil}}

1. Grupează întrebările după ce îl doare pe client: bani, timp, risc, confuzie.
2. Dă-mi 30 de idei într-un tabel: prima frază a postării, întrebarea la care răspunde, formatul (text, video, carusel) și dacă atrage oameni noi sau îi convinge pe cei care mă știu deja.
3. Marchează cele 5 pe care le-ai publica primele și spune de ce.

Fiecare idee trebuie să fie despre ceva concret: „5 sfaturi pentru afacerea ta” nu e o idee. Dacă întrebările mele sunt prea puține, întreabă-mă încă trei lucruri înainte să începi.`,
  },
  {
    id: 'postare-experienta',
    categorie: 'marketing',
    titlu: 'Postare dintr-o experiență reală',
    descriere: 'Un moment adevărat, o singură lecție, două variante.',
    exemple: {
      'ce s-a întâmplat': 'Am pierdut un client de 3.000 lei pe lună pentru că am răspuns după 2 zile',
      'ce ai învățat': 'Primul răspuns contează mai mult decât răspunsul perfect',
    },
    text: `Ajută-mă să scriu o postare dintr-un lucru care mi s-a întâmplat.

Ce s-a întâmplat: {{ce s-a întâmplat}}
Ce am învățat: {{ce ai învățat}}

{{profil}}

- Începe în mijlocul momentului, cu o frază scurtă. Fără „Astăzi vreau să vă povestesc”.
- Păstrează detaliile concrete: sume, zile, replici. Dacă îți lipsesc, întreabă-mă de ele înainte să scrii, nu inventa.
- O singură lecție, spusă o singură dată.
- 100–170 de cuvinte, fără hashtaguri și fără emoji.

Dă-mi două variante: una despre greșeală, una despre rezultat. Apoi spune-mi care propoziție e cea mai slabă și de ce.`,
  },
  {
    id: 'script-video',
    categorie: 'marketing',
    titlu: 'Script de video scurt',
    descriere: '30–45 de secunde, pe secunde, cu 5 variante de început.',
    exemple: {
      'subiectul': 'De ce îți expiră oferta după 10 zile',
      'cine se uită': 'Antreprenori la primul angajat',
      'ce să facă după': 'Să-mi scrie „ofertă” în mesaj',
    },
    text: `Scrie un script de video vertical, spus de mine la cameră.

Subiectul: {{subiectul}}
Cine se uită: {{cine se uită}}
Ce vreau să facă după: {{ce să facă după}}

{{profil}}

Durata: 30–45 de secunde, adică maximum 110 cuvinte rostite.
Formatul: un tabel cu secundele, ce spun și ce se vede pe ecran.
- Primele 3 secunde: o consecință, o cifră sau o greșeală în care se recunoaște cel care se uită.
- Un singur exemplu, cât mai concret.
- Un singur îndemn la final.

Dă-mi 5 variante de primă frază, de la cea mai puternică la cea mai slabă, și spune-mi ce aș putea filma cu telefonul în 10 minute. Nu inventa cifre: dacă ai nevoie de una, întreabă-mă.`,
  },
  {
    id: 'cinci-formate',
    categorie: 'marketing',
    titlu: 'Un text, cinci formate',
    descriere: 'Postare, video, carusel, email și citate din același material.',
    exemple: { 'textul tău': 'Lipește un articol, o postare lungă sau transcrierea unui video' },
    text: `Transformă textul de mai jos în cinci bucăți de conținut.

"""
{{textul tău}}
"""

{{profil}}

Vreau:
1. o postare de LinkedIn de 120–180 de cuvinte;
2. un script video de 45 de secunde;
3. un carusel de 7 pagini, cu maximum 15 cuvinte pe pagină;
4. un email scurt către clienți;
5. trei fraze care merg singure, ca citat.

Fiecare format pornește de la altă idee din text, nu repetă aceeași introducere. Păstrează cuvintele și exemplele mele. Nu inventa fapte care nu sunt în text: dacă un format are nevoie de ceva în plus, întreabă-mă.`,
  },
  {
    id: 'newsletter',
    categorie: 'marketing',
    titlu: 'Newsletter din notițe',
    descriere: 'O idee principală și trei lucruri scurte, sub 300 de cuvinte.',
    exemple: {
      'notițele tale': 'Lucruri notate în ultimele două săptămâni, în orice ordine',
      'cine îl primește': '240 de clienți și foști clienți',
    },
    text: `Fă din notițele mele un newsletter pe care clienții chiar îl citesc.

Notițele: {{notițele tale}}
Cine îl primește: {{cine îl primește}}

{{profil}}

- Subiectul: 3 variante de maximum 45 de caractere, fiecare cu alt motiv de deschis.
- Prima propoziție spune ce câștigă cititorul din email.
- O idee principală, explicată cu un exemplu. Apoi maximum 3 lucruri scurte, fiecare în două rânduri.
- Un singur îndemn la final.
- Sub 300 de cuvinte, ca un mesaj scris unui om, nu unei liste.

Taie tot ce nu-l ajută pe cititor și spune-mi la final ce ai tăiat. Dacă o notiță nu e clară, întreabă-mă ce am vrut să spun, nu ghici.`,
  },
  {
    id: 'studiu-de-caz',
    categorie: 'marketing',
    titlu: 'Studiu de caz dintr-un proiect',
    descriere: 'Înainte, după și ce n-a mers, doar cu cifrele tale.',
    exemple: {
      'situația de la început': 'Un magazin online cu 12% retururi',
      'ce ai făcut': 'Am rescris descrierile și ghidul de mărimi',
      'rezultatul în cifre': 'Retururi 7%, între august și octombrie',
    },
    text: `Scrie un studiu de caz dintr-un proiect terminat.

Clientul și situația de la început: {{situația de la început}}
Ce am făcut: {{ce ai făcut}}
Ce s-a schimbat, în cifre: {{rezultatul în cifre}}

{{profil}}

Structura: rezultatul, în titlu; cum era înainte; ce am încercat și n-a mers; ce am făcut, pas cu pas; cifrele înainte și după, într-un tabel; ce poate lua de aici cineva în aceeași situație. În total, 400–600 de cuvinte.

Folosește doar cifrele de la mine și spune în ce perioadă au fost obținute. Dacă rezultatul putea veni și din altă cauză, menționează asta. Dacă lipsește ceva, întreabă-mă, nu inventa.

La final: varianta de 60 de cuvinte pentru site și două întrebări pe care să i le pun clientului ca să obțin un citat.`,
  },

  // ---------- bani ----------
  {
    id: 'cat-sa-cer',
    categorie: 'bani',
    titlu: 'Cât să cer pentru ce fac',
    descriere: 'Prețul minim, prețul corect și trei pachete, cu toate calculele.',
    exemple: {
      'ce vinzi': 'Audit energetic pentru case',
      'costul tău': '6 ore și 120 lei deplasare',
      'ce câștigă clientul': 'Poate cere finanțare pentru anvelopare',
      'prețurile altora': 'Între 700 și 1.500 lei',
      'ținta lunară': '15.000 lei profit',
    },
    text: `Ajută-mă să stabilesc prețul.

Ce vând: {{ce vinzi}}
Cât mă costă să livrez, în bani și ore: {{costul tău}}
Ce câștigă sau economisește clientul: {{ce câștigă clientul}}
Cât cer alții: {{prețurile altora}}
Cât vreau să câștig: {{ținta lunară}}

{{profil}}

1. Calculează prețul sub care pierd bani. Arată formula și pune timpul meu, taxele și lunile slabe ca ipoteze pe care le pot schimba.
2. Calculează cât ar fi corect față de câștigul clientului.
3. Propune trei pachete: ce include fiecare, prețul și cui i se potrivește.
4. Arată într-un tabel câți clienți pe lună îmi trebuie la fiecare preț ca să-mi ating ținta.
5. Spune-mi ce ai testa întâi și cum îmi dau seama în 30 de zile că prețul e greșit.

Arată toate calculele. Dacă îți lipsește o cifră, întreabă-mă sau folosește o ipoteză marcată clar.`,
  },
  {
    id: 'prag',
    categorie: 'bani',
    titlu: 'De la cât începi să câștigi',
    descriere: 'Pragul de rentabilitate și ce îl mișcă cel mai mult.',
    exemple: {
      'costurile fixe': '9.500 lei: chirie, contabil, un salariu',
      'prețul': '180 lei fără TVA',
      'costul pe unitate': '65 lei fără TVA',
    },
    text: `Calculează de la ce volum începe afacerea mea să câștige.

Costuri fixe pe lună: {{costurile fixe}}
Prețul de vânzare: {{prețul}}
Costul pentru fiecare unitate vândută: {{costul pe unitate}}

1. Pragul de rentabilitate, în bucăți și în lei, cu formula.
2. Un tabel cu profitul la 50%, 100%, 150% și 200% din prag.
3. Ce se întâmplă cu pragul dacă prețul scade cu 10%, dacă fiecare unitate mă costă cu 10% mai mult și dacă se întâmplă amândouă.
4. Care dintre cele trei pârghii (preț, cost pe unitate, costuri fixe) schimbă cel mai mult rezultatul la mine.

Lucrează cu sume fără TVA. Dacă cifrele mele par să includă TVA sau lipsește o categorie de costuri, întreabă-mă înainte să calculezi.`,
  },
  {
    id: 'cash-flow',
    categorie: 'bani',
    titlu: 'Banii din cont pe 13 săptămâni',
    descriere: 'În ce săptămână rămâi fără bani și ce faci până atunci.',
    exemple: {
      'soldul de azi': '42.000 lei',
      'de încasat': '18.000 lei pe 15 ianuarie, 9.000 lei fără dată',
      'de plătit': 'TVA 7.200 lei pe 25, marfă 11.000 lei pe 30',
      'ce se repetă lunar': 'Salarii 14.000 lei, chirie 3.500 lei, abonamente 6.000 lei încasați',
      'suma sub care nu cobori': '10.000 lei',
    },
    text: `Fă-mi o previziune de numerar pe următoarele 13 săptămâni.

Banii din cont azi: {{soldul de azi}}
Ce am de încasat și când: {{de încasat}}
Ce am de plătit și când: {{de plătit}}
Ce se repetă în fiecare lună: {{ce se repetă lunar}}
Suma sub care nu vreau să cobor: {{suma sub care nu cobori}}

1. Un tabel pe săptămâni: sold la început, încasări, plăți, sold la final. Marchează săptămânile în care cobor sub limită.
2. A doua variantă, în care clienții plătesc cu 3 săptămâni mai târziu.
3. Cinci acțiuni ca să nu ajung acolo, ordonate după câți bani aduc și cât de repede.

Nu inventa încasări. Dacă lipsește o dată sau o sumă, pune-o separat, la „de clarificat”.`,
  },
  {
    id: 'investitie',
    categorie: 'bani',
    titlu: 'Merită investiția asta?',
    descriere: 'Trei variante de recuperare a banilor și motive să n-o faci.',
    exemple: {
      'investiția': 'Un utilaj de tăiat, în locul colaboratorului',
      'costul total': '85.000 lei, plus 400 lei pe lună întreținere',
      'ce aduce': 'Economisesc 6.000 lei pe lună și livrez cu 3 zile mai repede',
    },
    text: `Ajută-mă să decid dacă merită o investiție.

Ce vreau să cumpăr sau să fac: {{investiția}}
Cât costă în total, cu întreținere: {{costul total}}
Ce cred că îmi aduce: {{ce aduce}}

{{profil}}

1. În câte luni îmi recuperez banii, în trei variante: cum sper, realist, prost. Arată calculele într-un tabel.
2. Ce trebuie să fie adevărat ca varianta realistă să se întâmple și cum verific ieftin fiecare lucru, înainte să cheltuiesc tot.
3. Ce altceva aș putea face cu aceiași bani și același timp.
4. Ce pierd dacă aștept 6 luni.
5. Ce ai face în locul meu: da, nu sau test mic, cu o propoziție de motivare.

Caută activ motive să n-o fac, fiindcă eu deja vreau s-o fac. Dacă îți lipsește o cifră, întreabă-mă.`,
  },
  {
    id: 'cifre-pe-inteles',
    categorie: 'bani',
    titlu: 'Cifrele firmei, pe înțelesul meu',
    descriere: 'Lipești balanța, afli cum stai și ce să-ți întrebi contabilul.',
    exemple: { 'balanța sau contul de profit': 'Lipește cifrele din Excel, fără nume și CUI' },
    text: `Explică-mi cifrele firmei mele ca unui antreprenor, nu ca unui contabil.

Datele:
{{balanța sau contul de profit}}

{{profil}}

1. În trei propoziții, cum stă firma.
2. De unde vin banii și unde se duc, cu primele 5 categorii de cheltuieli ca procent din venituri.
3. Ce s-a schimbat față de perioada trecută, dacă ți-am dat ambele perioade.
4. Trei lucruri care te-ar îngrijora și întrebarea de pus contabilului pentru fiecare.
5. O singură cifră pe care s-o urmăresc săptămânal.

Folosește numai datele mele și arată cum ai calculat fiecare procent. Dacă ceva nu se leagă sau lipsește, spune-mi, nu inventa.`,
  },
  {
    id: 'tinta',
    categorie: 'bani',
    titlu: 'De la țintă la ce fac săptămâna asta',
    descriere: 'Calculul invers: venit, clienți, oferte, discuții, telefoane.',
    exemple: {
      'ținta și termenul': '1.000.000 euro venituri în 3 ani',
      'ce vinzi și cu cât': 'Abonament de 49 euro pe lună pentru firme',
      'unde ești acum': '4 clienți, 200 euro pe lună, 6 oferte trimise',
    },
    text: `Pornește de la ținta mea și spune-mi ce trebuie să fac în fiecare săptămână.

Ținta de venit și termenul: {{ținta și termenul}}
Ce vând și cu cât: {{ce vinzi și cu cât}}
Unde sunt acum (clienți, venit lunar, oferte trimise): {{unde ești acum}}

{{profil}}

1. Calculul invers, într-un tabel: venit, clienți, oferte, discuții, oameni contactați pe săptămână. La fiecare treaptă, spune ce rată de conversie ai presupus.
2. Dacă ținta cere mai mult decât pot livra, arată unde se rupe: preț, capacitate sau număr de clienți.
3. Trei drumuri: mai mulți clienți, preț mai mare, clienți care rămân mai mult. Care cere cea mai mică schimbare?
4. Planul pe 90 de zile: ce fac săptămânal, ce măsor, când schimb direcția.
5. Ce să nu fac în perioada asta.

Nu mă încuraja. Dacă ținta nu iese cu cifrele astea, spune-mi exact ce trebuie schimbat. Dacă îți lipsește o cifră, întreabă-mă.`,
  },

  // ---------- contabilitate ----------
  {
    id: 'documente-lipsa',
    categorie: 'contabilitate',
    titlu: 'Email pentru documente lipsă',
    descriere: 'Listă de bifat, termen clar și varianta de WhatsApp.',
    exemple: {
      'clientul': 'Firmă de construcții, patron mereu pe șantier',
      'ce lipsește': '3 facturi din noiembrie: 1.240 lei pe 5, 380 lei pe 12, 2.100 lei pe 28',
      'termenul': 'Vineri, până la ora 12',
      'a câta oară ceri': 'A doua',
    },
    text: `Scrie-i unui client ca să-mi trimită documentele care lipsesc.

Clientul: {{clientul}}
Ce lipsește și pe ce lună: {{ce lipsește}}
Până când am nevoie: {{termenul}}
A câta oară cer: {{a câta oară ceri}}

{{profil}}

- Subiectul: luna și numărul documentelor lipsă.
- Prima propoziție: ce am nevoie și până când.
- Documentele într-o listă numerotată, cu suma și data, ca să le poată bifa.
- O propoziție despre ce se întâmplă concret dacă nu le primesc. Fără amenințări și fără articole de lege.
- Cel mai simplu mod de a le trimite: poză cu telefonul, răspuns la email.
- Sub 120 de cuvinte. Dacă e a treia oară, mai ferm și la fel de politicos.

Scrie și varianta de WhatsApp, în maximum 40 de cuvinte. Nu inventa sume sau date: dacă lipsește una, întreabă-mă.`,
  },
  {
    id: 'explica-clientului',
    categorie: 'contabilitate',
    titlu: 'Explică-i clientului o noțiune',
    descriere: 'Fără jargon, cu exemplu din domeniul lui și listă de verificat.',
    exemple: {
      'noțiunea': 'Diferența dintre profit și banii din cont',
      'cine e clientul': 'Are o cafenea și doi angajați',
      'de ce întreabă': 'Are profit pe hârtie, dar nu are bani de salarii',
    },
    text: `Explică-i unui client, fără jargon, o noțiune contabilă.

Noțiunea: {{noțiunea}}
Cine e clientul: {{cine e clientul}}
De ce întreabă: {{de ce întreabă}}

{{profil}}

- Răspunsul direct, în două propoziții.
- Un exemplu cu cifre rotunde, din domeniul lui.
- Ce are el de făcut, dacă are ceva.
- Greșeala pe care o fac alții în situația asta.

Sub 180 de cuvinte, ca un email.

Cotele, plafoanele și termenele se schimbă: unde apare unul, scrie lângă el [de verificat]. La final, listează separat tot ce trebuie să verific eu în legislația în vigoare înainte să trimit. Dacă nu ești sigur de ceva, spune-mi, nu inventa.`,
  },
  {
    id: 'raspuns-adresa',
    categorie: 'contabilitate',
    titlu: 'Răspuns la o adresă sau notificare',
    descriere: 'Proiect de răspuns cu fapte și anexe, de verificat cu un consultant.',
    exemple: {
      'textul adresei': 'Lipește textul fără nume, CNP sau CUI',
      'situația reală': 'Factura a fost declarată de două ori, din greșeală',
      'documentele': 'Factura, extrasul de cont, recipisa depunerii',
    },
    text: `Ajută-mă să pregătesc răspunsul la o adresă oficială.

Textul adresei, fără date personale: {{textul adresei}}
Situația reală: {{situația reală}}
Documentele pe care le avem: {{documentele}}

1. Spune-mi pe scurt ce cere adresa, până când și ce urmează dacă nu răspundem, exact cum scrie în text.
2. Listează ce dovedesc documentele noastre și ce nu acoperă.
3. Scrie proiectul de răspuns: referința, faptele în ordine cronologică, anexele numerotate, solicitarea noastră. Ton neutru, fără recunoașteri de vină și fără afirmații pe care documentele nu le susțin.
4. Pune la final întrebările la care trebuie să răspundă un consultant fiscal sau un avocat înainte de trimitere.

Nu cita articole de lege din memorie: unde crezi că e nevoie de unul, scrie [temei de verificat] și ce ar trebui să prevadă. Dacă îți lipsește un fapt, întreabă-mă.`,
  },
  {
    id: 'inchidere-luna',
    categorie: 'contabilitate',
    titlu: 'Lista de verificare la închiderea lunii',
    descriere: 'Pași, responsabili și controale pe care le poate urma un coleg nou.',
    exemple: {
      'cum lucrați acum': 'Doi oameni, 60 de firme, actele vin pe email și WhatsApp',
      'programul folosit': 'SAGA și Excel',
      'unde apar greșeli': 'Facturi dublate și încasări fără document',
    },
    text: `Fă-mi o listă de verificare pentru închiderea lunii, pe care s-o poată urma și un coleg nou.

Cum lucrăm acum: {{cum lucrați acum}}
Programul folosit: {{programul folosit}}
Unde apar cele mai multe greșeli: {{unde apar greșeli}}

{{profil}}

- Un tabel cu pasul, cine îl face, ziua din lună, cum verific că e gata și ce fac dacă nu iese.
- Întâi pașii care îi blochează pe ceilalți.
- Maximum 20 de pași. Marchează separat ce se poate verifica dintr-un raport.
- Pentru fiecare greșeală frecventă, un control care o prinde înainte de declarații.

Lasă goală ziua din lună acolo unde depinde de lege: termenele fiscale le completez eu. Dacă felul în care lucrăm nu e clar, întreabă-mă maximum 5 lucruri înainte să începi.`,
  },
  {
    id: 'oferta-contabilitate',
    categorie: 'contabilitate',
    titlu: 'Ofertă de contabilitate pentru o firmă',
    descriere: 'Pornește de la ce l-a supărat la contabilul de dinainte.',
    exemple: {
      'firma': 'Magazin online, 300 de facturi pe lună, 4 angajați',
      'ce îi trebuie': 'Contabilitate, salarizare și un raport lunar',
      'ce l-a supărat': 'Afla de probleme după termen',
      'prețul tău': '1.400 lei pe lună',
    },
    text: `Scrie o ofertă de servicii de contabilitate pentru un posibil client.

Firma: {{firma}}
Ce îi trebuie: {{ce îi trebuie}}
Ce l-a supărat la contabilul de dinainte: {{ce l-a supărat}}
Prețul meu: {{prețul tău}}

{{profil}}

- Începe cu problema lui, în două propoziții, nu cu istoricul cabinetului.
- Ce primește în fiecare lună, în cuvintele lui: ce află, când, de la cine.
- Ce nu e inclus și cât costă separat, ca să nu apară discuții mai târziu.
- Primele 30 de zile: cum preluăm actele și ce are el de făcut.
- Prețul și pasul următor.

Maximum o pagină, fără „gamă completă de servicii”. Nu promite nimic ce nu ți-am spus: dacă lipsește ceva, întreabă-mă. La final, spune-mi trei motive pentru care ar refuza și cum schimb oferta pentru fiecare.`,
  },
  {
    id: 'discutia-lunara',
    categorie: 'contabilitate',
    titlu: 'Discuția lunară cu clientul',
    descriere: '15 minute care arată că știi ce urmează, nu doar ce a fost.',
    exemple: {
      'clientul': 'Restaurant cu 12 angajați',
      'cifrele': 'Noiembrie: venituri 140.000, marfă 61.000, salarii 48.000. Octombrie: 155.000, 58.000, 47.000',
      'planurile lui': 'Vrea să deschidă a doua locație',
    },
    text: `Pregătește-mi discuția de 15 minute cu un client despre luna lui.

Clientul: {{clientul}}
Cifrele lunii și ale lunii trecute: {{cifrele}}
Ce știu despre planurile lui: {{planurile lui}}

{{profil}}

1. Deschiderea: lucrul cel mai important din cifre, într-o propoziție pe care o înțelege oricine.
2. Două lucruri bune și două care cer o decizie, fiecare cu cifra lui.
3. Trei întrebări care îl fac să vorbească despre ce urmează: angajări, investiții, contracte.
4. Un serviciu de-al meu care l-ar ajuta acum, doar dacă reiese din cifre.
5. Mesajul de după discuție, cu ce am stabilit, sub 80 de cuvinte.

Calculează diferențele față de luna trecută și arată-mi-le într-un tabel. Nu trage concluzii pe care cifrele nu le susțin. Dacă lipsește o cifră importantă, întreabă-mă.`,
  },

  // ---------- echipă ----------
  {
    id: 'procedura',
    categorie: 'echipa',
    titlu: 'Procedură din explicația ta',
    descriere: 'Dictezi cum faci, primești pași pe care îi poate urma altcineva.',
    exemple: {
      'explicația ta': 'Povestește ca la telefon cum faci, de la început la sfârșit',
      'cine o folosește': 'O colegă nouă, în prima ei lună',
    },
    text: `Transformă explicația mea într-o procedură pe care o poate urma cineva din prima.

Cum fac eu lucrul ăsta: {{explicația ta}}
Cine o va folosi: {{cine o folosește}}

- Începe cu: când se folosește, cât durează, ce trebuie să ai la îndemână.
- Pași numerotați, câte o acțiune pe pas, fiecare începând cu un verb.
- La pașii unde se poate greși: cum arată bine și ce faci dacă nu arată așa.
- La final, un test de 3 întrebări: cine răspunde corect poate lucra singur.

Unde explicația mea sare un pas, nu inventa: pune întrebarea chiar acolo, marcată cu [de lămurit].`,
  },
  {
    id: 'minuta',
    categorie: 'echipa',
    titlu: 'Din întâlnire în sarcini',
    descriere: 'Ce s-a hotărât, cine face, până când și ce a rămas în aer.',
    exemple: { 'notițele întâlnirii': 'Lipește notițele sau transcrierea' },
    text: `Fă din notițele întâlnirii o minută scurtă și o listă de sarcini.

Notițele sau transcrierea:
{{notițele întâlnirii}}

1. Ce s-a hotărât, câte un rând pentru fiecare hotărâre.
2. Un tabel cu sarcina, cine o face, până când și cum știm că e gata.
3. Ce a rămas în aer și cine trebuie să decidă.
4. Mesajul de trimis participanților, sub 100 de cuvinte.

Dacă o sarcină nu are responsabil sau termen, scrie „nestabilit”, nu inventa. Separă ce s-a hotărât de ce s-a discutat doar.`,
  },
  {
    id: 'anunt-angajare',
    categorie: 'echipa',
    titlu: 'Anunț de angajare cinstit',
    descriere: 'Atrage omul potrivit și îi lasă pe ceilalți să renunțe singuri.',
    exemple: {
      'postul': 'Tehnician service, Timișoara',
      'primele 90 de zile': 'Preia singur 5 intervenții pe zi',
      'salariul și programul': '5.500–7.000 lei net, luni–vineri',
      'ce e greu': 'Mult condus și clienți nervoși iarna',
    },
    text: `Scrie un anunț de angajare care atrage omul potrivit și îi îndepărtează pe ceilalți.

Postul: {{postul}}
Ce va face în primele 90 de zile: {{primele 90 de zile}}
Salariul și programul: {{salariul și programul}}
Ce e greu la jobul ăsta: {{ce e greu}}

{{profil}}

- Începe cu ce va realiza omul, nu cu „companie dinamică în plină dezvoltare”.
- Maximum 4 cerințe, doar cele fără de care chiar nu se poate.
- Salariul la vedere și, cinstit, ce e greu.
- O probă de maximum 20 de minute în loc de scrisoare de intenție.
- Sub 250 de cuvinte, fără criterii de vârstă, sex sau altele care discriminează.

La final, 6 întrebări de interviu legate de primele 90 de zile și cum arată un răspuns bun la fiecare. Nu inventa beneficii: dacă lipsește ceva important, întreabă-mă.`,
  },
  {
    id: 'discutie-grea',
    categorie: 'echipa',
    titlu: 'O discuție grea cu un coleg',
    descriere: 'Primele trei propoziții, reacțiile posibile și o repetiție.',
    exemple: {
      'ce s-a întâmplat': 'A întârziat de trei ori la client luna asta',
      'ce vrei să se schimbe': 'Să anunțe cu o oră înainte când nu ajunge',
      'cum va reacționa': 'Va da vina pe trafic',
    },
    text: `Pregătește-mă pentru o discuție dificilă cu un coleg.

Ce s-a întâmplat: {{ce s-a întâmplat}}
Ce vreau să se schimbe: {{ce vrei să se schimbe}}
Cum cred că va reacționa: {{cum va reacționa}}

1. Primele trei propoziții, de spus cuvânt cu cuvânt: faptul, efectul, ce îmi doresc. Fără etichete și fără „mereu” sau „niciodată”.
2. Două întrebări prin care aflu varianta lui înainte să trag concluzii.
3. Ce spun dacă neagă, dacă se supără, dacă doar promite.
4. Înțelegerea de la final: ce, până când, când vorbim din nou.

Apoi joacă rolul colegului și hai să repetăm. Oprește-mă când atac persoana în loc de faptă. Dacă îți lipsește un detaliu care schimbă tonul, întreabă-mă înainte.`,
  },
  {
    id: 'automatizare',
    categorie: 'echipa',
    titlu: 'Ce automatizez întâi',
    descriere: 'Ordonat după orele câștigate, cu un test de o săptămână.',
    exemple: {
      'sarcinile și orele': 'Facturi 6 ore, răspunsuri la clienți 8 ore, rapoarte 3 ore',
      'programele folosite': 'Gmail, Excel, SmartBill, WhatsApp',
    },
    text: `Ajută-mă să aleg ce automatizez întâi.

Ce facem în fiecare săptămână și cât durează: {{sarcinile și orele}}
Programele pe care le folosim: {{programele folosite}}

{{profil}}

1. Un tabel cu sarcina, orele pe lună, cât de repetitivă e, cât costă o greșeală și cât de greu se automatizează (note de la 1 la 5).
2. Primele 3, ordonate după orele câștigate față de efort.
3. Pentru prima: pașii, uneltele (întâi cele pe care le am deja), cât costă pe lună și unde rămâne un om să verifice.
4. Un test de o săptămână care arată dacă merită.
5. Ce să nu automatizez și de ce.

Dacă o sarcină ar trebui pur și simplu eliminată, spune-mi asta înainte să propui o unealtă. Spune-mi unde ar ajunge date personale sau ale clienților într-un serviciu din afară. Dacă nu știi sigur ce poate un program, spune „de verificat”, nu inventa.`,
  },
  {
    id: 'prioritati',
    categorie: 'echipa',
    titlu: 'Prioritățile săptămânii',
    descriere: 'Maximum trei lucruri și mesajele prin care refuzi restul.',
    exemple: {
      'lista ta': 'Tot ce ai pe cap, în orice ordine',
      'orele libere': '14 ore, din care 4 fără telefon',
    },
    text: `Ajută-mă să-mi aleg săptămâna, nu doar s-o umplu.

Tot ce am pe cap: {{lista ta}}
Câte ore libere am de fapt: {{orele libere}}

{{profil}}

1. Împarte lista în: aduce bani sau clienți, ține firma în picioare, poate aștepta, trebuie refuzat sau dat altcuiva.
2. Alege maximum 3 lucruri care, dacă sunt gata vineri, fac săptămâna bună.
3. Așază-le pe zile, cu durata estimată, și lasă liber un sfert din timp.
4. Pentru ce refuz sau dau altcuiva, scrie mesajul, sub 40 de cuvinte fiecare.

Dacă lista nu încape în orele pe care le am, n-o înghesui: spune-mi ce iese. Dacă nu știi cât durează ceva, întreabă-mă.`,
  },

  // ---------- AI și învățare ----------
  {
    id: 'invata-ma',
    categorie: 'invatare',
    titlu: 'Învață-mă un subiect',
    descriere: 'Câte o idee pe rând, cu exemple din munca ta și întrebări.',
    exemple: {
      'subiectul': 'Cum se citește un bilanț',
      'ce știi deja': 'Știu ce înseamnă venituri și cheltuieli',
      'la ce îți folosește': 'Negociez cumpărarea unei firme mici',
    },
    text: `Învață-mă un subiect nou, pas cu pas, în conversație.

Subiectul: {{subiectul}}
Ce știu deja: {{ce știi deja}}
La ce îmi folosește: {{la ce îți folosește}}

{{profil}}

- Începe cu o hartă de 5 idei, fiecare într-o frază, de la cea mai importantă.
- Apoi ia-le pe rând: explici în maximum 100 de cuvinte, dai un exemplu din munca mea și îmi pui o întrebare. Așteaptă răspunsul înainte să mergi mai departe.
- Dacă greșesc, dă-mi un indiciu, nu răspunsul.
- La final, o sarcină de 20 de minute pe un caz real de-al meu.

Spune-mi când nu ești sigur și când un lucru e disputat între specialiști. Nu inventa surse.`,
  },
  {
    id: 'avocatul-diavolului',
    categorie: 'invatare',
    titlu: 'Găsește ce nu merge în planul meu',
    descriere: 'Presupune că a eșuat și caută de ce, înainte să pui bani.',
    exemple: {
      'planul': 'Deschid un al doilea punct de lucru în martie, cu 60.000 lei',
      'ce riști': 'Economiile și doi angajați buni',
    },
    text: `Găsește ce nu merge în planul meu înainte să pun bani în el.

Planul: {{planul}}
Ce risc dacă greșesc: {{ce riști}}

{{profil}}

1. Rezumă planul în două propoziții, ca să verific că ai înțeles.
2. Presupune că peste un an a eșuat. Scrie cele mai probabile 5 motive, în ordinea probabilității.
3. Pentru fiecare, semnul timpuriu pe care l-aș vedea și testul cel mai ieftin care mi-l arată acum.
4. Ce presupunere, dacă e falsă, dărâmă tot?
5. Ce ai schimba la plan ca să reziste.

Nu-mi spune ce e bine la plan decât dacă schimbă decizia. Fii concret: „concurența e mare” nu ajută. Dacă îți lipsește o informație importantă, întreabă-mă, nu inventa.`,
  },
  {
    id: 'verifica-raspuns',
    categorie: 'invatare',
    titlu: 'Verifică un răspuns primit de la AI',
    descriere: 'Ce e sigur, ce e probabil și ce trebuie căutat înainte de folosit.',
    exemple: {
      'textul de verificat': 'Lipește răspunsul întreg',
      'la ce îl folosești': 'Îl trimit unui client',
    },
    text: `Verifică textul de mai jos ca și cum l-ar fi scris altcineva și ai răspunde tu de greșeli.

"""
{{textul de verificat}}
"""

La ce îl folosesc: {{la ce îl folosești}}

1. Listează afirmațiile care se pot verifica: cifre, date, nume, legi, citate, cauze.
2. Pune-le într-un tabel: afirmația, cât de sigur ești (sigur, probabil, nu știu), cum o verific și unde.
3. Refă calculele și arată unde nu ies.
4. Ce lipsește și ar schimba concluzia?
5. Textul corectat, cu schimbările marcate.

Dacă poți căuta pe web, dă linkul sursei. Dacă nu poți, nu scrie „verificat”, ci „de verificat”. Nu inventa surse.`,
  },
  {
    id: 'rezumat',
    categorie: 'invatare',
    titlu: 'Rezumatul unui document lung',
    descriere: 'Ce contează pentru decizia ta, cu locul din document.',
    exemple: {
      'documentul': 'Lipește textul sau atașează fișierul în conversație',
      'decizia': 'Semnez contractul de închiriere sau nu',
    },
    text: `Citește documentul și spune-mi ce trebuie să știu ca să decid.

Documentul: {{documentul}}
Ce decizie am de luat: {{decizia}}

1. Concluzia pentru decizia mea, în 3 propoziții.
2. Punctele importante, maximum 7, fiecare cu locul din document (pagina, articolul sau un citat scurt).
3. Obligațiile, termenele și sumele, într-un tabel.
4. Ce e neobișnuit sau riscant față de un document de felul ăsta.
5. Ce nu spune documentul și ar trebui să întreb.

Separă ce scrie în document de ce crezi tu. Dacă o parte lipsește sau nu se citește, spune-mi care, nu inventa.`,
  },
  {
    id: 'alege',
    categorie: 'invatare',
    titlu: 'Alege între două variante',
    descriere: 'O recomandare cu grad de siguranță, nu „depinde”.',
    exemple: {
      'variantele': 'Angajez un om sau lucrez cu un colaborator',
      'ce contează': 'Să pot opri în 30 de zile dacă nu merge',
      'limitele': 'Maximum 6.000 lei pe lună',
    },
    text: `Ajută-mă să aleg, nu doar să compar.

Variantele: {{variantele}}
Ce contează cel mai mult pentru mine: {{ce contează}}
Ce nu pot schimba (buget, termen, oameni): {{limitele}}

{{profil}}

1. Elimină întâi variantele care nu trec de limitele mele.
2. Un tabel cu maximum 6 criterii, ordonate după importanță, cu o notă și un motiv scurt.
3. Recomandarea ta și cât de sigur ești, în procente.
4. Ce ar trebui să aflu ca să-ți schimbi părerea.
5. Cum fac alegerea ușor de dat înapoi dacă greșesc.

Nu încheia cu „depinde”. Dacă variantele sunt aproape egale, spune-mi care e cea mai ușor de schimbat și alege-o pe aceea. Dacă îți lipsește un criteriu important, întreabă-mă.`,
  },
  {
    id: 'asistent',
    categorie: 'invatare',
    titlu: 'Instrucțiuni pentru propriul asistent',
    descriere: 'Pentru un Project în Claude sau un GPT care face un singur lucru.',
    exemple: {
      'ce face asistentul': 'Răspunde la emailurile clienților despre livrare',
      'cine îl folosește': 'Doi colegi de la relații cu clienții',
      'ce primește și ce iese': 'Primește emailul, dă un răspuns gata de trimis',
      'ce nu acceptă': 'Să promită date de livrare pe care nu le știe',
    },
    text: `Scrie instrucțiunile permanente pentru un asistent AI care face un singur lucru bine.

Ce face: {{ce face asistentul}}
Cine îl folosește: {{cine îl folosește}}
Ce primește și ce trebuie să iasă: {{ce primește și ce iese}}
Greșelile pe care nu le accept: {{ce nu acceptă}}

{{profil}}

Instrucțiunile trebuie să conțină: scopul și de ce contează, ce știe despre noi, pașii doar acolo unde contează ordinea, forma exactă a răspunsului, ce face când îi lipsește o informație și când trimite cazul la un om.

Scrie-le în propoziții clare, cu motivul lângă fiecare regulă importantă. Fără majuscule strigate și fără „ești un expert de top”.

Adaugă două exemple, unul ușor și unul la limită, și 5 întrebări de test cu răspunsul așteptat. Dacă îți lipsește ceva despre felul în care lucrăm, întreabă-mă înainte.`,
  },
];
