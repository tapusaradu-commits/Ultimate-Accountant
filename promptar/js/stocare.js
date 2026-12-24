// Datele care trebuie să dureze: profilul, favoritele și prompturile salvate.
// Pe site stau în browser. În versiunea din Claude stau în baza de date a paginii, în partea vizibilă
// numai celui care le-a scris, deci apar pe orice dispozitiv al lui.
const COLECTII = ['profil', 'favorite', 'prompturi'];

/** Fiecare colecție e { id: valoare }. Profilul are un singur element, „eu”. */
export const stocare = { profil: {}, favorite: {}, prompturi: {}, gata: false, eroare: '', inCont: false };

let laSchimbare = () => {};
let scriitor;

function inBrowser() {
  const cheie = (colectie) => `promptar.${colectie}`;
  const citeste = () => {
    for (const c of COLECTII) {
      try {
        stocare[c] = JSON.parse(localStorage.getItem(cheie(c))) ?? {};
      } catch {
        // stocare blocată: rămâne ce avem în memorie
      }
    }
  };
  citeste();
  addEventListener('storage', () => { citeste(); laSchimbare(); });
  stocare.gata = true;
  return async (colectie) => localStorage.setItem(cheie(colectie), JSON.stringify(stocare[colectie]));
}

async function inContulClaude() {
  const spune = (eroare) => { stocare.eroare = eroare; laSchimbare(); };
  const limita = setTimeout(() => spune('Datele tale încă nu s-au încărcat. Verifică internetul.'), 10_000);
  const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  const eu = db && (await user?.id());
  if (!eu) {
    clearTimeout(limita);
    stocare.eroare = '';
    return null;
  }

  stocare.inCont = true;
  const colectie = (nume) => db.collection(`data/users/${eu}/lists/${nume}`);
  const asteptate = new Set(COLECTII);
  for (const nume of COLECTII) {
    colectie(nume).onSnapshot((citire) => {
      stocare[nume] = Object.fromEntries(citire.docs.map((d) => [d.id, d.data()]));
      if (!citire.metadata.fromCache) asteptate.delete(nume);
      if (!asteptate.size) {
        clearTimeout(limita);
        stocare.gata = true;
        stocare.eroare = '';
      }
      laSchimbare();
    }, () => {
      clearTimeout(limita);
      spune('Nu pot citi datele tale acum. Reîncarcă pagina.');
    });
  }

  let coada = Promise.resolve(); // o singură scriere odată
  return (nume, id, valoare) => {
    const document = colectie(nume).doc(id);
    const scriere = coada.then(() => (valoare ? document.set(valoare) : document.delete()));
    coada = scriere.catch(() => {});
    return scriere;
  };
}

/** În browser, datele sunt gata imediat. În Claude vin puțin mai târziu, prin `anuntaSchimbarea`. */
export function pornesteStocarea(anuntaSchimbarea) {
  laSchimbare = anuntaSchimbarea;
  if (!window.claude) scriitor = inBrowser();
  else scriitor = inContulClaude().catch(() => null).then((w) => w ?? inBrowser()).finally(laSchimbare);
}

/** Schimbarea se vede imediat. Dacă nu se poate salva, totul revine cum era și promisiunea cade. */
export async function pune(colectie, id, valoare) {
  const scrie = await scriitor;
  const inainte = stocare[colectie];
  const { [id]: _, ...restul } = inainte;
  stocare[colectie] = valoare ? { ...restul, [id]: valoare } : restul;
  laSchimbare();
  try {
    await scrie(colectie, id, valoare);
  } catch (e) {
    stocare[colectie] = inainte;
    laSchimbare();
    throw e;
  }
}

export const sterge = (colectie, id) => pune(colectie, id, null);
