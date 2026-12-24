// Ce a tastat omul și ce avea deschis, ca o reîncărcare a paginii să nu piardă nimic. Stă doar în
// browserul lui. Datele care trebuie să dureze (profil, favorite, prompturi) sunt în stocare.js.
const CHEIE = 'promptar.ciorna';
const MAXIM_PANOURI = 40;
const PAUZA_LUNGA = 3 * 3_600_000;

export const ciorna = {
  stiri: { categorie: 'toate', romana: false, cauta: '' },
  stire: null,
  miscare: 'sens',
  prompturi: { categorie: 'toate', cauta: '' },
  prompt: null,
  atelier: {},
  profil: null,
  panouri: {},
};

let temporizator;

const areCeva = ({ valori, editat }) => editat !== null || Object.values(valori).some((v) => v.trim());

function scrie() {
  clearTimeout(temporizator);
  ciorna.la = Date.now();
  // În memorie rămân toate: panoul deschis scrie direct în al lui.
  const panouri = Object.entries(ciorna.panouri).filter(([, p]) => areCeva(p)).slice(-MAXIM_PANOURI);
  try {
    localStorage.setItem(CHEIE, JSON.stringify({ ...ciorna, panouri: Object.fromEntries(panouri) }));
  } catch {
    // Fără stocare în browser, aplicația merge la fel, doar că nu ține minte ciornele.
  }
}

/** De chemat după orice schimbare în `ciorna`. */
export function tineMinte() {
  clearTimeout(temporizator);
  temporizator = setTimeout(scrie, 300);
}

/** Ce a completat sau a schimbat omul într-un prompt: { valori, editat }. */
export function alePanoului(cheie) {
  return (ciorna.panouri[cheie] ??= { valori: {}, editat: null });
}

/** `dinReincarcare`: starea păstrată de Claude când pagina se republică sub ochii cititorului. */
export function incarcaCiorna(dinReincarcare) {
  let salvata = {};
  try {
    salvata = JSON.parse(localStorage.getItem(CHEIE)) ?? {};
  } catch {
    // ciornă stricată sau stocare blocată: pornim de la zero
  }
  Object.assign(ciorna, salvata, dinReincarcare);
  // La o vizită nouă pornim de la știrea zilei, nu de la căutarea de ieri.
  if (Date.now() - ciorna.la > PAUZA_LUNGA) {
    ciorna.stire = null;
    ciorna.stiri.cauta = '';
    ciorna.prompturi.cauta = '';
  }
  addEventListener('pagehide', scrie);
  window.claude?.hot?.snapshot?.(() => ciorna);
}
